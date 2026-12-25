# NOKK OS

Un mini sistema operativo che gira interamente nel browser. È statico, in italiano, gratuito e non usa server, backend, account o servizi a pagamento.

**Aprilo qui: <https://mrfranz2010.github.io/nokk-os/>**

## Cosa c'è dentro

Questa è la **base** di NOKK OS. Contiene:

- **Scrivania** con sfondo, orologio e icone delle app.
- **Finestre**: apri, chiudi, riduci a icona, ingrandisci, trascina e ridimensiona. Puoi tenere più finestre aperte insieme; quella in primo piano è evidenziata.
- **Barra delle applicazioni** in basso, con le app aperte e il menu **Start** con la ricerca.
- **File**: file manager con cartelle e file salvati nel browser. Crea cartelle, crea file, rinomina, elimina e apri un file di testo nell'editor.
- **Note**: editor di testo con salvataggio (anche con `Ctrl+S` / `Cmd+S`).
- **Calcolatrice**: conti con tastiera o tocchi.
- **Terminale** con i comandi `aiuto`, `ls`, `cd`, `cat`, `mkdir`, `touch`, `rm`, `echo`, `clear`, `data` (e `pwd`).
- **Orologio**: ora e data in grande.
- **Impostazioni**: tema scuro o chiaro, cinque sfondi e un pulsante per reimpostare tutto.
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

## Struttura dei file

```
nokk-os/
├── index.html          pagina unica: scrivania, barra, menu Start, dialoghi
├── css/
│   └── stile.css       tutti gli stili (temi, sfondi, finestre, app, telefono)
├── js/
│   ├── nucleo.js       stato salvato, file system, registro app, impostazioni, dialoghi
│   ├── finestre.js     gestore delle finestre (apri, chiudi, trascina, ridimensiona)
│   ├── applicazioni.js le app integrate: File, Note, Calcolatrice, Terminale, Orologio, Impostazioni
│   └── scrivania.js    icone, orologio, barra delle applicazioni, menu Start, avvio
├── README.md
└── .nojekyll           dice a GitHub Pages di pubblicare i file così come sono
```

Non ci sono framework, dipendenze, build o passaggi di compilazione: sono solo HTML, CSS e JavaScript.

## Dove sono salvati i dati

Tutto resta nel browser, nella memoria locale (`localStorage`, chiave `nokk.stato.v1`). Non viene inviato nulla a nessun server. Se cambi browser o dispositivo, o cancelli i dati del sito, parti da zero. Per ripartire da zero puoi usare **Impostazioni → Reimposta NOKK**.

## Aggiungere una nuova app (per i prossimi pezzi: NOKK Script, NOKK, …)

Il sistema è pensato per ospitare altre app con lo stesso meccanismo di finestre, barra e file. Un'app è un semplice oggetto registrato con `NOKK.registraApp(...)`. Finestra, icona sulla scrivania, voce nel menu Start, pulsante nella barra e salvataggio dello stato sono automatici.

Esempio di app minima:

```js
NOKK.registraApp({
  id: 'mia-app',                       // identificativo unico
  nome: 'Mia App',                     // nome mostrato
  descrizione: 'Cosa fa in breve',     // testo nel menu Start
  icona: 'generica',                   // cartella, nota, calcolatrice, terminale, orologio, impostazioni, generica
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

I dettagli di ogni funzione sono commentati in `js/nucleo.js`.

Per una nuova app: aggiungi un blocco `NOKK.registraApp({...})` in un nuovo file JavaScript (per esempio `js/app-nokk.js`), mettilo prima di `js/scrivania.js` in `index.html` e il gioco è fatto. In alternativa, registra l'app dopo il caricamento: scrivania e menu Start si aggiornano da soli.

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
