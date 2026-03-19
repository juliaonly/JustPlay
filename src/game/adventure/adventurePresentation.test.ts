import { describe, expect, it } from 'vitest';

import {
  buildAdventureHudDisplay,
  buildAdventurePromptText,
  getAdventureIntroMessage,
} from './adventurePresentation';
import { createAdventurePlayerState } from './adventurePlayerState';

describe('adventurePresentation', () => {
  it('builds the intro message for fresh starts and resumed runs', () => {
    expect(getAdventureIntroMessage(false, 'quartermaster-rack')).toBe(
      'Quest: defeat the Crypt Warden and awaken the Ancient Obelisk.',
    );
    expect(getAdventureIntroMessage(true, 'moon-shrine')).toBe(
      'Expedition resumed at Moon Shrine.',
    );
  });

  it('builds prompt labels only when an interactable is available', () => {
    expect(buildAdventurePromptText('Moon Shrine')).toBe('E - Moon Shrine');
    expect(buildAdventurePromptText(null)).toBe('');
  });

  it('builds a standard gameplay HUD summary and objective block', () => {
    const playerState = {
      ...createAdventurePlayerState('warrior', null),
      level: 3,
      experience: 40,
      experienceToNext: 81,
      attributePoints: 2,
      life: 180,
      mana: 40,
      weaponName: 'Iron Longsword',
    };

    const display = buildAdventureHudDisplay({
      classId: 'warrior',
      playerState,
      currentResumePointId: 'moon-forge',
      enemiesLeft: 5,
      bossDefeated: false,
      victory: false,
      playerDead: false,
    });

    expect(display.lifeRatio).toBeCloseTo(180 / playerState.maxLife);
    expect(display.manaRatio).toBeCloseTo(40 / playerState.maxMana);
    expect(display.experienceRatio).toBeCloseTo(40 / 81);
    expect(display.summaryText).toContain('Lvl 3  |  Warrior');
    expect(display.summaryText).toContain('Checkpoint: Moon Forge');
    expect(display.summaryText).toContain('Weapon: Iron Longsword');
    expect(display.objectiveText).toContain('Quest: push east and defeat the Crypt Warden.');
    expect(display.objectiveText).toContain('Enemies left: 5');
    expect(display.objectiveText).toContain('Spend points with 1/2/3/4.');
  });

  it('builds the correct objective text for victory and death states', () => {
    const playerState = createAdventurePlayerState('sorcerer', null);

    const victoryDisplay = buildAdventureHudDisplay({
      classId: 'sorcerer',
      playerState,
      currentResumePointId: 'ancient-obelisk',
      enemiesLeft: 0,
      bossDefeated: true,
      victory: true,
      playerDead: false,
    });
    const defeatDisplay = buildAdventureHudDisplay({
      classId: 'sorcerer',
      playerState,
      currentResumePointId: 'moon-shrine',
      enemiesLeft: 3,
      bossDefeated: false,
      victory: false,
      playerDead: true,
    });

    expect(victoryDisplay.objectiveText).toContain(
      'Quest: expedition logged. Return to the hub when ready.',
    );
    expect(victoryDisplay.objectiveText).toContain('The obelisk is awake.');
    expect(victoryDisplay.objectiveText).toContain('Press Enter to return to JustPlay.');
    expect(defeatDisplay.objectiveText).toContain('The obelisk is still sealed.');
    expect(defeatDisplay.objectiveText).toContain('Press Enter to return to class select.');
  });
});
