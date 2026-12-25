# NOKK OS

Un mini sistema operativo che gira interamente nel browser. È statico, in italiano, gratuito e non usa server, backend, account o servizi a pagamento.

**Aprilo qui: <https://mrfranz2010.github.io/nokk-os/>**

## Cosa c'è dentro

NOKK OS contiene:

- **Scrivania** con sfondo, orologio e icone delle app.
- **Finestre**: apri, chiudi, riduci a icona, ingrandisci, trascina e ridimensiona. Puoi tenere più finestre aperte insieme; quella in primo piano è evidenziata.
- **Barra delle applicazioni** in basso, con le app aperte e il menu **Start** con la ricerca.
- **File**: file manager con cartelle e file salvati nel browser. Crea cartelle, crea file, rinomina, elimina e apri un file di testo nell'editor.
- **Note**: editor di testo con salvataggio (anche con `Ctrl+S` / `Cmd+S`).
- **Calcolatrice**: conti con tastiera o tocchi.
- **Terminale** con i comandi `aiuto`, `ls`, `cd`, `cat`, `mkdir`, `touch`, `rm`, `echo`, `clear`, `data` (e `pwd`).
- **Orologio**: ora e data in grande.
- **Impostazioni**: tema scuro o chiaro, cinque sfondi e un pulsante per reimpostare tutto.
- **NOKK Script**: un piccolo linguaggio di programmazione in italiano, con la sua finestra per scrivere ed eseguire i programmi.
- **Promemoria**: lista di promemoria con testo, data e ora, salvati nel file system; notifica del browser quando arriva l'ora.
- **Convertitore**: conversione di unità (lunghezza, peso, temperatura, tempo, velocità).
- **Calendario**: vista del mese con i giorni, oggi evidenziato e i giorni con eventi segnati; clic su un giorno per aggiungere, modificare o togliere eventi (testo e ora), tutto salvato nel file system (/Calendario/eventi.json); pulsante «Promemoria» su un evento per creare il promemoria nell'app Promemoria.
- **Browser**: apre siti web dentro una finestra di NOKK OS.
- **Manuale**: la guida completa a NOKK Script, dentro NOKK OS, con esempi funzionanti da provare con un tocco.
- **Salvataggio automatico**: finestre aperte, posizioni, misure, cartelle, file e impostazioni vengono salvati e ripristinati quando ricarichi la pagina.

## Come si usa

### Da computer

1. Apri <https://mrfranz2010.github.io/nokk-os/> nel browser.
2. Fai un clic su un'icona della scrivania oppure usa **Start** in basso a sinistra.
3. Trascina una finestra dalla sua barra del titolo. Cambia misura dall'angolo in basso a destra.
4. I pulsanti in alto a destra di ogni finestra la riducono a icona, la ingrandiscono o la chiudono.

### Da telefono

1. Apri lo stesso link nel browser del telefono.
2. Tocca un'icona della scrivania o **Start**.
3. Su schermo stretto le finestre si aprono a tutto schermo, quindi non serve trascinarle. La barra in basso mostra le app aperte: tocca un'app per passare da una finestra all'altra, tocca di nuovo quella attiva per ridurla a icona.
4. Nel menu Start puoi cercare un'app con la tastiera.

Puoi anche aggiungere la pagina alla schermata principale del telefono: funziona come una normale pagina web.
NOKK OS è anche una PWA: con il manifest e il service worker si può installare come app e funziona anche offline per i file già caricati.

## NOKK Script

**NOKK Script** è un piccolo linguaggio di programmazione in italiano. Apri l'app **NOKK Script** dalla scrivania o dal menu Start: trovi già pronto un programma di esempio, premi **Esegui** (o `Ctrl+Invio`) e vedi il risultato nell'area **Output**.

```nokk
# Ciao mondo
  make nome = "amico"
  say "Ciao " + nome + "!"

  loop 3 {
    say "Ciao!"
  }

  task doppio(n) {
  restituisci n * 2
}
scrivi doppio(21)
```

Cosa sa fare:

