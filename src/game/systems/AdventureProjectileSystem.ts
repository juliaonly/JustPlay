import Phaser from 'phaser';

import type { AdventureEnemyRuntime, AdventureProjectile } from '../adventure/types';

export interface AdventureProjectileSpawnConfig {
  direction: Phaser.Math.Vector2;
  damage: number;
  speed: number;
  lifetimeMs: number;
  color: number;
  radius: number;
}

export class AdventureProjectileSystem {
  private projectiles: AdventureProjectile[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  spawn(originX: number, originY: number, config: AdventureProjectileSpawnConfig): void {
    const projectileCircle = this.scene.add.circle(
      originX + config.direction.x * 34,
      originY + config.direction.y * 34,
      config.radius,
      config.color,
      1,
    );
    projectileCircle.setDepth(14);

    this.scene.physics.add.existing(projectileCircle);
    const body = projectileCircle.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setCircle(config.radius);
    body.setVelocity(config.direction.x * config.speed, config.direction.y * config.speed);

    this.projectiles.push({
      circle: projectileCircle,
      body,
      radius: config.radius,
      damage: config.damage,
      expiresAt: this.scene.time.now + config.lifetimeMs,
    });
  }

  update(
    time: number,
    enemies: AdventureEnemyRuntime[],
    onHit: (enemy: AdventureEnemyRuntime, projectile: AdventureProjectile) => void,
  ): void {
    const nextProjectiles: AdventureProjectile[] = [];

    for (const projectile of this.projectiles) {
      if (time >= projectile.expiresAt || !projectile.circle.active) {
        this.destroyProjectile(projectile);
        continue;
      }

      let hitEnemy = false;

      for (const enemy of enemies) {
        if (enemy.dead) {
          continue;
        }

        const distance = Phaser.Math.Distance.Between(
          projectile.circle.x,
          projectile.circle.y,
          enemy.circle.x,
          enemy.circle.y,
        );

        if (distance <= projectile.radius + enemy.radius) {
          onHit(enemy, projectile);
          this.destroyProjectile(projectile);
          hitEnemy = true;
          break;
        }
      }

      if (!hitEnemy) {
        nextProjectiles.push(projectile);
      }
    }

    this.projectiles = nextProjectiles;
  }

  destroyAll(): void {
    for (const projectile of this.projectiles) {
      this.destroyProjectile(projectile);
    }

    this.projectiles = [];
  }

  private destroyProjectile(projectile: AdventureProjectile): void {
    projectile.body.destroy();
    projectile.circle.destroy();
  }
}
