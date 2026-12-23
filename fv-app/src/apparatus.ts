import { LitElement, html, type PropertyValues } from 'lit';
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

  /** Witness card open on phone; null means all cards closed. */
  private openWitness: string | null = null;

  createRenderRoot(): HTMLElement {
    return this;
  }

  protected willUpdate(changed: PropertyValues) {
    // A new variation or a new displayed witness starts with that witness open.
    if (changed.has('current') || changed.has('variant')) this.openWitness = this.current;
  }

  private toggle(id: string) {
    this.openWitness = this.openWitness === id ? null : id;
    this.requestUpdate();
  }

  private headClick(id: string, event: Event) {
    if (!window.matchMedia('(max-width: 900px)').matches) return;
    const target = event.target as Element | null;
    if (target?.closest('button')) return;
    this.toggle(id);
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

    const variant = this.variant;
    const groups = variant.groups;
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
    const previewOf = (reading: Reading | undefined, absent: boolean, label: string): string => {
      if (absent) return `Non presente in ${label}.`;
      if (reading?.text) {
        const text = reading.text.replace(/\s+/g, ' ').trim();
        return text.length > 80 ? `${text.slice(0, 80).trimEnd()}…` : text;
      }
      return 'Testo non disponibile.';
    };
    return html`<div class="panel-body">
      <header class="panel-head">
        <h2>Variazione <code>${variant.id}</code></h2>
        <p class="hint">${this.editions.length} testimoni · ${groups.length} gruppi di lettura · livello ${variant.level}</p>
      </header>
      <div class="status-key" aria-label=${`Confronto con il testo del ${baseLabel}`}>
        <span class="key key-gray"><i></i>Non presente in ${baseLabel}</span>
        <span class="key key-green"><i></i>Uguale a ${baseLabel}</span>
        <span class="key key-yellow"><i></i>Variato rispetto a ${baseLabel}</span>
      </div>
      <ol class="groups">
        ${this.editions.map((ed) => {
          const { group, reading } = readingOf(ed.id);
          const absent = !reading || Boolean(reading.absent);
          const here = ed.id === this.current;
          const status = statusOf(reading);
          const gloss = group && !absent ? this.glosses[`${variant.id}|${group.rg}`] : null;
          const open = this.openWitness === ed.id;
          const bodyId = `card-${variant.id}-${ed.id}`;
          // One card per witness: on phone each card is an accordion panel,
          // while on desktop all cards stay open.
          return html`<li class="group status-${status} ${here ? 'is-current' : ''} ${absent ? 'is-empty' : ''} ${open ? '' : 'is-collapsed'}" data-witness=${ed.id} data-status=${status}>
            <div class="card-head" @click=${(e: Event) => this.headClick(ed.id, e)}>
              <div class="wits">${this.pill(ed.id, reading)}</div>
              <span class="preview" aria-hidden="true">${previewOf(reading, absent, ed.label)}</span>
              <button
                class="acc-toggle"
                type="button"
                aria-expanded=${open ? 'true' : 'false'}
                aria-controls=${bodyId}
                aria-label=${`${open ? 'Chiudi' : 'Apri'} la lettura di ${ed.label}`}
                title=${open ? 'Chiudi lettura' : 'Apri lettura'}
                @click=${() => this.toggle(ed.id)}
              >
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                  <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
              </button>
            </div>
            <div class="card-body" id=${bodyId}>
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
            </div>
          </li>`;
        })}
      </ol>
    </div>`;
  }
}

customElements.define('fv-apparatus', FvApparatus);
