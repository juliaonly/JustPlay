import Phaser from 'phaser';

import { settingsStore } from '../core/gameServices';
import type { DifficultyPreset, PlatformSettings } from '../core/ProfileSaveSystem';
import { DataRow } from './DataRow';
import { MenuButton } from './MenuButton';
import { PanelFrame, type PanelFrameOptions } from './PanelFrame';

type VolumeChannel = 'masterVolume' | 'musicVolume' | 'sfxVolume';

export interface SettingsPanelOptions extends Omit<PanelFrameOptions, 'width' | 'height'> {
  width?: number;
  height?: number;
  onSettingsChanged?: (settings: PlatformSettings, message: string) => void;
}

export class SettingsPanel extends PanelFrame {
  private readonly volumeRows = new Map<VolumeChannel, DataRow>();
  private audioStateRow!: DataRow;
  private screenShakeStateRow!: DataRow;
  private keyboardPromptRow!: DataRow;
  private highContrastRow!: DataRow;
  private difficultyRow!: DataRow;
  private audioToggleButton!: MenuButton;
  private screenShakeToggleButton!: MenuButton;
  private keyboardPromptToggleButton!: MenuButton;
  private highContrastToggleButton!: MenuButton;
  private readonly settingsHintText: Phaser.GameObjects.Text;
  private readonly onSettingsChanged?: (settings: PlatformSettings, message: string) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, options: SettingsPanelOptions = {}) {
    const {
      width = 484,
      height = 612,
      title = 'Settings',
      subtitle = 'Changes save immediately to the active profile.',
      onSettingsChanged,
      ...frameOptions
    } = options;

    super(scene, x, y, {
      width,
      height,
      title,
      subtitle,
      ...frameOptions,
    });

    this.onSettingsChanged = onSettingsChanged;

    this.createVolumeRow('Master Volume', 'masterVolume', -148);
    this.createVolumeRow('Music Volume', 'musicVolume', -94);
    this.createVolumeRow('SFX Volume', 'sfxVolume', -40);

    this.audioStateRow = this.createToggleRow('Audio Muted', -186, 14, () => {
      settingsStore.toggleAudioMuted();
      this.refreshPanel('Audio mute updated.');
    });

    this.screenShakeStateRow = this.createToggleRow('Reduce Screen Shake', -186, 68, () => {
      settingsStore.toggleReduceScreenShake();
      this.refreshPanel('Screen shake preference updated.');
    });

    this.keyboardPromptRow = this.createToggleRow('Keyboard Prompts', -186, 122, () => {
      settingsStore.toggleKeyboardPrompts();
      this.refreshPanel('Keyboard prompt preference updated.');
    });

    this.highContrastRow = this.createToggleRow('High Contrast HUD', -186, 176, () => {
      settingsStore.toggleHighContrastHud();
      this.refreshPanel('HUD contrast preference updated.');
    });

    this.difficultyRow = new DataRow(scene, -14, 230, {
      width: 320,
      label: 'Difficulty Preset',
      value: '',
      labelX: -186,
      valueX: 52,
    });
    this.add(this.difficultyRow);
    this.add(
      new MenuButton(scene, 122, 230, 150, 'Cycle', () => {
        settingsStore.cycleDifficultyPreset();
        this.refreshPanel('Difficulty preset updated.');
      }),
    );

    this.settingsHintText = scene.add
      .text(0, 286, '', {
        align: 'center',
        color: '#978d81',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        wordWrap: { width: 352 },
      })
      .setOrigin(0.5);
    this.add(this.settingsHintText);

    this.refreshPanel();
  }

  refreshPanel(message = 'Settings save instantly to the current profile.'): void {
    const settings = settingsStore.getSnapshot();

    this.volumeRows.get('masterVolume')?.setValue(this.formatPercent(settings.masterVolume));
    this.volumeRows.get('musicVolume')?.setValue(this.formatPercent(settings.musicVolume));
    this.volumeRows.get('sfxVolume')?.setValue(this.formatPercent(settings.sfxVolume));
    this.audioStateRow.setValue(settings.audioMuted ? 'Yes' : 'No');
    this.screenShakeStateRow.setValue(settings.reduceScreenShake ? 'On' : 'Off');
    this.keyboardPromptRow.setValue(settings.keyboardPrompts ? 'On' : 'Off');
    this.highContrastRow.setValue(settings.highContrastHud ? 'On' : 'Off');
    this.difficultyRow.setValue(this.formatDifficultyPreset(settings.difficultyPreset));
    this.audioToggleButton.setSelected(settings.audioMuted);
    this.screenShakeToggleButton.setSelected(settings.reduceScreenShake);
    this.keyboardPromptToggleButton.setSelected(settings.keyboardPrompts);
    this.highContrastToggleButton.setSelected(settings.highContrastHud);
    this.settingsHintText.setText(message);
    this.onSettingsChanged?.(settings, message);
  }

  private createVolumeRow(label: string, channel: VolumeChannel, y: number): void {
    const row = new DataRow(this.scene, -14, y, {
      width: 320,
      label,
      value: '',
      labelX: -186,
      valueX: 52,
      divider: true,
    });
    this.add(row);
    this.volumeRows.set(channel, row);

    this.add(
      new MenuButton(this.scene, 8, y, 54, '-', () => {
        this.adjustVolume(channel, -0.1);
      }),
    );

    this.add(
      new MenuButton(this.scene, 104, y, 54, '+', () => {
        this.adjustVolume(channel, 0.1);
      }),
    );
  }

  private createToggleRow(
    label: string,
    labelX: number,
    y: number,
    onToggle: () => void,
  ): DataRow {
    const row = new DataRow(this.scene, -14, y, {
      width: 320,
      label,
      value: '',
      labelX,
      valueX: 52,
      divider: true,
    });
    this.add(row);

    const button = new MenuButton(this.scene, 122, y, 150, 'Toggle', onToggle);
    this.add(button);

    switch (label) {
      case 'Audio Muted':
        this.audioToggleButton = button;
        break;
      case 'Reduce Screen Shake':
        this.screenShakeToggleButton = button;
        break;
      case 'Keyboard Prompts':
        this.keyboardPromptToggleButton = button;
        break;
      case 'High Contrast HUD':
        this.highContrastToggleButton = button;
        break;
      default:
        break;
    }

    return row;
  }

  private adjustVolume(channel: VolumeChannel, delta: number): void {
    const currentValue = settingsStore.getSnapshot()[channel];
    settingsStore.setVolume(channel, currentValue + delta);
    this.refreshPanel(`${this.buildVolumeLabel(channel)} adjusted.`);
  }

  private buildVolumeLabel(channel: VolumeChannel): string {
    switch (channel) {
      case 'masterVolume':
        return 'Master volume';
      case 'musicVolume':
        return 'Music volume';
      case 'sfxVolume':
        return 'SFX volume';
      default:
        return 'Volume';
    }
  }

  private formatPercent(value: number): string {
    return `${Math.round(value * 100)}%`;
  }

  private formatDifficultyPreset(value: DifficultyPreset): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}
