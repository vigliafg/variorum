import { LitElement, html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { TextPiece } from './data.js';

/**
 * Renders the text of one witness. Every apparatus segment is a
 * <span class="wv" data-n="C07_app8">, so a click is enough to open
 * the apparatus. Shading comes from the build-time level map.
 *
 * The translated text is not here: it sits in the right-hand panel.
 */
export class FvReader extends LitElement {
  static properties = {
    texts: { attribute: false },
    levels: { attribute: false },
    selected: { attribute: false },
    edition: { attribute: false },
  };

  texts: TextPiece[] = [];
  levels: Record<string, number> = {};
  selected: string | null = null;
  edition = '';

  createRenderRoot(): HTMLElement {
    return this;
  }

  private onClick = (event: Event) => {
    const target = (event.target as HTMLElement | null)?.closest('span.wv') as HTMLElement | null;
    const id = target?.dataset.n;
    if (id) this.emit(id);
  };

  private onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = (event.target as HTMLElement | null)?.closest('span.wv') as HTMLElement | null;
    const id = target?.dataset.n;
    if (id) {
      event.preventDefault();
      this.emit(id);
    }
  };

  private emit(id: string) {
    this.dispatchEvent(new CustomEvent('pick', { detail: { id }, bubbles: true, composed: true }));
  }

  updated() {
    const root = this.querySelector<HTMLElement>('.reading');
    if (!root) return;
    for (const el of root.querySelectorAll<HTMLElement>('span.wv')) {
      const id = el.dataset.n;
      el.classList.remove('sel');
      if (!id) continue;
      const level = this.levels[id];
      if (level) el.dataset.level = String(level);
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      if (this.selected && id === this.selected) el.classList.add('sel');
    }
  }

  render() {
    if (!this.texts.length) {
      return html`<div class="reader-empty">
        <p>Questo testimone non ha testo in questa unità.</p>
        <p class="hint">Usa il selettore in alto per cambiare capitolo o edizione.</p>
      </div>`;
    }
    return html`<article class="reading" @click=${this.onClick} @keydown=${this.onKey}>
      ${this.texts.map(
        (piece) => html`<div class="unit" data-unit=${piece.unit}>${unsafeHTML(piece.html)}</div>`,
      )}
    </article>`;
  }
}

customElements.define('fv-reader', FvReader);
