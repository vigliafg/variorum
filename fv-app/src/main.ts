import { LitElement, html, nothing } from 'lit';
import {
  loadIndex,
  loadMappedChunks,
  matchingUnit,
  variantsById,
  levelMap,
  editionOf,
  type Chunk,
  type Edition,
  type Index,
  type Unit,
  type Variant,
} from './data.js';
import { downloadPack, packState, registerSW, type PackState } from './offline.js';
import { enabledLang, loadPlugins, setEnabledLang, translation, type Plugin } from './plugin.js';
import type { TrBlock, TrChunk, TrGloss } from './translation.js';
import { covers } from './align.js';
import { divergentPassages, divergesInside } from './reuse.js';
import './reader.js';
import './apparatus.js';
import './home.js';
import './compare.js';
import './info.js';
import './search-view.js';
import './review.js';

type Route =
  | { kind: 'home' }
  | { kind: 'read'; witness: string; unit: string; app: string | null }
  | { kind: 'compare'; left: string; right: string; unit: string; app: string | null }
  | { kind: 'search'; q: string }
  | { kind: 'info'; page: string }
  | { kind: 'review' };

const READ_DEFAULT = { witness: '1818', unit: 'vol_1_chapter_i' };

function parseHash(): Route {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query ?? '');
  const app = params.get('app');
  if (parts[0] === 'read' && parts[1] && parts[2]) {
    return {
      kind: 'read',
      witness: decodeURIComponent(parts[1]),
      unit: decodeURIComponent(parts[2]),
      app: app || null,
    };
  }
  if (parts[0] === 'compare' && parts[1] && parts[2] && parts[3]) {
    return {
      kind: 'compare',
      left: decodeURIComponent(parts[1]),
      right: decodeURIComponent(parts[2]),
      unit: decodeURIComponent(parts[3]),
      app: app || null,
    };
  }
  if (parts[0] === 'search') return { kind: 'search', q: params.get('q') ?? '' };
  if (parts[0] === 'info') return { kind: 'info', page: parts[1] ?? 'progetto' };
  if (parts[0] === 'review') return { kind: 'review' };
  return { kind: 'home' };
}

function hashOf(route: Route): string {
  switch (route.kind) {
    case 'read':
      return `#/read/${encodeURIComponent(route.witness)}/${encodeURIComponent(route.unit)}${
        route.app ? `?app=${encodeURIComponent(route.app)}` : ''
      }`;
    case 'compare':
      return `#/compare/${encodeURIComponent(route.left)}/${encodeURIComponent(route.right)}/${encodeURIComponent(
        route.unit,
      )}${route.app ? `?app=${encodeURIComponent(route.app)}` : ''}`;
    case 'search':
      return `#/search?q=${encodeURIComponent(route.q)}`;
    case 'info':
      return `#/info/${route.page}`;
    case 'review':
      return '#/review';
    default:
      return '#/';
  }
}

export class FvApp extends LitElement {
  static properties = {
    index: { attribute: false },
    route: { attribute: false },
    chunk: { attribute: false },
    status: { attribute: false },
    error: { attribute: false },
    missingUnit: { attribute: false },
    pack: { attribute: false },
    packBusy: { attribute: false },
    packProgress: { attribute: false },
    query: { attribute: false },
    plugins: { attribute: false },
    trLang: { attribute: false },
    trChunk: { attribute: false },
    tab: { attribute: false },
    panelOpen: { attribute: false },
    trBusy: { attribute: false },
  };

  index: Index | null = null;
  route: Route = parseHash();
  chunk: Chunk | null = null;
  /** ids of the chunks joined into this.chunk, in reading order */
  chunkIds: string[] = [];
  /** the unit on screen: chunks can hold sentences of two units */
  unitId = '';
  status = 'loading';
  error = '';
  missingUnit = false;
  pack: PackState = 'none';
  packBusy = false;
  packProgress = '';
  query = '';
  plugins: Plugin[] = [];
  trLang: string | null = null;
  trChunk: TrChunk | null = null;
  tab: 'var' | 'tr' = 'var';
  panelOpen = false;
  trBusy = false;
  /** key of the chunk currently loaded: witness/unit (or compare pair) */
  private loadedKey = '';
  private lastApp: string | null = null;
  private focusTab = false;
  private focusToggle = false;

