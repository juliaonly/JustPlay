import Phaser from 'phaser';

import { GAME_EVENTS } from '../core/gameEvents';
import { settingsStore } from '../core/gameServices';
import { SCENE_KEYS } from '../core/sceneKeys';
import type { ObjectiveState } from '../types/level';
import { StatusBanner } from '../ui/StatusBanner';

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
  unlockedLevel: number;
  elapsedMs: number;
  deaths: number;
  livesRemaining: number;
  collectiblesFound: number;
  totalCollectibles: number;
  secretsFound: number;
  totalSecrets: number;
  isBestTime: boolean;
  isBestDeaths: boolean;
  isBestLivesRemaining: boolean;
}

interface LivesPayload {
  livesRemaining: number;
  maxLives: number;
}

interface DiscoveryPayload {
  kind: 'collectible' | 'secret';
  text: string;
}

export class UIScene extends Phaser.Scene {
  private titleText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private statsText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private controlsText!: Phaser.GameObjects.Text;
  private banner!: StatusBanner;
  private currentDeaths = 0;
  private currentCheckpointId: string | null = null;
  private currentLives = 5;
  private maxLives = 5;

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

    this.controlsText = this.add
      .text(24, 682, 'Move: WASD/arrows  Jump: Space/W  Interact: E  Reset: R  Pause: Esc', {
        color: '#a0988e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
      });
    this.controlsText.setScrollFactor(0);

    this.banner = new StatusBanner(this, 640, 150, {
      textStyle: {
        align: 'center',
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '24px',
      },
    });
    this.banner.setScrollFactor(0);

    const onLevelReady = (payload: LevelReadyPayload) => {
      this.banner.hide();
      this.currentDeaths = payload.deaths;
      this.currentCheckpointId = null;
      this.currentLives = payload.livesRemaining;
      this.maxLives = payload.maxLives;
      this.titleText.setText(`Stage ${payload.levelIndex}: ${payload.name}`);
      this.hintText.setText(payload.hint);
      this.statsText.setText(this.buildStatsLabel());
      this.objectiveText.setText(this.buildObjectiveLabel(payload.objectiveState));
    };

    const onStateChanged = (state: ObjectiveState) => {
      this.objectiveText.setText(this.buildObjectiveLabel(state));
    };

    const onStatsChanged = (payload: StatsPayload) => {
      this.currentDeaths = payload.deaths;
      this.currentCheckpointId = payload.checkpointId;
      this.currentLives = payload.livesRemaining;
      this.maxLives = payload.maxLives;
      this.statsText.setText(this.buildStatsLabel());
    };

    const onLevelCompleted = (payload: LevelCompletedPayload) => {
      const records: string[] = [];

      if (payload.isBestTime) {
        records.push('best time');
      }

      if (payload.isBestDeaths) {
        records.push('best falls');
      }

      if (payload.isBestLivesRemaining) {
        records.push('best lives');
      }

      this.banner.show(
        [
          payload.nextLevelIndex
            ? 'Stage clear. Pushing forward...'
            : 'Keys clear. Returning to the game menu...',
          `${this.formatElapsed(payload.elapsedMs)}  |  Falls ${payload.deaths}  |  Lives ${payload.livesRemaining}`,
          `Relics ${payload.collectiblesFound}/${payload.totalCollectibles}  |  Secrets ${payload.secretsFound}/${payload.totalSecrets}`,
          records.length > 0 ? `Record update: ${records.join(', ')}` : `Unlocked stage: ${payload.unlockedLevel}`,
        ].join('\n'),
      );
    };

    const onLivesChanged = (payload: LivesPayload) => {
      this.currentLives = payload.livesRemaining;
      this.maxLives = payload.maxLives;
      this.statsText.setText(this.buildStatsLabel());
    };

    const onRunFailed = () => {
      this.banner.show('Out of lives. The run is over.');
    };

    const onDiscoveryFound = (payload: DiscoveryPayload) => {
      this.banner.show(payload.text);
    };

    gameScene.events.on(GAME_EVENTS.LEVEL_READY, onLevelReady);
    gameScene.events.on(GAME_EVENTS.OBJECTIVE_STATE_CHANGED, onStateChanged);
    gameScene.events.on(GAME_EVENTS.STATS_CHANGED, onStatsChanged);
    gameScene.events.on(GAME_EVENTS.LIVES_CHANGED, onLivesChanged);
    gameScene.events.on(GAME_EVENTS.DISCOVERY_FOUND, onDiscoveryFound);
    gameScene.events.on(GAME_EVENTS.LEVEL_COMPLETED, onLevelCompleted);
    gameScene.events.on(GAME_EVENTS.RUN_FAILED, onRunFailed);

    this.refreshFromSettings();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameScene.events.off(GAME_EVENTS.LEVEL_READY, onLevelReady);
      gameScene.events.off(GAME_EVENTS.OBJECTIVE_STATE_CHANGED, onStateChanged);
      gameScene.events.off(GAME_EVENTS.STATS_CHANGED, onStatsChanged);
      gameScene.events.off(GAME_EVENTS.LIVES_CHANGED, onLivesChanged);
      gameScene.events.off(GAME_EVENTS.DISCOVERY_FOUND, onDiscoveryFound);
      gameScene.events.off(GAME_EVENTS.LEVEL_COMPLETED, onLevelCompleted);
      gameScene.events.off(GAME_EVENTS.RUN_FAILED, onRunFailed);
    });
  }

  refreshFromSettings(): void {
    const settings = settingsStore.getSnapshot();
    const titleColor = settings.highContrastHud ? '#fff6c2' : '#f4ecde';
    const detailColor = settings.highContrastHud ? '#ffffff' : '#cabda9';
    const statColor = settings.highContrastHud ? '#fefefe' : '#d8d2c9';
    const controlsColor = settings.highContrastHud ? '#fff4a7' : '#a0988e';
    const objectiveColor = settings.highContrastHud ? '#fff6c2' : '#f4ecde';

    this.titleText.setColor(titleColor);
    this.hintText.setColor(detailColor);
    this.statsText.setColor(statColor);
    this.objectiveText.setColor(objectiveColor);
    this.controlsText.setColor(controlsColor);
    this.controlsText.setVisible(settings.keyboardPrompts);
  }

  private buildStatsLabel(): string {
    return this.currentCheckpointId
      ? `Lives: ${this.currentLives}/${this.maxLives}  |  Falls: ${this.currentDeaths}  |  Checkpoint: ${this.currentCheckpointId}`
      : `Lives: ${this.currentLives}/${this.maxLives}  |  Falls: ${this.currentDeaths}  |  Checkpoint: start`;
  }

  private buildObjectiveLabel(state: ObjectiveState): string {
    return [
      `Keys: ${state.keysCollected}/${state.totalKeys}`,
      `Switches: ${state.switchesActivated}/${state.totalSwitches}`,
      `Relics: ${state.collectiblesFound}/${state.totalCollectibles}`,
      `Secrets: ${state.secretsFound}/${state.totalSecrets}`,
      `Exit: ${state.exitReady ? 'ready' : 'blocked'}`,
    ].join('\n');
  }

  private formatElapsed(elapsedMs: number): string {
    const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
