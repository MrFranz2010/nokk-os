/* ==========================================================================
   NOKK Script — linguaggio e interprete
   Funziona nel browser (window.NOKK.nokk) e in Node (require per i test).
   Il linguaggio ha le parole chiave in inglese:
     make, assegnazione, say, ask, liste, when/otherwise,
     loop, while, stop, task/give, operatori, commenti #.
   I nomi italiani (variabile, scrivi, se, finché, ...) restano come alias.
   Gli errori sono sempre in italiano e indicano la riga:
     «Riga 4: variabile "x" non definita»
   ========================================================================== */
(function (radice) {
  'use strict';

  const NOKK = (radice.NOKK = radice.NOKK || {});

  // Limiti di sicurezza: fermano i cicli infiniti
  const LIMITI = { passi: 100000, ms: 2000 };

  class ErroreNokk extends Error {
    constructor(riga, messaggio) {
      super('Riga ' + riga + ': ' + messaggio);
      this.name = 'ErroreNokk';
      this.riga = riga;
      this.messaggio = messaggio;
    }
  }

  // Segnali interni usati durante l'esecuzione
  class SegnaleInterrompi {}
  class SegnaleRestituisci { constructor(valore) { this.valore = valore; } }
  class SegnaleFermato {}

  // ---------- Parole chiave ----------
  // Parole chiave principali (in inglese). I sinonimi italiani e naturali
  // restano disponibili come alias, per compatibilità e per chi preferisce
  // l'italiano.
  const PAROLE = new Set([
    'make', 'when', 'otherwise', 'loop', 'while', 'task',
    'give', 'stop', 'yes', 'no', 'and', 'or', 'not',
    'add', 'say', 'ask'
  ]);
  const ALIAS = {
    // italiano -> inglese
    'variabile': 'make', 'se': 'when', 'altrimenti': 'otherwise', 'interrompi': 'stop',
    'ripeti': 'loop', 'finché': 'while', 'finche': 'while', 'funzione': 'task',
    'restituisci': 'give', 'aggiungi': 'add', 'scrivi': 'say', 'chiedi': 'ask',
    'vero': 'yes', 'falso': 'no', 'e': 'and', 'o': 'or', 'non': 'not',
    // sinonimi naturali
    'else': 'otherwise', 'repeat': 'loop', 'function': 'task',
    'return': 'give', 'true': 'yes', 'false': 'no', 'print': 'say',
    'let': 'make', 'var': 'make', 'if': 'when'
  };

  // ---------- Tokenizzatore ----------
  function tokenizza(codice) {
    const token = [];
    const testo = String(codice == null ? '' : codice).replace(/\r\n?/g, '\n');
    let i = 0;
    let riga = 1;
    const èLettera = (c) => /[A-Za-zÀ-ÖØ-öø-ÿ_]/.test(c);
    const èCifra = (c) => /[0-9]/.test(c);

    while (i < testo.length) {
      const c = testo[i];

      if (c === ' ' || c === '\t') { i++; continue; }
      if (c === '\n') { token.push({ tipo: 'aCapo', riga: riga }); riga++; i++; continue; }
      if (c === '#') { while (i < testo.length && testo[i] !== '\n') i++; continue; }

      if (èCifra(c)) {
        const inizio = i;
        while (i < testo.length && èCifra(testo[i])) i++;
        if (testo[i] === '.' && èCifra(testo[i + 1])) {
          i++;
          while (i < testo.length && èCifra(testo[i])) i++;
        }
        token.push({ tipo: 'numero', valore: Number(testo.slice(inizio, i)), riga: riga });
        continue;
      }

      if (c === '"') {
        const rigaInizio = riga;
        let valore = '';
        let chiuso = false;
        i++;
        while (i < testo.length) {
          const ch = testo[i];
          if (ch === '"') { chiuso = true; i++; break; }
          if (ch === '\n') break;
          if (ch === '\\') {
            const succ = testo[i + 1];
            if (succ === 'n') valore += '\n';
            else if (succ === 't') valore += '\t';
            else if (succ === '"') valore += '"';
            else if (succ === '\\') valore += '\\';
            else if (succ !== undefined) valore += succ;
            i += 2;
            continue;
          }
          valore += ch;
          i++;
        }
        if (!chiuso) throw new ErroreNokk(rigaInizio, 'testo non chiuso: manca il simbolo " alla fine');
        token.push({ tipo: 'testo', valore: valore, riga: rigaInizio });
        continue;
      }

      if (èLettera(c)) {
        const inizio = i;
        while (i < testo.length && (èLettera(testo[i]) || èCifra(testo[i]))) i++;
        const parola = testo.slice(inizio, i);
        const minuscola = parola.toLowerCase();
        const chiave = ALIAS[minuscola] || minuscola;
        if (PAROLE.has(chiave)) token.push({ tipo: 'parola', valore: chiave, riga: riga });
        else token.push({ tipo: 'nome', valore: parola, riga: riga });
        continue;
      }

      const due = testo.slice(i, i + 2);
      if (['==', '!=', '<=', '>='].includes(due)) {
        token.push({ tipo: 'op', valore: due, riga: riga });
        i += 2;
        continue;
      }
      if ('+-*/%=<>()[],{}'.includes(c)) {
        token.push({ tipo: 'op', valore: c, riga: riga });
        i++;
        continue;
      }
      if (c === '!') throw new ErroreNokk(riga, 'carattere non riconosciuto «!»: per il diverso usa !=');
      throw new ErroreNokk(riga, 'carattere non riconosciuto «' + c + '»');
    }

    token.push({ tipo: 'fine', riga: riga });
    return token;
  }

  // ---------- Analizzatore (token -> istruzioni) ----------
  function analizza(codice) {
    const token = tokenizza(codice);
    let pos = 0;

    const attuale = () => token[pos];
    const prossimo = () => token[pos + 1] || token[token.length - 1];
    const avanza = () => token[pos++];
    const saltaACapo = () => { while (attuale().tipo === 'aCapo') pos++; };
    const èOp = (v) => attuale().tipo === 'op' && attuale().valore === v;
    const èParola = (v) => attuale().tipo === 'parola' && attuale().valore === v;

    function attendiOp(v, messaggio) {
      if (!èOp(v)) throw new ErroreNokk(attuale().riga, messaggio || ('manca «' + v + '»'));
      return avanza();
    }

    function attendiNome(messaggio) {
      if (attuale().tipo !== 'nome') throw new ErroreNokk(attuale().riga, messaggio || 'manca un nome');
      return avanza();
    }

    function blocco() {
      attendiOp('{', 'manca la parentesi graffa { per aprire il blocco');
      const istruzioni = [];
      saltaACapo();
      while (!èOp('}')) {
        if (attuale().tipo === 'fine') {
          throw new ErroreNokk(attuale().riga, 'manca la parentesi graffa } per chiudere il blocco');
        }
        istruzioni.push(istruzione());
        if (attuale().tipo === 'aCapo') saltaACapo();
        else if (!èOp('}')) throw new ErroreNokk(attuale().riga, 'manca un a capo dopo l\'istruzione');
      }
      avanza(); // consuma }
      return istruzioni;
    }

    function istruzioneSe() {
      const t = avanza(); // "se"
      const condizione = espressione();
      saltaACapo();
      const allora = blocco();
      let altrimenti = null;
      const dopo = pos;
      saltaACapo();
      if (èParola('otherwise')) {
        avanza();
        saltaACapo();
        if (èParola('when')) altrimenti = [istruzioneSe()];
        else altrimenti = blocco();
      } else {
        pos = dopo;
      }
      return { tipo: 'se', condizione: condizione, allora: allora, altrimenti: altrimenti, riga: t.riga };
    }

    function istruzione() {
      const t = attuale();

      if (t.tipo === 'parola') {
        switch (t.valore) {
          case 'make': {
            avanza();
            const nome = attendiNome('dopo "make" serve un nome, per esempio: make x = 5');
            attendiOp('=', 'dopo il nome della variabile serve «=»');
            return { tipo: 'variabile', nome: nome.valore, valore: espressione(), riga: t.riga };
          }
          case 'say':
            avanza();
            return { tipo: 'scrivi', valore: espressione(), riga: t.riga };
          case 'ask':
            return { tipo: 'espressione', valore: espressione(), riga: t.riga };
          case 'add': {
            avanza();
            const bersaglio = postfisso();
            attendiOp(',', 'dopo "add" serve una virgola, per esempio: add lista, 4');
            return { tipo: 'aggiungi', bersaglio: bersaglio, valore: espressione(), riga: t.riga };
          }
          case 'when':
            return istruzioneSe();
          case 'loop': {
            avanza();
            const volte = espressione();
            saltaACapo();
            return { tipo: 'ripeti', volte: volte, corpo: blocco(), riga: t.riga };
          }
          case 'while': {
            avanza();
            const condizione = espressione();
            saltaACapo();
            return { tipo: 'finche', condizione: condizione, corpo: blocco(), riga: t.riga };
          }
          case 'task': {
            avanza();
            const nome = attendiNome('dopo "task" serve un nome, per esempio: task somma(a, b) { ... }');
            attendiOp('(', 'dopo il nome della funzione serve «(»');
            const parametri = [];
            saltaACapo();
            if (!èOp(')')) {
              for (;;) {
                parametri.push(attendiNome('manca il nome di un parametro della funzione').valore);
                saltaACapo();
                if (èOp(',')) { avanza(); saltaACapo(); continue; }
                break;
              }
            }
            attendiOp(')', 'manca «)» dopo i parametri della funzione');
            saltaACapo();
            return { tipo: 'funzione', nome: nome.valore, parametri: parametri, corpo: blocco(), riga: t.riga };
          }
          case 'give': {
            avanza();
            if (attuale().tipo === 'aCapo' || attuale().tipo === 'fine' || èOp('}')) {
              return { tipo: 'restituisci', valore: null, riga: t.riga };
            }
            return { tipo: 'restituisci', valore: espressione(), riga: t.riga };
          }
          case 'stop':
            avanza();
            return { tipo: 'interrompi', riga: t.riga };
          default:
            throw new ErroreNokk(t.riga, 'non capisco questa istruzione: «' + t.valore + '»');
        }
      }

      if (t.tipo === 'nome') {
        // nome = espressione
        if (prossimo().tipo === 'op' && prossimo().valore === '=') {
          avanza();
          avanza();
          return { tipo: 'assegna', nome: t.valore, valore: espressione(), riga: t.riga };
        }
        const esp = espressione();
        // lista[indice] = espressione
        if (èOp('=')) {
          avanza();
          const valore = espressione();
          if (esp.tipo !== 'indice') {
            throw new ErroreNokk(t.riga, 'si può assegnare solo a una variabile o a un elemento di una lista');
          }
          return { tipo: 'assegnaIndice', lista: esp.lista, indice: esp.indice, valore: valore, riga: t.riga };
        }
        return { tipo: 'espressione', valore: esp, riga: t.riga };
      }

      if (t.tipo === 'fine') throw new ErroreNokk(t.riga, 'manca un\'istruzione');
      throw new ErroreNokk(t.riga, 'non capisco questa istruzione');
    }

    // ----- Espressioni -----
    function espressione() { saltaACapo(); return o(); }

    function o() {
      let sinistra = e();
      while (èParola('or')) {
        const t = avanza();
        saltaACapo();
        sinistra = { tipo: 'logico', op: 'or', sinistra: sinistra, destra: e(), riga: t.riga };
      }
      return sinistra;
    }

    function e() {
      let sinistra = non();
      while (èParola('and')) {
        const t = avanza();
        saltaACapo();
        sinistra = { tipo: 'logico', op: 'and', sinistra: sinistra, destra: non(), riga: t.riga };
      }
      return sinistra;
    }

    function non() {
      if (èParola('not')) {
        const t = avanza();
        saltaACapo();
        return { tipo: 'non', valore: non(), riga: t.riga };
      }
      return confronto();
    }

    function confronto() {
      let sinistra = addizione();
      while (attuale().tipo === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(attuale().valore)) {
        const t = avanza();
        saltaACapo();
        sinistra = { tipo: 'confronto', op: t.valore, sinistra: sinistra, destra: addizione(), riga: t.riga };
      }
      return sinistra;
    }

    function addizione() {
      let sinistra = moltiplicazione();
      while (attuale().tipo === 'op' && (attuale().valore === '+' || attuale().valore === '-')) {
        const t = avanza();
        saltaACapo();
        sinistra = { tipo: 'binario', op: t.valore, sinistra: sinistra, destra: moltiplicazione(), riga: t.riga };
      }
      return sinistra;
    }

    function moltiplicazione() {
      let sinistra = unario();
      while (attuale().tipo === 'op' && ['*', '/', '%'].includes(attuale().valore)) {
        const t = avanza();
        saltaACapo();
        sinistra = { tipo: 'binario', op: t.valore, sinistra: sinistra, destra: unario(), riga: t.riga };
      }
      return sinistra;
    }

    function unario() {
      if (èOp('-')) {
        const t = avanza();
        saltaACapo();
        return { tipo: 'negativo', valore: unario(), riga: t.riga };
      }
      if (èOp('+')) { avanza(); saltaACapo(); return unario(); }
      return postfisso();
    }

    function postfisso() {
      let nodo = primario();
      for (;;) {
        if (èOp('(')) {
          const t = avanza();
          const argomenti = [];
          saltaACapo();
          if (!èOp(')')) {
            for (;;) {
              argomenti.push(espressione());
              saltaACapo();
              if (èOp(',')) { avanza(); saltaACapo(); continue; }
              break;
            }
          }
          attendiOp(')', 'manca «)» dopo gli argomenti');
          nodo = { tipo: 'chiamata', funzione: nodo, argomenti: argomenti, riga: t.riga };
        } else if (èOp('[')) {
          const t = avanza();
          const indice = espressione();
          saltaACapo();
          attendiOp(']', 'manca «]» dopo l\'indice');
          nodo = { tipo: 'indice', lista: nodo, indice: indice, riga: t.riga };
        } else {
          break;
        }
      }
      return nodo;
    }

    function primario() {
      const t = attuale();
      if (t.tipo === 'numero') { avanza(); return { tipo: 'numero', valore: t.valore, riga: t.riga }; }
      if (t.tipo === 'testo') { avanza(); return { tipo: 'testo', valore: t.valore, riga: t.riga }; }
      if (t.tipo === 'nome') { avanza(); return { tipo: 'variabile', nome: t.valore, riga: t.riga }; }
      if (t.tipo === 'parola') {
        if (t.valore === 'yes') { avanza(); return { tipo: 'booleano', valore: true, riga: t.riga }; }
        if (t.valore === 'no') { avanza(); return { tipo: 'booleano', valore: false, riga: t.riga }; }
        if (t.valore === 'ask') {
          avanza();
          saltaACapo();
          return { tipo: 'chiedi', domanda: unario(), riga: t.riga };
        }
        throw new ErroreNokk(t.riga, 'non capisco «' + t.valore + '» in questa posizione');
      }
      if (èOp('(')) {
        avanza();
        const dentro = espressione();
        saltaACapo();
        attendiOp(')', 'manca «)»');
        return dentro;
      }
      if (èOp('[')) {
        avanza();
        saltaACapo();
        const elementi = [];
        if (!èOp(']')) {
          for (;;) {
            elementi.push(espressione());
            saltaACapo();
            if (èOp(',')) {
              avanza();
              saltaACapo();
              if (èOp(']')) break;
              continue;
            }
            break;
          }
        }
        attendiOp(']', 'manca «]» per chiudere la lista');
        return { tipo: 'lista', elementi: elementi, riga: t.riga };
      }
      if (t.tipo === 'fine' || t.tipo === 'aCapo') throw new ErroreNokk(t.riga, 'manca un valore o un\'espressione');
      throw new ErroreNokk(t.riga, 'non capisco «' + (t.valore !== undefined ? t.valore : t.tipo) + '» in questa posizione');
    }

    const programma = [];
    saltaACapo();
    while (attuale().tipo !== 'fine') {
      programma.push(istruzione());
      if (attuale().tipo === 'aCapo') saltaACapo();
      else if (attuale().tipo !== 'fine') throw new ErroreNokk(attuale().riga, 'manca un a capo dopo l\'istruzione');
    }
    return programma;
  }

  // ---------- Valori ----------
  function arrotonda(n) { return Math.round(n * 1e10) / 1e10; }

  function inTesto(valore) {
    if (typeof valore === 'string') return valore;
    if (typeof valore === 'number') return String(arrotonda(valore));
    if (typeof valore === 'boolean') return valore ? 'yes' : 'no';
    if (valore === null || valore === undefined) return 'nullo';
    if (Array.isArray(valore)) {
      if (!valore.length) return '[]';
      return '[ ' + valore.map(v => (typeof v === 'string' ? '"' + v + '"' : inTesto(v))).join(', ') + ' ]';
    }
    if (valore && valore.tipo === 'funzione') return '<funzione ' + valore.nome + '>';
    return String(valore);
  }

  function tipoDi(valore) {
    if (valore === null || valore === undefined) return 'nulla';
    if (Array.isArray(valore)) return 'lista';
    if (valore && valore.tipo === 'funzione') return 'funzione';
    if (typeof valore === 'number') return 'numero';
    if (typeof valore === 'string') return 'testo';
    if (typeof valore === 'boolean') return 'booleano';
    return 'valore';
  }

  function uguali(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every((x, i) => uguali(x, b[i]));
    }
    return a === b;
  }

  // Un valore è "vero" se non è falso, zero, testo vuoto o nulla
  function verita(valore) {
    if (valore === false || valore === null || valore === undefined) return false;
    if (typeof valore === 'number') return valore !== 0;
    if (typeof valore === 'string') return valore.length > 0;
    return true;
  }

  function confronta(op, a, b, riga) {
    if (op === '==') return uguali(a, b);
    if (op === '!=') return !uguali(a, b);
    const numeri = typeof a === 'number' && typeof b === 'number';
    const testi = typeof a === 'string' && typeof b === 'string';
    if (!numeri && !testi) {
      throw new ErroreNokk(riga, 'non posso confrontare ' + tipoDi(a) + ' e ' + tipoDi(b) + ' con «' + op + '»');
    }
    if (op === '<') return a < b;
    if (op === '>') return a > b;
    if (op === '<=') return a <= b;
    if (op === '>=') return a >= b;
    throw new ErroreNokk(riga, 'operatore di confronto sconosciuto «' + op + '»');
  }

  function calcola(op, a, b, riga) {
    if (op === '+') {
      if (typeof a === 'number' && typeof b === 'number') return arrotonda(a + b);
      if (typeof a === 'string' || typeof b === 'string') return inTesto(a) + inTesto(b);
      if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
      throw new ErroreNokk(riga, 'non posso sommare ' + tipoDi(a) + ' e ' + tipoDi(b));
    }
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new ErroreNokk(riga, '«' + op + '» vuole due numeri');
    }
    if (op === '-') return arrotonda(a - b);
    if (op === '*') return arrotonda(a * b);
    if (op === '/') {
      if (b === 0) throw new ErroreNokk(riga, 'divisione per zero');
      return arrotonda(a / b);
    }
    if (op === '%') {
      if (b === 0) throw new ErroreNokk(riga, 'divisione per zero');
      return arrotonda(a % b);
    }
    throw new ErroreNokk(riga, 'operatore sconosciuto «' + op + '»');
  }

  function elementoDi(lista, indice, riga) {
    if (!Array.isArray(lista)) throw new ErroreNokk(riga, 'si può usare [ ] solo con le liste');
    if (typeof indice !== 'number' || !Number.isInteger(indice)) {
      throw new ErroreNokk(riga, 'l\'indice di una lista deve essere un numero intero');
    }
    if (indice < 0 || indice >= lista.length) {
      throw new ErroreNokk(riga, 'indice ' + indice + ' fuori dalla lista (lunghezza ' + lista.length + ')');
    }
    return lista[indice];
  }

  // ---------- Funzioni già pronte ----------
  const FUNZIONI_BASE = {
    count: {
      nome: 'count',
      chiama(args, riga) {
        const v = args[0];
        if (Array.isArray(v) || typeof v === 'string') return v.length;
        throw new ErroreNokk(riga, 'count vuole una lista o un testo');
      }
    },
    number: {
      nome: 'number',
      chiama(args, riga) {
        const v = args[0];
        if (typeof v === 'number') return v;
        if (typeof v === 'string') {
          const n = Number(v.trim().replace(',', '.'));
          if (v.trim() !== '' && isFinite(n)) return n;
        }
        throw new ErroreNokk(riga, 'number(' + (typeof v === 'string' ? '"' + v + '"' : inTesto(v)) + ') non è un numero valido');
      }
    },
    text: {
      nome: 'text',
      chiama(args) { return inTesto(args[0]); }
    },
    random: {
      nome: 'random',
      chiama(args, riga) {
        const a = args[0];
        const b = args[1];
        if (typeof a !== 'number' || typeof b !== 'number') {
          throw new ErroreNokk(riga, 'random vuole due numeri, per esempio: random(1, 10)');
        }
        const min = Math.ceil(Math.min(a, b));
        const max = Math.floor(Math.max(a, b));
        return min + Math.floor(Math.random() * (max - min + 1));
      }
    }
  };

  // Nomi italiani delle funzioni già pronte: restano validi come alias.
  FUNZIONI_BASE.length = FUNZIONI_BASE.count;
  FUNZIONI_BASE.lunghezza = FUNZIONI_BASE.count;
  FUNZIONI_BASE.numero = FUNZIONI_BASE.number;
  FUNZIONI_BASE.testo = FUNZIONI_BASE.text;
  FUNZIONI_BASE.casuale = FUNZIONI_BASE.random;

  // ---------- Esecuzione ----------
  // Restituisce una Promise con:
  //   { ok, uscita: [testi scritti], errore: { riga, messaggio, frammento, testo } | null,
  //     fermato: true se fermato dall'utente, passi }
  // Opzioni: onScrivi(testo), onChiedi(domanda) -> Promise<stringa|null>,
  //          segnala ({ fermato: true } per fermare), limitePassi, limiteMs
  async function esegui(codice, opzioni) {
    opzioni = opzioni || {};
    const testo = String(codice == null ? '' : codice).replace(/\r\n?/g, '\n');
    const uscita = [];
    const limitePassi = Number.isFinite(opzioni.limitePassi) ? opzioni.limitePassi : LIMITI.passi;
    const limiteMs = Number.isFinite(opzioni.limiteMs) ? opzioni.limiteMs : LIMITI.ms;
    const segnala = opzioni.segnala || { fermato: false };
    const onScrivi = typeof opzioni.onScrivi === 'function' ? opzioni.onScrivi : null;
    const onChiedi = typeof opzioni.onChiedi === 'function' ? opzioni.onChiedi : null;

    let passi = 0;
    const inizio = Date.now();
    let sospeso = 0; // tempo passato ad aspettare le risposte di chiedi
    let pila = 0;    // quante funzioni sono aperte adesso

    function creaErrore(errore) {
      const righe = testo.split('\n');
      const frammento = (righe[errore.riga - 1] || '').trim();
      return {
        riga: errore.riga,
        messaggio: errore.messaggio,
        frammento: frammento,
        testo: 'Riga ' + errore.riga + ': ' + errore.messaggio
      };
    }

    function risultato(extra) {
      return Object.assign({ ok: false, uscita: uscita, errore: null, fermato: false, passi: passi }, extra);
    }

    let programma;
    try {
      programma = analizza(testo);
    } catch (errore) {
      if (errore instanceof ErroreNokk) return risultato({ errore: creaErrore(errore) });
      throw errore;
    }

    const globale = { variabili: new Map(), genitore: null, cicli: 0 };
    let quadro = globale;

    // Conta un passo e controlla i limiti. Ogni tanto lascia respirare la pagina
    // (await): così il pulsante Ferma e il pulsante del browser restano attivi.
    async function controllaLimiti(riga) {
      passi += 1;
      if (segnala.fermato) throw new SegnaleFermato();
      if (passi % 400 === 0) {
        const pausa = Date.now();
        await new Promise(risolvi => setTimeout(risolvi, 0));
        sospeso += Date.now() - pausa;
        if (segnala.fermato) throw new SegnaleFermato();
      }
      if (passi > limitePassi) {
        throw new ErroreNokk(riga, 'programma fermato: ha fatto troppi passi (' + limitePassi + '), forse c\'è un ciclo infinito');
      }
      const attivo = Date.now() - inizio - sospeso;
      if (attivo > limiteMs) {
        const secondi = String(Math.round(limiteMs / 100) / 10).replace('.', ',');
        throw new ErroreNokk(riga, 'programma fermato: ci ha messo più di ' + secondi + ' secondi, forse c\'è un ciclo infinito');
      }
    }

    function cerca(nome) {
      let q = quadro;
      while (q) {
        if (q.variabili.has(nome)) return q;
        q = q.genitore;
      }
      return null;
    }

    function leggiVariabile(nome, riga) {
      const q = cerca(nome);
      if (q) return q.variabili.get(nome);
      // Le funzioni già pronte (lunghezza, numero, ...) si trovano solo se non
      // esiste una variabile con lo stesso nome: così una variabile "numero" è lecita.
      if (Object.prototype.hasOwnProperty.call(FUNZIONI_BASE, nome)) {
        return { tipo: 'funzione', nome: nome, base: FUNZIONI_BASE[nome], parametri: [] };
      }
      throw new ErroreNokk(riga, 'variabile "' + nome + '" non definita');
    }

    function scriviVariabile(nome, valore, riga) {
      const q = cerca(nome);
      if (!q) throw new ErroreNokk(riga, 'variabile "' + nome + '" non definita (per crearla usa: make ' + nome + ' = ...)');
      q.variabili.set(nome, valore);
    }

    async function chiama(funzione, argomenti, riga) {
      if (!funzione || funzione.tipo !== 'funzione') {
        throw new ErroreNokk(riga, inTesto(funzione) + ' non è una funzione');
      }
      if (funzione.base) return funzione.base.chiama(argomenti, riga);
      if (argomenti.length !== funzione.parametri.length) {
        throw new ErroreNokk(riga, 'la funzione "' + funzione.nome + '" vuole ' + funzione.parametri.length + ' argomenti, ne hai dati ' + argomenti.length);
      }
      if (pila >= 200) {
        throw new ErroreNokk(riga, 'troppe chiamate annidate: la funzione "' + funzione.nome + '" si richiama troppe volte');
      }
      const nuovo = { variabili: new Map(), genitore: funzione.quadro, cicli: 0 };
      funzione.parametri.forEach((p, i) => nuovo.variabili.set(p, argomenti[i]));
      const precedente = quadro;
      quadro = nuovo;
      pila += 1;
      try {
        await eseguiBlocco(funzione.corpo);
        return null;
      } catch (segnale) {
        if (segnale instanceof SegnaleRestituisci) return segnale.valore;
        throw segnale;
      } finally {
        quadro = precedente;
        pila -= 1;
      }
    }

    async function valuta(nodo) {
      switch (nodo.tipo) {
        case 'numero':
        case 'testo':
        case 'booleano':
          return nodo.valore;
        case 'variabile':
          return leggiVariabile(nodo.nome, nodo.riga);
        case 'lista': {
          const elementi = [];
          for (const el of nodo.elementi) elementi.push(await valuta(el));
          return elementi;
        }
        case 'negativo': {
          const v = await valuta(nodo.valore);
          if (typeof v !== 'number') throw new ErroreNokk(nodo.riga, 'il segno meno vuole un numero');
          return -v;
        }
        case 'non':
          return !verita(await valuta(nodo.valore));
        case 'logico': {
          const sinistra = verita(await valuta(nodo.sinistra));
          if (nodo.op === 'and') return sinistra ? verita(await valuta(nodo.destra)) : false;
          return sinistra ? true : verita(await valuta(nodo.destra));
        }
        case 'confronto': {
          const a = await valuta(nodo.sinistra);
          const b = await valuta(nodo.destra);
          return confronta(nodo.op, a, b, nodo.riga);
        }
        case 'binario': {
          const a = await valuta(nodo.sinistra);
          const b = await valuta(nodo.destra);
          return calcola(nodo.op, a, b, nodo.riga);
        }
        case 'indice': {
          const lista = await valuta(nodo.lista);
          const indice = await valuta(nodo.indice);
          return elementoDi(lista, indice, nodo.riga);
        }
        case 'chiamata': {
          const funzione = await valuta(nodo.funzione);
          const argomenti = [];
          for (const a of nodo.argomenti) argomenti.push(await valuta(a));
          return await chiama(funzione, argomenti, nodo.riga);
        }
        case 'chiedi': {
          const domanda = inTesto(await valuta(nodo.domanda));
          if (!onChiedi) throw new ErroreNokk(nodo.riga, 'chiedi non è disponibile qui');
          const t0 = Date.now();
          let risposta;
          try {
            risposta = await onChiedi(domanda);
          } finally {
            sospeso += Date.now() - t0;
          }
          if (risposta === null || risposta === undefined) throw new SegnaleFermato();
          return String(risposta);
        }
        default:
          throw new ErroreNokk(nodo.riga, 'espressione sconosciuta');
      }
    }

    async function eseguiIstruzione(nodo) {
      await controllaLimiti(nodo.riga);
      switch (nodo.tipo) {
        case 'variabile': {
          if (quadro.variabili.has(nodo.nome)) {
            throw new ErroreNokk(nodo.riga, 'la variabile "' + nodo.nome + '" esiste già');
          }
          quadro.variabili.set(nodo.nome, await valuta(nodo.valore));
          return;
        }
        case 'assegna':
          scriviVariabile(nodo.nome, await valuta(nodo.valore), nodo.riga);
          return;
        case 'assegnaIndice': {
          const lista = await valuta(nodo.lista);
          const indice = await valuta(nodo.indice);
          const valore = await valuta(nodo.valore);
          elementoDi(lista, indice, nodo.riga); // controlla che l'indice sia valido
          lista[indice] = valore;
          return;
        }
        case 'scrivi': {
          const riga = inTesto(await valuta(nodo.valore));
          uscita.push(riga);
          if (onScrivi) onScrivi(riga);
          return;
        }
        case 'aggiungi': {
          const lista = await valuta(nodo.bersaglio);
          const valore = await valuta(nodo.valore);
          if (!Array.isArray(lista)) throw new ErroreNokk(nodo.riga, 'aggiungi vuole una lista, non ' + tipoDi(lista));
          lista.push(valore);
          return;
        }
        case 'se':
          if (verita(await valuta(nodo.condizione))) await eseguiBlocco(nodo.allora);
          else if (nodo.altrimenti) await eseguiBlocco(nodo.altrimenti);
          return;
        case 'ripeti': {
          const volte = await valuta(nodo.volte);
          if (typeof volte !== 'number' || volte < 0) {
            throw new ErroreNokk(nodo.riga, 'ripeti vuole un numero maggiore o uguale a 0');
          }
          const giri = Math.floor(volte);
          quadro.cicli += 1;
          try {
            for (let i = 0; i < giri; i++) {
              await controllaLimiti(nodo.riga);
              try {
                await eseguiBlocco(nodo.corpo);
              } catch (segnale) {
                if (segnale instanceof SegnaleInterrompi) break;
                throw segnale;
              }
            }
          } finally {
            quadro.cicli -= 1;
          }
          return;
        }
        case 'finche': {
          quadro.cicli += 1;
          try {
            for (;;) {
              await controllaLimiti(nodo.riga);
              if (!verita(await valuta(nodo.condizione))) break;
              try {
                await eseguiBlocco(nodo.corpo);
              } catch (segnale) {
                if (segnale instanceof SegnaleInterrompi) break;
                throw segnale;
              }
            }
          } finally {
            quadro.cicli -= 1;
          }
          return;
        }
        case 'interrompi':
          if (quadro.cicli <= 0) throw new ErroreNokk(nodo.riga, 'stop si può usare solo dentro un ciclo');
          throw new SegnaleInterrompi();
        case 'funzione':
          quadro.variabili.set(nodo.nome, { tipo: 'funzione', nome: nodo.nome, parametri: nodo.parametri, corpo: nodo.corpo, quadro: quadro });
          return;
        case 'restituisci': {
          if (quadro.genitore === null) throw new ErroreNokk(nodo.riga, 'restituisci si può usare solo dentro una funzione');
          const valore = nodo.valore ? await valuta(nodo.valore) : null;
          throw new SegnaleRestituisci(valore);
        }
        case 'espressione':
          await valuta(nodo.valore);
          return;
        default:
          throw new ErroreNokk(nodo.riga, 'istruzione sconosciuta');
      }
    }

    async function eseguiBlocco(lista) {
      for (const nodo of lista) await eseguiIstruzione(nodo);
    }

    try {
      await eseguiBlocco(programma);
      return risultato({ ok: true });
    } catch (errore) {
      if (errore instanceof SegnaleFermato) return risultato({ fermato: true });
      if (errore instanceof ErroreNokk) return risultato({ errore: creaErrore(errore) });
      if (errore instanceof SegnaleInterrompi) {
        return risultato({ errore: creaErrore(new ErroreNokk(1, 'stop si può usare solo dentro un ciclo')) });
      }
      if (errore instanceof SegnaleRestituisci) {
        return risultato({ errore: creaErrore(new ErroreNokk(1, 'restituisci si può usare solo dentro una funzione')) });
      }
      console.error('NOKK Script: errore interno', errore);
      return risultato({ errore: { riga: 0, messaggio: 'errore interno dell\'interprete', frammento: '', testo: 'Errore interno dell\'interprete. Controlla il programma e riprova.' } });
    }
  }

  // ---------- Esempi pronti ----------
  // Sono usati dall'app NOKK Script (pulsante Esempi), dal Manuale (pulsante Prova)
  // e dai test automatici. Con nascosto: true non compaiono nell'elenco Esempi.
  const ESEMPI = [
    {
      id: 'benvenuto',
      titolo: 'Benvenuto',
      descrizione: 'Un programma di esempio con variabili, liste, cicli e funzioni',
      codice: `# Welcome to NOKK Script!
# Press Esegui (or Ctrl+Invio) to run the program.

make name = "amico"
say "Ciao " + name + "!"

# A list and a loop
make numbers = [3, 7, 2, 10]
make i = 0
make total = 0
while i < length(numbers) {
  total = total + numbers[i]
  i = i + 1
}
say "La somma di " + text(numbers) + " è " + total

# A task
task double(n) {
  give n * 2
}

when total > 20 {
  say "Totale grande: il doppio è " + double(total)
} otherwise {
  say "Totale piccolo: il doppio è " + double(total)
}
`
    },
    {
      id: 'ciao',
      titolo: 'Ciao mondo',
      descrizione: 'Il primo programma: un saluto',
      codice: `# The first program: print a greeting
say "Ciao, mondo!"
`
    },
    {
      id: 'conta',
      titolo: 'Contare fino a 10',
      descrizione: 'Un ciclo finché che conta da 1 a 10',
      codice: `# Count from 1 to 10 with a while loop
make n = 1
while n <= 10 {
  say n
  n = n + 1
}
say "Fine!"
`
    },
    {
      id: 'indovina',
      titolo: 'Indovina il numero',
      descrizione: 'Il computer pensa a un numero da 1 a 10: indovinalo',
      codice: `# Guess the number: the computer picks one from 1 to 10
make segreto = random(1, 10)
make tentativi = 0
make risposta = ""
make scelta = 0

while yes {
  risposta = ask "Indovina il numero da 1 a 10:"
  scelta = number(risposta)
  tentativi = tentativi + 1

  when scelta == segreto {
    say "Bravo! Hai indovinato in " + tentativi + " tentativi."
    stop
  } otherwise when scelta < segreto {
    say "Troppo basso, riprova."
  } otherwise {
    say "Troppo alto, riprova."
  }
}
`
    },
    {
      id: 'tabellina',
      titolo: 'Tabellina del 7',
      descrizione: 'Un ciclo ripeti che scrive la tabellina del 7',
      codice: `# The 7 times table with a loop
make n = 7
make i = 1
loop 10 {
  say n + " x " + i + " = " + (n * i)
  i = i + 1
}
`
    },
    {
      id: 'liste',
      titolo: 'Liste',
      descrizione: 'Creare una lista, aggiungere elementi, leggerli e contarla',
      codice: `# Lists: make, add, read, count
make frutta = ["mela", "banana"]
add frutta, "ciliegia"
add frutta, "kiwi"

say "La lista ha " + length(frutta) + " elementi"
say "Il primo è " + frutta[0]
say "L'ultimo è " + frutta[length(frutta) - 1]

make i = 0
while i < length(frutta) {
  say (i + 1) + ". " + frutta[i]
  i = i + 1
}

frutta[0] = "fragola"
say "Ora il primo è " + frutta[0]
`
    },
    {
      id: 'condizioni',
      titolo: 'Condizioni',
      descrizione: 'when, otherwise, and, or, not',
      codice: `# Conditions: when, otherwise, and, or, not
make età = 15
when età >= 18 {
  say "Sei maggiorenne"
} otherwise {
  say "Sei minorenne"
}

make piove = no
make ombrello = yes
when piove and not ombrello {
  say "Resto a casa"
} otherwise when piove or ombrello {
  say "Esco preparato"
} otherwise {
  say "Esco tranquillo"
}
`
    },
    {
      id: 'funzioni',
      titolo: 'Funzioni',
      descrizione: 'Funzioni con parametri e give, anche ricorsive',
      codice: `# Tasks: parameters and give
task somma(a, b) {
  give a + b
}

task saluta(nome) {
  give "Ciao, " + nome + "!"
}

task fattoriale(n) {
  when n <= 1 {
    give 1
  }
  give n * fattoriale(n - 1)
}

say somma(2, 3)
say saluta("NOKK")
say "5! = " + fattoriale(5)
`
    },
    {
      id: 'media',
      titolo: 'Media dei voti',
      descrizione: 'Una funzione che calcola la media di una lista di numeri',
      codice: `# Compute the average of a list of numbers
task media(numeri) {
  make somma = 0
  make i = 0
  while i < length(numeri) {
    somma = somma + numeri[i]
    i = i + 1
  }
  give somma / length(numeri)
}

make voti = [6, 8, 7, 9, 5]
say "La media è " + media(voti)
`
    },
    {
      id: 'variabili',
      titolo: 'Variabili',
      descrizione: 'Numeri, testi e vero/falso',
      codice: `make nome = "NOKK"
make anno = 2026
make attivo = yes
say nome
say anno
say attivo
anno = anno + 1
say anno`
    },
    {
      id: 'commenti',
      titolo: 'Commenti',
      descrizione: 'I commenti iniziano con # e non vengono eseguiti',
      codice: `# This is a comment: the computer ignores it
say "I commenti non vengono eseguiti" # this is a comment too`
    },
    {
      id: 'op-numeri',
      titolo: 'Operazioni con i numeri',
      descrizione: '+ - * / %',
      codice: `say 7 + 3
say 7 - 3
say 7 * 3
say 7 / 2
say 7 % 3
say 2 + 3 * 4
say (2 + 3) * 4`
    },
    {
      id: 'op-confronti',
      titolo: 'Confronti',
      descrizione: '== != < > <= >=',
      codice: `say 5 == 5
say 5 != 3
say 5 < 3
say 5 > 3
say 5 <= 5
say 5 >= 6`
    },
    {
      id: 'op-logici',
      titolo: 'and, or, not',
      descrizione: 'Operatori logici su vero e falso',
      codice: `say yes and no
say yes or no
say not yes
say 3 > 2 and 1 < 2`
    },
    {
      id: 'numero-testo',
      titolo: 'Numeri e testi',
      descrizione: 'number(), text() e random()',
      codice: `say number("42") + 1
say text(42) + "!"
say "Ho " + 3 + " mele"
say random(1, 6)`
    },
    {
      id: 'se',
      titolo: 'when / otherwise',
      descrizione: 'Scegliere cosa fare in base a una condizione',
      codice: `make voto = 7
when voto >= 6 {
  say "Promosso"
} otherwise {
  say "Bocciato"
}`
    },
    {
      id: 'ripeti',
      titolo: 'loop',
      descrizione: 'Ripetere un blocco un numero fisso di volte',
      codice: `loop 3 {
  say "Ciao!"
}`
    },
    {
      id: 'finche',
      titolo: 'while',
      descrizione: 'Ripetere finché una condizione è vera',
      codice: `make n = 3
while n > 0 {
  say n
  n = n - 1
}
say "Partenza!"`
    },
    {
      id: 'interrompi',
      titolo: 'stop',
      descrizione: 'Uscire subito da un ciclo',
      codice: `make n = 0
while yes {
  n = n + 1
  when n == 4 {
    stop
  }
}
say "Mi sono fermato a " + n`
    },
    {
      id: 'funzione',
      titolo: 'task',
      descrizione: 'Definire e chiamare una funzione',
      codice: `task somma(a, b) {
  give a + b
}
say somma(2, 3)`
    },
    {
      id: 'liste-base',
      titolo: 'Liste: base',
      descrizione: 'Creare una lista, leggerla, aggiungere e contare',
      nascosto: true,
      codice: `make lista = [1, 2, 3]
add lista, 4
say lista
say lista[0]
say length(lista)`
    },
    {
      id: 'scrivi',
      titolo: 'say',
      descrizione: 'Stampare testi, numeri e variabili',
      nascosto: true,
      codice: `make nome = "Lucia"
say "Ciao"
say nome
say "Ciao " + nome
say "Ho " + 3 + " mele"`
    },
    {
      id: 'testi',
      titolo: 'Testi',
      descrizione: 'Concatenazione e lunghezza di un testo',
      nascosto: true,
      codice: `make saluto = "Ciao"
make nome = "NOKK"
say saluto + ", " + nome + "!"
say "La lunghezza di saluto è " + length(saluto)
say "Prima riga\\nSeconda riga"`
    },
    {
      id: 'aggiungi',
      titolo: 'add',
      descrizione: 'Aggiungere elementi a una lista',
      nascosto: true,
      codice: `make frutta = ["mela", "banana"]
add frutta, "ciliegia"
say frutta
say length(frutta)
say frutta[2]
frutta[2] = "arancia"
say frutta[2]`
    },
    {
      id: 'chiedi',
      titolo: 'ask',
      descrizione: 'Fare una domanda e usare la risposta',
      codice: `make nome = ask "Come ti chiami?"
say "Ciao " + nome + "!"`
    }
  ];

  // ---------- Esportazione ----------
  const nokk = {
    LIMITI: LIMITI,
    ErroreNokk: ErroreNokk,
    tokenizza: tokenizza,
    analizza: analizza,
    esegui: esegui,
    inTesto: inTesto,
    ESEMPI: ESEMPI
  };
  NOKK.nokk = nokk;
  if (typeof module !== 'undefined' && module.exports) module.exports = nokk;
})(typeof window !== 'undefined' ? window : globalThis);
