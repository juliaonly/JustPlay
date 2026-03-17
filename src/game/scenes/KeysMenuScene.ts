import Phaser from 'phaser';

import { levelSystem, saveSystem } from '../core/gameServices';
import { keysSession } from '../core/keysSession';
import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';

export class KeysMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.KEYS_MENU);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);

    this.cameras.main.setBackgroundColor('#120d17');
    this.add.rectangle(640, 360, 1280, 720, 0x120d17, 1);
    this.add.circle(960, 120, 96, 0x5a3a5c, 0.22);
    this.add.circle(260, 170, 130, 0x275248, 0.14);
    this.add.rectangle(640, 600, 1280, 200, 0x171019, 1);

    const progressText = this.add
      .text(640, 236, this.buildProgressLabel(), {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '20px',
      })
      .setOrigin(0.5);

    const runText = this.add
      .text(640, 270, this.buildRunLabel(), {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 146, 'Keys', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '72px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 196, 'Collect keys, trigger switches, and survive with only 5 lives.', {
        color: '#b9ad9e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '24px',
      })
      .setOrigin(0.5);

    new MenuButton(this, 640, 360, 340, this.buildPrimaryButtonLabel(), () => {
      const runState = keysSession.hasActiveRun()
        ? keysSession.getState()
        : keysSession.startRun(1);

      this.scene.start(SCENE_KEYS.GAME, {
        levelIndex: runState.currentLevelIndex,
      });
    });

    new MenuButton(this, 640, 440, 340, 'Stage Select', () => {
      this.scene.start(SCENE_KEYS.LEVEL_SELECT);
    });

    new MenuButton(this, 640, 520, 340, 'Reset Keys Progress', () => {
      saveSystem.reset();
      keysSession.reset();
      progressText.setText(this.buildProgressLabel());
      runText.setText(this.buildRunLabel());
      this.scene.restart();
    });

    new MenuButton(this, 640, 600, 220, 'Back', () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
  }

  private buildPrimaryButtonLabel(): string {
    return keysSession.hasActiveRun() ? 'Resume Run' : 'Start Keys';
  }

  private buildProgressLabel(): string {
    return `Unlocked stages: ${levelSystem.getUnlockedLevel()}/${levelSystem.getTotalLevels()}`;
  }

  private buildRunLabel(): string {
    if (!keysSession.hasActiveRun()) {
      return 'New runs start at stage 1 with 5 lives.';
    }

    const runState = keysSession.getState();
    return `Active run: stage ${runState.currentLevelIndex}  |  Lives left: ${runState.livesRemaining}/${runState.maxLives}`;
  }
}
