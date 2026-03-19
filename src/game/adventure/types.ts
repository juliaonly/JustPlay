import Phaser from 'phaser';

export type AdventureClassId = 'warrior' | 'sorcerer';
export type AdventureEnemyKind = 'ghoul' | 'cultist' | 'warden';
export type AdventureObjectiveId = 'defeat-crypt-warden' | 'return-to-obelisk';
export type AdventureInteractableKind = 'weapon-rack' | 'shrine' | 'obelisk';

export type AdventureAttributeKey =
  | 'strength'
  | 'dexterity'
  | 'intelligence'
  | 'vitality';

export interface AdventureAttributes {
  strength: number;
  dexterity: number;
  intelligence: number;
  vitality: number;
}

export interface AdventurePlayerState {
  classId: AdventureClassId;
  level: number;
  experience: number;
  experienceToNext: number;
  attributePoints: number;
  attributes: AdventureAttributes;
  life: number;
  maxLife: number;
  mana: number;
  maxMana: number;
  weaponName: string;
  attackBonus: number;
  skillBonus: number;
  lifeBonus: number;
  manaBonus: number;
}

export interface WeaponUpgrade {
  name: string;
  attackBonus: number;
  skillBonus: number;
  lifeBonus: number;
  manaBonus: number;
}

export interface AdventureClassTemplate {
  id: AdventureClassId;
  label: string;
  description: string;
  tint: number;
  baseAttributes: AdventureAttributes;
  baseLife: number;
  baseMana: number;
  baseAttack: number;
  baseSkill: number;
  moveSpeed: number;
  attackCooldown: number;
  skillCooldown: number;
  skillManaCost: number;
  attackRange: number;
}

export interface AdventureWallDefinition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AdventureResumePoint {
  x: number;
  y: number;
}

export interface AdventureEnemyStats {
  radius: number;
  maxHealth: number;
  speed: number;
  damage: number;
  expReward: number;
  chaseRange: number;
  attackRange: number;
  color: number;
}

export interface AdventureEnemySpawn {
  id: string;
  kind: AdventureEnemyKind;
  x: number;
  y: number;
}

export interface AdventureEnemyRuntime {
  id: string;
  kind: AdventureEnemyKind;
  circle: Phaser.GameObjects.Arc;
  body: Phaser.Physics.Arcade.Body;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  radius: number;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  expReward: number;
  chaseRange: number;
  attackRange: number;
  lastAttackAt: number;
  dead: boolean;
}

export interface AdventureProjectile {
  circle: Phaser.GameObjects.Arc;
  body: Phaser.Physics.Arcade.Body;
  radius: number;
  damage: number;
  expiresAt: number;
}

export interface AdventureInteractableDefinition {
  id: string;
  kind: AdventureInteractableKind;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  description: string;
  weaponByClass?: Record<AdventureClassId, WeaponUpgrade>;
}
