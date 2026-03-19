import Phaser from 'phaser';

import type { CollectibleDefinition } from '../types/level';

export class CollectiblePickup extends Phaser.Physics.Arcade.Sprite {
  readonly collectibleId: string;
  private collected = false;

  constructor(scene: Phaser.Scene, definition: CollectibleDefinition) {
    super(scene, definition.x, definition.y, 'collectible');

    this.collectibleId = definition.id;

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
}
