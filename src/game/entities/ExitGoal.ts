import Phaser from 'phaser';

import type { RectEntityDefinition } from '../types/level';

export class ExitGoal extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, definition: RectEntityDefinition) {
    super(scene, definition.x, definition.y, 'exit');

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
}
