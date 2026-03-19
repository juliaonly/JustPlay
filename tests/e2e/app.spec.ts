import { expect, test, type Page } from '@playwright/test';

async function gotoHub(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 20000 });
  await expectScene(page, 'main-menu');
}

async function expectScene(page: Page, sceneKey: string): Promise<void> {
  await expect
    .poll(async () =>
      page.evaluate((activeSceneKey) => window.__JUSTPLAY__?.scene.isActive(activeSceneKey) ?? false, sceneKey),
    )
    .toBe(true);
}

async function clickCanvas(page: Page, x: number, y: number): Promise<void> {
  await page.locator('canvas').click({
    position: { x, y },
  });
}

async function sceneHasText(
  page: Page,
  sceneKey: string,
  text: string,
  mode: 'exact' | 'includes' = 'exact',
): Promise<boolean> {
  return page.evaluate(
    ({ activeSceneKey, targetText, matchMode }) => {
      const scene = window.__JUSTPLAY__?.scene.getScene(activeSceneKey) as any;

      if (!scene) {
        return false;
      }

      const hasText = (entry: any): boolean =>
        (typeof entry?.text === 'string'
          && (matchMode === 'includes' ? entry.text.includes(targetText) : entry.text === targetText))
        || (Array.isArray(entry?.list) && entry.list.some(hasText));

      return scene.children.list.some(hasText);
    },
    {
      activeSceneKey: sceneKey,
      targetText: text,
      matchMode: mode,
    },
  );
}

async function readPlatformSnapshot(page: Page): Promise<any> {
  return page.evaluate(() => JSON.parse(window.localStorage.getItem('justplay-platform-v2') ?? 'null'));
}

test('loads the hub and opens the Keys menu', async ({ page }) => {
  await gotoHub(page);
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = window.__JUSTPLAY__?.scene.getScene('main-menu') as any;

        return scene
          ? {
              keysLevelStart: scene.cache.audio.exists('keys-level-start'),
              keysLevelComplete: scene.cache.audio.exists('keys-level-complete'),
              adventureTitle: scene.cache.audio.exists('adventure-title'),
            }
          : null;
      }),
    )
    .toEqual({
      keysLevelStart: true,
      keysLevelComplete: true,
      adventureTitle: true,
    });
  await clickCanvas(page, 640, 360);
  await expectScene(page, 'keys-menu');
});

test('opens the Adventure class menu from the hub', async ({ page }) => {
  await gotoHub(page);
  await clickCanvas(page, 640, 440);
  await expectScene(page, 'adventure-menu');
});

test('switches the active profile from the hub', async ({ page }) => {
  await gotoHub(page);

  await expect
    .poll(async () => (await readPlatformSnapshot(page))?.activeProfileId ?? null)
    .toBe('slot-1');

  await expect.poll(async () => sceneHasText(page, 'main-menu', 'Cycle Title')).toBe(true);
  await page.evaluate(() => {
    const mainMenuScene = window.__JUSTPLAY__?.scene.getScene('main-menu') as any;
    mainMenuScene?.activateProfile('slot-2');
  });

  await expect
    .poll(async () => (await readPlatformSnapshot(page))?.activeProfileId ?? null)
    .toBe('slot-2');
});

