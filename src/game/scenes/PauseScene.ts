import Phaser from 'phaser';

import { settingsStore } from '../core/gameServices';
import type { PlatformSettings } from '../core/ProfileSaveSystem';
import { SCENE_KEYS } from '../core/sceneKeys';
import { MenuButton } from '../ui/MenuButton';
import { PanelFrame } from '../ui/PanelFrame';
import { SettingsPanel } from '../ui/SettingsPanel';

type PauseSceneMode = 'pause' | 'hub';
type VolumeChannel = 'masterVolume' | 'musicVolume' | 'sfxVolume';

interface PauseSceneData {
  mode?: PauseSceneMode;
}

export class PauseScene extends Phaser.Scene {
  private resumeHandler?: () => void;
  private mode: PauseSceneMode = 'pause';
  private settingsPanel?: SettingsPanel;

  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  create(data: PauseSceneData = {}): void {
    this.mode = data.mode ?? 'pause';

    this.add.rectangle(640, 360, 1280, 720, 0x09070c, 0.78);

    const actionPanel = new PanelFrame(this, 322, 402, {
      width: 332,
      height: 388,
      title: this.mode === 'hub' ? 'Platform' : 'Paused',
      subtitle:
        this.mode === 'hub'
          ? 'Tune the platform before the next run.'
          : 'Take a breath, then resume the run.',
      titleY: -192,
      subtitleY: -144,
      titleStyle: {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '54px',
      },
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '20px',
        wordWrap: { width: 250 },
      },
    });

    this.settingsPanel = new SettingsPanel(this, 922, 390, {
      title: this.mode === 'hub' ? 'Platform Settings' : 'Settings',
      subtitle:
        this.mode === 'hub'
          ? 'These preferences persist from the hub into every run.'
          : 'Changes save immediately to the active profile.',
      titleY: -270,
      subtitleY: -224,
      titleStyle: {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '44px',
      },
      subtitleStyle: {
        align: 'center',
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        wordWrap: { width: 340 },
      },
      onSettingsChanged: () => {
        this.applyRuntimeSettings();
      },
    });

    if (this.mode === 'hub') {
      actionPanel.add(
        new MenuButton(this, 0, -22, 240, 'Close', () => {
          this.closeOverlay();
        }),
      );

      actionPanel.add(
        new MenuButton(this, 0, 58, 240, 'Platform Archive', () => {
          const mainMenuScene = this.scene.get(SCENE_KEYS.MAIN_MENU);
          mainMenuScene.scene.start(SCENE_KEYS.PLATFORM_ARCHIVE);
          this.scene.stop();
        }),
      );

      const hint = this.add
        .text(0, 156, 'Esc also closes this settings overlay.', {
          align: 'center',
          color: '#978d81',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '16px',
          wordWrap: { width: 240 },
        })
        .setOrigin(0.5);
      actionPanel.add(hint);
    } else {
      actionPanel.add(
        new MenuButton(this, 0, -62, 240, 'Resume', () => {
          this.closeOverlay();
        }),
      );

      actionPanel.add(
        new MenuButton(this, 0, 18, 240, 'Keys Menu', () => {
          this.scene.stop(SCENE_KEYS.UI);
          this.scene.stop(SCENE_KEYS.GAME);
          this.scene.start(SCENE_KEYS.KEYS_MENU);
          this.scene.stop();
        }),
      );

      actionPanel.add(
        new MenuButton(this, 0, 98, 240, 'JustPlay Hub', () => {
          this.scene.stop(SCENE_KEYS.UI);
          this.scene.stop(SCENE_KEYS.GAME);
          this.scene.start(SCENE_KEYS.MAIN_MENU);
          this.scene.stop();
        }),
      );

      const hint = this.add
        .text(0, 174, 'Esc also resumes the stage instantly.', {
          align: 'center',
          color: '#978d81',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '16px',
          wordWrap: { width: 240 },
        })
        .setOrigin(0.5);
      actionPanel.add(hint);
    }

    this.applyRuntimeSettings();

    const keyboard = this.input.keyboard;

    if (keyboard) {
      this.resumeHandler = () => {
        this.closeOverlay();
      };
      keyboard.on('keydown-ESC', this.resumeHandler);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (keyboard && this.resumeHandler) {
        keyboard.off('keydown-ESC', this.resumeHandler);
      }
    });
  }

  closeOverlay(): void {
    if (this.mode === 'hub') {
      this.scene.stop();
      this.scene.resume(SCENE_KEYS.MAIN_MENU);
      return;
    }

    this.scene.stop();
    this.scene.resume(SCENE_KEYS.GAME);
    this.scene.resume(SCENE_KEYS.UI);
  }

  toggleKeyboardPromptsSetting(): void {
    settingsStore.toggleKeyboardPrompts();
    this.settingsPanel?.refreshPanel('Keyboard prompt preference updated.');
  }

  toggleHighContrastHudSetting(): void {
    settingsStore.toggleHighContrastHud();
    this.settingsPanel?.refreshPanel('HUD contrast preference updated.');
  }

  cycleDifficultyPresetSetting(): void {
    settingsStore.cycleDifficultyPreset();
    this.settingsPanel?.refreshPanel('Difficulty preset updated.');
  }

  toggleReduceScreenShakeSetting(): void {
    settingsStore.toggleReduceScreenShake();
    this.settingsPanel?.refreshPanel('Screen shake preference updated.');
  }

  adjustVolumeSetting(channel: VolumeChannel, delta: number): void {
    const snapshot = settingsStore.getSnapshot();
    const currentValue = snapshot[channel];

    settingsStore.setVolume(channel, currentValue + delta);
    this.settingsPanel?.refreshPanel(`${this.formatSettingLabel(channel)} adjusted.`);
  }

  private applyRuntimeSettings(): void {
    const snapshot = settingsStore.getSnapshot();
    this.sound.mute = snapshot.audioMuted;
    this.sound.volume = snapshot.masterVolume;

    const uiScene = this.scene.isActive(SCENE_KEYS.UI)
      ? (this.scene.get(SCENE_KEYS.UI) as Phaser.Scene & { refreshFromSettings?: () => void })
      : null;
    uiScene?.refreshFromSettings?.();
  }

  private formatSettingLabel(channel: keyof Pick<PlatformSettings, VolumeChannel>): string {
    switch (channel) {
      case 'masterVolume':
        return 'Master volume';
      case 'musicVolume':
        return 'Music volume';
      case 'sfxVolume':
        return 'SFX volume';
      default:
        return 'Setting';
    }
  }
}
