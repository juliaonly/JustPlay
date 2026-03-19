import Phaser from 'phaser';

import {
  formatAdventureLabel,
  formatAdventureObjective,
  formatAdventureResumePoint,
} from '../adventure/adventureConfig';
import { ADVENTURE_CLASSES } from '../adventure/adventureData';
import type { AdventureClassId } from '../adventure/types';
import { achievementsStore, codexStore, profileSaveSystem, statsStore } from '../core/gameServices';
import type { AdventureCampaignSave } from '../core/ProfileSaveSystem';
import { NARRATIVE_TEXT_BANK } from '../core/NarrativeTextBank';
import { SCENE_KEYS } from '../core/sceneKeys';
import { AudioSystem } from '../systems/AudioSystem';
import { MenuButton } from '../ui/MenuButton';
import { PanelFrame } from '../ui/PanelFrame';

export class AdventureMenuScene extends Phaser.Scene {
  private audioSystem?: AudioSystem;

  constructor() {
    super(SCENE_KEYS.ADVENTURE_MENU);
  }

  create(): void {
    this.scene.stop(SCENE_KEYS.ADVENTURE_GAME);
    this.sound.stopByKey('adventure-title');
    statsStore.recordSceneVisit(SCENE_KEYS.ADVENTURE_MENU);
    codexStore.unlock('adventure.reborn');
    achievementsStore.recordProgress('adventure.first-descent');
    this.audioSystem = new AudioSystem(this);
    this.audioSystem.playCue('adventure.title');

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.sound.stopByKey('adventure-title');
    });

    const adventureProgress = profileSaveSystem.getActiveProfile().adventure;

    this.cameras.main.setBackgroundColor('#0c1015');
    this.add.rectangle(640, 360, 1280, 720, 0x0c1015, 1);
    this.add.circle(220, 140, 140, 0x234455, 0.18);
    this.add.circle(1030, 140, 110, 0x3c324f, 0.22);
    this.add.rectangle(640, 610, 1280, 190, 0x111820, 1);

    if (this.textures.exists('ui-adventure-obelisk')) {
      this.add.image(1026, 154, 'ui-adventure-obelisk').setDisplaySize(108, 108).setAlpha(0.82);
    }

    this.add
      .text(640, 130, NARRATIVE_TEXT_BANK.adventure.title, {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '64px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 184, NARRATIVE_TEXT_BANK.adventure.support, {
        align: 'center',
        color: '#c8c0b3',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5);

    this.createProgressPanel(adventureProgress);
    this.createClassPanel('warrior', 360, 386, adventureProgress);
    this.createClassPanel('sorcerer', 920, 386, adventureProgress);

    this.add
      .text(
        640,
        612,
        'Move: WASD/arrows  Attack: J  Skill: K  Interact: E  Spend points: 1/2/3/4  Hub: Esc',
        {
          color: '#97a0ab',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '18px',
        },
      )
      .setOrigin(0.5);

    new MenuButton(this, 640, 660, 220, 'Back', () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
  }

  private createProgressPanel(progress: AdventureCampaignSave): void {
    if (!progress.classId) {
      return;
    }

    const hasActiveRun = progress.status === 'active';
    const panel = new PanelFrame(this, 640, 266, {
      width: 920,
      height: 102,
      fillColor: 0x171d28,
      fillAlpha: 0.96,
      strokeAlpha: 0.14,
    });

    const heading = this.add.text(-390, -20, hasActiveRun ? 'Resume Expedition' : 'Last Expedition', {
      color: '#f4ecde',
      fontFamily: 'Georgia, Trebuchet MS, serif',
      fontSize: '28px',
    });
    heading.setOrigin(0, 0.5);

    const detail = this.add.text(
      -390,
      16,
      hasActiveRun ? this.buildResumeSummary(progress) : this.buildHistorySummary(progress),
      {
        color: '#c8c0b3',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        wordWrap: { width: 610 },
      },
    );
    detail.setOrigin(0, 0.5);

    panel.add(heading);
    panel.add(detail);

    if (hasActiveRun) {
      const resumeButton = new MenuButton(this, 300, 0, 210, 'Continue', () => {
        this.scene.start(SCENE_KEYS.ADVENTURE_GAME, { resume: true });
      });

      panel.add(resumeButton);
    }
  }

  private createClassPanel(
    classId: AdventureClassId,
    x: number,
    y: number,
    progress: AdventureCampaignSave,
  ): void {
    const classData = ADVENTURE_CLASSES[classId];

    this.add.rectangle(x, y, 360, 310, 0x1a2330, 0.94).setStrokeStyle(2, 0xf4ecde, 0.14);
    this.add.circle(x, y - 95, 28, classData.tint, 1);

    this.add
      .text(x, y - 38, classData.label, {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '34px',
      })
      .setOrigin(0.5);

    this.add
      .text(x, y + 6, classData.description, {
        align: 'center',
        color: '#c8c0b3',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        wordWrap: { width: 280 },
      })
      .setOrigin(0.5);

    this.add
      .text(
        x,
        y + 82,
        `STR ${classData.baseAttributes.strength}  DEX ${classData.baseAttributes.dexterity}\nINT ${classData.baseAttributes.intelligence}  VIT ${classData.baseAttributes.vitality}`,
        {
          align: 'center',
          color: '#9fb0c2',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '17px',
        },
      )
      .setOrigin(0.5);

    new MenuButton(this, x, y + 142, 220, this.buildClassActionLabel(classId, progress), () => {
      this.scene.start(SCENE_KEYS.ADVENTURE_GAME, { classId });
    });
  }

  private buildResumeSummary(progress: AdventureCampaignSave): string {
    const classLabel = progress.classId ? ADVENTURE_CLASSES[progress.classId].label : 'Unknown';
    const objective = formatAdventureObjective(progress.objectiveId);
    const checkpoint = formatAdventureResumePoint(progress.resumePointId);

    return [
      `${classLabel}  |  Lvl ${progress.level}  |  ${this.formatAreaLabel(progress.areaId)}`,
      `Checkpoint: ${checkpoint}  |  Objective: ${objective}`,
      `Weapon: ${progress.weaponName ?? 'Starter loadout'}  |  Bosses down: ${progress.defeatedBossIds.length}`,
    ].join('\n');
  }

  private buildHistorySummary(progress: AdventureCampaignSave): string {
    const classLabel = progress.classId ? ADVENTURE_CLASSES[progress.classId].label : 'Unknown';
    const statusLabel = progress.status === 'cleared' ? 'Campaign clear recorded.' : 'Previous run archived.';
    const clearStamp = progress.lastClearedAt ? progress.lastClearedAt.slice(0, 10) : 'No clear yet';

    return [
      `${classLabel}  |  Lvl ${progress.level}  |  ${this.formatAreaLabel(progress.areaId)}`,
      `${statusLabel}  Last clear: ${clearStamp}`,
      `Weapon: ${progress.weaponName ?? 'Starter loadout'}  |  Bosses down: ${progress.defeatedBossIds.length}`,
    ].join('\n');
  }

  private buildClassActionLabel(classId: AdventureClassId, progress: AdventureCampaignSave): string {
    if (progress.status === 'active') {
      return progress.classId === classId ? 'Restart' : 'New Run';
    }

    if (progress.status === 'cleared' && progress.classId === classId) {
      return 'Play Again';
    }

    return 'Play';
  }

  private formatAreaLabel(areaId: string): string {
    return formatAdventureLabel(areaId);
  }
}
