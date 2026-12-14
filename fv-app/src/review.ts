import { LitElement, html, nothing } from 'lit';
import type { Plugin } from './plugin.js';

type Item = {
  /** the same sentence keeps this name when the numbering changes */
  key: string;
  chunk: string;
  id: string;
  unit: string;
  from: string | null;
  problems: string[];
  en: string;
  it: string;
};

type File = { lang: string; base: string; total: number; items: Item[] };
type Mark = { state?: 'ok' | 'redo'; note: string };

// version 2: the marks follow the text, so the numbering no longer matters
const stateKey = (lang: string) => `fv-review-${lang}-2`;
const oldStateKey = (lang: string) => `fv-review-${lang}`;

/** Review sheet: one card per sentence the linter flagged. Nothing is sent anywhere. */
export class FvReview extends LitElement {
  static properties = { plugin: { attribute: false } };

  plugin: Plugin | null = null;
  private file: File | null = null;
  private marks: Record<string, Mark> = {};
  private filter: 'all' | 'open' | 'ok' | 'redo' = 'all';
  /** the old marks pointed at sentences by number, so they had to go */
  private cleared = false;
  /** cards are drawn in pages: 700 inputs at once make the page slow */
  private shown = 60;
  private failed = false;

  createRenderRoot(): HTMLElement {
    return this;
  }

  updated(changed: Map<string, unknown>) {
    if (changed.has('plugin')) void this.load();
  }

  private async load() {
    const plugin = this.plugin;
    this.file = null;
    this.failed = false;
    this.requestUpdate();
    if (!plugin) return;
    this.marks = JSON.parse(localStorage.getItem(stateKey(plugin.lang)) ?? '{}');
    const old = localStorage.getItem(oldStateKey(plugin.lang));
    if (old) {
      // the numbers changed under them: they would point at other sentences
      localStorage.removeItem(oldStateKey(plugin.lang));
      this.cleared = true;
    }
    try {
      const url = new URL(`data/i18n/${plugin.folder}/review.json`, document.baseURI).href;
      const res = await fetch(url, { cache: 'no-cache' });
      // a language without lint.json is a normal state: no sentence to review
      this.file = res.ok ? ((await res.json()) as File) : { lang: plugin.lang, base: plugin.base ?? '1831', total: 0, items: [] };
    } catch {
      this.failed = true;
    }
    this.requestUpdate();
  }

  private key(item: Item) {
    return item.key || `${item.chunk}|${item.id}`;
  }

  private save() {
    if (this.plugin) localStorage.setItem(stateKey(this.plugin.lang), JSON.stringify(this.marks));
  }

  private mark(item: Item, state: 'ok' | 'redo') {
    const key = this.key(item);
    const note = this.marks[key]?.note ?? '';
    // a second click on the same button clears the state
    this.marks[key] = this.marks[key]?.state === state ? { note } : { state, note };
    this.save();
    this.requestUpdate();
  }

  /** a note alone does not change the state of the sentence */
  private setNote(item: Item, note: string) {
    const key = this.key(item);
    this.marks[key] = { ...this.marks[key], note };
    this.save();
  }

  private counts() {
    const items = this.file?.items ?? [];
    let ok = 0;
    let redo = 0;
    for (const item of items) {
      const state = this.marks[this.key(item)]?.state;
      if (state === 'ok') ok += 1;
      else if (state === 'redo') redo += 1;
    }
    return { all: items.length, ok, redo, open: items.length - ok - redo };
  }

  private visible() {
    const items = this.file?.items ?? [];
    if (this.filter === 'all') return items;
    return items.filter((item) => {
      const state = this.marks[this.key(item)]?.state;
      if (this.filter === 'open') return !state;
      return state === this.filter;
    });
  }

