import type { PlatformCodexEntry, ProfileSaveSystem } from './ProfileSaveSystem';
import { JUSTPLAY_CODEX_ENTRIES } from './NarrativeTextBank';

export type KnownCodexId = keyof typeof JUSTPLAY_CODEX_ENTRIES;

export class CodexStore {
  constructor(private readonly profileSaveSystem: ProfileSaveSystem) {}

  listEntries(): PlatformCodexEntry[] {
    return Object.values(this.profileSaveSystem.getActiveProfile().codexEntries).sort((left, right) =>
      left.discoveredAt.localeCompare(right.discoveredAt),
    );
  }

  hasEntry(entryId: string): boolean {
    return Boolean(this.profileSaveSystem.getActiveProfile().codexEntries[entryId]);
  }

  unlock(
    entryId: KnownCodexId | string,
    overrides: Partial<Omit<PlatformCodexEntry, 'id' | 'discoveredAt'>> = {},
  ): PlatformCodexEntry {
    const knownEntry = JUSTPLAY_CODEX_ENTRIES[entryId as KnownCodexId];

    return this.profileSaveSystem.updateActiveProfile((profile) => {
      const existing = profile.codexEntries[entryId];
      const discoveredAt = existing?.discoveredAt ?? new Date().toISOString();

      profile.codexEntries[entryId] = {
        id: entryId,
        title: overrides.title ?? knownEntry?.title ?? existing?.title ?? entryId,
        category: overrides.category ?? knownEntry?.category ?? existing?.category ?? 'lore',
        excerpt: overrides.excerpt ?? knownEntry?.excerpt ?? existing?.excerpt ?? '',
        discoveredAt,
      };

      return profile;
    }).codexEntries[entryId];
  }

  getSummary(): { unlocked: number; totalKnown: number } {
    return {
      unlocked: this.listEntries().length,
      totalKnown: Object.keys(JUSTPLAY_CODEX_ENTRIES).length,
    };
  }
}