test('cycles a slot title and resets the active save slot from the hub', async ({ page }) => {
  await gotoHub(page);

  await page.evaluate(() => {
    const mainMenuScene = window.__JUSTPLAY__?.scene.getScene('main-menu') as any;
    mainMenuScene?.activateProfile('slot-2');
    mainMenuScene?.cycleActiveProfileLabel();
  });

  await expect
    .poll(async () => (await readPlatformSnapshot(page))?.profiles?.['slot-2']?.label ?? null)
    .toBe('Lantern Watch');
  await expect
    .poll(async () => sceneHasText(page, 'main-menu', 'Active slot: Slot II | Lantern Watch', 'includes'))
    .toBe(true);

  await page.evaluate(() => {
    const snapshot = JSON.parse(window.localStorage.getItem('justplay-platform-v2') ?? 'null');

    if (!snapshot) {
      return;
    }

    snapshot.profiles['slot-2'].keys.unlockedLevel = 6;
    snapshot.profiles['slot-2'].keys.completedLevelIds = ['grim-porch', 'spiked-hall'];
    snapshot.profiles['slot-2'].keys.collectibleIds = ['grim-porch:collectible:lantern-relic'];
    snapshot.profiles['slot-2'].adventure.status = 'active';
    snapshot.profiles['slot-2'].adventure.classId = 'warrior';
    snapshot.profiles['slot-2'].adventure.areaId = 'cemetery-outskirts';
    snapshot.profiles['slot-2'].adventure.resumePointId = 'quartermaster-rack';

    window.localStorage.setItem('justplay-platform-v2', JSON.stringify(snapshot));
  });

  await page.evaluate(() => {
    const mainMenuScene = window.__JUSTPLAY__?.scene.getScene('main-menu') as any;
    mainMenuScene?.resetSelectedProfile();
  });

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);
      const profile = snapshot?.profiles?.['slot-2'];

      return profile
        ? {
            label: profile.label,
            unlockedLevel: profile.keys.unlockedLevel,
            completedLevelIds: profile.keys.completedLevelIds,
            collectibleIds: profile.keys.collectibleIds,
            adventureStatus: profile.adventure.status,
            adventureClassId: profile.adventure.classId,
          }
        : null;
    })
    .toEqual({
      label: 'Lantern Watch',
      unlockedLevel: 1,
      completedLevelIds: [],
      collectibleIds: [],
      adventureStatus: 'idle',
      adventureClassId: null,
    });
});

test('opens platform settings from the hub and applies persisted HUD preferences to gameplay', async ({ page }) => {
  await gotoHub(page);

  await page.evaluate(() => {
    const mainMenuScene = window.__JUSTPLAY__?.scene.getScene('main-menu') as any;
    mainMenuScene?.openPlatformSettings();
  });
  await expectScene(page, 'pause');
  await expect.poll(async () => sceneHasText(page, 'pause', 'Platform Settings')).toBe(true);

  await page.evaluate(() => {
    const pauseScene = window.__JUSTPLAY__?.scene.getScene('pause') as any;
    pauseScene?.toggleKeyboardPromptsSetting();
    pauseScene?.toggleHighContrastHudSetting();
    pauseScene?.cycleDifficultyPresetSetting();
  });

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);

      return snapshot
        ? {
            keyboardPrompts: snapshot.settings.keyboardPrompts,
            highContrastHud: snapshot.settings.highContrastHud,
            difficultyPreset: snapshot.settings.difficultyPreset,
          }
        : null;
    })
    .toEqual({
      keyboardPrompts: false,
      highContrastHud: true,
      difficultyPreset: 'hard',
    });

  await page.keyboard.press('Escape');
  await expectScene(page, 'main-menu');

  await clickCanvas(page, 640, 380);
  await expectScene(page, 'keys-menu');

  await page.evaluate(() => {
    const keysMenuScene = window.__JUSTPLAY__?.scene.getScene('keys-menu') as any;
    keysMenuScene?.scene.start('game', { levelIndex: 1 });
  });
  await expectScene(page, 'game');

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const uiScene = window.__JUSTPLAY__?.scene.getScene('ui') as any;

        return uiScene
          ? {
              controlsVisible: uiScene.controlsText?.visible ?? null,
              titleColor: uiScene.titleText?.style?.color ?? null,
            }
          : null;
      }),
    )
    .toEqual({
      controlsVisible: false,
      titleColor: '#fff6c2',
    });
});

