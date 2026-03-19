import Phaser from 'phaser';

import { AudioSystem } from '../systems/AudioSystem';
import { CameraSystem } from '../systems/CameraSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { InputSystem } from '../systems/InputSystem';
import { InteractionSystem } from '../systems/InteractionSystem';
import { Checkpoint } from '../entities/Checkpoint';
import { CollectiblePickup } from '../entities/CollectiblePickup';
import { Door } from '../entities/Door';
import { ExitGoal } from '../entities/ExitGoal';
import { Hazard } from '../entities/Hazard';
import { KeyPickup } from '../entities/KeyPickup';
import { MovableBox } from '../entities/MovableBox';
import { Player } from '../entities/Player';
import { SecretTrigger } from '../entities/SecretTrigger';
import { Switch } from '../entities/Switch';
import { GAME_EVENTS } from '../core/gameEvents';
import { achievementsStore, codexStore, levelSystem, saveSystem, settingsStore, statsStore } from '../core/gameServices';
import { keysSession } from '../core/keysSession';
import { createCollectibleProgressId, createSecretProgressId } from '../levels/keysDiscoveries';
import { getKeysDiscoveryCodexEntryId } from '../levels/keysDiscoveryRewards';
import { SCENE_KEYS } from '../core/sceneKeys';
import type { LevelDefinition, ObjectiveState, SpawnPoint } from '../types/level';

interface GameSceneInitData {
  levelIndex?: number;
  deaths?: number;
  checkpointId?: string | null;
}

export class GameScene extends Phaser.Scene {
  private currentLevelIndex = 1;
  private level!: LevelDefinition;
  private player!: Player;
  private inputSystem!: InputSystem;
  private collisionSystem!: CollisionSystem;
  private cameraSystem!: CameraSystem;
  private audioSystem!: AudioSystem;
  private interactionSystem!: InteractionSystem;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private boxes!: Phaser.Physics.Arcade.Group;
  private doors: Door[] = [];
  private checkpoints: Checkpoint[] = [];
  private collectibles: CollectiblePickup[] = [];
  private secrets: SecretTrigger[] = [];
  private deaths = 0;
  private respawnPoint!: SpawnPoint;
  private activeCheckpointId: string | null = null;
  private transitioning = false;
  private levelStartedAt = 0;

  constructor() {
    super(SCENE_KEYS.GAME);
  }

  init(data: GameSceneInitData = {}): void {
    this.currentLevelIndex = data.levelIndex ?? 1;
    this.deaths = data.deaths ?? 0;
    this.activeCheckpointId = data.checkpointId ?? null;
    this.transitioning = false;
    if (!keysSession.hasActiveRun()) {
      keysSession.startRun(this.currentLevelIndex);
    } else {
      keysSession.setCurrentLevel(this.currentLevelIndex);
    }
    this.level = levelSystem.getLevel(this.currentLevelIndex);
    this.respawnPoint = this.resolveSpawnPoint(this.level, this.activeCheckpointId);
  }

  create(): void {
    keysSession.setCurrentLevel(this.currentLevelIndex);
    statsStore.recordSceneVisit(SCENE_KEYS.GAME);

    this.scene.stop(SCENE_KEYS.KEYS_MENU);
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);

    this.cameras.main.setBackgroundColor(this.level.backgroundColor);
    this.physics.world.setBounds(0, 0, this.level.world.width, this.level.world.height);

    this.createBackdrop();
    this.createTilemapBackdrop();

    this.inputSystem = new InputSystem(this);
    this.collisionSystem = new CollisionSystem(this);
    this.cameraSystem = new CameraSystem(this);
    this.audioSystem = new AudioSystem(this);
    this.levelStartedAt = this.time.now;

    this.platforms = this.physics.add.staticGroup();
    this.boxes = this.physics.add.group();

    this.buildPlatforms();
    this.player = new Player(this, this.respawnPoint.x, this.respawnPoint.y);
    this.player.respawn(this.respawnPoint);
    this.buildBoxes();

