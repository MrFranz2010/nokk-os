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
    descrizione: 'Tema, sfondo e personalizzazione',
    icona: 'impostazioni',
    colore: '#64748b',
    larghezza: 600,
    altezza: 640,
    minLarghezza: 320,
    minAltezza: 320,

    avvia(win) {
      win.titolo = 'Impostazioni';
      win.contenuto.innerHTML =
        '<div class="app app-impostazioni">' +
          '<section class="imp-sezione">' +
            '<h3>Aspetto</h3>' +
            '<p class="imp-aiuto">Tema chiaro o scuro.</p>' +
            '<div class="imp-temi" role="group" aria-label="Tema">' +
              '<button type="button" class="imp-tema" data-tema="scuro"><span class="anteprima-tema tema-scuro"></span><span>Scuro</span></button>' +
              '<button type="button" class="imp-tema" data-tema="chiaro"><span class="anteprima-tema tema-chiaro"></span><span>Chiaro</span></button>' +
            '</div>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Colore accento</h3>' +
            '<input type="color" class="imp-colore" data-chiave="accento" value="#7c5cff" aria-label="Colore accento">' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Angoli</h3>' +
            '<label class="imp-riga">Raggio <input type="range" min="0" max="16" data-chiave="raggio" class="imp-range"></label>' +
            '<span class="imp-valore" data-valore="raggio"></span>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Dimensione delle icone</h3>' +
            '<label class="imp-riga">Icone <input type="range" min="32" max="72" data-chiave="dimensioneIcone" class="imp-range"></label>' +
            '<span class="imp-valore" data-valore="dimensioneIcone"></span>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Dimensione del testo</h3>' +
            '<label class="imp-riga">Testo <input type="range" min="12" max="18" data-chiave="dimensioneTesto" class="imp-range"></label>' +
            '<span class="imp-valore" data-valore="dimensioneTesto"></span>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Animazioni</h3>' +
            '<label class="imp-toggle"><input type="checkbox" data-chiave="animazioni"> Animazioni attive</label>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Orologio</h3>' +
            '<label class="imp-toggle"><input type="checkbox" data-chiave="orologio24h"> Formato 24 ore</label>' +
            '<label class="imp-toggle"><input type="checkbox" data-chiave="orologioSecondi"> Mostra i secondi</label>' +
            '<label class="imp-toggle"><input type="checkbox" data-chiave="orologioData"> Mostra la data</label>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Sfondo</h3>' +
            '<p class="imp-aiuto">Scegli un preset, un\'immagine, un colore o un gradiente.</p>' +
            '<div class="imp-sfondi">' +
              NOKK.SFONDI.map(sf =>
                '<button type="button" class="imp-sfondo" data-sfondo="' + sf.id + '">' +
                  '<span class="anteprima-sfondo sfondo-' + sf.id + '"></span>' +
                  '<span>' + NOKK.esc(sf.nome) + '</span>' +
                '</button>'
              ).join('') +
            '</div>' +
            '<div class="imp-sfondo-extra">' +
              '<button type="button" class="bottone secondario" data-sfondo-tipo="immagine">Immagine dal dispositivo</button>' +
              '<input type="file" accept="image/*" class="imp-file-immagine" hidden>' +
              '<label>Colore <input type="color" data-chiave="sfondoColore" class="imp-sfondo-colore"></label>' +
              '<button type="button" class="bottone secondario" data-sfondo-tipo="colore">Usa colore</button>' +
              '<button type="button" class="bottone secondario" data-sfondo-tipo="gradiente">Usa gradiente</button>' +
              '<button type="button" class="bottone secondario" data-sfondo-tipo="preset">Usa preset</button>' +
            '</div>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Ordine delle icone</h3>' +
            '<p class="imp-aiuto">Le icone della scrivania nell\'ordine attuale. Modifica l\'ordine spostandole (funzione semplificata: ripristina l\'ordine predefinito).</p>' +
            '<button type="button" class="bottone secondario" data-azione="ordine-reset">Ordine predefinito</button>' +
          '</section>' +
          '<section class="imp-sezione">' +
            '<h3>Dati</h3>' +
            '<p class="imp-aiuto">Finestre, file e impostazioni sono salvati solo in questo browser, sul tuo dispositivo. Nessun dato lascia il telefono o il computer.</p>' +
            '<div><button type="button" class="bottone pericolo" data-azione="reimposta">Reimposta NOKK</button></div>' +
          '</section>' +
        '</div>';

      const radice = win.contenuto;
      const imp = NOKK.stato.impostazioni;

      function aggiorna() {
        const i = NOKK.stato.impostazioni;
        radice.querySelectorAll('.imp-tema').forEach(b => {
          const attivo = b.dataset.tema === i.tema;
          b.classList.toggle('attivo', attivo);
          b.setAttribute('aria-pressed', String(attivo));
        });
        radice.querySelectorAll('.imp-sfondo').forEach(b => {
          const attivo = b.dataset.sfondo === i.sfondo && (i.sfondoTipo || 'preset') === 'preset';
          b.classList.toggle('attivo', attivo);
          b.setAttribute('aria-pressed', String(attivo));
        });
        const col = radice.querySelector('.imp-colore');
        if (col) col.value = i.accento || '#7c5cff';
        const sc = radice.querySelector('.imp-sfondo-colore');
        if (sc) sc.value = i.sfondoColore || '#1a1a2e';
        radice.querySelectorAll('.imp-range').forEach(r => {
          const k = r.dataset.chiave;
          r.value = i[k];
          const span = radice.querySelector('[data-valore="' + k + '"]');
          if (span) span.textContent = i[k];
        });
        radice.querySelectorAll('.imp-toggle input').forEach(cb => {
          const k = cb.dataset.chiave;
          cb.checked = !!i[k];
        });
      }

      radice.querySelector('.imp-temi').addEventListener('click', (ev) => {
        const b = ev.target.closest('.imp-tema');
        if (b) NOKK.imposta({ tema: b.dataset.tema });
      });

      radice.querySelector('.imp-colore').addEventListener('input', (ev) => {
        NOKK.imposta({ accento: ev.target.value });
      });

      radice.querySelectorAll('.imp-range').forEach(r => {
        r.addEventListener('input', (ev) => {
          const k = ev.target.dataset.chiave;
          const val = Number(ev.target.value);
          NOKK.imposta({ [k]: val });
          const span = radice.querySelector('[data-valore="' + k + '"]');
          if (span) span.textContent = val;
        });
      });

      radice.querySelectorAll('.imp-toggle input').forEach(cb => {
        cb.addEventListener('change', (ev) => {
          const k = ev.target.dataset.chiave;
          NOKK.imposta({ [k]: ev.target.checked });
        });
      });

      radice.querySelector('.imp-sfondi').addEventListener('click', (ev) => {
        const b = ev.target.closest('.imp-sfondo');
        if (b) NOKK.imposta({ sfondo: b.dataset.sfondo, sfondoTipo: 'preset' });
      });

      const fileInput = radice.querySelector('.imp-file-immagine');
      radice.querySelector('[data-sfondo-tipo="immagine"]').addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          NOKK.imposta({ sfondoTipo: 'immagine', sfondoImmagine: reader.result });
          NOKK.avvisa('Sfondo aggiornato.');
        };
        reader.readAsDataURL(f);
      });

      radice.querySelector('[data-sfondo-tipo="colore"]').addEventListener('click', () => {
        const c = radice.querySelector('.imp-sfondo-colore').value;
        NOKK.imposta({ sfondoTipo: 'colore', sfondoColore: c });
      });

      radice.querySelector('[data-sfondo-tipo="gradiente"]').addEventListener('click', () => {
        const c = radice.querySelector('.imp-sfondo-colore').value;
        NOKK.imposta({ sfondoTipo: 'gradiente', sfondoGradiente: 'linear-gradient(135deg, ' + c + ', #000000)' });
      });

      radice.querySelector('[data-sfondo-tipo="preset"]').addEventListener('click', () => {
        NOKK.imposta({ sfondoTipo: 'preset' });
      });

      radice.querySelector('.imp-sfondo-colore').addEventListener('input', (ev) => {
        // aggiorna il colore ma non cambia tipo
        NOKK.stato.impostazioni.sfondoColore = ev.target.value;
        NOKK.salvaStato();
      });

      radice.querySelector('[data-azione="ordine-reset"]').addEventListener('click', () => {
        NOKK.imposta({ ordineIcone: null });
        NOKK.avvisa('Ordine predefinito ripristinato.');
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


  // ======================================================================
  // BROWSER — navigatore web semplice (iframe + preferiti)
  // ======================================================================
  NOKK.registraApp({
    id: 'browser',
    nome: 'Browser',
    descrizione: 'Naviga il web',
    icona: 'ricerca',
    colore: '#2563eb',
    larghezza: 760,
    altezza: 560,
    minLarghezza: 320,
    minAltezza: 260,

    avvia(win) {
      const s = win.stato;
      if (!Array.isArray(s.cronologia)) s.cronologia = [];
      if (typeof s.indice !== 'number') s.indice = -1;
      if (!Array.isArray(s.preferiti)) s.preferiti = [];
      if (typeof s.url !== 'string') s.url = '';

      win.titolo = 'Browser';
      win.contenuto.innerHTML =
        '<div class="app app-browser">' +
          '<div class="br-barra">' +
            '<button type="button" class="br-nav" data-azione="indietro" title="Indietro" aria-label="Indietro">←</button>' +
            '<button type="button" class="br-nav" data-azione="avanti" title="Avanti" aria-label="Avanti">→</button>' +
            '<button type="button" class="br-nav" data-azione="ricarica" title="Ricarica" aria-label="Ricarica">↻</button>' +
            '<input class="br-url" type="url" placeholder="Inserisci un indirizzo…" aria-label="Indirizzo" spellcheck="false" autocapitalize="off">' +
            '<button type="button" class="br-nav" data-azione="vai" title="Vai" aria-label="Vai">Vai</button>' +
            '<button type="button" class="br-nav" data-azione="preferito" title="Aggiungi ai preferiti" aria-label="Preferiti">★</button>' +
          '</div>' +
          '<div class="br-preferiti" aria-label="Preferiti"></div>' +
          '<div class="br-area">' +
            '<iframe class="br-frame" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerpolicy="no-referrer" loading="lazy"></iframe>' +
            '<div class="br-blocco" hidden>' +
              '<p>Questo sito non può essere mostrato dentro NOKK OS (blocca l\'integrazione in altre pagine).</p>' +
              '<button type="button" class="bottone primario" data-azione="apri-nuova">Apri in una nuova scheda</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      const radice = win.contenuto;
      const elUrl = radice.querySelector('.br-url');
      const elFrame = radice.querySelector('.br-frame');
      const elBlocco = radice.querySelector('.br-blocco');
      const elPreferiti = radice.querySelector('.br-preferiti');
      const btnIndietro = radice.querySelector('[data-azione="indietro"]');
      const btnAvanti = radice.querySelector('[data-azione="avanti"]');

      let timerBlocco = null;

      function normalizzaUrl(valore) {
        let v = String(valore || '').trim();
        if (!v) return '';
        if (!/^https?:\/\//i.test(v) && !/^about:/i.test(v)) v = 'https://' + v;
        return v;
      }

      function aggiornaNav() {
        btnIndietro.disabled = s.indice <= 0;
        btnAvanti.disabled = s.indice >= s.cronologia.length - 1;
      }

      function disegnaPreferiti() {
        if (!s.preferiti.length) { elPreferiti.innerHTML = ''; elPreferiti.hidden = true; return; }
        elPreferiti.hidden = false;
        elPreferiti.innerHTML = s.preferiti.map((u, i) =>
          '<button type="button" class="br-pref" data-indice="' + i + '" title="' + NOKK.esc(u) + '">' + NOKK.esc(u.replace(/^https?:\/\//, '').slice(0, 24)) + '</button>'
        ).join('');
      }

      function mostraBlocco(visibile) {
        elBlocco.hidden = !visibile;
        if (visibile) elFrame.style.visibility = 'hidden';
        else elFrame.style.visibility = '';
      }

      function vai(url, aggiungiCronologia) {
        const u = normalizzaUrl(url);
        if (!u) return;
        if (timerBlocco) clearTimeout(timerBlocco);
        mostraBlocco(false);
        elUrl.value = u;
        s.url = u;
        elFrame.src = u;
        if (aggiungiCronologia !== false) {
          // taglia la cronologia avanti
          s.cronologia = s.cronologia.slice(0, s.indice + 1);
          s.cronologia.push(u);
          s.indice = s.cronologia.length - 1;
        }
        aggiornaNav();
        NOKK.salvaStato();
        // Rilevamento blocco: se dopo 8s l'iframe non ha caricato, mostro il fallback
        timerBlocco = setTimeout(() => {
          // non possiamo sapere con certezza; mostriamo il pulsante comunque come aiuto
          // ma solo se l'iframe è vuoto
          try {
            if (!elFrame.contentWindow || !elFrame.contentDocument || !elFrame.contentDocument.body) {
              mostraBlocco(true);
            }
          } catch (e) {
            mostraBlocco(true);
          }
        }, 8000);
      }

      elFrame.addEventListener('load', () => {
        if (timerBlocco) clearTimeout(timerBlocco);
        try {
          // se l'iframe è bloccato, contentDocument è null o vuoto
          const doc = elFrame.contentDocument;
          if (!doc || !doc.body || doc.body.innerHTML.trim() === '') {
            mostraBlocco(true);
          } else {
            mostraBlocco(false);
            try { if (elFrame.contentWindow.location.href !== 'about:blank') s.url = elFrame.contentWindow.location.href; } catch (e) {}
          }
        } catch (e) {
          mostraBlocco(true);
        }
      });

      radice.querySelector('.br-barra').addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-azione]');
        if (!b) return;
        const azione = b.dataset.azione;
        if (azione === 'indietro') {
          if (s.indice > 0) { s.indice -= 1; vai(s.cronologia[s.indice], false); }
        } else if (azione === 'avanti') {
          if (s.indice < s.cronologia.length - 1) { s.indice += 1; vai(s.cronologia[s.indice], false); }
        } else if (azione === 'ricarica') {
          vai(s.url || elUrl.value, false);
        } else if (azione === 'vai') {
          vai(elUrl.value, true);
        } else if (azione === 'preferito') {
          const u = normalizzaUrl(elUrl.value);
          if (u && s.preferiti.indexOf(u) === -1) { s.preferiti.push(u); disegnaPreferiti(); NOKK.salvaStato(); NOKK.avvisa('Aggiunto ai preferiti.'); }
        }
      });

      elUrl.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); vai(elUrl.value, true); }
      });

      radice.querySelector('[data-azione="apri-nuova"]').addEventListener('click', () => {
        const u = normalizzaUrl(s.url || elUrl.value);
        if (u) window.open(u, '_blank', 'noopener');
      });

      elPreferiti.addEventListener('click', (ev) => {
        const b = ev.target.closest('.br-pref');
        if (b) vai(s.preferiti[Number(b.dataset.indice)], true);
      });

      disegnaPreferiti();
      aggiornaNav();
      if (s.url) vai(s.url, false);
      else elUrl.focus();
    }
  });

  // ======================================================================
  // PROMEMORIA — lista di promemoria con notifica
  // ======================================================================
  NOKK.registraApp({
    id: 'promemoria',
    nome: 'Promemoria',
    descrizione: 'Promemoria con data, ora e notifica',
    icona: 'promemoria',
    colore: 'linear-gradient(135deg,#f43f5e,#fb923c)',
    larghezza: 420,
    altezza: 520,
    minLarghezza: 300,
    minAltezza: 320,

    avvia(win) {
      const fs = NOKK.fs;
      const FILE = '/Promemoria/lista.json';
      function assicuraCartella() {
        if (!fs.eDirectory('/Promemoria')) fs.creaCartella('/Promemoria');
      }
      function carica() {
        assicuraCartella();
        if (!fs.eFile(FILE)) { fs.creaFile(FILE, '[]'); return []; }
        try { const d = JSON.parse(fs.leggi(FILE)); return Array.isArray(d) ? d : []; }
        catch (e) { return []; }
      }
      function salva(lista) {
        assicuraCartella();
        if (!fs.eFile(FILE)) fs.creaFile(FILE, JSON.stringify(lista));
        else fs.scrivi(FILE, JSON.stringify(lista));
        NOKK.salvaStato();
      }

      win.titolo = 'Promemoria';
      let lista = carica();
      let notificati = new Set();

      win.contenuto.innerHTML =
        '<div class="app app-promemoria">' +
          '<div class="pm-barra">' +
            '<button type="button" class="bottone primario" data-azione="aggiungi">Nuovo promemoria</button>' +
            '<button type="button" class="bottone secondario" data-azione="permesso">Notifiche</button>' +
          '</div>' +
          '<div class="pm-lista"></div>' +
          '<p class="pm-aiuto">I promemoria restano salvati nel file system (/Promemoria/lista.json). Con il permesso del browser, quando arriva l\'ora parte una notifica.</p>' +
        '</div>';

      const radice = win.contenuto;
      const elLista = radice.querySelector('.pm-lista');

      function formattaDataOra(iso) {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return iso;
        return d.toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      }

      function disegna() {
        lista.sort((a, b) => (a.quando || '').localeCompare(b.quando || ''));
        if (!lista.length) {
          elLista.innerHTML = '<p class="pm-vuota">Nessun promemoria. Premi «Nuovo promemoria» per aggiungerne uno.</p>';
          return;
        }
        elLista.innerHTML = lista.map((p, i) => {
          const scaduto = !p.fatto && new Date(p.quando).getTime() <= Date.now();
          const classe = p.fatto ? 'fatto' : (scaduto ? 'scaduto' : '');
          return '<div class="pm-riga ' + classe + '">' +
            '<div class="pm-testo">' + NOKK.esc(p.testo) + '</div>' +
            '<div class="pm-quando">' + NOKK.esc(formattaDataOra(p.quando)) + '</div>' +
            '<div class="pm-azioni">' +
              '<button type="button" class="bottone secondario" data-i="' + i + '" data-azione="fatto">' + (p.fatto ? 'Riapri' : 'Fatto') + '</button>' +
              '<button type="button" class="bottone pericolo" data-i="' + i + '" data-azione="elimina">Elimina</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }

      async function aggiungi() {
        const testo = await NOKK.chiediTesto({
          titolo: 'Nuovo promemoria',
          testo: 'Testo del promemoria:',
          valore: '',
          segnaposto: 'Comprare il latte',
          etichettaOk: 'Avanti'
        });
        if (testo === null || !testo.trim()) return;
        // data e ora
        const oggi = new Date();
        const yyyy = oggi.getFullYear();
        const mm = String(oggi.getMonth() + 1).padStart(2, '0');
        const dd = String(oggi.getDate()).padStart(2, '0');
        const hh = String(oggi.getHours()).padStart(2, '0');
        const mi = String(oggi.getMinutes()).padStart(2, '0');
        const quando = await NOKK.chiediTesto({
          titolo: 'Quando',
          testo: 'Data e ora (formato AAAA-MM-GG HH:MM):',
          valore: yyyy + '-' + mm + '-' + dd + ' ' + hh + ':' + mi,
          segnaposto: '2026-12-25 18:00',
          etichettaOk: 'Salva'
        });
        if (quando === null || !quando.trim()) return;
        const normalizzato = quando.trim().replace(' ', 'T');
        const d = new Date(normalizzato);
        if (isNaN(d.getTime())) { NOKK.avvisa('Data non valida.'); return; }
        lista.push({ id: Date.now(), testo: testo.trim(), quando: d.toISOString(), fatto: false, notificato: false });
        salva(lista);
        disegna();
        aggiornaBadge();
        NOKK.avvisa('Promemoria aggiunto.');
      }

      radice.addEventListener('click', (ev) => {
        const azione = ev.target.dataset.azione;
        if (azione === 'aggiungi') { aggiungi(); return; }
        if (azione === 'permesso') {
          if (!('Notification' in window)) { NOKK.avvisa('Notifiche non supportate.'); return; }
          Notification.requestPermission().then(p => {
            NOKK.avvisa(p === 'granted' ? 'Notifiche abilitate.' : 'Notifiche non abilitate.');
          });
          return;
        }
        const i = Number(ev.target.dataset.i);
        if (isNaN(i)) return;
        if (azione === 'fatto') {
          lista[i].fatto = !lista[i].fatto;
          salva(lista);
          disegna();
          aggiornaBadge();
        } else if (azione === 'elimina') {
          lista.splice(i, 1);
          salva(lista);
          disegna();
          aggiornaBadge();
        }
      });

      function aggiornaBadge() {
        const inScadenza = lista.some(p => !p.fatto && new Date(p.quando).getTime() <= Date.now() + 24 * 60 * 60 * 1000);
        const icona = document.querySelector('.icona-scrivania[data-app="promemoria"]');
        if (icona) icona.classList.toggle('ha-promemoria', inScadenza);
        const badge = document.querySelector('.badge-promemoria');
        if (badge) badge.hidden = !inScadenza;
      }

      // Controllo periodico delle notifiche
      const timer = setInterval(() => {
        const adesso = Date.now();
        lista.forEach(p => {
          if (p.fatto || p.notificato) return;
          if (new Date(p.quando).getTime() <= adesso) {
            p.notificato = true;
            salva(lista);
            if ('Notification' in window && Notification.permission === 'granted') {
              try { new Notification('Promemoria NOKK', { body: p.testo }); } catch (e) { /* ignora */ }
            }
          }
          aggiornaBadge();
        });
      }, 30000);
      win.onChiudi = () => clearInterval(timer);

      disegna();
      aggiornaBadge();
    }
  });

  // ======================================================================
  // CONVERTITORE — conversione di unità
  // ======================================================================
  const CONVERSIONI = {
    lunghezza: {
      etichetta: 'Lunghezza',
      unita: {
        mm: { nome: 'Millimetri (mm)', fattore: 0.001 },
        cm: { nome: 'Centimetri (cm)', fattore: 0.01 },
        m: { nome: 'Metri (m)', fattore: 1 },
        km: { nome: 'Chilometri (km)', fattore: 1000 },
        in: { nome: 'Pollici (in)', fattore: 0.0254 },
        ft: { nome: 'Piedi (ft)', fattore: 0.3048 },
        mi: { nome: 'Miglia (mi)', fattore: 1609.344 }
      }
    },
    peso: {
      etichetta: 'Peso',
      unita: {
        mg: { nome: 'Milligrammi (mg)', fattore: 0.000001 },
        g: { nome: 'Grammi (g)', fattore: 0.001 },
        kg: { nome: 'Chilogrammi (kg)', fattore: 1 },
        t: { nome: 'Tonnellate (t)', fattore: 1000 },
        oz: { nome: 'Once (oz)', fattore: 0.0283495 },
        lb: { nome: 'Libbre (lb)', fattore: 0.453592 }
      }
    },
    tempo: {
      etichetta: 'Tempo',
      unita: {
        ms: { nome: 'Millisecondi (ms)', fattore: 0.001 },
        s: { nome: 'Secondi (s)', fattore: 1 },
        min: { nome: 'Minuti (min)', fattore: 60 },
        h: { nome: 'Ore (h)', fattore: 3600 },
        d: { nome: 'Giorni (d)', fattore: 86400 }
      }
    },
    velocita: {
      etichetta: 'Velocità',
      unita: {
        'm/s': { nome: 'Metri al secondo (m/s)', fattore: 1 },
        'km/h': { nome: 'Chilometri all\'ora (km/h)', fattore: 0.2777778 },
        mph: { nome: 'Miglia all\'ora (mph)', fattore: 0.44704 },
        kn: { nome: 'Nodi (kn)', fattore: 0.514444 }
      }
    }
  };
  // temperatura gestita a parte

  NOKK.registraApp({
    id: 'convertitore',
    nome: 'Convertitore',
    descrizione: 'Conversione di unità di misura',
    icona: 'convertitore',
    colore: 'linear-gradient(135deg,#10b981,#3b82f6)',
    larghezza: 400,
    altezza: 420,
    minLarghezza: 300,
    minAltezza: 320,

    avvia(win) {
      win.titolo = 'Convertitore';
      const s = win.stato;
      if (!s.categoria) s.categoria = 'lunghezza';

      win.contenuto.innerHTML =
        '<div class="app app-convertitore">' +
          '<div class="cv-riga">' +
            '<label>Categoria</label>' +
            '<select class="cv-cat"></select>' +
          '</div>' +
          '<div class="cv-riga">' +
            '<label>Valore</label>' +
            '<input type="number" class="cv-valore" step="any" value="1">' +
          '</div>' +
          '<div class="cv-riga">' +
            '<label>Da</label>' +
            '<select class="cv-da"></select>' +
          '</div>' +
          '<div class="cv-riga">' +
            '<label>A</label>' +
            '<select class="cv-a"></select>' +
          '</div>' +
          '<div class="cv-risultato"></div>' +
        '</div>';

      const radice = win.contenuto;
      const elCat = radice.querySelector('.cv-cat');
      const elDa = radice.querySelector('.cv-da');
      const elA = radice.querySelector('.cv-a');
      const elVal = radice.querySelector('.cv-valore');
      const elRis = radice.querySelector('.cv-risultato');

      function categorie() {
        const lista = Object.keys(CONVERSIONI).map(k => ({ k: k, nome: CONVERSIONI[k].etichetta }));
        lista.push({ k: 'temperatura', nome: 'Temperatura' });
        return lista;
      }

      function unitaPer(cat) {
        if (cat === 'temperatura') {
          return { C: { nome: 'Celsius (°C)' }, F: { nome: 'Fahrenheit (°F)' }, K: { nome: 'Kelvin (K)' } };
        }
        return CONVERSIONI[cat].unita;
      }

      function converti(cat, da, a, valore) {
        if (cat === 'temperatura') {
          // porta a celsius
          let c;
          if (da === 'C') c = valore;
          else if (da === 'F') c = (valore - 32) * 5 / 9;
          else if (da === 'K') c = valore - 273.15;
          if (a === 'C') return c;
          if (a === 'F') return c * 9 / 5 + 32;
          if (a === 'K') return c + 273.15;
          return valore;
        }
        const fDa = CONVERSIONI[cat].unita[da].fattore;
        const fA = CONVERSIONI[cat].unita[a].fattore;
        return valore * fDa / fA;
      }

      function disegnaUnita() {
        const u = unitaPer(s.categoria);
        const chiavi = Object.keys(u);
        elDa.innerHTML = chiavi.map(k => '<option value="' + k + '">' + NOKK.esc(u[k].nome) + '</option>').join('');
        elA.innerHTML = chiavi.map(k => '<option value="' + k + '">' + NOKK.esc(u[k].nome) + '</option>').join('');
        if (s.da && chiavi.includes(s.da)) elDa.value = s.da; else elDa.value = chiavi[0];
        if (s.a && chiavi.includes(s.a)) elA.value = s.a; else elA.value = chiavi[chiavi.length > 1 ? 1 : 0];
      }

      function aggiorna() {
        s.categoria = elCat.value;
        s.da = elDa.value;
        s.a = elA.value;
        const v = parseFloat(elVal.value);
        if (isNaN(v)) { elRis.textContent = '—'; return; }
        const r = converti(s.categoria, s.da, s.a, v);
        elRis.textContent = v + ' ' + s.da + ' = ' + r.toFixed(6).replace(/\.?0+$/, '') + ' ' + s.a;
      }

      elCat.innerHTML = categorie().map(c => '<option value="' + c.k + '">' + NOKK.esc(c.nome) + '</option>').join('');
      elCat.value = s.categoria;
      disegnaUnita();
      elCat.addEventListener('change', () => { s.categoria = elCat.value; disegnaUnita(); aggiorna(); NOKK.salvaStato(); });
      elDa.addEventListener('change', () => { aggiorna(); NOKK.salvaStato(); });
      elA.addEventListener('change', () => { aggiorna(); NOKK.salvaStato(); });
      elVal.addEventListener('input', () => { aggiorna(); NOKK.salvaStato(); });
      aggiorna();
    }
  });

  // ======================================================================
  // CALENDARIO — eventi per giorno, salvati nel file system
  // ======================================================================
  NOKK.registraApp({
    id: 'calendario',
    nome: 'Calendario',
    descrizione: 'Eventi e appuntamenti per giorno',
    icona: 'calendario',
    colore: 'linear-gradient(135deg,#8b5cf6,#ec4899)',
    larghezza: 520,
    altezza: 620,
    minLarghezza: 300,
    minAltezza: 400,

    avvia(win) {
      const fs = NOKK.fs;
      const FILE = '/Calendario/eventi.json';
      const FILE_PROM = '/Promemoria/lista.json';
      function assicuraCartella() {
        if (!fs.eDirectory('/Calendario')) fs.creaCartella('/Calendario');
      }
      function carica() {
        assicuraCartella();
        if (!fs.eFile(FILE)) { fs.creaFile(FILE, '[]'); return []; }
        try { const d = JSON.parse(fs.leggi(FILE)); return Array.isArray(d) ? d : []; }
        catch (e) { return []; }
      }
      function salva(lista) {
        assicuraCartella();
        if (!fs.eFile(FILE)) fs.creaFile(FILE, JSON.stringify(lista));
        else fs.scrivi(FILE, JSON.stringify(lista));
        NOKK.salvaStato();
      }

      win.titolo = 'Calendario';
      const s = win.stato;
      const oggiDate = new Date();
      function dataLocaleISO(d) { const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const dd = String(d.getDate()).padStart(2, '0'); return y + '-' + m + '-' + dd; }
      if (typeof s.anno !== 'number') s.anno = oggiDate.getFullYear();
      if (typeof s.mese !== 'number') s.mese = oggiDate.getMonth();
      if (typeof s.giornoSelezionato !== 'string') s.giornoSelezionato = dataLocaleISO(oggiDate);

      let lista = carica();

      win.contenuto.innerHTML =
        '<div class="app app-calendario">' +
          '<div class="cal-barra">' +
            '<button type="button" class="bottone secondario" data-azione="prec" aria-label="Mese precedente">‹</button>' +
            '<span class="cal-titolo"></span>' +
            '<button type="button" class="bottone secondario" data-azione="succ" aria-label="Mese successivo">›</button>' +
            '<button type="button" class="bottone primario" data-azione="oggi">Oggi</button>' +
          '</div>' +
          '<div class="cal-griglia" role="grid"></div>' +
          '<div class="cal-dettaglio"></div>' +
        '</div>';

      const radice = win.contenuto;
      const elTitolo = radice.querySelector('.cal-titolo');
      const elGriglia = radice.querySelector('.cal-griglia');
      const elDettaglio = radice.querySelector('.cal-dettaglio');
      const nomiGiorni = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
      const nomiMesi = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

      function pad(n) { return String(n).padStart(2, '0'); }
      function dataISO(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
      function oggiISO() { const d = new Date(); const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const dd = String(d.getDate()).padStart(2, '0'); return y + '-' + m + '-' + dd; }

      function eventiDelGiorno(data) {
        return lista.filter(e => e.data === data).sort((a, b) => (a.ora || '').padStart(5, '0').localeCompare((b.ora || '').padStart(5, '0')));
      }

      function disegnaGriglia() {
        elTitolo.textContent = nomiMesi[s.mese] + ' ' + s.anno;
        const primo = new Date(s.anno, s.mese, 1);
        const offset = (primo.getDay() + 6) % 7; // lunedì = 0
        const giorniNelMese = new Date(s.anno, s.mese + 1, 0).getDate();
        let html = nomiGiorni.map(g => '<div class="cal-intestazione">' + g + '</div>').join('');
        for (let i = 0; i < offset; i++) html += '<div class="cal-cella vuota"></div>';
        for (let g = 1; g <= giorniNelMese; g++) {
          const dstr = dataISO(s.anno, s.mese, g);
          const evs = eventiDelGiorno(dstr);
          const oggi = dstr === oggiISO();
          const sel = dstr === s.giornoSelezionato;
          html += '<button type="button" class="cal-cella' + (oggi ? ' oggi' : '') + (sel ? ' selezionato' : '') + (evs.length ? ' ha-eventi' : '') + '" data-data="' + dstr + '">' +
            '<span class="cal-numero">' + g + '</span>' +
            (evs.length ? '<span class="cal-punto">' + evs.length + '</span>' : '') +
          '</button>';
        }
        elGriglia.innerHTML = html;
      }

      function formattaDataLunga(data) {
        const d = new Date(data + 'T00:00:00');
        if (isNaN(d.getTime())) return data;
        return d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      }

      function disegnaDettaglio() {
        const data = s.giornoSelezionato;
        const evs = eventiDelGiorno(data);
        let html = '<h3 class="cal-det-titolo">' + NOKK.esc(formattaDataLunga(data)) + '</h3>';
        html += '<button type="button" class="bottone primario" data-azione="aggiungi-evento">Nuovo evento</button>';
        if (!evs.length) {
          html += '<p class="cal-vuoto">Nessun evento in questo giorno.</p>';
        } else {
          evs.forEach(ev => {
            html += '<div class="cal-evento">' +
              '<div class="cal-evento-ora">' + NOKK.esc(ev.ora || '') + '</div>' +
              '<div class="cal-evento-testo">' + NOKK.esc(ev.testo) + '</div>' +
              '<div class="cal-evento-azioni">' +
                '<button type="button" class="bottone secondario" data-id="' + ev.id + '" data-azione="modifica">Modifica</button>' +
                '<button type="button" class="bottone pericolo" data-id="' + ev.id + '" data-azione="elimina">Elimina</button>' +
                '<button type="button" class="bottone secondario" data-id="' + ev.id + '" data-azione="promemoria">Promemoria</button>' +
              '</div>' +
            '</div>';
          });
        }
        elDettaglio.innerHTML = html;
      }

      async function aggiungiEvento() {
        const testo = await NOKK.chiediTesto({
          titolo: 'Nuovo evento',
          testo: 'Testo dell\'evento:',
          valore: '',
          segnaposto: 'Riunione',
          etichettaOk: 'Avanti'
        });
        if (testo === null || !testo.trim()) return;
        const ora = await NOKK.chiediTesto({
          titolo: 'Ora',
          testo: 'Ora (formato HH:MM, lascia vuoto se nessuna):',
          valore: '',
          segnaposto: '10:00',
          etichettaOk: 'Salva'
        });
        if (ora === null) return;
        lista.push({ id: Date.now(), data: s.giornoSelezionato, ora: (ora || '').trim(), testo: testo.trim() });
        salva(lista);
        disegnaGriglia();
        disegnaDettaglio();
        NOKK.avvisa('Evento aggiunto.');
      }

      async function modificaEvento(id) {
        const ev = lista.find(e => e.id === id);
        if (!ev) return;
        const testo = await NOKK.chiediTesto({
          titolo: 'Modifica evento',
          testo: 'Testo:',
          valore: ev.testo,
          segnaposto: 'Riunione',
          etichettaOk: 'Avanti'
        });
        if (testo === null) return;
        const ora = await NOKK.chiediTesto({
          titolo: 'Modifica ora',
          testo: 'Ora (HH:MM):',
          valore: ev.ora || '',
          segnaposto: '10:00',
          etichettaOk: 'Salva'
        });
        if (ora === null) return;
        if (testo.trim()) ev.testo = testo.trim();
        ev.ora = (ora || '').trim();
        salva(lista);
        disegnaGriglia();
        disegnaDettaglio();
        NOKK.avvisa('Evento aggiornato.');
      }

      async function eliminaEvento(id) {
        const ev = lista.find(e => e.id === id);
        if (!ev) return;
        const ok = await NOKK.conferma({
          titolo: 'Elimina evento',
          testo: 'Eliminare «' + ev.testo + '»?',
          etichettaOk: 'Elimina',
          pericoloso: true
        });
        if (!ok) return;
        lista = lista.filter(e => e.id !== id);
        salva(lista);
        disegnaGriglia();
        disegnaDettaglio();
      }

      function creaPromemoria(id) {
        const ev = lista.find(e => e.id === id);
        if (!ev) return;
        if (!fs.eDirectory('/Promemoria')) fs.creaCartella('/Promemoria');
        let listaP = [];
        if (fs.eFile(FILE_PROM)) {
          try { const d = JSON.parse(fs.leggi(FILE_PROM)); if (Array.isArray(d)) listaP = d; } catch (e) { listaP = []; }
        } else {
          fs.creaFile(FILE_PROM, '[]');
        }
        const ora = (ev.ora && /^\d{1,2}:\d{2}$/.test(ev.ora)) ? ev.ora : '09:00';
        const d = new Date(ev.data + 'T' + ora + ':00');
        if (isNaN(d.getTime())) { NOKK.avvisa('Data non valida.'); return; }
        listaP.push({ id: Date.now(), testo: ev.testo, quando: d.toISOString(), fatto: false, notificato: false });
        if (fs.eFile(FILE_PROM)) fs.scrivi(FILE_PROM, JSON.stringify(listaP));
        else fs.creaFile(FILE_PROM, JSON.stringify(listaP));
        NOKK.salvaStato();
        NOKK.avvisa('Promemoria creato.');
      }

      radice.querySelector('.cal-barra').addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-azione]');
        if (!b) return;
        const a = b.dataset.azione;
        if (a === 'prec') {
          if (s.mese === 0) { s.mese = 11; s.anno--; } else s.mese--;
        } else if (a === 'succ') {
          if (s.mese === 11) { s.mese = 0; s.anno++; } else s.mese++;
        } else if (a === 'oggi') {
          const o = new Date();
          s.anno = o.getFullYear();
          s.mese = o.getMonth();
          s.giornoSelezionato = oggiISO();
        } else if (a === 'aggiungi-evento') {
          aggiungiEvento();
          return;
        }
        disegnaGriglia();
        disegnaDettaglio();
        NOKK.salvaStato();
      });

      elGriglia.addEventListener('click', (ev) => {
        const cella = ev.target.closest('.cal-cella[data-data]');
        if (!cella) return;
        s.giornoSelezionato = cella.dataset.data;
        disegnaGriglia();
        disegnaDettaglio();
        NOKK.salvaStato();
      });

      elDettaglio.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-azione]');
        if (!b) return;
        const a = b.dataset.azione;
        if (a === 'aggiungi-evento') { aggiungiEvento(); return; }
        const id = Number(b.dataset.id);
        if (isNaN(id)) return;
        if (a === 'modifica') modificaEvento(id);
        else if (a === 'elimina') eliminaEvento(id);
        else if (a === 'promemoria') creaPromemoria(id);
      });

      const suFs = () => { lista = carica(); disegnaGriglia(); disegnaDettaglio(); };
      NOKK.eventi.addEventListener('fs-cambiato', suFs);
      const onChiudiPrec = win.onChiudi;
      win.onChiudi = () => {
        NOKK.eventi.removeEventListener('fs-cambiato', suFs);
        if (typeof onChiudiPrec === 'function') onChiudiPrec();
      };

      disegnaGriglia();
      disegnaDettaglio();
    }
  });

})();
