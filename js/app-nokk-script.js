/* ==========================================================================
   NOKK OS — app NOKK Script
   Finestra per scrivere, salvare ed eseguire programmi in NOKK Script.
   I programmi sono file .nokk nel file system di NOKK OS (cartella /Script).
   ========================================================================== */
(function () {
  'use strict';

  const NOKK = window.NOKK;
  const nokk = NOKK.nokk;
  const CARTELLA = '/Script';
  const ESEMPIO_INIZIALE = (nokk.ESEMPI.find(e => e.id === 'benvenuto') || nokk.ESEMPI[0]).codice;

  // ---------- Finestrella di scelta (usata da Apri ed Esempi) ----------
  // opzioni: { titolo, testo, voci: [{ id, titolo, dettaglio }], vuoto, etichettaChiusa }
  // Restituisce la voce scelta oppure null.
  function scegli(opzioni) {
    return new Promise((risolvi) => {
      const sfondo = document.createElement('div');
      sfondo.className = 'scr-sfondo';
      const voci = opzioni.voci || [];

      sfondo.innerHTML =
        '<div class="scr-modale" role="dialog" aria-modal="true" aria-label="' + NOKK.esc(opzioni.titolo) + '">' +
          '<header class="scr-modale-testata">' +
            '<h3>' + NOKK.esc(opzioni.titolo) + '</h3>' +
            '<button type="button" class="scr-modale-chiudi" data-chiudi aria-label="Chiudi" title="Chiudi">×</button>' +
          '</header>' +
          (opzioni.testo ? '<p class="scr-modale-testo">' + NOKK.esc(opzioni.testo) + '</p>' : '') +
          (voci.length
            ? '<ul class="scr-elenco">' + voci.map((v, i) =>
                '<li><button type="button" class="scr-voce" data-indice="' + i + '">' +
                  '<strong>' + NOKK.esc(v.titolo) + '</strong>' +
                  (v.dettaglio ? '<small>' + NOKK.esc(v.dettaglio) + '</small>' : '') +
                '</button></li>'
              ).join('') + '</ul>'
            : '<p class="scr-modale-vuoto">' + NOKK.esc(opzioni.vuoto || 'Non c\'è nulla da scegliere.') + '</p>') +
          '<footer class="scr-modale-piede">' +
            '<button type="button" class="bottone secondario" data-chiudi>' + NOKK.esc(opzioni.etichettaChiusa || 'Chiudi') + '</button>' +
          '</footer>' +
        '</div>';

      function finisci(risultato) {
        document.removeEventListener('keydown', daTastiera, true);
        sfondo.remove();
        risolvi(risultato);
      }

      function daTastiera(ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          finisci(null);
        }
      }

      sfondo.addEventListener('click', (ev) => {
        if (ev.target === sfondo) { finisci(null); return; }
        if (ev.target.closest('[data-chiudi]')) { finisci(null); return; }
        const voce = ev.target.closest('.scr-voce');
        if (voce) finisci(voci[Number(voce.dataset.indice)] || null);
      });

      document.addEventListener('keydown', daTastiera, true);
      document.body.appendChild(sfondo);
      const primo = sfondo.querySelector('.scr-voce') || sfondo.querySelector('[data-chiudi]');
      if (primo) primo.focus();
    });
  }

  // Tutti i file .nokk salvati nel file system (in /Script e altrove)
  function elencoProgrammi() {
    const fs = NOKK.fs;
    return Object.keys(NOKK.stato.fs)
      .filter(p => NOKK.stato.fs[p].tipo === 'file' && /\.nokk$/i.test(p) && p.startsWith(CARTELLA + '/'))
      .concat(Object.keys(NOKK.stato.fs).filter(p => NOKK.stato.fs[p].tipo === 'file' && /\.nokk$/i.test(p) && !p.startsWith(CARTELLA + '/')))
      .map(p => ({
        id: p,
        titolo: fs.nomeDi(p),
        dettaglio: p + ' · ' + fs.formatoDimensione(NOKK.stato.fs[p].contenuto)
      }));
  }

  // ======================================================================
  // APP NOKK SCRIPT
  // ======================================================================
  NOKK.registraApp({
    id: 'nokk-script',
    nome: 'NOKK Script',
    descrizione: 'Scrivi ed esegui programmi',
    icona: 'codice',
    colore: 'linear-gradient(135deg,#7c5cff,#22d3ee)',
    larghezza: 920,
    altezza: 580,
    minLarghezza: 340,
    minAltezza: 320,

    avvia(win, parametri) {
      const fs = NOKK.fs;
      const s = win.stato;

      // Apertura di un file .nokk scelto dal File manager
      if (parametri && parametri.file && fs.eFile(parametri.file)) {
        s.file = parametri.file;
        s.codice = fs.leggi(parametri.file);
        s.salvato = true;
        s.uscita = [];
      }
      // Prima apertura (o stato vecchio): esempio di benvenuto già pronto
      if (typeof s.codice !== 'string') {
        s.codice = ESEMPIO_INIZIALE;
        s.salvato = true;
        s.file = null;
      }
      if (typeof s.salvato !== 'boolean') s.salvato = true;
      if (!Array.isArray(s.uscita)) s.uscita = [];
      if (s.file && !fs.eFile(s.file)) { s.file = null; s.salvato = false; }

      win.contenuto.innerHTML =
        '<div class="app app-script">' +
          '<div class="scr-barra">' +
            '<div class="scr-azioni">' +
              '<button type="button" class="bottone primario scr-esegui" data-azione="esegui" title="Esegui il programma (Ctrl+Invio)">▶ Esegui</button>' +
              '<button type="button" class="bottone pericolo" data-azione="ferma" title="Ferma il programma in esecuzione" disabled>■ Ferma</button>' +
            '</div>' +
            '<div class="scr-azioni scr-azioni-file">' +
              '<button type="button" class="bottone secondario" data-azione="nuovo">Nuovo</button>' +
              '<button type="button" class="bottone secondario" data-azione="apri">Apri</button>' +
              '<button type="button" class="bottone secondario" data-azione="salva" title="Salva come file .nokk (Ctrl+S)">Salva</button>' +
              '<button type="button" class="bottone secondario" data-azione="esempi">Esempi</button>' +
            '</div>' +
          '</div>' +
          '<div class="scr-corpo">' +
            '<div class="scr-editor">' +
              '<div class="scr-numeri" aria-hidden="true"></div>' +
              '<textarea class="scr-area" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" wrap="off" aria-label="Codice del programma"></textarea>' +
            '</div>' +
            '<div class="scr-output">' +
              '<div class="scr-output-testata" aria-hidden="true">' +
                '<span>Output</span>' +
                '<button type="button" class="scr-pulisci" data-azione="pulisci" title="Pulisci l\'output">Pulisci</button>' +
              '</div>' +
              '<div class="scr-righe" aria-live="polite"></div>' +
            '</div>' +
          '</div>' +
          '<form class="scr-chiedi" hidden autocomplete="off">' +
            '<label class="scr-chiedi-domanda" for="scr-chiedi-campo-riga"></label>' +
            '<div class="scr-chiedi-riga">' +
              '<input class="scr-chiedi-campo" id="scr-chiedi-campo-riga" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="Scrivi la risposta…">' +
              '<button type="submit" class="bottone primario scr-chiedi-invia">Invia</button>' +
              '<button type="button" class="bottone secondario scr-chiedi-annulla">Annulla</button>' +
            '</div>' +
          '</form>' +
          '<div class="scr-stato">' +
            '<span class="scr-percorso"></span>' +
            '<span class="scr-info"></span>' +
          '</div>' +
        '</div>';

      const radice = win.contenuto;
      const area = radice.querySelector('.scr-area');
      const numeri = radice.querySelector('.scr-numeri');
      const righe = radice.querySelector('.scr-righe');
      const moduloChiedi = radice.querySelector('.scr-chiedi');
      const domandaChiedi = radice.querySelector('.scr-chiedi-domanda');
      const campoChiedi = radice.querySelector('.scr-chiedi-campo');
      const elPercorso = radice.querySelector('.scr-percorso');
      const elInfo = radice.querySelector('.scr-info');
      const bottoni = {};
      radice.querySelectorAll('button[data-azione]').forEach(b => { bottoni[b.dataset.azione] = b; });

      // Chiude la casella di chiedi: valore = testo, null = annullato
      let rispostaChiedi = null;

      let inEsecuzione = false;
      let segnala = { fermato: false };   // condiviso con l'interprete in esecuzione

      area.value = s.codice;
      disegnaNumeri();
      disegnaUscita();
      aggiornaStato();
      mostraBottoni();

      // ---------- Numeri di riga ----------
      function disegnaNumeri() {
        const totale = Math.max(1, area.value.split('\n').length);
        let html = '';
        for (let i = 1; i <= totale; i++) html += i + '\n';
        numeri.textContent = html;
        numeri.scrollTop = area.scrollTop;
      }

      // ---------- Output ----------
      function disegnaUscita() {
        righe.innerHTML = s.uscita.map(r => {
          if (r.tipo === 'errore') {
            return '<div class="scr-riga scr-riga-errore">' + NOKK.esc(r.testo) +
              (r.frammento ? '<span class="scr-frammento">→ ' + NOKK.esc(r.frammento) + '</span>' : '') + '</div>';
          }
          if (r.tipo === 'domanda') return '<div class="scr-riga scr-riga-domanda">' + NOKK.esc(r.testo) + '</div>';
          if (r.tipo === 'input') return '<div class="scr-riga scr-riga-input">' + NOKK.esc(r.testo) + '</div>';
          if (r.tipo === 'sistema') return '<div class="scr-riga scr-riga-sistema">' + NOKK.esc(r.testo) + '</div>';
          return '<div class="scr-riga">' + NOKK.esc(r.testo) + '</div>';
        }).join('');
        righe.scrollTop = righe.scrollHeight;
      }

      function aggiungiRiga(tipo, testo, frammento) {
        s.uscita.push({ tipo: tipo, testo: testo, frammento: frammento || '' });
        if (s.uscita.length > 300) s.uscita.splice(0, s.uscita.length - 300);
        disegnaUscita();
        NOKK.salvaStato();
      }

      // ---------- Stato (barra in basso e titolo) ----------
      function aggiornaStato(testoInfo) {
        elPercorso.textContent = s.file ? s.file : 'Nuovo programma (non ancora salvato)';
        if (testoInfo !== undefined) {
          elInfo.textContent = testoInfo;
          elInfo.classList.remove('errore');
        } else if (inEsecuzione) {
          elInfo.textContent = '● In esecuzione…';
        } else if (!s.salvato) {
          elInfo.textContent = 'Modifiche non salvate';
          elInfo.classList.add('modificato');
        } else {
          elInfo.textContent = s.file ? 'Tutto salvato' : '';
          elInfo.classList.remove('modificato');
        }
        if (testoInfo !== undefined) elInfo.classList.remove('modificato');
        win.aggiornaTitolo(s.file ? fs.nomeDi(s.file) : 'NOKK Script');
      }

      function mostraBottoni() {
        bottoni.ferma.disabled = !inEsecuzione;
        bottoni.esegui.disabled = inEsecuzione;
        bottoni.esegui.textContent = inEsecuzione ? '▶ In corso…' : '▶ Esegui';
        radice.querySelector('.app-script').classList.toggle('in-esecuzione', inEsecuzione);
      }

      // ---------- chiedi: casella dedicata, non bloccante ----------
      function chiediRisposta(domanda) {
        return new Promise((risolvi) => {
          domandaChiedi.textContent = domanda;
          campoChiedi.value = '';
          moduloChiedi.hidden = false;
          rispostaChiedi = (valore) => {
            rispostaChiedi = null;
            moduloChiedi.hidden = true;
            risolvi(valore);
          };
          setTimeout(() => campoChiedi.focus(), 30);
        });
      }

      moduloChiedi.addEventListener('submit', (ev) => {
        ev.preventDefault();
        if (rispostaChiedi) rispostaChiedi(campoChiedi.value);
      });

      radice.querySelector('.scr-chiedi-annulla').addEventListener('click', () => {
        if (rispostaChiedi) rispostaChiedi(null);
      });

      campoChiedi.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          if (rispostaChiedi) rispostaChiedi(null);
        }
      });

      // ---------- Esegui / Ferma ----------
      async function esegui() {
        if (inEsecuzione) return;
        inEsecuzione = true;
        segnala = { fermato: false };
        s.uscita = [];
        disegnaUscita();
        aggiornaStato();
        mostraBottoni();

        const risultato = await nokk.esegui(area.value, {
          onScrivi: (testo) => aggiungiRiga('testo', testo),
          onChiedi: async (domanda) => {
            aggiungiRiga('domanda', '? ' + domanda);
            const risposta = await chiediRisposta(domanda);
            if (risposta !== null) aggiungiRiga('input', '› ' + risposta);
            return risposta;
          },
          segnala: segnala
        });

        inEsecuzione = false;
        if (risultato.errore) {
          aggiungiRiga('errore', risultato.errore.testo, risultato.errore.frammento);
          aggiornaStato('Errore alla riga ' + risultato.errore.riga);
          elInfo.classList.add('errore');
        } else if (risultato.fermato) {
          aggiungiRiga('sistema', '■ Programma fermato.');
          aggiornaStato('');
        } else {
          const n = risultato.uscita.length;
          aggiornaStato('Programma finito: ' + n + (n === 1 ? ' riga stampata' : ' righe stampate') + '.');
        }
        mostraBottoni();
        NOKK.salvaStato();
      }

      function ferma() {
        if (!inEsecuzione) return;
        segnala.fermato = true;
        if (rispostaChiedi) rispostaChiedi(null);
        elInfo.textContent = '■ Fermo in corso…';
      }

      // ---------- Salva / Apri / Nuovo / Esempi ----------
      async function salva() {
        let file = s.file;
        if (!file) {
          let nome = await NOKK.chiediTesto({
            titolo: 'Salva programma',
            testo: 'Il programma sarà salvato come file .nokk nella cartella /Script.',
            valore: NOKK.nomeLibero(CARTELLA, 'programma.nokk'),
            segnaposto: 'nome-del-programma.nokk',
            etichettaOk: 'Salva'
          });
          if (nome === null) return;
          nome = nome.trim();
          if (!nome) return;
          if (nome.includes('/') || nome === '.' || nome === '..') {
            NOKK.avvisa('Nome non valido: non usare «/».');
            return;
          }
          if (!/\.[A-Za-z0-9]+$/.test(nome)) nome += '.nokk';
          file = CARTELLA + '/' + nome;
          if (fs.esiste(file)) {
            const ok = await NOKK.conferma({
              titolo: 'File già esistente',
              testo: '«' + nome + '» esiste già in ' + CARTELLA + '. Vuoi sovrascriverlo?',
              etichettaOk: 'Sovrascrivi',
              pericoloso: true
            });
            if (!ok) return;
          }
        }
        if (!fs.eDirectory(CARTELLA)) fs.creaCartella(CARTELLA);
        if (!fs.eDirectory(fs.genitore(file))) fs.creaCartella(fs.genitore(file));
        const riuscito = fs.eFile(file) ? fs.scrivi(file, area.value) : fs.creaFile(file, area.value);
        if (!riuscito) { NOKK.avvisa('Salvataggio non riuscito.'); return; }
        s.file = file;
        s.codice = area.value;
        s.salvato = true;
        aggiornaStato();
        NOKK.salvaStato();
        NOKK.avvisa('Programma salvato in ' + file);
      }

      async function apri() {
        const scelta = await scegli({
          titolo: 'Apri programma',
          testo: 'Scegli un file .nokk. I programmi si salvano nella cartella /Script e si vedono anche nel File manager.',
          voci: elencoProgrammi(),
          vuoto: 'Non ci sono ancora file .nokk. Scrivi un programma e premi «Salva»: lo troverai qui e nel File manager.',
          etichettaChiusa: 'Annulla'
        });
        if (scelta) await caricaFile(scelta.id);
      }

      async function caricaFile(percorso) {
        if (!fs.eFile(percorso)) { NOKK.avvisa('File non trovato.'); return; }
        if (!s.salvato) {
          const ok = await NOKK.conferma({
            titolo: 'Apri programma',
            testo: 'Hai modifiche non salvate. Vuoi comunque aprire «' + fs.nomeDi(percorso) + '»?',
            etichettaOk: 'Apri'
          });
          if (!ok) return;
        }
        s.file = percorso;
        s.codice = fs.leggi(percorso);
        s.salvato = true;
        s.uscita = [];
        area.value = s.codice;
        area.scrollTop = 0;
        area.scrollLeft = 0;
        disegnaNumeri();
        disegnaUscita();
        aggiornaStato();
        NOKK.salvaStato();
      }

      async function nuovo() {
        if (!s.salvato) {
          const ok = await NOKK.conferma({
            titolo: 'Nuovo programma',
            testo: 'Hai modifiche non salvate. Vuoi comunque iniziare un nuovo programma?',
            etichettaOk: 'Continua'
          });
          if (!ok) return;
        }
        s.file = null;
        s.codice = '';
        s.salvato = true;
        s.uscita = [];
        area.value = '';
        disegnaNumeri();
        disegnaUscita();
        aggiornaStato();
        NOKK.salvaStato();
        area.focus();
      }

      async function esempi() {
        const scelta = await scegli({
          titolo: 'Esempi',
          testo: 'Scegli un esempio da caricare nell\'editor. Poi premi Esegui (o Ctrl+Invio).',
          voci: nokk.ESEMPI.filter(e => !e.nascosto).map(e => ({ id: e.id, titolo: e.titolo, dettaglio: e.descrizione })),
          etichettaChiusa: 'Annulla'
        });
        if (scelta) await caricaEsempio(scelta.id);
      }

      // Carica un esempio nell'editor (senza eseguirlo)
      async function caricaEsempio(id, senzaChiedere) {
        const esempio = nokk.ESEMPI.find(e => e.id === id);
        if (!esempio) return false;
        if (senzaChiedere !== true && !s.salvato) {
          const ok = await NOKK.conferma({
            titolo: 'Carica esempio',
            testo: 'Hai modifiche non salvate. Vuoi comunque caricare l\'esempio «' + esempio.titolo + '»?',
            etichettaOk: 'Carica'
          });
          if (!ok) return false;
        }
        s.file = null;
        s.codice = esempio.codice;
        s.salvato = false;
        s.uscita = [];
        area.value = esempio.codice;
        area.scrollTop = 0;
        area.scrollLeft = 0;
        disegnaNumeri();
        disegnaUscita();
        aggiornaStato();
        NOKK.salvaStato();
        return true;
      }

      // Carica un programma, lo esegue subito e aspetta la fine (usato dal Manuale)
      async function prova(codice, idEsempio) {
        if (inEsecuzione) {
          ferma();
          while (inEsecuzione) await new Promise(r => setTimeout(r, 20));
        }
        const esempio = idEsempio ? nokk.ESEMPI.find(e => e.id === idEsempio) : null;
        s.file = null;
        s.codice = String(codice == null ? '' : codice);
        s.salvato = true;
        s.uscita = [];
        area.value = s.codice;
        area.scrollTop = 0;
        area.scrollLeft = 0;
        disegnaNumeri();
        disegnaUscita();
        aggiornaStato(esempio ? 'Esempio: ' + esempio.titolo : '');
        NOKK.salvaStato();
        await esegui();
        return true;
      }

      // ---------- Eventi dell'editor ----------
      area.addEventListener('input', () => {
        s.codice = area.value;
        s.salvato = false;
        disegnaNumeri();
        aggiornaStato();
        NOKK.salvaStato();
      });

      area.addEventListener('scroll', () => { numeri.scrollTop = area.scrollTop; });

      // Tab inserisce due spazi invece di uscire dall'editor
      area.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Tab' || ev.shiftKey || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        ev.preventDefault();
        const inizio = area.selectionStart;
        const fine = area.selectionEnd;
        area.value = area.value.slice(0, inizio) + '  ' + area.value.slice(fine);
        area.selectionStart = area.selectionEnd = inizio + 2;
        s.codice = area.value;
        s.salvato = false;
        disegnaNumeri();
        aggiornaStato();
        NOKK.salvaStato();
      });

      radice.addEventListener('keydown', (ev) => {
        if (!(ev.ctrlKey || ev.metaKey)) return;
        if (ev.key === 'Enter') { ev.preventDefault(); esegui(); }
        else if (ev.key.toLowerCase() === 's') { ev.preventDefault(); salva(); }
      });

      radice.querySelector('.scr-barra').addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-azione]');
        if (!b || b.disabled) return;
        const azione = b.dataset.azione;
        if (azione === 'esegui') esegui();
        else if (azione === 'ferma') ferma();
        else if (azione === 'nuovo') nuovo();
        else if (azione === 'apri') apri();
        else if (azione === 'salva') salva();
        else if (azione === 'esempi') esempi();
      });

      radice.querySelector('.scr-pulisci').addEventListener('click', () => {
        s.uscita = [];
        disegnaUscita();
        aggiornaStato(s.file ? 'Tutto salvato' : '');
        NOKK.salvaStato();
      });

      // Se il file viene eliminato o rinominato altrove, il programma resta come nuovo
      const suFsCambiato = () => {
        if (s.file && s.salvato && !fs.esiste(s.file)) {
          s.file = null;
          s.salvato = false;
          aggiornaStato();
        }
      };
      NOKK.eventi.addEventListener('fs-cambiato', suFsCambiato);
      win.onChiudi = () => {
        NOKK.eventi.removeEventListener('fs-cambiato', suFsCambiato);
        if (inEsecuzione) ferma();
      };

      // Metodi comodi per il Manuale e per i test
      win.nokkScript = {
        esegui: esegui,
        ferma: ferma,
        prova: prova,
        caricaEsempio: caricaEsempio,
        impostaCodice(codice) {
          s.file = null;
          s.codice = String(codice == null ? '' : codice);
          s.salvato = true;
          s.uscita = [];
          area.value = s.codice;
          disegnaNumeri();
          disegnaUscita();
          aggiornaStato();
          NOKK.salvaStato();
        }
      };

      if (!NOKK.eMobile() && NOKK.finestraAttiva() === win) {
        setTimeout(() => area.focus({ preventScroll: true }), 60);
      }
    }
  });

  // ---------- Aiuti per il Manuale ----------
  function trovaOApriFinestra() {
    let win = NOKK.finestre().find(f => f.app === 'nokk-script');
    if (win) {
      if (win.minimizzata || NOKK.finestraAttiva() !== win) NOKK.mostraFinestra(win);
    } else {
      win = NOKK.apriApp('nokk-script');
    }
    return win || null;
  }

  NOKK.nokkScript = {
    // Apre (o riporta davanti) la finestra NOKK Script e carica un esempio nell'editor
    apriEsempio(id) {
      const win = trovaOApriFinestra();
      if (win && win.nokkScript) win.nokkScript.caricaEsempio(id, true);
      return win;
    },
    // Carica un programma nell'editor, lo esegue e aspetta la fine (pulsante Prova del Manuale)
    async prova(codice, opzioni) {
      opzioni = opzioni || {};
      const win = trovaOApriFinestra();
      if (!win || !win.nokkScript) return null;
      await win.nokkScript.prova(codice, opzioni.esempio || null);
      return win;
    }
  };
})();
