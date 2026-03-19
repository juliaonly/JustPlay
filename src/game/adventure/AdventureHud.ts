import Phaser from 'phaser';

import { ADVENTURE_CLASSES } from './adventureData';
import {
  buildAdventureHudDisplay,
  type AdventureHudSnapshot,
} from './adventurePresentation';
import type { AdventureClassId } from './types';

export class AdventureHud {
  private readonly summaryText: Phaser.GameObjects.Text;
  private readonly objectiveText: Phaser.GameObjects.Text;
  private readonly messageText: Phaser.GameObjects.Text;
  private readonly promptText: Phaser.GameObjects.Text;
  private readonly lifeBar: Phaser.GameObjects.Rectangle;
  private readonly manaBar: Phaser.GameObjects.Rectangle;
  private readonly experienceBar: Phaser.GameObjects.Rectangle;
  private messageUntil = 0;

  constructor(scene: Phaser.Scene, classId: AdventureClassId) {
    const panel = scene.add.rectangle(180, 118, 320, 180, 0x131b23, 0.92);
    panel.setScrollFactor(0);
    panel.setStrokeStyle(2, 0xf4ecde, 0.1);

    scene.add
      .text(40, 36, 'Adventure', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '30px',
      })
      .setScrollFactor(0);

    scene.add
      .text(40, 68, `${ADVENTURE_CLASSES[classId].label}  |  Weapon`, {
        color: '#c8c0b3',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
      })
      .setScrollFactor(0);

    scene.add.rectangle(40, 100, 220, 14, 0x27131a, 0.92).setOrigin(0, 0.5).setScrollFactor(0);
    this.lifeBar = scene.add
      .rectangle(40, 100, 220, 14, 0xc24a54, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0);

    scene.add.rectangle(40, 126, 220, 14, 0x162238, 0.92).setOrigin(0, 0.5).setScrollFactor(0);
    this.manaBar = scene.add
      .rectangle(40, 126, 220, 14, 0x5b8ce0, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0);

    scene.add.rectangle(40, 152, 220, 10, 0x182018, 0.92).setOrigin(0, 0.5).setScrollFactor(0);
    this.experienceBar = scene.add
      .rectangle(40, 152, 220, 10, 0x79be61, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0);

    this.summaryText = scene.add.text(300, 34, '', {
      align: 'left',
      color: '#d7cab7',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      wordWrap: { width: 250 },
    });
    this.summaryText.setScrollFactor(0);

    this.objectiveText = scene.add.text(915, 28, '', {
      align: 'left',
      color: '#d7cab7',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17px',
      wordWrap: { width: 320 },
    });
    this.objectiveText.setScrollFactor(0);

    this.messageText = scene.add.text(40, 676, '', {
      color: '#f4ecde',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
    });
    this.messageText.setScrollFactor(0);

    this.promptText = scene.add.text(1240, 676, '', {
      color: '#f4ecde',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
    });
    this.promptText.setOrigin(1, 0);
    this.promptText.setScrollFactor(0);
  }

  update(snapshot: AdventureHudSnapshot, timeNow: number): void {
    const display = buildAdventureHudDisplay(snapshot);
    this.lifeBar.width = 220 * display.lifeRatio;
    this.manaBar.width = 220 * display.manaRatio;
    this.experienceBar.width = 220 * display.experienceRatio;
    this.summaryText.setText(display.summaryText);
    this.objectiveText.setText(display.objectiveText);

    if (timeNow > this.messageUntil && this.messageText.text !== '') {
      this.messageText.setText('');
    }
  }

  showMessage(text: string, durationMs: number, timeNow: number): void {
    this.messageText.setText(text);
    this.messageUntil = timeNow + durationMs;
  }

  setPrompt(text: string): void {
    this.promptText.setText(text);
  }
}