| Comando | Esempio |
| --- | --- |
| Commenti | `# questo è un commento` |
| Variabili | `variabile nome = 5`, poi `nome = nome + 1` |
| Numeri, testi, booleani | `3.14`, `"ciao"`, `vero`, `falso` |
| Liste | `variabile lista = [1, 2, 3]`, `lista[0]`, `aggiungi lista, 4`, `lunghezza(lista)` |
| Stampare | `scrivi "Ciao"`, `scrivi nome` |
| Operazioni | `+ - * / %`, confronti `== != < > <= >=`, `e`, `o`, `non` (il `+` unisce anche i testi) |
| Condizioni | `se condizione { ... } altrimenti { ... }` (anche `altrimenti se`) |
| Cicli | `ripeti 10 { ... }`, `finché condizione { ... }`, `interrompi` |
| Funzioni | `funzione somma(a, b) { restituisci a + b }`, poi `somma(2, 3)` |
| Input | `chiedi "Come ti chiami?"`: casella dedicata sotto l'output, la pagina non si blocca |
| Funzioni già pronte | `lunghezza`, `numero`, `testo`, `casuale(min, max)` |

- **Errori chiari**: se qualcosa non va, l'output mostra in rosso il messaggio in italiano con la riga e il pezzo di codice, per esempio `Riga 4: variabile "x" non definita`. Non compaiono mai errori JavaScript.
- **Niente cicli infiniti**: un programma viene fermato dopo 100.000 passi o 2 secondi (con un messaggio chiaro) e puoi sempre fermarlo tu con **■ Ferma**. Il tempo di attesa di `chiedi` non conta.
- **Pulsanti della finestra**: **Esegui** (`Ctrl+Invio`), **Ferma**, **Nuovo**, **Apri**, **Salva** (`Ctrl+S`), **Esempi**. C'è anche **Pulisci** per svuotare l'output.
- **File `.nokk`**: i programmi si salvano nel file system di NOKK OS, nella cartella `/Script` (all'inizio c'è già `ciao.nokk`), e si aprono dal File manager o dal pulsante **Apri**. Come gli altri file, restano nel browser.
- Da telefono editor e output stanno uno sopra l'altro.

### Manuale

L'app **Manuale** è la guida completa, tutta in italiano, dentro NOKK OS: indice delle sezioni e dei comandi, sezione **Primi passi** (Ciao mondo, Contare fino a 10, Indovina il numero), sezione **Riferimento** con tutti i comandi e sezione **Errori e limiti**. Ogni voce ha un esempio funzionante e il pulsante **▶ Prova**: l'esempio si carica nella finestra NOKK Script e parte subito. Per «Indovina il numero» e «chiedi» rispondi nella casella che compare sotto l'output.

## Struttura dei file

```
nokk-os/
├── index.html          pagina unica: scrivania, barra, menu Start, dialoghi
├── css/
│   ├── style.css       tutti gli stili (temi, sfondi, finestre, app, telefono)
│   └── nokk-script.css stili di NOKK Script e del Manuale
├── js/
│   ├── core.js         stato salvato, file system, registro app, impostazioni, dialoghi
│   ├── windows.js      gestore delle finestre (apri, chiudi, trascina, ridimensiona)
│   ├── nokk.js         NOKK Script: tokenizzatore, analizzatore, interprete ed esempi
│   ├── apps.js         le app integrate: File, Note, Calcolatrice, Terminale, Orologio, Impostazioni, Browser, Promemoria, Convertitore, Calendario
│   ├── app-nokk-script.js  l'app NOKK Script (editor, output, salva/apri, chiedi, esempi)
│   ├── manual.js       l'app Manuale (guida a NOKK Script con esempi «Prova»)
│   └── desktop.js      icone, orologio, barra delle applicazioni, menu Start, avvio
├── tests/
│   ├── index.html      pagina di prova: esegue tutti i test nel browser
│   └── nokk.test.js    test automatici (funzionano in Node e nel browser)
├── README.md
└── .nojekyll           dice a GitHub Pages di pubblicare i file così come sono
```

Non ci sono framework, dipendenze, build o passaggi di compilazione: sono solo HTML, CSS e JavaScript.

## Dove sono salvati i dati

Tutto resta nel browser, nella memoria locale (`localStorage`, chiave `nokk.stato.v1`). Non viene inviato nulla a nessun server. Se cambi browser o dispositivo, o cancelli i dati del sito, parti da zero. Per ripartire da zero puoi usare **Impostazioni → Reimposta NOKK**.

## Aggiungere una nuova app (per i prossimi pezzi: NOKK, …)

Il sistema è pensato per ospitare altre app con lo stesso meccanismo di finestre, barra e file. Un'app è un semplice oggetto registrato con `NOKK.registraApp(...)`. Finestra, icona sulla scrivania, voce nel menu Start, pulsante nella barra e salvataggio dello stato sono automatici.

