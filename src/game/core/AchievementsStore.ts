import type { PlatformAchievement, ProfileSaveSystem } from './ProfileSaveSystem';

export const JUSTPLAY_ACHIEVEMENTS = {
  'platform.first-boot': {
    title: 'Lantern Lit',
    description: 'Reach the JustPlay hub once.',
    goal: 1,
  },
  'keys.first-clear': {
    title: 'Ash Keeper',
    description: 'Clear any Keys stage.',
    goal: 1,
  },
  'keys.first-relic': {
    title: 'First Relic',
    description: 'Recover any optional relic in Keys.',
    goal: 1,
  },
  'keys.first-secret': {
    title: 'First Secret',
    description: 'Uncover any hidden route in Keys.',
    goal: 1,
  },
  'keys.chapter-one-clear': {
    title: 'Foyer Sealed',
    description: 'Clear Chapter I of Keys.',
    goal: 1,
  },
  'keys.chapter-two-clear': {
    title: 'Bell Relay',
    description: 'Clear Chapter II of Keys.',
    goal: 1,
  },
  'keys.chapter-one-archive': {
    title: 'Reliquary Ledger',
    description: 'Find every relic and secret in Chapter I of Keys.',
    goal: 1,
  },
  'keys.campaign-clear': {
    title: 'Last Vigil',
    description: 'Clear the full Keys campaign.',
    goal: 1,
  },
  'adventure.first-descent': {
    title: 'First Descent',
    description: 'Enter the Adventure campaign.',
    goal: 1,
  },
} as const;

export type AchievementId = keyof typeof JUSTPLAY_ACHIEVEMENTS;

export class AchievementsStore {
  constructor(private readonly profileSaveSystem: ProfileSaveSystem) {}

  list(): PlatformAchievement[] {
    return Object.values(this.profileSaveSystem.getActiveProfile().achievements).sort((left, right) =>
      (left.unlockedAt ?? '').localeCompare(right.unlockedAt ?? ''),
    );
  }

  isUnlocked(achievementId: AchievementId | string): boolean {
    return Boolean(this.profileSaveSystem.getActiveProfile().achievements[achievementId]?.unlockedAt);
  }

  unlock(achievementId: AchievementId): PlatformAchievement {
    const definition = JUSTPLAY_ACHIEVEMENTS[achievementId];

    return this.profileSaveSystem.updateActiveProfile((profile) => {
      const existing = profile.achievements[achievementId];

      profile.achievements[achievementId] = {
        id: achievementId,
        title: definition.title,
        description: definition.description,
        unlockedAt: existing?.unlockedAt ?? new Date().toISOString(),
        progress: definition.goal,
        goal: definition.goal,
      };

      return profile;
    }).achievements[achievementId];
  }

  recordProgress(achievementId: AchievementId, progressDelta = 1): PlatformAchievement {
    const definition = JUSTPLAY_ACHIEVEMENTS[achievementId];

    return this.profileSaveSystem.updateActiveProfile((profile) => {
      const existing = profile.achievements[achievementId];
      const progress = Math.min(
        definition.goal,
        Math.max(0, (existing?.progress ?? 0) + Math.trunc(progressDelta)),
      );

      profile.achievements[achievementId] = {
        id: achievementId,
        title: definition.title,
        description: definition.description,
        unlockedAt: progress >= definition.goal ? existing?.unlockedAt ?? new Date().toISOString() : null,
        progress,
        goal: definition.goal,
      };

      return profile;
    }).achievements[achievementId];
  }

  getSummary(): { unlocked: number; totalKnown: number } {
    return {
      unlocked: Object.values(this.profileSaveSystem.getActiveProfile().achievements).filter((entry) =>
        Boolean(entry.unlockedAt),
      ).length,
      totalKnown: Object.keys(JUSTPLAY_ACHIEVEMENTS).length,
    };
  }
}
