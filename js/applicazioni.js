/* ==========================================================================
   NOKK OS — app integrate
   Ogni app si registra con NOKK.registraApp({...}).
   Per aggiungere una nuova app (per esempio NOKK Script o NOKK) basta
   registrarla allo stesso modo: avrà finestra, icona, barra e salvataggio
   automatici, e potrà usare NOKK.fs per leggere e scrivere i file.
   ========================================================================== */
(function () {
  'use strict';

  const NOKK = window.NOKK;

  // ======================================================================
  // FILE — file manager
  // ======================================================================
  NOKK.registraApp({
    id: 'file',
    nome: 'File',
    descrizione: 'Cartelle, file e documenti',
    icona: 'cartella',
    colore: 'linear-gradient(135deg,#6366f1,#a855f7)',
    larghezza: 680,
    altezza: 460,
    minLarghezza: 320,
    minAltezza: 260,

    avvia(win) {
      const fs = NOKK.fs;
      if (!win.stato.cwd || !fs.eDirectory(win.stato.cwd)) win.stato.cwd = '/';
      win.titolo = 'File';

      win.contenuto.innerHTML =
        '<div class="app app-file">' +
          '<div class="fm-barra">' +
            '<div class="fm-percorso" aria-label="Percorso"></div>' +
            '<div class="fm-azioni">' +
              '<button type="button" class="bottone primario" data-azione="nuova-cartella">Nuova cartella</button>' +
              '<button type="button" class="bottone primario" data-azione="nuovo-file">Nuovo file</button>' +
              '<button type="button" class="bottone secondario" data-azione="rinomina" disabled>Rinomina</button>' +
              '<button type="button" class="bottone secondario" data-azione="elimina" disabled>Elimina</button>' +
              '<button type="button" class="bottone secondario" data-azione="apri" disabled>Apri</button>' +
            '</div>' +
          '</div>' +
          '<div class="fm-lista" role="listbox" aria-label="Contenuto della cartella"></div>' +
          '<div class="fm-piede"></div>' +
        '</div>';

      const radice = win.contenuto;
      const elPercorso = radice.querySelector('.fm-percorso');
      const elLista = radice.querySelector('.fm-lista');
      const elPiede = radice.querySelector('.fm-piede');
      const azioni = radice.querySelector('.fm-azioni');
      let selezionato = null;

      function aggiornaBottoni() {
        ['rinomina', 'elimina', 'apri'].forEach(nome => {
          azioni.querySelector('[data-azione="' + nome + '"]').disabled = !selezionato;
        });
      }

      function disegnaPercorso() {
        const parti = win.stato.cwd.split('/').filter(Boolean);
        let html = '<button type="button" class="fm-briciola" data-percorso="/" title="Cartella principale">/</button>';
        let accumulato = '';
        parti.forEach((parte, i) => {
          accumulato += '/' + parte;
          html += '<span class="fm-sep">›</span>' +
            '<button type="button" class="fm-briciola' + (i === parti.length - 1 ? ' attuale' : '') + '" data-percorso="' + NOKK.esc(accumulato) + '">' + NOKK.esc(parte) + '</button>';
        });
        elPercorso.innerHTML = html;
      }

      function disegna() {
        if (selezionato && !fs.esiste(selezionato)) selezionato = null;
        const voci = fs.elenca(win.stato.cwd);
        disegnaPercorso();

        if (!voci.length) {
          elLista.innerHTML = '<p class="fm-vuota">Questa cartella è vuota.</p>';
        } else {
          elLista.innerHTML = voci.map(v => {
            const voce = NOKK.stato.fs[v.percorso];
            const meta = v.tipo === 'dir' ? fs.elenca(v.percorso).length + ' elementi' : fs.formatoDimensione(voce.contenuto);
            const scelta = selezionato === v.percorso;
            return '<button type="button" class="fm-voce' + (scelta ? ' selezionata' : '') + '" data-percorso="' + NOKK.esc(v.percorso) + '" role="option" aria-selected="' + scelta + '">' +
              '<span class="fm-icona fm-icona-' + v.tipo + '">' + NOKK.svg(v.tipo === 'dir' ? 'cartella' : 'nota') + '</span>' +
              '<span class="fm-nome">' + NOKK.esc(v.nome) + '</span>' +
              '<span class="fm-meta">' + NOKK.esc(meta) + '</span>' +
            '</button>';
          }).join('');
        }
        elPiede.textContent = voci.length + (voci.length === 1 ? ' elemento' : ' elementi');
        aggiornaBottoni();
      }

      function apri(percorso) {
        if (fs.eDirectory(percorso)) {
          win.stato.cwd = percorso;
          selezionato = null;
          NOKK.salvaStato();
          disegna();
          elLista.scrollTop = 0;
        } else if (fs.eFile(percorso)) {
          NOKK.apriFile(percorso);
        }
      }

      // Chiede un nome valido (senza "/" e diverso da "." e "..")
      async function chiediNome(opzioni) {
        for (;;) {
          const risposta = await NOKK.chiediTesto(opzioni);
          if (risposta === null) return null;
          const nome = risposta.trim();
          if (!nome || nome === '.' || nome === '..' || nome.includes('/')) {
            NOKK.avvisa('Nome non valido: non usare «/».');
            continue;
          }
          return nome;
        }
      }

      // Un clic seleziona, un secondo clic (o doppio clic) apre
      elLista.addEventListener('click', (ev) => {
        const voce = ev.target.closest('.fm-voce');
        if (!voce) {
          if (selezionato) { selezionato = null; disegna(); }
          return;
        }
        const percorso = voce.dataset.percorso;
        if (selezionato === percorso) { apri(percorso); return; }
        selezionato = percorso;
        disegna();
      });

      elPercorso.addEventListener('click', (ev) => {
        const briciola = ev.target.closest('.fm-briciola');
        if (!briciola) return;
        selezionato = null;
        win.stato.cwd = briciola.dataset.percorso;
        NOKK.salvaStato();
        disegna();
      });

      azioni.addEventListener('click', async (ev) => {
        const bottone = ev.target.closest('button[data-azione]');
        if (!bottone || bottone.disabled) return;
        const cwd = win.stato.cwd;
        const azione = bottone.dataset.azione;

        if (azione === 'nuova-cartella') {
          const nome = await chiediNome({ titolo: 'Nuova cartella', testo: 'Dove: ' + cwd, valore: NOKK.nomeLibero(cwd, 'Nuova cartella'), etichettaOk: 'Crea' });
          if (nome === null) return;
          const percorso = fs.unisci(cwd, nome);
          if (fs.esiste(percorso)) { NOKK.avvisa('Esiste già un elemento con questo nome.'); return; }
          if (fs.creaCartella(percorso)) { selezionato = percorso; disegna(); }
          else NOKK.avvisa('Impossibile creare la cartella.');

        } else if (azione === 'nuovo-file') {
          let nome = await chiediNome({ titolo: 'Nuovo file', testo: 'Dove: ' + cwd, valore: NOKK.nomeLibero(cwd, 'Nuovo file.txt'), etichettaOk: 'Crea' });
          if (nome === null) return;
          if (!nome.includes('.')) nome += '.txt';
          const percorso = fs.unisci(cwd, nome);
          if (fs.esiste(percorso)) { NOKK.avvisa('Esiste già un elemento con questo nome.'); return; }
          if (fs.creaFile(percorso, '')) { selezionato = percorso; disegna(); NOKK.apriFile(percorso); }
          else NOKK.avvisa('Impossibile creare il file.');

        } else if (azione === 'rinomina') {
          if (!selezionato) return;
          const vecchio = selezionato;
          const nome = await chiediNome({ titolo: 'Rinomina', testo: 'Nuovo nome per «' + fs.nomeDi(vecchio) + '»', valore: fs.nomeDi(vecchio), etichettaOk: 'Rinomina' });
          if (nome === null) return;
          const nuovo = fs.unisci(fs.genitore(vecchio), nome);
          if (nuovo === vecchio) return;
          if (fs.esiste(nuovo)) { NOKK.avvisa('Esiste già un elemento con questo nome.'); return; }
          if (fs.rinomina(vecchio, nuovo)) { selezionato = nuovo; disegna(); }
          else NOKK.avvisa('Rinomina non riuscita.');

        } else if (azione === 'elimina') {
          if (!selezionato) return;
          const percorso = selezionato;
          const cartella = fs.eDirectory(percorso);
          const ok = await NOKK.conferma({
            titolo: cartella ? 'Elimina cartella' : 'Elimina file',
            testo: cartella
              ? 'Eliminare «' + fs.nomeDi(percorso) + '» e tutto il suo contenuto?'
              : 'Eliminare «' + fs.nomeDi(percorso) + '»?',
            etichettaOk: 'Elimina',
            pericoloso: true
          });
          if (!ok) return;
          if (fs.elimina(percorso)) { selezionato = null; disegna(); }

        } else if (azione === 'apri') {
          if (selezionato) apri(selezionato);
        }
      });

      // Ripulisce la selezione se il file o la cartella spariscono
      const suFsCambiato = () => disegna();
      NOKK.eventi.addEventListener('fs-cambiato', suFsCambiato);
      win.onChiudi = () => NOKK.eventi.removeEventListener('fs-cambiato', suFsCambiato);

      disegna();
    }
  });

  // ======================================================================
  // NOTE — editor di testo con salvataggio
  // ======================================================================
  NOKK.registraApp({
    id: 'note',
    nome: 'Note',
    descrizione: 'Editor di testo',
    icona: 'nota',
    colore: 'linear-gradient(135deg,#f59e0b,#fb7185)',
    larghezza: 600,
    altezza: 460,
    minLarghezza: 300,
    minAltezza: 240,

    avvia(win, parametri) {
      const fs = NOKK.fs;
      const s = win.stato;

      // Apertura di un file scelto dal File manager
      if (parametri && parametri.file && fs.eFile(parametri.file)) {
        s.file = parametri.file;
        s.contenuto = fs.leggi(parametri.file);
        s.salvato = true;
      }
      if (typeof s.contenuto !== 'string') s.contenuto = '';
      if (typeof s.salvato !== 'boolean') s.salvato = true;
      if (s.file && !fs.eFile(s.file)) { s.file = null; s.salvato = false; }

      win.contenuto.innerHTML =
        '<div class="app app-note">' +
          '<div class="note-barra">' +
            '<span class="note-percorso"></span>' +
            '<div class="note-azioni">' +
              '<button type="button" class="bottone secondario" data-azione="nuovo">Nuovo</button>' +
              '<button type="button" class="bottone primario" data-azione="salva">Salva</button>' +
            '</div>' +
          '</div>' +
          '<textarea class="note-area" spellcheck="false" placeholder="Scrivi qui…" aria-label="Testo della nota"></textarea>' +
          '<div class="note-stato"></div>' +
        '</div>';

      const radice = win.contenuto;
      const areaTesto = radice.querySelector('.note-area');
      const elPercorso = radice.querySelector('.note-percorso');
      const elStato = radice.querySelector('.note-stato');
      areaTesto.value = s.contenuto;

      function aggiorna() {
        elPercorso.textContent = s.file ? s.file : 'Nuova nota (non ancora salvata)';
        win.aggiornaTitolo(s.file ? fs.nomeDi(s.file) : 'Note');
        elStato.textContent = s.salvato
          ? (s.file ? 'Tutto salvato' : 'Nuova nota')
          : 'Modifiche non salvate';
        elStato.classList.toggle('modificato', !s.salvato);
      }

      async function salva() {
        let file = s.file;

        if (!file) {
          let nome = await NOKK.chiediTesto({
            titolo: 'Salva nota',
            testo: 'La nota sarà salvata nella cartella /Note.',
            valore: NOKK.nomeLibero('/Note', 'Nota.txt'),
            segnaposto: 'nome-del-file.txt',
            etichettaOk: 'Salva'
          });
          if (nome === null) return;
          nome = nome.trim();
          if (!nome) return;
          if (nome.includes('/') || nome === '.' || nome === '..') {
            NOKK.avvisa('Nome non valido: non usare «/».');
            return;
          }
          if (!nome.includes('.')) nome += '.txt';
          file = '/Note/' + nome;

          if (fs.esiste(file)) {
            const ok = await NOKK.conferma({
              titolo: 'File già esistente',
              testo: '«' + nome + '» esiste già in /Note. Vuoi sovrascriverlo?',
              etichettaOk: 'Sovrascrivi',
              pericoloso: true
            });
            if (!ok) return;
          }
        }

        // Se la cartella /Note non c'è più, la ricrea
        if (!fs.eDirectory(fs.genitore(file))) fs.creaCartella(fs.genitore(file));

        let riuscito;
        if (fs.eFile(file)) riuscito = fs.scrivi(file, areaTesto.value);
        else riuscito = fs.creaFile(file, areaTesto.value);

        if (!riuscito) { NOKK.avvisa('Salvataggio non riuscito.'); return; }

        s.file = file;
        s.contenuto = areaTesto.value;
        s.salvato = true;
        aggiorna();
        NOKK.salvaStato();
        NOKK.avvisa('Nota salvata in ' + file);
      }

      areaTesto.addEventListener('input', () => {
        s.contenuto = areaTesto.value;
        s.salvato = false;
        aggiorna();
        NOKK.salvaStato();
      });

      areaTesto.addEventListener('keydown', (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
          ev.preventDefault();
          salva();
        }
      });

      radice.querySelector('[data-azione="salva"]').addEventListener('click', salva);

      radice.querySelector('[data-azione="nuovo"]').addEventListener('click', async () => {
        if (!s.salvato) {
          const ok = await NOKK.conferma({
            titolo: 'Nuova nota',
            testo: 'Hai modifiche non salvate. Vuoi comunque creare una nuova nota?',
            etichettaOk: 'Continua'
          });
          if (!ok) return;
        }
        s.file = null;
        s.contenuto = '';
        s.salvato = true;
        areaTesto.value = '';
        aggiorna();
        NOKK.salvaStato();
        areaTesto.focus();
      });

      // Se il file viene eliminato o rinominato altrove, la nota resta come nuova
      const suFsCambiato = () => {
        if (s.file && s.salvato && !fs.esiste(s.file)) {
          s.file = null;
          aggiorna();
        }
      };
      NOKK.eventi.addEventListener('fs-cambiato', suFsCambiato);

      const onChiudiPrecedente = win.onChiudi;
      win.onChiudi = () => {
        NOKK.eventi.removeEventListener('fs-cambiato', suFsCambiato);
        if (typeof onChiudiPrecedente === 'function') onChiudiPrecedente();
      };

      aggiorna();
    }
  });

  // ======================================================================
  // CALCOLATRICE
  // ======================================================================
  NOKK.registraApp({
    id: 'calcolatrice',
    nome: 'Calcolatrice',
    descrizione: 'Conti veloci',
    icona: 'calcolatrice',
    colore: 'linear-gradient(135deg,#0ea5e9,#22d3ee)',
    larghezza: 330,
    altezza: 490,
    minLarghezza: 280,
    minAltezza: 400,

    avvia(win) {
      const s = win.stato;
      if (typeof s.espressione !== 'string') s.espressione = '';
      if (typeof s.storico !== 'string') s.storico = '';

      const tasti = ['C', '⌫', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '='];

      win.contenuto.innerHTML =
        '<div class="app app-calcolatrice" tabindex="-1">' +
          '<div class="calc-display">' +
            '<div class="calc-storico"></div>' +
            '<div class="calc-risultato" aria-live="polite"></div>' +
          '</div>' +
          '<div class="calc-tasti">' +
            tasti.map(t => {
              let classe = 'calc-tasto';
              if ('÷×−+='.includes(t)) classe += ' operatore';
              if (t === 'C') classe += ' pulisci';
              if (t === '⌫') classe += ' cancella';
              if (t === '=') classe += ' uguale';
              return '<button type="button" class="' + classe + '" data-tasto="' + t + '">' + t + '</button>';
            }).join('') +
          '</div>' +
        '</div>';

      const radice = win.contenuto;
      const contenitore = radice.querySelector('.app-calcolatrice');
      const elStorico = radice.querySelector('.calc-storico');
      const elRisultato = radice.querySelector('.calc-risultato');

      function mostra() {
        elStorico.textContent = s.storico;
        elRisultato.textContent = s.espressione || '0';
      }

      // Calcolo sicuro: accetta solo numeri, operatori e parentesi
      function calcola(espressione) {
        const pulita = espressione
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/−/g, '-')
          .replace(/[^0-9+\-*/().\s]/g, '')
          .trim();
        if (!pulita) return null;
        try {
          const risultato = Function('"use strict"; return (' + pulita + ');')();
          if (typeof risultato !== 'number' || !isFinite(risultato)) return null;
          return String(Math.round(risultato * 1e10) / 1e10);
        } catch (errore) {
          return null;
        }
      }

      function premi(tasto) {
        if (tasto === 'C') {
          s.espressione = '';
          s.storico = '';
        } else if (tasto === '⌫') {
          s.espressione = s.espressione.slice(0, -1);
        } else if (tasto === '=') {
          if (!s.espressione.trim() || s.espressione === 'Errore') return;
          const risultato = calcola(s.espressione);
          s.storico = s.espressione + ' =';
          s.espressione = risultato === null ? 'Errore' : risultato;
        } else {
          if (s.espressione === 'Errore') s.espressione = '';
          s.espressione += tasto;
        }
        mostra();
        NOKK.salvaStato();
      }

      radice.querySelector('.calc-tasti').addEventListener('click', (ev) => {
        const bottone = ev.target.closest('button[data-tasto]');
        if (bottone) premi(bottone.dataset.tasto);
      });

      radice.addEventListener('keydown', (ev) => {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
        const mappa = {
          '*': '×', '/': '÷', '-': '−', '+': '+', '(': '(', ')': ')',
          '.': '.', ',': '.', 'Enter': '=', '=': '=', 'Backspace': '⌫',
          'Delete': 'C', 'Escape': 'C', 'c': 'C', 'C': 'C'
        };
        let tasto = null;
        if (/^[0-9]$/.test(ev.key)) tasto = ev.key;
        else if (mappa[ev.key]) tasto = mappa[ev.key];
        if (!tasto) return;
        ev.preventDefault();
        premi(tasto);
      });

      // La finestra attiva riceve i tasti della tastiera
      win.onAttiva = () => contenitore.focus({ preventScroll: true });

      mostra();
      if (NOKK.finestraAttiva() === win) {
        setTimeout(() => contenitore.focus({ preventScroll: true }), 0);
      }
    }
  });

  // ======================================================================
  // TERMINALE
  // ======================================================================
  NOKK.registraApp({
    id: 'terminale',
    nome: 'Terminale',
    descrizione: 'Comandi e file',
    icona: 'terminale',
    colore: 'linear-gradient(135deg,#10b981,#0f766e)',
    larghezza: 620,
    altezza: 420,
    minLarghezza: 300,
    minAltezza: 240,

    avvia(win) {
      const fs = NOKK.fs;
      const s = win.stato;

      if (!s.cwd || !fs.eDirectory(s.cwd)) s.cwd = '/';
      if (!Array.isArray(s.cronologia)) s.cronologia = [];
      if (!Array.isArray(s.uscita)) {
        s.uscita = [
          { tipo: 'sistema', testo: 'NOKK OS — Terminale' },
          { tipo: 'sistema', testo: 'Scrivi «aiuto» per vedere i comandi disponibili.' }
        ];
      }

      win.contenuto.innerHTML =
        '<div class="app app-terminale">' +
          '<div class="term-uscita" aria-live="polite"></div>' +
          '<form class="term-riga" autocomplete="off">' +
            '<span class="term-prompt"></span>' +
            '<input class="term-input" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="Comando" placeholder="Scrivi un comando…">' +
          '</form>' +
        '</div>';

      const radice = win.contenuto;
      const elUscita = radice.querySelector('.term-uscita');
      const elModulo = radice.querySelector('.term-riga');
      const elPrompt = radice.querySelector('.term-prompt');
      const elInput = radice.querySelector('.term-input');
      let indiceCronologia = s.cronologia.length;

      const prompt = () => 'utente@nokk:' + (s.cwd === '/' ? '~' : s.cwd) + '$';

      function disegna() {
        elUscita.innerHTML = s.uscita.map(r =>
          '<div class="term-riga-uscita term-' + r.tipo + '">' + NOKK.esc(r.testo) + '</div>'
        ).join('');
        elUscita.scrollTop = elUscita.scrollHeight;
        elPrompt.textContent = prompt();
      }

      function scrivi(testo, tipo = 'testo') {
        s.uscita.push({ tipo: tipo, testo: testo });
        if (s.uscita.length > 300) s.uscita.splice(0, s.uscita.length - 300);
      }

      function errore(testo) { scrivi(testo, 'errore'); }
      function esito(testo) { scrivi(testo, 'sistema'); }

      function eseguiComando(nome, resto) {
        switch (nome) {
          case 'aiuto':
          case 'help':
            esito([
              'Comandi disponibili:',
              '  aiuto            mostra questo elenco',
              '  ls [cartella]    elenca file e cartelle',
              '  cd [cartella]    cambia cartella (.. per salire, ~ per la radice)',
              '  cat <file>       mostra il contenuto di un file',
              '  mkdir <nome>     crea una cartella',
              '  touch <nome>     crea un file vuoto',
              '  rm [-r] <nome>   elimina un file o una cartella (-r con il contenuto)',
              '  echo <testo>     scrive il testo',
              '  pwd              mostra la cartella attuale',
              '  data             mostra data e ora',
              '  clear            pulisce lo schermo'
            ].join('\n'));
            break;

          case 'ls': {
            const percorso = resto ? fs.unisci(s.cwd, resto) : s.cwd;
            if (!fs.esiste(percorso)) { errore('ls: ' + resto + ': non esiste'); break; }
            if (fs.eFile(percorso)) { scrivi(fs.nomeDi(percorso)); break; }
            const voci = fs.elenca(percorso);
            scrivi(voci.length ? voci.map(v => v.nome + (v.tipo === 'dir' ? '/' : '')).join('   ') : '(cartella vuota)');
            break;
          }

          case 'cd': {
            const percorso = resto ? fs.unisci(s.cwd, resto) : '/';
            if (!fs.esiste(percorso)) { errore('cd: ' + resto + ': non esiste'); break; }
            if (!fs.eDirectory(percorso)) { errore('cd: ' + resto + ': non è una cartella'); break; }
            s.cwd = percorso;
            break;
          }

          case 'cat': {
            if (!resto) { errore('cat: manca il nome del file'); break; }
            const percorso = fs.unisci(s.cwd, resto);
            if (!fs.esiste(percorso)) { errore('cat: ' + resto + ': non esiste'); break; }
            if (fs.eDirectory(percorso)) { errore('cat: ' + resto + ': è una cartella'); break; }
            const contenuto = fs.leggi(percorso);
            scrivi(contenuto === '' ? '(file vuoto)' : contenuto);
            break;
          }

          case 'mkdir': {
            if (!resto) { errore('mkdir: manca il nome della cartella'); break; }
            const percorso = fs.unisci(s.cwd, resto);
            if (fs.esiste(percorso)) { errore('mkdir: ' + resto + ': esiste già'); break; }
            if (!fs.creaCartella(percorso)) errore('mkdir: ' + resto + ': cartella superiore inesistente');
            break;
          }

          case 'touch': {
            if (!resto) { errore('touch: manca il nome del file'); break; }
            const percorso = fs.unisci(s.cwd, resto);
            if (fs.esiste(percorso)) {
              if (fs.eDirectory(percorso)) errore('touch: ' + resto + ': è una cartella');
              break;
            }
            if (!fs.creaFile(percorso, '')) errore('touch: ' + resto + ': cartella superiore inesistente');
            break;
          }

          case 'rm': {
            let obiettivo = resto;
            let ricorsivo = false;
            if (obiettivo.startsWith('-r ') || obiettivo.startsWith('-R ')) {
              ricorsivo = true;
              obiettivo = obiettivo.slice(3).trim();
            } else if (obiettivo === '-r' || obiettivo === '-R') {
              obiettivo = '';
            }
            if (!obiettivo) { errore('rm: manca il nome del file o della cartella'); break; }
            const percorso = fs.unisci(s.cwd, obiettivo);
            if (percorso === '/') { errore('rm: non posso eliminare /'); break; }
            if (!fs.esiste(percorso)) { errore('rm: ' + obiettivo + ': non esiste'); break; }
            if (fs.eDirectory(percorso) && fs.elenca(percorso).length && !ricorsivo) {
              errore('rm: ' + obiettivo + ': è una cartella non vuota (usa rm -r)');
              break;
            }
            fs.elimina(percorso);
            break;
          }

          case 'echo':
            scrivi(resto || '');
            break;

          case 'pwd':
            scrivi(s.cwd);
            break;

          case 'data': {
            const adesso = new Date();
            scrivi(
              adesso.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) +
              ', ' + adesso.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
            );
            break;
          }

          default:
            errore(nome + ': comando non trovato. Scrivi «aiuto» per l\'elenco.');
        }
      }

      function esegui(riga) {
        const comando = riga.trim();
        if (!comando) return;

        if (s.cronologia[s.cronologia.length - 1] !== comando) s.cronologia.push(comando);
        if (s.cronologia.length > 100) s.cronologia.shift();
        indiceCronologia = s.cronologia.length;

        const spazio = comando.indexOf(' ');
        const nome = (spazio === -1 ? comando : comando.slice(0, spazio)).toLowerCase();
        const resto = spazio === -1 ? '' : comando.slice(spazio + 1).trim();

        if (nome === 'clear') {
          s.uscita = [];
          disegna();
          NOKK.salvaStato();
          return;
        }

        scrivi(prompt() + ' ' + comando, 'comando');
        eseguiComando(nome, resto);
        disegna();
        NOKK.salvaStato();
      }

      elModulo.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const valore = elInput.value;
        elInput.value = '';
        esegui(valore);
        elInput.focus();
      });

      elInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowUp') {
          if (!s.cronologia.length) return;
          ev.preventDefault();
          indiceCronologia = Math.max(0, indiceCronologia - 1);
          elInput.value = s.cronologia[indiceCronologia] || '';
        } else if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          if (indiceCronologia < s.cronologia.length - 1) {
            indiceCronologia += 1;
            elInput.value = s.cronologia[indiceCronologia];
          } else {
            indiceCronologia = s.cronologia.length;
            elInput.value = '';
          }
        }
      });

      elUscita.addEventListener('click', () => elInput.focus());

      disegna();
      if (!NOKK.eMobile()) elInput.focus();
    }
  });

  // ======================================================================
  // OROLOGIO
  // ======================================================================
  NOKK.registraApp({
    id: 'orologio',
    nome: 'Orologio',
    descrizione: 'Ora e data',
    icona: 'orologio',
    colore: 'linear-gradient(135deg,#ec4899,#f43f5e)',
    larghezza: 380,
    altezza: 300,
    minLarghezza: 280,
    minAltezza: 240,

    avvia(win) {
      win.titolo = 'Orologio';
      win.contenuto.innerHTML =
        '<div class="app app-orologio">' +
          '<div class="orologio-ora"></div>' +
          '<div class="orologio-data"></div>' +
          '<div class="orologio-nota">Ora locale</div>' +
        '</div>';

      const elOra = win.contenuto.querySelector('.orologio-ora');
      const elData = win.contenuto.querySelector('.orologio-data');

      function aggiorna() {
        const adesso = new Date();
        elOra.textContent = adesso.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        elData.textContent = adesso.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      }

      aggiorna();
      const timer = setInterval(aggiorna, 1000);
      win.onChiudi = () => clearInterval(timer);
    }
  });

  // ======================================================================
  // IMPOSTAZIONI
  // ======================================================================
  NOKK.registraApp({
    id: 'impostazioni',
    nome: 'Impostazioni',
    descrizione: 'Tema, sfondo e dati',
    icona: 'impostazioni',
    colore: 'linear-gradient(135deg,#64748b,#7c5cff)',
    larghezza: 560,
    altezza: 500,
    minLarghezza: 300,
    minAltezza: 280,

    avvia(win) {
      win.titolo = 'Impostazioni';
      win.contenuto.innerHTML =
        '<div class="app app-impostazioni">' +
          '<section class="imp-sezione">' +
            '<h3>Aspetto</h3>' +
            '<p class="imp-aiuto">Scegli il tema e lo sfondo della scrivania.</p>' +
            '<div class="imp-temi" role="group" aria-label="Tema">' +
              '<button type="button" class="imp-tema" data-tema="scuro"><span class="anteprima-tema tema-scuro"></span><span>Scuro</span></button>' +
              '<button type="button" class="imp-tema" data-tema="chiaro"><span class="anteprima-tema tema-chiaro"></span><span>Chiaro</span></button>' +
            '</div>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Sfondo</h3>' +
            '<div class="imp-sfondi">' +
              NOKK.SFONDI.map(sf =>
                '<button type="button" class="imp-sfondo" data-sfondo="' + sf.id + '">' +
                  '<span class="anteprima-sfondo sfondo-' + sf.id + '"></span>' +
                  '<span>' + NOKK.esc(sf.nome) + '</span>' +
                '</button>'
              ).join('') +
            '</div>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Dati</h3>' +
            '<p class="imp-aiuto">Finestre, file e impostazioni sono salvati solo in questo browser, sul tuo dispositivo. Nessun dato lascia il telefono o il computer.</p>' +
            '<div><button type="button" class="bottone pericolo" data-azione="reimposta">Reimposta NOKK</button></div>' +
          '</section>' +
        '</div>';

      const radice = win.contenuto;

      function aggiorna() {
        const imp = NOKK.stato.impostazioni;
        radice.querySelectorAll('.imp-tema').forEach(b => {
          const attivo = b.dataset.tema === imp.tema;
          b.classList.toggle('attivo', attivo);
          b.setAttribute('aria-pressed', String(attivo));
        });
        radice.querySelectorAll('.imp-sfondo').forEach(b => {
          const attivo = b.dataset.sfondo === imp.sfondo;
          b.classList.toggle('attivo', attivo);
          b.setAttribute('aria-pressed', String(attivo));
        });
      }

      radice.querySelector('.imp-temi').addEventListener('click', (ev) => {
        const bottone = ev.target.closest('.imp-tema');
        if (bottone) NOKK.imposta({ tema: bottone.dataset.tema });
      });

      radice.querySelector('.imp-sfondi').addEventListener('click', (ev) => {
        const bottone = ev.target.closest('.imp-sfondo');
        if (bottone) NOKK.imposta({ sfondo: bottone.dataset.sfondo });
      });

      radice.querySelector('[data-azione="reimposta"]').addEventListener('click', async () => {
        const ok = await NOKK.conferma({
          titolo: 'Reimposta NOKK',
          testo: 'Tutte le cartelle, i file, le finestre e le impostazioni salvate in questo browser saranno cancellati. Continuare?',
          etichettaOk: 'Cancella tutto',
          pericoloso: true
        });
        if (ok) NOKK.reimposta();
      });

      const suImpostazioni = () => aggiorna();
      NOKK.eventi.addEventListener('impostazioni-cambiate', suImpostazioni);
      win.onChiudi = () => NOKK.eventi.removeEventListener('impostazioni-cambiate', suImpostazioni);

      aggiorna();
    }
  });
})();