  private onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.panelOpen) return;
    event.preventDefault();
    this.closePanel();
  };

  /** CSS selector of the element to bring into view above the panel */
  private pendingScroll: string | null = null;

  private phone(): boolean {
    return window.matchMedia('(max-width: 900px)').matches;
  }

  createRenderRoot(): HTMLElement {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('hashchange', this.onHashChange);
    window.addEventListener('keydown', this.onKeyDown);
  }

  disconnectedCallback() {
    window.removeEventListener('hashchange', this.onHashChange);
    window.removeEventListener('keydown', this.onKeyDown);
    super.disconnectedCallback();
  }

  async firstUpdated() {
    registerSW();
    try {
      this.index = await loadIndex();
      if (this.route.kind === 'search') this.query = this.route.q;
      await this.sync();
      this.plugins = await loadPlugins();
      const saved = enabledLang();
      if (saved && this.plugins.some((plugin) => plugin.lang === saved)) {
        this.trLang = saved;
        this.tab = 'tr';
        this.panelOpen = true;
        await this.refreshTranslation();
      }
      this.status = 'ready';
      if (this.phone() && (this.route.kind === 'read' || this.route.kind === 'compare') && this.route.app) {
        this.pendingScroll = '.wv.sel';
        this.requestUpdate();
      }
      await this.refreshPack();
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
      this.status = 'error';
    }
  }

  private onHashChange = () => {
    const next = parseHash();
    if (hashOf(next) === hashOf(this.route)) return;
    this.route = next;
    if (next.kind === 'search') this.query = next.q;
    void this.sync().then(() => this.syncHash());
  };

  private async sync() {
    const route = this.route;
    if (route.kind === 'read') {
      await this.ensureChunk(route.witness, route.unit);
    } else if (route.kind === 'compare') {
      await this.ensureChunk(route.left, route.unit, route.right);
    } else {
      this.chunk = null;
      this.chunkIds = [];
      this.unitId = '';
      this.loadedKey = '';
      this.trChunk = null;
      this.missingUnit = false;
      this.error = '';
    }
  }

  private async ensureChunk(witness: string, unit: string, fallbackWitness?: string) {
    if (!this.index) return;
    const route = this.route;
    const units = this.index.units[witness] ?? [];
    let target = units.find((u) => u.id === unit);
    if (!target && fallbackWitness) {
      target = (this.index.units[fallbackWitness] ?? []).find((u) => u.id === unit);
    }
    if (!target) {
      const byChunk = units.find((u) => this.chunkIds.some((id) => u.chunks.includes(id)));
      if (byChunk) {
        target = byChunk;
        if (route.kind === 'read') this.route = { ...route, unit: byChunk.id };
      }
    }
    this.missingUnit = !target;
    if (!target) {
      this.chunk = null;
      this.chunkIds = [];
      this.unitId = '';
      this.loadedKey = '';
      this.trChunk = null;
      this.error = '';
      return;
    }

    // Each witness has its own unit names: load its own text, not the left one.
    const unitIds: Record<string, string> = {};
    const apparatusIds = target.chunks;
    let chunkIds: string[];
    let rightTarget: Unit | null = null;
    if (route.kind === 'compare') {
      rightTarget = matchingUnit(target, this.index.units[route.right] ?? [], true);
      unitIds[route.left] = target.id;
      if (rightTarget) unitIds[route.right] = rightTarget.id;
      chunkIds = [...new Set([...target.chunks, ...(rightTarget?.chunks ?? [])])].sort();
    } else {
      unitIds[witness] = target.id;
      chunkIds = target.chunks;
    }
    const key =
      route.kind === 'compare'
        ? `compare|${route.left}|${route.right}|${target.id}|${rightTarget?.id ?? ''}`
        : `read|${witness}|${target.id}`;
    this.unitId = target.id;
    this.chunkIds = chunkIds;
    if (!this.chunk || this.loadedKey !== key) {
      try {
        this.chunk = await loadMappedChunks(chunkIds, unitIds, apparatusIds);
        this.loadedKey = key;
        this.error = '';
      } catch (error) {
        this.chunk = null;
        this.chunkIds = [];
        this.loadedKey = '';
        this.error = error instanceof Error ? error.message : String(error);
      }
    }
    if (this.trLang) await this.refreshTranslation();
  }

  /**
   * The base unit whose translated sentences fit the unit on screen. The base
   * has its own unit names; pick the base unit sharing the most chunks and,
   * among those, only the units that have blocks in the loaded chunks.
   */
  private translationUnitId(plugin: Plugin, available: ReadonlySet<string>): string {
    const base = plugin.base;
    if (!base || !this.index) return this.unitId;
    const route = this.route;
    const witness = route.kind === 'read' ? route.witness : route.kind === 'compare' ? route.left : '';
    if (!witness || witness === base) return this.unitId;
    const source = (this.index.units[witness] ?? []).find((unit) => unit.id === this.unitId);
    const units = this.index.units[base] ?? [];
    const only = available.size ? available : undefined;
    return matchingUnit(source, units, true, only)?.id ?? this.unitId;
  }

  private async refreshTranslation() {
    const plugin = this.plugins.find((item) => item.lang === this.trLang);
    if (!plugin || !this.chunk) {
      this.trChunk = null;
      return;
    }
    this.trBusy = true;
    try {
      const module = await translation();
      const parts = await Promise.all(this.chunkIds.map((id) => module.loadTrChunk(plugin.folder, id)));
      const witnesses: Record<string, TrBlock[]> = {};
      const glosses: TrGloss[] = [];
      for (const part of parts) {
        if (!part) continue;
        for (const [witness, blocks] of Object.entries(part.witnesses ?? {})) {
          (witnesses[witness] ??= []).push(...blocks);
        }
        glosses.push(...(part.glosses ?? []));
      }
      // keep only the sentences of the base unit that matches the screen unit:
      // a chunk shared with the next chapter would add its lines otherwise
      const base = plugin.base ?? '';
      const available = new Set(base ? (witnesses[base] ?? []).map((block) => block.unit) : []);
      const unit = this.translationUnitId(plugin, available);
      for (const [witness, blocks] of Object.entries(witnesses)) {
        witnesses[witness] = blocks.filter((block) => block.unit === unit);
      }
      this.trChunk = parts.some(Boolean) ? { witnesses, glosses } : null;
    } finally {
      this.trBusy = false;
    }
  }

  private toggleLanguage = async () => {
    if (this.trLang) {
      this.trLang = null;
      this.trChunk = null;
      setEnabledLang(null);
      if (this.tab === 'tr') {
        this.tab = 'var';
        this.panelOpen = Boolean(this.lastApp);
      }
      return;
    }
    const plugin = this.plugins[0];
    if (!plugin) return;
    this.trLang = plugin.lang;
    setEnabledLang(plugin.lang);
    this.openPanel('tr');
    await this.refreshTranslation();
  };

  private openPanel = (tab?: 'var' | 'tr') => {
    if (tab) this.tab = tab;
    this.panelOpen = true;
    this.focusTab = true;
  };

  private closePanel = () => {
    this.panelOpen = false;
    this.focusToggle = true;
  };

  private openTr = (event: Event) => {
    const element = (event.target as HTMLElement | null)?.closest('.trb') as HTMLElement | null;
    const id = element?.dataset.from;
    const route = this.route;
    if (!id || (route.kind !== 'read' && route.kind !== 'compare')) return;
    this.route = { ...route, app: id };
    this.lastApp = id;
    this.tab = 'var';
    this.panelOpen = true;
    this.syncHash();
  };

  private chapterCoverage(): { translated: number; total: number } | null {
    const plugin = this.plugins.find((item) => item.lang === this.trLang);
    if (!plugin) return null;
    const baseUnit = this.translationUnitId(plugin, new Set());
    const perUnit = plugin.coverage?.units?.[baseUnit] ?? plugin.coverage?.units?.[this.unitId];
    if (perUnit) return perUnit;
    const coverage = plugin?.coverage?.chunks;
    if (!coverage) return null;
    let translated = 0;
    let total = 0;
    for (const id of this.chunkIds) {
      const part = coverage[id];
      if (!part) continue;
      translated += part.translated;
      total += part.total;
    }
    return total ? { translated, total } : null;
  }

  private translationBody() {
    const route = this.route;
    if (route.kind !== 'read' || !this.trLang) return nothing;
    const plugin = this.plugins.find((item) => item.lang === this.trLang);
    const blocks = this.trByWitness(true)[route.witness];
    const selection = route.app ?? null;
    const inherited = Boolean(blocks && blocks.length && blocks[0].inherited);
    const reused = blocks?.filter((block) => !block.diverges).length ?? 0;
    const gaps = (blocks?.length ?? 0) - reused;
    // how much of this chapter is translated, so a gap reads as work to do, not as a bug
    const chapter = this.chapterCoverage();
    const untranslated = Boolean(chapter && chapter.translated === 0);

    return html`<div class="panel-head">
        <h2>${plugin?.label ?? this.trLang}</h2>
        <p class="hint">
          ${blocks && blocks.length
            ? inherited
              ? `${reused} ${reused === 1 ? 'frase' : 'frasi'} su ${blocks.length} ${
                  reused === 1 ? 'coincide' : 'coincidono'
                } con il ${plugin?.base ?? '1831'}${gaps ? `, ${gaps} ${gaps === 1 ? 'diverge' : 'divergono'}` : ''}`
              : `${blocks.length} frasi in questa unità`
            : this.trBusy
              ? 'Carico la traduzione…'
              : untranslated
                ? 'Capitolo non ancora tradotto'
                : 'Nessuna frase per questa unità'}
        </p>
        ${chapter && chapter.translated > 0 && chapter.translated < chapter.total
          ? html`<p class="hint">
              Capitolo tradotto in parte: ${chapter.translated} frasi su ${chapter.total}.
            </p>`
          : nothing}
      </div>
      ${blocks === null || blocks === undefined
        ? html`<p class="hint tr-none">
            ${untranslated
              ? 'Per ora qui leggi solo il testo inglese. La copertura è nella pagina iniziale.'
              : 'Traduzione non ancora disponibile per questo testimone.'}
          </p>`
        : html`<div class="tr-text">
            ${blocks.map((block) =>
              block.diverges
                ? html`<p class="tr-gap" title=${`Diverge tra ${block.from ?? '?'} e ${block.to ?? '?'}`}>
                    ≠ Il testo qui diverge dal ${plugin?.base ?? '1831'}
                  </p>`
                : html`<p
                    class="trb ${covers({ from: block.from, to: block.to }, selection) ? 'sel' : ''}"
                    data-from=${block.from ?? ''}
                    data-to=${block.to ?? ''}
                    title=${`Frase ${block.id}${block.from ? ` · ${block.from}` : ''}`}
                  >
                    ${block.text}
                  </p>`,
            )}
          </div>`}`;
  }

  private panelButton() {
    const route = this.route;
    if (route.kind !== 'read' && route.kind !== 'compare') return nothing;
    if (this.panelOpen) return nothing;
    const trTab = route.kind === 'read' && Boolean(this.trLang);
    const tab = trTab ? this.tab : 'var';
    const label = tab === 'tr' ? 'Apri traduzione' : 'Apri variazione';
    return html`<button
      class="panel-toggle"
      @click=${() => this.openPanel(tab)}
      aria-controls="panel"
      aria-expanded="false"
    >
      ${label}
    </button>`;
  }

  private panel() {
    const route = this.route;
    if (route.kind !== 'read' && route.kind !== 'compare') return nothing;
    if (!this.panelOpen) return nothing;

    const trTab = route.kind === 'read' && Boolean(this.trLang);
    const tab = trTab ? this.tab : 'var';
    const selected = route.app ? (this.variants.get(route.app) ?? null) : null;
    const current = route.kind === 'read' ? route.witness : route.left;

    return html`<aside class="column panel" id="panel" @click=${this.openTr}>
      <div class="panel-bar">
        <div class="tabs" role="tablist">
          <button
            class="tab ${tab === 'var' ? 'on' : ''}"
            role="tab"
            aria-selected=${tab === 'var'}
            @click=${() => {
              this.tab = 'var';
            }}
          >
            Variazione
          </button>
          ${trTab
            ? html`<button
                class="tab ${tab === 'tr' ? 'on' : ''}"
                role="tab"
                aria-selected=${tab === 'tr'}
                @click=${() => {
                  this.tab = 'tr';
                }}
              >
                Traduzione
              </button>`
            : nothing}
        </div>
        <button
          class="panel-close"
          @click=${this.closePanel}
          aria-label="Chiudi il pannello"
          title="Chiudi il pannello"
        >
          ×
        </button>
      </div>
      <div class="panel-scroll" role="tabpanel">
        ${tab === 'tr'
          ? html`<div class="panel-body" lang=${this.trLang ?? undefined}>
              ${this.translationBody()}
            </div>`
          : html`<fv-apparatus
              .variant=${selected}
              .editions=${this.editions}
              .current=${current}
              .glosses=${this.glosses}
            ></fv-apparatus>`}
      </div>
    </aside>`;
  }

  private get glosses(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const gloss of this.trChunk?.glosses ?? []) out[`${gloss.app}|${gloss.rg}`] = gloss.text;
    return out;
  }

  private trByWitness(useBase = false): Record<string, TrBlock[] | null | undefined> {
    if (!this.trLang || !this.trChunk) return {};
    const base = this.plugins.find((item) => item.lang === this.trLang)?.base ?? null;
    const fallback = useBase && base ? this.trChunk.witnesses[base] : undefined;
    const out: Record<string, TrBlock[] | null> = {};
    for (const edition of this.editions) {
      const own = this.trChunk.witnesses[edition.id];
      if (own) out[edition.id] = own;
      else if (fallback?.length && base && this.chunk) {
        // reuse the base sentence only where this witness reads the same text
        const divergent = divergentPassages(this.chunk, edition.id, base);
        out[edition.id] = fallback.map((block) =>
          divergesInside(divergent, block.from, block.to)
            ? { ...block, text: '', diverges: true, inherited: true }
            : { ...block, inherited: true },
        );
      } else out[edition.id] = null;
    }
    return out;
  }

  private go(route: Route) {
    const hash = hashOf(route);
    if (location.hash === hash) {
      this.route = route;
      void this.sync().then(() => this.syncHash());
      return;
    }
    location.hash = hash;
  }

  private syncHash() {
    const hash = hashOf(this.route);
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }

  private async refreshPack() {
    if (!this.index) return;
    this.pack = await packState(this.index.chunks.map((c) => c.id), this.plugins);
  }

  private onOffline = async () => {
    if (!this.index || this.packBusy) return;
    if (this.pack === 'complete') return;
    this.packBusy = true;
    this.packProgress = '0%';
    // Carica il modulo della traduzione prima del pacchetto: il service worker
    // lo mette in cache cosi il pannello Traduzione funziona offline al primo uso.
    await translation().catch(() => null);
    const ok = await downloadPack(this.index.chunks.map((c) => c.id), this.plugins, (done, total) => {
      this.packProgress = `${Math.round((done / total) * 100)}%`;
    });
    this.packBusy = false;
    this.packProgress = '';
    await this.refreshPack();
    if (!ok) this.error = 'Download offline incompleto. Riprova quando la rete è stabile.';
  };

  private onSearchSubmit = (event: Event) => {
    event.preventDefault();
    this.go({ kind: 'search', q: this.query.trim() });
  };

  private onPick = (event: CustomEvent<{ id: string }>) => {
    const route = this.route;
    if (route.kind !== 'read' && route.kind !== 'compare') return;
    const id = event.detail.id;
    this.route = { ...route, app: id };
    this.lastApp = id;
    this.tab = 'var';
    this.panelOpen = true;
    if (this.phone()) this.pendingScroll = '.wv.sel';
    this.syncHash();
  };

  private onGoto = (event: CustomEvent<{ witness: string; target: string }>) => {
    const { witness, target } = event.detail;
    const [unit, fragment] = target.split('#');
    const app = (fragment ?? '').match(/^(C\d+_app\d+)/)?.[1] ?? null;
    this.pendingScroll = fragment ? `[id="${CSS.escape(fragment)}"]` : '.wv.sel';
    // A witness button always opens the reading of that witness with the
    // variation selected, whatever tab or state the panel had before.
    this.tab = 'var';
    this.panelOpen = true;
    this.lastApp = app;
    location.hash = hashOf({ kind: 'read', witness, unit, app });
  };

  updated(changed: Map<string, unknown>) {
    if (this.focusTab && this.panelOpen) {
      this.focusTab = false;
      requestAnimationFrame(() => {
        this.querySelector<HTMLElement>('.tab.on')?.focus();
      });
    } else if (this.focusToggle && !this.panelOpen) {
      this.focusToggle = false;
      requestAnimationFrame(() => {
        this.querySelector<HTMLElement>('.panel-toggle')?.focus();
      });
    }
    if (changed.has('route')) {
      const route = this.route;
      const app = route.kind === 'read' || route.kind === 'compare' ? route.app : null;
      if (app && (app !== this.lastApp || !this.panelOpen)) {
        this.lastApp = app;
        this.tab = 'var';
        this.panelOpen = true;
      }
    }
    const selector = this.pendingScroll;
    if (!selector) return;
    requestAnimationFrame(() => {
      const el = this.querySelector<HTMLElement>(selector);
      if (!el) return; // the new witness text may still be loading: retry on next render
      this.pendingScroll = null;
      const panel = this.querySelector<HTMLElement>('aside.panel');
      const limit = this.phone() && panel ? panel.getBoundingClientRect().top : window.innerHeight;
      const rect = el.getBoundingClientRect();
      const top = window.scrollY + rect.top + rect.height / 2 - limit / 2;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
  }

  private get editions(): Edition[] {
    return this.index?.editions ?? [];
  }

  private get variants(): Map<string, Variant> {
    return variantsById(this.chunk);
  }

  private units(witness: string): Unit[] {
    return this.index?.units[witness] ?? [];
  }

  private header() {
    const route = this.route;
    return html`<header class="bar">
      <a class="brand" href="#/">
        <span class="brand-title">Frankenstein <span>Variorum</span></span>
        <span class="brand-sub">Edizione portabile</span>
      </a>
      <nav class="nav">
        <a href="#/" class=${route.kind === 'home' ? 'on' : ''}>Home</a>
        <a
          href="#/read/1818/vol_1_chapter_i"
          class=${route.kind === 'read' ? 'on' : ''}
          >Leggi</a
        >
        <a
          href="#/compare/1818/1831/vol_1_chapter_i"
          class=${route.kind === 'compare' ? 'on' : ''}
          >Confronta</a
        >
        ${this.plugins.length
          ? html`<a href="#/review" class=${route.kind === 'review' ? 'on' : ''}>Revisione</a>`
          : nothing}
        <a href="#/info/progetto" class=${route.kind === 'info' ? 'on' : ''}>Progetto</a>
      </nav>
      <form class="search-form" @submit=${this.onSearchSubmit}>
        <input
          type="search"
          .value=${this.query}
          @input=${(e: Event) => {
            this.query = (e.target as HTMLInputElement).value;
          }}
          placeholder="Cerca nei passaggi variati"
          aria-label="Cerca nei passaggi variati"
        />
      </form>
      ${this.plugins.length
        ? html`<button
            class="lang ${this.trLang ? 'on' : ''}"
            @click=${this.toggleLanguage}
            title=${this.plugins[0].note ?? 'Plugin di traduzione'}
          >
            ${this.trLang ? `Traduzione attiva: ${this.plugins[0].label}` : `Traduzione: ${this.plugins[0].label}`}
          </button>`
        : nothing}
      <button
        class="pack ${this.pack}"
        @click=${this.onOffline}
        ?disabled=${this.packBusy || this.pack === 'unsupported' || this.pack === 'complete'}
        title="Salva tutti i capitoli sul dispositivo"
      >
        ${this.packBusy
          ? `Salvo ${this.packProgress}`
          : this.pack === 'complete'
            ? 'Offline pronto'
            : this.pack === 'partial'
              ? 'Completa offline'
              : this.pack === 'unsupported'
                ? 'Offline non disponibile'
                : 'Salva offline'}
      </button>
    </header>`;
  }

  private controls() {
    const route = this.route;
    if (route.kind === 'read') {
      const units = this.units(route.witness);
      const position = units.findIndex((u) => u.id === route.unit) + 1;
      const previous = units[position - 2];
      const next = units[position];
      const edition = editionOf(this.index, route.witness);
      return html`<div class="subbar">
        <label class="field">
          <span>Testimone</span>
          <select
            @change=${(e: Event) =>
              this.go({ kind: 'read', witness: (e.target as HTMLSelectElement).value, unit: route.unit, app: null })}
          >
            ${this.editions.map(
              (item: Edition) =>
                html`<option value=${item.id} ?selected=${item.id === route.witness}>
                  ${item.label} — ${item.sub}
                </option>`,
            )}
          </select>
        </label>
        <label class="field">
          <span>Capitolo</span>
          <select
            @change=${(e: Event) =>
              this.go({ kind: 'read', witness: route.witness, unit: (e.target as HTMLSelectElement).value, app: null })}
          >
            ${units.map(
              (unit) =>
                html`<option value=${unit.id} ?selected=${unit.id === route.unit}>${unit.label}</option>`,
            )}
          </select>
        </label>
        <div class="pager">
          <button
            ?disabled=${!previous}
            @click=${() => previous && this.go({ kind: 'read', witness: route.witness, unit: previous.id, app: null })}
            aria-label="Capitolo precedente"
          >
            ←
          </button>
          <span>${position > 0 ? position : '–'} / ${units.length}</span>
          <button
            ?disabled=${!next}
            @click=${() => next && this.go({ kind: 'read', witness: route.witness, unit: next.id, app: null })}
            aria-label="Capitolo successivo"
          >
            →
          </button>
        </div>
        <span class="edition-note">${edition?.sub ?? ''}</span>
        ${this.panelButton()}
      </div>`;
    }

    if (route.kind === 'compare') {
      const units = this.units(route.left).length ? this.units(route.left) : this.units(route.right);
      return html`<div class="subbar">
        <label class="field">
          <span>Sinistra</span>
          <select
            @change=${(e: Event) =>
              this.go({ ...route, left: (e.target as HTMLSelectElement).value, app: null })}
          >
            ${this.editions.map(
              (item) =>
                html`<option value=${item.id} ?selected=${item.id === route.left}>${item.label}</option>`,
            )}
          </select>
        </label>
        <label class="field">
          <span>Destra</span>
          <select
            @change=${(e: Event) =>
              this.go({ ...route, right: (e.target as HTMLSelectElement).value, app: null })}
          >
            ${this.editions.map(
              (item) =>
                html`<option value=${item.id} ?selected=${item.id === route.right}>${item.label}</option>`,
            )}
          </select>
        </label>
        <label class="field">
          <span>Capitolo</span>
          <select
            @change=${(e: Event) =>
              this.go({ ...route, unit: (e.target as HTMLSelectElement).value, app: null })}
          >
            ${units.map(
              (unit) =>
                html`<option value=${unit.id} ?selected=${unit.id === route.unit}>${unit.label}</option>`,
            )}
          </select>
        </label>
        ${this.panelButton()}
      </div>`;
    }

    return nothing;
  }

  private mainView() {
    const route = this.route;

    if (route.kind === 'home') {
      return html`<main class="single">
        <fv-home .index=${this.index} .plugin=${this.plugins[0] ?? null}></fv-home>
      </main>`;
    }

    if (route.kind === 'info') {
      return html`<main class="single"><fv-info .page=${route.page}></fv-info></main>`;
    }

    if (route.kind === 'review') {
      return html`<main class="single"><fv-review .plugin=${this.plugins[0] ?? null}></fv-review></main>`;
    }

    if (route.kind === 'search') {
      return html`<main class="single">
        <fv-search-view .query=${route.q} .index=${this.index}></fv-search-view>
      </main>`;
    }

    const tr = this.trByWitness(route.kind === 'read');

    return html`<main class="layout ${this.panelOpen ? 'with-panel' : ''}" @pick=${this.onPick} @goto=${this.onGoto}>
      <section class="column reader ${route.kind === 'compare' ? 'wide' : ''}">
        ${this.error ? html`<p class="notice">${this.error}</p>` : null}
        ${this.missingUnit && !this.error
          ? html`<p class="notice">Questo testimone non copre questa unità di collazione.</p>`
          : null}
        ${route.kind === 'compare'
          ? html`<fv-compare
              .chunk=${this.chunk}
              .left=${route.left}
              .right=${route.right}
              .selected=${route.app}
              .levels=${levelMap(this.chunk)}
              .editions=${this.editions}
              .translations=${tr}
            ></fv-compare>`
          : html`<fv-reader
              .texts=${this.chunk?.texts[route.witness] ?? []}
              .levels=${levelMap(this.chunk)}
              .selected=${route.app}
              .edition=${route.witness}
            ></fv-reader>`}
      </section>
      ${this.panel()}
    </main>`;
  }

  render() {
    if (this.status === 'loading') {
      return html`<div class="boot"><p>Carico l'edizione…</p></div>`;
    }
    if (this.status === 'error') {
      return html`<div class="boot error">
        <h1>Dati non disponibili</h1>
        <p>${this.error}</p>
        <p class="hint">Esegui <code>npm run data</code> per generare il pacchetto JSON.</p>
      </div>`;
    }

    return html`${this.header()}${this.controls()}${this.mainView()}`;
  }
}

customElements.define('fv-app', FvApp);

export { READ_DEFAULT };
