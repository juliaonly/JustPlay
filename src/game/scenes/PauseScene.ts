import Phaser from 'phaser';

import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';

export class PauseScene extends Phaser.Scene {
  private resumeHandler?: () => void;

  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  create(): void {
    this.add.rectangle(640, 360, 1280, 720, 0x09070c, 0.72);

    this.add
      .text(640, 190, 'Paused', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '56px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 245, 'Take a breath, then resume the run.', {
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
      })
      .setOrigin(0.5);

    new MenuButton(this, 640, 350, 260, 'Resume', () => {
      this.resumeGame();
    });

    new MenuButton(this, 640, 430, 260, 'Level Select', () => {
      this.scene.stop(SCENE_KEYS.UI);
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.KEYS_MENU);
      this.scene.stop();
    });

    new MenuButton(this, 640, 510, 260, 'JustPlay Hub', () => {
      this.scene.stop(SCENE_KEYS.UI);
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.MAIN_MENU);
      this.scene.stop();
    });

    const keyboard = this.input.keyboard;

    if (keyboard) {
      this.resumeHandler = () => {
        this.resumeGame();
      };
      keyboard.on('keydown-ESC', this.resumeHandler);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (keyboard && this.resumeHandler) {
        keyboard.off('keydown-ESC', this.resumeHandler);
      }
    });
  }

  private resumeGame(): void {
    this.scene.stop();
    this.scene.resume(SCENE_KEYS.GAME);
    this.scene.resume(SCENE_KEYS.UI);
  }
}
