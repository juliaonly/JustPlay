import Phaser from 'phaser';

import {
  createManifestEntryLookup,
  type ManifestDomainKey,
  queueAssetManifest,
  summarizeAssetManifest,
} from '../core/AssetManifest';
import { createGeneratedTextures } from '../core/generatedTextures';
import { achievementsStore, assetManifest, statsStore } from '../core/gameServices';
import { NARRATIVE_TEXT_BANK } from '../core/NarrativeTextBank';
import { SCENE_KEYS } from '../core/sceneKeys';
import { DataRow } from '../ui/DataRow';
import { PanelFrame } from '../ui/PanelFrame';
import { StatusBanner } from '../ui/StatusBanner';

interface DomainRuntimeStatus {
  queued: number;
  loaded: number;
  failed: number;
  required: number;
  optional: number;
}

export class PreloadScene extends Phaser.Scene {
  private progressBarFill?: Phaser.GameObjects.Rectangle;
  private progressLabel?: Phaser.GameObjects.Text;
  private issueBanner?: StatusBanner;
  private readonly domainRows = new Map<ManifestDomainKey, DataRow>();
  private readonly domainState = new Map<ManifestDomainKey, DomainRuntimeStatus>();
  private failedOptionalLabels: string[] = [];
  private failedRequiredLabels: string[] = [];

  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload(): void {
    const summary = summarizeAssetManifest(assetManifest);
    const entryLookup = createManifestEntryLookup(assetManifest);

    this.cameras.main.setBackgroundColor('#0d0b12');
    this.add.rectangle(640, 360, 1280, 720, 0x0d0b12, 1);
    this.add.circle(980, 134, 118, 0x53354f, 0.18);
    this.add.circle(260, 164, 146, 0x23423d, 0.14);

    this.add
      .text(640, 178, NARRATIVE_TEXT_BANK.platform.preloadTitle, {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '44px',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 234, NARRATIVE_TEXT_BANK.platform.preloadSubtitle, {
        align: 'center',
        color: '#b8ad9b',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
        wordWrap: { width: 780 },
      })
      .setOrigin(0.5);

    this.add.rectangle(640, 346, 520, 18, 0x1c1723, 1).setStrokeStyle(2, 0xf4ecde, 0.16);
    this.progressBarFill = this.add.rectangle(382, 346, 0, 12, 0xd9b772, 1).setOrigin(0, 0.5);
    this.progressLabel = this.add
      .text(640, 382, 'Preparing generated foundations...', {
        color: '#cabda9',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
      })
      .setOrigin(0.5);

    this.add
      .text(
        640,
        430,
        summary.externalAssets === 0
          ? NARRATIVE_TEXT_BANK.platform.manifestEmptyState
          : `Generated textures: ${summary.generatedTextures}  |  External assets: ${summary.externalAssets}  |  Required: ${summary.requiredAssets}  |  Optional: ${summary.optionalAssets}`,
        {
          align: 'center',
          color: '#8f877d',
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '17px',
          wordWrap: { width: 840 },
        },
      )
      .setOrigin(0.5);

    const panel = new PanelFrame(this, 640, 560, {
      width: 560,
      height: 190,
      title: 'External Domains',
      subtitle: 'Required misses should be treated as critical. Optional misses degrade gracefully.',
      titleY: -62,
      subtitleY: -26,
      subtitleStyle: {
        align: 'center',
        color: '#9d9488',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        wordWrap: { width: 440 },
      },
    });

    this.initializeDomainRow(panel, 'images', -4, summary.domains.images);
    this.initializeDomainRow(panel, 'audio', 30, summary.domains.audio);
    this.initializeDomainRow(panel, 'tilemaps', 64, summary.domains.tilemaps);
    this.initializeDomainRow(panel, 'atlases', 98, summary.domains.atlases);

    this.issueBanner = new StatusBanner(this, 640, 656, {
      backgroundColor: 0x1b2530,
      backgroundAlpha: 1,
      textStyle: {
        align: 'center',
        color: '#d7cab7',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
      },
      paddingX: 14,
      paddingY: 8,
    });
    this.issueBanner.show(this.buildIssueLabel());

    createGeneratedTextures(this);
    this.updateProgress(summary.externalAssets === 0 ? 1 : 0.18);
    queueAssetManifest(this, assetManifest);

    this.load.on('filecomplete', (key: string) => {
      const entry = entryLookup.get(key);

      if (!entry) {
        return;
      }

      const state = this.domainState.get(entry.domain);

      if (!state) {
        return;
      }

      state.loaded += 1;
      this.refreshDomainRow(entry.domain);
    });

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      const entry = entryLookup.get(file.key);

      if (!entry) {
        return;
      }

      const state = this.domainState.get(entry.domain);

      if (!state) {
        return;
      }

      state.failed += 1;

      if (entry.optional) {
        this.failedOptionalLabels = [...new Set([...this.failedOptionalLabels, entry.label])];
      } else {
        this.failedRequiredLabels = [...new Set([...this.failedRequiredLabels, entry.label])];
      }

      this.refreshDomainRow(entry.domain);
      this.issueBanner?.show(this.buildIssueLabel());
    });

