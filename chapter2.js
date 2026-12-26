// Horridors, Chapter 2 shell. Designed by Chester Edmunds. Built by Dad using AI.
// Chapter 2 is out now: no secret code is needed any more (launched December 2026).
// This page holds no level content. Each level lives in its own file and is only fetched when it is played.
(function () {
  'use strict';
  var OLD_CODE_KEY = 'horridors:ch2:code';      // from before the launch, when a secret code was needed. Wiped below.
  var SAVE_KEY = 'horridors:ch2:v1';
  var LEVEL_KEY = 'horridors:ch2:level';
  var LEVELS = 11;                             // how many levels there are so far
  var PACK_V = { 1: '19', 2: '4', 3: '4', 4: '4', 5: '4', 6: '5', 7: '5', 8: '5', 9: '3', 10: '4', 11: '3' };            // bump a number when that level's locked file changes
  var HANDOFF = 'horridors-c2:';               // (old) wiped below
  var gate = document.getElementById('c2-gate');
  var btn = document.getElementById('c2-gate-btn');
  var msg = document.getElementById('c2-gate-msg');
  var busy = false, running = false;

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  function say(text, ok) { msg.textContent = text || ''; msg.className = ok ? 'ok' : ''; }
  // Which level to open: the address can say (?level=2), otherwise the one played last time.
  function pickLevel() {
    var m = /[?&]level=(\d+)/.exec(window.location.search);
    var n = parseInt(m ? m[1] : (lsGet(LEVEL_KEY) || '1'), 10);
    return (n >= 1 && n <= LEVELS) ? n : 1;
  }
  var level = pickLevel();
  // Fetch that level's file (only the one that is needed).
  function loadPack(n) {
    return new Promise(function (resolve) {
      var packs = window.__HORRIDORS_CH2_PACKS;
      if (packs && packs['l' + n]) { resolve(packs['l' + n]); return; }
      var s = document.createElement('script');
      s.src = './chapter2/l' + n + '.pack.js?v=' + PACK_V[n];
      s.onload = function () { var p = window.__HORRIDORS_CH2_PACKS; resolve(p && p['l' + n] ? p['l' + n] : null); };
      s.onerror = function () { s.remove(); resolve(null); };
      document.head.appendChild(s);
    });
  }
  var packReady = loadPack(level);
  // Move to another level. The page reloads so the old level is completely cleared away.
  function goLevel(n) {
    n = parseInt(n, 10);
    if (!(n >= 1 && n <= LEVELS)) return;
    lsSet(LEVEL_KEY, String(n));
    window.location.href = './chapter2.html?level=' + n;
  }

  // Every level's menus get the same row of level buttons, so any level can be picked from any level.
  // The buttons are made here (not inside the level files), so new levels show up everywhere.
  function addLevelPickers() {
    var spots = [['c2-start-back', 'c2-start-l'], ['c2-win-exit', 'c2-win-l']];
    for (var s = 0; s < spots.length; s++) {
      var anchor = document.getElementById(spots[s][0]);
      var box = anchor && anchor.parentNode;
      if (!box || box.querySelector('.c2s-levels')) continue;
      // the level's own buttons for other levels are replaced by the full row
      var old = box.querySelectorAll('button[id^="' + spots[s][1] + '"]');
      for (var i = 0; i < old.length; i++) { old[i].classList.add('c2s-old'); old[i].setAttribute('aria-hidden', 'true'); old[i].tabIndex = -1; }
      var row = document.createElement('div');
      row.className = 'c2s-levels' + (LEVELS > 8 ? ' many' : '');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Pick a level');
      row.style.setProperty('--c2s-cols', String(LEVELS <= 8 ? LEVELS : Math.ceil(LEVELS / 2)));
      var lab = document.createElement('span');
      lab.textContent = 'Level';
      lab.setAttribute('aria-hidden', 'true');
      row.appendChild(lab);
      for (var n = 1; n <= LEVELS; n++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'c2s-lv' + (n === level ? ' on' : '');
        b.textContent = String(n);
        b.setAttribute('data-level', String(n));
        if (n === level) { b.setAttribute('aria-current', 'true'); b.setAttribute('aria-label', 'Level ' + n + ', this level'); }
        else {
          b.setAttribute('aria-label', 'Go to Level ' + n);
          b.addEventListener('click', (function (k) { return function (e) { e.stopPropagation(); goLevel(k); }; })(n));
        }
        row.appendChild(b);
      }
      box.insertBefore(row, box.firstChild);
    }
  }

  // A menu that is too tall for the screen is made a little smaller, so no button is ever cut off the bottom.
  function fitPanels() {
    var panels = document.querySelectorAll('.c2-overlay:not(.hidden) > .c2-panel');
    for (var i = 0; i < panels.length; i++) {
      var p = panels[i], z = 1;
      p.style.zoom = '';
      if (!p.clientHeight) continue;
      for (var k = 0; k < 6 && z > 0.56; k++) {
        if (p.scrollHeight - p.clientHeight <= 1) break;
        z = Math.max(0.55, z * (p.clientHeight / p.scrollHeight) * 0.99);
        p.style.zoom = String(Math.round(z * 1000) / 1000);
      }
    }
  }
  function watchPanels() {
    fitPanels();
    try {
      var mo = new MutationObserver(fitPanels);            // runs before the screen is drawn, so there is no jump
      var ovs = document.querySelectorAll('.c2-overlay');
      for (var i = 0; i < ovs.length; i++) mo.observe(ovs[i], { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
    } catch (e) {}
    window.addEventListener('resize', fitPanels);
    window.addEventListener('orientationchange', function () { setTimeout(fitPanels, 250); });
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPanels); } catch (e2) {}
  }

  function suggestedDifficulty() {
    try {
      var s = JSON.parse(lsGet('horridors:save:v1') || 'null');
      var d = s && (s.difficulty || (s.settings && s.settings.difficulty));
      if (typeof d === 'string' && /^(easy|medium|hard|extreme)$/.test(d)) return d;
    } catch (e) {}
    return 'easy';
  }

  // Play counter (analytics.js): one more start when Start is tapped, one more win when the
  // "you did it" panel comes up. Plain totals only: no names, no cookies.
  function countPlays(ui) {
    try {
      var st = window.HorridorsStats;
      if (!st || !ui) return;
      ui.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('#c2-start-btn') : null;
        if (!b) return;
        st.event('ch2/level-' + level + '/start', 'Chapter 2 Level ' + level + ' started');
        setTimeout(function () {                 // a moment later, once the level has saved how hard it is set
          var sv = null;
          try { sv = JSON.parse(lsGet(SAVE_KEY) || 'null'); } catch (e2) {}
          var d = sv && sv.difficulty;
          if (typeof d === 'string' && /^(easy|medium|hard|extreme)$/.test(d)) st.event('ch2/difficulty-' + d, 'Chapter 2 played on ' + d);
        }, 400);
      }, true);
      var panel = null, mo = null;
      var won = function () {
        if (!panel || panel.classList.contains('hidden')) return;
        st.event('ch2/level-' + level + '/win', 'Chapter 2 Level ' + level + ' won');
        if (level === LEVELS) st.event('ch2/complete', 'Chapter 2 finished');
      };
      // only the win panel itself is watched (and found again if the level ever redraws its menus)
      var attach = function () {
        var w = document.getElementById('c2-win');
        if (!w || w === panel) return;
        panel = w;
        if (mo) mo.disconnect();
        mo = new MutationObserver(won);
        mo.observe(w, { attributes: true, attributeFilter: ['class'] });
        won();
      };
      attach();
      new MutationObserver(attach).observe(ui, { childList: true });
    } catch (e) {}
  }

  async function start() {
    if (busy || running) return;
    busy = true; btn.classList.add('hidden'); say('Loading...', true);
    var pack = await packReady;
    if (!pack) { packReady = loadPack(level); pack = await packReady; }      // one more go, in case the internet blinked
    // (v 2 = an open level file. Anything else is an old locked file left in a cache: ask for it again.)
    if (!pack || pack.v !== 2 || pack.level !== 'l' + level || typeof pack.code !== 'string') {
      busy = false; btn.classList.remove('hidden');
      say('Chapter 2 could not load. Check the internet and try again.');
      return;
    }
    try {
      // absolute address so this also works on hosts that serve scripts from a sandboxed page
      var THREE = await import(new URL('./vendor/three.module.min.js', document.baseURI).href);
      var host = {
        canvas: document.getElementById('c2-canvas'),
        ui: document.getElementById('c2-ui-root'),
        suggestedDifficulty: suggestedDifficulty(),
        save: function (obj) { lsSet(SAVE_KEY, JSON.stringify(obj)); },
        load: function () { try { return JSON.parse(lsGet(SAVE_KEY) || 'null'); } catch (e) { return null; } },
        exit: function () { window.location.href = './index.html'; },
        level: level,
        levels: LEVELS,
        goLevel: function (n) { goLevel(n); },
      };
      var run = new Function('THREE', 'PACK', 'HOST', pack.code);
      window.__c2level = run(THREE, pack, host);
      running = true;
      // the level picker goes on now, and again if the level ever redraws its menus
      addLevelPickers();
      try { new MutationObserver(function () { addLevelPickers(); }).observe(host.ui, { childList: true }); } catch (e2) {}
      watchPanels();
      countPlays(host.ui);
      lsSet(LEVEL_KEY, String(level));
      gate.classList.add('hidden');
    } catch (e) {
      console.error('[ch2] could not start', e);
      say('Something went wrong starting Chapter 2. Please reload the page.');
      btn.classList.remove('hidden');
    }
    busy = false;
  }

  btn.addEventListener('click', function () { if (running) return; window.location.reload(); });
  // tidy up from before the launch: the old secret code is not kept anywhere any more
  lsDel(OLD_CODE_KEY);
  try { if (String(window.name || '').indexOf(HANDOFF) === 0) window.name = ''; } catch (e) {}
  start();
})();
