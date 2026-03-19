export interface SpawnPoint {
  x: number;
  y: number;
}

export interface RectEntityDefinition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SwitchDefinition extends RectEntityDefinition {
  id: string;
}

export interface DoorDefinition extends RectEntityDefinition {
  id: string;
  switchId?: string;
  keyId?: string;
  initiallyOpen?: boolean;
}

export interface KeyDefinition extends RectEntityDefinition {
  id: string;
}

export interface CheckpointDefinition extends RectEntityDefinition {
  id: string;
}

export interface CollectibleDefinition extends RectEntityDefinition {
  id: string;
}

export interface SecretDefinition extends RectEntityDefinition {
  id: string;
}

export interface LevelTilemapDefinition {
  assetKey: string;
  tilesetName: string;
  tilesetImageKey: string;
}

export interface LevelRankingTargets {
  silverTimeMs: number;
  goldTimeMs: number;
  silverMaxDeaths: number;
  goldMaxDeaths: number;
  silverMinLivesRemaining: number;
  goldMinLivesRemaining: number;
}

export interface LevelDefinition {
  id: string;
  index: number;
  name: string;
  hint: string;
  authoring?: 'legacy' | 'tiled';
  chapterId?: string;
  chapterLabel?: string;
  world: {
    width: number;
    height: number;
  };
  backgroundColor: string;
  tilemap?: LevelTilemapDefinition;
  rankingTargets?: LevelRankingTargets;
  spawn: SpawnPoint;
  platforms: RectEntityDefinition[];
  hazards: RectEntityDefinition[];
  switches: SwitchDefinition[];
  doors: DoorDefinition[];
  keys: KeyDefinition[];
  checkpoints: CheckpointDefinition[];
  collectibles: CollectibleDefinition[];
  secrets: SecretDefinition[];
  boxes: RectEntityDefinition[];
  exit: RectEntityDefinition;
}

export interface ObjectiveState {
  keysCollected: number;
  totalKeys: number;
  switchesActivated: number;
  totalSwitches: number;
  collectiblesFound: number;
  totalCollectibles: number;
  secretsFound: number;
  totalSecrets: number;
  exitReady: boolean;
}
