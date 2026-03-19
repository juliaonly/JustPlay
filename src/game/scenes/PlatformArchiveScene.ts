import Phaser from 'phaser';

import {
  formatAdventureLabel,
  formatAdventureObjective,
  formatAdventureResumePoint,
} from '../adventure/adventureConfig';
import {
  achievementsStore,
  codexStore,
  profileSaveSystem,
  statsStore,
} from '../core/gameServices';
import { NARRATIVE_TEXT_BANK } from '../core/NarrativeTextBank';
import type { PlatformAchievement, PlatformCodexEntry, PlatformProfile } from '../core/ProfileSaveSystem';
import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';
import { PanelFrame } from '../ui/PanelFrame';

type ArchiveMode = 'codex' | 'achievements' | 'stats';

interface ArchiveDisplayEntry {
  label: string;
  title: string;
  meta: string;
  body: string;
}

export class PlatformArchiveScene extends Phaser.Scene {
  private readonly modeButtons = new Map<ArchiveMode, MenuButton>();
  private readonly entryButtons: MenuButton[] = [];
  private archiveMode: ArchiveMode = 'codex';
  private selectedEntryIndex = 0;
  private activeProfile!: PlatformProfile;
  private codexEntries: PlatformCodexEntry[] = [];
  private achievements: PlatformAchievement[] = [];
  private listTitleText!: Phaser.GameObjects.Text;
  private listSummaryText!: Phaser.GameObjects.Text;
  private detailTitleText!: Phaser.GameObjects.Text;
  private detailMetaText!: Phaser.GameObjects.Text;
  private detailBodyText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.PLATFORM_ARCHIVE);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);
    this.scene.stop(SCENE_KEYS.GAME);
    statsStore.recordSceneVisit(SCENE_KEYS.PLATFORM_ARCHIVE);

    this.activeProfile = profileSaveSystem.getActiveProfile();
    this.codexEntries = codexStore.listEntries();
    this.achievements = achievementsStore.list();

    this.cameras.main.setBackgroundColor('#0f0b12');
    this.add.rectangle(640, 360, 1280, 720, 0x0f0b12, 1);
    this.add.circle(980, 132, 108, 0x4f335f, 0.24);
    this.add.circle(264, 150, 144, 0x274b42, 0.18);
    this.add.rectangle(640, 620, 1280, 170, 0x17111a, 1);

    this.add
      .text(640, 92, NARRATIVE_TEXT_BANK.platform.archiveTitle, {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '56px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 134, NARRATIVE_TEXT_BANK.platform.archiveSubtitle, {
        align: 'center',
        color: '#b9ad9e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        wordWrap: { width: 860 },
      })
      .setOrigin(0.5);

    this.add
      .text(640, 178, this.buildHeaderLabel(), {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
      })
      .setOrigin(0.5);

    this.createModeButtons();
    this.createListPanel();
    this.createDetailPanel();
    this.setArchiveMode('codex');

    new MenuButton(this, 640, 664, 240, 'Back', () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
  }

  setArchiveMode(mode: ArchiveMode): void {
    this.archiveMode = mode;
    this.selectedEntryIndex = 0;

    this.modeButtons.forEach((button, candidateMode) => {
      button.setSelected(candidateMode === mode);
    });

    this.renderArchiveList();
  }

  selectArchiveEntry(index: number): void {
    const entries = this.getArchiveEntries(this.archiveMode);

    if (index < 0 || index >= entries.length) {
      return;
    }

    this.selectedEntryIndex = index;
    this.entryButtons.forEach((button, buttonIndex) => {
      button.setSelected(buttonIndex === index);
    });

    const selectedEntry = entries[index];
    this.detailTitleText.setText(selectedEntry.title);
    this.detailMetaText.setText(selectedEntry.meta);
    this.detailBodyText.setText(selectedEntry.body);
  }

  private createModeButtons(): void {
    const modes: Array<{ mode: ArchiveMode; x: number; label: string }> = [
      { mode: 'codex', x: 410, label: 'Codex' },
      { mode: 'achievements', x: 640, label: 'Achievements' },
      { mode: 'stats', x: 870, label: 'Stats' },
    ];

    modes.forEach(({ mode, x, label }) => {
      const button = new MenuButton(this, x, 240, 210, label, () => {
        this.setArchiveMode(mode);
      });
      this.modeButtons.set(mode, button);
    });
  }

  private createListPanel(): void {
    const panel = new PanelFrame(this, 300, 430, {
      width: 360,
      height: 360,
      title: 'Archive List',
      subtitle: 'Choose a recent record from the active profile.',
      titleY: -136,
      subtitleY: -98,
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        wordWrap: { width: 260 },
      },
    });

    this.listTitleText = this.add.text(0, -48, '', {
      align: 'center',
      color: '#f4ecde',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
    });
    this.listTitleText.setOrigin(0.5);
    panel.add(this.listTitleText);

    [0, 1, 2, 3].forEach((index) => {
      const button = new MenuButton(this, 0, 2 + index * 64, 260, `Entry ${index + 1}`, () => {
        this.selectArchiveEntry(index);
      });
      panel.add(button);
      this.entryButtons.push(button);
    });

    this.listSummaryText = this.add.text(0, 148, '', {
      align: 'center',
      color: '#cabda9',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      lineSpacing: 4,
      wordWrap: { width: 260 },
    });
    this.listSummaryText.setOrigin(0.5, 0);
    panel.add(this.listSummaryText);
  }

  private createDetailPanel(): void {
    const panel = new PanelFrame(this, 858, 430, {
      width: 660,
      height: 360,
      title: 'Record Detail',
      subtitle: 'The archive should surface why a record matters, not just that it exists.',
      titleY: -136,
      subtitleY: -98,
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        wordWrap: { width: 500 },
      },
    });

    this.detailTitleText = this.add.text(-280, -48, '', {
      color: '#f4ecde',
      fontFamily: 'Georgia, Trebuchet MS, serif',
      fontSize: '28px',
      wordWrap: { width: 560 },
    });
    this.detailTitleText.setOrigin(0, 0.5);
    panel.add(this.detailTitleText);

    this.detailMetaText = this.add.text(-280, -4, '', {
      color: '#d9b772',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      wordWrap: { width: 560 },
    });
    this.detailMetaText.setOrigin(0, 0.5);
    panel.add(this.detailMetaText);

    this.detailBodyText = this.add.text(-280, 40, '', {
      color: '#d7cab7',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17px',
      lineSpacing: 6,
      wordWrap: { width: 560 },
    });
    this.detailBodyText.setOrigin(0, 0);
    panel.add(this.detailBodyText);
  }

  private renderArchiveList(): void {
    const entries = this.getArchiveEntries(this.archiveMode);
    const modeTitle = this.archiveMode === 'codex'
      ? 'Newest Codex Records'
      : this.archiveMode === 'achievements'
        ? 'Unlocked Milestones'
        : 'Profile Stat Blocks';
    const modeSummary = this.archiveMode === 'codex'
      ? `Showing newest ${entries.length}/${Math.max(this.codexEntries.length, entries.length)} codex entries.`
      : this.archiveMode === 'achievements'
        ? `Showing newest ${entries.length}/${Math.max(this.achievements.filter((entry) => Boolean(entry.unlockedAt)).length, entries.length)} unlocked achievements.`
        : 'Platform, Keys, and Adventure totals for the active profile.';

    this.listTitleText.setText(modeTitle);
    this.listSummaryText.setText(modeSummary);

    this.entryButtons.forEach((button, index) => {
      const entry = entries[index];

      button.setVisible(Boolean(entry));
      button.setActive(Boolean(entry));

      if (!entry) {
        button.setDisabled(true);
        button.setSelected(false);
        return;
      }

      button.setDisabled(false);
      button.setLabel(this.formatEntryLabel(entry.label));
      button.setSelected(index === this.selectedEntryIndex);
    });

    this.selectArchiveEntry(Math.min(this.selectedEntryIndex, entries.length - 1));
  }

  private getArchiveEntries(mode: ArchiveMode): ArchiveDisplayEntry[] {
    switch (mode) {
      case 'codex':
        return this.buildCodexEntries();
      case 'achievements':
        return this.buildAchievementEntries();
      case 'stats':
        return this.buildStatEntries();
    }
  }

  private buildCodexEntries(): ArchiveDisplayEntry[] {
    if (this.codexEntries.length === 0) {
      return [
        {
          label: 'Codex Empty',
          title: 'Codex Empty',
          meta: 'No entries unlocked yet.',
          body: 'Return to the hub or campaigns and start discovering records to populate the archive.',
        },
      ];
    }

    return [...this.codexEntries]
      .reverse()
      .slice(0, 4)
      .map((entry) => ({
        label: entry.title,
        title: entry.title,
        meta: `${this.formatCategory(entry.category)}  |  Discovered ${this.formatTimestamp(entry.discoveredAt)}`,
        body: entry.excerpt,
      }));
  }

  private buildAchievementEntries(): ArchiveDisplayEntry[] {
    const unlockedEntries = this.achievements.filter((entry) => Boolean(entry.unlockedAt));

    if (unlockedEntries.length === 0) {
      return [
        {
          label: 'No Achievements',
          title: 'No Achievements',
          meta: 'Nothing unlocked yet.',
          body: 'Platform milestones will appear here as soon as the active profile clears key moments in either campaign.',
        },
      ];
    }

    return [...unlockedEntries]
      .sort((left, right) => (right.unlockedAt ?? '').localeCompare(left.unlockedAt ?? ''))
      .slice(0, 4)
      .map((entry) => ({
        label: entry.title,
        title: entry.title,
        meta: `Unlocked ${this.formatTimestamp(entry.unlockedAt)}  |  Progress ${entry.progress}/${entry.goal}`,
        body: entry.description,
      }));
  }

  private buildStatEntries(): ArchiveDisplayEntry[] {
    const stats = statsStore.getSnapshot();

    return [
      {
        label: 'Platform Totals',
        title: 'Platform Totals',
        meta: `Profile ${this.activeProfile.label}`,
        body: [
          `Boot Count: ${stats.platform.bootCount}`,
          `Hub Visits: ${stats.platform.sceneVisits[SCENE_KEYS.MAIN_MENU] ?? 0}`,
          `Archive Visits: ${stats.platform.sceneVisits[SCENE_KEYS.PLATFORM_ARCHIVE] ?? 0}`,
          `Last Played: ${this.formatTimestamp(this.activeProfile.lastPlayedAt)}`,
        ].join('\n'),
      },
      {
        label: 'Keys Record',
        title: 'Keys Record',
        meta: 'Persistent results carried by the active profile.',
        body: [
          `Keys Deaths: ${stats.keys.totalDeaths}`,
          `Retries: ${stats.keys.totalRetries}`,
          `Runs: ${stats.keys.completedRuns} clear / ${stats.keys.failedRuns} failed`,
          `Best Lives Remaining: ${stats.keys.bestLivesRemaining}`,
          `Stages Logged: ${this.activeProfile.keys.completedLevelIds.length}`,
        ].join('\n'),
      },
      {
        label: 'Adventure Record',
        title: 'Adventure Record',
        meta: `Area ${this.formatAreaLabel(this.activeProfile.adventure.areaId)}`,
        body: [
          `Adventure Runs: ${stats.adventure.runsStarted}`,
          `Deaths: ${stats.adventure.totalDeaths}`,
          `Bosses Down: ${stats.adventure.defeatedBossIds.length}`,
          `Resume Point: ${formatAdventureResumePoint(this.activeProfile.adventure.resumePointId)}`,
          `Objective: ${formatAdventureObjective(this.activeProfile.adventure.objectiveId)}`,
        ].join('\n'),
      },
    ];
  }

  private buildHeaderLabel(): string {
    const codexSummary = codexStore.getSummary();
    const achievementSummary = achievementsStore.getSummary();
    return `Active profile: ${this.activeProfile.label}  |  Codex ${codexSummary.unlocked}/${codexSummary.totalKnown}  |  Achievements ${achievementSummary.unlocked}/${achievementSummary.totalKnown}`;
  }

  private formatEntryLabel(label: string): string {
    return label.length <= 22 ? label : `${label.slice(0, 19)}...`;
  }

  private formatCategory(category: string): string {
    return category.charAt(0).toUpperCase() + category.slice(1);
  }

  private formatAreaLabel(areaId: string): string {
    return formatAdventureLabel(areaId);
  }

  private formatTimestamp(timestamp: string | null): string {
    return timestamp ? timestamp.slice(0, 10) : 'Never';
  }
}
