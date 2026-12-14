import { LitElement, html, nothing } from 'lit';
import type { Chunk, Edition } from './data.js';
import type { TrBlock } from './translation.js';
import { covers } from './align.js';
import './reader.js';

/** Two witnesses side by side on the same collation unit. */
export class FvCompare extends LitElement {
  static properties = {
    chunk: { attribute: false },
    left: { attribute: false },
    right: { attribute: false },
    selected: { attribute: false },
    levels: { attribute: false },
    editions: { attribute: false },
    translations: { attribute: false },
  };

  chunk: Chunk | null = null;
  left = '1818';
  right = '1831';
  selected: string | null = null;
  levels: Record<string, number> = {};
  editions: Edition[] = [];
  translations: Record<string, TrBlock[] | null | undefined> = {};

  createRenderRoot(): HTMLElement {
    return this;
  }

  private onTrClick = (event: Event) => {
    const id = ((event.target as HTMLElement | null)?.closest('.trb') as HTMLElement | null)?.dataset
      .from;
    if (id) this.dispatchEvent(new CustomEvent('pick', { detail: { id }, bubbles: true, composed: true }));
  };

  private translated(witness: string) {
    const blocks = this.translations[witness];
    if (blocks === undefined) return nothing;
    if (blocks === null || !blocks.length) {
      return html`<p class="hint cmp-tr-none">
        Traduzione non ancora disponibile per questo testimone.
      </p>`;
    }
    return html`<div class="cmp-tr" @click=${this.onTrClick}>
      <div class="tr-text">
        ${blocks.map(
          (block) => html`<p
            class="trb ${covers({ from: block.from, to: block.to }, this.selected) ? 'sel' : ''}"
            data-from=${block.from ?? ''}
            data-to=${block.to ?? ''}
          >
            ${block.text}
          </p>`,
        )}
      </div>
    </div>`;
  }

  private column(witness: string) {
    const edition = this.editions.find((e) => e.id === witness);
    const texts = this.chunk?.texts[witness] ?? [];
    return html`<div class="cmp-col">
      <h2 class="cmp-head" style=${`--dot:${edition?.color ?? '#666'}`}>
        <i></i>${edition?.label ?? witness}
      </h2>
      <fv-reader
        .texts=${texts}
        .levels=${this.levels}
        .selected=${this.selected}
        .edition=${witness}
      ></fv-reader>
      ${this.translated(witness)}
    </div>`;
  }

  render() {
    return html`<div class="compare">${this.column(this.left)}${this.column(this.right)}</div>`;
  }
}

customElements.define('fv-compare', FvCompare);
