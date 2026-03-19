import type { CodexCategory } from './ProfileSaveSystem';

export interface KnownCodexEntryDefinition {
  title: string;
  category: CodexCategory;
  excerpt: string;
}

export const NARRATIVE_TEXT_BANK = {
  platform: {
    title: 'JustPlay',
    subtitle: 'A curated pair of compact 2D adventures with shared saves, codex lore, and persistent settings.',
    preloadTitle: 'Forging the shared platform',
    preloadSubtitle: 'Binding profiles, archives, and campaign data before the hub opens.',
    manifestEmptyState: 'Running on generated graybox textures until final art, audio, and tilemaps land.',
    archiveTitle: 'Platform Archive',
    archiveSubtitle: 'Codex, achievements, and profile stats should read like a curated dossier, not hidden localStorage.',
  },
  keys: {
    title: 'Keys Definitive',
    subtitle: 'Ritual puzzle-platforming across compact chapters built for clarity, pressure, and short replays.',
    support: 'Collect keys, route switches, and survive a five-life run through authored rooms.',
    chapterClearTitle: 'Chapter I Sealed',
    chapterClearSupport: 'The foyer yields its archive, chapter rank, and route into the second authored chapter.',
    chapterTwoClearTitle: 'Chapter II Routed',
    chapterTwoClearSupport: 'The bell relay closes with a chapter summary before the final authored wake takes over.',
    chapterThreeClearTitle: 'Chapter III Closed',
    chapterThreeClearSupport: 'The last wake seals the full campaign and turns the final run into a permanent archive record.',
  },
  adventure: {
    title: 'Adventure Reborn',
    subtitle: 'A compact action RPG rebuilt around class identity, area progression, and persistent growth.',
    support: 'Choose a class, push through dark macro-areas, and turn the current prototype into a campaign spine.',
  },
} as const;

