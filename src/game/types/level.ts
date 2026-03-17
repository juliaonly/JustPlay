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

export interface LevelDefinition {
  id: string;
  index: number;
  name: string;
  hint: string;
  world: {
    width: number;
    height: number;
  };
  backgroundColor: string;
  spawn: SpawnPoint;
  platforms: RectEntityDefinition[];
  hazards: RectEntityDefinition[];
  switches: SwitchDefinition[];
  doors: DoorDefinition[];
  keys: KeyDefinition[];
  checkpoints: CheckpointDefinition[];
  boxes: RectEntityDefinition[];
  exit: RectEntityDefinition;
}

export interface ObjectiveState {
  keysCollected: number;
  totalKeys: number;
  switchesActivated: number;
  totalSwitches: number;
  exitReady: boolean;
}
