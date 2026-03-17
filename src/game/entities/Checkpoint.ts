import Phaser from 'phaser';

import type { CheckpointDefinition } from '../types/level';

export class Checkpoint extends Phaser.Physics.Arcade.Sprite {
  readonly checkpointId: string;
  private activated = false;

  constructor(scene: Phaser.Scene, definition: CheckpointDefinition) {
    super(scene, definition.x, definition.y, 'checkpoint-off');

    this.checkpointId = definition.id;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.moves = false;
    body.setSize(definition.width, definition.height, true);

    this.setDisplaySize(definition.width, definition.height);
    this.setDepth(4);
  }

  activate(): boolean {
    if (this.activated) {
      return false;
    }

    this.activated = true;
    this.setTexture('checkpoint-on');
    return true;
  }

  get isActive(): boolean {
    return this.activated;
  }
}