test('opens the platform archive from the hub and shows codex, achievements, and stats', async ({ page }) => {
  await gotoHub(page);

  await expect.poll(async () => sceneHasText(page, 'main-menu', 'Platform Archive')).toBe(true);
  await page.evaluate(() => {
    const mainMenuScene = window.__JUSTPLAY__?.scene.getScene('main-menu') as any;
    mainMenuScene?.scene.start('platform-archive');
  });
  await expectScene(page, 'platform-archive');

  await expect.poll(async () => sceneHasText(page, 'platform-archive', 'Platform Archive')).toBe(true);
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'The Lantern Archive', 'includes'))
    .toBe(true);
  await page.evaluate(() => {
    const archiveScene = window.__JUSTPLAY__?.scene.getScene('platform-archive') as any;
    archiveScene?.setArchiveMode('achievements');
  });
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'Lantern Lit', 'includes'))
    .toBe(true);
  await page.evaluate(() => {
    const archiveScene = window.__JUSTPLAY__?.scene.getScene('platform-archive') as any;
    archiveScene?.setArchiveMode('stats');
  });
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'Boot Count', 'includes'))
    .toBe(true);
  await page.evaluate(() => {
    const archiveScene = window.__JUSTPLAY__?.scene.getScene('platform-archive') as any;
    archiveScene?.selectArchiveEntry(1);
  });
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'Keys Deaths', 'includes'))
    .toBe(true);
});

test('persists pause settings changes into the active profile and returns to the hub', async ({ page }) => {
  await gotoHub(page);

  await clickCanvas(page, 640, 380);
  await expectScene(page, 'keys-menu');

  await page.evaluate(() => {
    const keysMenuScene = window.__JUSTPLAY__?.scene.getScene('keys-menu') as any;
    keysMenuScene?.scene.start('game', { levelIndex: 1 });
  });
  await expectScene(page, 'game');

  await page.keyboard.press('Escape');
  await expectScene(page, 'pause');

  await page.evaluate(() => {
    const pauseScene = window.__JUSTPLAY__?.scene.getScene('pause') as any;
    pauseScene?.adjustVolumeSetting('musicVolume', 0.1);
    pauseScene?.toggleReduceScreenShakeSetting();
  });

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);

      return snapshot
        ? {
            musicVolume: snapshot.settings.musicVolume,
            reduceScreenShake: snapshot.settings.reduceScreenShake,
          }
        : null;
    })
    .toEqual({
      musicVolume: 0.8,
      reduceScreenShake: true,
    });

  await expect.poll(async () => sceneHasText(page, 'pause', 'JustPlay Hub')).toBe(true);
  await page.evaluate(() => {
    const pauseScene = window.__JUSTPLAY__?.scene.getScene('pause') as any;
    pauseScene?.scene.stop('ui');
    pauseScene?.scene.stop('game');
    pauseScene?.scene.start('main-menu');
    pauseScene?.scene.stop();
  });
  await expectScene(page, 'main-menu');
});

test('persists an Adventure run after returning to the hub and exposes resume state in the menu flow', async ({ page }) => {
  await gotoHub(page);

  await clickCanvas(page, 640, 460);
  await expectScene(page, 'adventure-menu');

  await expect.poll(async () => sceneHasText(page, 'adventure-menu', 'Play')).toBe(true);
  await page.evaluate(() => {
    const adventureMenuScene = window.__JUSTPLAY__?.scene.getScene('adventure-menu') as any;
    adventureMenuScene?.scene.start('adventure-game', { classId: 'warrior' });
  });
  await expectScene(page, 'adventure-game');

  await page.evaluate(() => {
    const adventureGameScene = window.__JUSTPLAY__?.scene.getScene('adventure-game') as any;
    adventureGameScene?.transitionToScene('main-menu');
  });
  await expectScene(page, 'main-menu');

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);
      const activeProfile = snapshot?.profiles?.[snapshot.activeProfileId];

      return activeProfile
        ? {
            status: activeProfile.adventure.status,
            classId: activeProfile.adventure.classId,
            resumePointId: activeProfile.adventure.resumePointId,
            objectiveId: activeProfile.adventure.objectiveId,
          }
        : null;
    })
    .toEqual({
      status: 'active',
      classId: 'warrior',
      resumePointId: 'quartermaster-rack',
      objectiveId: 'defeat-crypt-warden',
    });

  await clickCanvas(page, 640, 460);
  await expectScene(page, 'adventure-menu');

  await expect.poll(async () => sceneHasText(page, 'adventure-menu', 'Continue')).toBe(true);
  await page.evaluate(() => {
    const adventureMenuScene = window.__JUSTPLAY__?.scene.getScene('adventure-menu') as any;
    adventureMenuScene?.scene.start('adventure-game', { resume: true });
  });
  await expectScene(page, 'adventure-game');
});

