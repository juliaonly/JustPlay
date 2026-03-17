import Phaser from 'phaser';

export class InputSystem {
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly wasd: {
    up: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private readonly jumpKeys: Phaser.Input.Keyboard.Key[];
  private readonly interactKey: Phaser.Input.Keyboard.Key;
  private readonly resetKey: Phaser.Input.Keyboard.Key;
  private readonly pauseKey: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;

    if (!keyboard) {
      throw new Error('Keyboard input is not available.');
    }

    this.cursors = keyboard.createCursorKeys();
    this.wasd = {
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.jumpKeys = [this.cursors.up, this.wasd.up, this.cursors.space].filter(
      (key): key is Phaser.Input.Keyboard.Key => Boolean(key),
    );
    this.interactKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.resetKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.pauseKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  getHorizontal(): number {
    const left = this.cursors.left.isDown || this.wasd.left.isDown;
    const right = this.cursors.right.isDown || this.wasd.right.isDown;

    if (left === right) {
      return 0;
    }

    return left ? -1 : 1;
  }

  isJumpHeld(): boolean {
    return this.jumpKeys.some((key) => key.isDown);
  }

  wasJumpJustPressed(): boolean {
    return this.jumpKeys.some((key) => Phaser.Input.Keyboard.JustDown(key));
  }

  wasInteractPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.interactKey);
  }

  wasResetPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.resetKey);
  }

  wasPausePressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.pauseKey);
  }
}