    const switches = this.level.switches.map((definition) => new Switch(this, definition));
    this.doors = this.level.doors.map((definition) => new Door(this, definition));
    const keys = this.level.keys.map((definition) => new KeyPickup(this, definition));
    this.checkpoints = this.level.checkpoints.map((definition) => new Checkpoint(this, definition));
    const discoveredCollectibleIds = new Set(saveSystem.getCollectibleIds());
    const discoveredSecretIds = new Set(saveSystem.getSecretIds());
    this.collectibles = this.level.collectibles
      .filter((definition) =>
        !discoveredCollectibleIds.has(createCollectibleProgressId(this.level.id, definition.id)),
      )
      .map((definition) => new CollectiblePickup(this, definition));
    this.secrets = this.level.secrets
      .filter((definition) =>
        !discoveredSecretIds.has(createSecretProgressId(this.level.id, definition.id)),
      )
      .map((definition) => new SecretTrigger(this, definition));
    const hazards = this.level.hazards.map((definition) => new Hazard(this, definition));
    const exit = new ExitGoal(this, this.level.exit);

    this.collisionSystem.bind({
      player: this.player,
      boxes: this.boxes,
      platforms: this.platforms,
      doors: this.doors,
    });

    this.cameraSystem.configure(this.player, this.level.world);

    this.interactionSystem = new InteractionSystem({
      scene: this,
      player: this.player,
      input: this.inputSystem,
      switches,
      doors: this.doors,
      keys,
      checkpoints: this.checkpoints,
      collectibles: this.collectibles,
      secrets: this.secrets,
      hazards,
      exit,
      initialCollectibleIds: this.level.collectibles
        .filter((definition) =>
          discoveredCollectibleIds.has(createCollectibleProgressId(this.level.id, definition.id)),
        )
        .map((definition) => definition.id),
      initialSecretIds: this.level.secrets
        .filter((definition) =>
          discoveredSecretIds.has(createSecretProgressId(this.level.id, definition.id)),
        )
        .map((definition) => definition.id),
      totalCollectibles: this.level.collectibles.length,
      totalSecrets: this.level.secrets.length,
      callbacks: {
        onCheckpointReached: (checkpoint) => {
          this.activeCheckpointId = checkpoint.checkpointId;
          this.respawnPoint = { x: checkpoint.x, y: checkpoint.y - 72 };
          this.audioSystem.playCue('keys.checkpoint');
          this.emitWorldFeedback(checkpoint.x, checkpoint.y, 0xd9b772, 56);
          this.emitStats();
        },
        onKeyCollected: (key) => {
          this.audioSystem.playCue('keys.keyPickup');
          this.emitWorldFeedback(key.x, key.y, 0xf0dfb8, 42);
        },
        onCollectibleFound: (collectible) => {
          saveSystem.markCollectibleFound(
            createCollectibleProgressId(this.level.id, collectible.collectibleId),
          );
          const codexEntryId = getKeysDiscoveryCodexEntryId('collectible', collectible.collectibleId);
          const codexEntry = codexEntryId ? codexStore.unlock(codexEntryId) : null;
          const firstRelicUnlocked = !achievementsStore.isUnlocked('keys.first-relic');

          if (firstRelicUnlocked) {
            achievementsStore.unlock('keys.first-relic');
          }

          this.audioSystem.playCue('keys.collectible');
          this.emitWorldFeedback(collectible.x, collectible.y, 0xd9b772, 52);
          this.events.emit(GAME_EVENTS.DISCOVERY_FOUND, {
            kind: 'collectible',
            text: [
              'Relic found.',
              codexEntry ? `Codex updated: ${codexEntry.title}` : 'The chapter remembers it.',
              firstRelicUnlocked ? 'Achievement unlocked: First Relic' : null,
            ]
              .filter((line): line is string => Boolean(line))
              .join('\n'),
          });
        },
        onSecretFound: (secret) => {
          saveSystem.markSecretFound(createSecretProgressId(this.level.id, secret.secretId));
          const codexEntryId = getKeysDiscoveryCodexEntryId('secret', secret.secretId);
          const codexEntry = codexEntryId ? codexStore.unlock(codexEntryId) : null;
          const firstSecretUnlocked = !achievementsStore.isUnlocked('keys.first-secret');

          if (firstSecretUnlocked) {
            achievementsStore.unlock('keys.first-secret');
          }

          this.audioSystem.playCue('keys.secret');
          this.emitWorldFeedback(secret.x, secret.y, 0x8bb2c9, 64, 0.18);
          this.events.emit(GAME_EVENTS.DISCOVERY_FOUND, {
            kind: 'secret',
            text: [
              'Secret uncovered.',
              codexEntry ? `Codex updated: ${codexEntry.title}` : 'The map yields a hidden path.',
              firstSecretUnlocked ? 'Achievement unlocked: First Secret' : null,
            ]
              .filter((line): line is string => Boolean(line))
              .join('\n'),
          });
        },
        onSwitchActivated: (switchEntity) => {
          this.audioSystem.playCue('keys.switch');
          this.emitWorldFeedback(switchEntity.x, switchEntity.y, 0x8bb2c9, 38);
        },
        onDoorStateChanged: (door, isOpen) => {
          if (isOpen) {
            this.audioSystem.playCue('keys.doorOpen');
            this.emitWorldFeedback(door.x, door.y, 0xd9b772, 74);
          }
        },
        onPlayerKilled: () => {
          this.handlePlayerKilled();
        },
        onLevelComplete: () => {
          this.handleLevelComplete();
        },
        onStateChanged: (state) => {
          this.events.emit(GAME_EVENTS.OBJECTIVE_STATE_CHANGED, state);
        },
      },
    });

