import { LitElement, html, nothing } from 'lit';
import { loadSearch, searchWords, unitForChunk, type Index, type SearchHit } from './data.js';

export class FvSearchView extends LitElement {
  static properties = {
    query: { attribute: false },
    index: { attribute: false },
  };

  query = '';
  index: Index | null = null;
  private hits: SearchHit[] = [];
  private state: 'idle' | 'loading' | 'done' | 'error' = 'idle';

  createRenderRoot(): HTMLElement {
    return this;
  }

  updated(changed: Map<string, unknown>) {
    if (changed.has('query')) void this.run();
  }

  private async run() {
    const query = this.query.trim();
    if (query.length < 2) {
      this.hits = [];
      this.state = 'idle';
      this.requestUpdate();
      return;
    }
    this.state = 'loading';
    this.requestUpdate();
    try {
      const search = await loadSearch();
      this.hits = searchWords(search, query);
      this.state = 'done';
    } catch {
      this.state = 'error';
    }
    this.requestUpdate();
  }

  /** excerpt of the passage, cut around the first match, with the query in <mark> */
  private snippet(hit: SearchHit, query: string) {
    const text = hit.snippet;
    if (!text) return nothing;
    const needle = query.trim().toLowerCase();
    const at = needle ? text.toLowerCase().indexOf(needle) : -1;
    const start = at > 60 ? at - 60 : 0;
    const end = start + 240;
    const body = `${start > 0 ? '… ' : ''}${text.slice(start, end)}${end < text.length ? ' …' : ''}`;
    if (!needle) return body;
    const lower = body.toLowerCase();
    const out: unknown[] = [];
    let i = 0;
    for (;;) {
      const j = lower.indexOf(needle, i);
      if (j < 0) {
        out.push(body.slice(i));
        break;
      }
      if (j > i) out.push(body.slice(i, j));
      out.push(html`<mark>${body.slice(j, j + needle.length)}</mark>`);
      i = j + needle.length;
    }
    return out;
  }

  private link(hit: SearchHit): string {
    const target = unitForChunk(this.index, hit.chunk);
    if (!target) return '#/';
    return `#/read/${target.witness}/${target.unit}?app=${encodeURIComponent(hit.app)}`;
  }

  render() {
    const query = this.query.trim();
    if (query.length < 2) {
      return html`<section class="search">
        <h1>Ricerca</h1>
        <p class="hint">Scrivi almeno due lettere per cercare nei passaggi che variano.</p>
      </section>`;
    }
    return html`<section class="search">
      <h1>Ricerca: «${query}»</h1>
      ${this.state === 'loading' ? html`<p class="hint">Cerco…</p>` : null}
      ${this.state === 'error' ? html`<p class="notice">Indice di ricerca non disponibile.</p>` : null}
      ${this.state === 'done' && !this.hits.length
        ? html`<p class="hint">Nessun passaggio variante contiene questa parola.</p>`
        : null}
      ${this.hits.length
        ? html`<ol class="hits">
            ${this.hits.map((hit) => {
              const target = unitForChunk(this.index, hit.chunk);
              const unit = target
                ? (this.index?.units[target.witness] ?? []).find((u) => u.id === target.unit)
                : undefined;
              return html`<li>
                <a href=${this.link(hit)}>
                  <span class="hit-text">${this.snippet(hit, query)}</span>
                  <span class="hit-meta">
                    <code>${hit.app}</code>
                    <span>${target ? `${target.witness} · ${unit?.label ?? target.unit}` : hit.chunk}</span>
                  </span>
                </a>
              </li>`;
            })}
          </ol>`
        : null}
    </section>`;
  }
}

customElements.define('fv-search-view', FvSearchView);
