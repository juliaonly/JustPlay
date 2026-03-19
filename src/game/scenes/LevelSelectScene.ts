import Phaser from 'phaser';

import { levelSystem, saveSystem } from '../core/gameServices';
import { keysSession } from '../core/keysSession';
import { getLevelDiscoveryProgress } from '../levels/keysDiscoveries';
import {
  describeLevelRankTargets,
  formatLevelRank,
  getLevelRank,
  getLevelRankBadge,
  getLevelRankColor,
} from '../levels/keysRanking';
import { SCENE_KEYS } from '../core/sceneKeys';
import type { LevelDefinition } from '../types/level';
import { DataRow } from '../ui/DataRow';
import { MenuButton } from '../ui/MenuButton';
import { PanelFrame } from '../ui/PanelFrame';

export class LevelSelectScene extends Phaser.Scene {
  private readonly stageButtons = new Map<number, MenuButton>();
  private readonly stageBadges = new Map<number, Phaser.GameObjects.Text>();
  private selectedLevelIndex = 1;
  private selectedLevelNameText!: Phaser.GameObjects.Text;
  private selectedLevelHintText!: Phaser.GameObjects.Text;
  private sourceRow!: DataRow;
  private clearRow!: DataRow;
  private rankRow!: DataRow;
  private timeRow!: DataRow;
  private fallsRow!: DataRow;
  private livesRow!: DataRow;
  private relicsRow!: DataRow;
  private secretsRow!: DataRow;
  private playSelectedButton!: MenuButton;

  constructor() {
    super(SCENE_KEYS.LEVEL_SELECT);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);

    const levels = levelSystem.getLevels();
    const highestUnlocked = levelSystem.getHighestUnlockedPlayable();
    const initialLevelIndex = Phaser.Math.Clamp(
      keysSession.hasActiveRun() ? keysSession.getState().currentLevelIndex : highestUnlocked,
      1,
      levels.length,
    );

    this.cameras.main.setBackgroundColor('#0f0b12');
    this.add.rectangle(640, 360, 1280, 720, 0x0f0b12, 1);
    this.add.circle(220, 110, 96, 0x55395d, 0.18);
    this.add.circle(1080, 166, 126, 0x2b574c, 0.16);
    this.add.rectangle(640, 644, 1280, 152, 0x171019, 1);

