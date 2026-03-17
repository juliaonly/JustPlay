import Phaser from 'phaser';

import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.MAIN_MENU);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);
    this.scene.stop(SCENE_KEYS.GAME);
    this.scene.stop(SCENE_KEYS.LEVEL_SELECT);
    this.scene.stop(SCENE_KEYS.KEYS_MENU);
    this.scene.stop(SCENE_KEYS.ADVENTURE_GAME);
    this.scene.stop(SCENE_KEYS.ADVENTURE_MENU);

    this.cameras.main.setBackgroundColor('#0f0b12');
    this.add.rectangle(640, 360, 1280, 720, 0x0f0b12, 1);
    this.add.circle(960, 140, 110, 0x4f335f, 0.25);
    this.add.circle(990, 120, 74, 0xd8bfd8, 0.14);
    this.add.circle(280, 180, 150, 0x274b42, 0.2);
    this.add.rectangle(640, 610, 1280, 180, 0x17111a, 1);

    this.add
      .text(640, 150, 'JustPlay', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '72px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 205, 'Prototype arcade hub: Keys + a new adventure crawl', {
        color: '#b9ad9e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '24px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 270, 'Choose a game mode', {
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '20px',
      })
      .setOrigin(0.5);

    new MenuButton(this, 640, 360, 360, 'Keys', () => {
      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });

    new MenuButton(this, 640, 440, 360, 'Adventure', () => {
      this.scene.start(SCENE_KEYS.ADVENTURE_MENU);
    });

    this.add
      .text(640, 580, 'Keys: puzzle-platformer about collecting keys and surviving 5 lives.', {
        color: '#978d81',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 618, 'Adventure: top-down ARPG prototype with classes, combat, stats and loot.', {
        color: '#978d81',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
      })
      .setOrigin(0.5);
  }
}
