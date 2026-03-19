import { describe, expect, it } from 'vitest';

import { getKeysDiscoveryCodexEntryId } from './keysDiscoveryRewards';

describe('getKeysDiscoveryCodexEntryId', () => {
  it('maps known discoveries across the authored campaign to their codex entries', () => {
    expect(getKeysDiscoveryCodexEntryId('collectible', 'lantern-relic')).toBe(
      'keys.relic.lantern-relic',
    );
    expect(getKeysDiscoveryCodexEntryId('secret', 'chimney-gap')).toBe(
      'keys.secret.chimney-gap',
    );
    expect(getKeysDiscoveryCodexEntryId('collectible', 'twin-censer')).toBe(
      'keys.relic.twin-censer',
    );
    expect(getKeysDiscoveryCodexEntryId('secret', 'final-choir')).toBe(
      'keys.secret.final-choir',
    );
  });

  it('returns null for unknown discoveries', () => {
    expect(getKeysDiscoveryCodexEntryId('collectible', 'unknown')).toBeNull();
    expect(getKeysDiscoveryCodexEntryId('secret', 'unknown')).toBeNull();
  });
});
