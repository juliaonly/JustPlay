import Phaser from 'phaser';

import { GAME_EVENTS } from '../core/gameEvents';
import { SCENE_KEYS } from '../core/sceneKeys';
import type { ObjectiveState } from '../types/level';

interface LevelReadyPayload {
  levelIndex: number;
  name: string;
  hint: string;
  deaths: number;
  livesRemaining: number;
  maxLives: number;
  objectiveState: ObjectiveState;
}

interface StatsPayload {
  deaths: number;
  checkpointId: string | null;
  livesRemaining: number;
  maxLives: number;
}

interface LevelCompletedPayload {
  nextLevelIndex: number | null;
}

interface LivesPayload {
  livesRemaining: number;
  maxLives: number;
}

export class UIScene extends Phaser.Scene {
  private titleText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private statsText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.UI);
  }

  create(): void {
    const gameScene = this.scene.get(SCENE_KEYS.GAME);

    this.titleText = this.add.text(24, 20, '', {
      color: '#f4ecde',
      fontFamily: 'Georgia, Trebuchet MS, serif',
      fontSize: '28px',
    });
    this.titleText.setScrollFactor(0);

    this.hintText = this.add.text(24, 54, '', {
      color: '#cabda9',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      wordWrap: { width: 440 },
    });
    this.hintText.setScrollFactor(0);

    this.statsText = this.add.text(24, 108, '', {
      color: '#d8d2c9',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
    });
    this.statsText.setScrollFactor(0);

    this.objectiveText = this.add.text(920, 20, '', {
      align: 'right',
      color: '#f4ecde',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
    });
    this.objectiveText.setOrigin(1, 0);
    this.objectiveText.setScrollFactor(0);

    this.add
      .text(24, 682, 'Move: WASD/arrows  Jump: Space/W  Interact: E  Reset: R  Pause: Esc', {
        color: '#a0988e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
      })
      .setScrollFactor(0);

    this.bannerText = this.add.text(640, 150, '', {
      align: 'center',
      backgroundColor: '#2a1f31',
      color: '#f4ecde',
      fontFamily: 'Georgia, Trebuchet MS, serif',
      fontSize: '24px',
      padding: { x: 18, y: 12 },
    });
    this.bannerText.setOrigin(0.5);
    this.bannerText.setScrollFactor(0);
    this.bannerText.setVisible(false);

    const onLevelReady = (payload: LevelReadyPayload) => {
      this.bannerText.setVisible(false);
      this.titleText.setText(`Stage ${payload.levelIndex}: ${payload.name}`);
      this.hintText.setText(payload.hint);
      this.statsText.setText(
        this.buildStatsLabel(payload.deaths, null, payload.livesRemaining, payload.maxLives),
      );
      this.objectiveText.setText(this.buildObjectiveLabel(payload.objectiveState));
    };

    const onStateChanged = (state: ObjectiveState) => {
      this.objectiveText.setText(this.buildObjectiveLabel(state));
    };

    const onStatsChanged = (payload: StatsPayload) => {
      this.statsText.setText(
        this.buildStatsLabel(
          payload.deaths,
          payload.checkpointId,
          payload.livesRemaining,
          payload.maxLives,
        ),
      );
    };

    const onLevelCompleted = (payload: LevelCompletedPayload) => {
      this.bannerText.setText(
        payload.nextLevelIndex
          ? 'Stage clear. Pushing forward...'
          : 'Keys clear. Returning to the game menu...',
      );
      this.bannerText.setVisible(true);
    };

    const onLivesChanged = (payload: LivesPayload) => {
      const currentText = this.statsText.text;
      const checkpointMatch = currentText.includes('Checkpoint:')
        ? currentText.split('Checkpoint: ')[1]
        : 'start';

      this.statsText.setText(
        this.buildStatsLabel(0, checkpointMatch, payload.livesRemaining, payload.maxLives),
      );
    };

    const onRunFailed = () => {
      this.bannerText.setText('Out of lives. The run is over.');
      this.bannerText.setVisible(true);
    };

    gameScene.events.on(GAME_EVENTS.LEVEL_READY, onLevelReady);
    gameScene.events.on(GAME_EVENTS.OBJECTIVE_STATE_CHANGED, onStateChanged);
    gameScene.events.on(GAME_EVENTS.STATS_CHANGED, onStatsChanged);
    gameScene.events.on(GAME_EVENTS.LIVES_CHANGED, onLivesChanged);
    gameScene.events.on(GAME_EVENTS.LEVEL_COMPLETED, onLevelCompleted);
    gameScene.events.on(GAME_EVENTS.RUN_FAILED, onRunFailed);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameScene.events.off(GAME_EVENTS.LEVEL_READY, onLevelReady);
      gameScene.events.off(GAME_EVENTS.OBJECTIVE_STATE_CHANGED, onStateChanged);
      gameScene.events.off(GAME_EVENTS.STATS_CHANGED, onStatsChanged);
      gameScene.events.off(GAME_EVENTS.LIVES_CHANGED, onLivesChanged);
      gameScene.events.off(GAME_EVENTS.LEVEL_COMPLETED, onLevelCompleted);
      gameScene.events.off(GAME_EVENTS.RUN_FAILED, onRunFailed);
    });
  }

  private buildStatsLabel(
    deaths: number,
    checkpointId: string | null,
    livesRemaining: number,
    maxLives: number,
  ): string {
    return checkpointId
      ? `Lives: ${livesRemaining}/${maxLives}  |  Falls: ${deaths}  |  Checkpoint: ${checkpointId}`
      : `Lives: ${livesRemaining}/${maxLives}  |  Falls: ${deaths}  |  Checkpoint: start`;
  }

  private buildObjectiveLabel(state: ObjectiveState): string {
    return [
      `Keys: ${state.keysCollected}/${state.totalKeys}`,
      `Switches: ${state.switchesActivated}/${state.totalSwitches}`,
      `Exit: ${state.exitReady ? 'ready' : 'blocked'}`,
    ].join('\n');
  }
}
