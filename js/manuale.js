/* ==========================================================================
   NOKK OS — Manuale di NOKK Script
   Guida completa dentro NOKK OS: indice, «Primi passi» e «Riferimento».
   Ogni comando ha un esempio funzionante con il pulsante «Prova»:
   l'esempio si carica nella finestra NOKK Script e parte subito.
   Gli esempi vengono da NOKK.nokk.ESEMPI (unica fonte dati).
   ========================================================================== */
(function () {
  'use strict';

  const NOKK = window.NOKK;
  const nokk = NOKK.nokk;

  // Le sezioni del manuale. Ogni argomento ha:
  //   titolo, testo (HTML semplice), esempio (id in nokk.ESEMPI) oppure codice
  //   prova: true/false (il pulsante Prova c'è se c'è qualcosa da eseguire)
  const SEZIONI = [];

  // ----------------------------------------------------------------------
  // PRIMI PASSI
  // ----------------------------------------------------------------------
  SEZIONI.push({
    id: 'primi-passi',
    titolo: 'Primi passi',
    introduzione: 'Tre programmi per iniziare. Premi <strong>▶ Prova</strong>: il programma si apre in NOKK Script e parte subito. Puoi anche cambiarlo e salvarlo.',
    argomenti: [
      {
        id: 'ciao',
        titolo: 'Ciao mondo',
        testo: 'Il primo programma: <code>scrivi</code> mostra un testo nell\'output. I testi vanno tra virgolette doppie.',
        esempio: 'ciao'
      },
      {
        id: 'conta',
        titolo: 'Contare fino a 10',
        testo: 'Una <strong>variabile</strong> tiene un numero. <code>finché</code> ripete il blocco finché la condizione è vera e <code>n = n + 1</code> cambia il valore a ogni giro.',
        esempio: 'conta'
      },
      {
        id: 'indovina',
        titolo: 'Indovina il numero',
        testo: 'Il computer sceglie un numero con <code>casuale(1, 10)</code>. <code>chiedi</code> fa una domanda e aspetta la risposta in una casella sotto l\'editor; <code>numero(risposta)</code> trasforma il testo in numero. <code>interrompi</code> esce dal ciclo quando indovini.',
        esempio: 'indovina',
        dopo: 'Dopo «Prova» rispondi nella casella che compare sotto l\'output di NOKK Script: scrivi un numero e premi Invia.'
      }
    ]
  });

  // ----------------------------------------------------------------------
  // RIFERIMENTO
  // ----------------------------------------------------------------------
  SEZIONI.push({
    id: 'riferimento',
    titolo: 'Riferimento',
    introduzione: 'Tutti i comandi di NOKK Script. Ogni voce ha un esempio funzionante: premi <strong>▶ Prova</strong> per caricarlo ed eseguirlo.',
    argomenti: [
      {
        id: 'commenti',
        titolo: 'Commenti: #',
        testo: 'Tutto quello che segue <code>#</code> fino alla fine della riga è un commento: serve a spiegare, il computer lo ignora.',
        esempio: 'commenti'
      },
      {
        id: 'variabili',
        titolo: 'variabile nome = valore',
        testo: 'Crea una variabile. I valori possono essere numeri (<code>5</code>, <code>3.14</code>), testi tra virgolette (<code>"ciao"</code>) o <code>vero</code>/<code>falso</code>. Per cambiare il valore di una variabile che esiste già si usa <code>nome = nuovoValore</code>. I nomi distinguono maiuscole e minuscole: <code>nome</code> e <code>Nome</code> sono diversi.',
        esempio: 'variabili'
      },
      {
        id: 'scrivi',
        titolo: 'scrivi',
        testo: 'Stampa un valore nell\'output: un testo, un numero, una variabile o un\'espressione. Con <code>+</code> unisci testi e numeri: <code>"Ho " + 3 + " mele"</code>.',
        esempio: 'scrivi'
      },
      {
        id: 'numeri',
        titolo: 'Numeri: + - * / %',
        testo: 'Somma, sottrazione, moltiplicazione, divisione e resto (<code>%</code>). Le parentesi cambiano l\'ordine: prima <code>* / %</code>, poi <code>+ -</code>.',
        esempio: 'op-numeri'
      },
      {
        id: 'confronti',
        titolo: 'Confronti: == != < > <= >=',
        testo: 'Confrontano due valori e danno <code>vero</code> o <code>falso</code>. <code>==</code> è «uguale a», <code>!=</code> è «diverso da».',
        esempio: 'op-confronti'
      },
      {
        id: 'logica',
        titolo: 'e, o, non',
        testo: '<code>e</code> è vero se sono veri tutti e due, <code>o</code> se almeno uno è vero, <code>non</code> rovescia vero e falso. Attenzione: <code>e</code> e <code>o</code> sono parole, non simboli.',
        esempio: 'op-logici'
      },
      {
        id: 'testi',
        titolo: 'Testi',
        testo: 'I testi si scrivono tra virgolette doppie e si uniscono con <code>+</code>. <code>lunghezza(testo)</code> dice quanti caratteri ha. Dentro le virgolette puoi scrivere <code>\\n</code> per andare a capo.',
        esempio: 'testi'
      },
      {
        id: 'se',
        titolo: 'se ... altrimenti',
        testo: 'Esegue il blocco se la condizione è vera, altrimenti esegue l\'altro blocco (se c\'è). Con <code>altrimenti se</code> puoi aggiungere altre condizioni. Le graffe <code>{ }</code> sono obbligatorie.',
        esempio: 'se'
      },
      {
        id: 'ripeti',
        titolo: 'ripeti N { ... }',
        testo: 'Ripete il blocco N volte. N può essere un numero o un\'espressione.',
        esempio: 'ripeti'
      },
      {
        id: 'finche',
        titolo: 'finché condizione { ... }',
        testo: 'Ripete il blocco finché la condizione è vera. Si può scrivere anche <code>finche</code>, senza accento. La condizione si controlla all\'inizio di ogni giro; per fermare un ciclo infinito vedi «Errori e limiti».',
        esempio: 'finche'
      },
      {
        id: 'interrompi',
        titolo: 'interrompi',
        testo: 'Esce subito dal ciclo più vicino, come un «basta così». Si usa dentro <code>ripeti</code> o <code>finché</code>, spesso dentro un <code>se</code>.',
        esempio: 'interrompi'
      },
      {
        id: 'funzione',
        titolo: 'funzione nome(a, b) { ... }',
        testo: 'Definisce una funzione: un pezzo di programma con un nome, da chiamare quando serve, per esempio <code>somma(2, 3)</code>. <code>restituisci</code> manda indietro un valore e chiude la funzione; senza <code>restituisci</code> la funzione dà <code>nullo</code>. Una funzione può chiamare se stessa (ricorsione), per esempio per calcolare il fattoriale.',
        esempio: 'funzione'
      },
      {
        id: 'liste',
        titolo: 'Liste: [1, 2, 3]',
        testo: 'Una lista contiene più valori in ordine. Si legge con <code>lista[0]</code> (il primo elemento ha indice 0) e si cambia con <code>lista[0] = 9</code>. <code>lunghezza(lista)</code> dice quanti elementi ci sono.',
        esempio: 'liste-base'
      },
      {
        id: 'aggiungi',
        titolo: 'aggiungi lista, valore',
        testo: 'Aggiunge un valore in fondo alla lista. Con <code>lunghezza</code> e l\'indice puoi scorrere tutti gli elementi; anche le liste possono stare dentro altre liste.',
        esempio: 'aggiungi'
      },
      {
        id: 'chiedi',
        titolo: 'chiedi "domanda"',
        testo: 'Mostra la domanda e aspetta la risposta in una casella sotto l\'editor: la pagina non si blocca. Il risultato è un testo; usa <code>numero(risposta)</code> per ottenere un numero. Se premi Annulla, il programma si ferma.',
        esempio: 'chiedi',
        dopo: 'Rispondi nella casella sotto l\'output di NOKK Script e premi Invia.'
      },
      {
        id: 'funzioni-base',
        titolo: 'Funzioni già pronte',
        testo: '<code>lunghezza(valore)</code>: quanti elementi ha una lista o quanti caratteri ha un testo.<br><code>numero(testo)</code>: trasforma un testo in numero.<br><code>testo(valore)</code>: trasforma un numero o un booleano in testo.<br><code>casuale(min, max)</code>: un numero intero a caso tra min e max, compresi.',
        esempio: 'numero-testo'
      }
    ]
  });

  // ----------------------------------------------------------------------
  // ERRORI E LIMITI
  // ----------------------------------------------------------------------
  SEZIONI.push({
    id: 'errori',
    titolo: 'Errori e limiti',
    introduzione: 'Quando qualcosa non va, NOKK Script non mostra errori di JavaScript: scrive un messaggio in italiano, <strong>in rosso</strong> nell\'output, con il numero di riga e il pezzo di codice. Per esempio: <code>Riga 4: variabile "x" non definita</code>.',
    argomenti: [
      {
        id: 'err-variabile',
        titolo: 'Variabile non definita',
        testo: 'Se usi una variabile prima di crearla, o sbagli il nome, l\'errore dice la riga esatta. Per creare una variabile si scrive <code>variabile nome = valore</code>.',
        prova: true,
        codice: `variabile nome = "NOKK"
scrivi nome
scrivi età`
      },
      {
        id: 'err-zero',
        titolo: 'Divisione per zero',
        testo: 'Dividere per zero non si può: il programma si ferma e ti dice dove.',
        prova: true,
        codice: `variabile a = 10
variabile b = 0
scrivi a / b`
      },
      {
        id: 'err-indice',
        titolo: 'Indice fuori dalla lista',
        testo: 'Gli indici partono da 0: una lista di 3 elementi ha indici 0, 1 e 2.',
        prova: true,
        codice: `variabile lista = [1, 2, 3]
scrivi lista[5]`
      },
      {
        id: 'err-graffa',
        titolo: 'Parentesi graffa mancante',
        testo: 'Ogni <code>{</code> deve avere il suo <code>}</code>. L\'errore indica dove manca.',
        prova: true,
        codice: `se vero {
  scrivi "ciao"`
      },
      {
        id: 'err-testo',
        titolo: 'Testo non chiuso',
        testo: 'Un testo deve cominciare e finire con le virgolette doppie.',
        prova: true,
        codice: `scrivi "ciao`
      },
      {
        id: 'limiti',
        titolo: 'Cicli infiniti e pulsante Ferma',
        testo: 'Un programma non può andare avanti per sempre: se supera <strong>100.000 passi</strong> o <strong>2 secondi</strong>, NOKK Script lo ferma e scrive «programma fermato: ... forse c\'è un ciclo infinito». Puoi anche fermarlo tu con il pulsante <strong>■ Ferma</strong> della finestra NOKK Script. Il tempo di attesa di <code>chiedi</code> non conta.',
        prova: true,
        dopo: 'Premi Prova: dopo circa 2 secondi il programma viene fermato e l\'errore compare in rosso nell\'output.',
        codice: `variabile n = 0
finché vero {
  n = n + 1
}`
      }
    ]
  });

  // ----------------------------------------------------------------------
  // Codice di un argomento: esempio condiviso oppure codice scritto qui
  // ----------------------------------------------------------------------
  function codiceDi(argomento) {
    if (typeof argomento.codice === 'string') return argomento.codice;
    const esempio = nokk.ESEMPI.find(e => e.id === argomento.esempio);
    return esempio ? esempio.codice : '';
  }

  // ======================================================================
  // APP MANUALE
  // ======================================================================
  NOKK.registraApp({
    id: 'manuale',
    nome: 'Manuale',
    descrizione: 'Guida a NOKK Script',
    icona: 'libro',
    colore: 'linear-gradient(135deg,#2563eb,#7c5cff)',
    larghezza: 780,
    altezza: 580,
    minLarghezza: 320,
    minAltezza: 300,

    avvia(win) {
      const prove = []; // per ogni pulsante Prova: { codice, esempio }

      const indiceHtml = SEZIONI.map(sezione =>
        '<div class="man-gruppo">' +
          '<button type="button" class="man-voce-indice man-principale" data-vai="man-' + sezione.id + '">' + NOKK.esc(sezione.titolo) + '</button>' +
          sezione.argomenti.map(a =>
            '<button type="button" class="man-voce-indice" data-vai="man-' + NOKK.esc(a.id) + '">' + NOKK.esc(a.titolo) + '</button>'
          ).join('') +
        '</div>'
      ).join('');

      const pagineHtml = SEZIONI.map(sezione =>
        '<section class="man-sezione" id="man-' + sezione.id + '">' +
          '<h2>' + NOKK.esc(sezione.titolo) + '</h2>' +
          '<p class="man-introduzione">' + sezione.introduzione + '</p>' +
          sezione.argomenti.map(a => {
            const codice = codiceDi(a);
            const haProva = a.prova !== false && codice !== '';
            let pulsante = '';
            if (haProva) {
              prove.push({ codice: codice, esempio: a.esempio || null });
              pulsante = '<div class="man-azioni">' +
                '<button type="button" class="bottone primario man-prova" data-prova="' + (prove.length - 1) + '">▶ Prova</button>' +
                '<span class="man-esito" aria-live="polite"></span>' +
              '</div>';
            }
            return '<article class="man-argomento" id="man-' + NOKK.esc(a.id) + '">' +
              '<h3>' + NOKK.esc(a.titolo) + '</h3>' +
              '<p>' + a.testo + '</p>' +
              '<pre class="man-codice"><code>' + NOKK.esc(codice) + '</code></pre>' +
              (a.dopo ? '<p class="man-nota">' + NOKK.esc(a.dopo) + '</p>' : '') +
              pulsante +
            '</article>';
          }).join('') +
        '</section>'
      ).join('');

      win.contenuto.innerHTML =
        '<div class="app app-manuale">' +
          '<aside class="man-indice" aria-label="Indice del manuale">' +
            '<div class="man-indice-titolo">Indice</div>' +
            '<nav class="man-indice-elenco">' + indiceHtml + '</nav>' +
          '</aside>' +
          '<div class="man-pagina">' +
            '<header class="man-testata">' +
              '<h1>Manuale di NOKK Script</h1>' +
              '<p>NOKK Script è un piccolo linguaggio di programmazione in italiano. Scrivi i programmi nella finestra <strong>NOKK Script</strong> e premi <strong>Esegui</strong> (o Ctrl+Invio): tutto gira nel tuo browser, senza server.</p>' +
              '<button type="button" class="bottone primario" data-azione="apri-script">Apri NOKK Script</button>' +
            '</header>' +
            pagineHtml +
          '</div>' +
        '</div>';

      const radice = win.contenuto;
      const indice = radice.querySelector('.man-indice-elenco');
      const pagina = radice.querySelector('.man-pagina');

      // ---------- Indice: clic e voce attiva ----------
      function segnaIndice(id, conScorrimento) {
        indice.querySelectorAll('[data-vai]').forEach(b => b.classList.toggle('attiva', b.dataset.vai === id));
        if (!conScorrimento) return;
        const b = indice.querySelector('[data-vai="' + id + '"]');
        if (!b) return;
        if (NOKK.eMobile()) indice.scrollTo({ left: Math.max(0, b.offsetLeft - 12), behavior: 'smooth' });
        else indice.scrollTo({ top: Math.max(0, b.offsetTop - indice.clientHeight / 2 + b.offsetHeight / 2), behavior: 'smooth' });
      }

      indice.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-vai]');
        if (!b) return;
        const bersaglio = radice.querySelector('#' + b.dataset.vai);
        if (!bersaglio) return;
        const rB = bersaglio.getBoundingClientRect();
        const rP = pagina.getBoundingClientRect();
        pagina.scrollTo({ top: pagina.scrollTop + (rB.top - rP.top) - 10, behavior: 'smooth' });
        segnaIndice(b.dataset.vai, false);
      });

      let quadro = 0;
      pagina.addEventListener('scroll', () => {
        if (quadro) return;
        quadro = requestAnimationFrame(() => {
          quadro = 0;
          const soglia = pagina.getBoundingClientRect().top + 48;
          let attivo = null;
          radice.querySelectorAll('.man-sezione, .man-argomento').forEach(el => {
            if (el.getBoundingClientRect().top <= soglia) attivo = el.id;
          });
          if (attivo) segnaIndice(attivo, true);
        });
      });

      // ---------- Pulsante Prova e «Apri NOKK Script» ----------
      pagina.addEventListener('click', async (ev) => {
        const apri = ev.target.closest('[data-azione="apri-script"]');
        if (apri) { NOKK.apriApp('nokk-script'); return; }

        const b = ev.target.closest('button.man-prova');
        if (!b) return;
        const voce = prove[Number(b.dataset.prova)];
        if (!voce) return;
        const esito = b.parentElement.querySelector('.man-esito');
        b.disabled = true;
        if (esito) esito.textContent = 'Apro NOKK Script…';
        try {
          const finestraScript = await NOKK.nokkScript.prova(voce.codice, { esempio: voce.esempio });
          if (esito) esito.textContent = finestraScript
            ? 'Fatto: guarda l\'output in NOKK Script.'
            : 'Non riesco ad aprire NOKK Script.';
        } catch (errore) {
          console.error('Manuale: prova non riuscita', errore);
          if (esito) esito.textContent = 'Prova non riuscita.';
        } finally {
          b.disabled = false;
        }
      });

      win.titolo = 'Manuale';
    }
  });
})();
