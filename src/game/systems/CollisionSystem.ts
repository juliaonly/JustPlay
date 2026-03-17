import Phaser from 'phaser';

import { Door } from '../entities/Door';
import { Player } from '../entities/Player';

interface CollisionSetup {
  player: Player;
  boxes: Phaser.Physics.Arcade.Group;
  platforms: Phaser.Physics.Arcade.StaticGroup;
  doors: Door[];
}

export class CollisionSystem {
  constructor(private readonly scene: Phaser.Scene) {}

  bind({ player, boxes, platforms, doors }: CollisionSetup): void {
    this.scene.physics.add.collider(player, platforms);
    this.scene.physics.add.collider(player, boxes);
    this.scene.physics.add.collider(boxes, platforms);
    this.scene.physics.add.collider(boxes, boxes);

    for (const door of doors) {
      this.scene.physics.add.collider(player, door);
      this.scene.physics.add.collider(boxes, door);
    }
  }
}
