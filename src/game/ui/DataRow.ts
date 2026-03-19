import Phaser from 'phaser';

export interface DataRowOptions {
  width: number;
  label: string;
  value?: string;
  labelX?: number;
  valueX?: number;
  labelStyle?: Phaser.Types.GameObjects.Text.TextStyle;
  valueStyle?: Phaser.Types.GameObjects.Text.TextStyle;
  divider?: boolean;
}

const DEFAULT_LABEL_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  color: '#d7cab7',
  fontFamily: 'Trebuchet MS, sans-serif',
  fontSize: '16px',
};

const DEFAULT_VALUE_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  color: '#f4ecde',
  fontFamily: 'Trebuchet MS, sans-serif',
  fontSize: '16px',
};

export class DataRow extends Phaser.GameObjects.Container {
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly valueText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, options: DataRowOptions) {
    super(scene, x, y);

    const { width, label, value = '', labelX = -width / 2, valueX = width / 2, labelStyle, valueStyle, divider = false } = options;

    this.labelText = scene.add.text(labelX, 0, label, {
      ...DEFAULT_LABEL_STYLE,
      ...labelStyle,
    });
    this.labelText.setOrigin(0, 0.5);

    this.valueText = scene.add.text(valueX, 0, value, {
      ...DEFAULT_VALUE_STYLE,
      ...valueStyle,
    });
    this.valueText.setOrigin(1, 0.5);

    this.add([this.labelText, this.valueText]);

    if (divider) {
      const line = scene.add.rectangle(0, 18, width, 1, 0xf4ecde, 0.08);
      this.add(line);
    }

    scene.add.existing(this);
  }

  setLabel(value: string): void {
    this.labelText.setText(value);
  }

  setValue(value: string): void {
    this.valueText.setText(value);
  }
}
