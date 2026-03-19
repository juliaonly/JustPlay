import Phaser from 'phaser';

import { achievementsStore, codexStore, levelSystem, saveSystem, statsStore } from '../core/gameServices';
import { NARRATIVE_TEXT_BANK } from '../core/NarrativeTextBank';
import { keysSession } from '../core/keysSession';
import { getChapterDiscoveryProgress } from '../levels/keysDiscoveries';
import { formatChapterRank, summarizeLevelRanks } from '../levels/keysRanking';
import type { LevelDefinition } from '../types/level';
import { DataRow } from '../ui/DataRow';
import { MenuButton } from '../ui/MenuButton';
import { PanelFrame } from '../ui/PanelFrame';
import { SCENE_KEYS } from '../core/sceneKeys';

interface KeysChapterResultsData {
  chapterId?: string;
  chapterLabel?: string;
  nextLevelIndex?: number | null;
}

export class KeysChapterResultsScene extends Phaser.Scene {
  private chapterId = 'chapter-1';
  private chapterLabel = 'Chapter I - Foyer of Ash';
  private nextLevelIndex: number | null = null;

  constructor() {
    super(SCENE_KEYS.KEYS_CHAPTER_RESULTS);
  }

  init(data: KeysChapterResultsData = {}): void {
    this.chapterId = data.chapterId ?? 'chapter-1';
    this.chapterLabel = data.chapterLabel ?? 'Chapter I - Foyer of Ash';
    this.nextLevelIndex = data.nextLevelIndex ?? null;
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.UI);
    this.scene.stop(SCENE_KEYS.PAUSE);
    statsStore.recordSceneVisit(SCENE_KEYS.KEYS_CHAPTER_RESULTS);

    const chapterLevels = this.getChapterLevels();
    const nextLevel = this.getNextLevel();
    const rankSummary = summarizeLevelRanks(
      chapterLevels,
      (levelId) => saveSystem.getLevelResult(levelId),
    );
    const discoveryProgress = getChapterDiscoveryProgress(
      chapterLevels,
      saveSystem.getCollectibleIds(),
      saveSystem.getSecretIds(),
    );
    const completedLevels = chapterLevels.filter((level) =>
      saveSystem.read().completedLevelIds.includes(level.id),
    ).length;
    const bestStageTime = chapterLevels
      .map((level) => saveSystem.getLevelResult(level.id)?.bestTimeMs ?? null)
      .filter((value): value is number => value !== null)
      .sort((left, right) => left - right)[0] ?? null;

    const unlockMessages = this.unlockChapterRewards(discoveryProgress, nextLevel);

    this.cameras.main.setBackgroundColor('#120d17');
    this.add.rectangle(640, 360, 1280, 720, 0x120d17, 1);
    this.add.circle(970, 126, 110, 0x5a3a5c, 0.22);
    this.add.circle(248, 154, 136, 0x275248, 0.14);
    this.add.rectangle(640, 606, 1280, 184, 0x171019, 1);

    if (this.textures.exists('ui-keys-gate')) {
      this.add.image(998, 176, 'ui-keys-gate').setDisplaySize(118, 118).setAlpha(0.84);
    }

    this.add
      .text(640, 120, this.getChapterClearTitle(), {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '58px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 168, this.chapterLabel, {
        color: '#e1cfb0',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 204, this.getChapterClearSupport(), {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5);

    const panel = new PanelFrame(this, 640, 402, {
      width: 580,
      height: 360,
      title: 'Chapter Summary',
      subtitle: this.buildSummarySubtitle(nextLevel),
      titleY: -140,
      subtitleY: -104,
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        wordWrap: { width: 420 },
      },
    });

    panel.add(
      new DataRow(this, 0, -26, {
        width: 430,
        label: 'Chapter Rank',
        value: formatChapterRank(rankSummary.chapterRank),
        divider: true,
      }),
    );
    panel.add(
      new DataRow(this, 0, 20, {
        width: 430,
        label: 'Stages Cleared',
        value: `${completedLevels}/${chapterLevels.length}`,
        divider: true,
      }),
    );
    panel.add(
      new DataRow(this, 0, 66, {
        width: 430,
        label: 'Medals',
        value: `G ${rankSummary.gold}  |  S ${rankSummary.silver}  |  C ${rankSummary.bronze}`,
        divider: true,
      }),
    );
    panel.add(
      new DataRow(this, 0, 112, {
        width: 430,
        label: 'Discoveries',
        value: `${discoveryProgress.collectibles.found}/${discoveryProgress.collectibles.total} relics  |  ${discoveryProgress.secrets.found}/${discoveryProgress.secrets.total} secrets`,
        divider: true,
      }),
    );
    panel.add(
      new DataRow(this, 0, 158, {
        width: 430,
        label: 'Fastest Stage',
        value: bestStageTime === null ? '--' : this.formatElapsed(bestStageTime),
      }),
    );

    panel.add(
      this.add
        .text(
          0,
          228,
          unlockMessages.join('\n'),
          {
            align: 'center',
            color: '#d7cab7',
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '16px',
            lineSpacing: 4,
            wordWrap: { width: 420 },
          },
        )
        .setOrigin(0.5),
    );

    if (this.nextLevelIndex !== null) {
      new MenuButton(this, 382, 632, 300, 'Continue Campaign', () => {
        this.scene.start(SCENE_KEYS.GAME, { levelIndex: this.nextLevelIndex });
      });
    }

    new MenuButton(this, this.nextLevelIndex !== null ? 640 : 490, 632, 240, 'Replay Chapter', () => {
      const firstChapterLevel = chapterLevels[0]?.index ?? 1;
      keysSession.startRun(firstChapterLevel);
      this.scene.start(SCENE_KEYS.LEVEL_SELECT);
    });

    new MenuButton(this, this.nextLevelIndex !== null ? 898 : 790, 632, 220, 'Keys Menu', () => {
      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });
  }

