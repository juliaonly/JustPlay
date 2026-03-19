import { describe, expect, it } from 'vitest';

import {
  ADVENTURE_ENEMY_ATTACK_COOLDOWN_MS,
  buildAdventureEnemyDecision,
  shouldAdventureStrikeHit,
} from './adventureEncounter';

describe('adventureEncounter', () => {
  it('attacks when the player is in range and the cooldown has elapsed', () => {
    const decision = buildAdventureEnemyDecision({
      enemyX: 100,
      enemyY: 100,
      playerX: 120,
      playerY: 100,
      speed: 150,
      chaseRange: 280,
      attackRange: 44,
      lastAttackAt: 0,
      time: ADVENTURE_ENEMY_ATTACK_COOLDOWN_MS + 1,
    });

    expect(decision.attacked).toBe(true);
    expect(decision.velocityX).toBe(0);
    expect(decision.velocityY).toBe(0);
    expect(decision.nextAttackAt).toBe(ADVENTURE_ENEMY_ATTACK_COOLDOWN_MS + 1);
  });

  it('chases the player when inside chase range but outside attack range', () => {
    const decision = buildAdventureEnemyDecision({
      enemyX: 0,
      enemyY: 0,
      playerX: 300,
      playerY: 400,
      speed: 150,
      chaseRange: 600,
      attackRange: 40,
      lastAttackAt: 50,
      time: 200,
    });

    expect(decision.attacked).toBe(false);
    expect(decision.velocityX).toBeCloseTo(90);
    expect(decision.velocityY).toBeCloseTo(120);
    expect(decision.nextAttackAt).toBe(50);
  });

  it('idles when the player is outside chase range', () => {
    const decision = buildAdventureEnemyDecision({
      enemyX: 0,
      enemyY: 0,
      playerX: 900,
      playerY: 0,
      speed: 150,
      chaseRange: 300,
      attackRange: 40,
      lastAttackAt: 50,
      time: 200,
    });

    expect(decision.attacked).toBe(false);
    expect(decision.velocityX).toBe(0);
    expect(decision.velocityY).toBe(0);
    expect(decision.nextAttackAt).toBe(50);
  });

  it('respects the frontal gate for regular strikes and relaxes it for skills', () => {
    expect(
      shouldAdventureStrikeHit({
        playerX: 100,
        playerY: 100,
        enemyX: 150,
        enemyY: 100,
        facingX: 1,
        facingY: 0,
        radius: 80,
      }),
    ).toBe(true);

    expect(
      shouldAdventureStrikeHit({
        playerX: 100,
        playerY: 100,
        enemyX: 60,
        enemyY: 100,
        facingX: 1,
        facingY: 0,
        radius: 80,
      }),
    ).toBe(false);

    expect(
      shouldAdventureStrikeHit({
        playerX: 100,
        playerY: 100,
        enemyX: 60,
        enemyY: 100,
        facingX: 1,
        facingY: 0,
        radius: 80,
        isSkill: true,
      }),
    ).toBe(true);
  });
});
