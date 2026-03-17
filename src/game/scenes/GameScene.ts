import Phaser from 'phaser';

import { AudioSystem } from '../systems/AudioSystem';
import { CameraSystem } from '../systems/CameraSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { InputSystem } from '../systems/InputSystem';
import { InteractionSystem } from '../systems/InteractionSystem';
import { Checkpoint } from '../entities/Checkpoint';
import { Door } from '../entities/Door';
import { ExitGoal } from '../entities/ExitGoal';
import { Hazard } from '../entities/Hazard';
import { KeyPickup } from '../entities/KeyPickup';
import { MovableBox } from '../entities/MovableBox';
import { Player } from '../entities/Player';
import { Switch } from '../entities/Switch';
import { GAME_EVENTS } from '../core/gameEvents';
import { levelSystem } from '../core/gameServices';
import { keysSession } from '../core/keysSession';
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
  private deaths = 0;
  private respawnPoint!: SpawnPoint;
  private activeCheckpointId: string | null = null;
  private transitioning = false;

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

    this.scene.stop(SCENE_KEYS.KEYS_MENU);
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);

    this.cameras.main.setBackgroundColor(this.level.backgroundColor);
    this.physics.world.setBounds(0, 0, this.level.world.width, this.level.world.height);

    this.createBackdrop();

    this.inputSystem = new InputSystem(this);
    this.collisionSystem = new CollisionSystem(this);
    this.cameraSystem = new CameraSystem(this);
    this.audioSystem = new AudioSystem(this);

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
      hazards,
      exit,
      callbacks: {
        onCheckpointReached: (checkpoint) => {
          this.activeCheckpointId = checkpoint.checkpointId;
          this.respawnPoint = { x: checkpoint.x, y: checkpoint.y - 72 };
          this.emitStats();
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
    const saveData = levelSystem.completeLevel(this.currentLevelIndex);
    const nextLevelIndex = levelSystem.getNextLevelIndex(this.currentLevelIndex);
    keysSession.advance(nextLevelIndex);

    this.audioSystem.playSfx('complete');
    this.events.emit(GAME_EVENTS.LEVEL_COMPLETED, {
      nextLevelIndex,
      unlockedLevel: saveData.unlockedLevel,
    });

    this.time.delayedCall(1000, () => {
      this.scene.stop(SCENE_KEYS.UI);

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

    this.events.emit(GAME_EVENTS.RUN_FAILED, {
      levelIndex: this.currentLevelIndex,
    });

    this.time.delayedCall(1000, () => {
      keysSession.reset();
      this.scene.stop(SCENE_KEYS.UI);
      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });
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
