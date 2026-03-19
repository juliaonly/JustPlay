import type { PlatformStats, ProfileSaveSystem } from './ProfileSaveSystem';

export class StatsStore {
  constructor(private readonly profileSaveSystem: ProfileSaveSystem) {}

  getSnapshot(): PlatformStats {
    return this.profileSaveSystem.getActiveProfile().stats;
  }

  recordBoot(): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.platform.bootCount += 1;
      return profile;
    }).stats;
  }

  recordSceneVisit(sceneKey: string): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.platform.sceneVisits[sceneKey] =
        (profile.stats.platform.sceneVisits[sceneKey] ?? 0) + 1;
      return profile;
    }).stats;
  }

  recordKeysDeath(): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.keys.totalDeaths += 1;
      profile.stats.keys.totalRetries += 1;
      return profile;
    }).stats;
  }

  recordKeysLevelComplete(levelId: string, deaths: number, livesRemaining: number): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.keys.completedLevelIds = [
        ...new Set([...profile.stats.keys.completedLevelIds, levelId]),
      ];
      profile.stats.keys.bestLivesRemaining = Math.max(
        profile.stats.keys.bestLivesRemaining,
        livesRemaining,
      );

      const currentBestDeaths = profile.stats.keys.bestDeathsByLevelId[levelId];

      if (currentBestDeaths === undefined || deaths < currentBestDeaths) {
        profile.stats.keys.bestDeathsByLevelId[levelId] = Math.max(0, deaths);
      }

      return profile;
    }).stats;
  }

  recordKeysCampaignClear(): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.keys.completedRuns += 1;
      return profile;
    }).stats;
  }

  recordKeysRunFailed(): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.keys.failedRuns += 1;
      return profile;
    }).stats;
  }

  recordAdventureRunStart(): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.adventure.runsStarted += 1;
      return profile;
    }).stats;
  }

  recordAdventureDeath(): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.adventure.totalDeaths += 1;
      return profile;
    }).stats;
  }

  recordAdventureBossDefeat(bossId: string): PlatformStats {
    return this.profileSaveSystem.updateActiveProfile((profile) => {
      profile.stats.adventure.defeatedBossIds = [
        ...new Set([...profile.stats.adventure.defeatedBossIds, bossId]),
      ];
      return profile;
    }).stats;
  }
}
