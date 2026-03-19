export const ADVENTURE_ENEMY_ATTACK_COOLDOWN_MS = 900;

export interface AdventureEnemyDecisionInput {
  enemyX: number;
  enemyY: number;
  playerX: number;
  playerY: number;
  speed: number;
  chaseRange: number;
  attackRange: number;
  lastAttackAt: number;
  time: number;
  attackCooldownMs?: number;
}

export interface AdventureEnemyDecision {
  velocityX: number;
  velocityY: number;
  attacked: boolean;
  nextAttackAt: number;
}

export interface AdventureStrikeHitInput {
  playerX: number;
  playerY: number;
  enemyX: number;
  enemyY: number;
  facingX: number;
  facingY: number;
  radius: number;
  isSkill?: boolean;
}

export function buildAdventureEnemyDecision(
  input: AdventureEnemyDecisionInput,
): AdventureEnemyDecision {
  const attackCooldownMs = input.attackCooldownMs ?? ADVENTURE_ENEMY_ATTACK_COOLDOWN_MS;
  const deltaX = input.playerX - input.enemyX;
  const deltaY = input.playerY - input.enemyY;
  const distance = Math.hypot(deltaX, deltaY);

  if (distance <= input.attackRange) {
    const attacked = input.time - input.lastAttackAt > attackCooldownMs;
    return {
      velocityX: 0,
      velocityY: 0,
      attacked,
      nextAttackAt: attacked ? input.time : input.lastAttackAt,
    };
  }

  if (distance <= input.chaseRange && distance > 0) {
    return {
      velocityX: (deltaX / distance) * input.speed,
      velocityY: (deltaY / distance) * input.speed,
      attacked: false,
      nextAttackAt: input.lastAttackAt,
    };
  }

  return {
    velocityX: 0,
    velocityY: 0,
    attacked: false,
    nextAttackAt: input.lastAttackAt,
  };
}

export function shouldAdventureStrikeHit(input: AdventureStrikeHitInput): boolean {
  const deltaX = input.enemyX - input.playerX;
  const deltaY = input.enemyY - input.playerY;
  const distance = Math.hypot(deltaX, deltaY);

  if (distance > input.radius) {
    return false;
  }

  if (distance === 0) {
    return true;
  }

  const normalizedX = deltaX / distance;
  const normalizedY = deltaY / distance;
  const directionalGate = input.isSkill ? -1 : 0.15;
  const dot = normalizedX * input.facingX + normalizedY * input.facingY;

  return dot >= directionalGate;
}
