import { LitElement, html } from 'lit';
import type { Edition, Variant } from './data.js';

/**
 * The critical apparatus of the selected variation.
 * Desktop: right column. Phone: bottom sheet (CSS only).
 */
export class FvApparatus extends LitElement {
  static properties = {
    variant: { attribute: false },
    editions: { attribute: false },
    current: { attribute: false },
    glosses: { attribute: false },
  };

  variant: Variant | null = null;
  editions: Edition[] = [];
  current = '';
  glosses: Record<string, string> = {};

  createRenderRoot(): HTMLElement {
    return this;
  }

  private edition(id: string): Edition | undefined {
    return this.editions.find((e) => e.id === id);
  }

  private goto(witness: string, target: string | null) {
    if (!target) return;
    this.dispatchEvent(
      new CustomEvent('goto', { detail: { witness, target }, bubbles: true, composed: true }),
    );
  }

  private dots(group: Variant['groups'][number]) {
    return html`<div class="wits">
      ${Object.entries(group.readings).map(([id, reading]) => {
        const ed = this.edition(id);
        const label = ed?.label ?? id;
        const cls = `wit ${id === this.current ? 'on' : ''} ${reading.absent ? 'absent' : ''}`;
        const style = `--dot:${ed?.color ?? '#666'}`;
        if (!reading.target) {
          return html`<span class=${cls} style=${style} title=${reading.absent ? `Non presente in ${label}` : label}>
            <i></i>${label}
          </span>`;
        }
        return html`<button class=${cls} style=${style} @click=${() => this.goto(id, reading.target)} title=${`Vai a ${label}`}>
          <i></i>${label}
        </button>`;
      })}
    </div>`;
  }

  render() {
    if (!this.variant) {
      return html`<div class="panel-empty">
        <h2>Apparato</h2>
        <p>Tocca un passaggio evidenziato nel testo.</p>
        <p class="hint">Le sfumature più scure indicano uno scarto maggiore tra le edizioni.</p>
      </div>`;
    }

    const groups = this.variant.groups;
    return html`<div class="panel-body">
      <header class="panel-head">
        <h2>Variazione <code>${this.variant.id}</code></h2>
        <p class="hint">${groups.length} gruppi di lettura · livello ${this.variant.level}</p>
      </header>
      <ol class="groups">
        ${groups.map((group) => {
          const wits = Object.keys(group.readings);
          if (!wits.length) return null;
          const present = wits.filter((id) => !group.readings[id].absent);
          const here = wits.includes(this.current);
          const mine = present.includes(this.current);
          const shown = mine && group.readings[this.current]?.text
            ? this.current
            : (present.find((id) => group.readings[id].text) ?? (mine ? this.current : present[0]));
          const reading = shown ? group.readings[shown] : null;
          // Every reading group stays visible, not only the current witness:
          // the whole selected passage can be compared across all witnesses.
          return html`<li class="group ${here ? 'is-current' : ''} ${present.length ? '' : 'is-empty'}">
            ${this.dots(group)}
            ${present.length === 0
              ? html`<p class="reading omission">Non presente in ${wits
                  .map((id) => this.edition(id)?.label ?? id)
                  .join(', ')}.</p>`
              : html`
                  ${reading && reading.text
                    ? html`<p class="reading">${reading.text}</p>`
                    : reading && reading.unresolved
                      ? html`<p class="reading omission">Testo non disponibile: il rimando dello spine non trova il segmento nel file del testimone.</p>`
                      : html`<p class="reading omission">Testo non disponibile.</p>`}
                  ${this.glosses[`${this.variant?.id}|${group.rg}`]
                    ? html`<p class="gloss" lang="it">↳ ${this.glosses[`${this.variant?.id}|${group.rg}`]}</p>`
                    : null}
                `}
          </li>`;
        })}
      </ol>
    </div>`;
  }
}

customElements.define('fv-apparatus', FvApparatus);
