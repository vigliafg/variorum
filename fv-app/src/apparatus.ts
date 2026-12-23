import { LitElement, html } from 'lit';
import type { Edition, Reading, Variant } from './data.js';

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

  private pill(id: string, reading?: Reading) {
    const ed = this.edition(id);
    const label = ed?.label ?? id;
    const cls = `wit ${id === this.current ? 'on' : ''} ${!reading || reading.absent ? 'absent' : ''}`;
    const style = `--dot:${ed?.color ?? '#666'}`;
    if (!reading?.target) {
      return html`<span class=${cls} style=${style} title=${!reading || reading.absent ? `Non presente in ${label}` : label}>
        <i></i>${label}
      </span>`;
    }
    return html`<button class=${cls} style=${style} @click=${() => this.goto(id, reading.target)} title=${`Vai a ${label}`}>
      <i></i>${label}
    </button>`;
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
    const baseEdition = this.edition(this.current);
    const baseLabel = baseEdition?.label ?? this.current;
    const readingOf = (id: string) => {
      const group = groups.find((g) => g.readings[id]);
      return { group, reading: group?.readings[id] };
    };
    const hasText = (r?: Reading): r is Reading =>
      Boolean(r && !r.absent && !r.unresolved && r.text);
    const baseReading = readingOf(this.current).reading;
    const baseText = hasText(baseReading) ? baseReading.text : null;
    // Compare each card with the witness shown in the main window: the reading
    // witness, or the left column of the comparison.
    const statusOf = (reading?: Reading): 'gray' | 'green' | 'yellow' => {
      if (!baseText) return hasText(reading) ? 'yellow' : 'gray';
      return hasText(reading) && reading.text === baseText ? 'green' : 'yellow';
    };
    return html`<div class="panel-body">
      <header class="panel-head">
        <h2>Variazione <code>${this.variant.id}</code></h2>
        <p class="hint">${this.editions.length} testimoni · ${groups.length} gruppi di lettura · livello ${this.variant.level}</p>
      </header>
      <div class="status-key" aria-label=${`Confronto con il testo del ${baseLabel}`}>
        <span class="key key-gray"><i></i>Non presente in ${baseLabel}</span>
        <span class="key key-green"><i></i>Uguale a ${baseLabel}</span>
        <span class="key key-yellow"><i></i>Variato rispetto a ${baseLabel}</span>
      </div>
      <ol class="groups">
        ${this.editions.map((ed) => {
          const { group, reading } = readingOf(ed.id);
          const absent = !reading || reading.absent;
          const here = ed.id === this.current;
          const status = statusOf(reading);
          const gloss = group && !absent ? this.glosses[`${this.variant?.id}|${group.rg}`] : null;
          // One card per witness: every card shows only its own witness and
          // reading, so all witnesses stay visible at the same time.
          return html`<li class="group status-${status} ${here ? 'is-current' : ''} ${absent ? 'is-empty' : ''}" data-witness=${ed.id} data-status=${status}>
            <div class="wits">${this.pill(ed.id, reading)}</div>
            ${absent
              ? html`<p class="reading omission">Non presente in ${ed.label}.</p>`
              : html`
                  ${reading?.text
                    ? html`<p class="reading">${reading.text}</p>`
                    : reading?.unresolved
                      ? html`<p class="reading omission">Testo non disponibile: il rimando dello spine non trova il segmento nel file del testimone.</p>`
                      : html`<p class="reading omission">Testo non disponibile.</p>`}
                  ${gloss ? html`<p class="gloss" lang="it">↳ ${gloss}</p>` : null}
                `}
          </li>`;
        })}
      </ol>
    </div>`;
  }
}

customElements.define('fv-apparatus', FvApparatus);
