import Phaser from 'phaser';

import { SCENE_KEYS } from '../core/sceneKeys';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0d0b12');
    this.scene.start(SCENE_KEYS.PRELOAD);
  }
}
