// Horridors play counter. Designed by Chester Edmunds. Built by Dad using AI.
// -----------------------------------------------------------------------------
// What this does: adds one to a plain total when a page is opened, when a level
// is started and when a level is won, so the family can see how many people play.
//
// What it never does:
//   * no cookies, and the counter keeps nothing on the device
//   * the player's name is never sent (nothing typed into the game is ever sent)
//   * no adverts, no following people from site to site, no profiles of anyone
//
// The counts go to GoatCounter (goatcounter.com), an open counting service that
// keeps totals only. The off switch is on the privacy page (/privacy/).
// -----------------------------------------------------------------------------
(function () {
  'use strict';
  if (window.HorridorsStats) return;

  // The GoatCounter site code (the first part of the dashboard address).
  // EMPTY MEANS COUNTING IS SWITCHED OFF: this file then sends nothing at all.
  var SITE_CODE = 'horridors';
  var ALLOW_LOCAL = false;                 // tests only
  var OFF_KEY = 'horridors:stats:off';     // '1' = this device asked not to be counted
  var done = {};                           // each thing is counted once per page load

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }

  function configured() { return /^[a-z0-9][a-z0-9-]{0,62}$/.test(SITE_CODE); }

  // Has this device (or its browser) said "do not count me"?
  function saidNo() {
    if (lsGet(OFF_KEY) === '1') return true;
    try { if (navigator.globalPrivacyControl === true) return true; } catch (e) {}
    try {
      var d = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      if (d === '1' || d === 'yes') return true;
    } catch (e2) {}
    return false;
  }

  // Places that should never be counted: test machines, robots, previews inside another page.
  function wrongPlace() {
    try {
      if (document.visibilityState === 'prerender') return true;
      if (navigator.webdriver) return true;
      if (window.top !== window.self) return true;
      if (ALLOW_LOCAL) return false;
      if (window.location.protocol === 'file:') return true;
      if (/(^localhost$|^127\.|^10\.|^172\.(1[6-9]|2[0-9]|3[0-1])\.|^192\.168\.|^0\.0\.0\.0$|^\[?::1\]?$)/.test(window.location.hostname)) return true;
    } catch (e) { return true; }
    return false;
  }

  function isOn() { return configured() && !saidNo() && !wrongPlace(); }

  // Names of things that are counted are fixed words written in the game's code.
  // This also strips anything unexpected, so nothing a player types can ever get in.
  function clean(name) {
    return String(name || '').toLowerCase().replace(/[^a-z0-9/_.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
  }

  // Which website sent the visitor here (the address only, nothing after a question mark).
  function cameFrom() {
    try {
      if (!document.referrer) return '';
      var u = new URL(document.referrer);
      if (u.hostname === window.location.hostname) return '';
      return u.origin + u.pathname;
    } catch (e) { return ''; }
  }

  // Only these labels on a link are passed on (for example ?utm_source=tiktok), so Dad can
  // see which video or post brought people in. Everything else in the address is dropped.
  function linkLabels() {
    try {
      var keep = ['utm_source', 'utm_medium', 'utm_campaign', 'ref'];
      var p = new URLSearchParams(window.location.search), out = [];
      for (var i = 0; i < keep.length; i++) {
        var v = p.get(keep[i]);
        if (v) out.push(keep[i] + '=' + encodeURIComponent(clean(v)));
      }
      return out.length ? '?' + out.join('&') : '';
    } catch (e) { return ''; }
  }

  function pagePath() {
    var p = window.location.pathname || '/';
    p = p.replace(/\/index\.html$/, '/');
    return p.slice(0, 80);
  }

  function send(path, title, isEvent) {
    if (!isOn()) return false;
    var key = (isEvent ? 'e:' : 'p:') + path;
    if (done[key]) return false;
    done[key] = true;
    try {
      var q = [
        'p=' + encodeURIComponent(path),
        't=' + encodeURIComponent(String(title || '').slice(0, 80)),
        'e=' + (isEvent ? 'true' : 'false'),
        's=' + encodeURIComponent(String((window.screen && window.screen.width) || 0)),
        'b=0',
        'rnd=' + Math.random().toString(36).slice(2, 7)
      ];
      if (!isEvent) {
        var r = cameFrom(); if (r) q.push('r=' + encodeURIComponent(r));
        var l = linkLabels(); if (l) q.push('q=' + encodeURIComponent(l));
      }
      var url = 'https://' + SITE_CODE + '.goatcounter.com/count?' + q.join('&');
      var ok = false;
      try { ok = !!(navigator.sendBeacon && navigator.sendBeacon(url)); } catch (e1) { ok = false; }
      if (!ok) {
        var img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = url;
      }
      return true;
    } catch (e) { return false; }     // counting must never break the game
  }

  var api = {
    // Count this page being opened.
    page: function () { return send(pagePath(), document.title, false); },
    // Count one thing happening, for example event('ch1/level-1/start', 'Chapter 1 Level 1 started').
    event: function (name, title) {
      var n = clean(name);
      if (!n) return false;
      return send(n, title || n, true);
    },
    isOn: isOn,
    isConfigured: configured,
    // true when this device has asked not to be counted (the switch on the privacy page)
    isSwitchedOff: function () { return lsGet(OFF_KEY) === '1'; },
    browserSaysNo: function () { return lsGet(OFF_KEY) !== '1' && saidNo(); },
    setSwitchedOff: function (off) { if (off) lsSet(OFF_KEY, '1'); else lsDel(OFF_KEY); }
  };
  window.HorridorsStats = api;

  // Things on the page can ask to be counted with data-stat="name" (a tap) or data-stat-play="name" (a video starting).
  function wire() {
    try {
      document.addEventListener('click', function (e) {
        var el = e.target && e.target.closest ? e.target.closest('[data-stat]') : null;
        if (el) api.event(el.getAttribute('data-stat'), el.getAttribute('data-stat-title') || '');
      }, true);
      document.addEventListener('play', function (e) {
        var el = e.target;
        if (el && el.getAttribute && el.getAttribute('data-stat-play')) api.event(el.getAttribute('data-stat-play'), el.getAttribute('data-stat-title') || '');
      }, true);
    } catch (e) {}
  }

  // Chapter 1: a level is won when its "you did it" panel comes up. (Watching the panel
  // means jumping between levels with the level picker is never counted as a win.)
  function watchChapter1Wins() {
    try {
      if (!window.MutationObserver) return;
      for (var n = 1; n <= 8; n++) (function (k) {
        var el = document.getElementById(k === 1 ? 'overlay-end' : 'overlay-l' + k + '-end');
        if (!el) return;
        var check = function () {
          if (el.classList.contains('hidden')) return;
          api.event('ch1/level-' + k + '/win', 'Chapter 1 Level ' + k + ' won');
          if (k === 8) api.event('ch1/complete', 'Chapter 1 finished');
        };
        new MutationObserver(check).observe(el, { attributes: true, attributeFilter: ['class'] });
      })(n);
    } catch (e) {}
  }

  wire();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchChapter1Wins);
  else watchChapter1Wins();
  api.page();
})();