test('runs the authored Keys chapter 1 flow and surfaces stage results in stage select', async ({ page }) => {
  await gotoHub(page);

  await clickCanvas(page, 640, 380);
  await expectScene(page, 'keys-menu');
  await expect.poll(async () => sceneHasText(page, 'keys-menu', 'Start Campaign')).toBe(true);

  await page.evaluate(() => {
    const keysMenuScene = window.__JUSTPLAY__?.scene.getScene('keys-menu') as any;
    keysMenuScene?.scene.start('level-select');
  });
  await expectScene(page, 'level-select');
  await expect
    .poll(async () => sceneHasText(page, 'level-select', 'Authored Tilemaps', 'includes'))
    .toBe(true);

  await page.evaluate(() => {
    const levelSelectScene = window.__JUSTPLAY__?.scene.getScene('level-select') as any;
    levelSelectScene?.setSelectedLevel(1);
    levelSelectScene?.startSelectedLevel();
  });

  await expectScene(page, 'game');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;

        return gameScene?.level
          ? {
              levelId: gameScene.level.id,
              index: gameScene.level.index,
              authoring: gameScene.level.authoring,
            }
          : null;
      }),
    )
    .toEqual({
      levelId: 'grim-porch',
      index: 1,
      authoring: 'tiled',
    });

  await page.evaluate(() => {
    const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
    const collectible = gameScene?.collectibles?.[0];

    if (collectible && gameScene?.player) {
      gameScene.player.setPosition(collectible.x, collectible.y);
    }
  });
  await page.waitForTimeout(150);

  await page.evaluate(() => {
    const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
    const secret = gameScene?.secrets?.[0];

    if (secret && gameScene?.player) {
      gameScene.player.setPosition(secret.x, secret.y);
    }
  });
  await page.waitForTimeout(150);

  await page.evaluate(() => {
    const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
    gameScene?.handleLevelComplete();
  });

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;

        return gameScene?.level
          ? {
              levelId: gameScene.level.id,
              index: gameScene.level.index,
              authoring: gameScene.level.authoring,
            }
          : null;
      }),
    )
    .toEqual({
      levelId: 'spiked-hall',
      index: 2,
      authoring: 'tiled',
    });

  await page.evaluate(() => {
    const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
    gameScene?.scene.stop('ui');
    gameScene?.scene.stop('game');
    gameScene?.scene.start('level-select');
  });

  await expectScene(page, 'level-select');

  await page.evaluate(() => {
    const levelSelectScene = window.__JUSTPLAY__?.scene.getScene('level-select') as any;
    levelSelectScene?.setSelectedLevel(1);
  });

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const levelSelectScene = window.__JUSTPLAY__?.scene.getScene('level-select') as any;

        return levelSelectScene
          ? {
              clear: levelSelectScene.clearRow?.valueText?.text ?? null,
              rank: levelSelectScene.rankRow?.valueText?.text ?? null,
              hasBestTime: (levelSelectScene.timeRow?.valueText?.text ?? '--') !== '--',
              bestLives: levelSelectScene.livesRow?.valueText?.text ?? null,
              relics: levelSelectScene.relicsRow?.valueText?.text ?? null,
              secrets: levelSelectScene.secretsRow?.valueText?.text ?? null,
            }
          : null;
      }),
    )
    .toEqual({
      clear: 'Clear',
      rank: 'Gold',
      hasBestTime: true,
      bestLives: '5',
      relics: '1/1',
      secrets: '1/1',
    });

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);
      const activeProfile = snapshot?.profiles?.[snapshot.activeProfileId];

      return activeProfile
        ? {
            completedStageOne: activeProfile.keys.completedLevelIds.includes('grim-porch'),
            hasBestTime: typeof activeProfile.keys.bestTimesByLevelId['grim-porch'] === 'number',
            bestLivesRemaining: activeProfile.keys.bestLivesRemainingByLevelId['grim-porch'] ?? null,
            collectibleIds: activeProfile.keys.collectibleIds ?? [],
            secretIds: activeProfile.keys.secretIds ?? [],
          }
        : null;
    })
    .toEqual({
      completedStageOne: true,
      hasBestTime: true,
      bestLivesRemaining: 5,
      collectibleIds: ['grim-porch:collectible:lantern-relic'],
      secretIds: ['grim-porch:secret:chimney-gap'],
    });

  await page.evaluate(() => {
    const levelSelectScene = window.__JUSTPLAY__?.scene.getScene('level-select') as any;
    levelSelectScene?.scene.start('platform-archive');
  });
  await expectScene(page, 'platform-archive');
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'Lantern Reliquary', 'includes'))
    .toBe(true);
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'Chimney Gap', 'includes'))
    .toBe(true);

  await page.evaluate(() => {
    const archiveScene = window.__JUSTPLAY__?.scene.getScene('platform-archive') as any;
    archiveScene?.setArchiveMode('achievements');
  });
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'First Relic', 'includes'))
    .toBe(true);
  await expect
    .poll(async () => sceneHasText(page, 'platform-archive', 'First Secret', 'includes'))
    .toBe(true);
});

