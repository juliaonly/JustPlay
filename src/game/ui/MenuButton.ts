import Phaser from 'phaser';

export class MenuButton extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private disabled = false;
  private readonly onClick: () => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    text: string,
    onClick: () => void,
    disabled = false,
  ) {
    super(scene, x, y);

    this.onClick = onClick;
    this.background = scene.add.rectangle(0, 0, width, 58, 0x2d2434, 0.95);
    this.background.setStrokeStyle(2, 0xf4ecde, 0.18);

    this.label = scene.add.text(0, 0, text, {
      color: '#f4ecde',
      fontFamily: 'Georgia, Trebuchet MS, serif',
      fontSize: '22px',
    });
    this.label.setOrigin(0.5);

    this.add([this.background, this.label]);
    this.setSize(width, 58);
    this.setInteractive(
      new Phaser.Geom.Rectangle(-width / 2, -29, width, 58),
      Phaser.Geom.Rectangle.Contains,
    );

    this.on('pointerover', () => {
      if (!this.disabled) {
        this.background.setFillStyle(0x42354d, 1);
      }
    });

    this.on('pointerout', () => {
      this.refreshVisualState();
    });

    this.on('pointerdown', () => {
      if (!this.disabled) {
        this.background.setFillStyle(0x5c4868, 1);
      }
    });

    this.on('pointerup', () => {
      if (!this.disabled) {
        this.onClick();
      }
      this.refreshVisualState();
    });

    this.setDisabled(disabled);
    scene.add.existing(this);
  }

  setDisabled(disabled: boolean): void {
    this.disabled = disabled;
    this.refreshVisualState();
  }

  private refreshVisualState(): void {
    this.background.setFillStyle(this.disabled ? 0x1b161f : 0x2d2434, 0.95);
    this.background.setStrokeStyle(2, 0xf4ecde, this.disabled ? 0.08 : 0.18);
    this.label.setAlpha(this.disabled ? 0.4 : 1);
  }
}
