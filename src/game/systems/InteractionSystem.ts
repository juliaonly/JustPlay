import Phaser from 'phaser';

import { Checkpoint } from '../entities/Checkpoint';
import { Door } from '../entities/Door';
import { ExitGoal } from '../entities/ExitGoal';
import { Hazard } from '../entities/Hazard';
import { KeyPickup } from '../entities/KeyPickup';
import { Player } from '../entities/Player';
import { Switch } from '../entities/Switch';
import type { ObjectiveState } from '../types/level';
import { InputSystem } from './InputSystem';

interface InteractionCallbacks {
  onCheckpointReached: (checkpoint: Checkpoint) => void;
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
  hazards: Hazard[];
  exit: ExitGoal;
  callbacks: InteractionCallbacks;
}

export class InteractionSystem {
  private readonly activatedSwitchIds = new Set<string>();
  private readonly collectedKeyIds = new Set<string>();
  private levelCompleteTriggered = false;

  constructor(private readonly setup: InteractionSetup) {}

  bind(): void {
    const { scene, player, input, switches, keys, checkpoints, hazards, exit } = this.setup;

    for (const hazard of hazards) {
      scene.physics.add.overlap(player, hazard, () => {
        this.setup.callbacks.onPlayerKilled();
      });
    }

    for (const key of keys) {
      scene.physics.add.overlap(player, key, () => {
        if (key.collect()) {
          this.collectedKeyIds.add(key.keyId);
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

    for (const switchEntity of switches) {
      scene.physics.add.overlap(player, switchEntity, () => {
        if (input.wasInteractPressed() && switchEntity.activate()) {
          this.activatedSwitchIds.add(switchEntity.switchId);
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
      exitReady: this.canExit(),
    };
  }

  private canExit(): boolean {
    return this.setup.doors.every((door) => door.isOpen);
  }

  private syncDoors(): void {
    for (const door of this.setup.doors) {
      door.setOpen(door.shouldBeOpen(this.activatedSwitchIds, this.collectedKeyIds));
    }

    this.emitState();
  }

  private emitState(): void {
    this.setup.callbacks.onStateChanged(this.getObjectiveState());
  }
}
