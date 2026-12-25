/* ==========================================================================
   NOKK OS — gestore delle finestre
   Apre, chiude, riduce a icona, ingrandisce, trascina e ridimensiona.
   Tiene conto di quale finestra è in primo piano e salva tutto nello stato.
   ========================================================================== */
(function () {
  'use strict';

  const NOKK = window.NOKK;
  const area = document.getElementById('area-finestre');

  const finestre = [];      // finestre aperte, in ordine di apertura
  let finestraAttiva = null;
  let ripristino = false;   // vero mentre si riaprono le finestre salvate

  const SVG_COMANDI = {
    riduci: '<path d="M5 12h14"/>',
    ingrandisci: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
    ripristina: '<rect x="8" y="8" width="11" height="11" rx="2.5"/><path d="M5 15.5V7.5A2.5 2.5 0 0 1 7.5 5h8"/>',
    chiudi: '<path d="M6 6l12 12M18 6 6 18"/>'
  };

  function iconaComando(nome) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVG_COMANDI[nome] + '</svg>';
  }

  // Su schermo stretto (telefono) le finestre sono a tutto schermo
  NOKK.eMobile = () => window.matchMedia('(max-width: 640px)').matches;

  // Accessori per la scrivania e la barra delle applicazioni
  NOKK.finestre = () => finestre.slice();
  NOKK.finestraAttiva = () => finestraAttiva;
  NOKK.finestraDaId = (id) => finestre.find(f => f.id === id) || null;

  // ---------- Geometria ----------
  // Tiene la finestra dentro l'area visibile (solo su schermo largo)
  function limita(f) {
    if (NOKK.eMobile() || f.ingrandita) return;
    const r = area.getBoundingClientRect();
    const app = NOKK.app(f.app) || {};
    const minL = Math.min(app.minLarghezza || 300, Math.max(200, r.width - 16));
    const minA = Math.min(app.minAltezza || 220, Math.max(160, r.height - 16));
    f.larghezza = Math.max(Math.min(f.larghezza, r.width - 16), minL);
    f.altezza = Math.max(Math.min(f.altezza, r.height - 16), minA);
    f.x = Math.max(-(f.larghezza - 120), Math.min(f.x, r.width - 120));
    f.y = Math.max(0, Math.min(f.y, r.height - 46));
  }

  // Scrive la posizione e la misura della finestra nel DOM.
  // Su telefono il CSS (con !important) la ignora e la mette a tutto schermo.
  function applicaGeometria(f) {
    const stile = f.elemento.style;
    stile.left = Math.round(f.x) + 'px';
    stile.top = Math.round(f.y) + 'px';
    stile.width = Math.round(f.larghezza) + 'px';
    stile.height = Math.round(f.altezza) + 'px';
  }

  // ---------- Creazione dell'elemento finestra ----------
  function creaElementoFinestra(f, app) {
    const el = document.createElement('section');
    el.className = 'finestra';
    el.dataset.id = f.id;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', app.nome);
    el.innerHTML =
      '<header class="barra-titolo">' +
        '<span class="icona-finestra" style="--colore-app:' + app.colore + '">' + NOKK.svg(app.icona) + '</span>' +
        '<h2 class="titolo-finestra"></h2>' +
        '<div class="controlli-finestra">' +
          '<button type="button" class="controllo" data-azione="riduci" title="Riduci a icona" aria-label="Riduci a icona">' + iconaComando('riduci') + '</button>' +
          '<button type="button" class="controllo" data-azione="ingrandisci" title="Ingrandisci" aria-label="Ingrandisci">' + iconaComando('ingrandisci') + '</button>' +
          '<button type="button" class="controllo chiudi" data-azione="chiudi" title="Chiudi" aria-label="Chiudi">' + iconaComando('chiudi') + '</button>' +
        '</div>' +
      '</header>' +
      '<div class="contenuto"></div>' +
      '<div class="maniglia" title="Ridimensiona" aria-hidden="true"></div>';
    return el;
  }

  // ---------- Classi e barra delle applicazioni ----------
  function aggiornaTutte() {
    finestre.forEach(f => {
      f.elemento.classList.toggle('attiva', f === finestraAttiva && !f.minimizzata);
      f.elemento.classList.toggle('nascosta', f.minimizzata);
      f.elemento.classList.toggle('ingrandita', f.ingrandita);
    });
    if (typeof NOKK.aggiornaBarraApplicazioni === 'function') NOKK.aggiornaBarraApplicazioni();
  }

  // ---------- Primo piano, riduci, ingrandisci, chiudi ----------
  function portaInPrimoPiano(f) {
    if (!f || f.minimizzata) return;
    if (finestraAttiva === f) return;
    finestraAttiva = f;
    f.z = ++NOKK.stato.prossimoZ;
    f.elemento.style.zIndex = f.z;
    aggiornaTutte();
    if (typeof f.onAttiva === 'function') {
      try { f.onAttiva(); } catch (errore) { console.error(errore); }
    }
    if (!ripristino) NOKK.salvaStato();
  }

  function primaVisibile(esclusa) {
    let migliore = null;
    finestre.forEach(f => {
      if (f !== esclusa && !f.minimizzata && (!migliore || f.z > migliore.z)) migliore = f;
    });
    return migliore;
  }

  function riduci(f) {
    f.minimizzata = true;
    if (finestraAttiva === f) {
      const successiva = primaVisibile(f);
      finestraAttiva = successiva;
      if (successiva) {
        successiva.z = ++NOKK.stato.prossimoZ;
        successiva.elemento.style.zIndex = successiva.z;
        if (typeof successiva.onAttiva === 'function') successiva.onAttiva();
      }
    }
    aggiornaTutte();
    NOKK.salvaStato();
  }

  function commutaIngrandita(f) {
    if (NOKK.eMobile()) return;
    f.ingrandita = !f.ingrandita;
    if (!f.ingrandita) limita(f);
    aggiornaTutte();
    NOKK.salvaStato();
  }

  function chiudi(f) {
    if (typeof f.onChiudi === 'function') {
      try { f.onChiudi(); } catch (errore) { console.error(errore); }
    }
    const indice = finestre.indexOf(f);
    if (indice >= 0) finestre.splice(indice, 1);
    f.elemento.remove();
    if (finestraAttiva === f) {
      finestraAttiva = primaVisibile(f);
      if (finestraAttiva) {
        finestraAttiva.z = ++NOKK.stato.prossimoZ;
        finestraAttiva.elemento.style.zIndex = finestraAttiva.z;
        if (typeof finestraAttiva.onAttiva === 'function') finestraAttiva.onAttiva();
      }
    }
    aggiornaTutte();
    NOKK.salvaStato();
  }

  // Dalla barra delle applicazioni: riapre o riduce a icona
  NOKK.mostraFinestra = function (f) {
    if (!f) return;
    if (f === finestraAttiva && !f.minimizzata) { riduci(f); return; }
    f.minimizzata = false;
    portaInPrimoPiano(f);
  };

  // ---------- Trascinamento e ridimensionamento (solo su schermo largo) ----------
  function collegaEventi(f) {
    const barra = f.elemento.querySelector('.barra-titolo');
    const maniglia = f.elemento.querySelector('.maniglia');

    // Qualsiasi clic dentro la finestra la porta in primo piano
    f.elemento.addEventListener('pointerdown', () => portaInPrimoPiano(f), true);

    // Pulsanti della barra del titolo
    f.elemento.querySelector('.controlli-finestra').addEventListener('click', (ev) => {
      const bottone = ev.target.closest('button[data-azione]');
      if (!bottone) return;
      const azione = bottone.dataset.azione;
      if (azione === 'riduci') riduci(f);
      else if (azione === 'ingrandisci') commutaIngrandita(f);
      else if (azione === 'chiudi') chiudi(f);
    });

    // Trascinamento dalla barra del titolo
    barra.addEventListener('pointerdown', (ev) => {
      if (ev.button !== undefined && ev.button !== 0) return;
      if (ev.target.closest('button')) return;
      if (NOKK.eMobile() || f.ingrandita) return;
      ev.preventDefault();

      const inizio = { px: ev.clientX, py: ev.clientY, x: f.x, y: f.y };
      const r = area.getBoundingClientRect();
      try { barra.setPointerCapture(ev.pointerId); } catch (errore) { /* non grave */ }
      f.elemento.classList.add('trascinando');

      const muovi = (e) => {
        f.x = Math.max(-(f.larghezza - 120), Math.min(inizio.x + e.clientX - inizio.px, r.width - 120));
        f.y = Math.max(0, Math.min(inizio.y + e.clientY - inizio.py, r.height - 46));
        f.elemento.style.left = Math.round(f.x) + 'px';
        f.elemento.style.top = Math.round(f.y) + 'px';
      };
      const fine = () => {
        barra.removeEventListener('pointermove', muovi);
        barra.removeEventListener('pointerup', fine);
        barra.removeEventListener('pointercancel', fine);
        try { barra.releasePointerCapture(ev.pointerId); } catch (errore) { /* non grave */ }
        f.elemento.classList.remove('trascinando');
        NOKK.salvaStato();
      };
      barra.addEventListener('pointermove', muovi);
      barra.addEventListener('pointerup', fine);
      barra.addEventListener('pointercancel', fine);
    });

    // Ridimensionamento dall'angolo in basso a destra
    maniglia.addEventListener('pointerdown', (ev) => {
      if (ev.button !== undefined && ev.button !== 0) return;
      if (NOKK.eMobile() || f.ingrandita) return;
      ev.preventDefault();
      ev.stopPropagation();

      const app = NOKK.app(f.app) || {};
      const r = area.getBoundingClientRect();
      const inizio = { px: ev.clientX, py: ev.clientY, l: f.larghezza, a: f.altezza };
      const maxL = r.width - f.x;
      const maxA = r.height - f.y;
      const minL = Math.min(app.minLarghezza || 300, maxL);
      const minA = Math.min(app.minAltezza || 220, maxA);
      try { maniglia.setPointerCapture(ev.pointerId); } catch (errore) { /* non grave */ }
      f.elemento.classList.add('trascinando');

      const muovi = (e) => {
        f.larghezza = Math.max(Math.min(inizio.l + e.clientX - inizio.px, maxL), minL);
        f.altezza = Math.max(Math.min(inizio.a + e.clientY - inizio.py, maxA), minA);
        f.elemento.style.width = Math.round(f.larghezza) + 'px';
        f.elemento.style.height = Math.round(f.altezza) + 'px';
      };
      const fine = () => {
        maniglia.removeEventListener('pointermove', muovi);
        maniglia.removeEventListener('pointerup', fine);
        maniglia.removeEventListener('pointercancel', fine);
        try { maniglia.releasePointerCapture(ev.pointerId); } catch (errore) { /* non grave */ }
        f.elemento.classList.remove('trascinando');
        NOKK.salvaStato();
      };
      maniglia.addEventListener('pointermove', muovi);
      maniglia.addEventListener('pointerup', fine);
      maniglia.addEventListener('pointercancel', fine);
    });
  }

  // ---------- Creazione di una finestra ----------
  // salvata: dati arrivati dallo stato (ripristino dopo il ricaricamento)
  function creaFinestra(app, parametri, salvata) {
    const r = area.getBoundingClientRect();
    let f;

    if (salvata) {
      f = {
        id: String(salvata.id || ''),
        app: app.id,
        titolo: app.nome,
        x: Number(salvata.x) || 40,
        y: Number(salvata.y) || 28,
        larghezza: Number(salvata.larghezza) || app.larghezza,
        altezza: Number(salvata.altezza) || app.altezza,
        minimizzata: !!salvata.minimizzata,
        ingrandita: !!salvata.ingrandita,
        z: Number(salvata.z) || 10,
        stato: (salvata.stato && typeof salvata.stato === 'object') ? salvata.stato : {}
      };
      if (!f.id || finestre.some(g => g.id === f.id)) f.id = 'w' + (NOKK.stato.prossimoId++);
      limita(f);
    } else {
      const larghezza = Math.min(app.larghezza, Math.max(300, r.width - 24));
      const altezza = Math.min(app.altezza, Math.max(220, r.height - 24));
      const passo = finestre.length % 6;
      f = {
        id: 'w' + (NOKK.stato.prossimoId++),
        app: app.id,
        titolo: app.nome,
        x: Math.max(8, Math.min(40 + passo * 32, r.width - larghezza - 8)),
        y: Math.max(8, Math.min(28 + passo * 28, r.height - altezza - 8)),
        larghezza: larghezza,
        altezza: altezza,
        minimizzata: false,
        ingrandita: false,
        z: 0,
        stato: {}
      };
      limita(f);
    }

    // Il contatore degli id resta sempre avanti a quelli già usati
    const numero = parseInt(f.id.replace(/\D/g, ''), 10);
    if (Number.isFinite(numero) && numero >= NOKK.stato.prossimoId) NOKK.stato.prossimoId = numero + 1;

    f.elemento = creaElementoFinestra(f, app);
    f.contenuto = f.elemento.querySelector('.contenuto');

    // Metodi comodi per le app
    f.aggiornaTitolo = function (testo) {
      if (testo !== undefined) f.titolo = testo;
      f.elemento.querySelector('.titolo-finestra').textContent = f.titolo;
      aggiornaTutte();
    };
    f.portaInPrimoPiano = () => portaInPrimoPiano(f);
    f.chiudi = () => chiudi(f);
    f.riduci = () => riduci(f);

    applicaGeometria(f);
    collegaEventi(f);
    area.appendChild(f.elemento);
    finestre.push(f);

    if (f.z > NOKK.stato.prossimoZ) NOKK.stato.prossimoZ = f.z;
    if (!salvata) f.z = ++NOKK.stato.prossimoZ;
    f.elemento.style.zIndex = f.z;

    // Avvia l'app: costruisce l'interfaccia dentro f.contenuto
    try {
      app.avvia(f, parametri || {});
    } catch (errore) {
      console.error('NOKK: errore nell\'avvio di «' + app.id + '»', errore);
      f.contenuto.innerHTML = '<div class="errore-app">Questa app non si è avviata. Ricarica la pagina e riprova.</div>';
    }
    f.aggiornaTitolo();

    if (ripristino) return f;
    if (f.minimizzata) {
      aggiornaTutte();
      NOKK.salvaStato();
      return f;
    }
    portaInPrimoPiano(f);
    return f;
  }

  // ---------- API per aprire app e file ----------
  NOKK.apriApp = function (appId, parametri) {
    parametri = parametri || {};
    const app = NOKK.app(appId);
    if (!app) { NOKK.avvisa('App non trovata: ' + appId); return null; }

    // App con una sola finestra: riusa quella aperta
    if (app.unica) {
      const gia = finestre.find(f => f.app === appId);
      if (gia) { gia.minimizzata = false; portaInPrimoPiano(gia); return gia; }
    }
    // File già aperto in una finestra della stessa app: porta quella in primo piano
    if (parametri.file) {
      const gia = finestre.find(f => f.app === appId && f.stato && f.stato.file === parametri.file);
      if (gia) { gia.minimizzata = false; portaInPrimoPiano(gia); return gia; }
    }
    return creaFinestra(app, parametri, null);
  };

  // ---------- Salvataggio e ripristino ----------
  NOKK.serializzaFinestre = function () {
    return finestre.map(f => ({
      id: f.id,
      app: f.app,
      titolo: f.titolo,
      x: Math.round(f.x),
      y: Math.round(f.y),
      larghezza: Math.round(f.larghezza),
      altezza: Math.round(f.altezza),
      minimizzata: !!f.minimizzata,
      ingrandita: !!f.ingrandita,
      z: f.z,
      stato: f.stato
    }));
  };

  NOKK.ripristinaFinestre = function () {
    ripristino = true;
    const salvate = (NOKK.stato.finestre || []).slice().sort((a, b) => (Number(a.z) || 0) - (Number(b.z) || 0));
    let ultima = null;

    salvate.forEach(s => {
      if (!s || !NOKK.app(s.app)) return;
      const app = NOKK.app(s.app);
      if (app.unica && finestre.some(g => g.app === app.id)) return;
      const f = creaFinestra(app, {}, s);
      if (f && !f.minimizzata) ultima = f;
    });

    ripristino = false;
    finestraAttiva = ultima;
    if (ultima && typeof ultima.onAttiva === 'function') {
      try { ultima.onAttiva(); } catch (errore) { console.error(errore); }
    }
    aggiornaTutte();
    NOKK.salvaStato();
  };

  // Chiamata quando cambia la misura della pagina: rimette le finestre dentro lo schermo
  NOKK.ridimensionaSchermo = function () {
    finestre.forEach(f => {
      limita(f);
      applicaGeometria(f);
    });
    NOKK.salvaStato();
  };
})();
