import {
  type DifficultyPreset,
  type PlatformSettings,
  type ProfileSaveSystem,
} from './ProfileSaveSystem';

type VolumeChannel = 'masterVolume' | 'musicVolume' | 'sfxVolume';
const DIFFICULTY_ROTATION: DifficultyPreset[] = ['story', 'standard', 'hard'];

function clampUnit(value: number): number {
  return Math.round(Math.min(Math.max(value, 0), 1) * 100) / 100;
}

export class SettingsStore {
  constructor(private readonly profileSaveSystem: ProfileSaveSystem) {}

  getSnapshot(): PlatformSettings {
    return this.profileSaveSystem.read().settings;
  }

  update(patch: Partial<PlatformSettings>): PlatformSettings {
    return this.profileSaveSystem.patchSettings(patch);
  }

  setVolume(channel: VolumeChannel, value: number): PlatformSettings {
    return this.update({ [channel]: clampUnit(value) });
  }

  setDifficultyPreset(difficultyPreset: DifficultyPreset): PlatformSettings {
    return this.update({ difficultyPreset });
  }

  toggleAudioMuted(): boolean {
    const nextSettings = this.update({
      audioMuted: !this.getSnapshot().audioMuted,
    });

    return nextSettings.audioMuted;
  }

  toggleReduceScreenShake(): boolean {
    const nextSettings = this.update({
      reduceScreenShake: !this.getSnapshot().reduceScreenShake,
    });

    return nextSettings.reduceScreenShake;
  }

  toggleKeyboardPrompts(): boolean {
    const nextSettings = this.update({
      keyboardPrompts: !this.getSnapshot().keyboardPrompts,
    });

    return nextSettings.keyboardPrompts;
  }

  toggleHighContrastHud(): boolean {
    const nextSettings = this.update({
      highContrastHud: !this.getSnapshot().highContrastHud,
    });

    return nextSettings.highContrastHud;
  }

  cycleDifficultyPreset(): DifficultyPreset {
    const currentPreset = this.getSnapshot().difficultyPreset;
    const currentIndex = DIFFICULTY_ROTATION.indexOf(currentPreset);
    const nextPreset = DIFFICULTY_ROTATION[(currentIndex + 1) % DIFFICULTY_ROTATION.length];

    return this.setDifficultyPreset(nextPreset).difficultyPreset;
  }

  getEffectiveVolume(channel: 'music' | 'sfx'): number {
    const settings = this.getSnapshot();
    const channelVolume = channel === 'music' ? settings.musicVolume : settings.sfxVolume;

    if (settings.audioMuted) {
      return 0;
    }

    return Math.round(settings.masterVolume * channelVolume * 100) / 100;
  }
}
