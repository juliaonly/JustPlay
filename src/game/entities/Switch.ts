import Phaser from 'phaser';

import type { SwitchDefinition } from '../types/level';

export class Switch extends Phaser.Physics.Arcade.Sprite {
  readonly switchId: string;
  private activated = false;

  constructor(scene: Phaser.Scene, definition: SwitchDefinition) {
    super(scene, definition.x, definition.y, 'switch-off');

    this.switchId = definition.id;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.moves = false;
    body.setSize(definition.width, definition.height, true);

    this.setDisplaySize(definition.width, definition.height);
    this.setDepth(5);
  }

  activate(): boolean {
    if (this.activated) {
      return false;
    }

    this.activated = true;
    this.setTexture('switch-on');
    return true;
  }

  get isActive(): boolean {
    return this.activated;
  }
}
