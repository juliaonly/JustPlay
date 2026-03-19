export type KeysDiscoveryKind = 'collectible' | 'secret';

const KEYS_DISCOVERY_CODEX_IDS: Record<KeysDiscoveryKind, Record<string, string>> = {
  collectible: {
    'lantern-relic': 'keys.relic.lantern-relic',
    'ash-feather': 'keys.relic.ash-feather',
    'bell-shard': 'keys.relic.bell-shard',
    'attic-reliquary': 'keys.relic.attic-reliquary',
    'ash-ledger': 'keys.relic.ash-ledger',
    'grim-plate': 'keys.relic.grim-plate',
    'lantern-docket': 'keys.relic.lantern-docket',
    'relay-sigil': 'keys.relic.relay-sigil',
    'twin-censer': 'keys.relic.twin-censer',
    'widow-token': 'keys.relic.widow-token',
    'wake-ribbon': 'keys.relic.wake-ribbon',
    'ember-obol': 'keys.relic.ember-obol',
  },
  secret: {
    'chimney-gap': 'keys.secret.chimney-gap',
    'grave-ledge': 'keys.secret.grave-ledge',
    'bell-eaves': 'keys.secret.bell-eaves',
    'rafters-pocket': 'keys.secret.rafters-pocket',
    'charred-return': 'keys.secret.charred-return',
    'coffin-step': 'keys.secret.coffin-step',
    'fork-ledge': 'keys.secret.fork-ledge',
    'coffin-niche': 'keys.secret.coffin-niche',
    'bell-balcony': 'keys.secret.bell-balcony',
    'mourning-arch': 'keys.secret.mourning-arch',
    'keeper-hatch': 'keys.secret.keeper-hatch',
    'final-choir': 'keys.secret.final-choir',
  },
};

export function getKeysDiscoveryCodexEntryId(
  kind: KeysDiscoveryKind,
  discoveryId: string,
): string | null {
  return KEYS_DISCOVERY_CODEX_IDS[kind][discoveryId] ?? null;
}