    this.interactionSystem.applyCheckpointProgress(this.activeCheckpointId);
    this.interactionSystem.bind();

    this.scene.launch(SCENE_KEYS.UI);
    this.emitLevelReady(this.interactionSystem.getObjectiveState());
    this.emitStats();
    this.audioSystem.playCue('keys.levelStart');
    this.emitWorldFeedback(this.player.x, this.player.y, 0x6c92d0, 34, 0.14);

    this.cameras.main.fadeIn(240, 0, 0, 0);
  }

  update(_time: number, _delta: number): void {
    if (this.transitioning) {
      return;
    }

    if (this.inputSystem.wasPausePressed()) {
      this.pauseGame();
      return;
    }

    if (this.inputSystem.wasResetPressed()) {
      this.restartFromCheckpoint();
      return;
    }

    this.player.update(this.inputSystem, this.time.now);
  }

  private buildPlatforms(): void {
    for (const platformDefinition of this.level.platforms) {
      const platform = this.platforms.create(
        platformDefinition.x,
        platformDefinition.y,
        'platform',
      ) as Phaser.Physics.Arcade.Image;

      platform.setDisplaySize(platformDefinition.width, platformDefinition.height);
      platform.setTint(0x45404f);
      platform.refreshBody();
      platform.setDepth(2);
    }
  }

  private buildBoxes(): void {
    for (const boxDefinition of this.level.boxes) {
      const box = new MovableBox(this, boxDefinition);
      this.boxes.add(box);
    }
  }

  private createBackdrop(): void {
    this.add
      .rectangle(
        this.level.world.width / 2,
        this.level.world.height / 2,
        this.level.world.width,
        this.level.world.height,
        0x100b13,
      )
      .setDepth(-10);

    this.add.circle(this.level.world.width * 0.76, 130, 96, 0x55395d, 0.22).setDepth(-9);
    this.add.circle(this.level.world.width * 0.78, 116, 62, 0xe9d7c5, 0.1).setDepth(-9);
    this.add.rectangle(this.level.world.width / 2, 620, this.level.world.width, 220, 0x17111a, 1).setDepth(-9);
    this.add.rectangle(this.level.world.width / 2, 520, this.level.world.width, 24, 0x221826, 0.4).setDepth(-9);
  }

  private createTilemapBackdrop(): void {
    const tilemapConfig = this.level.tilemap;

    if (!tilemapConfig || !this.cache.tilemap.exists(tilemapConfig.assetKey)) {
      return;
    }

    if (!this.textures.exists(tilemapConfig.tilesetImageKey)) {
      return;
    }

    const tilemap = this.make.tilemap({ key: tilemapConfig.assetKey });
    const tileset = tilemap.addTilesetImage(
      tilemapConfig.tilesetName,
      tilemapConfig.tilesetImageKey,
    );

    if (!tileset) {
      return;
    }

    tilemap.layers.forEach((layerData, index) => {
      const layer = tilemap.createLayer(layerData.name, tileset, 0, 0);

      if (!layer) {
        return;
      }

      const isBackdropLayer = layerData.name.toLowerCase().includes('back');
      layer.setDepth(isBackdropLayer ? -8 : -6 + index);
      layer.setAlpha(isBackdropLayer ? 0.34 : 0.94);
    });
  }

  private emitLevelReady(objectiveState: ObjectiveState): void {
    const runState = keysSession.getState();

    this.events.emit(GAME_EVENTS.LEVEL_READY, {
      levelIndex: this.currentLevelIndex,
      name: this.level.name,
      hint: this.level.hint,
      deaths: this.deaths,
      livesRemaining: runState.livesRemaining,
      maxLives: runState.maxLives,
      objectiveState,
    });
  }

  private emitStats(): void {
    const runState = keysSession.getState();

    this.events.emit(GAME_EVENTS.STATS_CHANGED, {
      deaths: this.deaths,
      checkpointId: this.activeCheckpointId,
      livesRemaining: runState.livesRemaining,
      maxLives: runState.maxLives,
    });
  }

  private handlePlayerKilled(): void {
    if (this.transitioning) {
      return;
    }

    this.audioSystem.playCue('keys.hit');
    this.applyDamageFeedback();
    statsStore.recordKeysDeath();
    const runState = keysSession.loseLife();
    this.events.emit(GAME_EVENTS.LIVES_CHANGED, runState);

    if (runState.livesRemaining <= 0) {
      this.handleRunFailed();
      return;
    }

    this.player.setTint(0xff8a94);
    this.restartFromCheckpoint();
  }

  private handleLevelComplete(): void {
    if (this.transitioning) {
      return;
    }

    this.transitioning = true;
    const runState = keysSession.getState();
    const elapsedMs = Math.max(0, Math.trunc(this.time.now - this.levelStartedAt));
    const objectiveState = this.interactionSystem.getObjectiveState();
    const previousLevelResult = saveSystem.getLevelResult(this.level.id);
    const isBestTime =
      previousLevelResult?.bestTimeMs === null || previousLevelResult?.bestTimeMs === undefined
        ? true
        : elapsedMs < previousLevelResult.bestTimeMs;
    const isBestDeaths =
      previousLevelResult?.bestDeaths === null || previousLevelResult?.bestDeaths === undefined
        ? true
        : this.deaths < previousLevelResult.bestDeaths;
    const isBestLivesRemaining =
      previousLevelResult?.bestLivesRemaining === null || previousLevelResult?.bestLivesRemaining === undefined
        ? true
        : runState.livesRemaining > previousLevelResult.bestLivesRemaining;
    const saveData = levelSystem.completeLevel(this.currentLevelIndex, {
      elapsedMs,
      deaths: this.deaths,
      livesRemaining: runState.livesRemaining,
    });
    const nextLevelIndex = levelSystem.getNextLevelIndex(this.currentLevelIndex);
    keysSession.advance(nextLevelIndex);
    statsStore.recordKeysLevelComplete(this.level.id, this.deaths, runState.livesRemaining);
    achievementsStore.unlock('keys.first-clear');

    if (nextLevelIndex === null) {
      statsStore.recordKeysCampaignClear();
      achievementsStore.unlock('keys.campaign-clear');
    }

    this.audioSystem.playCue('keys.levelComplete');
    this.emitWorldFeedback(this.player.x, this.player.y, 0xe1b86b, 96, 0.22);
    this.events.emit(GAME_EVENTS.LEVEL_COMPLETED, {
      nextLevelIndex,
      unlockedLevel: saveData.unlockedLevel,
      elapsedMs,
      deaths: this.deaths,
      livesRemaining: runState.livesRemaining,
      collectiblesFound: objectiveState.collectiblesFound,
      totalCollectibles: objectiveState.totalCollectibles,
      secretsFound: objectiveState.secretsFound,
      totalSecrets: objectiveState.totalSecrets,
      isBestTime,
      isBestDeaths,
      isBestLivesRemaining,
    });

    this.time.delayedCall(1000, () => {
      this.scene.stop(SCENE_KEYS.UI);
      const nextLevel = nextLevelIndex === null ? null : levelSystem.getLevel(nextLevelIndex);
      const shouldShowChapterResults =
        Boolean(this.level.chapterId)
        && (nextLevel === null || nextLevel.chapterId !== this.level.chapterId);

      if (shouldShowChapterResults) {
        this.scene.start(SCENE_KEYS.KEYS_CHAPTER_RESULTS, {
          chapterId: this.level.chapterId,
          chapterLabel: this.level.chapterLabel,
          nextLevelIndex,
        });
        return;
      }

      if (nextLevelIndex) {
        this.scene.start(SCENE_KEYS.GAME, { levelIndex: nextLevelIndex });
        return;
      }

      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });
  }

  private restartFromCheckpoint(): void {
    if (this.transitioning) {
      return;
    }

    this.transitioning = true;

    this.time.delayedCall(120, () => {
      this.scene.restart({
        levelIndex: this.currentLevelIndex,
        deaths: this.deaths + 1,
        checkpointId: this.activeCheckpointId,
      });
    });
  }

  private pauseGame(): void {
    this.scene.pause(SCENE_KEYS.GAME);
    this.scene.pause(SCENE_KEYS.UI);
    this.scene.launch(SCENE_KEYS.PAUSE);
  }

  private handleRunFailed(): void {
    this.transitioning = true;
    this.audioSystem.playCue('keys.runFailed');
    this.applyDamageFeedback(true);
    statsStore.recordKeysRunFailed();

    this.events.emit(GAME_EVENTS.RUN_FAILED, {
      levelIndex: this.currentLevelIndex,
    });

    this.time.delayedCall(1000, () => {
      keysSession.reset();
      this.scene.stop(SCENE_KEYS.UI);
      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });
  }

  private emitWorldFeedback(
    x: number,
    y: number,
    color: number,
    radius: number,
    alpha = 0.22,
  ): void {
    const pulse = this.add.circle(x, y, radius, color, alpha);
    pulse.setDepth(9);

    this.tweens.add({
      targets: pulse,
      alpha: 0,
      scale: 1.18,
      duration: 220,
      onComplete: () => {
        pulse.destroy();
      },
    });
  }

  private applyDamageFeedback(isRunFailure = false): void {
    const reduceScreenShake = settingsStore.getSnapshot().reduceScreenShake;

    this.emitWorldFeedback(
      this.player.x,
      this.player.y,
      isRunFailure ? 0x8d4d68 : 0xc24a54,
      isRunFailure ? 86 : 60,
      isRunFailure ? 0.28 : 0.2,
    );

    this.cameras.main.flash(reduceScreenShake ? 60 : 110, 140, 54, 72, false);

    if (!reduceScreenShake) {
      this.cameras.main.shake(isRunFailure ? 140 : 90, isRunFailure ? 0.006 : 0.0035);
    }
  }

  private resolveSpawnPoint(level: LevelDefinition, checkpointId: string | null): SpawnPoint {
    if (checkpointId) {
      const checkpoint = level.checkpoints.find(
        (candidate) => candidate.id === checkpointId,
      );

      if (checkpoint) {
        return {
          x: checkpoint.x,
          y: checkpoint.y - 72,
        };
      }
    }

    return { ...level.spawn };
  }
}
