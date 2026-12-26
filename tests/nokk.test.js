/* ==========================================================================
   NOKK Script — test automatici
   Funziona in Node:   node tests/nokk.test.js
   Funziona nel browser: apri tests/index.html (usa window.NOKK_TEST)
   ========================================================================== */
(function (radice) {
  'use strict';

  let nokk;
  if (typeof window === 'undefined' && typeof require === 'function') {
    nokk = require('../js/nokk.js');
  } else {
    nokk = radice.NOKK ? radice.NOKK.nokk : null;
  }

  const casi = [];
  function test(nome, funzione) { casi.push({ nome: nome, funzione: funzione }); }

  function uguali(atteso, ottenuto, messaggio) {
    const a = JSON.stringify(atteso);
    const o = JSON.stringify(ottenuto);
    if (a !== o) throw new Error((messaggio ? messaggio + ': ' : '') + 'atteso ' + a + ', ottenuto ' + o);
  }
  function vero(condizione, messaggio) { if (!condizione) throw new Error(messaggio || 'condizione falsa'); }
  function contiene(testo, pezzo, messaggio) {
    if (String(testo).indexOf(pezzo) === -1) {
      throw new Error((messaggio ? messaggio + ': ' : '') + 'mi aspettavo «' + pezzo + '» in «' + testo + '»');
    }
  }

  async function esegui(codice, opzioni) { return nokk.esegui(codice, opzioni || {}); }

  // Esegue e pretende che vada a buon fine; restituisce le righe stampate
  async function uscitaDi(codice, opzioni) {
    const r = await esegui(codice, opzioni);
    if (!r.ok) throw new Error('il programma doveva riuscire, invece: ' + (r.errore ? r.errore.testo : 'fermato'));
    return r.uscita;
  }

  // Esegue e pretende un errore; restituisce l'errore
  async function erroreDi(codice) {
    const r = await esegui(codice);
    if (r.ok) throw new Error('il programma doveva dare un errore, invece è riuscito: ' + JSON.stringify(r.uscita));
    if (!r.errore) throw new Error('il programma è stato fermato senza errore');
    return r.errore;
  }

  // ---------- Variabili ----------
  test('variabili: crea e assegna', async () => {
    uguali(['6'], await uscitaDi('variabile x = 5\nx = x + 1\nscrivi x'));
  });

  test('variabili: numeri, testi, vero/falso', async () => {
    const u = await uscitaDi('variabile nome = "NOKK"\nvariabile anno = 2026\nvariabile attivo = vero\nscrivi nome\nscrivi anno\nscrivi attivo');
    uguali(['NOKK', '2026', 'yes'], u);
  });

  test('variabili: nome già usato', async () => {
    const e = await erroreDi('variabile x = 1\nvariabile x = 2');
    uguali(2, e.riga);
    contiene(e.messaggio, 'esiste già');
  });

  test('variabili: una variabile può chiamarsi come una funzione base', async () => {
    uguali(['10'], await uscitaDi('variabile numero = 10\nscrivi numero'));
  });

  // ---------- Testi e operatori ----------
  test('testi: concatenazione con +', async () => {
    uguali(['Ciao NOKK!'], await uscitaDi('variabile nome = "NOKK"\nscrivi "Ciao " + nome + "!"'));
  });

  test('testi: numero unito a un testo', async () => {
    uguali(['Ho 3 mele'], await uscitaDi('scrivi "Ho " + 3 + " mele"'));
  });

  test('numeri: + - * / % e precedenza', async () => {
    const u = await uscitaDi('scrivi 7 + 3\nscrivi 7 - 3\nscrivi 7 * 3\nscrivi 7 / 2\nscrivi 7 % 3\nscrivi 2 + 3 * 4\nscrivi (2 + 3) * 4\nscrivi -5 + 2');
    uguali(['10', '4', '21', '3.5', '1', '14', '20', '-3'], u);
  });

  test('numeri: niente errori di virgola mobile', async () => {
    uguali(['0.3'], await uscitaDi('scrivi 0.1 + 0.2'));
  });

  test('confronti: == != < > <= >=', async () => {
    const u = await uscitaDi('scrivi 5 == 5\nscrivi 5 != 3\nscrivi 5 < 3\nscrivi 5 > 3\nscrivi 5 <= 5\nscrivi 5 >= 6\nscrivi "a" == "a"');
    uguali(['yes', 'yes', 'no', 'yes', 'yes', 'no', 'yes'], u);
  });

  test('logica: e, o, non', async () => {
    const u = await uscitaDi('scrivi vero e falso\nscrivi vero o falso\nscrivi non vero\nscrivi 3 > 2 e 1 < 2\nscrivi non 1 == 2');
    uguali(['no', 'yes', 'no', 'yes', 'yes'], u);
  });

  test('logica: e/o non valutano la parte inutile', async () => {
    // Se "o" non fosse corto circuito, la divisione per zero darebbe errore
    uguali(['yes'], await uscitaDi('say yes or (1 / 0 == 0)'));
  });

  // ---------- Condizioni ----------
  test('se: ramo vero', async () => {
    uguali(['grande'], await uscitaDi('variabile x = 7\nse x > 5 {\n  scrivi "grande"\n} altrimenti {\n  scrivi "piccolo"\n}'));
  });

  test('se: ramo altrimenti', async () => {
    uguali(['piccolo'], await uscitaDi('variabile x = 2\nse x > 5 {\n  scrivi "grande"\n} altrimenti {\n  scrivi "piccolo"\n}'));
  });

  test('se: altrimenti se', async () => {
    const codice = 'variabile voto = 7\nse voto >= 9 {\n  scrivi "ottimo"\n} altrimenti se voto >= 6 {\n  scrivi "buono"\n} altrimenti {\n  scrivi "insufficiente"\n}';
    uguali(['buono'], await uscitaDi(codice));
    uguali(['insufficiente'], await uscitaDi(codice.replace('= 7', '= 4')));
    uguali(['ottimo'], await uscitaDi(codice.replace('= 7', '= 10')));
  });

  test('se: senza altrimenti e con condizioni composte', async () => {
    uguali(['sì', 'fine'], await uscitaDi('variabile a = 4\nvariabile b = 2\nse a == 4 e non (b > 5) {\n  scrivi "sì"\n}\nse falso {\n  scrivi "mai"\n}\nscrivi "fine"'));
  });

  // ---------- Cicli ----------
  test('ripeti: ripete il blocco il numero di volte indicato', async () => {
    uguali(['Ciao!', 'Ciao!', 'Ciao!'], await uscitaDi('ripeti 3 {\n  scrivi "Ciao!"\n}'));
    uguali([], await uscitaDi('ripeti 0 {\n  scrivi "mai"\n}'));
  });

  test('ripeti: interrompi esce dal ciclo', async () => {
    const u = await uscitaDi('variabile i = 0\nripeti 10 {\n  i = i + 1\n  se i == 4 {\n    interrompi\n  }\n}\nscrivi i\nscrivi "dopo"');
    uguali(['4', 'dopo'], u);
  });

  test('finché: conta e si ferma', async () => {
    uguali(['3', '2', '1', 'via!'], await uscitaDi('variabile n = 3\nfinché n > 0 {\n  scrivi n\n  n = n - 1\n}\nscrivi "via!"'));
  });

  test('finché: interrompi funziona anche dentro un se', async () => {
    const u = await uscitaDi('variabile n = 0\nfinché vero {\n  n = n + 1\n  se n == 4 {\n    interrompi\n  }\n}\nscrivi "Mi sono fermato a " + n');
    uguali(['Mi sono fermato a 4'], u);
  });

  test('finché: due cicli uno dentro l\'altro con interrompi', async () => {
    const codice = 'variabile riga = 0\nvariabile totale = 0\nfinché riga < 3 {\n  riga = riga + 1\n  variabile i = 0\n  finché i < 10 {\n    i = i + 1\n    se i > 2 {\n      interrompi\n    }\n    totale = totale + 1\n  }\n}\nscrivi totale';
    const r = await esegui(codice);
    // "variabile i" dentro un ciclo dà errore alla seconda ripetizione: è voluto
    vero(!r.ok, 'variabile dentro un ciclo deve dare errore alla seconda volta');
    contiene(r.errore.messaggio, 'esiste già');
    const u = await uscitaDi('variabile riga = 0\nvariabile totale = 0\nvariabile i = 0\nfinché riga < 3 {\n  riga = riga + 1\n  i = 0\n  finché i < 10 {\n    i = i + 1\n    se i > 2 {\n      interrompi\n    }\n    totale = totale + 1\n  }\n}\nscrivi totale');
    uguali(['6'], u);
  });

  // ---------- Funzioni ----------
  test('funzioni: somma(a, b)', async () => {
    uguali(['5'], await uscitaDi('funzione somma(a, b) {\n  restituisci a + b\n}\nscrivi somma(2, 3)'));
  });

  test('funzioni: ricorsione (fattoriale)', async () => {
    const codice = 'funzione fattoriale(n) {\n  se n <= 1 {\n    restituisci 1\n  }\n  restituisci n * fattoriale(n - 1)\n}\nscrivi fattoriale(5)';
    uguali(['120'], await uscitaDi(codice));
  });

  test('funzioni: senza restituisci dà nullo, con restituisci vuoto pure', async () => {
    uguali(['nullo', 'nullo'], await uscitaDi('funzione a() {\n  variabile x = 1\n}\nfunzione b() {\n  restituisci\n}\nscrivi a()\nscrivi b()'));
  });

  test('funzioni: le variabili locali non escono dalla funzione', async () => {
    const e = await erroreDi('funzione f() {\n  variabile segreta = 1\n  restituisci segreta\n}\nscrivi f()\nscrivi segreta');
    uguali(6, e.riga);
    contiene(e.messaggio, 'variabile "segreta" non definita');
  });

  test('funzioni: numero di argomenti sbagliato', async () => {
    const e = await erroreDi('funzione somma(a, b) {\n  restituisci a + b\n}\nscrivi somma(1)');
    uguali(4, e.riga);
    contiene(e.messaggio, 'vuole 2 argomenti');
  });

  test('funzioni: chiamare qualcosa che non è una funzione', async () => {
    const e = await erroreDi('variabile x = 5\nscrivi x(1)');
    contiene(e.messaggio, 'non è una funzione');
  });

  test('funzioni: troppe chiamate annidate (ricorsione infinita)', async () => {
    const e = await erroreDi('funzione ricorsione(n) {\n  restituisci ricorsione(n + 1)\n}\nscrivi ricorsione(0)');
    contiene(e.messaggio, 'troppe chiamate annidate');
  });

  // ---------- Liste ----------
  test('liste: crea, leggi, aggiungi, lunghezza', async () => {
    const u = await uscitaDi('variabile lista = [1, 2, 3]\naggiungi lista, 4\nscrivi lista[0]\nscrivi lista[3]\nscrivi lunghezza(lista)\nscrivi lista');
    uguali(['1', '4', '4', '[ 1, 2, 3, 4 ]'], u);
  });

  test('liste: lista vuota e liste dentro liste', async () => {
    const u = await uscitaDi('variabile v = []\naggiungi v, [1, 2]\nscrivi lunghezza(v)\nscrivi v[0][1]\nscrivi v');
    uguali(['1', '2', '[ [ 1, 2 ] ]'], u);
  });

  test('liste: modifica di un elemento', async () => {
    uguali(['[ 9, 2 ]'], await uscitaDi('variabile l = [1, 2]\nl[0] = 9\nscrivi l'));
  });

  test('liste: indice fuori dalla lista', async () => {
    const e = await erroreDi('variabile l = [1, 2, 3]\nscrivi l[5]');
    uguali(2, e.riga);
    contiene(e.messaggio, 'indice 5 fuori dalla lista (lunghezza 3)');
  });

  test('liste: indice non intero o negativo', async () => {
    contiene((await erroreDi('variabile l = [1]\nscrivi l[0.5]')).messaggio, 'numero intero');
    contiene((await erroreDi('variabile l = [1]\nscrivi l[-1]')).messaggio, 'fuori dalla lista');
  });

  test('liste: [ ] su un valore che non è una lista', async () => {
    contiene((await erroreDi('variabile x = 5\nscrivi x[0]')).messaggio, 'solo con le liste');
  });

  test('liste: aggiungi su un valore che non è una lista', async () => {
    contiene((await erroreDi('variabile x = 5\naggiungi x, 1')).messaggio, 'aggiungi vuole una lista');
  });

  test('liste: lunghezza di un testo', async () => {
    uguali(['5'], await uscitaDi('scrivi lunghezza("ciao!")'));
  });

  // ---------- Errori in italiano con la riga ----------
  test('errori: variabile non definita, riga 4', async () => {
    const e = await erroreDi('variabile a = 1\nvariabile b = 2\nscrivi a + b\nx = x + 1');
    uguali(4, e.riga);
    uguali('Riga 4: variabile "x" non definita', e.testo);
    uguali('x = x + 1', e.frammento);
    // Assegnare a una variabile mai creata, con un valore valido a destra
    const e2 = await erroreDi('variabile y = 2\nx = y');
    uguali('Riga 2: variabile "x" non definita (per crearla usa: make x = ...)', e2.testo);
    // Anche i nomi delle liste non definite danno lo stesso messaggio
    contiene((await erroreDi('aggiungi l, 1')).testo, 'Riga 1: variabile "l" non definita');
  });

  test('errori: variabile non definita in una lettura', async () => {
    const e = await erroreDi('scrivi y');
    uguali('Riga 1: variabile "y" non definita', e.testo);
  });

  test('errori: divisione per zero', async () => {
    const e = await erroreDi('variabile a = 10\nscrivi a / 0');
    uguali(2, e.riga);
    uguali('Riga 2: divisione per zero', e.testo);
  });

  test('errori: operazione con tipi sbagliati', async () => {
    contiene((await erroreDi('scrivi "ciao" - 1')).messaggio, '«-» vuole due numeri');
    contiene((await erroreDi('scrivi vero * 2')).messaggio, '«*» vuole due numeri');
    contiene((await erroreDi('scrivi -"ciao"')).messaggio, 'segno meno vuole un numero');
    contiene((await erroreDi('scrivi 5 < "a"')).messaggio, 'non posso confrontare');
  });

  test('errori: parentesi graffa mancante', async () => {
    const e = await erroreDi('scrivi "ciao"\nse vero {\n  scrivi "dentro"\n');
    contiene(e.testo, 'Riga 4: manca la parentesi graffa }');
  });

  test('errori: graffa di apertura mancante', async () => {
    contiene((await erroreDi('se vero\n  scrivi 1')).messaggio, 'manca la parentesi graffa {');
  });

  test('errori: testo non chiuso', async () => {
    const e = await erroreDi('scrivi "ciao');
    uguali(1, e.riga);
    contiene(e.messaggio, 'testo non chiuso');
  });

  test('errori: carattere non riconosciuto', async () => {
    contiene((await erroreDi('scrivi @')).testo, 'Riga 1: carattere non riconosciuto «@»');
    contiene((await erroreDi('scrivi 1 ! 2')).messaggio, 'per il diverso usa !=');
    uguali(['vero'], await uscitaDi('when 1 != 2 {\n  say "vero"\n} otherwise {\n  say "falso"\n}'));
    uguali(['falso'], await uscitaDi('when 1 != 1 {\n  say "vero"\n} otherwise {\n  say "falso"\n}'));
  });

  test('errori: interrompi e restituisci fuori posto', async () => {
    contiene((await erroreDi('interrompi')).messaggio, 'stop si può usare solo dentro un ciclo');
    contiene((await erroreDi('restituisci 5')).messaggio, 'restituisci si può usare solo dentro una funzione');
  });

  test('errori: ripeti con un numero non valido', async () => {
    contiene((await erroreDi('ripeti -2 {\n  scrivi 1\n}')).messaggio, 'maggiore o uguale a 0');
    contiene((await erroreDi('ripeti "tre" {\n  scrivi 1\n}')).messaggio, 'maggiore o uguale a 0');
  });

  test('errori: nome non valido dopo variabile o funzione', async () => {
    contiene((await erroreDi('variabile = 5')).messaggio, 'serve un nome');
    contiene((await erroreDi('funzione (a) {\n  restituisci a\n}')).messaggio, 'serve un nome');
  });

  // ---------- Input con chiedi ----------
  test('chiedi: fa una domanda e restituisce il testo', async () => {
    const domande = [];
    const u = await uscitaDi('variabile nome = chiedi "Come ti chiami?"\nscrivi "Ciao " + nome + "!"', {
      onChiedi: async (domanda) => { domande.push(domanda); return 'Mario'; }
    });
    uguali(['Come ti chiami?'], domande);
    uguali(['Ciao Mario!'], u);
  });

  test('chiedi: due domande di seguito e numero()', async () => {
    const risposte = ['7', '5'];
    const u = await uscitaDi('variabile a = numero(chiedi "Primo numero?")\nvariabile b = numero(chiedi "Secondo numero?")\nscrivi "Somma: " + (a + b)', {
      onChiedi: async () => risposte.shift()
    });
    uguali(['Somma: 12'], u);
  });

  test('chiedi: se l\'utente annulla, il programma si ferma', async () => {
    const r = await esegui('variabile x = chiedi "Qualcosa?"\nscrivi "mai"', { onChiedi: async () => null });
    vero(r.fermato === true, 'deve risultare fermato');
    uguali([], r.uscita);
  });

  // ---------- Cicli infiniti e limiti ----------
  test('ciclo infinito: finché vero viene fermato dal limite di passi', async () => {
    const inizio = Date.now();
    const r = await esegui('scrivi "parto"\nfinché vero {\n}');
    const durata = Date.now() - inizio;
    vero(r.ok === false, 'deve fallire');
    vero(r.errore && r.errore.riga === 2, 'la riga deve essere la 2, è ' + (r.errore && r.errore.riga));
    contiene(r.errore.messaggio, 'ciclo infinito');
    contiene(r.errore.testo, 'Riga 2: programma fermato');
    uguali(['parto'], r.uscita);
    vero(durata < 4000, 'deve fermarsi in meno di 4 secondi, ci ha messo ' + durata + ' ms');
  });

  test('ciclo infinito: un ciclo con un se viene fermato', async () => {
    const r = await esegui('variabile n = 0\nfinché vero {\n  n = n + 1\n  se n > 10 {\n    n = 0\n  }\n}');
    vero(!r.ok && r.errore, 'deve dare errore');
    contiene(r.errore.messaggio, 'ciclo infinito');
  });

  test('ciclo infinito: ripeti con un numero enorme viene fermato', async () => {
    const inizio = Date.now();
    const r = await esegui('ripeti 100000000 {\n}');
    const durata = Date.now() - inizio;
    vero(!r.ok && r.errore, 'deve dare errore');
    contiene(r.errore.messaggio, 'ciclo infinito');
    vero(durata < 4000, 'deve fermarsi in meno di 4 secondi, ci ha messo ' + durata + ' ms');
  });

  test('limiti: si possono accorciare per i test', async () => {
    const r = await esegui('variabile n = 0\nfinché vero {\n  n = n + 1\n}', { limitePassi: 50 });
    vero(!r.ok && r.passi >= 50, 'deve fermarsi dopo circa 50 passi');
    contiene(r.errore.messaggio, 'troppi passi (50)');
  });

  test('limiti: il tempo di attesa di chiedi non conta', async () => {
    // L'utente risponde dopo 120 ms, ma il limite è 60 ms: il programma deve riuscire
    const u = await uscitaDi('variabile nome = chiedi "Pagina?"\nscrivi nome', {
      limiteMs: 60,
      onChiedi: () => new Promise(risolvi => setTimeout(() => risolvi('ok'), 120))
    });
    uguali(['ok'], u);
  });

  test('ferma: il pulsante Ferma interrompe un ciclo infinito', async () => {
    const segnala = { fermato: false };
    setTimeout(() => { segnala.fermato = true; }, 40);
    const inizio = Date.now();
    const r = await esegui('variabile n = 0\nfinché vero {\n  n = n + 1\n}', { segnala: segnala });
    const durata = Date.now() - inizio;
    vero(r.fermato === true, 'deve risultare fermato dall\'utente');
    vero(r.ok === false && r.errore === null, 'non deve avere un errore');
    vero(durata < 1500, 'deve fermarsi subito, ci ha messo ' + durata + ' ms');
  });

  // ---------- Funzioni già pronte ----------
  test('funzioni base: numero e testo', async () => {
    const u = await uscitaDi('scrivi numero("42") + 1\nscrivi numero("3,5") * 2\nscrivi testo(42) + "!"\nscrivi testo(vero)');
    uguali(['43', '7', '42!', 'yes'], u);
  });

  test('funzioni base: numero() su un testo non valido', async () => {
    const e = await erroreDi('scrivi numero("abc")');
    contiene(e.messaggio, 'number("abc") non è un numero valido');
  });

  test('funzioni base: casuale tra due numeri', async () => {
    const u = await uscitaDi('variabile r = 0\nvariabile fuori = 0\nripeti 50 {\n  r = casuale(1, 6)\n  se r < 1 o r > 6 o r % 1 != 0 {\n    fuori = fuori + 1\n  }\n}\nscrivi fuori');
    uguali(['0'], u);
  });

  // ---------- Dettagli del linguaggio ----------
  test('commenti e righe vuote', async () => {
    const u = await uscitaDi('# commento\n\nscrivi "ciao" # commento in fondo\n# altro commento');
    uguali(['ciao'], u);
  });

  test('finche senza accento e parole chiave in maiuscolo', async () => {
    const u = await uscitaDi('variabile n = 2\nFinche n > 0 {\n  Scrivi n\n  n = n - 1\n}');
    uguali(['2', '1'], u);
  });

  test('nomi con lettere accentate e underscore', async () => {
    const u = await uscitaDi('variabile età = 30\nvariabile nome_completo = "NOKK OS"\nscrivi età\nscrivi nome_completo');
    uguali(['30', 'NOKK OS'], u);
  });

  test('più istruzioni su una riga sola', async () => {
    uguali(['7'], await uscitaDi('variabile x = 7\nscrivi x'));
    contiene((await erroreDi('variabile x = 7 scrivi x')).messaggio, 'a capo');
  });

  // ---------- Esempi pronti ----------
  test('tutti gli esempi girano senza errori', async () => {
    let eseguiti = 0;
    for (const esempio of nokk.ESEMPI) {
      const risposte = esempio.id === 'indovina' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : ['Mario'];
      const r = await esegui(esempio.codice, { onChiedi: async () => risposte.shift() || '1' });
      if (!r.ok) throw new Error('esempio «' + esempio.id + '» fallito: ' + (r.errore ? r.errore.testo : 'fermato'));
      vero(r.uscita.length > 0, 'esempio «' + esempio.id + '» non ha stampato nulla');
      eseguiti += 1;
    }
    vero(eseguiti >= 20, 'devono esserci almeno 20 esempi, trovati ' + eseguiti);
  });

  test('gli esempi dei primi passi danno l\'output atteso', async () => {
    const esempi = {};
    nokk.ESEMPI.forEach(e => { esempi[e.id] = e; });
    uguali(['Ciao, mondo!'], await uscitaDi(esempi.ciao.codice));
    uguali(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Fine!'], await uscitaDi(esempi.conta.codice));
    const u = await uscitaDi(esempi.tabellina.codice);
    uguali('7 x 1 = 7', u[0]);
    uguali('7 x 10 = 70', u[9]);
    // Risposte in sequenza 1..10: prima o poi il numero segreto viene indovinato
    const risposte = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const indovina = await uscitaDi(esempi.indovina.codice, { onChiedi: async () => String(risposte.shift()) });
    const ultima = indovina[indovina.length - 1];
    contiene(ultima, 'Hai indovinato in ', 'ultima riga di indovina');
    vero(indovina[0] === 'Troppo basso, riprova.' || indovina[0].indexOf('Hai indovinato in 1 tentativi.') !== -1, 'output di indovina inatteso: ' + indovina[0]);
  });

  // ---------- Parole chiave in inglese e alias italiani ----------
  test('inglese: make, say, when, otherwise, loop, while, task, give, stop', async () => {
    const codice = 'make total = 0\nloop 3 {\n  total = total + 1\n}\nsay total\n'
      + 'task double(n) {\n  give n * 2\n}\nsay double(4)\n'
      + 'when total > 2 {\n  say "grande"\n} otherwise {\n  say "piccolo"\n}\n'
      + 'make i = 0\nwhile yes {\n  i = i + 1\n  when i == 2 {\n    stop\n  }\n}\nsay i';
    uguali(['3', '8', 'grande', '2'], await uscitaDi(codice));
  });

  test('inglese: funzioni length, number, text, random', async () => {
    uguali(['3', '42', 'x', 'ok'], await uscitaDi('say length([1, 2, 3])\nsay number("42")\nsay text("x")\nmake r = random(1, 1)\nwhen r == 1 {\n  say "ok"\n}'));
  });

  test('alias italiani: le parole di prima funzionano ancora', async () => {
    const codice = 'variabile n = 2\nfinché n > 0 {\n  scrivi n\n  n = n - 1\n}\n'
      + 'funzione doppio(x) {\n  restituisci x * 2\n}\nscrivi doppio(3)\n'
      + 'se vero {\n  scrivi lunghezza([1, 2])\n} altrimenti {\n  scrivi numero("1")\n}\n'
      + 'ripeti 1 {\n  scrivi testo(5)\n}';
    uguali(['2', '1', '6', '2', '5'], await uscitaDi(codice));
  });

  test('alias italiano: interrompi ferma il ciclo', async () => {
    uguali(['1'], await uscitaDi('variabile i = 0\nripeti 10 {\n  i = i + 1\n  interrompi\n}\nscrivi i'));
  });

  // ---------- Avvio di tutti i test ----------
  async function eseguiTutti() {
    const risultati = [];
    let passati = 0;
    let falliti = 0;
    for (const caso of casi) {
      try {
        await caso.funzione();
        risultati.push({ nome: caso.nome, ok: true, errore: '' });
        passati += 1;
      } catch (errore) {
        risultati.push({ nome: caso.nome, ok: false, errore: String(errore && errore.message ? errore.message : errore) });
        falliti += 1;
      }
    }
    return { totali: casi.length, passati: passati, falliti: falliti, risultati: risultati };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { eseguiTutti: eseguiTutti, casi: casi };
    if (typeof require === 'function' && require.main === module) {
      eseguiTutti().then(esito => {
        esito.risultati.forEach(r => {
          console.log((r.ok ? '  OK  ' : '  NO  ') + r.nome + (r.ok ? '' : '\n        → ' + r.errore));
        });
        console.log('\nNOKK Script — test: ' + esito.passati + ' riusciti, ' + esito.falliti + ' falliti su ' + esito.totali);
        process.exitCode = esito.falliti ? 1 : 0;
      });
    }
  } else {
    radice.NOKK_TEST = { eseguiTutti: eseguiTutti, casi: casi };
  }

})(typeof window !== 'undefined' ? window : globalThis);