  private exportCsv() {
    const plugin = this.plugin;
    if (!plugin || !this.file) return;
    const rows = this.file.items.map((item) => {
      const mark = this.marks[this.key(item)];
      return [
        item.chunk,
        item.id,
        item.from ?? '',
        mark?.state ?? '',
        item.problems.join(' · '),
        mark?.note ?? '',
        item.en,
        item.it,
      ];
    });
    rows.unshift(['capitolo', 'frase', 'intervallo', 'stato', 'problemi', 'nota', 'inglese', 'italiano']);
    const csv = rows
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `revisione-${plugin.lang}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private filterButton(kind: 'all' | 'open' | 'ok' | 'redo', label: string, count: number) {
    return html`<button
      class="chip ${this.filter === kind ? 'on' : ''}"
      @click=${() => {
        this.filter = kind;
        this.shown = 60;
        this.requestUpdate();
      }}
    >
      ${label} ${count}
    </button>`;
  }

  private card(item: Item) {
    const key = this.key(item);
    const mark = this.marks[key];
    const base = this.file?.base ?? '1831';
    return html`<article class="review-item ${mark?.state ?? ''}">
      <header class="rv-head">
        <span class="rv-id">${item.chunk} · ${item.id}</span>
        ${item.from
          ? html`<a class="rv-link" href="#/read/${encodeURIComponent(base)}/${encodeURIComponent(item.unit)}?app=${encodeURIComponent(item.from)}"
              >apri ${item.from}</a
            >`
          : nothing}
      </header>
      <ul class="rv-problems">
        ${item.problems.map((problem) => html`<li>${problem}</li>`)}
      </ul>
      <p class="rv-en">${item.en}</p>
      <p class="rv-it">${item.it}</p>
      <div class="rv-actions">
        <button class="chip ${mark?.state === 'ok' ? 'on ok' : ''}" @click=${() => this.mark(item, 'ok')}>Ok</button>
        <button class="chip ${mark?.state === 'redo' ? 'on redo' : ''}" @click=${() => this.mark(item, 'redo')}>
          Da rifare
        </button>
        <input
          class="rv-note"
          placeholder="nota"
          .value=${mark?.note ?? ''}
          @input=${(event: Event) => this.setNote(item, (event.target as HTMLInputElement).value)}
        />
      </div>
    </article>`;
  }

  private notice(text: string) {
    return html`<section class="review"><h1>Revisione</h1><p class="hint">${text}</p></section>`;
  }

  render() {
    if (!this.plugin) return this.notice('Attiva una traduzione per vedere le sue frasi segnalate.');
    if (this.failed) return this.notice('Non riesco a leggere le segnalazioni.');
    if (!this.file) return this.notice('Carico le segnalazioni…');
    if (!this.file.items.length) return this.notice('Nessuna frase segnalata: il linter non ha trovato problemi.');

    const counts = this.counts();
    const items = this.visible();

    return html`<section class="review">
      <header class="review-head">
        <div>
          <h1>Revisione</h1>
          <p class="hint">
            ${counts.all} frasi segnalate su ${this.file.total} tradotte · ${counts.open} da rivedere ·
            ${counts.ok} ok · ${counts.redo} da rifare
          </p>
        </div>
        <button class="chip" @click=${() => this.exportCsv()}>Esporta CSV</button>
      </header>

      ${this.cleared
        ? html`<p class="hint rv-cleared">
            I segni salvati prima di questo aggiornamento sono stati azzerati: i numeri delle frasi sono
            cambiati. D'ora in poi il segno segue il testo della frase inglese, non il suo numero.
            <button class="chip" @click=${() => { this.cleared = false; this.requestUpdate(); }}>Ho capito</button>
          </p>`
        : nothing}

      <div class="filters">
        ${this.filterButton('all', 'Tutte', counts.all)} ${this.filterButton('open', 'Da rivedere', counts.open)}
        ${this.filterButton('ok', 'Ok', counts.ok)} ${this.filterButton('redo', 'Da rifare', counts.redo)}
      </div>

      ${items.length
        ? items.slice(0, this.shown).map((item) => this.card(item))
        : html`<p class="hint">Nessuna frase in questo gruppo.</p>`}
      ${items.length > this.shown
        ? html`<button
            class="chip"
            @click=${() => {
              this.shown += 60;
              this.requestUpdate();
            }}
          >
            Mostra altre ${Math.min(60, items.length - this.shown)} frasi (${items.length - this.shown} restano)
          </button>`
        : nothing}
    </section>`;
  }
}

customElements.define('fv-review', FvReview);
