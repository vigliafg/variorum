import { LitElement, html, nothing } from 'lit';
import { unitForChunk, type Index } from './data.js';
import type { Plugin } from './plugin.js';

export class FvHome extends LitElement {
  static properties = {
    index: { attribute: false },
    plugin: { attribute: false },
  };

  index: Index | null = null;
  plugin: Plugin | null = null;

  createRenderRoot(): HTMLElement {
    return this;
  }

  private hrefFor(chunk: string): string {
    const target = unitForChunk(this.index, chunk);
    return target ? `#/read/${target.witness}/${target.unit}` : '#/';
  }

  /** full, part or none: the translation state of one collation unit */
  private stateOf(chunk: string): 'full' | 'part' | 'none' | '' {
    const counts = this.plugin?.coverage?.chunks?.[chunk];
    if (!counts) return '';
    if (counts.translated === 0) return 'none';
    return counts.translated < counts.total ? 'part' : 'full';
  }

  render() {
    const index = this.index;
    if (!index) return html`<p class="hint">Carico l'edizione…</p>`;
    const max = Math.max(...index.chunks.map((c) => c.apps), 1);
    const total = index.chunks.reduce((n, c) => n + c.apps, 0);

    return html`<section class="home">
      <header class="home-head">
        <h1>Frankenstein <span>Variorum</span></h1>
        <p class="lede">
          Cinque testimoni del romanzo di Mary Shelley: il manoscritto, la prima edizione del 1818, la copia
          Thomas, l'edizione Godwin del 1823 e quella rivista del 1831. Ogni passaggio che cambia è segnalato,
          e si apre il confronto con le altre versioni.
        </p>
        <div class="home-actions">
          <a class="cta" href="#/read/1818/vol_1_chapter_i">Leggi il 1818</a>
          <a class="cta ghost" href="#/compare/1818/1831/vol_1_chapter_i">Confronta 1818 e 1831</a>
        </div>
      </header>

      <h2>I testimoni</h2>
      <ul class="editions">
        ${index.editions.map((edition) => {
          const first = index.units[edition.id]?.[0]?.id;
          return html`<li class="edition-card" style=${`--dot:${edition.color}`}>
            <div class="edition-title"><i></i>${edition.label}</div>
            <p>${edition.sub}</p>
            ${first ? html`<a href=${`#/read/${edition.id}/${first}`}>Apri</a>` : null}
          </li>`;
        })}
      </ul>

      <h2>Le 33 unità di collazione</h2>
      <p class="hint">
        Ogni colonna è un'unità. L'altezza mostra quante varianti contiene.
        ${this.plugin?.coverage
          ? 'La barra sotto il numero dice se la traduzione c\'è: verde piena, gialla in parte, grigia assente.'
          : nothing}
      </p>
      <ol class="strip">
        ${index.chunks.map((chunk) => {
          const height = Math.max(10, Math.round((chunk.apps / max) * 100));
          const counts = this.plugin?.coverage?.chunks?.[chunk.id];
          const state = this.stateOf(chunk.id);
          return html`<li class=${state}>
            <a
              href=${this.hrefFor(chunk.id)}
              title=${`${chunk.id} — ${chunk.apps} varianti${counts ? ` · tradotte ${counts.translated} frasi su ${counts.total}` : ''}`}
              aria-label=${`Unità ${chunk.id}, ${chunk.apps} varianti`}
            >
              <span style=${`height:${height}%`}></span>
              <em>${chunk.id.replace('C', '')}</em>
            </a>
          </li>`;
        })}
      </ol>
      <p class="hint">${total} varianti in tutto.</p>

      ${this.plugin?.coverage
        ? html`<h2>Copertura della traduzione</h2>
            <p class="hint">
              ${this.plugin.label}: ${index.chunks.filter((c) => (this.plugin?.coverage?.chunks?.[c.id]?.translated ?? 0) > 0).length}
              unità su ${index.chunks.length} · ${this.plugin.coverage.translated} frasi su
              ${this.plugin.coverage.total}.
            </p>
            <p class="hint">
              ${(() => {
                const missing = index.chunks
                  .filter((c) => (this.plugin?.coverage?.chunks?.[c.id]?.translated ?? 1) === 0)
                  .map((c) => c.id);
                return missing.length ? `Senza traduzione: ${missing.join(', ')}.` : 'Tutte le unità sono tradotte.';
              })()}
            </p>`
        : nothing}

      <h2>Il progetto</h2>
      <ul class="page-links">
        <li><a href="#/info/progetto">Il progetto</a></li>
        <li><a href="#/info/testimoni">I cinque testimoni</a></li>
        <li><a href="#/info/dati">I dati</a></li>
        <li><a href="#/info/licenze">Licenze e crediti</a></li>
      </ul>
    </section>`;
  }
}

customElements.define('fv-home', FvHome);
