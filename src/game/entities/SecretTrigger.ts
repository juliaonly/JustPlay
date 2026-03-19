import Phaser from 'phaser';

import type { SecretDefinition } from '../types/level';

export class SecretTrigger extends Phaser.GameObjects.Zone {
  readonly secretId: string;
  private discovered = false;

  constructor(scene: Phaser.Scene, definition: SecretDefinition) {
    super(scene, definition.x, definition.y, definition.width, definition.height);

    this.secretId = definition.id;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.moves = false;
    body.setSize(definition.width, definition.height, true);
  }

  discover(): boolean {
    if (this.discovered) {
      return false;
    }

    this.discovered = true;
    this.setActive(false);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
    return true;
  }
}
