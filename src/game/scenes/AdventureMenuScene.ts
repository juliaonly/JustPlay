import Phaser from 'phaser';

import { ADVENTURE_CLASSES } from '../adventure/adventureData';
import type { AdventureClassId } from '../adventure/types';
import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';

export class AdventureMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.ADVENTURE_MENU);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.ADVENTURE_GAME);

    this.cameras.main.setBackgroundColor('#0c1015');
    this.add.rectangle(640, 360, 1280, 720, 0x0c1015, 1);
    this.add.circle(220, 140, 140, 0x234455, 0.18);
    this.add.circle(1030, 140, 110, 0x3c324f, 0.22);
    this.add.rectangle(640, 610, 1280, 190, 0x111820, 1);

    this.add
      .text(640, 130, 'Adventure', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '70px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 184, 'Choose a class for the Diablo-style prototype run.', {
        color: '#c8c0b3',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '24px',
      })
      .setOrigin(0.5);

    this.createClassPanel('warrior', 360, 360);
    this.createClassPanel('sorcerer', 920, 360);

    this.add
      .text(
        640,
        612,
        'Move: WASD/arrows  Attack: J  Skill: K  Interact: E  Spend points: 1/2/3/4  Hub: Esc',
        {
          color: '#97a0ab',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '18px',
        },
      )
      .setOrigin(0.5);

    new MenuButton(this, 640, 660, 220, 'Back', () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
  }

  private createClassPanel(classId: AdventureClassId, x: number, y: number): void {
    const classData = ADVENTURE_CLASSES[classId];

    this.add.rectangle(x, y, 360, 310, 0x1a2330, 0.94).setStrokeStyle(2, 0xf4ecde, 0.14);
    this.add.circle(x, y - 95, 28, classData.tint, 1);

    this.add
      .text(x, y - 38, classData.label, {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '34px',
      })
      .setOrigin(0.5);

    this.add
      .text(x, y + 6, classData.description, {
        align: 'center',
        color: '#c8c0b3',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        wordWrap: { width: 280 },
      })
      .setOrigin(0.5);

    this.add
      .text(
        x,
        y + 82,
        `STR ${classData.baseAttributes.strength}  DEX ${classData.baseAttributes.dexterity}\nINT ${classData.baseAttributes.intelligence}  VIT ${classData.baseAttributes.vitality}`,
        {
          align: 'center',
          color: '#9fb0c2',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '17px',
        },
      )
      .setOrigin(0.5);

    new MenuButton(this, x, y + 142, 220, 'Play', () => {
      this.scene.start(SCENE_KEYS.ADVENTURE_GAME, { classId });
    });
  }
}
