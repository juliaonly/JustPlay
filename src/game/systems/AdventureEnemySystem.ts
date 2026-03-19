import Phaser from 'phaser';

import { ADVENTURE_ENEMY_STATS } from '../adventure/adventureConfig';
import { ADVENTURE_ENEMIES } from '../adventure/adventureData';
import {
  buildAdventureEnemyDecision,
  shouldAdventureStrikeHit,
} from '../adventure/adventureEncounter';
import type {
  AdventureEnemyKind,
  AdventureEnemyRuntime,
  AdventureEnemySpawn,
} from '../adventure/types';

export interface AdventureEnemyAttackEvent {
  damage: number;
  sourceX: number;
  sourceY: number;
  pulseRadius: number;
}

export interface AdventureEnemyDefeatEvent {
  enemyId: string;
  enemyKind: AdventureEnemyKind;
  expReward: number;
  isBoss: boolean;
  x: number;
  y: number;
  radius: number;
}

export interface AdventureEnemyProgressSnapshot {
  id: string;
  kind: AdventureEnemyKind;
  dead: boolean;
}

export class AdventureEnemySystem {
  private readonly enemies: AdventureEnemyRuntime[];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.GameObjects.Arc,
    private readonly walls: Phaser.GameObjects.Rectangle[],
    enemySpawns: AdventureEnemySpawn[] = ADVENTURE_ENEMIES,
  ) {
    this.enemies = enemySpawns.map((spawn) => this.createEnemy(spawn));
  }

  getEnemies(): AdventureEnemyRuntime[] {
    return this.enemies;
  }

  getAliveCount(): number {
    return this.enemies.filter((enemy) => !enemy.dead).length;
  }

  getProgressSnapshot(): AdventureEnemyProgressSnapshot[] {
    return this.enemies.map((enemy) => ({
      id: enemy.id,
      kind: enemy.kind,
      dead: enemy.dead,
    }));
  }

  restoreDefeated(defeatedEnemyIds: Set<string>): void {
    for (const enemy of this.enemies) {
      if (defeatedEnemyIds.has(enemy.id)) {
        this.markEnemyDefeated(enemy);
      } else {
        this.syncEnemyBar(enemy);
      }
    }
  }

  update(time: number, onPlayerHit: (event: AdventureEnemyAttackEvent) => void): void {
    for (const enemy of this.enemies) {
      if (enemy.dead) {
        continue;
      }

      const decision = buildAdventureEnemyDecision({
        enemyX: enemy.circle.x,
        enemyY: enemy.circle.y,
        playerX: this.player.x,
        playerY: this.player.y,
        speed: enemy.speed,
        chaseRange: enemy.chaseRange,
        attackRange: enemy.attackRange,
        lastAttackAt: enemy.lastAttackAt,
        time,
      });

      enemy.body.setVelocity(decision.velocityX, decision.velocityY);
      enemy.lastAttackAt = decision.nextAttackAt;

      if (decision.attacked) {
        onPlayerHit({
          damage: enemy.damage,
          sourceX: enemy.circle.x,
          sourceY: enemy.circle.y,
          pulseRadius: enemy.radius + 14,
        });
      }

      this.syncEnemyBar(enemy);
    }
  }

  damageEnemy(enemy: AdventureEnemyRuntime, damage: number): AdventureEnemyDefeatEvent | null {
    if (enemy.dead) {
      return null;
    }

    enemy.health = Math.max(0, enemy.health - damage);
    enemy.circle.setScale(1.08);
    this.scene.tweens.add({
      targets: enemy.circle,
      scale: 1,
      duration: 90,
    });
    this.syncEnemyBar(enemy);

    return enemy.health <= 0 ? this.markEnemyDefeated(enemy) : null;
  }

  damageEnemiesInStrike(
    playerX: number,
    playerY: number,
    facingX: number,
    facingY: number,
    radius: number,
    damage: number,
    isSkill = false,
  ): AdventureEnemyDefeatEvent[] {
    const defeatEvents: AdventureEnemyDefeatEvent[] = [];

    for (const enemy of this.enemies) {
      if (enemy.dead) {
        continue;
      }

      if (
        !shouldAdventureStrikeHit({
          playerX,
          playerY,
          enemyX: enemy.circle.x,
          enemyY: enemy.circle.y,
          facingX,
          facingY,
          radius,
          isSkill,
        })
      ) {
        continue;
      }

      const defeatEvent = this.damageEnemy(enemy, damage);

      if (defeatEvent) {
        defeatEvents.push(defeatEvent);
      }
    }

    return defeatEvents;
  }

  private createEnemy(spawn: AdventureEnemySpawn): AdventureEnemyRuntime {
    const stats = ADVENTURE_ENEMY_STATS[spawn.kind];
    const circle = this.scene.add.circle(spawn.x, spawn.y, stats.radius, stats.color, 1);
    circle.setStrokeStyle(3, 0x11161c, 0.5);
    circle.setDepth(8);

    this.scene.physics.add.existing(circle);
    const body = circle.body as Phaser.Physics.Arcade.Body;
    body.setCircle(stats.radius);
    body.setAllowGravity(false);
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(stats.speed, stats.speed);
    body.setDrag(900, 900);

    for (const wall of this.walls) {
      this.scene.physics.add.collider(circle, wall);
    }

    this.scene.physics.add.collider(this.player, circle);

    const barBg = this.scene.add.rectangle(spawn.x, spawn.y - stats.radius - 12, 46, 6, 0x14181c, 0.92);
    barBg.setDepth(12);

    const barFill = this.scene.add.rectangle(spawn.x - 23, spawn.y - stats.radius - 12, 46, 6, 0xc24a54, 1);
    barFill.setOrigin(0, 0.5);
    barFill.setDepth(13);

    const enemy: AdventureEnemyRuntime = {
      id: spawn.id,
      kind: spawn.kind,
      circle,
      body,
      barBg,
      barFill,
      radius: stats.radius,
      health: stats.maxHealth,
      maxHealth: stats.maxHealth,
      speed: stats.speed,
      damage: stats.damage,
      expReward: stats.expReward,
      chaseRange: stats.chaseRange,
      attackRange: stats.attackRange,
      lastAttackAt: 0,
      dead: false,
    };

    this.syncEnemyBar(enemy);
    return enemy;
  }

  private markEnemyDefeated(enemy: AdventureEnemyRuntime): AdventureEnemyDefeatEvent {
    enemy.dead = true;
    enemy.body.setVelocity(0, 0);
    enemy.body.enable = false;
    enemy.circle.setFillStyle(0x2b3138, 0.65);
    this.syncEnemyBar(enemy);

    return {
      enemyId: enemy.id,
      enemyKind: enemy.kind,
      expReward: enemy.expReward,
      isBoss: enemy.kind === 'warden',
      x: enemy.circle.x,
      y: enemy.circle.y,
      radius: enemy.radius,
    };
  }

  private syncEnemyBar(enemy: AdventureEnemyRuntime): void {
    enemy.barBg.setPosition(enemy.circle.x, enemy.circle.y - enemy.radius - 12);
    enemy.barFill.setPosition(enemy.circle.x - 23, enemy.circle.y - enemy.radius - 12);

    if (enemy.dead) {
      enemy.barBg.setVisible(false);
      enemy.barFill.setVisible(false);
      return;
    }

    enemy.barBg.setVisible(true);
    enemy.barFill.setVisible(true);
    enemy.barFill.width = 46 * (enemy.health / enemy.maxHealth);
  }
}
