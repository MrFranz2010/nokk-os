/* ==========================================================================
   NOKK OS — nucleo
   Contiene: utilità, icone, stato salvato nel browser, file system,
   registro delle app, impostazioni, dialoghi e avvisi.

   Per aggiungere una nuova app basta chiamare NOKK.registraApp({...})
   (vedi js/apps.js e il README).
   ========================================================================== */
(function () {
  'use strict';

  const NOKK = (window.NOKK = window.NOKK || {});
  NOKK.eventi = new EventTarget();

  // ---------- Utilità ----------
  NOKK.esc = function (testo) {
    return String(testo)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  NOKK.clona = function (oggetto) {
    return JSON.parse(JSON.stringify(oggetto));
  };

  // ---------- Icone SVG (disegnate con il tratto, colore dal CSS) ----------
  const ICONE = {
    cartella: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l2 2.2h7.4A2.5 2.5 0 0 1 21 9.7v7.8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z"/>',
    nota: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    calcolatrice: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
    terminale: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M12.5 15H17"/>',
    codice: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
    libro: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    impostazioni: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z"/>',
    generica: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    sole: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    luna: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    ricerca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    promemoria: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    convertitore: '<path d="M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 3v4M16 3v4"/><circle cx="8" cy="13" r="1" fill="currentColor"/><circle cx="12" cy="13" r="1" fill="currentColor"/><circle cx="16" cy="13" r="1" fill="currentColor"/>'
  };

  NOKK.svg = function (nome) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONE[nome] || ICONE.generica) + '</svg>';
  };

  // ---------- Stato salvato (localStorage) ----------
  const CHIAVE = 'nokk.stato.v1';
  NOKK.CHIAVE = CHIAVE;

  NOKK.SFONDI = [
    { id: 'nokk', nome: 'NOKK' },
    { id: 'tramonto', nome: 'Tramonto' },
    { id: 'oceano', nome: 'Oceano' },
    { id: 'bosco', nome: 'Bosco' },
    { id: 'notte', nome: 'Notte' }
  ];

  function fsIniziale() {
    return {
      '/Documenti': { tipo: 'dir' },
      '/Documenti/benvenuto.txt': {
        tipo: 'file',
        contenuto: [
          'Benvenuto in NOKK OS!',
          '',
          'Questo è un mini sistema operativo che vive tutto nel browser.',
          'I tuoi file restano in questo browser (nella memoria locale)',
          'e non vengono inviati da nessuna parte.',
          '',
          'Prova a:',
          '- creare una cartella con il File manager;',
          '- scrivere una nota con Note e salvarla;',
          '- aprire il Terminale e scrivere "aiuto".',
          '',
          'Buon divertimento!'
        ].join('\n')
      },
      '/Documenti/idee.txt': {
        tipo: 'file',
        contenuto: [
          'Lista delle idee per NOKK OS',
          '',
          '- App per NOKK Script',
          '- App per NOKK',
          '- Nuovi sfondi',
          '- Altri comandi per il Terminale'
        ].join('\n')
      },
      '/Note': { tipo: 'dir' },
      '/Scrivania': { tipo: 'dir' },
      '/Immagini': { tipo: 'dir' },
      '/Script': { tipo: 'dir' },
      '/Script/ciao.nokk': {
        tipo: 'file',
        contenuto: [
          '# Hello world: your first NOKK Script program',
          '# Open it with NOKK Script (or from the File manager) and press Esegui.',
          '',
          'say "Ciao, mondo!"'
        ].join('\n')
      }
    };
  }

  function statoIniziale() {
    return {
      versione: 1,
      impostazioni: {
        tema: 'scuro',
        sfondo: 'nokk',
        sfondoTipo: 'preset',     // 'preset' | 'immagine' | 'colore' | 'gradiente'
        sfondoImmagine: '',       // data URL
        sfondoColore: '#1a1a2e',
        sfondoGradiente: 'linear-gradient(135deg, #1a1a2e, #16213e)',
        accento: '#7c5cff',
        raggio: 6,
        dimensioneIcone: 50,
        dimensioneTesto: 14,
        animazioni: true,
        orologio24h: true,
        orologioSecondi: false,
        orologioData: true,
        barraAlto: false,
        barraAltezza: 52,
        ordineIcone: null
      },
      fs: fsIniziale(),
      finestre: [],
      prossimoId: 1,
      prossimoZ: 10
    };
  }

  function caricaStato() {
    const base = statoIniziale();
    try {
      const salvato = JSON.parse(localStorage.getItem(CHIAVE) || 'null');
      if (salvato && typeof salvato === 'object') {
        if (salvato.impostazioni && typeof salvato.impostazioni === 'object') {
          Object.assign(base.impostazioni, salvato.impostazioni);
        }
        if (salvato.fs && typeof salvato.fs === 'object') base.fs = salvato.fs;
        if (Array.isArray(salvato.finestre)) base.finestre = salvato.finestre;
        if (Number.isFinite(salvato.prossimoId)) base.prossimoId = salvato.prossimoId;
        if (Number.isFinite(salvato.prossimoZ)) base.prossimoZ = salvato.prossimoZ;
      }
    } catch (errore) {
      console.warn('NOKK: stato non leggibile, uso quello iniziale.', errore);
    }
    if (!['scuro', 'chiaro'].includes(base.impostazioni.tema)) base.impostazioni.tema = 'scuro';
    if (!NOKK.SFONDI.some(s => s.id === base.impostazioni.sfondo)) base.impostazioni.sfondo = 'nokk';
    if (!base.impostazioni.accento) base.impostazioni.accento = '#7c5cff';
    if (!Number.isFinite(base.impostazioni.raggio)) base.impostazioni.raggio = 6;
    if (!Number.isFinite(base.impostazioni.dimensioneIcone)) base.impostazioni.dimensioneIcone = 50;
    if (!Number.isFinite(base.impostazioni.dimensioneTesto)) base.impostazioni.dimensioneTesto = 14;
    if (typeof base.impostazioni.animazioni !== 'boolean') base.impostazioni.animazioni = true;
    if (typeof base.impostazioni.orologio24h !== 'boolean') base.impostazioni.orologio24h = true;
    if (typeof base.impostazioni.orologioSecondi !== 'boolean') base.impostazioni.orologioSecondi = false;
    if (typeof base.impostazioni.orologioData !== 'boolean') base.impostazioni.orologioData = true;
    return base;
  }

  NOKK.stato = caricaStato();

  // Salvataggio con piccola attesa (per non scrivere a ogni tasto premuto)
  let timerSalvataggio = null;
  let staReimpostando = false; // vero durante "Reimposta NOKK": in quel caso non si salva più nulla

  NOKK.salvaStato = function () {
    clearTimeout(timerSalvataggio);
    timerSalvataggio = setTimeout(NOKK.salvaSubito, 200);
  };

  NOKK.salvaSubito = function () {
    clearTimeout(timerSalvataggio);
    timerSalvataggio = null;
    if (staReimpostando) return;
    if (typeof NOKK.serializzaFinestre === 'function') {
      NOKK.stato.finestre = NOKK.serializzaFinestre();
    }
    try {
      localStorage.setItem(CHIAVE, JSON.stringify(NOKK.stato));
    } catch (errore) {
      console.warn('NOKK: salvataggio non riuscito.', errore);
      if (typeof NOKK.avvisa === 'function') NOKK.avvisa('Memoria del browser piena: salvataggio non riuscito.');
    }
  };

  window.addEventListener('pagehide', () => NOKK.salvaSubito());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') NOKK.salvaSubito();
  });

  // ---------- Impostazioni ----------
  NOKK.applicaImpostazioni = function () {
    const imp = NOKK.stato.impostazioni;
    document.documentElement.dataset.tema = imp.tema === 'chiaro' ? 'chiaro' : 'scuro';
    document.body.dataset.sfondo = NOKK.SFONDI.some(s => s.id === imp.sfondo) ? imp.sfondo : 'nokk';
    // Sfondo personalizzato
    applicaSfondoPersonalizzato(imp);
    // Accento
    document.documentElement.style.setProperty('--accento', imp.accento || '#7c5cff');
    // Raggio
    document.documentElement.style.setProperty('--raggio', (imp.raggio || 6) + 'px');
    // Dimensione testo
    document.body.style.fontSize = (imp.dimensioneTesto || 14) + 'px';
    // Dimensione icone scrivania
    document.documentElement.style.setProperty('--icona-size', (imp.dimensioneIcone || 50) + 'px');
    // Animazioni
    document.documentElement.style.setProperty('--animazioni', imp.animazioni === false ? 'none' : '');
    document.body.classList.toggle('no-anim', imp.animazioni === false);
    // Barra in basso: altezza
    document.documentElement.style.setProperty('--barra-h', (imp.barraAltezza || 52) + 'px');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', imp.tema === 'chiaro' ? '#eef0fb' : '#0b0d17');
  };

  function applicaSfondoPersonalizzato(imp) {
    const tipo = imp.sfondoTipo || 'preset';
    if (tipo === 'preset') {
      // usa il CSS esistente via data-sfondo
      document.body.style.background = '';
      document.body.style.backgroundImage = '';
      document.body.style.backgroundColor = '';
      return;
    }
    if (tipo === 'immagine' && imp.sfondoImmagine) {
      document.body.style.background = 'url(' + imp.sfondoImmagine + ') center/cover no-repeat fixed';
      return;
    }
    if (tipo === 'colore') {
      document.body.style.background = imp.sfondoColore || '#1a1a2e';
      return;
    }
    if (tipo === 'gradiente') {
      document.body.style.background = imp.sfondoGradiente || 'linear-gradient(135deg, #1a1a2e, #16213e)';
      return;
    }
  }

  NOKK.imposta = function (modifiche) {
    Object.assign(NOKK.stato.impostazioni, modifiche);
    NOKK.applicaImpostazioni();
    NOKK.salvaStato();
    NOKK.eventi.dispatchEvent(new Event('impostazioni-cambiate'));
  };

  NOKK.reimposta = function () {
    // Blocca i salvataggi (anche quello fatto prima del ricaricamento),
    // poi cancella i dati e ricarica la pagina da zero.
    staReimpostando = true;
    clearTimeout(timerSalvataggio);
    try { localStorage.removeItem(CHIAVE); } catch (errore) { /* niente da fare */ }
    window.location.reload();
  };

  // ---------- File system (una mappa semplice: percorso -> voce) ----------
  // Le cartelle sono voci di tipo "dir"; i file hanno "tipo: file" e "contenuto".
  // I figli di una cartella sono tutte le voci il cui percorso genitore è la cartella.

  function normalizza(percorso) {
    const pila = [];
    String(percorso).split('/').forEach(parte => {
      if (!parte || parte === '.') return;
      if (parte === '..') pila.pop();
      else pila.push(parte);
    });
    return '/' + pila.join('/');
  }

  function genitore(percorso) {
    if (percorso === '/') return null;
    const taglio = percorso.lastIndexOf('/');
    return taglio <= 0 ? '/' : percorso.slice(0, taglio);
  }

  function nomeDi(percorso) {
    return percorso === '/' ? '/' : percorso.slice(percorso.lastIndexOf('/') + 1);
  }

  // Unisce una base e un percorso relativo (supporta "/", ".." e "~" = radice)
  function unisci(base, relativo) {
    let rel = String(relativo == null ? '' : relativo).trim();
    if (!rel) return normalizza(base);
    if (rel.startsWith('~')) rel = rel.slice(1) || '/';
    if (rel.startsWith('/')) return normalizza(rel);
    return normalizza((base === '/' ? '' : base) + '/' + rel);
  }

  function notificaFs() {
    NOKK.eventi.dispatchEvent(new Event('fs-cambiato'));
    NOKK.salvaStato();
  }

  NOKK.fs = {
    normalizza: normalizza,
    genitore: genitore,
    nomeDi: nomeDi,
    unisci: unisci,

    esiste(percorso) {
      const p = normalizza(percorso);
      return p === '/' || Object.prototype.hasOwnProperty.call(NOKK.stato.fs, p);
    },
    tipo(percorso) {
      const p = normalizza(percorso);
      if (p === '/') return 'dir'; // la radice esiste sempre
      const voce = NOKK.stato.fs[p];
      return voce ? voce.tipo : null;
    },
    eDirectory(percorso) { return this.tipo(percorso) === 'dir'; },
    eFile(percorso) { return this.tipo(percorso) === 'file'; },

    elenca(percorso) {
      const cartella = normalizza(percorso);
      const figli = [];
      Object.keys(NOKK.stato.fs).forEach(p => {
        if (p !== cartella && genitore(p) === cartella) {
          figli.push({ nome: nomeDi(p), percorso: p, tipo: NOKK.stato.fs[p].tipo });
        }
      });
      figli.sort((a, b) => {
        if (a.tipo !== b.tipo) return a.tipo === 'dir' ? -1 : 1;
        return a.nome.localeCompare(b.nome, 'it', { numeric: true, sensitivity: 'base' });
      });
      return figli;
    },

    creaCartella(percorso) {
      const p = normalizza(percorso);
      if (p === '/' || this.esiste(p)) return false;
      const g = genitore(p);
      if (!g || !this.eDirectory(g)) return false;
      NOKK.stato.fs[p] = { tipo: 'dir' };
      notificaFs();
      return true;
    },

    creaFile(percorso, contenuto = '') {
      const p = normalizza(percorso);
      if (p === '/' || this.esiste(p)) return false;
      const g = genitore(p);
      if (!g || !this.eDirectory(g)) return false;
      NOKK.stato.fs[p] = { tipo: 'file', contenuto: String(contenuto) };
      notificaFs();
      return true;
    },

    leggi(percorso) {
      const voce = NOKK.stato.fs[normalizza(percorso)];
      return voce && voce.tipo === 'file' ? voce.contenuto : null;
    },

    scrivi(percorso, contenuto) {
      const voce = NOKK.stato.fs[normalizza(percorso)];
      if (!voce || voce.tipo !== 'file') return false;
      voce.contenuto = String(contenuto);
      notificaFs();
      return true;
    },

    rinomina(vecchio, nuovo) {
      const da = normalizza(vecchio);
      const a = normalizza(nuovo);
      if (da === '/') return false;
      if (da === a) return this.esiste(da);
      if (!this.esiste(da) || this.esiste(a)) return false;
      const g = genitore(a);
      if (!g || !this.eDirectory(g)) return false;
      if (a.startsWith(da + '/')) return false; // non spostare una cartella dentro se stessa

      const fs = NOKK.stato.fs;
      const modifiche = {};
      Object.keys(fs).forEach(p => {
        if (p === da) modifiche[a] = fs[p];
        else if (p.startsWith(da + '/')) modifiche[a + p.slice(da.length)] = fs[p];
      });
      Object.keys(fs).forEach(p => {
        if (p === da || p.startsWith(da + '/')) delete fs[p];
      });
      Object.assign(fs, modifiche);
      notificaFs();
      return true;
    },

    elimina(percorso) {
      const p = normalizza(percorso);
      if (p === '/' || !this.esiste(p)) return false;
      const fs = NOKK.stato.fs;
      Object.keys(fs).forEach(k => {
        if (k === p || k.startsWith(p + '/')) delete fs[k];
      });
      notificaFs();
      return true;
    },

    formatoDimensione(testo) {
      const byte = new Blob([String(testo)]).size;
      return byte < 1024 ? byte + ' B' : (byte / 1024).toFixed(1).replace('.', ',') + ' KB';
    }
  };

  // Nome libero in una cartella: "Nuova cartella", "Nuova cartella (2)", ...
  NOKK.nomeLibero = function (cartella, base) {
    let nome = base;
    let n = 1;
    while (NOKK.fs.esiste(unisci(cartella, nome))) {
      n += 1;
      const punto = base.lastIndexOf('.');
      nome = punto > 0 ? base.slice(0, punto) + ' (' + n + ')' + base.slice(punto) : base + ' (' + n + ')';
    }
    return nome;
  };

  // ---------- Registro delle app ----------
  // Ogni app è un oggetto con:
  //   id, nome, descrizione, icona, colore, larghezza, altezza (misure iniziali),
  //   avvia(finestra, parametri) -> costruisce l'interfaccia dentro finestra.contenuto
  // Opzioni: minLarghezza, minAltezza, unica (una sola finestra), nascosta (non in Start).
  const appRegistrate = new Map();
  const estensioni = new Map([
    ['txt', 'note'], ['md', 'note'], ['log', 'note'], ['json', 'note'],
    ['js', 'note'], ['css', 'note'], ['html', 'note'], ['csv', 'note'],
    ['nokk', 'nokk-script']
  ]);

  NOKK.registraApp = function (def) {
    if (!def || !def.id || typeof def.avvia !== 'function') {
      throw new Error('NOKK: app non valida, servono almeno id e avvia().');
    }
    if (appRegistrate.has(def.id)) {
      console.warn('NOKK: app già registrata, ignorata:', def.id);
      return null;
    }
    const app = Object.assign({
      nome: def.id,
      descrizione: '',
      icona: 'generica',
      colore: 'linear-gradient(135deg,#7c5cff,#22d3ee)',
      larghezza: 560,
      altezza: 420,
      minLarghezza: 300,
      minAltezza: 220,
      unica: false,
      nascosta: false
    }, def);
    appRegistrate.set(app.id, app);
    NOKK.eventi.dispatchEvent(new CustomEvent('app-registrata', { detail: app }));
    return app;
  };

  NOKK.app = function (id) { return appRegistrate.get(id) || null; };
  NOKK.elencoApp = function () { return Array.from(appRegistrate.values()); };

  // Associa un'estensione a un'app (per aprire i file con l'app giusta)
  NOKK.associaEstensione = function (estensione, appId) {
    estensioni.set(String(estensione).toLowerCase().replace(/^\./, ''), appId);
  };

  NOKK.appPerFile = function (percorso) {
    const nome = String(percorso).split('/').pop();
    const punto = nome.lastIndexOf('.');
    const est = punto > 0 ? nome.slice(punto + 1).toLowerCase() : '';
    const id = estensioni.get(est) || 'note';
    return appRegistrate.has(id) ? id : 'note';
  };

  // Apre un file con l'app associata alla sua estensione
  NOKK.apriFile = function (percorso) {
    const p = NOKK.fs.normalizza(percorso);
    if (!NOKK.fs.eFile(p)) { NOKK.avvisa('File non trovato.'); return null; }
    return NOKK.apriApp(NOKK.appPerFile(p), { file: p });
  };

  // ---------- Dialoghi e avvisi ----------
  let chiudiDialogoAttivo = null;

  function mostraDialogo(opzioni) {
    return new Promise((risolvi) => {
      if (chiudiDialogoAttivo) chiudiDialogoAttivo(null);

      const sfondo = document.getElementById('dialogo');
      const modulo = document.getElementById('modulo-dialogo');
      const titolo = document.getElementById('dialogo-titolo');
      const testo = document.getElementById('dialogo-testo');
      const campo = document.getElementById('dialogo-campo');
      const annulla = document.getElementById('dialogo-annulla');
      const ok = document.getElementById('dialogo-ok');

      titolo.textContent = opzioni.titolo || '';
      testo.textContent = opzioni.testo || '';
      testo.hidden = !opzioni.testo;
      ok.textContent = opzioni.etichettaOk || 'OK';
      ok.className = 'bottone ' + (opzioni.pericoloso ? 'pericolo' : 'primario');

      if (opzioni.campo) {
        campo.hidden = false;
        campo.value = opzioni.valore || '';
        campo.placeholder = opzioni.segnaposto || '';
      } else {
        campo.hidden = true;
        campo.value = '';
      }

      sfondo.hidden = false;

      function finisci(risultato) {
        if (chiudiDialogoAttivo !== finisci) return;
        chiudiDialogoAttivo = null;
        sfondo.hidden = true;
        modulo.onsubmit = null;
        annulla.onclick = null;
        sfondo.onpointerdown = null;
        document.removeEventListener('keydown', daTastiera, true);
        risolvi(risultato);
      }

      function daTastiera(ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          finisci(null);
        }
      }

      chiudiDialogoAttivo = finisci;
      document.addEventListener('keydown', daTastiera, true);

      modulo.onsubmit = (ev) => {
        ev.preventDefault();
        if (opzioni.campo) {
          const valore = campo.value.trim();
          if (!valore) { campo.focus(); return; }
          finisci(valore);
        } else {
          finisci(true);
        }
      };
      annulla.onclick = () => finisci(null);
      sfondo.onpointerdown = (ev) => { if (ev.target === sfondo) finisci(null); };

      setTimeout(() => {
        if (opzioni.campo) { campo.focus(); campo.select(); }
        else ok.focus();
      }, 30);
    });
  }

  // Chiede un testo. Restituisce il testo (stringa) oppure null se si annulla.
  NOKK.chiediTesto = (opzioni) => mostraDialogo(Object.assign({ campo: true }, opzioni));
  // Chiede una conferma. Restituisce true oppure false.
  NOKK.conferma = (opzioni) => mostraDialogo(Object.assign({ campo: false }, opzioni)).then(r => r === true);

  let timerAvviso = null;
  NOKK.avvisa = function (testo) {
    const el = document.getElementById('avviso');
    if (!el) return;
    el.textContent = testo;
    el.hidden = false;
    clearTimeout(timerAvviso);
    timerAvviso = setTimeout(() => { el.hidden = true; }, 2600);
  };
})();
