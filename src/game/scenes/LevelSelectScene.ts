import Phaser from 'phaser';

import { levelSystem } from '../core/gameServices';
import { keysSession } from '../core/keysSession';
import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.LEVEL_SELECT);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);

    const levels = levelSystem.getLevels();
    const columns = levels.length > 8 ? 3 : 2;
    const rows = Math.ceil(levels.length / columns);
    const gridStartY = 250;
    const rowSpacing = 90;
    const buttonWidth = columns === 3 ? 300 : 340;
    const xPositions = columns === 3 ? [220, 640, 1060] : [400, 880];

    this.cameras.main.setBackgroundColor('#0f0b12');
    this.add.rectangle(640, 360, 1280, 720, 0x0f0b12, 1);
    this.add.circle(220, 120, 90, 0x4f335f, 0.18);
    this.add.circle(1080, 180, 130, 0x274b42, 0.18);

    this.add
      .text(640, 110, 'Keys Stage Select', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '56px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 156, `${levels.length} stages. Picking one starts a fresh 5-life run.`, {
        color: '#b9ad9e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
      })
      .setOrigin(0.5);

    levels.forEach((level, position) => {
      const column = position % columns;
      const row = Math.floor(position / columns);
      const x = xPositions[column];
      const y = gridStartY + row * rowSpacing;
      const unlocked = levelSystem.isUnlocked(level.index);
      const label = unlocked ? `${level.index}. ${level.name}` : `${level.index}. Locked`;

      new MenuButton(
        this,
        x,
        y,
        buttonWidth,
        label,
        () => {
          keysSession.startRun(level.index);
          this.scene.start(SCENE_KEYS.GAME, { levelIndex: level.index });
        },
        !unlocked,
      );
    });

    const backY = Math.min(650, gridStartY + rows * rowSpacing + 24);

    new MenuButton(this, 640, backY, 220, 'Back', () => {
      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });
  }
}
