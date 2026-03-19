import Phaser from 'phaser';

import {
  achievementsStore,
  codexStore,
  levelSystem,
  profileSaveSystem,
  statsStore,
} from '../core/gameServices';
import { keysSession } from '../core/keysSession';
import { NARRATIVE_TEXT_BANK } from '../core/NarrativeTextBank';
import {
  getDefaultProfileLabel,
  type PlatformProfile,
  type ProfileSlotId,
} from '../core/ProfileSaveSystem';
import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';
import { PanelFrame } from '../ui/PanelFrame';
import { StatusBanner } from '../ui/StatusBanner';

const PROFILE_TITLE_ROTATION = [
  'Lantern Watch',
  'Bell Ledger',
  'Ash Cartographer',
  'Moon Relay',
  'Warden Echo',
];

export class MainMenuScene extends Phaser.Scene {
  private profileSummaryText?: Phaser.GameObjects.Text;
  private collectionSummaryText?: Phaser.GameObjects.Text;
  private profileDetailText?: Phaser.GameObjects.Text;
  private profileActionBanner?: StatusBanner;
  private profileActionTimer?: Phaser.Time.TimerEvent;
  private readonly profileButtons = new Map<ProfileSlotId, MenuButton>();

  constructor() {
    super(SCENE_KEYS.MAIN_MENU);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.stop(SCENE_KEYS.UI);
    this.scene.stop(SCENE_KEYS.GAME);
    this.scene.stop(SCENE_KEYS.PLATFORM_ARCHIVE);
    this.scene.stop(SCENE_KEYS.KEYS_CHAPTER_RESULTS);
    this.scene.stop(SCENE_KEYS.LEVEL_SELECT);
    this.scene.stop(SCENE_KEYS.KEYS_MENU);
    this.scene.stop(SCENE_KEYS.ADVENTURE_GAME);
    this.scene.stop(SCENE_KEYS.ADVENTURE_MENU);
    this.syncHubProfileState();

    this.cameras.main.setBackgroundColor('#0f0b12');
    this.add.rectangle(640, 360, 1280, 720, 0x0f0b12, 1);
    this.add.circle(960, 140, 110, 0x4f335f, 0.25);
    this.add.circle(990, 120, 74, 0xd8bfd8, 0.14);
    this.add.circle(280, 180, 150, 0x274b42, 0.2);
    this.add.rectangle(640, 610, 1280, 180, 0x17111a, 1);

    if (this.textures.exists('ui-lantern-crest')) {
      this.add.image(1010, 126, 'ui-lantern-crest').setDisplaySize(116, 116).setAlpha(0.88);
    }

    this.add
      .text(640, 132, NARRATIVE_TEXT_BANK.platform.title, {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '72px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 198, NARRATIVE_TEXT_BANK.platform.subtitle, {
        align: 'center',
        color: '#b9ad9e',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
        wordWrap: { width: 860 },
      })
      .setOrigin(0.5);

    this.profileSummaryText = this.add
      .text(640, 268, '', {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '19px',
      })
      .setOrigin(0.5);

    this.collectionSummaryText = this.add
      .text(640, 302, '', {
        align: 'center',
        color: '#a89d90',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '17px',
      })
      .setOrigin(0.5);

    new MenuButton(this, 640, 380, 360, 'Keys Definitive', () => {
      this.scene.start(SCENE_KEYS.KEYS_MENU);
    });

    new MenuButton(this, 640, 460, 360, 'Adventure Reborn', () => {
      this.scene.start(SCENE_KEYS.ADVENTURE_MENU);
    });

    new MenuButton(this, 520, 540, 220, 'Platform Settings', () => {
      this.openPlatformSettings();
    });

    new MenuButton(this, 760, 540, 220, 'Platform Archive', () => {
      this.scene.start(SCENE_KEYS.PLATFORM_ARCHIVE);
    });

    this.createProfilePanel();
    this.refreshMenuState();

    this.add
      .text(440, 608, NARRATIVE_TEXT_BANK.keys.support, {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '17px',
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5);

    this.add
      .text(440, 646, NARRATIVE_TEXT_BANK.adventure.support, {
        align: 'center',
        color: '#978d81',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '17px',
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5);
  }

  private createProfilePanel(): void {
    const panel = new PanelFrame(this, 1010, 428, {
      width: 340,
      height: 452,
      title: 'Profiles',
      subtitle: 'Switch, title, and reset save slots without leaving the hub.',
      titleY: -190,
      subtitleY: -150,
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        wordWrap: { width: 272 },
      },
    });

    profileSaveSystem.listProfiles().forEach((profile, index) => {
      const button = new MenuButton(this, 0, -84 + index * 64, 248, profile.label, () => {
        this.activateProfile(profile.id);
      });

      panel.add(button);
      this.profileButtons.set(profile.id, button);
    });

    this.profileDetailText = this.add
      .text(0, 92, '', {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        lineSpacing: 5,
        wordWrap: { width: 284 },
      })
      .setOrigin(0.5, 0);

    panel.add(this.profileDetailText);

    const cycleTitleButton = new MenuButton(this, -78, 182, 132, 'Cycle Title', () => {
      this.cycleActiveProfileLabel();
    });
    const resetSlotButton = new MenuButton(this, 78, 182, 132, 'Reset Slot', () => {
      this.resetSelectedProfile();
    });

    panel.add(cycleTitleButton);
    panel.add(resetSlotButton);

    this.profileActionBanner = new StatusBanner(this, 0, 228, {
      backgroundAlpha: 0.92,
      backgroundColor: 0x2d2434,
      paddingX: 16,
      paddingY: 10,
      textStyle: {
        align: 'center',
        color: '#f4ecde',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        wordWrap: { width: 270 },
      },
    });
    panel.add(this.profileActionBanner);
  }

  activateProfile(profileId: ProfileSlotId): void {
    if (profileSaveSystem.read().activeProfileId === profileId) {
      return;
    }

    const profile = profileSaveSystem.setActiveProfile(profileId);
    keysSession.reset();
    this.syncHubProfileState();
    this.refreshMenuState();
    this.showProfileAction(`${this.formatProfileSlot(profile.id)} armed as ${profile.label}.`);
  }

  cycleActiveProfileLabel(): void {
    const profile = profileSaveSystem.getActiveProfile();
    const renamedProfile = profileSaveSystem.renameProfile(
      profile.id,
      this.getNextProfileLabel(profile),
    );

    this.refreshMenuState();
    this.showProfileAction(`${this.formatProfileSlot(profile.id)} retitled to ${renamedProfile.label}.`);
  }

  resetSelectedProfile(): void {
    const resetProfile = profileSaveSystem.resetActiveProfile();

    keysSession.reset();
    this.syncHubProfileState();
    this.refreshMenuState();
    this.showProfileAction(`${resetProfile.label} reset. Fresh slot ready in the hub.`);
  }

  openPlatformSettings(): void {
    this.scene.launch(SCENE_KEYS.PAUSE, { mode: 'hub' });
    this.scene.pause();
  }

  private refreshMenuState(): void {
    const profile = profileSaveSystem.getActiveProfile();
    const codexSummary = codexStore.getSummary();
    const achievementSummary = achievementsStore.getSummary();

    this.profileSummaryText?.setText(
      `Active profile: ${profile.label}  |  Keys cleared: ${levelSystem.getCompletedLevelCount()}/${levelSystem.getTotalLevels()}  |  Unlocked: ${levelSystem.getUnlockedLevel()}/${levelSystem.getTotalLevels()}`,
    );

    this.collectionSummaryText?.setText(
      `Codex: ${codexSummary.unlocked}/${codexSummary.totalKnown}  |  Achievements: ${achievementSummary.unlocked}/${achievementSummary.totalKnown}`,
    );

    this.profileDetailText?.setText(this.buildProfileDetailLabel(profile));

    for (const listedProfile of profileSaveSystem.listProfiles()) {
      const button = this.profileButtons.get(listedProfile.id);

      button?.setLabel(listedProfile.label);
      button?.setSelected(listedProfile.id === profile.id);
    }
  }

  private buildProfileDetailLabel(profile: PlatformProfile): string {
    const unlockedAchievements = Object.values(profile.achievements).filter((entry) =>
      Boolean(entry.unlockedAt),
    ).length;

    return [
      `Active slot: ${this.formatProfileSlot(profile.id)} | ${profile.label}`,
      `Keys ${profile.keys.completedLevelIds.length}/${levelSystem.getTotalLevels()} clear | Unlocked ${profile.keys.unlockedLevel}/${levelSystem.getTotalLevels()} | Relics ${profile.keys.collectibleIds.length} | Secrets ${profile.keys.secretIds.length}`,
      `Adventure: ${this.buildAdventureSummary(profile)}`,
      `Archive ${Object.keys(profile.codexEntries).length} codex | ${unlockedAchievements} achievements | Last played ${this.formatTimestamp(profile.lastPlayedAt)}`,
    ].join('\n');
  }

  private buildAdventureSummary(profile: PlatformProfile): string {
    if (profile.adventure.status === 'idle') {
      return 'Idle';
    }

    if (profile.adventure.status === 'cleared') {
      return `Cleared at ${this.formatAreaLabel(profile.adventure.areaId)}`;
    }

    const resumeLabel = profile.adventure.resumePointId
      ? ` / ${this.formatAreaLabel(profile.adventure.resumePointId)}`
      : '';

    return `Active at ${this.formatAreaLabel(profile.adventure.areaId)}${resumeLabel}`;
  }

  private getNextProfileLabel(profile: PlatformProfile): string {
    const labelRotation = [getDefaultProfileLabel(profile.id), ...PROFILE_TITLE_ROTATION];
    const currentIndex = labelRotation.indexOf(profile.label);

    if (currentIndex === -1) {
      return PROFILE_TITLE_ROTATION[0];
    }

    return labelRotation[(currentIndex + 1) % labelRotation.length];
  }

  private syncHubProfileState(): void {
    achievementsStore.unlock('platform.first-boot');
    codexStore.unlock('platform.justplay');
    statsStore.recordSceneVisit(SCENE_KEYS.MAIN_MENU);
  }

  private showProfileAction(message: string): void {
    this.profileActionTimer?.remove(false);
    this.profileActionBanner?.show(message);
    this.profileActionTimer = this.time.delayedCall(2600, () => {
      this.profileActionBanner?.hide();
    });
  }

  private formatAreaLabel(areaId: string): string {
    return areaId
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private formatProfileSlot(profileId: ProfileSlotId): string {
    return profileId === 'slot-1' ? 'Slot I' : profileId === 'slot-2' ? 'Slot II' : 'Slot III';
  }

  private formatTimestamp(timestamp: string | null): string {
    return timestamp ? timestamp.slice(0, 10) : 'Never';
  }
}
