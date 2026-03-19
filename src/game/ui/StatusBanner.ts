import Phaser from 'phaser';

export interface StatusBannerOptions {
  backgroundColor?: number;
  backgroundAlpha?: number;
  textStyle?: Phaser.Types.GameObjects.Text.TextStyle;
  paddingX?: number;
  paddingY?: number;
}

const DEFAULT_TEXT_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  align: 'center',
  color: '#f4ecde',
  fontFamily: 'Georgia, Trebuchet MS, serif',
  fontSize: '24px',
};

export class StatusBanner extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private readonly paddingX: number;
  private readonly paddingY: number;

  constructor(scene: Phaser.Scene, x: number, y: number, options: StatusBannerOptions = {}) {
    super(scene, x, y);

    const {
      backgroundColor = 0x2a1f31,
      backgroundAlpha = 1,
      textStyle,
      paddingX = 18,
      paddingY = 12,
    } = options;

    this.paddingX = paddingX;
    this.paddingY = paddingY;
    this.background = scene.add.rectangle(0, 0, 0, 0, backgroundColor, backgroundAlpha);
    this.label = scene.add.text(0, 0, '', {
      ...DEFAULT_TEXT_STYLE,
      ...textStyle,
    });
    this.label.setOrigin(0.5);

    this.add([this.background, this.label]);
    this.setVisible(false);
    scene.add.existing(this);
  }

  show(message: string): void {
    this.setText(message);
    this.setVisible(true);
  }

  hide(): void {
    this.setVisible(false);
  }

  setText(message: string): void {
    this.label.setText(message);
    this.background.setSize(this.label.width + this.paddingX * 2, this.label.height + this.paddingY * 2);
  }
}