    this.add
      .text(640, 88, 'Keys Stage Select', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '54px',
      })
      .setOrigin(0.5);

    this.add
      .text(
        640,
        132,
        'The full campaign is authored from Tiled JSON. Ranks derive from best time, falls, and lives remaining.',
        {
          align: 'center',
          color: '#b9ad9e',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '20px',
        },
      )
      .setOrigin(0.5);

    this.add
      .text(262, 176, 'Chapters I-II  |  Authored Route', {
        color: '#e1cfb0',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
      })
      .setOrigin(0.5);

    this.add
      .text(262, 430, 'Chapter III  |  Final Wake', {
        color: '#c0b19b',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
      })
      .setOrigin(0.5);

    this.add.rectangle(355, 360, 550, 454, 0x17111a, 0.94).setStrokeStyle(2, 0xf4ecde, 0.12);
    this.add.rectangle(935, 360, 520, 470, 0x17111a, 0.94).setStrokeStyle(2, 0xf4ecde, 0.12);

    this.buildStageButtons(levels);
    this.buildDetailPanel();

    this.playSelectedButton = new MenuButton(this, 935, 620, 280, 'Play Selected', () => {
      this.startSelectedLevel();
    });

    new MenuButton(this, 935, 682, 220, 'Back', () => {
      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });

    this.setSelectedLevel(initialLevelIndex);
  }

  private buildStageButtons(levels: readonly LevelDefinition[]): void {
    const xPositions = [220, 490];
    const startY = 220;
    const rowSpacing = 58;

    levels.forEach((level, position) => {
      const column = position % 2;
      const row = Math.floor(position / 2);
      const x = xPositions[column];
      const y = startY + row * rowSpacing;
      const unlocked = levelSystem.isUnlocked(level.index);
      const button = new MenuButton(
        this,
        x,
        y,
        240,
        unlocked ? `${level.index}. ${level.name}` : `${level.index}. Locked`,
        () => {
          this.setSelectedLevel(level.index);
          this.startSelectedLevel();
        },
        !unlocked,
      );

      button.on('pointerover', () => {
        this.setSelectedLevel(level.index);
      });
      button.on('pointerdown', () => {
        this.setSelectedLevel(level.index);
      });

      this.stageButtons.set(level.index, button);

      const rank = getLevelRank(level, saveSystem.getLevelResult(level.id));
      const badge = this.add
        .text(x + 96, y, getLevelRankBadge(rank), {
          color: getLevelRankColor(rank),
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '15px',
        })
        .setOrigin(1, 0.5);
      this.stageBadges.set(level.index, badge);
    });
  }

  private buildDetailPanel(): void {
    const panel = new PanelFrame(this, 935, 360, {
      width: 490,
      height: 470,
      title: 'Stage Detail',
      subtitle: 'All 12 stages now resolve through authored data, chapter framing, and persistent results.',
      titleY: -170,
      subtitleY: -132,
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        wordWrap: { width: 340 },
      },
    });

    this.selectedLevelNameText = this.add.text(0, -88, '', {
      align: 'center',
      color: '#f4ecde',
      fontFamily: 'Georgia, Trebuchet MS, serif',
      fontSize: '28px',
      wordWrap: { width: 360 },
    });
    this.selectedLevelNameText.setOrigin(0.5);
    panel.add(this.selectedLevelNameText);

    this.sourceRow = new DataRow(this, 0, -24, {
      width: 350,
      label: 'Source',
      divider: true,
    });
    panel.add(this.sourceRow);

    this.clearRow = new DataRow(this, 0, 22, {
      width: 350,
      label: 'Clear',
      divider: true,
    });
    panel.add(this.clearRow);

    this.rankRow = new DataRow(this, 0, 68, {
      width: 350,
      label: 'Rank',
      divider: true,
    });
    panel.add(this.rankRow);

    this.timeRow = new DataRow(this, 0, 114, {
      width: 350,
      label: 'Best Time',
      divider: true,
    });
    panel.add(this.timeRow);

    this.fallsRow = new DataRow(this, 0, 160, {
      width: 350,
      label: 'Best Falls',
      divider: true,
    });
    panel.add(this.fallsRow);

    this.livesRow = new DataRow(this, 0, 206, {
      width: 350,
      label: 'Best Lives',
      divider: true,
    });
    panel.add(this.livesRow);

    this.relicsRow = new DataRow(this, 0, 252, {
      width: 350,
      label: 'Relics',
      divider: true,
    });
    panel.add(this.relicsRow);

    this.secretsRow = new DataRow(this, 0, 298, {
      width: 350,
      label: 'Secrets',
    });
    panel.add(this.secretsRow);

    this.selectedLevelHintText = this.add.text(
      0,
      352,
      '',
      {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        lineSpacing: 4,
        wordWrap: { width: 360 },
      },
    );
    this.selectedLevelHintText.setOrigin(0.5);
    panel.add(this.selectedLevelHintText);
  }

  private setSelectedLevel(levelIndex: number): void {
    this.selectedLevelIndex = levelIndex;

    this.stageButtons.forEach((button, candidateIndex) => {
      button.setSelected(candidateIndex === levelIndex);
    });

    const level = levelSystem.getLevel(levelIndex);
    const levelResult = saveSystem.getLevelResult(level.id);
    const isUnlocked = levelSystem.isUnlocked(level.index);
    const isCompleted = saveSystem.read().completedLevelIds.includes(level.id);
    const levelRank = getLevelRank(level, levelResult);
    const sourceLabel = level.authoring === 'tiled' ? 'Authored Tilemaps' : 'Legacy Blockout';
    const discoveryProgress = getLevelDiscoveryProgress(
      level,
      saveSystem.getCollectibleIds(),
      saveSystem.getSecretIds(),
    );

    this.selectedLevelNameText.setText(`Stage ${level.index}: ${level.name}`);
    this.sourceRow.setValue(sourceLabel);
    this.clearRow.setValue(isCompleted ? 'Clear' : isUnlocked ? 'Pending' : 'Locked');
    this.rankRow.setValue(formatLevelRank(levelRank));
    this.timeRow.setValue(levelResult?.bestTimeMs === null || levelResult?.bestTimeMs === undefined
      ? '--'
      : this.formatElapsed(levelResult.bestTimeMs));
    this.fallsRow.setValue(levelResult?.bestDeaths === null || levelResult?.bestDeaths === undefined
      ? '--'
      : String(levelResult.bestDeaths));
    this.livesRow.setValue(levelResult?.bestLivesRemaining === null || levelResult?.bestLivesRemaining === undefined
      ? '--'
      : String(levelResult.bestLivesRemaining));
    this.relicsRow.setValue(`${discoveryProgress.collectibles.found}/${discoveryProgress.collectibles.total}`);
    this.secretsRow.setValue(`${discoveryProgress.secrets.found}/${discoveryProgress.secrets.total}`);
    this.selectedLevelHintText.setText(this.buildHintLabel(level, isUnlocked));

    this.playSelectedButton.setDisabled(!isUnlocked);
    this.playSelectedButton.setLabel(isUnlocked ? `Play Stage ${level.index}` : `Stage ${level.index} Locked`);
  }

  private startSelectedLevel(): void {
    if (!levelSystem.isUnlocked(this.selectedLevelIndex)) {
      return;
    }

    keysSession.startRun(this.selectedLevelIndex);
    this.scene.start(SCENE_KEYS.GAME, { levelIndex: this.selectedLevelIndex });
  }

  private buildHintLabel(level: LevelDefinition, isUnlocked: boolean): string {
    if (!isUnlocked) {
      return 'Locked until the previous stage is cleared. Results remain visible after each authored run.';
    }

    const chapterLabel = level.chapterLabel ?? 'Authored Campaign';

    if (level.authoring === 'tiled') {
      return `${chapterLabel}\n${level.hint}\n\nRank targets: ${describeLevelRankTargets(level)}\n\nAuthored slice target: all three chapters now carry pacing, discoveries, result tracking, and runtime tilemap backdrop through the full campaign.`;
    }

    return `${chapterLabel}\n${level.hint}\n\nRank targets: ${describeLevelRankTargets(level)}\n\nLegacy fallback stage kept online for compatibility only.`;
  }

  private formatElapsed(elapsedMs: number): string {
    const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
