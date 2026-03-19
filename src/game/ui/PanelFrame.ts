import Phaser from 'phaser';

export interface PanelFrameOptions {
  width: number;
  height: number;
  title?: string;
  subtitle?: string;
  fillColor?: number;
  fillAlpha?: number;
  strokeColor?: number;
  strokeAlpha?: number;
  titleY?: number;
  subtitleY?: number;
  titleStyle?: Phaser.Types.GameObjects.Text.TextStyle;
  subtitleStyle?: Phaser.Types.GameObjects.Text.TextStyle;
}

const DEFAULT_TITLE_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  color: '#f4ecde',
  fontFamily: 'Georgia, Trebuchet MS, serif',
  fontSize: '34px',
};

const DEFAULT_SUBTITLE_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  align: 'center',
  color: '#cabda9',
  fontFamily: 'Trebuchet MS, sans-serif',
  fontSize: '16px',
};

export class PanelFrame extends Phaser.GameObjects.Container {
  readonly background: Phaser.GameObjects.Rectangle;
  readonly titleText?: Phaser.GameObjects.Text;
  readonly subtitleText?: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, options: PanelFrameOptions) {
    super(scene, x, y);

    const {
      width,
      height,
      title,
      subtitle,
      fillColor = 0x17111a,
      fillAlpha = 0.96,
      strokeColor = 0xf4ecde,
      strokeAlpha = 0.12,
      titleY = -height / 2 + 54,
      subtitleY = title ? titleY + 38 : -height / 2 + 42,
      titleStyle,
      subtitleStyle,
    } = options;

    this.background = scene.add
      .rectangle(0, 0, width, height, fillColor, fillAlpha)
      .setStrokeStyle(2, strokeColor, strokeAlpha);
    this.add(this.background);

    if (title) {
      this.titleText = scene.add.text(0, titleY, title, {
        ...DEFAULT_TITLE_STYLE,
        ...titleStyle,
      });
      this.titleText.setOrigin(0.5);
      this.add(this.titleText);
    }

    if (subtitle) {
      this.subtitleText = scene.add.text(0, subtitleY, subtitle, {
        ...DEFAULT_SUBTITLE_STYLE,
        ...subtitleStyle,
      });
      this.subtitleText.setOrigin(0.5);
      this.add(this.subtitleText);
    }

    scene.add.existing(this);
  }
}
