import Phaser from 'phaser';

import { codexStore, levelSystem, saveSystem, statsStore } from '../core/gameServices';
import { keysSession } from '../core/keysSession';
import { formatDiscoveryLabel, getChapterDiscoveryProgress } from '../levels/keysDiscoveries';
import { NARRATIVE_TEXT_BANK } from '../core/NarrativeTextBank';
import { SCENE_KEYS } from '../core/sceneKeys';
import { formatChapterRank, summarizeLevelRanks } from '../levels/keysRanking';
import { DataRow } from '../ui/DataRow';
import { MenuButton } from '../ui/MenuButton';
import { PanelFrame } from '../ui/PanelFrame';

export class KeysMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.KEYS_MENU);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);
    statsStore.recordSceneVisit(SCENE_KEYS.KEYS_MENU);
    codexStore.unlock('keys.foyer-of-ash');

    this.cameras.main.setBackgroundColor('#120d17');
    this.add.rectangle(640, 360, 1280, 720, 0x120d17, 1);
    this.add.circle(960, 120, 96, 0x5a3a5c, 0.22);
    this.add.circle(260, 170, 130, 0x275248, 0.14);
    this.add.rectangle(640, 600, 1280, 200, 0x171019, 1);

    if (this.textures.exists('ui-keys-gate')) {
      this.add.image(980, 178, 'ui-keys-gate').setDisplaySize(112, 112).setAlpha(0.82);
    }

    this.add
      .text(640, 146, NARRATIVE_TEXT_BANK.keys.title, {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '62px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 196, NARRATIVE_TEXT_BANK.keys.support, {
        align: 'center',
        color: '#b9ad9e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5);

    this.add
      .text(640, 246, this.buildProgressLabel(), {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '20px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 278, this.buildRunLabel(), {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
      })
      .setOrigin(0.5);

    new MenuButton(this, 340, 360, 340, this.buildPrimaryButtonLabel(), () => {
      const runState = keysSession.hasActiveRun()
        ? keysSession.getState()
        : keysSession.startRun(this.getAuthoredLevels()[0]?.index ?? 1);

      this.scene.start(SCENE_KEYS.GAME, {
        levelIndex: runState.currentLevelIndex,
      });
    });

    new MenuButton(this, 340, 440, 340, 'Stage Select', () => {
      this.scene.start(SCENE_KEYS.LEVEL_SELECT);
    });

    new MenuButton(this, 340, 520, 340, 'Reset Keys Progress', () => {
      saveSystem.reset();
      keysSession.reset();
      this.scene.restart();
    });

    new MenuButton(this, 340, 600, 220, 'Back', () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });

    this.createChapterPanel();
  }

  private createChapterPanel(): void {
    const chapterLevels = this.getAuthoredLevels();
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

    const panel = new PanelFrame(this, 965, 432, {
      width: 430,
      height: 408,
      title: 'Authored Chapters I-III',
      subtitle: 'The full 12-stage campaign now runs from Tiled JSON with chapter results and discovery tracking end to end.',
      titleY: -148,
      subtitleY: -108,
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        wordWrap: { width: 300 },
      },
    });

    panel.add(
      new DataRow(this, 0, -28, {
        width: 320,
        label: 'Authored Progress',
        value: `${completedLevels}/${chapterLevels.length} cleared`,
        divider: true,
      }),
    );

    panel.add(
      new DataRow(this, 0, 18, {
        width: 320,
        label: 'Authored Rank',
        value: formatChapterRank(rankSummary.chapterRank),
        divider: true,
      }),
    );

    panel.add(
      new DataRow(this, 0, 64, {
        width: 320,
        label: 'Medals',
        value: `G ${rankSummary.gold}  |  S ${rankSummary.silver}  |  C ${rankSummary.bronze}`,
        divider: true,
      }),
    );

    panel.add(
      new DataRow(this, 0, 110, {
        width: 320,
        label: 'Discoveries',
        value: `${formatDiscoveryLabel(discoveryProgress.collectibles, 'relics')}  |  ${formatDiscoveryLabel(discoveryProgress.secrets, 'secrets')}`,
        divider: true,
      }),
    );

    panel.add(
      new DataRow(this, 0, 156, {
        width: 320,
        label: 'Fastest Stage',
        value: bestStageTime === null ? '--' : this.formatElapsed(bestStageTime),
        divider: true,
      }),
    );

    panel.add(
      new DataRow(this, 0, 202, {
        width: 320,
        label: 'Run State',
        value: this.buildChapterRunLabel(),
      }),
    );

    panel.add(
      this.add
        .text(
          0,
          232,
          'Authoring cadence:\n1-4. onboarding, hazards, switches, box routes\n5-8. checkpoints, combo routes, forks, relay finish\n9-12. twin bells, double keys, wake climb, final gauntlet\n\nRanking target:\nGold = clean run under par  |  Silver = controlled clear',
          {
            align: 'center',
            color: '#d7cab7',
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '16px',
            lineSpacing: 4,
            wordWrap: { width: 300 },
          },
        )
        .setOrigin(0.5),
    );
  }

  private getAuthoredLevels() {
    return levelSystem.getLevels().filter((level) => level.authoring === 'tiled');
  }

  private buildPrimaryButtonLabel(): string {
    if (!keysSession.hasActiveRun()) {
      return 'Start Campaign';
    }

    return 'Resume Campaign';
  }

  private buildProgressLabel(): string {
    return `Cleared stages: ${levelSystem.getCompletedLevelCount()}/${levelSystem.getTotalLevels()}  |  Unlocked stages: ${levelSystem.getUnlockedLevel()}/${levelSystem.getTotalLevels()}`;
  }

  private buildRunLabel(): string {
    if (!keysSession.hasActiveRun()) {
      return 'All three chapters now run from authored tilemaps with the full campaign framed as one curated route.';
    }

    const runState = keysSession.getState();
    return `Active run: stage ${runState.currentLevelIndex}  |  Lives left: ${runState.livesRemaining}/${runState.maxLives}`;
  }

  private buildChapterRunLabel(): string {
    if (!keysSession.hasActiveRun()) {
      return 'Fresh';
    }

    const runState = keysSession.getState();
    return `Stage ${runState.currentLevelIndex}  |  ${runState.livesRemaining}/${runState.maxLives} lives`;
  }

  private formatElapsed(elapsedMs: number): string {
    const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