export const JUSTPLAY_CODEX_ENTRIES = {
  'platform.justplay': {
    title: 'The Lantern Archive',
    category: 'platform',
    excerpt: 'JustPlay binds two compact campaigns under one save layer so the hub feels curated instead of temporary.',
  },
  'keys.foyer-of-ash': {
    title: 'Foyer of Ash',
    category: 'keys',
    excerpt: 'The first Keys chapter frames the campaign as a measured ritual of locks, hazards, and deliberate movement.',
  },
  'keys.relic.lantern-relic': {
    title: 'Lantern Reliquary',
    category: 'keys',
    excerpt: 'A reliquary lantern tucked into the foyer wall, proving the first room was curated to be searched, not merely cleared.',
  },
  'keys.secret.chimney-gap': {
    title: 'Chimney Gap',
    category: 'keys',
    excerpt: 'The soot gap behind the foyer chimney shows that even the opening stage hides routes outside the obvious line to the exit.',
  },
  'keys.relic.ash-feather': {
    title: 'Ash Feather',
    category: 'keys',
    excerpt: 'A charred feather left over the spike hall, hinting that the chapter tracks poise as much as survival.',
  },
  'keys.secret.grave-ledge': {
    title: 'Grave Ledge',
    category: 'keys',
    excerpt: 'The ledge beyond the spike hall opens only to players who read the room instead of sprinting through it.',
  },
  'keys.relic.bell-shard': {
    title: 'Bell Shard',
    category: 'keys',
    excerpt: 'A chipped bell fragment from the switch route, marking the chapter pivot from keys alone to routed interactions.',
  },
  'keys.secret.bell-eaves': {
    title: 'Bell Eaves',
    category: 'keys',
    excerpt: 'The hidden eaves above the bell route confirm the authored slice wants vertical curiosity, not flat optimization only.',
  },
  'keys.relic.attic-reliquary': {
    title: 'Attic Reliquary',
    category: 'keys',
    excerpt: 'The attic cache is the chapter thesis: box routing, key routing, and optional reward all converge in one room.',
  },
  'keys.relic.ash-ledger': {
    title: 'Ash Ledger',
    category: 'keys',
    excerpt: 'The checkpoint ledger marks the moment the campaign starts remembering recovery, not just execution.',
  },
  'keys.relic.grim-plate': {
    title: 'Grim Plate',
    category: 'keys',
    excerpt: 'A burial plate hidden in the combo route, reinforcing that the midgame is authored around layered obligations.',
  },
  'keys.relic.lantern-docket': {
    title: 'Lantern Docket',
    category: 'keys',
    excerpt: 'The fork route leaves behind a docket proving the chapter was blocked around branching commitment, not a single clean line.',
  },
  'keys.relic.relay-sigil': {
    title: 'Relay Sigil',
    category: 'keys',
    excerpt: 'A relay sigil carved near the coffin route, framing Chapter II as a handoff ritual instead of filler escalation.',
  },
  'keys.relic.twin-censer': {
    title: 'Twin Censer',
    category: 'keys',
    excerpt: 'The paired censer turns the late campaign into a stricter rite, where two routed obligations must stay active at once.',
  },
  'keys.relic.widow-token': {
    title: 'Widow Token',
    category: 'keys',
    excerpt: 'A mourning token hung between twin locks, showing the final chapter leans into memory and redundancy together.',
  },
  'keys.relic.wake-ribbon': {
    title: 'Wake Ribbon',
    category: 'keys',
    excerpt: 'The ribbon above the keeper climb signals the campaign is now testing composed execution under a full run state.',
  },
  'keys.relic.ember-obol': {
    title: 'Ember Obol',
    category: 'keys',
    excerpt: 'The last obol sits over the closing gauntlet, confirming the final map still expects curiosity under pressure.',
  },
  'keys.secret.rafters-pocket': {
    title: 'Rafters Pocket',
    category: 'keys',
    excerpt: 'The rafters pocket is the last hidden seam before the legacy campaign, showing the chapter closes on authored intent.',
  },
  'keys.secret.charred-return': {
    title: 'Charred Return',
    category: 'keys',
    excerpt: 'The return seam behind the checkpoint shows that once Keys starts teaching recovery, it also starts hiding better reversals.',
  },
  'keys.secret.coffin-step': {
    title: 'Coffin Step',
    category: 'keys',
    excerpt: 'A narrow coffin step in the combo room asks the player to reread the route instead of brute-forcing the timing.',
  },
  'keys.secret.fork-ledge': {
    title: 'Fork Ledge',
    category: 'keys',
    excerpt: 'The ledge above the lantern fork proves the chapter wants route planning and spatial suspicion to survive together.',
  },
  'keys.secret.coffin-niche': {
    title: 'Coffin Niche',
    category: 'keys',
    excerpt: 'The hidden niche in the relay room makes the chapter handoff feel authored all the way through, not just mechanically complete.',
  },
  'keys.secret.bell-balcony': {
    title: 'Bell Balcony',
    category: 'keys',
    excerpt: 'The balcony over the twin-bell route reframes the finale as a stacked ceremony instead of a flat endurance test.',
  },
  'keys.secret.mourning-arch': {
    title: 'Mourning Arch',
    category: 'keys',
    excerpt: 'The mourning arch hides in the double-key route and rewards players who still read the room under rising complexity.',
  },
  'keys.secret.keeper-hatch': {
    title: 'Keeper Hatch',
    category: 'keys',
    excerpt: 'The hatch above the wakekeeper climb shows the late campaign still preserves authored surprise under full-system load.',
  },
  'keys.secret.final-choir': {
    title: 'Final Choir',
    category: 'keys',
    excerpt: 'The last hidden choir hangs over the closing gauntlet, proving the campaign ends on authored density instead of mere length.',
  },
  'keys.attic-vigil': {
    title: 'Attic Vigil',
    category: 'keys',
    excerpt: 'Sealing the foyer reveals the attic vigil: the rite was only an antechamber for the longer wake ahead.',
  },
  'keys.relay-vigil': {
    title: 'Relay Vigil',
    category: 'keys',
    excerpt: 'The bell relay seals the middle authored block and hands the route to the final wake without dropping the chapter framing.',
  },
  'keys.end-of-wake': {
    title: 'End of Wake',
    category: 'keys',
    excerpt: 'Closing the last wake proves the full campaign now resolves as authored ritual from first key to final gate.',
  },
  'keys.reliquary-ledger': {
    title: 'Reliquary Ledger',
    category: 'keys',
    excerpt: 'Every relic and hidden route in the foyer forms a ledger, proving the chapter was curated as an archive, not a tutorial.',
  },
  'adventure.reborn': {
    title: 'Adventure Reborn',
    category: 'adventure',
    excerpt: 'Adventure Reborn reworks the current crawl into a modular mini-ARPG with classes, areas, and persistent growth.',
  },
} as const satisfies Record<string, KnownCodexEntryDefinition>;
