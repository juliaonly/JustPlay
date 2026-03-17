import Phaser from 'phaser';

import type { SpawnPoint } from '../types/level';
import { InputSystem } from '../systems/InputSystem';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly moveSpeed = 300;
  private readonly groundAcceleration = 2400;
  private readonly airAcceleration = 1800;
  private readonly groundDrag = 2200;
  private readonly jumpVelocity = -720;
  private readonly coyoteTimeMs = 110;
  private readonly jumpBufferMs = 120;
  private readonly lowJumpGravity = 900;
  private readonly fallGravity = 1400;
  private lastGroundedAt = 0;
  private lastJumpPressedAt = Number.NEGATIVE_INFINITY;
  private jumpedSinceGrounded = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player-idle');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setSize(24, 42, true);
    body.setMaxVelocity(this.moveSpeed, 1400);

    this.setDepth(10);
    this.play('player-idle');
  }

  update(input: InputSystem, time: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const onFloor = body.blocked.down || body.touching.down || body.onFloor();

    if (onFloor) {
      this.lastGroundedAt = time;
      this.jumpedSinceGrounded = false;
    }

    if (input.wasJumpJustPressed()) {
      this.lastJumpPressedAt = time;
    }

    const direction = input.getHorizontal();
    const acceleration = onFloor ? this.groundAcceleration : this.airAcceleration;

    if (direction !== 0) {
      body.setAccelerationX(direction * acceleration);
      body.setDragX(0);
      this.setFlipX(direction < 0);
    } else {
      body.setAccelerationX(0);
      body.setDragX(this.groundDrag);
    }

    const hasBufferedJump = time - this.lastJumpPressedAt <= this.jumpBufferMs;
    const hasCoyoteJump = onFloor || time - this.lastGroundedAt <= this.coyoteTimeMs;

    if (hasBufferedJump && hasCoyoteJump && !this.jumpedSinceGrounded) {
      body.setVelocityY(this.jumpVelocity);
      this.lastJumpPressedAt = Number.NEGATIVE_INFINITY;
      this.jumpedSinceGrounded = true;
    }

    if (body.velocity.y < 0 && !input.isJumpHeld()) {
      body.setGravityY(this.lowJumpGravity);
    } else if (body.velocity.y > 0) {
      body.setGravityY(this.fallGravity);
    } else {
      body.setGravityY(0);
    }

    this.updateAnimation(body, direction, onFloor);
  }

  respawn(spawn: SpawnPoint): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    this.setPosition(spawn.x, spawn.y);
    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);
    body.setGravityY(0);
    this.clearTint();
  }

  private updateAnimation(
    body: Phaser.Physics.Arcade.Body,
    direction: number,
    onFloor: boolean,
  ): void {
    if (!onFloor) {
      this.play(body.velocity.y < 0 ? 'player-jump' : 'player-fall', true);
      return;
    }

    if (Math.abs(direction) > 0 || Math.abs(body.velocity.x) > 20) {
      this.play('player-run', true);
      return;
    }

    this.play('player-idle', true);
  }
}
