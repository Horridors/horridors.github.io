// Horridors, Chapter 2 shell. Designed by Chester Edmunds. Built by Dad using AI.
// This page holds no level content. The level is stored scrambled (encrypted)
// and can only be unscrambled with the secret code.
(function () {
  'use strict';
  var CODE_KEY = 'horridors:ch2:code';
  var SAVE_KEY = 'horridors:ch2:v1';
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
    var packs = window.__HORRIDORS_CH2_PACKS, pack = packs && packs.l1;
    if (!pack) { say('Chapter 2 could not load. Check the internet and try again.'); return; }
    if (!(window.crypto && crypto.subtle)) { say('This browser cannot open Chapter 2. Try Chrome or Safari.'); return; }
    if (!normalise(code)) { if (!quiet) say('Type the secret code first.'); return; }
    busy = true; btn.disabled = true; say('Checking...', true);
    var data = null;
    try { data = await unlockPack(pack, code); } catch (e) { data = null; }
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
      };
      var run = new Function('THREE', 'PACK', 'HOST', data.code);
      window.__c2level = run(THREE, data, host);
      running = true;
      lsSet(CODE_KEY, normalise(code));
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
  if (remembered) tryCode(remembered, true);
})();
