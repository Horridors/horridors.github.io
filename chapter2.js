// Horridors, Chapter 2 shell. Designed by Chester Edmunds. Built by Dad using AI.
// This page holds no level content. Each level is stored scrambled (encrypted)
// in its own file and can only be unscrambled with the secret code.
(function () {
  'use strict';
  var CODE_KEY = 'horridors:ch2:code';
  var SAVE_KEY = 'horridors:ch2:v1';
  var LEVEL_KEY = 'horridors:ch2:level';
  var LEVELS = 11;                             // how many levels there are so far
  var PACK_V = { 1: '18', 2: '3', 3: '3', 4: '3', 5: '3', 6: '4', 7: '4', 8: '4', 9: '2', 10: '3', 11: '1' };            // bump a number when that level's locked file changes
  var HANDOFF = 'horridors-c2:';               // only used if the browser will not let us remember things
  var gate = document.getElementById('c2-gate');
  var form = document.getElementById('c2-gate-form');
  var input = document.getElementById('c2-code');
  var btn = document.getElementById('c2-gate-btn');
  var msg = document.getElementById('c2-gate-msg');
  var busy = false, running = false;

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  function say(text, ok) { msg.textContent = text || ''; msg.className = ok ? 'ok' : ''; }
  function normalise(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function b64(s) { var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }

  async function unlockPack(pack, code) {
    var enc = new TextEncoder();
    var base = await crypto.subtle.importKey('raw', enc.encode(normalise(code)), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(pack.salt), iterations: pack.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(pack.iv) }, key, b64(pack.ct));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  // Which level to open: the address can say (?level=2), otherwise the one played last time.
  function pickLevel() {
    var m = /[?&]level=(\d+)/.exec(window.location.search);
    var n = parseInt(m ? m[1] : (lsGet(LEVEL_KEY) || '1'), 10);
    return (n >= 1 && n <= LEVELS) ? n : 1;
  }
  var level = pickLevel();
  // Fetch that level's locked file (only the one that is needed).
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
  function goLevel(n, code) {
    n = parseInt(n, 10);
    if (!(n >= 1 && n <= LEVELS)) return;
    lsSet(LEVEL_KEY, String(n));
    if (lsGet(CODE_KEY) !== code) { try { window.name = HANDOFF + code; } catch (e) {} }
    window.location.href = './chapter2.html?level=' + n;
  }

  // Every level's menus get the same row of level buttons, so any level can be picked from any level.
  // The buttons are made here (not inside the locked level files), so new levels show up everywhere.
  function addLevelPickers(code) {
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
          b.addEventListener('click', (function (k) { return function (e) { e.stopPropagation(); goLevel(k, code); }; })(n));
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

  async function tryCode(code, quiet) {
    if (busy || running) return;
    if (!(window.crypto && crypto.subtle)) { say('This browser cannot open Chapter 2. Try Chrome or Safari.'); return; }
    if (!normalise(code)) { if (!quiet) say('Type the secret code first.'); return; }
    busy = true; btn.disabled = true; say('Checking...', true);
    var pack = await packReady;
    if (!pack) { packReady = loadPack(level); pack = await packReady; }      // one more go, in case the internet blinked
    if (!pack) { busy = false; btn.disabled = false; say('Chapter 2 could not load. Check the internet and try again.'); return; }
    var data = null;
    try { data = await unlockPack(pack, code); } catch (e) { data = null; }
    if (data && data.level !== 'l' + level) data = null;
    if (!data) {
      busy = false; btn.disabled = false;
      if (quiet) { lsDel(CODE_KEY); say(''); return; }
      say('That is not the code. Have another go.');
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      input.select();
      return;
    }
    say('Unlocked! Loading...', true);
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
        goLevel: function (n) { goLevel(n, normalise(code)); },
      };
      var run = new Function('THREE', 'PACK', 'HOST', data.code);
      window.__c2level = run(THREE, data, host);
      running = true;
      // the level picker goes on now, and again if the level ever redraws its menus
      addLevelPickers(normalise(code));
      try { new MutationObserver(function () { addLevelPickers(normalise(code)); }).observe(host.ui, { childList: true }); } catch (e2) {}
      watchPanels();
      lsSet(CODE_KEY, normalise(code));
      lsSet(LEVEL_KEY, String(level));
      gate.classList.add('hidden');
      input.blur();
    } catch (e) {
      console.error('[ch2] could not start', e);
      say('Something went wrong starting Chapter 2. Please reload the page.');
      btn.disabled = false;
    }
    busy = false;
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); tryCode(input.value, false); });
  // keep typing in the code box from reaching anything else
  input.addEventListener('keydown', function (e) { e.stopPropagation(); });
  input.addEventListener('keyup', function (e) { e.stopPropagation(); });

  var remembered = lsGet(CODE_KEY);
  // coming from another level in a browser that will not remember things: the code is handed over once, then wiped
  try { if (String(window.name || '').indexOf(HANDOFF) === 0) { if (!remembered) remembered = window.name.slice(HANDOFF.length); window.name = ''; } } catch (e) {}
  if (remembered) tryCode(remembered, true);
})();
