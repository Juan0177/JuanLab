// tools.html: calcolatore della build. Modalita "Semplice" (statistiche dalla schermata) e "Avanzato" (i 5 manufatti).
// Dati di personaggi, armi e set in assets/data/build-calc.json (genshin-db, testi italiani, livello 90).
(function () {
  // ---- Schede Semplice / Avanzato ----
  const tabs = Array.from(document.querySelectorAll('.bg-tabs [role="tab"]'));
  // Le due schede sono due modalita dello stesso calcolatore: cambia solo il passo 4.
  let setMode = null;
  let pendingMode = 'semplice';
  function selectTab(tab) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    const m = tab.id === 'tab-avanzato' ? 'avanzato' : 'semplice';
    if (setMode) setMode(m); else pendingMode = m;
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      selectTab(next);
    });
  });

  const form = document.getElementById('quick-calc');
  const out = document.getElementById('quick-out');
  if (!form || !out) return;

  const fmt = (n, d = 1) => n.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // Accetta "1.618", "1618", "56,1" e "56.1"
  const num = (v) => {
    let s = String(v || '').trim().replace(/\s|%/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
    return Math.max(0, parseFloat(s.replace(',', '.')) || 0);
  };

  // Icone delle statistiche (SVG in linea, colore del testo)
  const SVG = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="bg-ico">${p}</svg>`;
  const STAT_BASE = new URL('assets/img/calc/stats/', document.baseURI).href;
  const STAT_IMG = (n) => `<i class="bg-ico bg-sico" style="--src:url('${STAT_BASE}${n}.webp')" aria-hidden="true"></i>`;
  const ICON = {
    cr: STAT_IMG('critrate'),
    cd: STAT_IMG('critdmg'),
    atk: STAT_IMG('atk_base'),
    hp: STAT_IMG('hp_base'),
    def: STAT_IMG('def_base'),
    atkp: STAT_IMG('atk'),
    hpp: STAT_IMG('hp'),
    defp: STAT_IMG('def'),
    em: STAT_IMG('em'),
    er: STAT_IMG('er'),
    heal: STAT_IMG('healing'),
    char: SVG('<circle cx="12" cy="8" r="4.5" fill="currentColor"/><path d="M3.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7z" fill="currentColor"/>'),
    weapon: SVG('<path d="M20.5 2.5l1 1-11 11-1-1zM6.5 12.5l5 5-1.5 1.5-1.8-1.8L4.5 21 3 19.5l3.8-3.7-1.8-1.8z" fill="currentColor"/>'),
    set: SVG('<path d="M12 2c2.5 3 2.5 5.5 0 8-2.5-2.5-2.5-5 0-8zM4 9c3.8-.3 6 1 7 4-3.8.6-6-.8-7-4zm16 0c-1 3.2-3.2 4.6-7 4 1-3 3.2-4.3 7-4zM11 14h2v8h-2z" fill="currentColor"/>'),
    style: SVG('<path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor"/>'),
    moon: SVG('<path d="M15.5 3.5A9 9 0 1020.5 15 7 7 0 0115.5 3.5z" fill="currentColor"/>'),
    star: SVG('<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z" fill="currentColor"/>'),
    sword: SVG('<path d="M19 3h2v2L9 17l-2-2zM5.5 14.5l4 4-1.4 1.4-1.3-1.3L4 21.4 2.6 20l2.8-2.8-1.3-1.3z" fill="currentColor"/>'),
    pcs: SVG('<rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor"/><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor"/><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" opacity=".45"/>'),
    screen: SVG('<rect x="2.5" y="4" width="19" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 21h8M12 17v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    plus: SVG('<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'),
    phys: STAT_IMG('physical'),
    dmg: SVG('<path d="M12 2l2.2 6.3L21 9l-5 4.6L17.4 21 12 17.3 6.6 21 8 13.6 3 9l6.8-.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
    res: SVG('<path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 12h8" stroke="currentColor" stroke-width="2"/>'),
    chevron: SVG('<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
    edit: SVG('<path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13.5 6.5l4 4" stroke="currentColor" stroke-width="2"/>'),
    circlet: '<img src="assets/img/guides/build/slot-circlet.webp" alt="" width="96" height="96" class="bg-ico-img" />',
  };
  const elImg = (el) => (el ? `<img src="assets/img/elements/${el}.webp" alt="" width="64" height="64" class="bg-ico-img" />` : '');

  const STAT_NAME = {
    cr: 'Tasso di CRIT', cd: 'DAN da CRIT', atkp: 'ATT', hpp: 'PS', defp: 'DIF', em: 'Maestria elementale', er: 'Ricarica di energia',
    heal: 'Bonus di guarigione', phys: 'Bonus DAN fisici', pyro: 'Bonus DAN da Pyro', hydro: 'Bonus DAN da Hydro', dendro: 'Bonus DAN da Dendro',
    electro: 'Bonus DAN da Electro', anemo: 'Bonus DAN da Anemo', cryo: 'Bonus DAN da Cryo', geo: 'Bonus DAN da Geo',
  };
  const STAT_ICON = { cr: 'cr', cd: 'cd', atkp: 'atkp', hpp: 'hpp', defp: 'defp', em: 'em', er: 'er', heal: 'heal' };
  const statText = (s) => (s ? `${STAT_NAME[s[0]] || s[0]} ${s[0] === 'em' ? fmt(s[1], 0) : `${fmt(s[1])}%`}` : 'nessuna');

  const STYLES = [
    { k: 'diretto', n: 'Danno diretto', icon: ICON.sword, em: false },
    { k: 'stellar', n: 'Stellare', sub: 'Astroconduzione<br>Turbinio astrale', icon: ICON.star, em: true },
    { k: 'lunar', n: 'Lunare', sub: 'reazioni lunari', icon: ICON.moon, em: true },
    { k: 'amp', n: 'Vaporizzazione / Fusione', icon: elImg('Pyro') + elImg('Hydro'), em: true },
    { k: 'freeze', n: 'Congelamento', icon: elImg('Cryo') + elImg('Hydro'), em: false },
  ];
  const SCALES = { atk: ['ATT', 'atk'], hp: ['PS', 'hp'], def: ['DIF', 'def'], em: ['Maestria', 'em'] };
  // CV della build come su Akasha (akasha.cv): conta anche la principale della Corona se e' Tasso o DAN da CRIT
  // (2 x 31,1 o 62,2 = 62,2), quindi le fasce sono quelle di prima (sole secondarie) + 60
  const BUILD_TIERS = [[270, 'end game', 't5'], [240, 'ottima', 't4'], [210, 'buona', 't3'], [180, 'discreta', 't2'], [0, 'da migliorare', 't1']];
  // CV di un pezzo: Akasha mostra solo le secondarie, ma nel giudizio una Corona CRIT vale 7,77 in piu
  // (non puo avere tra le secondarie la statistica della principale)
  const CRIT_CIRCLET_CV = 7.77;
  const CORONA_MAIN_CV = 62.2;

  // ---- Selettore con icone e ricerca ----
  const openPickers = new Set();
  document.addEventListener('click', (e) => {
    openPickers.forEach((p) => { if (!p.root.contains(e.target)) p.close(); });
  });
  function Picker(root, { placeholder, render, onPick, rarity, element }) {
    root.innerHTML = `
      <button type="button" class="bg-pick-btn" aria-haspopup="listbox" aria-expanded="false"></button>
      <div class="bg-pick-pop" hidden>
        <input type="search" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" />
        ${rarity ? '<div class="bg-pick-rar" role="radiogroup" aria-label="Filtra per rarit&agrave;"></div>' : ''}
        ${element ? '<div class="bg-pick-rar bg-pick-el" role="radiogroup" aria-label="Filtra per elemento"></div>' : ''}
        <ul role="listbox"></ul>
      </div>`;
    const btn = root.querySelector('.bg-pick-btn');
    const pop = root.querySelector('.bg-pick-pop');
    const search = pop.querySelector('input');
    const list = pop.querySelector('ul');
    const rarBox = pop.querySelector('.bg-pick-rar:not(.bg-pick-el)');
    const elBox = pop.querySelector('.bg-pick-el');
    const api = { root, items: [], value: null, rar: 0, el: '' };
    const ELEMENTS = ['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo'];
    function drawElements() {
      if (!elBox) return;
      elBox.innerHTML = [''].concat(ELEMENTS).map((e) => `<button type="button" role="radio" data-el="${e}" aria-checked="${api.el === e}" ${e ? `title="${e}" aria-label="${e}"` : ''}>${e ? `<img src="assets/img/elements/${e}.webp" alt="" width="64" height="64" />` : 'Tutti'}</button>`).join('');
    }
    function drawRarity() {
      if (!rarBox) return;
      const levels = [...new Set(api.items.map((it) => it.r).filter(Boolean))].sort((a, b) => b - a);
      if (api.rar && !levels.includes(api.rar)) api.rar = 0;
      rarBox.innerHTML = [0].concat(levels).map((r) => `<button type="button" role="radio" data-r="${r}" aria-checked="${api.rar === r}">${r ? `${r}&#9733;` : 'Tutte'}</button>`).join('');
    }
    function draw() {
      const q = search.value.trim().toLowerCase();
      const items = api.items.filter((it) => (!q || it.n.toLowerCase().includes(q)) && (!api.rar || !it.r || it.r === api.rar) && (!api.el || it.el === api.el));
      let last = null;
      list.innerHTML = items.slice(0, 160).map((it) => {
        const r = render(it);
        const head = rarity && it.r && it.r !== last ? `<li class="bg-pick-group" role="presentation">${'&#9733;'.repeat(it.r)}</li>` : '';
        if (it.r) last = it.r;
        return `${head}<li><button type="button" role="option" data-i="${api.items.indexOf(it)}" aria-selected="${it === api.value}">${r.icon}<span>${esc(r.name)}${r.meta ? `<small>${r.meta}</small>` : ''}</span></button></li>`;
      }).join('') || '<li class="bg-pick-empty">Nessun risultato</li>';
    }
    function paint() {
      const r = api.value ? render(api.value) : { icon: '', name: '—', meta: '' };
      const meta = 'btnMeta' in r ? r.btnMeta : r.meta; // il pulsante puo' mostrare meno del menu
      btn.innerHTML = `${r.icon}<span>${esc(r.name)}${meta ? `<small>${meta}</small>` : ''}</span>${ICON.chevron}`;
    }
    api.open = () => {
      if (btn.disabled) return;
      openPickers.forEach((p) => p !== api && p.close());
      pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); openPickers.add(api);
      search.value = ''; drawRarity(); drawElements(); draw(); search.focus();
    };
    api.close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); openPickers.delete(api); };
    api.set = (it, silent) => { api.value = it; paint(); if (!silent) onPick(it); };
    api.setItems = (items) => { api.items = items; if (!items.includes(api.value)) api.value = items[0] || null; paint(); };
    api.disable = (off) => { btn.disabled = off; root.classList.toggle('is-off', off); if (off) api.close(); };
    btn.addEventListener('click', () => (pop.hidden ? api.open() : api.close()));
    if (elBox) elBox.addEventListener('click', (e) => {
      e.stopPropagation(); // i pulsanti vengono ridisegnati: il clic non deve chiudere il menu
      const b = e.target.closest('button[data-el]');
      if (!b) return;
      api.el = b.dataset.el; drawElements(); draw(); search.focus();
    });
    if (rarBox) rarBox.addEventListener('click', (e) => {
      e.stopPropagation(); // i pulsanti vengono ridisegnati: il clic non deve chiudere il menu
      const b = e.target.closest('button[data-r]');
      if (!b) return;
      api.rar = +b.dataset.r; drawRarity(); draw(); search.focus();
    });
    search.addEventListener('input', draw);
    search.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); const f = list.querySelector('button'); if (f) f.focus(); }
      if (e.key === 'Escape') { api.close(); btn.focus(); }
      if (e.key === 'Enter') { e.preventDefault(); const f = list.querySelector('button'); if (f) f.click(); }
    });
    list.addEventListener('keydown', (e) => {
      const opts = Array.from(list.querySelectorAll('button'));
      const i = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i < opts.length - 1) { e.preventDefault(); opts[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? opts[i - 1] : search).focus(); }
      if (e.key === 'Escape') { api.close(); btn.focus(); }
    });
    list.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (!b) return;
      api.set(api.items[+b.dataset.i]);
      api.close(); btn.focus();
    });
    return api;
  }

  Promise.all([
    fetch('assets/data/build-calc.json').then((r) => r.json()),
    fetch('assets/data/character-builds.json').then((r) => (r.ok ? r.json() : { personaggi: [] })).catch(() => ({ personaggi: [] })),
  ])
    .then(([data, builds]) => init(data, builds))
    .catch(() => { form.innerHTML = '<p class="bg-warn">Non riesco a caricare i dati del calcolatore. Ricarica la pagina.</p>'; });

  // Codici delle statistiche usati nelle schede dei personaggi
  const CODE = {
    atkp: ['ATT%', 'atkp'], hpp: ['PS%', 'hpp'], defp: ['DIF%', 'defp'], em: ['Maestria', 'em'], er: ['Ricarica', 'er'],
    cr: ['Tasso di CRIT', 'cr'], cd: ['DAN da CRIT', 'cd'], heal: ['Bonus di guarigione', 'heal'], dmg: ['Bonus DAN elementale', 'dmg'], phys: ['Bonus DAN fisici', 'phys'],
  };
  const ROLE = { dps: 'DPS', subdps: 'Sub-DPS', support: 'Supporto', healer: 'Guaritore', shield: 'Scudo' };

  function init(DATA, BUILDS) {
    const GUIDE = {};
    (BUILDS.personaggi || []).forEach((b) => { GUIDE[b.id] = b; });
    const NONE_SET = { n: 'Nessun set', i: null };
    const SETS = [NONE_SET].concat(DATA.sets);
    const byName = (list, n) => list.find((x) => x.n === n);
    const state = {
      char: byName(DATA.chars, 'Mavuika') || DATA.chars[0],
      weapon: null, set1: byName(SETS, 'Codice d’ossidiana') || byName(SETS, "Codice d'ossidiana") || SETS[1], pcs: 4, set2: NONE_SET,
      style: 'amp', styleUser: 'amp', corona: 'cd', sands: 'em', goblet: 'dmg', scale: null, reso: true,
    };

    const step = (n, title, body, extra = '') => `<section class="bg-qstep" id="q-step${n}"><h4 class="bg-qstep-title"><span>${n}</span>${title}${extra}</h4>${body}</section>`;
    const uidBox = `
      <section class="bg-qstep bg-uid-box" id="q-uid-box">
        <h4 class="bg-qstep-title"><span>${ICON.screen}</span>Importa dalla vetrina <small class="bg-qstep-note">facoltativo: compila tutto da solo</small></h4>
        <div class="bg-uid-row">
          <div class="bg-field bg-uid-src"><span class="bg-label">Fonte</span>
            <div class="bg-seg bg-seg-lg" role="radiogroup" aria-label="Da dove importare">
              <button type="button" role="radio" data-uid-src="enka" aria-checked="true"><span>Enka<small>vetrina attuale</small></span></button>
              <button type="button" role="radio" data-uid-src="akasha" aria-checked="false"><span>Akasha<small>build salvate</small></span></button>
            </div>
          </div>
          <label class="bg-stat bg-uid-field"><span>UID del giocatore</span><input type="text" id="q-uid" inputmode="numeric" autocomplete="off" placeholder="es. 713793020" maxlength="10" /></label>
          <button type="button" id="q-uid-go" class="bg-uid-btn">Cerca</button>
        </div>
        <p class="bg-uid-status" id="q-uid-status" aria-live="polite"></p>
        <div class="bg-uid-chars" id="q-uid-chars"></div>
        <div class="bg-uid-builds" id="q-uid-builds"></div>
      </section>`;
    form.innerHTML = uidBox + [
      step(1, 'Personaggio e arma', `
        <div class="bg-q-row bg-q-2">
          <div class="bg-field"><span class="bg-label">${ICON.char}Personaggio</span><div class="bg-pick" id="pick-char"></div></div>
          <div class="bg-field"><span class="bg-label">${ICON.weapon}Arma</span><div class="bg-pick" id="pick-weapon"></div></div>
        </div>`),
      step(2, 'Manufatti', `
        <div class="bg-q-row bg-q-set">
          <div class="bg-field"><span class="bg-label">${ICON.set}Set</span><div class="bg-pick" id="pick-set1"></div></div>
          <div class="bg-field bg-field-pcs"><span class="bg-label">${ICON.pcs}Pezzi</span>
            <div class="bg-seg bg-seg-lg" role="radiogroup" aria-label="Pezzi del primo set">
              <button type="button" role="radio" data-q-pcs="2">2pz</button>
              <button type="button" role="radio" data-q-pcs="4">4pz</button>
            </div>
          </div>
          <div class="bg-field"><span class="bg-label">${ICON.set}Secondo set <small class="bg-set2-note"></small></span><div class="bg-pick" id="pick-set2"></div></div>
        </div>
        <div class="bg-set-info" id="q-setinfo"></div>
        <div class="bg-q-row bg-q-3" id="q-mains"></div>`),
      step(3, 'Stile di gioco', `
        <div class="bg-styles" role="radiogroup" aria-label="Stile di gioco">
          ${STYLES.map((x) => `<button type="button" role="radio" data-q-style="${x.k}"><span class="bg-style-ico">${x.icon}</span><span>${x.n}${x.sub ? `<small>${x.sub}</small>` : ''}</span></button>`).join('')}
        </div>
        <label class="bg-check" id="q-reso"><input type="checkbox" checked /> ${elImg('Cryo')} Risonanza Cryo in squadra (+15% Tasso di CRIT contro nemici congelati o con Cryo)</label>`),
      step(4, '<b id="q-step4-title" class="bg-qstep-name">Statistiche del personaggio</b>', `
        <div class="bg-seg bg-seg-lg bg-mode" role="radiogroup" aria-label="Come inserire le statistiche">
          <button type="button" role="radio" data-q-mode="semplice">${ICON.screen}<span>Dalla schermata<small>le statistiche finali del personaggio</small></span></button>
          <button type="button" role="radio" data-q-mode="avanzato"><img src="assets/img/guides/build/slot-flower.webp" alt="" width="96" height="96" class="bg-ico-img" /><span>Dai 5 manufatti<small>le secondarie di ogni pezzo</small></span></button>
        </div>
        <div id="q-screen"><div class="bg-q-stats" id="q-stats"></div></div>
        <div id="q-pieces" hidden>
          <div class="bg-chips bg-pieces-tools">
            <button type="button" data-q-clear class="is-ghost">Svuota i pezzi</button>
          </div>
          <p class="bg-relic-legend" id="q-relic-legend" hidden></p>
          <div class="bg-pieces-nav" id="q-pieces-nav" hidden>
            <button type="button" data-pn="-1" aria-label="Pezzo precedente">&lsaquo;</button>
            <span aria-live="polite"></span>
            <button type="button" data-pn="1" aria-label="Pezzo successivo">&rsaquo;</button>
          </div>
          <div class="bg-build bg-pieces" id="q-piece-cards"></div>
          <dialog class="bg-piece-dlg" id="q-piece-dlg" aria-labelledby="q-dlg-title">
            <article>
              <header><h3 id="q-dlg-title"></h3><p class="bg-dlg-sub"></p></header>
              <div class="bg-dlg-fields"></div>
              <p class="bg-dlg-note" aria-live="polite"></p>
              <footer>
                <button type="button" class="secondary" data-dlg="cancel">Annulla</button>
                <button type="button" data-dlg="save">Salva</button>
              </footer>
            </article>
          </dialog>
          <div class="bg-q-stats"><label class="bg-stat"><span>${ICON.er}Ricarica di energia % <small>totale, facoltativa</small></span><input type="text" name="er" inputmode="decimal" placeholder="0" /></label></div>
        </div>
        <details class="bg-q-more">
          <summary>${ICON.plus}Altri bonus fissi <small>passive dell&rsquo;arma, costellazioni, talenti</small></summary>
          <div class="bg-q-stats">
            <label class="bg-stat"><span>${ICON.cr}Tasso di CRIT extra</span><input type="text" name="xcr" inputmode="decimal" placeholder="0" /></label>
            <label class="bg-stat"><span>${ICON.cd}DAN da CRIT extra</span><input type="text" name="xcd" inputmode="decimal" placeholder="0" /></label>
            <label class="bg-stat"><span>${ICON.atk}Statistica di danno extra <small>% o Maestria</small></span><input type="text" name="xsc" inputmode="decimal" placeholder="0" /></label>
          </div>
        </details>`, '<small class="bg-scale-pick"></small>'),
    ].join('');

    const values = { cr: '56,1', cd: '253,9', atk: '1618', hp: '', def: '', em: '237', er: '100', xcr: '', xcd: '', xsc: '' };
    // Cambiando personaggio i valori del precedente non hanno piu senso: si svuotano
    function clearStats() {
      ['cr', 'cd', 'atk', 'hp', 'def', 'em', 'er', 'xcr', 'xcd', 'xsc'].forEach((k) => { values[k] = ''; });
      ['er', 'xcr', 'xcd', 'xsc'].forEach((k) => form.querySelectorAll(`input[name="${k}"]`).forEach((x) => { x.value = ''; }));
      pieces = emptyPieces();
      relics = [null, null, null, null, null];
    }
    let cur = values; // valori usati dal calcolo: la schermata (semplice) o ricostruiti dai pezzi (avanzato)
    state.mode = pendingMode;
    const emptyPieces = () => [0, 1, 2, 3, 4].map(() => ({ cr: '', cd: '', sc: '', em: '' }));
    let pieces = emptyPieces();
    const SLOT_INFO = [['Fiore', 'flower'], ['Piuma', 'plume'], ['Sabbie', 'sands'], ['Calice', 'goblet'], ['Corona', 'circlet']];
    // Pezzi importati dalla vetrina (Enka), mostrati come nell'inventario del gioco; null se inseriti a mano
    let relics = [null, null, null, null, null];
    let relicFrom = 'enka'; // da dove arrivano i pezzi importati: 'enka' (vetrina) o 'akasha' (build salvata)
    const PROP = {
      FIGHT_PROP_HP: 'PS', FIGHT_PROP_HP_PERCENT: 'PS', FIGHT_PROP_ATTACK: 'ATT', FIGHT_PROP_ATTACK_PERCENT: 'ATT',
      FIGHT_PROP_DEFENSE: 'DIF', FIGHT_PROP_DEFENSE_PERCENT: 'DIF', FIGHT_PROP_ELEMENT_MASTERY: 'Maestria elementale',
      FIGHT_PROP_CHARGE_EFFICIENCY: 'Ricarica di energia', FIGHT_PROP_CRITICAL: 'Tasso di CRIT', FIGHT_PROP_CRITICAL_HURT: 'DAN da CRIT',
      FIGHT_PROP_HEAL_ADD: 'Bonus di guarigione', FIGHT_PROP_PHYSICAL_ADD_HURT: 'Bonus DAN fisici', FIGHT_PROP_FIRE_ADD_HURT: 'Bonus DAN da Pyro',
      FIGHT_PROP_WATER_ADD_HURT: 'Bonus DAN da Hydro', FIGHT_PROP_GRASS_ADD_HURT: 'Bonus DAN da Dendro', FIGHT_PROP_ELEC_ADD_HURT: 'Bonus DAN da Electro',
      FIGHT_PROP_WIND_ADD_HURT: 'Bonus DAN da Anemo', FIGHT_PROP_ICE_ADD_HURT: 'Bonus DAN da Cryo', FIGHT_PROP_ROCK_ADD_HURT: 'Bonus DAN da Geo',
    };
    // abbreviazioni nelle card (il nome completo resta nel tooltip)
    const SHORT = {
      FIGHT_PROP_HP: 'PS', FIGHT_PROP_HP_PERCENT: 'PS', FIGHT_PROP_ATTACK: 'ATK', FIGHT_PROP_ATTACK_PERCENT: 'ATK',
      FIGHT_PROP_DEFENSE: 'DEF', FIGHT_PROP_DEFENSE_PERCENT: 'DEF', FIGHT_PROP_ELEMENT_MASTERY: 'EM',
      FIGHT_PROP_CHARGE_EFFICIENCY: 'ER', FIGHT_PROP_CRITICAL: 'cRate', FIGHT_PROP_CRITICAL_HURT: 'cDMG',
      FIGHT_PROP_HEAL_ADD: 'Cure', FIGHT_PROP_PHYSICAL_ADD_HURT: 'Phys DMG', FIGHT_PROP_FIRE_ADD_HURT: 'Pyro DMG', FIGHT_PROP_WATER_ADD_HURT: 'Hydro DMG',
      FIGHT_PROP_GRASS_ADD_HURT: 'Dendro DMG', FIGHT_PROP_ELEC_ADD_HURT: 'Electro DMG', FIGHT_PROP_WIND_ADD_HURT: 'Anemo DMG',
      FIGHT_PROP_ICE_ADD_HURT: 'Cryo DMG', FIGHT_PROP_ROCK_ADD_HURT: 'Geo DMG',
    };
    const fullName = (k, v) => `${PROP[k] || k}${FLAT.has(k) ? '' : (/_PERCENT$/.test(k) ? ' %' : '')}`;
    const FLAT = new Set(['FIGHT_PROP_HP', 'FIGHT_PROP_ATTACK', 'FIGHT_PROP_DEFENSE', 'FIGHT_PROP_ELEMENT_MASTERY']);
    // valore massimo di un roll delle secondarie, 5 e 4 stelle
    const MAXROLL = {
      5: { FIGHT_PROP_HP: 298.75, FIGHT_PROP_HP_PERCENT: 5.83, FIGHT_PROP_ATTACK: 19.45, FIGHT_PROP_ATTACK_PERCENT: 5.83, FIGHT_PROP_DEFENSE: 23.15, FIGHT_PROP_DEFENSE_PERCENT: 7.29, FIGHT_PROP_ELEMENT_MASTERY: 23.31, FIGHT_PROP_CHARGE_EFFICIENCY: 6.48, FIGHT_PROP_CRITICAL: 3.89, FIGHT_PROP_CRITICAL_HURT: 7.77 },
      4: { FIGHT_PROP_HP: 239, FIGHT_PROP_HP_PERCENT: 4.66, FIGHT_PROP_ATTACK: 15.56, FIGHT_PROP_ATTACK_PERCENT: 4.66, FIGHT_PROP_DEFENSE: 18.52, FIGHT_PROP_DEFENSE_PERCENT: 5.83, FIGHT_PROP_ELEMENT_MASTERY: 18.65, FIGHT_PROP_CHARGE_EFFICIENCY: 5.18, FIGHT_PROP_CRITICAL: 3.11, FIGHT_PROP_CRITICAL_HURT: 6.22 },
    };
    // Enka (appendPropIdList): un id per roll, es. 501204 = 5 stelle, Tasso di CRIT (120), roll al 100%
    const ROLL_CODE = { 102: 'FIGHT_PROP_HP', 103: 'FIGHT_PROP_HP_PERCENT', 105: 'FIGHT_PROP_ATTACK', 106: 'FIGHT_PROP_ATTACK_PERCENT', 108: 'FIGHT_PROP_DEFENSE', 109: 'FIGHT_PROP_DEFENSE_PERCENT', 120: 'FIGHT_PROP_CRITICAL', 122: 'FIGHT_PROP_CRITICAL_HURT', 123: 'FIGHT_PROP_CHARGE_EFFICIENCY', 124: 'FIGHT_PROP_ELEMENT_MASTERY' };
    // Roll stimati dal valore: il numero minimo di roll che puo dare quel valore (ogni roll vale dal 70% al 100% del massimo)
    const estRolls = (v, max) => (v > 0 && max ? Math.max(1, Math.ceil(v / max - 0.03)) : 0);
    const intText = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const propText = (k, v) => (FLAT.has(k) ? intText(v) : `${fmt(v)}%`);
    // secondarie che contano nel Roll Value, come nel calcolo dei pezzi: CRIT, statistica di danno e Maestria se lo stile la usa
    function rvProps() {
      const sc = scale();
      const showEm = STYLES.find((x) => x.k === state.style).em && sc !== 'em';
      const set = new Set(['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT']);
      set.add({ atk: 'FIGHT_PROP_ATTACK_PERCENT', hp: 'FIGHT_PROP_HP_PERCENT', def: 'FIGHT_PROP_DEFENSE_PERCENT', em: 'FIGHT_PROP_ELEMENT_MASTERY' }[sc]);
      if (showEm) set.add('FIGHT_PROP_ELEMENT_MASTERY');
      return set;
    }
    function fillFromRelics() {
      if (!relics.some(Boolean)) return;
      const sc = scale();
      const PCT = { atk: 'FIGHT_PROP_ATTACK_PERCENT', hp: 'FIGHT_PROP_HP_PERCENT', def: 'FIGHT_PROP_DEFENSE_PERCENT', em: 'FIGHT_PROP_ELEMENT_MASTERY' }[sc];
      const EMK = 'FIGHT_PROP_ELEMENT_MASTERY';
      pieces = emptyPieces();
      relics.forEach((r, i) => {
        if (!r) return;
        const p2 = pieces[i];
        p2.n = {};
        r.subs.forEach(([k, v, n]) => {
          const key = k === 'FIGHT_PROP_CRITICAL' ? 'cr' : k === 'FIGHT_PROP_CRITICAL_HURT' ? 'cd' : k === PCT ? 'sc' : k === EMK ? 'em' : null;
          if (!key) return;
          p2[key] = FLAT.has(k) ? String(v) : String(v).replace('.', ',');
          // roll esatti solo da una vetrina aggiornata e per pezzi a 5 stelle (il Roll Value usa i roll massimi a 5 stelle)
          if (r.exact && r.rarity === 5 && !r.subs.find((x) => x[0] === k)[3]) p2.n[key] = n;
        });
      });
    }
    const EL_PROP = { Pyro: 'FIRE', Hydro: 'WATER', Dendro: 'GRASS', Electro: 'ELEC', Anemo: 'WIND', Cryo: 'ICE', Geo: 'ROCK' };
    const KEY_PROP = (k) => {
      const sc = scale();
      const pct = { atk: 'FIGHT_PROP_ATTACK_PERCENT', hp: 'FIGHT_PROP_HP_PERCENT', def: 'FIGHT_PROP_DEFENSE_PERCENT', em: 'FIGHT_PROP_ELEMENT_MASTERY' }[sc];
      return { cr: 'FIGHT_PROP_CRITICAL', cd: 'FIGHT_PROP_CRITICAL_HURT', sc: pct, em: 'FIGHT_PROP_ELEMENT_MASTERY' }[k];
    };
    // principale (statistica, valore al +20) scelta al passo 2
    function mainOf(i) {
      if (i === 0) return ['FIGHT_PROP_HP', 4780];
      if (i === 1) return ['FIGHT_PROP_ATTACK', 311];
      const k = [null, null, state.sands, state.goblet, state.corona][i];
      const pct = KEY_PROP('sc');
      const pctVal = { FIGHT_PROP_ATTACK_PERCENT: 46.6, FIGHT_PROP_HP_PERCENT: 46.6, FIGHT_PROP_DEFENSE_PERCENT: 58.3, FIGHT_PROP_ELEMENT_MASTERY: 186.5 }[pct];
      if (k === 'scale') return [pct, pctVal];
      if (k === 'em') return ['FIGHT_PROP_ELEMENT_MASTERY', 186.5];
      if (k === 'er') return ['FIGHT_PROP_CHARGE_EFFICIENCY', 51.8];
      if (k === 'cr') return ['FIGHT_PROP_CRITICAL', 31.1];
      if (k === 'cd') return ['FIGHT_PROP_CRITICAL_HURT', 62.2];
      if (k === 'heal') return ['FIGHT_PROP_HEAL_ADD', 35.9];
      if (k === 'dmg') return [EL_PROP[state.char.el] ? `FIGHT_PROP_${EL_PROP[state.char.el]}_ADD_HURT` : 'FIGHT_PROP_PHYSICAL_ADD_HURT', EL_PROP[state.char.el] ? 46.6 : 58.3];
      return [null, null];
    }
    function manualCard(i) {
      const sets = [state.set1, state.pcs === 2 ? state.set2 : null].filter((x) => x && x !== NONE_SET);
      const subs = ['cr', 'cd', 'sc', 'em'].map((k) => [KEY_PROP(k), num(pieces[i][k])])
        .filter(([k, v], j, all) => v > 0 && all.findIndex((x) => x[0] === k) === j)
        .map(([k, v]) => [k, v, estRolls(v, MAXROLL[5][k]), true]);
      return { icon: null, rarity: 5, level: 20, exact: false, set: sets.length ? sets.map((x) => x.n).join(' / ') : 'Set non indicato', main: mainOf(i), subs };
    }
    function relicCard(r, i) {
      const useful = rvProps();
      const slot = SLOT_INFO[i];
      const subs = r.subs.length ? r.subs.map(([k, v, n, est]) => {
        const on = useful.has(k);
        const guess = est !== undefined ? est : !r.exact;
        // come nel gioco: roll, nome della statistica, valore
        return `<li class="${on ? 'is-rv' : ''}" title="${fullName(k)} +${propText(k, v)} · ${n} roll${guess ? ' (stima dal valore)' : ''}${on ? ' · conta nel Roll Value' : ''}"><em aria-label="${n} roll">${n || ''}</em><span aria-label="${fullName(k)}">${SHORT[k] || PROP[k] || k}</span><b>+${propText(k, v)}</b></li>`;
      }).join('') : '<li class="is-empty">Nessuna secondaria: premi Modifica</li>';
      return `
        <article class="bg-relic r${r.rarity}" aria-label="${esc(r.set)}, ${slot[0]}">
          <div class="bg-relic-name">${esc(r.set)}</div>
          <div class="bg-relic-top">
            <div class="bg-relic-txt">
              <span class="bg-relic-type">${slot[0]}</span>
              <small${r.main[0] ? ` title="${fullName(r.main[0])}"` : ''}>${r.main[0] ? SHORT[r.main[0]] || PROP[r.main[0]] || r.main[0] : 'Altra statistica'}</small>
              <b>${r.main[0] ? propText(r.main[0], r.main[1]) : '&ndash;'}</b>
              <span class="bg-relic-stars" aria-label="${r.rarity} stelle">${'&#9733;'.repeat(r.rarity)}</span>
            </div>
            ${r.icon ? `<img src="https://enka.network/ui/${esc(r.icon)}.png" alt="" width="256" height="256" loading="lazy" onerror="this.onerror=null;this.src='assets/img/guides/build/slot-${slot[1]}.webp'" />` : `<img src="assets/img/guides/build/slot-${slot[1]}.webp" alt="" width="96" height="96" />`}
          </div>
          <div class="bg-relic-body">
            <span class="bg-relic-lv">+${r.level}</span>
            <ul>${subs}</ul>
          </div>
        </article>`;
    }
    // Pezzi della modalita avanzata: stessi campi in ogni casella, cosi le righe restano allineate
    function drawPieces() {
      const box = form.querySelector('#q-piece-cards');
      if (!box || state.mode !== 'avanzato') return;
      const sc = scale();
      const showEm = STYLES.find((x) => x.k === state.style).em && sc !== 'em';
      const scIcon = { atk: 'atkp', hp: 'hpp', def: 'defp', em: 'em' }[sc];
      const scName = { atk: 'ATT%', hp: 'PS%', def: 'DIF%', em: 'Maestria' }[sc];
      const legend = form.querySelector('#q-relic-legend');
      const imported = relics.filter(Boolean);
      legend.hidden = !imported.length;
      if (imported.length) {
        const names = ['Tasso di CRIT', 'DAN da CRIT', scName].concat(showEm ? ['Maestria'] : []);
        const exact = imported.every((r) => r.exact);
        const ak = relicFrom === 'akasha';
        legend.innerHTML = `<b>${ak ? 'Pezzi della build di Akasha' : 'Pezzi della vetrina'}.</b> <mark>In evidenza</mark> le secondarie che contano nel Roll Value con questo stile: ${names.join(', ')}. Il numero a sinistra sono i roll di ogni secondaria (${exact ? `esatti, da ${ak ? 'Akasha' : 'Enka'}` : `stimati dal valore: ${ak ? 'Akasha non li indica' : 'la vetrina salvata non li indica'}`}). Con &ldquo;Modifica&rdquo; correggi i valori.`;
      } else {
        legend.hidden = false;
        legend.innerHTML = `Premi <b>Modifica</b> su ogni pezzo e inserisci le secondarie che contano: ${['Tasso di CRIT', 'DAN da CRIT', scName].concat(showEm ? ['Maestria'] : []).join(', ')}. Oppure importa la vetrina con l&rsquo;UID (in alto). <mark>In evidenza</mark> le secondarie che contano nel Roll Value; il numero a sinistra sono i roll stimati dal valore.`;
      }
      // CV della Corona come su Akasha
      if (state.corona === 'cr' || state.corona === 'cd') legend.innerHTML += ` Il CV di ogni pezzo conta le secondarie; la <b>Corona ${state.corona === 'cr' ? 'Tasso' : 'DAN'} di CRIT</b>, come su Akasha, nel giudizio del pezzo vale ${fmt(CRIT_CIRCLET_CV, 2)} CV in pi&ugrave; (non pu&ograve; avere quella secondaria) e nel CV della build conta anche la sua principale (+62,2).`;
      box.innerHTML = SLOT_INFO.map(([name, icon], i) => `
          <fieldset class="bg-slot" data-i="${i}">
            <legend><img src="assets/img/guides/build/slot-${icon}.webp" alt="" width="96" height="96" />${name}</legend>
            ${relicCard(relics[i] || manualCard(i), i)}
            <div class="bg-slot-cv"><b>0,0</b><small>CV</small><i class="bg-meter" aria-hidden="true"><i></i></i></div>
            <div class="bg-slot-tags"><p class="bg-verdict-chip"></p><span class="bg-weak-tag" hidden>pi&ugrave; debole</span></div>
            <button type="button" class="bg-slot-edit" data-edit="${i}">${ICON.edit}Modifica</button>
          </fieldset>`).join('');
      box.scrollLeft = 0;
      requestAnimationFrame(piecesNav);
    }
    // Statistiche totali ricostruite da personaggio, arma, set, principali e pezzi
    function synth() {
      const c = state.char; const w = state.weapon; const sc = scale();
      const asc = (k) => (c.asc[0] === k ? c.asc[1] : 0);
      const ws = (k) => (w && w.sub && w.sub[0] === k ? w.sub[1] : 0);
      const two = [state.set1, state.pcs === 2 ? state.set2 : null].filter((x) => x && x !== NONE_SET);
      const setSum = (k) => two.reduce((t, x) => t + (x[k] || 0), 0);
      // la secondaria della Corona uguale alla sua principale non esiste: non si conta
      const pv = (x, i, k) => (i === 4 && state.corona === k ? 0 : num(x[k]));
      const sum = (k) => pieces.reduce((t, x, i) => t + pv(x, i, k), 0);
      const o = Object.assign({}, values);
      o.cr = (5 + asc('cr') + ws('cr') + setSum('s2') + (state.corona === 'cr' ? 31.1 : 0) + num(values.xcr) + sum('cr')).toFixed(1);
      o.cd = (50 + asc('cd') + ws('cd') + (state.corona === 'cd' ? 62.2 : 0) + num(values.xcd) + sum('cd')).toFixed(1);
      const MAINP = { atk: 46.6, hp: 46.6, def: 58.3 };
      ['atk', 'hp', 'def'].forEach((k) => {
        const base = { atk: c.atk + (w ? w.atk : 0), hp: c.hp, def: c.def }[k];
        const pk = { atk: 'atkp', hp: 'hpp', def: 'defp' }[k];
        const own = sc === k ? (state.sands === 'scale' ? MAINP[k] : 0) + (state.goblet === 'scale' ? MAINP[k] : 0) + num(values.xsc) + sum('sc') : 0;
        o[k] = (base * (1 + (asc(pk) + ws(pk) + setSum(`${k}2`) + own) / 100) + { atk: 311, hp: 4780, def: 0 }[k]).toFixed(1);
      });
      const emMains = ['sands', 'goblet', 'corona'].filter((g) => state[g] === 'em').length * 186.5;
      o.em = ((c.em0 || 0) + asc('em') + ws('em') + setSum('em2') + emMains + (sc === 'em' ? num(values.xsc) + sum('sc') : sum('em'))).toFixed(1);
      return o;
    }

    const pChar = Picker(form.querySelector('#pick-char'), {
      placeholder: 'Cerca un personaggio', element: true,
      render: (c) => ({ icon: `<img src="assets/img/characters/${c.i}.webp" alt="" width="256" height="256" class="bg-ava" />${elImg(c.el)}`, name: c.n, meta: `${STAT_ICON[c.asc[0]] ? ICON[STAT_ICON[c.asc[0]]] : ''}${statText(c.asc)}` }),
      onPick: (c) => { state.char = c; state.scale = null; clearStats(); syncWeapons(); drawStats(); drawMains(); drawPieces(); update(); },
    });
    const pWeapon = Picker(form.querySelector('#pick-weapon'), {
      placeholder: 'Cerca un’arma', rarity: true,
      render: (w) => ({ icon: `<img src="assets/img/calc/weapons/${w.i}.webp" alt="" width="64" height="64" class="bg-ava bg-r${w.r}" />`, name: w.n, meta: `${'★'.repeat(w.r)} · ATT ${w.atk} · ${w.sub && STAT_ICON[w.sub[0]] ? ICON[STAT_ICON[w.sub[0]]] : ''}${statText(w.sub)}` }),
      onPick: (w) => { state.weapon = w; update(); },
    });
    const setRender = (s) => ({
      icon: s.i ? `<img src="assets/img/calc/sets/${s.i}.webp" alt="" width="64" height="64" class="bg-ava" />` : '<i class="bg-ava bg-ava-none"></i>',
      name: s.n,
      btnMeta: s.r ? `<span class="bg-stars">${'&#9733;'.repeat(s.r)}</span>` : '',
      meta: s.b2 ? `<span class="bg-set-line"><b>2pz</b>${ICON[s.b2[1]] || ''}${esc(s.b2[0])}</span><span class="bg-set-line"><b>4pz</b>${ICON[s.b4[1]] || ''}${esc(s.b4[0])}</span>` : '',
    });
    const pSet1 = Picker(form.querySelector('#pick-set1'), {
      placeholder: 'Cerca un set', rarity: true, render: setRender,
      onPick: (s) => { state.set1 = s; if (state.set2 === s) state.set2 = NONE_SET; syncSets(); update(); },
    });
    const pSet2 = Picker(form.querySelector('#pick-set2'), {
      placeholder: 'Cerca un set', rarity: true, render: setRender,
      onPick: (s) => { state.set2 = s; drawSetInfo(); update(); },
    });

    function syncWeapons() {
      const list = DATA.weapons.filter((w) => w.t === state.char.w);
      pWeapon.setItems(list);
      if (!list.includes(state.weapon)) state.weapon = list[0];
      pWeapon.set(state.weapon, true);
    }
    function syncSets() {
      pSet1.setItems(SETS); pSet1.set(state.set1, true);
      pSet2.setItems(SETS.filter((s) => s === NONE_SET || s !== state.set1));
      const locked = state.pcs === 4 || state.set1 === NONE_SET;
      if (locked) state.set2 = NONE_SET;
      pSet2.set(state.set2, true);
      pSet2.disable(locked);
      form.querySelector('.bg-set2-note').textContent = state.pcs === 4 ? 'bloccato dal 4pz' : '';
      form.querySelectorAll('[data-q-pcs]').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.qPcs === state.pcs)));
      drawSetInfo();
    }
    // Bonus attivi dei set scelti, con cosa usa il calcolatore
    function drawSetInfo() {
      const box = form.querySelector('#q-setinfo');
      const rows = [];
      const add = (set, pcs) => {
        if (!set || set === NONE_SET || !set.b2) return;
        const used2 = [set.atk2 && 'Roll Value', set.hp2 && 'Roll Value', set.def2 && 'Roll Value', set.em2 && 'Roll Value', set.s2 && 'CV'].filter(Boolean)[0];
        const used4 = pcs === 4 && (set.c4 ? 'Tasso in combattimento' : '');
        rows.push(`
          <div class="bg-set-card">
            <div class="bg-set-head"><img src="assets/img/calc/sets/${set.i}.webp" alt="" width="64" height="64" /><strong>${esc(set.n)}</strong><small>${pcs}pz</small></div>
            <p><b>2pz</b>${ICON[set.b2[1]] || ''}<span>${esc(set.b2[0])}</span>${used2 ? `<em>usato nel ${used2}</em>` : '<em class="is-off">solo informativo</em>'}</p>
            ${pcs === 4 ? `<p><b>4pz</b>${ICON[set.b4[1]] || ''}<span>${esc(set.b4[0])}</span>${used4 ? `<em>usato nel ${used4}</em>` : '<em class="is-off">solo informativo</em>'}</p>` : ''}
            <details><summary>Testo completo</summary><p>2pz: ${esc(set.t2)}</p>${pcs === 4 ? `<p>4pz: ${esc(set.t4)}</p>` : ''}</details>
          </div>`);
      };
      add(state.set1, state.pcs);
      if (state.pcs === 2) add(state.set2, 2);
      box.innerHTML = rows.join('');
      box.hidden = !rows.length;
    }
    function scale() {
      const g = GUIDE[state.char.id || state.char.i];
      return state.scale || (g && SCALES[g.scala] ? g.scala : state.char.s);
    }
    const SCALE_PCT = { atk: 'ATT%', hp: 'PS%', def: 'DIF%', em: 'Maestria' };
    function drawMains() {
      const sc = scale();
      const pct = sc === 'em' ? null : ['scale', `${ICON[{ atk: 'atkp', hp: 'hpp', def: 'defp' }[sc]]}${SCALE_PCT[sc]}`];
      const groups = [
        ['sands', 'Sabbie', 'sands', [pct, ['em', `${ICON.em}Maestria`], ['er', `${ICON.er}Ricarica`], ['altro', 'Altro']]],
        ['goblet', 'Calice', 'goblet', [['dmg', 'Bonus DAN'], pct, ['em', `${ICON.em}Maestria`], ['altro', 'Altro']]],
        ['corona', 'Corona', 'circlet', [['cr', `${ICON.cr}Tasso CRIT`], ['cd', `${ICON.cd}DAN CRIT`], ['em', `${ICON.em}Maestria`], ['altro', 'Altro']]],
      ];
      groups.forEach(([key, , , opts]) => { if (!opts.some((o) => o && o[0] === state[key])) state[key] = opts.find(Boolean)[0]; });
      form.querySelector('#q-mains').innerHTML = groups.map(([key, name, icon, opts]) => `
        <div class="bg-field"><span class="bg-label"><img src="assets/img/guides/build/slot-${icon}.webp" alt="" width="96" height="96" class="bg-ico-img" />Principale ${name === 'Sabbie' ? 'delle' : 'del' + (name === 'Corona' ? 'la' : '')} ${name}</span>
          <div class="bg-seg bg-seg-lg" role="radiogroup" aria-label="Statistica principale: ${name}">
            ${opts.filter(Boolean).map(([v, label]) => `<button type="button" role="radio" data-q-main="${key}" data-v="${v}" aria-checked="${state[key] === v}">${label}</button>`).join('')}
          </div>
        </div>`).join('');
      form.querySelectorAll('[data-q-main]').forEach((b) => b.addEventListener('click', () => { state[b.dataset.qMain] = b.dataset.v; drawMains(); drawPieces(); update(); }));
    }
    function drawStats() {
      const sc = scale();
      const style = STYLES.find((s) => s.k === state.style);
      const fields = [['cr', 'Tasso di CRIT', '%'], ['cd', 'DAN da CRIT', '%'], [SCALES[sc][1], { atk: 'ATT', hp: 'PS max', def: 'DIF', em: 'Maestria elementale' }[sc], '']];
      if (style.em && sc !== 'em') fields.push(['em', 'Maestria elementale', '']);
      fields.push(['er', 'Ricarica di energia', '%']);
      const box = form.querySelector('#q-stats');
      box.innerHTML = fields.map(([k, label, unit]) => `
        <label class="bg-stat"><span>${ICON[k]}${label}${unit ? ' %' : ''} <small>totale</small></span>
          <input type="text" name="${k}" inputmode="decimal" placeholder="0" value="${esc(values[k] || '')}" /></label>`).join('');
      form.querySelector('.bg-scale-pick').innerHTML = `scala su ${Object.entries(SCALES).map(([k, [n]]) => `<button type="button" data-q-scale="${k}" aria-pressed="${k === sc}">${ICON[SCALES[k][1]]}${n}</button>`).join('')}`;
      form.querySelectorAll('[data-q-scale]').forEach((b) => b.addEventListener('click', () => { state.scale = b.dataset.qScale; fillFromRelics(); drawStats(); drawMains(); drawPieces(); update(); }));
    }

    // ---- Calcolo ----
    function setBonuses() {
      const s1 = state.set1; const s2 = state.set2;
      const fixed = []; const combat = []; const notes = [];
      const two = [s1, state.pcs === 2 ? s2 : null].filter((s) => s && s !== NONE_SET);
      two.forEach((s) => { if (s.s2) fixed.push([s.n, s.s2]); });
      if (state.pcs === 4 && s1.s2) { /* gia contato sopra */ }
      if (state.pcs === 4 && s1.c4) {
        let v = s1.c4;
        if (s1.freeze4) v = state.style === 'freeze' ? s1.freeze4 : state.char.el === 'Cryo' ? s1.c4 : 0;
        // set che danno il Tasso di CRIT solo a un elemento (es. Avvento epocale: Cryo), di più con lo stile Stellare
        if (s1.stellar4 && state.style === 'stellar') v = s1.stellar4;
        if (s1.el4 && state.char.el !== s1.el4) {
          notes.push(`Il 4pz di <b>${esc(s1.n)}</b> aumenta solo il Tasso di CRIT dei DAN ${esc(s1.el4)}.`);
          v = 0;
        }
        if (s1.style4 && s1.style4 !== state.style) {
          notes.push(`Il 4pz di <b>${esc(s1.n)}</b> si attiva solo con lo stile ${s1.style4 === 'lunar' ? 'Lunare' : 'Stellare'}.`);
          v = 0;
        }
        if (v) combat.push([`${s1.n} 4pz`, v, s1.w4]);
      }
      if (state.style === 'freeze' && state.reso) combat.push(['Risonanza Cryo', 15, 'contro nemici congelati o con Cryo']);
      return { fixed, combat, notes };
    }

    function multiplier(cr, cd) { return 1 + Math.min(Math.max(cr, 0), 100) / 100 * cd / 100; }
    const ROLL_AVG = 0.85; // un roll medio vale l'85% del massimo

    function update() {
      cur = state.mode === 'avanzato' ? synth() : values;
      form.querySelectorAll('[data-q-style]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.qStyle === state.style)));
      form.querySelector('#q-reso').hidden = state.style !== 'freeze';

      const c = state.char; const w = state.weapon;
      const CR = num(cur.cr); const CD = num(cur.cd);
      const asc = (k) => (c.asc[0] === k ? c.asc[1] : 0);
      const wsub = (k) => (w && w.sub && w.sub[0] === k ? w.sub[1] : 0);
      const { fixed, combat, notes } = setBonuses();
      const fixedCr = fixed.reduce((t, f) => t + f[1], 0);
      const xcr = num(cur.xcr); const xcd = num(cur.xcd);
      const artCr = CR - 5 - asc('cr') - wsub('cr') - fixedCr - xcr - (state.corona === 'cr' ? 31.1 : 0);
      const artCd = CD - 50 - asc('cd') - wsub('cd') - xcd - (state.corona === 'cd' ? 62.2 : 0);
      // come su Akasha: crit dai 5 pezzi, secondarie piu la principale della Corona se e' CRIT
      const coronaCv = state.corona === 'cr' || state.corona === 'cd' ? CORONA_MAIN_CV : 0;
      const cvRaw = 2 * artCr + artCd + coronaCv;
      const cv = Math.abs(cvRaw) < 0.05 ? 0 : cvRaw; // niente "-0,0" con i pezzi vuoti
      const combatCr = CR + combat.reduce((t, f) => t + f[1], 0);
      const empty = !CR && !CD;
      const bad = !CR || !CD || artCr < -0.5 || artCd < -0.5;
      // Il consiglio sul prossimo roll viene sempre dal calcolo di "Cosa aumentare": riquadri e
      // suggerimenti non hanno soglie proprie, cosi non possono contraddire la lista
      const gains = bad || empty ? null : rollGains(combatCr, CD);
      const gainTxt = (x) => `<b>${x[1]}</b> (+${fmt(x[2] * 100)}%)`;
      const bestGain = gains && gains.items[0][2] > 0 ? gains.items[0] : null;
      const nearGains = bestGain ? gains.items.filter((x) => x !== bestGain && x[2] >= bestGain[2] * 0.9) : [];
      const nextRoll = bestGain ? `Il prossimo roll che rende di pi&ugrave;: ${gainTxt(bestGain)}${nearGains.length ? `, quasi alla pari con ${nearGains.map(gainTxt).join(' e ')}` : ''}.` : '';
      // Un roll di Tasso contro uno di DAN da CRIT: non dipende dalla statistica di danno
      const m0 = multiplier(combatCr, CD);
      const crGain = multiplier(combatCr + 3.89 * ROLL_AVG, CD) / m0 - 1;
      const cdGain = multiplier(combatCr, CD + 7.77 * ROLL_AVG) / m0 - 1;
      const crVsCd = `un roll di Tasso rende pi&ugrave; di uno di DAN da CRIT (+${fmt(crGain * 100)}% contro +${fmt(cdGain * 100)}%)`;
      // Riquadri 3 e 4: giudizio, cosa fare e da dove arrivano Tasso e DAN
      // Rapporto Tasso : DAN per un DPS: 1:2 e il minimo, 1:3 l'ideale, ma conviene puntarci solo
      // quando il resto (principali di Sabbie e Calice, Ricarica, Maestria della scheda) e in regola
      const crCap = Math.min(combatCr, 100);
      const cdMin = 2 * crCap;
      const cdIdeal = 3 * crCap;
      const restMiss = (() => {
        const gd = GUIDE[state.char.id || state.char.i];
        if (!gd) return null; // senza scheda non si sa cosa serve al personaggio
        const out = [];
        const pc = { atk: 'atkp', hp: 'hpp', def: 'defp', em: 'em' }[scale()];
        const mainOf = { sabbie: { scale: pc, em: 'em', er: 'er' }[state.sands], calice: { dmg: 'dmg', scale: pc, em: 'em' }[state.goblet] };
        [['sabbie', 'la principale delle Sabbie'], ['calice', 'la principale del Calice']].forEach(([k, n]) => {
          const rec = gd[k] || [];
          if (rec.length && mainOf[k] && !rec.includes(mainOf[k])) out.push(n);
        });
        const erNow = num(cur.er);
        if (gd.ricarica && erNow && erNow < gd.ricarica[0] - 0.5) out.push(`la Ricarica (almeno ${gd.ricarica[0]}%)`);
        const emNow = num(cur.em);
        if (gd.maestria && emNow && emNow < gd.maestria - 10) out.push(`la Maestria (${gd.maestria})`);
        return out;
      })();
      const restList = restMiss && restMiss.length ? restMiss.join(restMiss.length > 2 ? ', ' : ' e ').replace(/, ([^,]*)$/, ' e $1') : '';
      const towardIdeal = restList
        ? `L&rsquo;ideale &egrave; l&rsquo;1:3 (circa ${fmt(cdIdeal, 0)}%), ma prima metti in regola ${restList}.`
        : restMiss
          ? `Il resto &egrave; in regola: puoi salire verso l&rsquo;1:3 (circa ${fmt(cdIdeal, 0)}%), l&rsquo;ideale.`
          : `L&rsquo;ideale &egrave; l&rsquo;1:3 (circa ${fmt(cdIdeal, 0)}%), ma solo dopo aver messo in regola il resto delle statistiche.`;
      const crBetter = crGain > cdGain;
      const critState = combatCr > 100
        ? { cls: 't2', label: `${fmt(combatCr - 100)}% sprecato`, title: 'Per non sprecarlo', how: state.corona === 'cr' ? 'oltre il 100% il Tasso non serve: usa una Corona DAN da CRIT invece che Tasso (&minus;31,1% di Tasso, +62,2% di DAN).' : 'oltre il 100% il Tasso non serve: cerca pezzi con meno Tasso e pi&ugrave; DAN da CRIT nelle secondarie (ogni roll spostato: &minus;3,3% di Tasso, +6,6% di DAN).' }
        : combatCr < 50 ? { cls: 't1', label: 'troppo basso', title: 'Per alzarlo', how: `Corona Tasso CRIT (+31,1%), ogni roll di Tasso +3,3%, un&rsquo;arma con Tasso secondario o un set che lo d&agrave; in combattimento.` }
          : combatCr < 65 ? { cls: 't2', label: 'un po&rsquo; basso', title: 'Per alzarlo', how: `ogni roll di Tasso nelle secondarie d&agrave; circa +3,3%; ${state.corona === 'cr' ? 'la Corona Tasso c&rsquo;&egrave; gi&agrave;' : 'una Corona Tasso CRIT d&agrave; +31,1%'}.` }
            : { cls: 't4', label: 'buono', title: 'Va bene', how: `&egrave; nell&rsquo;obiettivo, non ti serve altro Tasso per forza.${nextRoll ? ` ${nextRoll}` : ''}` };
      const cdState = CD < cdMin - 10
        ? { cls: 't2', label: `ti mancano ${fmt(cdMin - CD, 0)}% per l&rsquo;1:2`, title: 'Per alzarlo', how: `per un DPS l&rsquo;1:2 &egrave; il minimo. Ogni roll di DAN da CRIT d&agrave; circa +6,6%; ${state.corona === 'cd' ? 'la Corona DAN c&rsquo;&egrave; gi&agrave;' : 'una Corona DAN da CRIT d&agrave; +62,2%'}; anche un&rsquo;arma con DAN secondario aiuta.` }
        : CD < cdIdeal - 15 ? { cls: 't4', label: CD < cdMin ? 'circa 1:2' : 'sopra l&rsquo;1:2', title: 'Va bene', how: `hai il minimo per un DPS. ${towardIdeal}` }
          : CD <= cdIdeal + 0.4 * crCap ? { cls: 't4', label: 'ideale (1:3)', title: 'Va bene', how: `&egrave; il rapporto ideale per un DPS.${crBetter ? ` Da qui ${crVsCd}.` : ''}` }
            : combatCr < 65 ? { cls: 't2', label: 'alto rispetto al Tasso', title: 'Cosa fare', how: `il DAN c&rsquo;&egrave; gi&agrave;, oltre l&rsquo;1:3: ${crBetter ? `con questo rapporto ${crVsCd}.` : 'alza il Tasso.'}` }
              : { cls: 't4', label: 'oltre l&rsquo;1:3', title: 'Va bene', how: crBetter ? `ne hai gi&agrave; in abbondanza: con questo rapporto ${crVsCd}.` : 'il Tasso &egrave; gi&agrave; al massimo: tra i CRIT ora conta solo il DAN da CRIT.' };
      const critRows = [
        ['Base del personaggio', 5, 50],
        ['Ascensione', asc('cr'), asc('cd')],
        [`Arma${w ? ` (${esc(w.n)})` : ''}`, wsub('cr'), wsub('cd')],
        ['Set (bonus fissi)', fixedCr, 0],
        ['Corona (principale)', state.corona === 'cr' ? 31.1 : 0, state.corona === 'cd' ? 62.2 : 0],
        ['Secondarie dei 5 pezzi', Math.max(artCr, 0), Math.max(artCd, 0)],
        ['Altri bonus fissi', xcr, xcd],
      ].filter(([, a2, b2]) => a2 || b2);
      const critSourcesHtml = `
        <details class="bg-critsrc" id="q-critsrc" open>
          <summary>Da dove arrivano Tasso e DAN da CRIT</summary>
          <div class="table-wrap"><table class="guide-table">
            <thead><tr><th scope="col">Fonte</th><th scope="col">${ICON.cr}Tasso</th><th scope="col">${ICON.cd}DAN</th></tr></thead>
            <tbody>
              ${critRows.map(([n, a2, b2]) => `<tr><th scope="row">${n}</th><td>${a2 ? `+${fmt(a2)}%` : '&ndash;'}</td><td>${b2 ? `+${fmt(b2)}%` : '&ndash;'}</td></tr>`).join('')}
              <tr class="is-total"><th scope="row">In schermata</th><td>${fmt(CR)}%</td><td>${fmt(CD)}%</td></tr>
              ${combat.map((f) => `<tr><th scope="row">In combattimento: ${esc(f[0])}</th><td>+${fmt(f[1])}%</td><td>&ndash;</td></tr>`).join('')}
              ${combat.length ? `<tr class="is-total"><th scope="row">In combattimento</th><td>${fmt(combatCr)}%</td><td>${fmt(CD)}%</td></tr>` : ''}
            </tbody>
          </table></div>
          <p class="bg-gain-note">Le righe che puoi cambiare sono la Corona, le secondarie dei pezzi, l&rsquo;arma e il set. Base e ascensione sono fisse.</p>
        </details>`;
      const ratio = CD / Math.max(Math.min(combatCr, 100), 1);
      // con valori a zero un arrotondamento puo dare -0,000..1: si cade sull'ultima fascia
      const [, tier, cls] = BUILD_TIERS.find(([min]) => cv >= min) || BUILD_TIERS[BUILD_TIERS.length - 1];

      // Corona consigliata: Tasso o DAN da CRIT come principale, a parita di secondarie
      const crBase = combatCr - (state.corona === 'cr' ? 31.1 : 0);
      const cdBase = CD - (state.corona === 'cd' ? 62.2 : 0);
      const mWithCr = multiplier(crBase + 31.1, cdBase);
      const mWithCd = multiplier(crBase, cdBase + 62.2);
      const best = mWithCr >= mWithCd ? 'cr' : 'cd';
      const diff = (Math.max(mWithCr, mWithCd) / Math.min(mWithCr, mWithCd) - 1) * 100;
      const BEST_NAME = { cr: 'Tasso di CRIT', cd: 'DAN da CRIT' };
      let coronaRec;
      if (diff < 1) coronaRec = { k: 'pari', title: 'Tasso o DAN da CRIT', text: `Quasi uguali (${fmt(diff)}% di differenza): tieni la Corona con le secondarie migliori.` };
      else if (state.corona === best) coronaRec = { k: best, title: BEST_NAME[best], text: `&Egrave; gi&agrave; la scelta giusta: con ${best === 'cr' ? 'DAN da CRIT' : 'Tasso di CRIT'} faresti circa il <b>${fmt((1 - Math.min(mWithCr, mWithCd) / Math.max(mWithCr, mWithCd)) * 100)}%</b> di danno medio in meno.` };
      else if (state.corona === 'altro' || state.corona === 'em') coronaRec = { k: best, title: BEST_NAME[best], text: `Tra le due Corone CRIT &egrave; la migliore: <b>+${fmt(diff)}%</b> di danno medio rispetto all&rsquo;altra. Tieni la Corona attuale solo se il personaggio non fa danno con i CRIT (supporto, guaritore, reazioni senza CRIT).` };
      else coronaRec = { k: best, title: BEST_NAME[best], text: `Cambiala: con ${BEST_NAME[best]} il danno medio sale di circa il <b>${fmt(diff)}%</b>.`, change: true };
      if (combatCr - (state.corona === 'cr' ? 31.1 : 0) + 31.1 > 100 && best === 'cd' && diff >= 1) coronaRec.text += ' Con il Tasso andresti oltre il 100% in combattimento.';

      const tips = [];
      if (empty) tips.push('Inserisci le statistiche della schermata del personaggio (passo 4), oppure scegli &ldquo;Dai 5 manufatti&rdquo;.');
      else if (bad) tips.push('I CRIT non tornano: controlla Tasso e DAN da CRIT della schermata, la Corona, l&rsquo;arma e gli eventuali bonus fissi.');
      if (combatCr > 100) tips.push(`In combattimento il Tasso di CRIT arriva a <b>${fmt(combatCr)}%</b>: il <b>${fmt(combatCr - 100)}%</b> oltre il 100% &egrave; sprecato. Punta ai DAN da CRIT.`);
      else {
        // "ti serve" solo quando il riquadro del Tasso lo da sotto l'obiettivo (65%)
        const verdict = CD < cdMin - 10
          ? 'sotto l&rsquo;1:2, il minimo per un DPS: tra i CRIT ti servono pi&ugrave; <b>DAN da CRIT</b>.'
          : CD < cdIdeal - 15 ? `${CD < cdMin ? 'circa' : 'sopra'} l&rsquo;1:2, il minimo per un DPS. ${towardIdeal}`
            : CD <= cdIdeal + 0.4 * crCap ? '1:3, l&rsquo;ideale per un DPS.'
              : combatCr < 65 ? 'oltre l&rsquo;1:3: tra i CRIT ti serve pi&ugrave; <b>Tasso</b>.'
                : `oltre l&rsquo;1:3: hai gi&agrave; tanto DAN da CRIT e il Tasso (${fmt(combatCr)}%) &egrave; nell&rsquo;obiettivo.`;
        tips.push(`Rapporto in combattimento 1 : ${fmt(ratio)}: ${verdict}${nextRoll ? ` ${nextRoll}` : ''}`);
      }
      notes.forEach((n) => tips.push(n));

      // Roll Value della build: roll pieni nelle statistiche utili, ricavati dalla schermata
      const sc = scale();
      const twoSets = [state.set1, state.pcs === 2 ? state.set2 : null].filter((x) => x && x !== NONE_SET);
      const setSum = (key) => twoSets.reduce((t, x) => t + (x[key] || 0), 0);
      const MAIN_PCT = { atk: 46.6, hp: 46.6, def: 58.3 };
      const ROLL = { atk: 5.83, hp: 5.83, def: 7.29, em: 23.31 };
      const ASC = { atk: 'atkp', hp: 'hpp', def: 'defp', em: 'em' };
      const xsc = num(cur.xsc);
      const fixedInfo = {}; // parte fissa di ogni statistica, per spiegare quando i conti non tornano
      function subsRolls(key) {
        const total = num(cur[key]);
        if (!total) return null;
        if (key === 'em') {
          const parts = [['principali', ['sands', 'goblet', 'corona'].filter((g) => state[g] === 'em').length * 186.5], ['set', setSum('em2')], ['arma', wsub('em')], ['ascensione', asc('em')], ['base del personaggio', c.em0 || 0], ['bonus extra', sc === 'em' ? xsc : 0]].filter(([, v]) => v);
          const fixedEm = parts.reduce((t, [, v]) => t + v, 0);
          fixedInfo.em = { total, fixed: fixedEm, parts };
          return (total - fixedEm) / ROLL.em;
        }
        const base = { atk: c.atk + (w ? w.atk : 0), hp: c.hp, def: c.def }[key];
        const pct = asc(ASC[key]) + wsub(ASC[key]) + setSum(`${key}2`) + (state.sands === 'scale' ? MAIN_PCT[key] : 0) + (state.goblet === 'scale' ? MAIN_PCT[key] : 0) + xsc;
        const flat = { atk: 311, hp: 4780, def: 0 }[key];
        const fixed = base * (1 + pct / 100) + flat;
        fixedInfo[key] = { total, fixed, parts: [['base', base], ['bonus fissi', base * pct / 100], [key === 'atk' ? 'Piuma' : 'Fiore', flat]].filter(([, v]) => v) };
        return ((total - fixed) / base * 100) / ROLL[key];
      }
      const rollParts = [['CRIT', Math.max(artCr, 0) / 3.89 + Math.max(artCd, 0) / 7.77]];
      const scRolls = subsRolls(SCALES[sc][1]);
      if (scRolls !== null) rollParts.push([SCALE_PCT[sc], scRolls]);
      const style = STYLES.find((x) => x.k === state.style);
      if (style.em && sc !== 'em') { const e = subsRolls('em'); if (e !== null) rollParts.push(['Maestria', e]); }
      const rvBad = rollParts.some(([, r]) => r < -0.6);
      const STAT_NAME_SCREEN = { atk: 'ATT', hp: 'PS', def: 'DIF', em: 'Maestria' };
      const rvWhy = Object.entries(fixedInfo).filter(([, x]) => x.total < x.fixed - 1).map(([k, x]) =>
        `${STAT_NAME_SCREEN[k]} ${state.mode === 'avanzato' ? 'calcolata' : 'in schermata'} <b>${fmt(x.total, 0)}</b>, ma la parte fissa &egrave; gi&agrave; <b>${fmt(x.fixed, 0)}</b> (${x.parts.map(([n, v]) => `${n} ${fmt(v, 0)}`).join(' + ')}): controlla il valore, le principali e i set.`);
      if (rvWhy.length) tips.unshift(...rvWhy);
      const rolls = rollParts.reduce((t, [, r]) => t + Math.max(r, 0), 0);
      const RV_TIERS = [[30, 'top', 't5'], [25, 'ottimo', 't4'], [20, 'buono', 't3'], [15, 'discreto', 't2'], [0, 'basso', 't1']];
      const [, rvTier, rvCls] = RV_TIERS.find(([min]) => rolls >= min) || RV_TIERS[RV_TIERS.length - 1];

      out.className = `bg-quick-out ${bad ? 't1' : cls}`;
      out.innerHTML = `
        <div class="bg-kpis" id="q-kpis">
          <div class="bg-kpi ${bad ? 't1' : cls}">
            <span>${ICON.star}CV dei manufatti</span>
            <b>${bad ? '&ndash;' : fmt(cv)}</b>
            <strong>${empty ? 'inserisci le statistiche' : bad ? 'i CRIT non tornano' : tier}</strong>
            <i class="bg-meter" aria-hidden="true"><i style="width:${bad ? 0 : Math.min(Math.max(cv, 0) / 310, 1) * 100}%"></i>${[180, 210, 240, 270].map((t) => `<em style="left:${t / 3.1}%"></em>`).join('')}</i>
            <small>${ICON.cr}+${fmt(Math.max(artCr, 0))}% &middot; ${ICON.cd}+${fmt(Math.max(artCd, 0))}% dalle secondarie${coronaCv ? ` &middot; Corona ${state.corona === 'cr' ? 'Tasso' : 'DAN'} +${fmt(coronaCv)} CV` : ''}</small>
            <p class="bg-kpi-how"><b>Cosa conta:</b> Tasso e DAN da CRIT dei 5 pezzi, come su Akasha: i roll nelle secondarie pi&ugrave; la principale della Corona se &egrave; Tasso o DAN da CRIT (+62,2). Per alzarlo servono pezzi con pi&ugrave; CRIT (vedi i pezzi e &ldquo;Rimodella&rdquo;).</p>
          </div>
          <div class="bg-kpi ${bad || rvBad ? 't1' : rvCls}">
            <span>${ICON.star}Roll Value della build</span>
            <b>${bad || rvBad ? '&ndash;' : `${fmt(rolls * 100, 0)}%`}</b>
            <strong>${empty ? 'inserisci le statistiche' : bad || rvBad ? 'i conti non tornano' : `${rvTier} &middot; ${fmt(rolls)} roll su 45`}</strong>
            <i class="bg-meter" aria-hidden="true"><i style="width:${bad || rvBad ? 0 : Math.min(rolls / 45, 1) * 100}%"></i></i>
            <small>${rollParts.map(([n, r]) => `${n} ${fmt(Math.max(r, 0))}`).join(' &middot; ')}</small>
            <p class="bg-kpi-how"><b>Cosa conta:</b> i roll nelle secondarie utili a questo personaggio (CRIT, ${SCALE_PCT[sc]}${rollParts.some(([n]) => n === 'Maestria') && sc !== 'em' ? ', Maestria' : ''}). Per alzarlo guarda &ldquo;Cosa aumentare&rdquo;.</p>
          </div>
          <div class="bg-kpi ${critState.cls}">
            <span>${ICON.cr}Tasso in combattimento</span>
            <b>${fmt(combatCr)}%</b>
            <strong>${critState.label}</strong>
            <i class="bg-meter" aria-hidden="true"><i style="width:${Math.min(combatCr, 100)}%"></i>${[50, 65].map((t) => `<em style="left:${t}%"></em>`).join('')}</i>
            <small>obiettivo 65&ndash;100% in combattimento</small>
            <p class="bg-kpi-how"><b>${critState.title}:</b> ${critState.how} <a href="#q-critsrc">Da dove arriva &darr;</a></p>
          </div>
          <div class="bg-kpi ${cdState.cls}">
            <span>${ICON.cd}DAN da CRIT</span>
            <b>${fmt(CD)}%</b>
            <strong>${cdState.label}</strong>
            <i class="bg-meter" aria-hidden="true"><i style="width:${Math.min(CD / Math.max(3.5 * crCap, 1), 1) * 100}%"></i>${[2, 3].map((t) => `<em style="left:${(t / 3.5) * 100}%"></em>`).join('')}</i>
            <small>minimo 1:2 = ${fmt(cdMin, 0)}%, ideale 1:3 = ${fmt(cdIdeal, 0)}% (ora 1 : ${fmt(ratio)})</small>
            <p class="bg-kpi-how"><b>${cdState.title}:</b> ${cdState.how} <a href="#q-critsrc">Da dove arriva &darr;</a></p>
          </div>
        </div>
        ${bad || empty ? '' : critSourcesHtml}
        ${bad ? '' : `<div class="bg-corona-rec${coronaRec.change ? ' is-change' : ''}" id="q-corona"><img src="assets/img/guides/build/slot-circlet.webp" alt="" width="96" height="96" /><span><small>Corona consigliata</small><strong>${coronaRec.k === 'pari' ? '' : ICON[coronaRec.k]}${coronaRec.title}</strong><em>${coronaRec.text}</em></span></div>`}
        ${gainsHtml(gains)}
        ${pieceBanner()}
        ${guideHtml({ sc, combatCr, bad })}
        <ul class="bg-tips">${tips.map((t) => `<li>${t}</li>`).join('')}</ul>
        ${combat.length ? `<p class="bg-out-foot">Bonus in combattimento contati: ${combat.map((f) => `${esc(f[0])} +${f[1]}%${f[2] ? ` (${f[2]})` : ''}`).join('; ')}.</p>` : ''}`;
    }

    // CV e Roll Value di ogni pezzo (solo modalita avanzata) e pezzo da cambiare per primo
    // Cosa aumentare: quanto sale il danno medio con un roll medio (85% del massimo) di ogni statistica
    function rollGains(combatCr, CD) {
      const c = state.char; const w = state.weapon; const sc = scale(); const k = SCALES[sc][1];
      const S = num(cur[k]); const EM = num(cur.em);
      if (!S) return null;
      const base = { atk: c.atk + (w ? w.atk : 0), hp: c.hp, def: c.def }[k];
      // Bonus della Maestria come in Genshin Optimizer (libs/gi/wr/src/formula.ts e reaction/special.ts):
      // amplificative 1 + 25/9 * M/(M+1400); Lunari e Stellari 1 + 6 * M/(M+2000) (bonus dei set esclusi)
      const amp = state.style === 'amp';
      const lunarLike = state.style === 'lunar' || state.style === 'stellar';
      const emF = amp ? (em) => 1 + 25 / 9 * em / (em + 1400) : lunarLike ? (em) => 1 + 6 * em / (em + 2000) : () => 1;
      const usesEm = amp || lunarLike;
      // Chi scala sulla Maestria: la Maestria e' insieme statistica di danno e bonus della reazione
      const D = (s, cr, cd, em) => s * (1 + Math.min(Math.max(cr, 0), 100) / 100 * cd / 100) * emF(sc === 'em' ? s : em);
      const R = ROLL_AVG;
      const d0 = D(S, combatCr, CD, EM);
      const items = [];
      items.push(['cr', 'Tasso di CRIT', D(S, combatCr + 3.89 * R, CD, EM) / d0 - 1, combatCr >= 100 ? 'gi&agrave; al 100% in combattimento' : '']);
      items.push(['cd', 'DAN da CRIT', D(S, combatCr, CD + 7.77 * R, EM) / d0 - 1, '']);
      const emWhy = amp ? 'se tutti i colpi fanno Vaporizzazione o Fusione' : lunarLike ? `bonus alle reazioni ${state.style === 'lunar' ? 'Lunari' : 'Stellari'}: 6 &times; M / (M + 2000)` : '';
      if (sc === 'em') items.push(['em', 'Maestria', D(S + 23.31 * R, combatCr, CD, EM) / d0 - 1, usesEm ? `statistica di danno e ${emWhy}` : 'statistica di danno']);
      else items.push([{ atk: 'atkp', hp: 'hpp', def: 'defp' }[sc], SCALE_PCT[sc], D(S + base * (sc === 'def' ? 7.29 : 5.83) * R / 100, combatCr, CD, EM) / d0 - 1, '']);
      if (usesEm && sc !== 'em') items.push(['em', 'Maestria', D(S, combatCr, CD, EM + 23.31 * R) / d0 - 1, EM ? emWhy : `${emWhy} &middot; inserisci la Maestria per un valore preciso`]);
      items.sort((a, b) => b[2] - a[2]);
      return { items, usesEm };
    }
    function gainsHtml(gains) {
      if (!gains) return '';
      const { items, usesEm } = gains;
      const c = state.char; const R = ROLL_AVG;
      const top = Math.max(...items.map((x) => x[2]), 0.0001);
      const g = GUIDE[c.id || c.i];
      const er = num(cur.er);
      const erMiss = g && g.ricarica && er && er < g.ricarica[0] - 0.5 ? g.ricarica[0] - er : 0;
      const style = STYLES.find((x) => x.k === state.style);
      const emNote = usesEm ? `<p class="bg-gain-note">${ICON.em}Maestria calcolata con le formule di Genshin Optimizer, senza i bonus ai DAN della reazione dei set e del team: con quei bonus ogni punto di Maestria rende un po&rsquo; meno.</p>` : '';
      return `
        <div class="bg-gains" id="q-gains">
          <div class="bg-guide-head"><span><small>Cosa aumentare</small><strong>Il prossimo roll che rende di pi&ugrave;</strong></span></div>
          ${erMiss ? `<p class="bg-gain-er">${ICON.er}<span><b>Prima la Ricarica di energia:</b> ti manca circa il ${fmt(erMiss)}% per arrivare al ${g.ricarica[0]}% consigliato, cio&egrave; ${Math.ceil(erMiss / (6.48 * R))} roll. Senza Tecnica suprema pronta il resto conta meno.</span></p>` : ''}
          <ol class="bg-gain-list">
            ${items.map(([ic, name, v, note], i) => `
              <li class="${i === 0 && v > 0 ? 'is-best' : ''}">
                <span class="bg-gain-name">${ICON[ic]}${name}</span>
                <i class="bg-meter" aria-hidden="true"><i style="width:${Math.max(v, 0) / top * 100}%"></i></i>
                <b>${v > 0 ? `+${fmt(v * 100)}%` : '0%'}</b>
                ${note ? `<small>${note}</small>` : ''}
              </li>`).join('')}
          </ol>
          <p class="bg-gain-note">Aumento del danno medio con un roll medio (85% del massimo) in ciascuna statistica, a parit&agrave; di tutto il resto.</p>
          ${emNote}
        </div>`;
    }

    function pieceBanner() {
      if (state.mode !== 'avanzato') return '';
      const sc = scale();
      const showEm = STYLES.find((x) => x.k === state.style).em && sc !== 'em';
      const ROLL = { atk: 5.83, hp: 5.83, def: 7.29, em: 23.31 };
      const rows = pieces.map((x, i) => {
        const cr = i === 4 && state.corona === 'cr' ? 0 : num(x.cr);
        const cd = i === 4 && state.corona === 'cd' ? 0 : num(x.cd);
        const cv = 2 * cr + cd;
        const rv = (cr / 3.89 + cd / 7.77 + num(x.sc) / ROLL[sc] + (showEm ? num(x.em) / 23.31 : 0)) * 100;
        // Rimodellare? Si guardano le 2 secondarie utili migliori: quanti potenziamenti hanno preso
        // [nome, valore in roll massimi, roll]: roll esatti se il pezzo viene dalla vetrina, altrimenti stimati dal valore
        const nOf = (k, ratio) => (x.n && x.n[k] != null ? x.n[k] : estRolls(ratio, 1));
        const useful = [['Tasso di CRIT', cr / 3.89, 'cr'], ['DAN da CRIT', cd / 7.77, 'cd'], [SCALE_PCT[sc], num(x.sc) / ROLL[sc], 'sc'], showEm ? ['Maestria', num(x.em) / 23.31, 'em'] : null]
          .filter((u) => u && u[1] > 0).map((u) => [u[0], u[1], nOf(u[2], u[1])]).sort((a, b) => b[2] - a[2] || b[1] - a[1]);
        let verdict = null;
        if (rv > 0) {
          if (useful.length < 2) verdict = { k: 'swap', label: 'Sostituisci', text: 'ha meno di 2 secondarie utili: la Polvere dell&rsquo;illuminazione non basta, serve un pezzo nuovo (anche dal Trasmutatore con l&rsquo;Elisir santificatore).' };
          else {
            const two = useful.slice(0, 2);
            const ups = Math.max(0, two[0][2] + two[1][2] - 2); // roll sulle due migliori, tolti i 2 valori iniziali
            const names = `${two[0][0]} e ${two[1][0]}`;
            if (ups <= 1) verdict = { k: 'reshape', label: 'Rimodella', text: `${ups === 0 ? 'nessun potenziamento' : 'solo 1 potenziamento'} su ${names}: rimodellandolo con la Polvere dell&rsquo;illuminazione scegli queste due e ne hai almeno 2.` };
            else if (ups === 2) verdict = { k: 'maybe', label: 'Valuta', text: `circa 2 potenziamenti su ${names}: rimodellare conviene solo con il rimodellamento Avanzato (almeno 3) o Decretato (almeno 4).` };
            else verdict = { k: 'keep', label: 'Tieni', text: `circa ${ups} potenziamenti su ${names}: rimodellarlo rischia di peggiorarlo.` };
          }
        }
        return { i, cv, rv, verdict };
      });
      const cards = Array.from(form.querySelectorAll('#q-piece-cards .bg-slot'));
      const filled = rows.filter((r) => r.rv > 0).length;
      const weakest = filled === 5 ? rows.reduce((m, r) => (r.rv < m.rv ? r : m)) : null;
      // il pezzo piu debole con i roll gia buoni non si rimodella: serve un pezzo nuovo (niente "Tieni" accanto a "piu debole")
      if (weakest && weakest.verdict && weakest.verdict.k === 'keep') weakest.chip = { k: 'swap', label: 'Pezzo nuovo', text: `${weakest.verdict.text} Ma &egrave; il pi&ugrave; debole della build: per migliorarlo serve un pezzo nuovo con pi&ugrave; secondarie utili.` };
      rows.forEach((r) => {
        const el = cards[r.i];
        if (!el) return;
        // giudizio come su Akasha: la Corona con principale CRIT vale 7,77 CV in piu (il CV mostrato resta quello delle secondarie)
        const critCirclet = r.i === 4 && (state.corona === 'cr' || state.corona === 'cd');
        const evalCv = r.cv + (critCirclet ? CRIT_CIRCLET_CV : 0);
        const cls = ([[40, 't5'], [35, 't4'], [25, 't3'], [15, 't2']].find(([min]) => evalCv >= min) || [0, 't1'])[1];
        el.className = `bg-slot ${cls}${weakest && r.i === weakest.i ? ' is-weakest' : ''}`;
        el.querySelector('.bg-weak-tag').hidden = !(weakest && r.i === weakest.i);
        el.querySelector('.bg-slot-cv b').textContent = fmt(r.cv);
        el.querySelector('.bg-slot-cv small').textContent = `CV${critCirclet && r.cv > 0 ? ` (+${fmt(CRIT_CIRCLET_CV, 2)})` : ''} · ${fmt(r.rv, 0)}% RV`;
        el.querySelector('.bg-slot-cv').title = critCirclet ? `Corona CRIT: come su Akasha, nel giudizio del pezzo vale ${fmt(CRIT_CIRCLET_CV, 2)} CV in più (${fmt(evalCv)}), perché non può avere tra le secondarie la statistica della principale.` : '';
        el.querySelector('.bg-slot-cv .bg-meter > i').style.width = `${Math.min(evalCv / 54.4, 1) * 100}%`;
        const chip = el.querySelector('.bg-verdict-chip');
        const v = r.chip || r.verdict;
        chip.className = `bg-verdict-chip${v ? ` is-${v.k}` : ''}`;
        chip.textContent = v ? v.label : '';
        chip.title = v ? v.text.replace(/&rsquo;/g, '\u2019').replace(/&egrave;/g, '\u00e8').replace(/&ugrave;/g, '\u00f9') : '';
      });
      if (!weakest) return '<p class="bg-out-foot">Compila tutti e 5 i pezzi per sapere quale cambiare per primo.</p>';
      const [name, icon] = SLOT_INFO[weakest.i];
      const others = rows.filter((r) => r.verdict && r.i !== weakest.i && (r.verdict.k === 'reshape' || r.verdict.k === 'swap'));
      return `<div class="bg-corona-rec is-change" id="q-weakest"><img src="assets/img/guides/build/slot-${icon}.webp" alt="" width="96" height="96" /><span><small>Pezzo da cambiare per primo</small><strong>${name}${weakest.verdict ? ` &middot; ${weakest.verdict.k === 'keep' ? 'cerca un pezzo migliore' : weakest.verdict.label.toLowerCase()}` : ''}</strong><em>&Egrave; il pi&ugrave; debole (${fmt(weakest.cv)} CV, ${fmt(weakest.rv, 0)}% di Roll Value)${weakest.verdict ? (weakest.verdict.k === 'keep' ? `: i suoi roll sono gi&agrave; finiti bene (${weakest.verdict.text.replace(': rimodellarlo rischia di peggiorarlo.', '')}), quindi rimodellarlo non serve. Per migliorarlo serve un pezzo nuovo con pi&ugrave; secondarie utili.` : `: ${weakest.verdict.text}`) : '.'}${others.length ? ` Da rivedere anche: ${others.map((r) => `${SLOT_INFO[r.i][0]} (${r.verdict.label.toLowerCase()})`).join(', ')}.` : ''}</em></span></div>`;
    }

    // ---- Scheda del personaggio: cosa vuole e cosa manca ----
    const codeChip = (code) => {
      const [label, ic] = CODE[code] || [code, null];
      return `<span class="bg-code">${ic && ICON[ic] ? ICON[ic] : ''}${label}</span>`;
    };
    function guideHtml({ sc, combatCr, bad }) {
      const g = GUIDE[state.char.id || state.char.i];
      if (!g) return `<div class="bg-guide is-empty" id="q-guide"><p>Per <b>${esc(state.char.n)}</b> non c&rsquo;&egrave; ancora una scheda con le statistiche consigliate.</p></div>`;
      const pctCode = { atk: 'atkp', hp: 'hpp', def: 'defp', em: 'em' }[sc];
      const mine = {
        sabbie: { scale: pctCode, em: 'em', er: 'er' }[state.sands] || null,
        calice: { dmg: 'dmg', scale: pctCode, em: 'em' }[state.goblet] || null,
        corona: { cr: 'cr', cd: 'cd', em: 'em' }[state.corona] || null,
      };
      const checks = [];
      [['sabbie', 'Sabbie', 'sands'], ['calice', 'Calice', 'goblet'], ['corona', 'Corona', 'circlet']].forEach(([k, name, icon]) => {
        const rec = g[k] || [];
        if (!rec.length) return;
        const img = `<img src="assets/img/guides/build/slot-${icon}.webp" alt="" width="96" height="96" class="bg-ico-img" />`;
        if (!mine[k]) checks.push(['info', `${img}${name}: controlla che sia ${rec.map((c) => CODE[c] ? CODE[c][0] : c).join(' o ')}.`]);
        else if (rec.includes(mine[k])) checks.push(['ok', `${img}${name} ${CODE[mine[k]][0]}: giusta.`]);
        else checks.push(['miss', `${img}${name}: meglio ${rec.slice(0, 2).map((c) => `<b>${CODE[c] ? CODE[c][0] : c}</b>`).join(' o ')} invece di ${CODE[mine[k]][0]}.`]);
      });
      const er = num(cur.er);
      if (g.ricarica && er) {
        const [min, max] = g.ricarica;
        if (er < min - 0.5) checks.push(['miss', `${ICON.er}Ricarica ${fmt(er)}%: te ne manca circa il <b>${fmt(min - er)}%</b> (consigliata ${min}&ndash;${max}%).`]);
        else if (er > max + 15) checks.push(['info', `${ICON.er}Ricarica ${fmt(er)}%: oltre il necessario (${min}&ndash;${max}%), puoi spostare roll nel danno.`]);
        else checks.push(['ok', `${ICON.er}Ricarica ${fmt(er)}%: nell&rsquo;intervallo consigliato (${min}&ndash;${max}%).`]);
      }
      const em = num(cur.em);
      if (g.maestria && em) {
        if (em < g.maestria - 10) checks.push(['miss', `${ICON.em}Maestria ${fmt(em, 0)}: te ne mancano circa <b>${fmt(g.maestria - em, 0)}</b> (obiettivo in schermata ${g.maestria}).`]);
        else checks.push(['ok', `${ICON.em}Maestria ${fmt(em, 0)}: obiettivo in schermata ${g.maestria} raggiunto.`]);
      }
      if (g.crit === false) checks.push(['info', `${ICON.cr}Per questo personaggio i CRIT non sono la priorit&agrave;: CV e consigli sui CRIT contano poco.`]);
      // Prossimi roll: priorita della scheda, tolte le statistiche gia a posto
      const done = new Set();
      if (g.ricarica && er >= g.ricarica[0]) done.add('er');
      if (g.maestria && em >= g.maestria - 10) done.add('em');
      if (!bad && combatCr >= 95) done.add('cr');
      const next = (g.secondarie || []).filter((c) => !done.has(c)).slice(0, 3);
      const hosts = (g.fonti || []).map((u) => { try { return [u, new URL(u).hostname.replace(/^www\./, '')]; } catch (e) { return null; } }).filter(Boolean);
      const ICONS = { ok: '&#10003;', miss: '&#10007;', info: 'i' };
      return `
        <div class="bg-guide" id="q-guide">
          <div class="bg-guide-card">
            <div class="bg-guide-head"><img src="assets/img/characters/${state.char.i}.webp" alt="" width="256" height="256" /><span><small>Cosa vuole</small><strong>${esc(state.char.n)}</strong><em>${(g.ruoli || []).map((r) => ROLE[r] || r).join(' &middot; ')}</em></span><b class="bg-trust is-${esc(g.affidabilita || 'media')}">affidabilit&agrave; ${esc(g.affidabilita || 'media')}</b></div>
            <dl class="bg-guide-list">
              <dt><img src="assets/img/guides/build/slot-sands.webp" alt="" width="96" height="96" class="bg-ico-img" />Sabbie</dt><dd>${(g.sabbie || []).map(codeChip).join('') || '&ndash;'}</dd>
              <dt><img src="assets/img/guides/build/slot-goblet.webp" alt="" width="96" height="96" class="bg-ico-img" />Calice</dt><dd>${(g.calice || []).map(codeChip).join('') || '&ndash;'}</dd>
              <dt><img src="assets/img/guides/build/slot-circlet.webp" alt="" width="96" height="96" class="bg-ico-img" />Corona</dt><dd>${(g.corona || []).map(codeChip).join('') || '&ndash;'}</dd>
              <dt>${ICON.star}Secondarie</dt><dd>${(g.secondarie || []).map(codeChip).join('<i>&rsaquo;</i>') || '&ndash;'}</dd>
              ${g.ricarica ? `<dt>${ICON.er}Ricarica</dt><dd>${g.ricarica[0]}&ndash;${g.ricarica[1]}%</dd>` : ''}
              ${g.maestria || g.maestria_team ? `<dt>${ICON.em}Maestria</dt><dd>${g.maestria ? `${g.maestria} <small>in schermata</small>` : ''}${g.maestria && g.maestria_team ? '<i>&middot;</i>' : ''}${g.maestria_team ? `${[].concat(g.maestria_team).filter((v, i, a) => a.indexOf(v) === i).join('&ndash;')} <small>obiettivo delle guide, in combattimento con i buff</small>` : ''}</dd>` : ''}
            </dl>
            ${g.note ? `<p class="bg-guide-note">${esc(g.note)}</p>` : ''}
            ${hosts.length ? `<p class="bg-guide-src">Fonti: ${hosts.map(([u, h]) => `<a href="${esc(u)}" rel="noopener" target="_blank">${esc(h)}</a>`).join(', ')}</p>` : ''}
          </div>
          <div class="bg-guide-card">
            <div class="bg-guide-head"><span><small>La tua build</small><strong>Cosa manca e cosa migliorare</strong></span></div>
            <ul class="bg-checks-list">${checks.map(([k, t]) => `<li class="is-${k}"><span>${ICONS[k]}</span><div>${t}</div></li>`).join('')}</ul>
            ${next.length ? `<p class="bg-next"><small>Priorit&agrave; secondo le guide</small>${next.map(codeChip).join('')}</p>` : ''}
          </div>
        </div>`;
    }

    // ---- Eventi ----
    form.addEventListener('input', (e) => {
      const t = e.target;
      if (t.name && t.name in values) {
        values[t.name] = t.value;
        form.querySelectorAll(`input[name="${t.name}"]`).forEach((x) => { if (x !== t) x.value = t.value; });
        update();
      }
    });
    form.querySelector('[data-q-clear]').addEventListener('click', () => { pieces = emptyPieces(); relics = [null, null, null, null, null]; drawPieces(); update(); });
    form.querySelectorAll('[data-q-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.qMode)));

    // ---- Importa dalla vetrina (Enka.network) ----
    // Vetrina aggiornata tramite il proxy (data-enka-proxy sul modulo: Cloudflare Worker in tools/enka-proxy/,
    // perche Enka non permette richieste dirette dal browser); se Enka non risponde, la vetrina salvata nel sito.
    const ENKA_PROXY = (form.dataset.enkaProxy || '').trim();
    let enkaMap = null;
    const uidStatus = form.querySelector('#q-uid-status');
    const uidChars = form.querySelector('#q-uid-chars');
    let showcase = [];
    const ENKA_ERR = { 400: 'UID non valido.', 404: 'Questo UID non esiste.', 424: 'Enka.network &egrave; in manutenzione dopo un aggiornamento del gioco: riprova pi&ugrave; tardi.', 429: 'Troppe richieste: aspetta un minuto e riprova.', 500: 'Errore di Enka.network: riprova pi&ugrave; tardi.', 503: 'Enka.network non risponde: riprova pi&ugrave; tardi.' };
    const uidBuilds = form.querySelector('#q-uid-builds');
    function setUidStatus(html, kind) { uidStatus.innerHTML = html; uidStatus.className = `bg-uid-status${kind ? ` is-${kind}` : ''}`; }
    // Fonte dell'import: Enka (vetrina attuale) o Akasha (build salvate); la scelta resta nel browser
    const SRC_KEY = 'juanlab-uid-source';
    let uidSource = 'enka';
    try { if (localStorage.getItem(SRC_KEY) === 'akasha') uidSource = 'akasha'; } catch (e) { /* archiviazione non disponibile */ }
    let uidRun = 0; // ogni ricerca annulla le risposte di quelle precedenti
    function paintSource() {
      form.querySelectorAll('[data-uid-src]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.uidSrc === uidSource)));
    }
    form.querySelectorAll('[data-uid-src]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.uidSrc === uidSource) return;
      uidSource = b.dataset.uidSrc;
      try { localStorage.setItem(SRC_KEY, uidSource); } catch (e) { /* archiviazione non disponibile */ }
      uidRun++;
      paintSource();
      uidChars.innerHTML = ''; uidBuilds.innerHTML = ''; setUidStatus('');
    }));
    paintSource();
    function lookupUid() {
      uidRun++;
      uidBuilds.innerHTML = '';
      return uidSource === 'akasha' ? lookupAkasha() : lookupEnka();
    }
    async function lookupEnka() {
      const uid = form.querySelector('#q-uid').value.replace(/\D/g, '');
      uidChars.innerHTML = '';
      if (!/^\d{9,10}$/.test(uid)) { setUidStatus('Scrivi un UID di 9 o 10 cifre.', 'err'); return; }
      setUidStatus('Cerco la vetrina&hellip;');
      const run = uidRun;
      try {
        if (!enkaMap) enkaMap = await fetch('assets/data/enka-map.json').then((r) => r.json());
        let data = null; let from = ''; let liveErr = '';
        // 1) vetrina aggiornata tramite il proxy (Cloudflare Worker), 2) se Enka non risponde, quella salvata nel sito
        if (ENKA_PROXY) {
          try {
            const r = await fetch(ENKA_PROXY.replace('{uid}', uid));
            if (r.ok) { data = await r.json(); from = 'da Enka.network, aggiornata ora'; }
            else liveErr = ENKA_ERR[r.status] || `Errore ${r.status} da Enka.network.`;
            if (r.status === 400 || r.status === 404) { if (run === uidRun) setUidStatus(liveErr, 'err'); return; }
          } catch (e) { liveErr = 'Enka.network non risponde.'; }
        }
        if (!data) {
          const cached = await fetch(`assets/data/showcase/${uid}.json`).catch(() => null);
          if (cached && cached.ok) { data = await cached.json(); from = `salvata nel sito il ${data.aggiornato.split('-').reverse().join('/')}${liveErr ? ', perch&eacute; Enka.network ora non risponde' : ''}`; }
        }
        if (run !== uidRun) return; // nel frattempo hai cambiato fonte o rifatto la ricerca
        if (!data) { setUidStatus(liveErr || 'Non trovo la vetrina di questo UID.', 'err'); return; }
        const list = data.avatarInfoList || [];
        if (!list.length) { setUidStatus('La vetrina &egrave; vuota oppure i dettagli dei personaggi sono nascosti nelle impostazioni del gioco.', 'err'); return; }
        showcase = list.map((a) => {
          const key = a.skillDepotId && enkaMap[`${a.avatarId}-${a.skillDepotId}`] ? `${a.avatarId}-${a.skillDepotId}` : String(a.avatarId);
          const ch = DATA.chars.find((c) => (c.id || c.i) === enkaMap[key]);
          return ch ? { a, ch } : null;
        }).filter(Boolean);
        const pl = data.player || data.playerInfo || {}; // vetrina salvata: player; Enka: playerInfo
        const name = pl.nickname ? `<b>${esc(pl.nickname)}</b> &middot; ` : '';
        setUidStatus(`${name}${showcase.length} personaggi in vetrina (${from}). Scegline uno:`, 'ok');
        uidChars.innerHTML = showcase.map(({ ch }, i) => `<button type="button" data-uid-i="${i}"><img src="assets/img/characters/${ch.i}.webp" alt="" width="256" height="256" />${esc(ch.n)}</button>`).join('');
      } catch (e) {
        if (run === uidRun) setUidStatus('Non riesco a leggere la vetrina: controlla la connessione e riprova.', 'err');
      }
    }
    const pctStr = (v) => (v * 100).toFixed(1).replace('.', ',');
    function applyShowcase(i) {
      const { a, ch } = showcase[i];
      applyAvatar(a, ch, { from: 'enka', label: `Importato <b>${esc(ch.n)}</b>` });
      uidChars.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.uidI === i)));
    }
    // Riempie il calcolatore da un personaggio nel formato di Enka (avatarInfoList); le build di Akasha
    // vengono prima convertite in questo formato (akashaAvatar), cosi le due fonti seguono la stessa strada
    function applyAvatar(a, ch, { from, label }) {
      relicFrom = from;
      state.char = ch; state.scale = null; pChar.set(ch, true); syncWeapons();
      const items = a.equipList.map((e) => e.flat);
      const wf = items.find((f) => f.itemType === 'ITEM_WEAPON');
      const wpn = wf && DATA.weapons.find((w) => w.i === wf.icon);
      if (wpn) { state.weapon = wpn; pWeapon.set(wpn, true); }
      const relicEq = a.equipList.filter((e) => e.flat.itemType === 'ITEM_RELIQUARY');
      const relicFlat = relicEq.map((e) => e.flat);
      // set: 4 pezzi dello stesso set, oppure 2 + 2
      const count = {};
      relicFlat.forEach((f) => { const id = f.icon.split('_')[2]; count[id] = (count[id] || 0) + 1; });
      const bySet = Object.entries(count).sort((x, y) => y[1] - x[1]);
      const setOf = (id) => SETS.find((x) => x.i && x.i.split('_')[2] === id) || NONE_SET;
      if (bySet[0] && bySet[0][1] >= 4) { state.set1 = setOf(bySet[0][0]); state.pcs = 4; state.set2 = NONE_SET; }
      else { state.pcs = 2; state.set1 = bySet[0] && bySet[0][1] >= 2 ? setOf(bySet[0][0]) : NONE_SET; state.set2 = bySet[1] && bySet[1][1] >= 2 ? setOf(bySet[1][0]) : NONE_SET; }
      // principali e secondarie
      const sc = scale();
      const PCT = { atk: 'FIGHT_PROP_ATTACK_PERCENT', hp: 'FIGHT_PROP_HP_PERCENT', def: 'FIGHT_PROP_DEFENSE_PERCENT' }[sc];
      const EMK = 'FIGHT_PROP_ELEMENT_MASTERY';
      const SLOT = { EQUIP_BRACER: 0, EQUIP_NECKLACE: 1, EQUIP_SHOES: 2, EQUIP_RING: 3, EQUIP_DRESS: 4 };
      pieces = emptyPieces();
      relics = [null, null, null, null, null];
      state.sands = 'altro'; state.goblet = 'altro'; state.corona = 'altro';
      relicEq.forEach((e) => {
        const f = e.flat;
        const i2 = SLOT[f.equipType];
        if (i2 === undefined) return;
        // roll di ogni secondaria: esatti da appendPropIdList (vetrina aggiornata), altrimenti stimati dal valore
        const rarity = f.rankLevel || 5;
        const ids = (e.reliquary && e.reliquary.appendPropIdList) || [];
        const exactN = {};
        ids.forEach((id) => { const k = ROLL_CODE[Math.floor(id / 10) % 1000]; if (k) exactN[k] = (exactN[k] || 0) + 1; });
        const subsIn = (f.reliquarySubstats || []).map((x) => x.appendPropId);
        const exact = ids.length > 0 && subsIn.every((k) => exactN[k]) && Object.keys(exactN).length === subsIn.length;
        const rollsOf = (k, v) => (exact ? exactN[k] : estRolls(v, MAXROLL[rarity][k]));
        relics[i2] = {
          icon: f.icon, rarity, exact, level: Math.max(0, ((e.reliquary && e.reliquary.level) || 1) - 1),
          set: setOf(f.icon.split('_')[2]).n === NONE_SET.n ? 'Set sconosciuto' : setOf(f.icon.split('_')[2]).n,
          main: [f.reliquaryMainstat.mainPropId, f.reliquaryMainstat.statValue],
          subs: (f.reliquarySubstats || []).map(({ appendPropId: k, statValue: v }) => [k, v, rollsOf(k, v), !exact]),
        };

        const m = f.reliquaryMainstat.mainPropId;
        if (i2 === 2) state.sands = m === PCT ? 'scale' : m === EMK ? 'em' : m === 'FIGHT_PROP_CHARGE_EFFICIENCY' ? 'er' : 'altro';
        if (i2 === 3) state.goblet = /_ADD_HURT$/.test(m) ? 'dmg' : m === PCT ? 'scale' : m === EMK ? 'em' : 'altro';
        if (i2 === 4) state.corona = m === 'FIGHT_PROP_CRITICAL' ? 'cr' : m === 'FIGHT_PROP_CRITICAL_HURT' ? 'cd' : m === EMK ? 'em' : 'altro';
      });
      fillFromRelics();
      // statistiche della schermata (una build di Akasha senza statistiche le ricava dai pezzi, piu sotto)
      const fp = a.fightPropMap;
      if (fp) Object.assign(values, { cr: pctStr(fp['20']), cd: pctStr(fp['22']), hp: String(Math.round(fp['2000'])), atk: String(Math.round(fp['2001'])), def: String(Math.round(fp['2002'])), em: String(Math.round(fp['28'] || 0)), er: fp['23'] ? pctStr(fp['23']) : '' });
      else values.er = '';
      form.querySelectorAll('input[name="er"]').forEach((x) => { x.value = values.er; });
      // Bonus fissi non visibili nei pezzi (passive dell'arma, costellazioni, talenti): la differenza tra la schermata
      // e il totale ricostruito da base, ascensione, arma, set, principali e secondarie. Cosi le due viste coincidono.
      // Stile di gioco: se il 4pz vale solo con uno stile (Lunare, Stellare) si usa quello, altrimenti quello scelto da te
      const style4 = state.pcs === 4 && state.set1 && state.set1.style4;
      state.style = style4 || state.styleUser;
      values.xcr = ''; values.xcd = ''; values.xsc = '';
      const rebuilt = synth();
      if (!fp) ['cr', 'cd', 'atk', 'hp', 'def', 'em'].forEach((k) => { values[k] = String(rebuilt[k]).replace('.', ','); });
      const extra = (d) => (d >= 0.3 ? d.toFixed(1).replace('.', ',') : '');
      values.xcr = extra(num(values.cr) - num(rebuilt.cr));
      values.xcd = extra(num(values.cd) - num(rebuilt.cd));
      // statistica di danno: la parte della schermata che non viene da base, arma, set, principali e secondarie %
      // (passive, costellazioni, talenti e secondarie fisse), cosi anche il Roll Value dalla schermata coincide con quello dei pezzi
      const BASE = { atk: ch.atk + (state.weapon ? state.weapon.atk : 0), hp: ch.hp, def: ch.def }[sc];
      values.xsc = extra(sc === 'em' ? num(values.em) - num(rebuilt.em) : (num(values[sc]) - num(rebuilt[sc])) / BASE * 100);
      ['xcr', 'xcd', 'xsc'].forEach((k) => form.querySelectorAll(`input[name="${k}"]`).forEach((x) => { x.value = values[k]; }));
      const SCN = { atk: 'ATT', hp: 'PS', def: 'DIF', em: 'Maestria' }[sc];
      const extraTxt = [values.xcr ? `Tasso di CRIT +${values.xcr}%` : '', values.xcd ? `DAN da CRIT +${values.xcd}%` : '', values.xsc ? `${SCN} +${values.xsc}${sc === 'em' ? '' : '%'}` : ''].filter(Boolean).join(', ');
      setUidStatus(`${label}: ${style4 ? `stile ${style4 === 'lunar' ? 'Lunare' : 'Stellare'} scelto dal 4pz di ${esc(state.set1.n)}, controllalo al passo 3` : `controlla lo stile di gioco (passo 3), ${from === 'akasha' ? 'la build' : 'la vetrina'} non lo indica`}.${extraTxt ? ` Ricavati dalla schermata e messi in &ldquo;Altri bonus fissi&rdquo; (passive, costellazioni, talenti${values.xsc && sc !== 'em' ? ', secondarie fisse' : ''}): ${extraTxt}.` : ''}`, 'ok');
      syncSets(); drawStats(); drawMains(); drawPieces(); update();
    }
    form.querySelector('#q-uid-go').addEventListener('click', lookupUid);
    form.querySelector('#q-uid').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lookupUid(); } });
    uidChars.addEventListener('click', (e) => {
      const b = e.target.closest('[data-uid-i]');
      if (b) applyShowcase(+b.dataset.uidI);
      const c = e.target.closest('[data-ak-c]');
      if (c) pickAkashaChar(+c.dataset.akC);
    });

    // ---- Importa da Akasha (akasha.cv): tutte le build salvate di un UID, piu di una per personaggio ----
    // Stesso Worker di Enka: /akasha/builds/<uid>?page=<n> e /akasha/artifacts/<uid>/<md5>
    const AKASHA_BASE = ENKA_PROXY ? ENKA_PROXY.replace(/\{uid\}.*$/, '').replace(/\/?$/, '/') : '';
    const AKASHA_ERR = {
      400: 'UID non valido.',
      404: 'Akasha non ha dati per questo UID.',
      429: 'Troppe richieste ad Akasha: aspetta un minuto e riprova.',
      502: 'Akasha ora non risponde con i dati (verifica anti-bot di Cloudflare): riprova tra qualche minuto, oppure usa Enka.',
    };
    const akErr = (status) => AKASHA_ERR[status] || `Errore ${status} da Akasha: riprova pi&ugrave; tardi.`;
    let akasha = null; // { uid, chars: [{ ch, builds }] }
    let akChar = -1;
    const akArtifacts = {}; // manufatti gia scaricati, per md5
    // Nomi delle statistiche di Akasha -> codici di Enka (gli stessi di PROP)
    const AK_STAT = {
      flathp: 'FIGHT_PROP_HP', hp: 'FIGHT_PROP_HP', 'hp%': 'FIGHT_PROP_HP_PERCENT',
      flatatk: 'FIGHT_PROP_ATTACK', atk: 'FIGHT_PROP_ATTACK', 'atk%': 'FIGHT_PROP_ATTACK_PERCENT',
      flatdef: 'FIGHT_PROP_DEFENSE', def: 'FIGHT_PROP_DEFENSE', 'def%': 'FIGHT_PROP_DEFENSE_PERCENT',
      elementalmastery: 'FIGHT_PROP_ELEMENT_MASTERY', energyrecharge: 'FIGHT_PROP_CHARGE_EFFICIENCY',
      critrate: 'FIGHT_PROP_CRITICAL', critdmg: 'FIGHT_PROP_CRITICAL_HURT', healingbonus: 'FIGHT_PROP_HEAL_ADD',
      physicaldmgbonus: 'FIGHT_PROP_PHYSICAL_ADD_HURT',
    };
    Object.entries(EL_PROP).forEach(([el, p]) => { AK_STAT[`${el.toLowerCase()}dmgbonus`] = `FIGHT_PROP_${p}_ADD_HURT`; });
    const akStat = (name) => (/^FIGHT_PROP_/.test(name) ? name : AK_STAT[String(name || '').toLowerCase().replace(/[\s_]/g, '')] || null);
    // valori come li mostra il gioco (e come li da Enka): percentuali con un decimale, valori fissi interi
    const akVal = (k, v) => {
      let x = Number(v) || 0;
      if (FLAT.has(k)) return Math.round(x);
      if (x > 0 && x < 1) x *= 100; // per sicurezza: una percentuale data come frazione
      return Math.round(x * 10) / 10;
    };
    const iconName = (url) => String(url || '').split('/').pop().replace(/\.png$/i, '');
    const setIdOf = (icon) => (String(icon).match(/UI_RelicIcon_(\d+)_/) || [])[1] || '';
    const SLOT_ICON = { EQUIP_BRACER: 4, EQUIP_NECKLACE: 2, EQUIP_SHOES: 5, EQUIP_RING: 1, EQUIP_DRESS: 3 };
    const sv = (o) => (o && typeof o === 'object' ? (o.val !== undefined ? o.val : o.value) : o); // { val } o { value }
    const akRefine = (b) => {
      const r = b.weapon && b.weapon.weaponInfo ? sv(b.weapon.weaponInfo.refinementLevel) : 0;
      return Math.min(5, Math.max(1, (Number(r) || 0) + 1)); // Akasha conta da 0 (0 = R1)
    };
    const akWeaponIcon = (b) => {
      const w = b.weapon || {};
      return (w.flat && sv(w.flat.icon)) || iconName(w.icon).replace(/_Awaken$/, '');
    };
    const akTalents = (b) => ['normalAttacks', 'elementalSkill', 'elementalBurst'].map((k) => (b.talentsLevelMap && b.talentsLevelMap[k]) || null);
    const akDate = (b) => {
      const t = Number(b.lastBuildUpdate);
      return t >= 1e12 ? new Date(t).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
    };
    // Una build di Akasha (con i suoi manufatti) nel formato di un personaggio di Enka
    function akashaAvatar(b, arts) {
      const SUB = ['20', '22', '23', '28', '2000', '2001', '2002'];
      const st = b.stats || {};
      const raw = {
        20: sv(st.critRate), 22: sv(st.critDamage), 23: sv(st.energyRecharge), 28: sv(st.elementalMastery),
        2000: sv(st.maxHp), 2001: sv(st.atk), 2002: sv(st.def),
      };
      let fightPropMap = null;
      if (Number.isFinite(Number(raw[20])) && Number.isFinite(Number(raw[22])) && Number(raw[22]) > 0) {
        const pts = Number(raw[22]) > 10; // percentuali in punti invece che in frazioni
        fightPropMap = {};
        SUB.forEach((k) => {
          const v = Number(raw[k]) || 0;
          fightPropMap[k] = pts && ['20', '22', '23'].includes(k) ? v / 100 : v;
        });
      }
      const setIcon = {};
      Object.entries(b.artifactSets || {}).forEach(([n, s]) => { setIcon[n] = setIdOf(iconName(s && s.icon)); });
      const equipList = (arts || []).map((r) => {
        const main = akStat(r.mainStatKey);
        const id = setIdOf(iconName(r.icon)) || setIcon[r.setName] || '';
        const subs = Object.entries(r.substats || {}).map(([n, v]) => [akStat(n), v]).filter(([k]) => k);
        return {
          flat: {
            icon: iconName(r.icon) || (id ? `UI_RelicIcon_${id}_${SLOT_ICON[r.equipType] || 4}` : ''),
            itemType: 'ITEM_RELIQUARY', equipType: r.equipType, rankLevel: Number(r.stars) || 5,
            reliquaryMainstat: { mainPropId: main, statValue: main ? akVal(main, r.mainStatValue) : 0 },
            reliquarySubstats: subs.map(([k, v]) => ({ appendPropId: k, statValue: akVal(k, v) })),
          },
          reliquary: { level: Number(r.level) || 1, appendPropIdList: Array.isArray(r.substatsIdList) ? r.substatsIdList.map(Number) : [] },
        };
      }).filter((e) => SLOT_ICON[e.flat.equipType] && e.flat.reliquaryMainstat.mainPropId);
      const w = b.weapon || {};
      const wi = w.weaponInfo || {};
      equipList.push({
        flat: { icon: akWeaponIcon(b), itemType: 'ITEM_WEAPON' },
        weapon: { level: Number(wi.level) || 1, promoteLevel: Number(wi.promoteLevel) || 0, affixMap: w.weaponId ? { [`1${w.weaponId}`]: akRefine(b) - 1 } : {} },
      });
      const pm = b.propMap || {};
      const skillLevelMap = {};
      akTalents(b).forEach((t) => { if (t && t.id) skillLevelMap[t.id] = Number(t.rawLevel || t.level) || 1; });
      return {
        avatarId: Number(b.characterId), skillDepotId: Number(b.skillDepotId) || undefined,
        propMap: { 4001: { type: 4001, val: String(sv(pm.level) || '') }, 1002: { type: 1002, val: String(sv(pm.ascension) || '') } },
        skillLevelMap, fightPropMap, equipList,
      };
    }
    // Personaggio del sito per una build (Viaggiatore: l'elemento dallo skillDepotId)
    const akChOf = (b) => {
      const key = b.skillDepotId && enkaMap[`${b.characterId}-${b.skillDepotId}`] ? `${b.characterId}-${b.skillDepotId}` : String(b.characterId);
      return DATA.chars.find((c) => (c.id || c.i) === enkaMap[key]) || null;
    };
    const akName = (b) => (String(b.type || '').trim() || 'senza nome');
    function akSummary(b) {
      const t = akTalents(b).map((x) => (x ? x.level : '?')).join('/');
      const lv = sv((b.propMap || {}).level);
      const wpn = DATA.weapons.find((w) => w.i === akWeaponIcon(b));
      const wName = wpn ? wpn.n : (b.weapon && b.weapon.name) || '';
      return [lv ? `Lv. ${lv}` : '', `C${Number(b.constellation) || 0}`, `talenti ${t}`, wName ? `${esc(wName)} R${akRefine(b)}` : ''].filter(Boolean).join(' &middot; ');
    }
    function akSets(b) {
      return Object.entries(b.artifactSets || {}).filter(([, s]) => s && s.count >= 2).sort((x, y) => y[1].count - x[1].count).map(([n, s]) => {
        const id = setIdOf(iconName(s.icon));
        const set = id && SETS.find((x) => x.i && x.i.split('_')[2] === id);
        return `${Math.min(s.count, 4) >= 4 ? 4 : 2}pz ${esc(set ? set.n : n)}`;
      }).join(' + ');
    }
    async function lookupAkasha() {
      const uid = form.querySelector('#q-uid').value.replace(/\D/g, '');
      uidChars.innerHTML = '';
      akasha = null; akChar = -1;
      if (!/^\d{9,10}$/.test(uid)) { setUidStatus('Scrivi un UID di 9 o 10 cifre.', 'err'); return; }
      if (!AKASHA_BASE) { setUidStatus('Import da Akasha non disponibile.', 'err'); return; }
      const run = uidRun;
      setUidStatus('Cerco le build salvate su Akasha&hellip;');
      try {
        if (!enkaMap) enkaMap = await fetch('assets/data/enka-map.json').then((r) => r.json());
        // pagine da 1 finche ne arrivano di piene e con build nuove (al massimo 20)
        const all = []; const seen = new Set();
        let firstLen = 0; let partial = '';
        for (let p = 1; p <= 20; p++) {
          let r;
          try { r = await fetch(`${AKASHA_BASE}akasha/builds/${uid}?page=${p}`); } catch (e) {
            if (p === 1) { if (run === uidRun) setUidStatus('Akasha non risponde: controlla la connessione e riprova.', 'err'); return; }
            partial = 'Akasha non ha risposto'; break;
          }
          if (run !== uidRun) return;
          if (!r.ok) {
            if (p === 1) { setUidStatus(akErr(r.status), 'err'); return; }
            partial = akErr(r.status).replace(/\.$/, ''); break;
          }
          let j;
          try { j = await r.json(); } catch (e) { if (p === 1) { setUidStatus(akErr(502), 'err'); return; } break; }
          if (run !== uidRun) return;
          const rows = Array.isArray(j && j.data) ? j.data : [];
          if (!rows.length) break;
          let fresh = 0;
          rows.forEach((b) => { const k = b.md5 || b._id; if (k && !seen.has(k)) { seen.add(k); all.push(b); fresh++; } });
          if (p === 1) firstLen = rows.length;
          if (!fresh || rows.length < firstLen) break;
        }
        if (!all.length) { setUidStatus('Su Akasha non ci sono build salvate per questo UID. Aprilo una volta su akasha.cv per salvarle, oppure usa Enka.', 'err'); return; }
        // build raggruppate per personaggio, nell'ordine in cui arrivano (le piu recenti prima)
        const groups = new Map();
        all.forEach((b) => {
          const ch = akChOf(b);
          if (!ch) return;
          if (!groups.has(ch)) groups.set(ch, []);
          groups.get(ch).push(b);
        });
        const order = (b) => { const t = Number(b.lastBuildUpdate); return b.type === 'current' ? 2e13 : t >= 1e12 ? t : 0; };
        akasha = { uid, chars: Array.from(groups, ([ch, builds]) => ({ ch, builds: builds.map((b, i) => [b, i]).sort((x, y) => order(y[0]) - order(x[0]) || x[1] - y[1]).map((x) => x[0]) })) };
        if (!akasha.chars.length) { setUidStatus('Nessuna delle build salvate su Akasha &egrave; di un personaggio che il calcolatore conosce.', 'err'); return; }
        const owner = all[0].owner && all[0].owner.nickname ? `<b>${esc(all[0].owner.nickname)}</b> &middot; ` : '';
        const nb = akasha.chars.reduce((t, c) => t + c.builds.length, 0);
        setUidStatus(`${owner}${nb} build salvate su Akasha per ${akasha.chars.length} personaggi${partial ? ` (lista incompleta: ${partial})` : ''}. Scegli un personaggio:`, 'ok');
        uidChars.innerHTML = akasha.chars.map(({ ch, builds }, i) => `<button type="button" data-ak-c="${i}" aria-pressed="false"><img src="assets/img/characters/${ch.i}.webp" alt="" width="256" height="256" />${esc(ch.n)}<small class="bg-uid-count" aria-label="${builds.length} build">${builds.length}</small></button>`).join('');
      } catch (e) {
        if (run === uidRun) setUidStatus('Non riesco a leggere le build di Akasha: controlla la connessione e riprova.', 'err');
      }
    }
    function pickAkashaChar(i) {
      if (!akasha || !akasha.chars[i]) return;
      akChar = i;
      const { ch, builds } = akasha.chars[i];
      uidChars.querySelectorAll('[data-ak-c]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.akC === i)));
      uidBuilds.innerHTML = `
        <p class="bg-uid-builds-title">Build di <b>${esc(ch.n)}</b> salvate su Akasha</p>
        <div class="bg-uid-build-list">${builds.map((b, j) => {
          const date = akDate(b);
          const sets = akSets(b);
          const cv = Number(b.critValue);
          return `<button type="button" data-ak-b="${j}" aria-pressed="false">
            <strong>${esc(akName(b))}${b.type === 'current' ? ' <em>in vetrina</em>' : ''}</strong>
            <small>${akSummary(b)}</small>
            ${sets ? `<small>${sets}</small>` : ''}
            <small>${cv > 0 ? `CV ${fmt(cv)}` : ''}${cv > 0 && date ? ' &middot; ' : ''}${date ? `aggiornata il ${date}` : ''}</small>
          </button>`;
        }).join('')}</div>`;
      if (builds.length === 1) pickAkashaBuild(0);
    }
    async function pickAkashaBuild(j) {
      if (!akasha || akChar < 0) return;
      const { ch, builds } = akasha.chars[akChar];
      const b = builds[j];
      if (!b) return;
      uidBuilds.querySelectorAll('[data-ak-b]').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.akB === j)));
      const run = ++uidRun;
      let arts = akArtifacts[b.md5];
      if (!arts) {
        setUidStatus(`Carico i manufatti della build <b>${esc(akName(b))}</b>&hellip;`);
        try {
          const r = await fetch(`${AKASHA_BASE}akasha/artifacts/${akasha.uid}/${b.md5}`);
          if (run !== uidRun) return;
          if (!r.ok) { setUidStatus(`Manufatti della build non disponibili: ${akErr(r.status)}`, 'err'); return; }
          const j2 = await r.json();
          if (run !== uidRun) return;
          arts = Array.isArray(j2) ? j2 : Array.isArray(j2 && j2.data) ? j2.data : [];
          if (!arts.length) { setUidStatus('Akasha non ha i manufatti di questa build: aggiorna il profilo su akasha.cv e riprova.', 'err'); return; }
          akArtifacts[b.md5] = arts;
        } catch (e) {
          if (run === uidRun) setUidStatus('Non riesco a leggere i manufatti della build: controlla la connessione e riprova.', 'err');
          return;
        }
      }
      const a = akashaAvatar(b, arts);
      const n = a.equipList.filter((e) => e.flat.itemType === 'ITEM_RELIQUARY').length;
      applyAvatar(a, ch, { from: 'akasha', label: `Importata la build <b>${esc(akName(b))}</b> di <b>${esc(ch.n)}</b> (${akSummary(b)}${n < 5 ? `; ${n} manufatti su 5` : ''})` });
    }
    uidBuilds.addEventListener('click', (e) => { const b = e.target.closest('[data-ak-b]'); if (b) pickAkashaBuild(+b.dataset.akB); });
    // Pezzi in una riga scorrevole: se non stanno tutti (sul telefono uno alla volta) compaiono i pulsanti
    const piecesBox = form.querySelector('#q-piece-cards');
    const piecesNavEl = form.querySelector('#q-pieces-nav');
    const pieceAt = () => {
      const cards = Array.from(piecesBox.children);
      // il primo pezzo visibile per intero
      const idx = cards.findIndex((c) => c.offsetLeft - cards[0].offsetLeft >= piecesBox.scrollLeft - 4);
      return idx < 0 ? cards.length - 1 : idx;
    };
    function piecesNav() {
      const cards = Array.from(piecesBox.children);
      const over = cards.length && piecesBox.scrollWidth > piecesBox.clientWidth + 2;
      piecesNavEl.hidden = !over;
      if (!over) return;
      const first = pieceAt();
      let last = first;
      cards.forEach((c, i) => { if (c.offsetLeft - cards[0].offsetLeft + c.offsetWidth <= piecesBox.scrollLeft + piecesBox.clientWidth + 4) last = Math.max(last, i); });
      piecesNavEl.querySelector('span').innerHTML = first === last
        ? `<b>${SLOT_INFO[first][0]}</b> &middot; ${first + 1} di 5`
        : `<b>${SLOT_INFO[first][0]}&ndash;${SLOT_INFO[last][0]}</b> &middot; ${first + 1}&ndash;${last + 1} di 5`;
      piecesNavEl.querySelector('[data-pn="-1"]').disabled = first === 0;
      piecesNavEl.querySelector('[data-pn="1"]').disabled = last >= cards.length - 1;
    }
    piecesNavEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pn]');
      if (!b) return;
      const cards = Array.from(piecesBox.children);
      const to = Math.min(Math.max(pieceAt() + Number(b.dataset.pn), 0), cards.length - 1);
      piecesBox.scrollTo({ left: cards[to].offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
    });
    let pnTick = false;
    piecesBox.addEventListener('scroll', () => { if (pnTick) return; pnTick = true; requestAnimationFrame(() => { pnTick = false; piecesNav(); }); }, { passive: true });
    window.addEventListener('resize', () => requestAnimationFrame(piecesNav));
    // ---- Modifica di un pezzo: finestra con le secondarie che contano nel calcolo ----
    const dlg = form.querySelector('#q-piece-dlg');
    let dlgPiece = -1;
    function openPiece(i) {
      dlgPiece = i;
      const sc = scale();
      const showEm = STYLES.find((x) => x.k === state.style).em && sc !== 'em';
      const scIcon = { atk: 'atkp', hp: 'hpp', def: 'defp', em: 'em' }[sc];
      const scName = { atk: 'ATT%', hp: 'PS%', def: 'DIF%', em: 'Maestria elementale' }[sc];
      const [name, icon] = SLOT_INFO[i];
      dlg.querySelector('#q-dlg-title').innerHTML = `<img src="assets/img/guides/build/slot-${icon}.webp" alt="" width="96" height="96" />${name}: secondarie`;
      const main = (relics[i] || manualCard(i)).main;
      dlg.querySelector('.bg-dlg-sub').innerHTML = `Principale: <b>${main[0] ? `${PROP[main[0]] || main[0]} ${propText(main[0], main[1])}` : 'altra statistica'}</b> (si cambia al passo 2).`;
      const field = (k, label, ic, off) => `<label class="bg-stat${off ? ' is-off' : ''}"><span>${ICON[ic]}<b>${SHORT[KEY_PROP(k)]}</b>&nbsp;${label}${off ? ' <small>&egrave; la principale</small>' : ''}</span><input type="text" inputmode="decimal" placeholder="0" data-d="${k}" value="${off ? '' : esc(pieces[i][k] || '')}" ${off ? 'disabled' : ''} /></label>`;
      dlg.querySelector('.bg-dlg-fields').innerHTML = [
        field('cr', '<small>Tasso di CRIT %</small>', 'cr', i === 4 && state.corona === 'cr'),
        field('cd', '<small>DAN da CRIT %</small>', 'cd', i === 4 && state.corona === 'cd'),
        field('sc', `<small>${scName}</small>`, scIcon, false),
        showEm ? field('em', '<small>Maestria elementale</small>', 'em', false) : '',
      ].join('');
      const note = dlg.querySelector('.bg-dlg-note');
      note.classList.remove('is-err');
      note.textContent = 'Le altre secondarie (PS, DEF, ER, valori fissi) non cambiano il calcolo: puoi lasciarle fuori.';
      dlg.showModal();
      const first = dlg.querySelector('input:not([disabled])');
      if (first) { first.focus(); first.select(); }
    }
    function savePiece() {
      const i = dlgPiece;
      if (i < 0) return;
      const pc = pieces[i];
      const r = relics[i];
      const note = dlg.querySelector('.bg-dlg-note');
      if (r) {
        const props = new Set(r.subs.map((x) => x[0]));
        dlg.querySelectorAll('input[data-d]').forEach((inp) => { const pr = KEY_PROP(inp.dataset.d); if (num(inp.value) > 0) props.add(pr); else props.delete(pr); });
        if (props.size > 4) {
          note.innerHTML = '<b>Un pezzo ha al massimo 4 secondarie</b> e questo ne ha gi&agrave; 4: controlla il valore che hai aggiunto.';
          note.classList.add('is-err');
          return;
        }
      }
      dlg.querySelectorAll('input[data-d]').forEach((inp) => {
        const k = inp.dataset.d;
        const v = inp.value.trim();
        if (num(v) === num(pc[k] || '')) return; // non cambiato: restano i roll esatti
        pc[k] = v;
        if (pc.n) delete pc.n[k];
        if (!r) return;
        // aggiorna la card della vetrina: la secondaria cambia valore, si aggiunge o si toglie
        const prop = KEY_PROP(k);
        const at = r.subs.findIndex((x) => x[0] === prop);
        const val = num(v);
        if (val > 0) {
          const row = [prop, val, estRolls(val, MAXROLL[r.rarity][prop]), true];
          if (at >= 0) r.subs[at] = row; else r.subs.push(row);
        } else if (at >= 0) r.subs.splice(at, 1);
      });
      dlg.close();
      drawPieces(); update();
      const btn = form.querySelector(`[data-edit="${i}"]`);
      if (btn) btn.focus();
    }
    form.querySelector('#q-piece-cards').addEventListener('click', (e) => { const b = e.target.closest('[data-edit]'); if (b) openPiece(+b.dataset.edit); });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) { dlg.close(); return; } // clic fuori dalla finestra
      const b = e.target.closest('[data-dlg]');
      if (!b) return;
      if (b.dataset.dlg === 'save') savePiece(); else dlg.close();
    });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); savePiece(); } });
    setMode = (m) => {
      state.mode = m;
      form.querySelector('#q-screen').hidden = m === 'avanzato';
      form.querySelector('#q-pieces').hidden = m !== 'avanzato';
      form.querySelectorAll('[data-q-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.qMode === m)));
      drawPieces(); update();
    };
    form.addEventListener('change', (e) => { if (e.target.closest('#q-reso')) { state.reso = e.target.checked; update(); } });
    form.addEventListener('submit', (e) => e.preventDefault());
    form.querySelectorAll('[data-q-pcs]').forEach((b) => b.addEventListener('click', () => { state.pcs = +b.dataset.qPcs; syncSets(); update(); }));
    form.querySelectorAll('[data-q-style]').forEach((b) => b.addEventListener('click', () => { state.style = b.dataset.qStyle; state.styleUser = state.style; drawStats(); drawPieces(); update(); }));

    pChar.setItems(DATA.chars); pChar.set(state.char, true);
    syncWeapons();
    state.weapon = byName(DATA.weapons, 'Mille soli ardenti') || state.weapon;
    pWeapon.set(state.weapon, true);
    syncSets();
    drawStats();
    drawMains();
    setMode(state.mode);
  }
})();
