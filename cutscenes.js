// =====================================================================
// HORRIDORS - animated story scenes (v1.5.0)
// A small player for picture-book style cut scenes: a painted background,
// Chester's locked character pictures sliding in and moving, and a big
// caption the player taps through. No video files: everything is built
// from the pictures in ./cutscenes/.
//
//   HorridorsCut.play(id, { onDone })   play one scene, returns a Promise
//   HorridorsCut.active()               true while a scene is on screen
//
// Scenes for the start of each level play on their own: when a level's
// first story card opens, the matching scene plays over it first.
// Keys: Space / Enter / E / right arrow = next, Esc = skip. Tap = next.
// =====================================================================
(function () {
  const BASE = './cutscenes/';
  const NAMES = { chester: 'Chester', mum: 'Mum', thistle: 'Thistle', grinpatch: 'Grinpatch', hollow: 'Hollow', drip: 'Drip Drip', inkybin: 'Inky Bin', expreshon: 'Ex Preshon', exlena: 'Exlena', sockyshok: 'Socky Shok', blacky: 'Blacky Pants' };
  const COLORS = { chester: '#e8403c', mum: '#e86aa0', thistle: '#f0b429', grinpatch: '#5aa36a', hollow: '#9fb4c8', drip: '#3fc2c0', inkybin: '#3e8a4a', expreshon: '#e5762a', exlena: '#e0388a', sockyshok: '#5ac83c', blacky: '#7a7a86' };

  // ---------------------------------------------------------------
  // The scenes. Each shot: bg, chars [{c, x, b, h, in, anim, flip, dim, z, delay}],
  // fx [...], who (speaker id or null for the storyteller), text.
  //   x = centre of the character, % of the width; b = bottom, % of the height;
  //   h = height, % of the height. in: left | right | up | down | fade | pop
  //   anim: bob | float | shake | sway | sleep | none
  //   fx: dark, flicker, shake, flash, fog, coins, sparks, moss, steam, hearts,
  //       warm, elements (lights the four element orbs one by one), howto
  // ---------------------------------------------------------------
  const SCENES = {
    intro: [
      { bg: 'daycare', kb: 'in', chars: [{ c: 'mum', x: 40, b: 4, h: 70, in: 'left' }, { c: 'chester', x: 58, b: 4, h: 52, in: 'left', delay: 0.25, anim: 'bob' }],
        text: 'One afternoon, Chester and Mum went to the Horridor Day Care.' },
      { bg: 'daycare', kb: 'left', fx: ['dark', 'flicker'], chars: [{ c: 'grinpatch', x: 80, b: 2, h: 66, in: 'right', anim: 'sway' }, { c: 'hollow', x: 20, b: 22, h: 52, in: 'fade', anim: 'float' }],
        text: 'But when the lights went out, the Horridors came out to play.' },
      { bg: 'corridor', kb: 'in', fx: ['dark', 'shake'], chars: [{ c: 'mum', x: 50, b: 18, h: 50, in: 'fade', anim: 'taken', dim: true }],
        text: 'They took Mum somewhere deep inside the building.' },
      { bg: 'corridor', kb: 'out', fx: ['dark'], chars: [{ c: 'chester', x: 50, b: 3, h: 72, in: 'up', anim: 'bob' }],
        who: 'chester', text: 'Mum? Don\u2019t worry. I\u2019m coming to get you.' },
      { bg: 'spotlight', kb: 'in', fx: ['howto'], chars: [{ c: 'chester', x: 14, b: 3, h: 62, in: 'left' }],
        text: 'Search every room. Find the clues. Solve the puzzles. Hide when a Horridor is near.' },
      { bg: 'spotlight', kb: 'out', fx: ['coins'], chars: [{ c: 'chester', x: 50, b: 3, h: 66, in: 'fade', anim: 'bob' }],
        text: 'Pick up the coins. They were Mum\u2019s, and they will help you.' },
      { bg: 'spotlight', kb: 'in', fx: ['warm'], chars: [{ c: 'chester', x: 50, b: 3, h: 66, anim: 'bob' }],
        text: 'Beat the Horridors. Save Mum. Good luck, Chester.' },
    ],
    l2: [
      { bg: 'flooded', kb: 'in', chars: [{ c: 'chester', x: 26, b: 2, h: 62, in: 'left', anim: 'bob' }],
        text: 'The stairs led down to a flooded floor full of rattly pipes.' },
      { bg: 'flooded', kb: 'right', chars: [{ c: 'chester', x: 20, b: 2, h: 58 }, { c: 'inkybin', x: 50, b: 40, h: 34, in: 'fade', anim: 'float' }],
        text: 'Someone is stuck in the big fish tank. A little green squid called Inky Bin.' },
      { bg: 'flooded', kb: 'out', fx: ['shake'], chars: [{ c: 'chester', x: 20, b: 2, h: 58 }, { c: 'drip', x: 78, b: 2, h: 54, in: 'right', anim: 'sway' }],
        text: 'Watch out for Drip Drip. Find the 3 valve handles, free Inky Bin and drain the water.' },
    ],
    l3: [
      { bg: 'corridor', kb: 'in', chars: [{ c: 'chester', x: 42, b: 3, h: 64, in: 'left', anim: 'bob' }, { c: 'inkybin', x: 62, b: 6, h: 30, in: 'left', delay: 0.3, anim: 'float' }],
        text: 'Chester and Inky Bin climbed back up. The corridor looked the same... but something had changed.' },
      { bg: 'library', kb: 'in', fx: ['dark'], chars: [{ c: 'expreshon', x: 66, b: 2, h: 76, in: 'fade', anim: 'sway' }, { c: 'chester', x: 20, b: 2, h: 56 }],
        text: 'Ex Preshon lives here. Shine your torch at him and he freezes. Look away, and he runs.' },
      { bg: 'library', kb: 'out', chars: [{ c: 'chester', x: 30, b: 2, h: 62, anim: 'bob' }, { c: 'inkybin', x: 50, b: 8, h: 28, anim: 'float' }],
        text: 'Find 3 fuses, solve the mirror and crack the code on the front door.' },
    ],
    l4: [
      { bg: 'basement', kb: 'in', chars: [{ c: 'chester', x: 30, b: 2, h: 62, in: 'up', anim: 'bob' }],
        text: 'Mum was not upstairs. The trail led down into the basement.' },
      { bg: 'basement', kb: 'left', fx: ['dark', 'flicker'], chars: [{ c: 'exlena', x: 70, b: 2, h: 70, in: 'fade', anim: 'sway' }, { c: 'chester', x: 22, b: 2, h: 54 }],
        text: 'Exlena watches from the shadows. She does not like the skeleton keys.' },
      { bg: 'basement', kb: 'out', chars: [{ c: 'chester', x: 50, b: 2, h: 62, anim: 'bob' }],
        text: 'Collect 4 skeleton keys, light the candles in the right order, then drop through the furnace hatch.' },
    ],
    l5: [
      { bg: 'cells', kb: 'in', fx: ['dark'], chars: [{ c: 'chester', x: 22, b: 2, h: 62, in: 'left', anim: 'bob' }],
        text: 'Past the basement is the Naughty Room. Kids who ask too many questions get sent here.' },
      { bg: 'cells', kb: 'right', chars: [{ c: 'chester', x: 22, b: 2, h: 60 }, { c: 'thistle', x: 46, b: 10, h: 44, in: 'pop', anim: 'bob' }],
        who: 'thistle', text: 'Chester! It\u2019s me, Thistle! Watch my lights, then copy them on the switches.' },
      { bg: 'cells', kb: 'out', chars: [{ c: 'chester', x: 30, b: 2, h: 60, anim: 'bob' }, { c: 'thistle', x: 52, b: 10, h: 42, anim: 'bob' }],
        text: 'No monsters down here. Just Chester, Thistle and the pattern.' },
    ],
    l6: [
      { bg: 'arcade', kb: 'in', chars: [{ c: 'sockyshok', x: 60, b: 2, h: 70, in: 'fade', anim: 'bob' }, { c: 'chester', x: 20, b: 2, h: 56, in: 'left' }, { c: 'thistle', x: 34, b: 2, h: 40, in: 'left', delay: 0.2 }],
        text: 'Socky Shok had always seemed so friendly...' },
      { bg: 'arcade', kb: 'in', fx: ['shake', 'sparks', 'flash'], chars: [{ c: 'sockyshok', x: 60, b: 2, h: 76, anim: 'shake' }, { c: 'chester', x: 20, b: 2, h: 56 }, { c: 'thistle', x: 34, b: 2, h: 40 }],
        who: 'sockyshok', text: 'Hehe! You trusted me? Mum stays right where she is!' },
      { bg: 'arcade', kb: 'out', fx: ['sparks'], chars: [{ c: 'chester', x: 30, b: 2, h: 60, anim: 'bob' }, { c: 'thistle', x: 46, b: 2, h: 42, anim: 'bob' }],
        who: 'thistle', text: 'He was pretending all along! Pull his 3 power plugs and unplug him. Keep moving!' },
    ],
    l7: [
      { bg: 'boiler', kb: 'in', fx: ['steam'], chars: [{ c: 'chester', x: 24, b: 2, h: 60, in: 'left', anim: 'bob' }, { c: 'thistle', x: 38, b: 2, h: 40, in: 'left', delay: 0.25, anim: 'bob' }],
        text: 'With Socky Shok unplugged, Chester and Thistle followed the hot pipes down to the boiler room.' },
      { bg: 'boiler', kb: 'in', fx: ['steam', 'shake', 'dark'], chars: [{ c: 'blacky', x: 66, b: 2, h: 80, in: 'up', anim: 'sway' }, { c: 'chester', x: 20, b: 2, h: 54 }, { c: 'thistle', x: 33, b: 2, h: 36 }],
        text: 'Blacky Pants! He guards the very last door. The door that leads to Mum.' },
      { bg: 'boiler', kb: 'left', fx: ['steam'], chars: [{ c: 'blacky', x: 70, b: 2, h: 76, anim: 'sway' }, { c: 'thistle', x: 30, b: 2, h: 46, anim: 'shake' }],
        who: 'thistle', text: 'He\u2019s been watching us the whole time, Chester!' },
      { bg: 'boiler', kb: 'out', fx: ['elements'], chars: [{ c: 'chester', x: 14, b: 2, h: 56, anim: 'bob' }],
        text: 'The four glowing pylons give your Elemental Hand powers: Fire, Thunder, Earth and Water.' },
      { bg: 'boiler', kb: 'in', fx: ['elements', 'moss'], chars: [{ c: 'blacky', x: 84, b: 2, h: 60, anim: 'sway' }],
        text: 'Use them in order: Fire, then Thunder, then Earth, then Water. Every hit makes him a bit more mossy.' },
      { bg: 'boiler', kb: 'out', chars: [{ c: 'chester', x: 34, b: 2, h: 62, anim: 'bob' }, { c: 'thistle', x: 50, b: 2, h: 42, anim: 'bob' }],
        who: 'chester', text: 'Stand on the right pylon until it fills up, then fire. And dodge his zaps!' },
    ],
    l7mid: [
      { bg: 'boiler', kb: 'in', fx: ['shake', 'steam', 'flash'], chars: [{ c: 'blacky', x: 60, b: 2, h: 80, in: 'up', anim: 'shake' }],
        text: 'Blacky Pants shakes off all the moss! He stomps so hard the pylons slide to new places.' },
      { bg: 'boiler', kb: 'out', fx: ['elements'], chars: [{ c: 'thistle', x: 18, b: 2, h: 46, anim: 'bob' }],
        who: 'thistle', text: 'Same order, Chester! Fire, Thunder, Earth, Water. Look where each pylon went.' },
    ],
    l7end: [
      { bg: 'boiler', kb: 'in', fx: ['moss', 'steam'], chars: [{ c: 'blacky', x: 58, b: 2, h: 70, anim: 'sleep', moss: true }],
        text: 'Blacky Pants is covered in soft green moss. He gives a great big yawn... and falls fast asleep.' },
      { bg: 'boiler', kb: 'out', fx: ['moss'], chars: [{ c: 'blacky', x: 76, b: 2, h: 60, anim: 'sleep', moss: true }, { c: 'chester', x: 26, b: 2, h: 56, anim: 'bob' }, { c: 'thistle', x: 40, b: 2, h: 38, anim: 'bob' }],
        who: 'thistle', text: 'Shhh. Let him sleep. Look, there\u2019s a staff door behind him.' },
      { bg: 'pit', kb: 'in', fx: ['dark'], chars: [{ c: 'chester', x: 30, b: 2, h: 58, in: 'left', anim: 'bob' }],
        who: 'chester', text: 'Mum is just through that door. One more fight, and we can all go home.' },
    ],
    l8: [
      { bg: 'pit', kb: 'in', fx: ['dark'], chars: [{ c: 'chester', x: 22, b: 2, h: 58, in: 'left', anim: 'bob' }, { c: 'thistle', x: 36, b: 2, h: 38, in: 'left', delay: 0.2 }, { c: 'inkybin', x: 10, b: 3, h: 26, in: 'left', delay: 0.4, anim: 'float' }],
        text: 'Through the staff door is a cold stone pit, deep under the Day Care.' },
      { bg: 'pit', kb: 'in', chars: [{ c: 'mum', x: 50, b: 23, h: 40, in: 'fade', dim: true, cage: true }],
        text: 'And there, locked in a rusty cage... Mum!' },
      { bg: 'pit', kb: 'in', chars: [{ c: 'mum', x: 50, b: 23, h: 40, dim: true, cage: true, anim: 'shake' }],
        who: 'mum', text: 'Chester! Run!' },
      { bg: 'pit', kb: 'out', chars: [{ c: 'chester', x: 26, b: 2, h: 66, anim: 'bob' }, { c: 'mum', x: 50, b: 23, h: 40, dim: true, cage: true }],
        who: 'chester', text: 'Not this time, Mum. We\u2019re getting you out.' },
      { bg: 'pit', kb: 'left', fx: ['dark', 'flicker'], chars: [{ c: 'drip', x: 14, b: 2, h: 44, in: 'left', anim: 'sway' }, { c: 'sockyshok', x: 36, b: 2, h: 52, in: 'up', delay: 0.2, anim: 'bob' }, { c: 'expreshon', x: 62, b: 2, h: 60, in: 'up', delay: 0.4, anim: 'sway' }, { c: 'exlena', x: 86, b: 2, h: 62, in: 'right', delay: 0.6, anim: 'sway' }],
        text: 'But the Horridors are waiting: Drip Drip, Socky Shok, Ex Preshon and Exlena.' },
      { bg: 'pit', kb: 'out', chars: [{ c: 'chester', x: 34, b: 2, h: 60, anim: 'bob' }, { c: 'thistle', x: 50, b: 2, h: 40, anim: 'bob' }, { c: 'inkybin', x: 64, b: 3, h: 28, anim: 'float' }],
        text: 'This is the final match. Three rounds. Win them all, then bash the cage open. Thistle and Inky Bin will help.' },
    ],
    l8r2: [
      { bg: 'pit', kb: 'in', fx: ['dark', 'flicker'], chars: [{ c: 'expreshon', x: 60, b: 2, h: 80, in: 'up', anim: 'sway' }],
        text: 'Round 2! Ex Preshon steps out of the shadows.' },
      { bg: 'pit', kb: 'out', chars: [{ c: 'thistle', x: 22, b: 2, h: 46, anim: 'bob' }, { c: 'expreshon', x: 74, b: 2, h: 64, anim: 'sway' }],
        who: 'thistle', text: 'He throws heavy shadow balls. Keep moving and hit him when he stops!' },
    ],
    l8r3: [
      { bg: 'pit', kb: 'in', fx: ['dark', 'shake'], chars: [{ c: 'exlena', x: 58, b: 2, h: 82, in: 'up', anim: 'sway' }],
        who: 'exlena', text: 'You will NEVER take her home!' },
      { bg: 'pit', kb: 'out', chars: [{ c: 'chester', x: 22, b: 2, h: 60, anim: 'bob' }, { c: 'exlena', x: 74, b: 2, h: 66, anim: 'sway' }],
        text: 'Round 3! Exlena, the meanest Horridor of all. When she gets weak, she calls her Drip Drip scouts to help her.' },
    ],
    ending: [
      { bg: 'pit', kb: 'in', fx: ['warm', 'hearts'], chars: [{ c: 'mum', x: 46, b: 2, h: 76, in: 'fade' }, { c: 'chester', x: 58, b: 2, h: 56, in: 'right', anim: 'bob' }],
        who: 'mum', text: 'Chester. Oh, Chester. You came for me.' },
      { bg: 'pit', kb: 'out', fx: ['warm', 'hearts'], chars: [{ c: 'mum', x: 46, b: 2, h: 76 }, { c: 'chester', x: 58, b: 2, h: 56, anim: 'bob' }],
        who: 'chester', text: 'I said I would, Mum.' },
      { bg: 'morning', kb: 'in', fx: ['warm'], chars: [{ c: 'mum', x: 30, b: 2, h: 66, in: 'left' }, { c: 'chester', x: 44, b: 2, h: 50, in: 'left', delay: 0.2, anim: 'bob' }, { c: 'thistle', x: 58, b: 2, h: 34, in: 'left', delay: 0.4, anim: 'bob' }, { c: 'inkybin', x: 70, b: 4, h: 24, in: 'left', delay: 0.6, anim: 'float' }],
        text: 'Together they climbed out of the pit, up through the Day Care...' },
      { bg: 'morning', kb: 'out', fx: ['warm'], chars: [{ c: 'mum', x: 40, b: 2, h: 58, flip: true }, { c: 'chester', x: 52, b: 2, h: 44, flip: true, anim: 'bob' }, { c: 'thistle', x: 63, b: 2, h: 30, flip: true, anim: 'bob' }, { c: 'inkybin', x: 73, b: 4, h: 22, anim: 'float' }],
        text: '...and out into the warm morning sunshine. Mum was safe.' },
      { bg: 'spotlight', kb: 'in', fx: ['warm', 'logo'], chars: [],
        text: 'The end of Chapter 1. But the Horridors are not finished yet...' },
    ],
  };

  // which story card opens which scene
  const AUTO = {
    'overlay-intro': 'intro', 'overlay-l2-title': 'l2', 'overlay-l3-title': 'l3', 'overlay-l4-title': 'l4',
    'overlay-l5-intro': 'l5', 'overlay-l6-intro': 'l6', 'overlay-l7-intro': 'l7', 'overlay-l7-end': 'l7end',
    'overlay-l8-intro': 'l8', 'overlay-l8-end': 'ending',
  };

  // ---------------------------------------------------------------
  let root = null, cur = null;
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function build() {
    if (root) return;
    root = el('div', 'hcut hidden', document.body);
    // keep the scene above everything, even the game's own phone buttons
    root.style.zIndex = '2147483647';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Story');
    root.innerHTML = '<div class="hcut-stage"><div class="hcut-bgwrap"><img class="hcut-bg" alt=""><img class="hcut-bg hcut-bg2" alt=""></div><div class="hcut-fx"></div><div class="hcut-cast"></div><div class="hcut-shade"></div>' +
      '<div class="hcut-cap"><div class="hcut-who"></div><div class="hcut-text" aria-live="polite"></div><div class="hcut-foot"><span class="hcut-dots"></span><button type="button" class="hcut-next">Next</button></div></div>' +
      '<button type="button" class="hcut-skip">Skip</button></div>';
    root.querySelector('.hcut-next').addEventListener('click', (e) => { e.stopPropagation(); next(); });
    root.querySelector('.hcut-skip').addEventListener('click', (e) => { e.stopPropagation(); finish(); });
    root.addEventListener('click', () => next());
    window.addEventListener('resize', fit);
  }
  // Registered straight away so it runs before the game's own key handlers.
  // Key releases are let through so nobody is left walking with a 'stuck' arrow key.
  window.addEventListener('keydown', onKey, true);
  function onKey(e) {
    if (!cur) return;
    const k = (e.key || '').toLowerCase();
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (k === 'escape' || k === 'x') finish();
    else if (k === ' ' || k === 'enter' || k === 'e' || k === 'arrowright' || k === 'd') next();
  }
  function fit() {
    if (!root) return;
    const st = root.querySelector('.hcut-stage');
    const W = window.innerWidth, H = window.innerHeight;
    const cap = root.querySelector('.hcut-cap');
    // v1.5.0: upright phones get their own layout. The picture is bigger and the words sit underneath it, never on top.
    const portrait = W / H < 1;
    root.classList.toggle('portrait', portrait);
    if (portrait) {
      const cw = W * 1.4, ph = cw * 9 / 16;              // wider than the screen, the edges are trimmed (characters are pulled in to stay in view)
      const tu = Math.min(W * 0.009, 5);                   // size unit for the words
      const capH = tu * 38;                                 // roughly how tall the words box is
      const pt = Math.max(56, (H - (ph + 16 + capH)) / 2);
      st.style.width = W + 'px'; st.style.height = H + 'px';
      st.style.setProperty('--u', (ph / 100) + 'px');
      st.style.setProperty('--cw', cw + 'px'); st.style.setProperty('--ph', ph + 'px');
      st.style.setProperty('--pl', ((W - cw) / 2) + 'px'); st.style.setProperty('--pt', pt + 'px');
      if (cap) cap.style.setProperty('--u', tu + 'px');
      placeCast();
      return;
    }
    if (cap) cap.style.removeProperty('--u');
    placeCast();
    let w = W, h = W * 9 / 16; if (h > H) { h = H; w = H * 16 / 9; }
    st.style.width = w + 'px'; st.style.height = h + 'px';
    st.style.setProperty('--u', (h / 100) + 'px');
  }
  // on upright phones the sides of the picture are trimmed, so characters are moved in towards the middle
  function castX(x) { return root && root.classList.contains('portrait') ? 50 + (x - 50) * 0.74 : x; }
  function placeCast() { if (!root) return; root.querySelectorAll('.hcut-ch').forEach((w) => { w.style.left = castX(+w.dataset.x) + '%'; }); }
  function preload(scene) {
    const urls = new Set();
    for (const s of scene) { urls.add(BASE + 'bg-' + s.bg + '.jpg'); for (const c of s.chars || []) urls.add(BASE + c.c + '.webp'); }
    return Promise.all([...urls].map((u) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = u; })))
      .then(() => (document.fonts && document.fonts.load ? document.fonts.load('40px HorridorsCut').catch(() => {}) : null));
  }

  function play(id, opts) {
    opts = opts || {};
    const scene = SCENES[id];
    if (!scene) { if (opts.onDone) opts.onDone(); return Promise.resolve(); }
    if (cur) { const prev = cur; cur = null; if (prev.resolve) prev.resolve(); }
    build(); if (root.nextSibling) document.body.appendChild(root); fit();
    return new Promise((resolve) => {
      cur = { id, scene, i: -1, opts, resolve, typing: null, full: '' };
      root.classList.remove('hidden'); root.classList.add('loading');
      document.body.classList.add('hcut-on');
      try { localStorage.setItem('horridors:cut:' + id, '1'); } catch (e) {}
      const me = cur;
      preload(scene).then(() => { if (cur !== me) return; root.classList.remove('loading'); show(0); });
    });
  }
  function show(i) {
    const c = cur; if (!c) return;
    c.i = i; const s = c.scene[i];
    const stage = root.querySelector('.hcut-stage');
    // background: cross-fade between the two layers, each with its own slow camera move
    const a = root.querySelector('.hcut-bg:not(.on)') || root.querySelector('.hcut-bg');
    const b = root.querySelector('.hcut-bg.on');
    const src = BASE + 'bg-' + s.bg + '.jpg';
    if (!b || b.getAttribute('src') !== src || i === 0) {
      a.className = 'hcut-bg kb-' + (s.kb || 'in'); a.src = src; void a.offsetWidth; a.classList.add('on');
      if (b && b !== a) b.classList.remove('on');
    } else { b.className = 'hcut-bg on kb-' + (s.kb || 'in'); }
    // effects
    const fx = root.querySelector('.hcut-fx'); fx.innerHTML = ''; stage.className = 'hcut-stage';
    for (const f of s.fx || []) {
      stage.classList.add('fx-' + f);
      if (f === 'coins') for (let k = 0; k < 9; k++) { const d = el('span', 'hcut-coin', fx); d.style.left = (8 + k * 10.5) + '%'; d.style.animationDelay = (k * 0.18) + 's'; }
      if (f === 'sparks') for (let k = 0; k < 14; k++) { const d = el('span', 'hcut-spark', fx); d.style.left = (Math.random() * 100) + '%'; d.style.top = (10 + Math.random() * 60) + '%'; d.style.animationDelay = (Math.random() * 1.5) + 's'; }
      if (f === 'moss') for (let k = 0; k < 16; k++) { const d = el('span', 'hcut-leaf', fx); d.style.left = (Math.random() * 100) + '%'; d.style.animationDelay = (Math.random() * 3) + 's'; d.style.animationDuration = (3 + Math.random() * 2) + 's'; }
      if (f === 'steam') for (let k = 0; k < 5; k++) { const d = el('span', 'hcut-steam', fx); d.style.left = (30 + k * 9) + '%'; d.style.animationDelay = (k * 0.7) + 's'; }
      if (f === 'hearts') for (let k = 0; k < 7; k++) { const d = el('span', 'hcut-heart', fx); d.textContent = '\u2665'; d.style.left = (36 + Math.random() * 30) + '%'; d.style.animationDelay = (k * 0.45) + 's'; }
      if (f === 'fog') el('span', 'hcut-fog', fx);
      if (f === 'elements') {
        const row = el('div', 'hcut-elements', fx);
        [['FIRE', '#ff7a45'], ['THUNDER', '#ffe14a'], ['EARTH', '#8dc16b'], ['WATER', '#6fbfff']].forEach(([n, col], k) => {
          const o = el('div', 'hcut-orb', row); o.style.setProperty('--c', col); o.style.animationDelay = (0.4 + k * 0.55) + 's';
          el('i', null, o).textContent = String(k + 1); el('b', null, o).textContent = n;
        });
      }
      if (f === 'howto') {
        const g = el('div', 'hcut-howto', fx);
        [['Search', 'every room'], ['Find', 'the clues'], ['Solve', 'the puzzles'], ['Hide', 'from Horridors']].forEach(([t1, t2], k) => {
          const o = el('div', 'hcut-tip', g); o.style.animationDelay = (0.3 + k * 0.45) + 's'; o.innerHTML = '<b>' + t1 + '</b><span>' + t2 + '</span>';
        });
      }
      if (f === 'logo') { const l = el('img', 'hcut-logo', fx); l.src = './logo.png'; l.alt = 'Horridors'; el('div', 'hcut-credit', fx).textContent = 'Designed by Chester Edmunds'; }
    }
    // the characters
    const cast = root.querySelector('.hcut-cast'); cast.innerHTML = '';
    (s.chars || []).forEach((ch, k) => {
      const w = el('div', 'hcut-ch in-' + (ch.in || 'none') + ' an-' + (ch.anim || 'none') + (ch.dim ? ' dim' : '') + (ch.moss ? ' moss' : ''), cast);
      w.dataset.x = ch.x; w.style.left = castX(ch.x) + '%'; w.style.bottom = ch.b + '%'; w.style.height = ch.h + '%'; w.style.zIndex = String(ch.z || (10 + k));
      w.style.animationDelay = (ch.delay || 0) + 's';
      const im = el('img', null, w); im.src = BASE + ch.c + '.webp'; im.alt = NAMES[ch.c] || ''; im.draggable = false;
      if (ch.flip) im.style.transform = 'scaleX(-1)';
      im.style.animationDelay = (0.9 + (ch.delay || 0) + k * 0.13) + 's';
      if (ch.cage) el('div', 'hcut-bars', w);
    });
    // the words
    const who = root.querySelector('.hcut-who');
    if (s.who) { who.textContent = NAMES[s.who] || s.who; who.style.background = COLORS[s.who] || '#e34d6f'; who.style.display = ''; }
    else who.style.display = 'none';
    const dots = root.querySelector('.hcut-dots'); dots.innerHTML = '';
    for (let k = 0; k < c.scene.length; k++) el('i', k === i ? 'on' : (k < i ? 'done' : null), dots);
    root.querySelector('.hcut-next').textContent = i === c.scene.length - 1 ? (c.opts.lastLabel || 'Let\u2019s go') : 'Next';
    type(s.text || '');
  }
  function type(t) {
    const c = cur; const box = root.querySelector('.hcut-text');
    if (c.typing) clearInterval(c.typing);
    c.full = t; let n = 0; box.textContent = '';
    root.classList.add('typing');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { box.textContent = t; root.classList.remove('typing'); return; }
    c.typing = setInterval(() => {
      n += 2; box.textContent = t.slice(0, n);
      if (n >= t.length) { clearInterval(c.typing); c.typing = null; root.classList.remove('typing'); }
    }, 33);
  }
  function next() {
    const c = cur; if (!c || root.classList.contains('loading')) return;
    if (c.typing) { clearInterval(c.typing); c.typing = null; root.querySelector('.hcut-text').textContent = c.full; root.classList.remove('typing'); return; }
    if (c.i < c.scene.length - 1) show(c.i + 1); else finish();
  }
  function finish() {
    const c = cur; if (!c) return;
    cur = null; if (c.typing) clearInterval(c.typing);
    root.classList.add('hidden'); document.body.classList.remove('hcut-on');
    root.querySelector('.hcut-cast').innerHTML = ''; root.querySelector('.hcut-fx').innerHTML = '';
    if (c.opts.onDone) { try { c.opts.onDone(); } catch (e) { console.error(e); } }
    c.resolve();
  }

  // play the matching scene whenever a level's first story card opens
  const wasHidden = new Map();
  function watch() {
    for (const id of Object.keys(AUTO)) {
      const o = document.getElementById(id); if (!o) continue;
      wasHidden.set(id, o.classList.contains('hidden'));
      new MutationObserver(() => {
        const hid = o.classList.contains('hidden');
        if (wasHidden.get(id) && !hid && !window.__hcutOff) {
          // the first-game story comic: play the moving version, then close the comic for the player
          if (id === 'overlay-intro') play('intro', { onDone: () => { const b = document.getElementById('btn-intro-close'); if (b && !o.classList.contains('hidden')) b.click(); } });
          else play(AUTO[id]);
        }
        wasHidden.set(id, hid);
      }).observe(o, { attributes: true, attributeFilter: ['class'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();

  window.HorridorsCut = { play, active: () => !!cur, scenes: SCENES, skip: finish, next };
})();