Esempio di app minima:

```js
NOKK.registraApp({
  id: 'mia-app',                       // identificativo unico
  nome: 'Mia App',                     // nome mostrato
  descrizione: 'Cosa fa in breve',     // testo nel menu Start
  icona: 'generica',                   // cartella, nota, calcolatrice, terminale, orologio, impostazioni, codice, libro, generica
  colore: 'linear-gradient(135deg,#7c5cff,#22d3ee)',
  larghezza: 560,                      // misura iniziale della finestra
  altezza: 420,

  // win.contenuto è l'elemento dove costruire l'interfaccia.
  // win.stato è un oggetto libero: viene salvato e ripristinato da solo.
  // parametri contiene ciò che arriva da NOKK.apriApp(id, parametri).
  avvia(win, parametri) {
    win.stato.testo = win.stato.testo || '';
    win.contenuto.innerHTML = '<div class="app" style="padding:16px"><textarea class="note-area"></textarea></div>';
    const area = win.contenuto.querySelector('textarea');
    area.value = win.stato.testo;
    area.addEventListener('input', () => {
      win.stato.testo = area.value;
      NOKK.salvaStato();
    });
  }
});
```

Per usare i file del sistema:

- `NOKK.fs.elenca('/Documenti')` elenca una cartella.
- `NOKK.fs.leggi(percorso)` legge un file di testo.
- `NOKK.fs.scrivi(percorso, testo)` salva un file esistente.
- `NOKK.fs.creaFile(percorso, testo)` e `NOKK.fs.creaCartella(percorso)` creano.
- `NOKK.fs.rinomina(vecchio, nuovo)` e `NOKK.fs.elimina(percorso)` spostano ed eliminano.
- `NOKK.apriApp('id-app', { ... })` apre una finestra.
- `NOKK.apriFile('/Documenti/benvenuto.txt')` apre un file con l'app giusta.
- `NOKK.associaEstensione('nokk', 'mia-app')` fa aprire i file `.nokk` con la tua app.

I dettagli di ogni funzione sono commentati in `js/core.js`.

Per una nuova app: aggiungi un blocco `NOKK.registraApp({...})` in un nuovo file JavaScript (per esempio `js/app-nokk.js`), mettilo prima di `js/desktop.js` in `index.html` e il gioco è fatto. In alternativa, registra l'app dopo il caricamento: scrivania e menu Start si aggiornano da soli.

## Test automatici

I test coprono i casi principali: variabili, `se`, `ripeti`, `finché`, funzioni (anche ricorsive), liste, operatori, `chiedi`, errori con la riga, ciclo infinito fermato (limite di passi e di tempo), pulsante Ferma e tutti gli esempi pronti, compresi quelli usati dal Manuale.

- **Nel browser**: apri <https://mrfranz2010.github.io/nokk-os/tests/index.html> e vedi l'esito di tutti i test.
- **Da riga di comando** (serve Node.js, nessuna dipendenza da installare):

```bash
node tests/nokk.test.js
```

L'ultima riga riporta quanti test sono riusciti, per esempio `NOKK Script — test: 64 riusciti, 0 falliti su 64`.

## Provarle in locale

Apri `index.html` con un doppio clic. In alternativa, dalla cartella del progetto:

```bash
python3 -m http.server 8000
```

Poi vai su <http://localhost:8000>.

## Pubblicazione

Il sito è pubblicato con GitHub Pages dal ramo `main`, cartella principale:

<https://mrfranz2010.github.io/nokk-os/>

## Tecnologie

HTML, CSS e JavaScript puri. Nessun framework, nessuna libreria, nessuna build.


## Pezzo 3 — Personalizzazione e Browser

- Tema flat: via gradienti, ombre, vetro e angoli troppo tondi. Colori piatti, bordi netti.
- App Browser: finestra con barra dell'indirizzo, indietro, avanti, ricarica e preferiti. I siti che bloccano l'integrazione mostrano un messaggio con «Apri in una nuova scheda».
- Sfondo personalizzabile: preset, immagine dal dispositivo, colore pieno, gradiente semplice.
- Impostazioni estese: colore accento, angoli, dimensione icone, dimensione testo, animazioni, formato orologio (24h/12h, secondi, data), ordine icone.
- Tutto salvato in locale e ripristinato al riavvio.
