import Phaser from 'phaser';

import { Checkpoint } from '../entities/Checkpoint';
import { CollectiblePickup } from '../entities/CollectiblePickup';
import { Door } from '../entities/Door';
import { ExitGoal } from '../entities/ExitGoal';
import { Hazard } from '../entities/Hazard';
import { KeyPickup } from '../entities/KeyPickup';
import { Player } from '../entities/Player';
import { SecretTrigger } from '../entities/SecretTrigger';
import { Switch } from '../entities/Switch';
import type { ObjectiveState } from '../types/level';
import { InputSystem } from './InputSystem';

interface InteractionCallbacks {
  onCheckpointReached: (checkpoint: Checkpoint) => void;
  onKeyCollected: (key: KeyPickup) => void;
  onCollectibleFound: (collectible: CollectiblePickup) => void;
  onSecretFound: (secret: SecretTrigger) => void;
  onSwitchActivated: (switchEntity: Switch) => void;
  onDoorStateChanged: (door: Door, isOpen: boolean) => void;
  onPlayerKilled: () => void;
  onLevelComplete: () => void;
  onStateChanged: (state: ObjectiveState) => void;
}

interface InteractionSetup {
  scene: Phaser.Scene;
  player: Player;
  input: InputSystem;
  switches: Switch[];
  doors: Door[];
  keys: KeyPickup[];
  checkpoints: Checkpoint[];
  collectibles: CollectiblePickup[];
  secrets: SecretTrigger[];
  hazards: Hazard[];
  exit: ExitGoal;
  initialCollectibleIds?: string[];
  initialSecretIds?: string[];
  totalCollectibles?: number;
  totalSecrets?: number;
  callbacks: InteractionCallbacks;
}

export class InteractionSystem {
  private readonly activatedSwitchIds = new Set<string>();
  private readonly collectedKeyIds = new Set<string>();
  private readonly discoveredCollectibleIds: Set<string>;
  private readonly discoveredSecretIds: Set<string>;
  private levelCompleteTriggered = false;

  constructor(private readonly setup: InteractionSetup) {
    this.discoveredCollectibleIds = new Set(setup.initialCollectibleIds ?? []);
    this.discoveredSecretIds = new Set(setup.initialSecretIds ?? []);
  }

  bind(): void {
    const { scene, player, input, switches, keys, checkpoints, collectibles, secrets, hazards, exit } = this.setup;

    for (const hazard of hazards) {
      scene.physics.add.overlap(player, hazard, () => {
        this.setup.callbacks.onPlayerKilled();
      });
    }

    for (const key of keys) {
      scene.physics.add.overlap(player, key, () => {
        if (key.collect()) {
          this.collectedKeyIds.add(key.keyId);
          this.setup.callbacks.onKeyCollected(key);
          this.syncDoors();
        }
      });
    }

    for (const checkpoint of checkpoints) {
      scene.physics.add.overlap(player, checkpoint, () => {
        if (checkpoint.activate()) {
          this.setup.callbacks.onCheckpointReached(checkpoint);
          this.emitState();
        }
      });
    }

    for (const collectible of collectibles) {
      scene.physics.add.overlap(player, collectible, () => {
        if (collectible.collect()) {
          this.discoveredCollectibleIds.add(collectible.collectibleId);
          this.setup.callbacks.onCollectibleFound(collectible);
          this.emitState();
        }
      });
    }

    for (const secret of secrets) {
      scene.physics.add.overlap(player, secret, () => {
        if (secret.discover()) {
          this.discoveredSecretIds.add(secret.secretId);
          this.setup.callbacks.onSecretFound(secret);
          this.emitState();
        }
      });
    }

    for (const switchEntity of switches) {
      scene.physics.add.overlap(player, switchEntity, () => {
        if (input.wasInteractPressed() && switchEntity.activate()) {
          this.activatedSwitchIds.add(switchEntity.switchId);
          this.setup.callbacks.onSwitchActivated(switchEntity);
          this.syncDoors();
        }
      });
    }

    scene.physics.add.overlap(player, exit, () => {
      if (this.levelCompleteTriggered) {
        return;
      }

      if (this.canExit() && input.wasInteractPressed()) {
        this.levelCompleteTriggered = true;
        this.setup.callbacks.onLevelComplete();
      }
    });

    this.syncDoors();
  }

  applyCheckpointProgress(checkpointId: string | null): void {
    if (!checkpointId) {
      return;
    }

    const checkpoint = this.setup.checkpoints.find(
      (candidate) => candidate.checkpointId === checkpointId,
    );

    if (checkpoint?.activate()) {
      this.emitState();
    }
  }

  getObjectiveState(): ObjectiveState {
    return {
      keysCollected: this.collectedKeyIds.size,
      totalKeys: this.setup.keys.length,
      switchesActivated: this.activatedSwitchIds.size,
      totalSwitches: this.setup.switches.length,
      collectiblesFound: this.discoveredCollectibleIds.size,
      totalCollectibles: this.setup.totalCollectibles ?? this.setup.collectibles.length,
      secretsFound: this.discoveredSecretIds.size,
      totalSecrets: this.setup.totalSecrets ?? this.setup.secrets.length,
      exitReady: this.canExit(),
    };
  }

  private canExit(): boolean {
    return this.setup.doors.every((door) => door.isOpen);
  }

  private syncDoors(): void {
    for (const door of this.setup.doors) {
      const nextIsOpen = door.shouldBeOpen(this.activatedSwitchIds, this.collectedKeyIds);
      const previousIsOpen = door.isOpen;

      door.setOpen(nextIsOpen);

      if (previousIsOpen !== nextIsOpen) {
        this.setup.callbacks.onDoorStateChanged(door, nextIsOpen);
      }
    }

    this.emitState();
  }

  private emitState(): void {
    this.setup.callbacks.onStateChanged(this.getObjectiveState());
  }
}
