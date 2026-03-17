import Phaser from 'phaser';

import type { RectEntityDefinition } from '../types/level';

export class MovableBox extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, definition: RectEntityDefinition) {
    super(scene, definition.x, definition.y, 'box');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setDrag(900, 0);
    body.setMaxVelocity(260, 1400);
    body.setSize(definition.width - 10, definition.height - 10, true);
    body.pushable = true;

    this.setDisplaySize(definition.width, definition.height);
    this.setDepth(6);
  }
}
