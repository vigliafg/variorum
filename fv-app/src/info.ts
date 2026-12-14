import { LitElement, html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

type Page = { title: string; body: string };

const PAGES: Record<string, Page> = {
  progetto: {
    title: 'Il progetto',
    body: `
      <p><em>Frankenstein Variorum</em> è un'edizione digitale che mette a confronto cinque versioni del
      romanzo di Mary Shelley. Non sceglie un testo definitivo: mostra come il testo cambia.</p>
      <p>Per ogni passaggio che varia, lo <strong>spine</strong> (l'apparato critico standoff) registra le
      letture di tutti i testimoni. Le differenze sono rese con quattro livelli di grigio, così restano
      leggibili anche a chi non distingue i colori.</p>
      <h3>Che cosa aggiunge questa app</h3>
      <ul>
        <li>Un solo nucleo di codice per web, Android, iOS e desktop.</li>
        <li>Dati convertiti una volta sola: l'app non interpreta XML mentre si legge.</li>
        <li>Funziona senza rete: il pacchetto dati si salva sul dispositivo.</li>
      </ul>
      <h3>Fonti</h3>
      <ul>
        <li><a href="https://frankensteinvariorum.org/" rel="noreferrer">frankensteinvariorum.org</a>, l'edizione pubblicata.</li>
        <li><a href="https://github.com/FrankensteinVariorum" rel="noreferrer">github.com/FrankensteinVariorum</a>, i dati e la pipeline.</li>
      </ul>`,
  },
  testimoni: {
    title: 'I cinque testimoni',
    body: `
      <dl class="witness-list">
        <dt>MS</dt>
        <dd>I quaderni manoscritti del 1816–17, conservati alla Bodleian Library. Le immagini e le
        trascrizioni TEI vengono dallo Shelley-Godwin Archive. Il manoscritto è incompleto: manca una parte
        ampia dell'inizio e c'è una lacuna a metà.</dd>
        <dt>1818</dt>
        <dd>La prima edizione, pubblicata anonima. Il testo digitale deriva dalla Pennsylvania Electronic
        Edition, corretto sul facsimile.</dd>
        <dt>Thomas</dt>
        <dd>Una copia dell'edizione 1818 con correzioni e note di mano della Shelley, conservata alla Morgan
        Library &amp; Museum.</dd>
        <dt>1823</dt>
        <dd>L'edizione preparata da William Godwin, la prima che porta il nome dell'autrice. Il testo è stato
        ricavato da OCR e poi corretto.</dd>
        <dt>1831</dt>
        <dd>L'edizione riveduta in modo profondo, con la nuova introduzione. Testo dalla Pennsylvania
        Electronic Edition, verificato sul facsimile.</dd>
      </dl>`,
  },
  dati: {
    title: 'I dati',
    body: `
      <p>I dati arrivano dal repository <code>fv-data</code> del progetto, in TEI/XML:</p>
      <ul>
        <li><code>2023-variorum-chapters/</code>: 146 file, uno per capitolo di ogni testimone.</li>
        <li><code>2023-standoff_Spine/</code>: 33 file <code>spine_C01…C33.xml</code> con l'apparato critico.</li>
        <li><code>FV_ODD/</code>: la personalizzazione TEI del progetto.</li>
      </ul>
      <h3>La conversione</h3>
      <p>Uno script Node legge i due insiemi e produce:</p>
      <ul>
        <li><code>index.json</code>: testimoni, capitoli e indice delle 33 unità.</li>
        <li><code>chunks/Cxx.json</code>: il testo dei testimoni con i segmenti marcati, più le varianti.</li>
        <li><code>search.json</code>: indice delle parole dei passaggi varianti.</li>
      </ul>
      <p>I rimandi assoluti dello spine diventano link relativi, quindi funzionano anche senza rete.</p>
      <h3>Limite noto</h3>
      <p>427 rimandi dello spine (0,9%) puntano a segmenti che i file dei testimoni non contengono: due file
      del manoscritto sono stati rinumerati dopo la generazione dello spine. L'app li marca come
      «testo non disponibile» e non li tratta come omissioni.</p>`,
  },
  licenze: {
    title: 'Licenze e crediti',
    body: `
      <p>I contenuti dell'edizione sono distribuiti con licenza
      <a href="https://creativecommons.org/licenses/by-nc/4.0/legalcode" rel="noreferrer">CC BY-NC 4.0</a>.
      Il codice del sito e della pipeline è distribuito con licenza
      <a href="https://www.gnu.org/licenses/agpl-3.0.html" rel="noreferrer">AGPL-3.0</a>; questa app, che
      deriva da quel lavoro, resta AGPL-3.0.</p>
      <h3>Crediti</h3>
      <p>Edizione e pipeline: Elisa Beshero-Bondar, Raffaele Viglianti, Yuying Jin, Rikk Mulligan, Jon
      Klancher, Scott Weingart, Matthew Lincoln, John Quirk, Steven Gotzler, Avery Wiscomb.</p>
      <p>Immagini e trascrizioni del manoscritto: Shelley-Godwin Archive. Copia Thomas: Morgan Library &amp;
      Museum. Facsimili: CMU Libraries. Sedi del progetto: newtFire (Penn State Behrend) e MITH (University
      of Maryland).</p>`,
  },
};

export class FvInfo extends LitElement {
  static properties = { page: { attribute: false } };
  page = 'progetto';

  createRenderRoot(): HTMLElement {
    return this;
  }

  render() {
    const page = PAGES[this.page] ?? PAGES.progetto;
    return html`<article class="info">
      <nav class="info-nav">
        ${Object.entries(PAGES).map(
          ([id, item]) =>
            html`<a href=${`#/info/${id}`} class=${id === this.page ? 'on' : ''}>${item.title}</a>`,
        )}
      </nav>
      <h1>${page.title}</h1>
      ${unsafeHTML(page.body)}
      <p class="back"><a href="#/">← Torna alla home</a></p>
    </article>`;
  }
}

customElements.define('fv-info', FvInfo);
