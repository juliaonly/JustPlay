import Phaser from 'phaser';

import type { KeyDefinition } from '../types/level';

export class KeyPickup extends Phaser.Physics.Arcade.Sprite {
  readonly keyId: string;
  private collected = false;

  constructor(scene: Phaser.Scene, definition: KeyDefinition) {
    super(scene, definition.x, definition.y, 'key');

    this.keyId = definition.id;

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

  collect(): boolean {
    if (this.collected) {
      return false;
    }

    this.collected = true;
    this.setVisible(false);
    this.setActive(false);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
    return true;
  }

  get isCollected(): boolean {
    return this.collected;
  }
}
