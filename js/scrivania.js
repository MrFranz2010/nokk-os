/* ==========================================================================
   NOKK OS — scrivania, barra delle applicazioni, menu Start e avvio
   ========================================================================== */
(function () {
  'use strict';

  const NOKK = window.NOKK;

  const el = {};
  let menuAperto = false;

  function prendiRiferimenti() {
    el.icone = document.getElementById('icone-scrivania');
    el.oraScrivania = document.getElementById('ora-scrivania');
    el.dataScrivania = document.getElementById('data-scrivania');
    el.bottoneStart = document.getElementById('bottone-start');
    el.appAperte = document.getElementById('app-aperte');
    el.bottoneTema = document.getElementById('bottone-tema');
    el.oraBara = document.getElementById('ora-barra');
    el.dataBara = document.getElementById('data-barra');
    el.menu = document.getElementById('menu-start');
    el.ricerca = document.getElementById('ricerca-start');
    el.elencoStart = document.getElementById('elenco-app-start');
    el.vuotoStart = document.getElementById('vuoto-start');
  }

  // ---------- Icone della scrivania ----------
  function disegnaIconeScrivania() {
    let apps = NOKK.elencoApp().filter(app => !app.nascosta);
    const ordine = NOKK.stato.impostazioni.ordineIcone;
    if (Array.isArray(ordine)) {
      const mappa = new Map(apps.map(a => [a.id, a]));
      const ordinati = [];
      ordine.forEach(id => { if (mappa.has(id)) { ordinati.push(mappa.get(id)); mappa.delete(id); } });
      mappa.forEach(a => ordinati.push(a));
      apps = ordinati;
    }
    el.icone.innerHTML = apps.map(app =>
      '<button type="button" class="icona-scrivania" data-app="' + NOKK.esc(app.id) + '" title="Apri ' + NOKK.esc(app.nome) + '">' +
        '<span class="tile-app" style="--colore-app:' + app.colore + '">' + NOKK.svg(app.icona) + '</span>' +
        '<span class="nome-app">' + NOKK.esc(app.nome) + '</span>' +
      '</button>'
    ).join('');
  }

  // ---------- Barra delle applicazioni ----------
  NOKK.aggiornaBarraApplicazioni = function () {
    const finestre = NOKK.finestre();
    const attiva = NOKK.finestraAttiva();

    el.appAperte.innerHTML = finestre.map(f => {
      const app = NOKK.app(f.app) || { icona: 'generica', colore: '', nome: f.app };
      let classe = 'app-aperta';
      if (f.minimizzata) classe += ' ridotta';
      else if (f === attiva) classe += ' attiva';
      return '<button type="button" class="' + classe + '" data-finestra="' + NOKK.esc(f.id) + '" title="' + NOKK.esc(f.titolo) + '">' +
        '<span class="icona-app-aperta" style="--colore-app:' + app.colore + '">' + NOKK.svg(app.icona) + '</span>' +
        '<span class="titolo-app-aperta">' + NOKK.esc(f.titolo) + '</span>' +
      '</button>';
    }).join('');
  };

  // ---------- Menu Start ----------
  function disegnaElencoStart(filtro) {
    const q = String(filtro || '').trim().toLowerCase();
    const app = NOKK.elencoApp().filter(a => {
      if (a.nascosta) return false;
      if (!q) return true;
      return a.nome.toLowerCase().includes(q) || String(a.descrizione || '').toLowerCase().includes(q);
    });

    el.elencoStart.innerHTML = app.map(a =>
      '<li><button type="button" class="voce-start" data-app="' + NOKK.esc(a.id) + '">' +
        '<span class="tile-app piccola" style="--colore-app:' + a.colore + '">' + NOKK.svg(a.icona) + '</span>' +
        '<span class="testo-voce-start"><strong>' + NOKK.esc(a.nome) + '</strong><small>' + NOKK.esc(a.descrizione || '') + '</small></span>' +
      '</button></li>'
    ).join('');
    el.vuotoStart.hidden = app.length > 0;
  }

  function apriMenu() {
    menuAperto = true;
    el.menu.hidden = false;
    el.bottoneStart.setAttribute('aria-expanded', 'true');
    el.ricerca.value = '';
    disegnaElencoStart('');
    requestAnimationFrame(() => el.ricerca.focus());
  }

  function chiudiMenu(riportaFuoco) {
    if (!menuAperto) return;
    menuAperto = false;
    el.menu.hidden = true;
    el.bottoneStart.setAttribute('aria-expanded', 'false');
    if (riportaFuoco) el.bottoneStart.focus();
  }

  function apriDaMenu(appId) {
    chiudiMenu(false);
    NOKK.apriApp(appId);
  }

  // ---------- Orologi (scrivania e barra) ----------
  function formatoOra(opzioni) {
    const imp = NOKK.stato.impostazioni;
    const opts = Object.assign({}, opzioni);
    opts.hour12 = !imp.orologio24h;
    if (imp.orologioSecondi) opts.second = '2-digit';
    return opts;
  }

  function aggiornaOrologi() {
    const adesso = new Date();
    const imp = NOKK.stato.impostazioni;
    el.oraBara.textContent = adesso.toLocaleTimeString('it-IT', formatoOra({ hour: '2-digit', minute: '2-digit' }));
    if (imp.orologioData) {
      el.dataBara.textContent = adesso.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
      el.dataBara.style.display = '';
    } else {
      el.dataBara.style.display = 'none';
    }

    const ora = adesso.toLocaleTimeString('it-IT', formatoOra({ hour: '2-digit', minute: '2-digit' }));
    const data = adesso.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    el.oraScrivania.textContent = ora;
    el.dataScrivania.textContent = data.charAt(0).toUpperCase() + data.slice(1);
    if (!imp.orologioData) el.dataScrivania.style.display = 'none';
    else el.dataScrivania.style.display = '';
  }

  function aggiornaBottoneTema() {
    const chiaro = NOKK.stato.impostazioni.tema === 'chiaro';
    el.bottoneTema.title = chiaro ? 'Passa al tema scuro' : 'Passa al tema chiaro';
    el.bottoneTema.setAttribute('aria-label', el.bottoneTema.title);
    el.bottoneTema.setAttribute('aria-pressed', String(chiaro));
  }

  // ---------- Avvio ----------
  function avvia() {
    prendiRiferimenti();

    NOKK.applicaImpostazioni();

    // Icone della barra e icone della scrivania
    el.bottoneTema.querySelector('.icona-sole').innerHTML = NOKK.svg('sole');
    el.bottoneTema.querySelector('.icona-luna').innerHTML = NOKK.svg('luna');
    document.querySelector('.icona-ricerca').innerHTML = NOKK.svg('ricerca');

    disegnaIconeScrivania();
    disegnaElencoStart('');
    aggiornaBottoneTema();
    NOKK.ripristinaFinestre();
    NOKK.aggiornaBarraApplicazioni();

    // Icone della scrivania: un clic apre l'app
    el.icone.addEventListener('click', (ev) => {
      const icona = ev.target.closest('.icona-scrivania');
      if (icona) NOKK.apriApp(icona.dataset.app);
    });

    // App aperte nella barra: riapre, porta in primo piano o riduce a icona
    el.appAperte.addEventListener('click', (ev) => {
      const bottone = ev.target.closest('.app-aperta');
      if (!bottone) return;
      NOKK.mostraFinestra(NOKK.finestraDaId(bottone.dataset.finestra));
    });

    // Menu Start
    el.bottoneStart.addEventListener('click', () => {
      if (menuAperto) chiudiMenu(false);
      else apriMenu();
    });

    el.ricerca.addEventListener('input', () => disegnaElencoStart(el.ricerca.value));

    el.ricerca.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        const prima = el.elencoStart.querySelector('.voce-start');
        if (prima) apriDaMenu(prima.dataset.app);
      } else if (ev.key === 'ArrowDown') {
        const prima = el.elencoStart.querySelector('.voce-start');
        if (prima) { ev.preventDefault(); prima.focus(); }
      }
    });

    el.menu.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); chiudiMenu(true); }
    });

    el.elencoStart.addEventListener('click', (ev) => {
      const voce = ev.target.closest('.voce-start');
      if (voce) apriDaMenu(voce.dataset.app);
    });

    // Un clic fuori dal menu Start lo chiude
    document.addEventListener('pointerdown', (ev) => {
      if (!menuAperto) return;
      if (el.menu.contains(ev.target) || el.bottoneStart.contains(ev.target)) return;
      chiudiMenu(false);
    });

    // Pulsante del tema nella barra
    el.bottoneTema.addEventListener('click', () => {
      NOKK.imposta({ tema: NOKK.stato.impostazioni.tema === 'chiaro' ? 'scuro' : 'chiaro' });
    });

    NOKK.eventi.addEventListener('impostazioni-cambiate', aggiornaBottoneTema);
    NOKK.eventi.addEventListener('impostazioni-cambiate', aggiornaOrologi);

    // Se in seguito viene registrata una nuova app, aggiorna scrivania e menu Start
    NOKK.eventi.addEventListener('app-registrata', () => {
      disegnaIconeScrivania();
      disegnaElencoStart(el.ricerca.value);
    });
    NOKK.eventi.addEventListener('impostazioni-cambiate', disegnaIconeScrivania);

    // Orologi
    aggiornaOrologi();
    setInterval(aggiornaOrologi, 1000);

    // Ridimensionamento della pagina: rimette le finestre dentro lo schermo
    let timerResize = null;
    window.addEventListener('resize', () => {
      clearTimeout(timerResize);
      timerResize = setTimeout(() => NOKK.ridimensionaSchermo(), 80);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
  else avvia();
})();