  private getChapterLevels(): LevelDefinition[] {
    return levelSystem.getLevels().filter((level) => level.chapterId === this.chapterId);
  }

  private getNextLevel(): LevelDefinition | null {
    return this.nextLevelIndex === null ? null : levelSystem.getLevel(this.nextLevelIndex);
  }

  private getChapterClearTitle(): string {
    if (this.chapterId === 'chapter-2') {
      return NARRATIVE_TEXT_BANK.keys.chapterTwoClearTitle;
    }

    if (this.chapterId === 'chapter-3') {
      return NARRATIVE_TEXT_BANK.keys.chapterThreeClearTitle;
    }

    return NARRATIVE_TEXT_BANK.keys.chapterClearTitle;
  }

  private getChapterClearSupport(): string {
    if (this.chapterId === 'chapter-2') {
      return NARRATIVE_TEXT_BANK.keys.chapterTwoClearSupport;
    }

    if (this.chapterId === 'chapter-3') {
      return NARRATIVE_TEXT_BANK.keys.chapterThreeClearSupport;
    }

    return NARRATIVE_TEXT_BANK.keys.chapterClearSupport;
  }

  private buildSummarySubtitle(nextLevel: LevelDefinition | null): string {
    if (nextLevel?.authoring === 'tiled') {
      return `This authored chapter now hands off to ${nextLevel.chapterLabel ?? `Stage ${nextLevel.index}`} instead of dropping into legacy content.`;
    }

    if (nextLevel) {
      return 'This authored chapter now closes cleanly before the late legacy campaign resumes.';
    }

    return 'This authored chapter seals the full campaign and leaves the archive with a complete run record.';
  }

  private unlockChapterRewards(
    discoveryProgress: ReturnType<typeof getChapterDiscoveryProgress>,
    nextLevel: LevelDefinition | null,
  ): string[] {
    const nextRouteLabel = nextLevel
      ? nextLevel.authoring === 'tiled'
        ? nextLevel.chapterLabel ?? `Stage ${nextLevel.index}`
        : 'the late legacy campaign'
      : 'the campaign end';
    const messages = [
      `Campaign route: ${this.chapterLabel} now hands off to ${nextRouteLabel}.`,
    ];

    if (this.chapterId === 'chapter-2') {
      if (!achievementsStore.isUnlocked('keys.chapter-two-clear')) {
        achievementsStore.unlock('keys.chapter-two-clear');
        messages.push('Achievement unlocked: Bell Relay');
      } else {
        messages.push('Achievement retained: Bell Relay');
      }

      if (!codexStore.hasEntry('keys.relay-vigil')) {
        codexStore.unlock('keys.relay-vigil');
        messages.push('Codex entry unlocked: Relay Vigil');
      } else {
        messages.push('Codex entry retained: Relay Vigil');
      }

      return messages;
    }

    if (this.chapterId === 'chapter-3') {
      if (achievementsStore.isUnlocked('keys.campaign-clear')) {
        messages.push('Campaign achievement confirmed: Last Vigil');
      } else {
        achievementsStore.unlock('keys.campaign-clear');
        messages.push('Campaign achievement unlocked: Last Vigil');
      }

      if (!codexStore.hasEntry('keys.end-of-wake')) {
        codexStore.unlock('keys.end-of-wake');
        messages.push('Codex entry unlocked: End of Wake');
      } else {
        messages.push('Codex entry retained: End of Wake');
      }

      return messages;
    }

    if (!achievementsStore.isUnlocked('keys.chapter-one-clear')) {
      achievementsStore.unlock('keys.chapter-one-clear');
      messages.push('Achievement unlocked: Foyer Sealed');
    } else {
      messages.push('Achievement retained: Foyer Sealed');
    }

    if (!codexStore.hasEntry('keys.attic-vigil')) {
      codexStore.unlock('keys.attic-vigil');
      messages.push('Codex entry unlocked: Attic Vigil');
    } else {
      messages.push('Codex entry retained: Attic Vigil');
    }

    const foundAllDiscoveries =
      discoveryProgress.collectibles.total > 0
      && discoveryProgress.collectibles.found === discoveryProgress.collectibles.total
      && discoveryProgress.secrets.total > 0
      && discoveryProgress.secrets.found === discoveryProgress.secrets.total;

    if (foundAllDiscoveries) {
      if (!achievementsStore.isUnlocked('keys.chapter-one-archive')) {
        achievementsStore.unlock('keys.chapter-one-archive');
        messages.push('Perfect archive unlocked: Reliquary Ledger');
      }

      if (!codexStore.hasEntry('keys.reliquary-ledger')) {
        codexStore.unlock('keys.reliquary-ledger');
      }
    } else {
      messages.push('Perfect archive route: recover every relic and secret in Chapter I.');
    }

    return messages;
  }

  private formatElapsed(elapsedMs: number): string {
    const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
