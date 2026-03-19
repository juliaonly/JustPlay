import { describe, expect, it } from 'vitest';

import { SCENE_KEYS } from '../core/sceneKeys';
import {
  getAdventureTerminalSceneKey,
  getAdventureTransitionState,
  isAdventureTerminalState,
} from './adventureSceneFlow';

describe('adventureSceneFlow', () => {
  it('detects terminal state correctly', () => {
    expect(isAdventureTerminalState(false, false)).toBe(false);
    expect(isAdventureTerminalState(true, false)).toBe(true);
    expect(isAdventureTerminalState(false, true)).toBe(true);
  });

  it('resolves the correct confirm destination for victory and defeat', () => {
    expect(getAdventureTerminalSceneKey(false)).toBe(SCENE_KEYS.ADVENTURE_MENU);
    expect(getAdventureTerminalSceneKey(true)).toBe(SCENE_KEYS.MAIN_MENU);
  });

  it('resolves persist state for scene transitions', () => {
    expect(getAdventureTransitionState(false, false)).toEqual({
      pendingPersistStatus: 'active',
      restoreResourcesOnPersist: false,
    });
    expect(getAdventureTransitionState(false, true)).toEqual({
      pendingPersistStatus: 'active',
      restoreResourcesOnPersist: true,
    });
    expect(getAdventureTransitionState(true, true)).toEqual({
      pendingPersistStatus: 'cleared',
      restoreResourcesOnPersist: false,
    });
  });
});
