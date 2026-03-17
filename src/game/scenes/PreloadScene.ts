import Phaser from 'phaser';

import { createGeneratedTextures } from '../core/generatedTextures';
import { SCENE_KEYS } from '../core/sceneKeys';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0d0b12');

    this.add
      .text(640, 300, 'JustPlay', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '56px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 380, 'Building the graybox slice...', {
        color: '#b8ad9b',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
      })
      .setOrigin(0.5);

    createGeneratedTextures(this);

    this.time.delayedCall(220, () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
  }
}