test('shows chapter 1 results after clearing stage 4 and continues into authored chapter 2', async ({ page }) => {
  await gotoHub(page);

  await clickCanvas(page, 640, 380);
  await expectScene(page, 'keys-menu');

  await page.evaluate(() => {
    const keysMenuScene = window.__JUSTPLAY__?.scene.getScene('keys-menu') as any;
    keysMenuScene?.scene.start('game', { levelIndex: 1 });
  });
  await expectScene(page, 'game');

  for (const expectedLevelIndex of [2, 3, 4]) {
    await page.evaluate(() => {
      const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
      gameScene?.handleLevelComplete();
    });

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
          return gameScene?.level?.index ?? null;
        }),
      )
      .toBe(expectedLevelIndex);
  }

  await page.evaluate(() => {
    const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
    gameScene?.handleLevelComplete();
  });

  await expectScene(page, 'keys-chapter-results');
  await expect.poll(async () => sceneHasText(page, 'keys-chapter-results', 'Chapter I Sealed')).toBe(true);
  await expect.poll(async () => sceneHasText(page, 'keys-chapter-results', 'Continue Campaign')).toBe(true);
  await expect
    .poll(async () => sceneHasText(page, 'keys-chapter-results', 'Chapter II - Bell Relay', 'includes'))
    .toBe(true);

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);
      const activeProfile = snapshot?.profiles?.[snapshot.activeProfileId];

      return activeProfile
        ? {
            hasChapterAchievement: Boolean(activeProfile.achievements['keys.chapter-one-clear']?.unlockedAt),
            hasChapterCodex: Boolean(activeProfile.codexEntries['keys.attic-vigil']),
          }
        : null;
    })
    .toEqual({
      hasChapterAchievement: true,
      hasChapterCodex: true,
    });

  await page.evaluate(() => {
    const resultsScene = window.__JUSTPLAY__?.scene.getScene('keys-chapter-results') as any;
    resultsScene?.scene.start('game', { levelIndex: 5 });
  });

  await expectScene(page, 'game');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;

        return gameScene?.level
          ? {
              levelId: gameScene.level.id,
              index: gameScene.level.index,
              authoring: gameScene.level.authoring,
            }
          : null;
      }),
    )
    .toEqual({
      levelId: 'ash-checkpoint',
      index: 5,
      authoring: 'tiled',
    });
});

