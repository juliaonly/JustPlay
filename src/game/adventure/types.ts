export type AdventureClassId = 'warrior' | 'sorcerer';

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

export interface AdventureEnemySpawn {
  id: string;
  kind: 'ghoul' | 'cultist' | 'warden';
  x: number;
  y: number;
}

export interface AdventureInteractableDefinition {
  id: string;
  kind: 'weapon-rack' | 'shrine' | 'obelisk';
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  description: string;
  weaponByClass?: Record<AdventureClassId, WeaponUpgrade>;
}