    this.load.on('progress', (value: number) => {
      const weightedProgress = 0.18 + value * 0.82;
      this.updateProgress(weightedProgress);
    });

    this.load.on('complete', () => {
      this.updateProgress(1);
      this.issueBanner?.show(this.buildIssueLabel(true));
    });
  }

  create(): void {
    achievementsStore.unlock('platform.first-boot');
    statsStore.recordBoot();
    this.progressLabel?.setText('Shared platform ready. Opening the hub...');

    this.time.delayedCall(260, () => {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
  }

  private initializeDomainRow(
    panel: PanelFrame,
    domain: ManifestDomainKey,
    y: number,
    summary: { queued: number; required: number; optional: number },
  ): void {
    this.domainState.set(domain, {
      queued: summary.queued,
      loaded: 0,
      failed: 0,
      required: summary.required,
      optional: summary.optional,
    });

    const row = new DataRow(this, 0, y, {
      width: 460,
      label: this.buildDomainLabel(domain),
      value: this.buildDomainValueLabel(domain),
      labelX: -220,
      valueX: 220,
      divider: domain !== 'atlases',
      valueStyle: {
        color: '#f4ecde',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
      },
    });

    panel.add(row);
    this.domainRows.set(domain, row);
  }

  private refreshDomainRow(domain: ManifestDomainKey): void {
    this.domainRows.get(domain)?.setValue(this.buildDomainValueLabel(domain));
  }

  private buildDomainLabel(domain: ManifestDomainKey): string {
    switch (domain) {
      case 'images':
        return 'Images';
      case 'audio':
        return 'Audio';
      case 'tilemaps':
        return 'Tilemaps';
      case 'atlases':
        return 'Atlases';
      default:
        return domain;
    }
  }

  private buildDomainValueLabel(domain: ManifestDomainKey): string {
    const state = this.domainState.get(domain);

    if (!state || state.queued === 0) {
      return '0 queued';
    }

    const resolved = state.loaded + state.failed;
    const base = `${resolved}/${state.queued} resolved`;

    if (state.failed > 0) {
      return `${base}  |  failed ${state.failed}`;
    }

    return `${base}  |  req ${state.required}  opt ${state.optional}`;
  }

  private buildIssueLabel(isFinal = false): string {
    if (this.failedRequiredLabels.length > 0) {
      return isFinal
        ? `Critical asset misses: ${this.failedRequiredLabels.join(', ')}. Generated fallbacks may keep the slice playable.`
        : `Critical asset miss detected: ${this.failedRequiredLabels.join(', ')}.`;
    }

    if (this.failedOptionalLabels.length > 0) {
      return isFinal
        ? `Optional assets degraded: ${this.failedOptionalLabels.join(', ')}. Continuing with graceful fallback.`
        : `Optional asset miss detected: ${this.failedOptionalLabels.join(', ')}.`;
    }

    return isFinal ? 'All queued external assets resolved cleanly.' : 'Watching asset domains for load issues...';
  }

  private updateProgress(value: number): void {
    const clampedValue = Phaser.Math.Clamp(value, 0, 1);
    this.progressBarFill?.setDisplaySize(514 * clampedValue, 12);
    this.progressLabel?.setText(`Loading platform systems... ${Math.round(clampedValue * 100)}%`);
  }
}