test('shows chapter 2 results after clearing stage 8 and continues into authored chapter 3', async ({ page }) => {
  await gotoHub(page);

  await clickCanvas(page, 640, 380);
  await expectScene(page, 'keys-menu');

  await page.evaluate(() => {
    const keysMenuScene = window.__JUSTPLAY__?.scene.getScene('keys-menu') as any;
    keysMenuScene?.scene.start('game', { levelIndex: 5 });
  });
  await expectScene(page, 'game');

  for (const expectedLevelIndex of [6, 7, 8]) {
    await page.evaluate(() => {
      const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
      gameScene?.handleLevelComplete();
    });

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
          return gameScene?.level?.index ?? null;
        }),
      )
      .toBe(expectedLevelIndex);
  }

  await page.evaluate(() => {
    const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
    gameScene?.handleLevelComplete();
  });

  await expectScene(page, 'keys-chapter-results');
  await expect.poll(async () => sceneHasText(page, 'keys-chapter-results', 'Chapter II Routed')).toBe(true);
  await expect
    .poll(async () => sceneHasText(page, 'keys-chapter-results', 'Chapter III - Last Wake', 'includes'))
    .toBe(true);

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);
      const activeProfile = snapshot?.profiles?.[snapshot.activeProfileId];

      return activeProfile
        ? {
            hasChapterAchievement: Boolean(activeProfile.achievements['keys.chapter-two-clear']?.unlockedAt),
            hasChapterCodex: Boolean(activeProfile.codexEntries['keys.relay-vigil']),
          }
        : null;
    })
    .toEqual({
      hasChapterAchievement: true,
      hasChapterCodex: true,
    });

  await page.evaluate(() => {
    const resultsScene = window.__JUSTPLAY__?.scene.getScene('keys-chapter-results') as any;
    resultsScene?.scene.start('game', { levelIndex: 9 });
  });

  await expectScene(page, 'game');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;

        return gameScene?.level
          ? {
              levelId: gameScene.level.id,
              index: gameScene.level.index,
              authoring: gameScene.level.authoring,
            }
          : null;
      }),
    )
    .toEqual({
      levelId: 'twin-bells',
      index: 9,
      authoring: 'tiled',
    });
});

test('shows final chapter results after clearing stage 12 and seals the campaign archive', async ({ page }) => {
  await gotoHub(page);

  await clickCanvas(page, 640, 380);
  await expectScene(page, 'keys-menu');

  await page.evaluate(() => {
    const keysMenuScene = window.__JUSTPLAY__?.scene.getScene('keys-menu') as any;
    keysMenuScene?.scene.start('game', { levelIndex: 9 });
  });
  await expectScene(page, 'game');

  for (const expectedLevelIndex of [10, 11, 12]) {
    await page.evaluate(() => {
      const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
      gameScene?.handleLevelComplete();
    });

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
          return gameScene?.level?.index ?? null;
        }),
      )
      .toBe(expectedLevelIndex);
  }

  await page.evaluate(() => {
    const gameScene = window.__JUSTPLAY__?.scene.getScene('game') as any;
    gameScene?.handleLevelComplete();
  });

  await expectScene(page, 'keys-chapter-results');
  await expect.poll(async () => sceneHasText(page, 'keys-chapter-results', 'Chapter III Closed')).toBe(true);
  await expect
    .poll(async () => sceneHasText(page, 'keys-chapter-results', 'campaign end', 'includes'))
    .toBe(true);

  await expect
    .poll(async () => {
      const snapshot = await readPlatformSnapshot(page);
      const activeProfile = snapshot?.profiles?.[snapshot.activeProfileId];

      return activeProfile
        ? {
            hasCampaignAchievement: Boolean(activeProfile.achievements['keys.campaign-clear']?.unlockedAt),
            hasFinalCodex: Boolean(activeProfile.codexEntries['keys.end-of-wake']),
          }
        : null;
    })
    .toEqual({
      hasCampaignAchievement: true,
      hasFinalCodex: true,
    });

  await page.evaluate(() => {
    const resultsScene = window.__JUSTPLAY__?.scene.getScene('keys-chapter-results') as any;
    resultsScene?.scene.start('keys-menu');
  });

  await expectScene(page, 'keys-menu');
  await expect
    .poll(async () => sceneHasText(page, 'keys-menu', 'Authored Chapters I-III', 'includes'))
    .toBe(true);
});
