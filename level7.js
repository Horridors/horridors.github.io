// =====================================================================
// HORRIDORS - LEVEL 7: BLACKY PANTS
// A new monster. Chester attacks with the Grabpack, firing elements in
// a specific order: 🔥 FIRE → ⚡ THUNDER → 🌱 EARTH → 💧 WATER. Each element
// charges up when the matching wall pylon is stood on; once charged,
// press the corresponding hotkey to shoot. Any wrong element = he resets.
// After all four, Blacky Pants becomes a soft mossy boulder, snoozing.
// Boots via window.__startLevel7().
// =====================================================================
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const VIEW_W = canvas.width;
  const VIEW_H = canvas.height;

  const WORLD_W = 1400, WORLD_H = 820;
  const ARENA = { x1: 80, x2: WORLD_W - 80, y1: 120, y2: WORLD_H - 80 };

  const cam = { x: 0, y: 0 };
  // v1.2.9: touch players fire with the A button, not number keys.
  const isTouch = () => document.body.classList.contains('has-touch');
  const fireWord = (k) => isTouch() ? 'tap A' : `press ${k}`;

  // Element order the player must follow
  const ELEMENTS = [
    { id: 'fire',    color: '#ff7a45', key: '1', label: '🔥 FIRE',    hint: 'The red pylon — stand on it, then press 1 (or tap A).' },
    { id: 'thunder', color: '#ffe14a', key: '2', label: '⚡ THUNDER', hint: 'The yellow pylon — stand on it, then press 2 (or tap A).' },
    { id: 'earth',   color: '#8dc16b', key: '3', label: '🌱 EARTH',   hint: 'The green pylon — stand on it, then press 3 (or tap A).' },
    { id: 'water',   color: '#6fbfff', key: '4', label: '💧 WATER',  hint: 'The blue pylon — stand on it, then press 4 (or tap A).' },
  ];

  // Pylons around the arena
  const PYLONS = [
    { id: 'fire',    x: 180,            y: 260, w: 64, h: 64, color: '#ff7a45' },
    { id: 'thunder', x: WORLD_W - 244,  y: 260, w: 64, h: 64, color: '#ffe14a' },
    { id: 'earth',   x: 180,            y: 620, w: 64, h: 64, color: '#8dc16b' },
    { id: 'water',   x: WORLD_W - 244,  y: 620, w: 64, h: 64, color: '#6fbfff' },
  ];

  const state = {
    scene: 'title',
    speakerLine: null, speakerT: 0,
    muted: false,
    // Boss
    boss: { x: WORLD_W/2 - 70, y: ARENA.y1 + 180, w: 140, h: 160, bob: 0, stage: 0, shake: 0, state: 'ready', mossLevel: 0, vx: 1, patrolMin: 260, patrolMax: WORLD_W - 400 },
    // Charge — which element pylon is currently active under player
    charge: null,    // 'fire'|'thunder'|'earth'|'water'|null
    chargeAmt: 0,
    hp: 3, hitCd: 0,
    ending: false,
    screenFlash: 0,
    lastShotT: 0,
    objectives: [
      { id: 'fire',    text: 'Blast Blacky Pants with FIRE',    done: false },
      { id: 'thunder', text: 'Hit him with THUNDER',            done: false },
      { id: 'earth',   text: 'Smother him with EARTH (moss)',   done: false },
      { id: 'water',   text: 'Finish with WATER',               done: false },
    ],
  };

  const projectiles = []; // {x,y,vx,vy,life,element,r,trail:[]}
  const bossZaps = [];    // {x,y,vx,vy,life,r} — punches from Blacky

  // Cutscene
  const cutscene = {
    active: false, page: 0,
    pages: [
      { title: 'Two rounds',
        text: 'Round 1: hit Blacky Pants with FIRE, then THUNDER, then EARTH, then WATER.\nRound 2: he shakes off the moss and moves the pylons. Same order again, find where they went.' },
      { title: 'Controls',
        text: 'Stand ON a matching pylon to charge. When the pylon\'s bar fills, press its number key (1-4) on keyboard, or the A button on touch, to fire. Go in order. Three hits and you\'re out.' },
    ],
  };

  // ---------- Input ----------
  const keys = new Set(); const justPressed = new Set();
  function keydown(e) {
    const k = (e.key || '').toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) justPressed.add(k);
    keys.add(k);
  }
  function keyup(e) { keys.delete((e.key || '').toLowerCase()); }
  function blur() { keys.clear(); }
  const isDown = (...ks) => ks.some(k => keys.has(k));
  const wasPressed = (...ks) => ks.some(k => justPressed.has(k));

  // ---------- Audio ----------
  let audioCtx = null, masterGain = null;
  function ensureAudio() {
    if (audioCtx) return;
    const prev = window.__horridorsL6 || window.__horridorsL5 || window.__horridorsL4 || window.__horridorsL3 || window.__horridorsL2 || window.__horridorsL1;
    if (prev && prev.audioCtx && prev.audioCtx()) { audioCtx = prev.audioCtx(); masterGain = prev.masterGain(); return; }
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = state.muted ? 0 : 0.5;
      masterGain.connect(audioCtx.destination);
    } catch {}
  }
  function tone(f, d, t = 'sine', v = 0.2) {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
    o.type = t; o.frequency.value = f;
    g.gain.setValueAtTime(v, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + d);
    o.connect(g).connect(masterGain);
    o.start(); o.stop(audioCtx.currentTime + d);
  }
  function sfx(n) {
    if (!audioCtx || state.muted) return;
    switch (n) {
      case 'fire':    [880, 660, 440].forEach((f,i) => setTimeout(() => tone(f, 0.18, 'sawtooth', 0.2), i*40)); break;
      case 'thunder': tone(1800, 0.12, 'square', 0.22); setTimeout(() => tone(220, 0.3, 'sawtooth', 0.22), 80); break;
      case 'earth':   tone(150, 0.35, 'triangle', 0.2); setTimeout(() => tone(110, 0.25, 'triangle', 0.18), 120); break;
      case 'water':   tone(520, 0.25, 'sine', 0.22); setTimeout(() => tone(420, 0.3, 'sine', 0.2), 160); break;
      case 'wrong':   tone(140, 0.35, 'sawtooth', 0.24); break;
      case 'hit':     tone(320, 0.25, 'square', 0.24); break;
      case 'charge':  tone(700, 0.06, 'triangle', 0.12); break;
      case 'full':    [600,900,1200].forEach((f,i) => setTimeout(() => tone(f,0.12,'triangle',0.2), i*80)); break;
      case 'bossHit': tone(100, 0.4, 'sawtooth', 0.26); break;
      case 'win':     [523,659,784,1047,1320].forEach((f,i)=>setTimeout(()=>tone(f,0.2,'triangle',0.25), i*110)); break;
      case 'boom':    tone(80, 0.4, 'sawtooth', 0.3); break;
    }
  }
  let ambientNodes = null;
  function startAmbient() { if (audioCtx && window.HorridorsAmbient) ambientNodes = window.HorridorsAmbient.start(audioCtx, masterGain, { mood: 'abyss' }); if (audioCtx && window.HorridorsMusic) window.HorridorsMusic.setTheme(audioCtx, masterGain, 'l7'); }
  function stopAmbient() { if (ambientNodes && ambientNodes.stop) ambientNodes.stop(); ambientNodes = null; }

  function speak(line, d = 3000) { state.speakerLine = line; state.speakerT = d / 1000; }

  // ---------- Player + allies ----------
  const player = { x: WORLD_W/2 - 11, y: ARENA.y2 - 80, w: 22, h: 28, facing: 1 };
  const thistle = { x: WORLD_W/2 - 40, y: ARENA.y2 - 80, w: 20, h: 26, trail: [] };
  // Obstacles
  const obstacles = [];
  function addWall(x,y,w,h){ obstacles.push({x,y,w,h}); }
  function buildWorld() {
    obstacles.length = 0;
    addWall(0, 0, WORLD_W, ARENA.y1);
    addWall(0, ARENA.y2, WORLD_W, WORLD_H - ARENA.y2);
    addWall(0, 0, ARENA.x1, WORLD_H);
    addWall(ARENA.x2, 0, WORLD_W - ARENA.x2, WORLD_H);
  }
  function rectIntersect(a,b){ return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function moveWithCollision(ent, dx, dy) {
    ent.x += dx;
    for (const o of obstacles) if (rectIntersect(ent, o)) { if (dx > 0) ent.x = o.x - ent.w; else if (dx < 0) ent.x = o.x + o.w; }
    ent.y += dy;
    for (const o of obstacles) if (rectIntersect(ent, o)) { if (dy > 0) ent.y = o.y - ent.h; else if (dy < 0) ent.y = o.y + o.h; }
  }

  // ---------- Sprite cache ----------
  const cache = {};
  function spriteCache(key, w, h, drawFn) {
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    drawFn(c.getContext('2d'));
    cache[key] = c; return c;
  }

  function buildBlackyPantsSprite(mossLevel) {
    return spriteCache('blacky_v22_' + mossLevel, 170, 200, (g) => {
      const img = window.HorridorsSprites && window.HorridorsSprites.getCharacterImage('blacky');
      // Shadow
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.beginPath(); g.ellipse(85, 194, 48, 5, 0, 0, Math.PI*2); g.fill();
      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        const h = 180;
        const w = h * aspect;
        g.drawImage(img, (170 - w) / 2, 10, w, h);
        // Moss overlay: tint green with alpha proportional to mossLevel
        if (mossLevel > 0) {
          g.save();
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = `rgba(74, 130, 58, ${0.18 * mossLevel})`;
          g.fillRect(0, 0, 170, 200);
          // Leafy specks
          g.fillStyle = '#4a823a';
          for (let i = 0; i < mossLevel * 8; i++) {
            const lx = 40 + Math.random() * 90;
            const ly = 30 + Math.random() * 140;
            g.beginPath(); g.ellipse(lx, ly, 4, 2, Math.random() * Math.PI, 0, Math.PI * 2); g.fill();
          }
          g.restore();
        }
      }
    });
  }

  function buildPlayerSprite(facing) {
    return spriteCache('l7_player_' + facing, 32, 48, (g) => {
      // Same as L6 player sprite
      const cx = 16, cy = 46; const f = facing;
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath(); g.ellipse(cx, cy + 2, 12, 3, 0, 0, Math.PI*2); g.fill();
      g.strokeStyle = '#141414'; g.lineWidth = 2;
      g.fillStyle = '#3b2a6e';
      g.fillRect(cx - 7, cy - 6, 5, 8); g.fillRect(cx + 2, cy - 6, 5, 8);
      g.fillStyle = '#f6d854';
      g.beginPath(); g.moveTo(cx-10, cy-6); g.lineTo(cx-11, cy-22); g.lineTo(cx+11, cy-22); g.lineTo(cx+10, cy-6); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f6d854'; g.beginPath(); g.arc(cx, cy-26, 9, 0, Math.PI*2); g.fill(); g.stroke();
      g.fillStyle = '#f5d2aa'; g.beginPath(); g.arc(cx, cy-26, 6, 0, Math.PI*2); g.fill();
      g.fillStyle = '#141414';
      g.beginPath(); g.arc(cx - 2 + f*0.5, cy-26, 0.9, 0, Math.PI*2); g.fill();
      g.beginPath(); g.arc(cx + 2 + f*0.5, cy-26, 0.9, 0, Math.PI*2); g.fill();
      g.strokeStyle = '#141414'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(cx, cy-23, 1.4, 0.1*Math.PI, 0.9*Math.PI); g.stroke();
      // Grabpack visible (small green backpack + nozzle)
      g.fillStyle = '#4aa86b';
      g.fillRect(cx - 10 + (f === 1 ? 0 : 5), cy - 22, 6, 12);
      g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(cx + f*12, cy - 16, 2.5, 0, Math.PI*2); g.fill();
    });
  }
  function buildThistleSprite() {
    return spriteCache('l7_thistle', 40, 70, (g) => {
      const cx = 20, cy = 66; const s = 0.9;
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.fillStyle = 'rgba(0,0,0,0.2)';
      g.beginPath(); g.ellipse(cx, cy + 2, 14, 3, 0, 0, Math.PI*2); g.fill();
      g.strokeStyle = '#141414'; g.lineWidth = 2;
      g.fillStyle = '#fbd34a';
      g.beginPath(); g.ellipse(cx, cy - 18*s, 12*s, 12*s, 0, 0, Math.PI*2); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx, cy - 36*s, 12*s, 12*s, 0, 0, Math.PI*2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - 8*s, cy - 45*s); g.lineTo(cx - 14*s, cy - 58*s); g.lineTo(cx - 4*s, cy - 47*s); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx + 4*s, cy - 47*s); g.lineTo(cx + 12*s, cy - 58*s); g.lineTo(cx + 8*s, cy - 45*s); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f7c7d8'; g.fillRect(cx - 10*s, cy - 46*s, 20*s, 3*s);
      g.fillStyle = '#fbd34a';
      g.beginPath(); g.moveTo(cx - 8*s, cy - 46*s); g.lineTo(cx - 6*s, cy - 55*s); g.lineTo(cx + 6*s, cy - 55*s); g.lineTo(cx + 8*s, cy - 46*s); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff';
      g.beginPath(); g.ellipse(cx-5*s, cy-37*s, 3*s, 3.5*s, 0, 0, Math.PI*2); g.fill();
      g.beginPath(); g.ellipse(cx+5*s, cy-37*s, 3*s, 3.5*s, 0, 0, Math.PI*2); g.fill();
      g.fillStyle = '#141414';
      g.beginPath(); g.arc(cx-5*s, cy-37*s, 1.3*s, 0, Math.PI*2); g.fill();
      g.beginPath(); g.arc(cx+5*s, cy-37*s, 1.3*s, 0, Math.PI*2); g.fill();
      g.strokeStyle = '#141414'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(cx, cy-32*s, 4*s, 0.2*Math.PI, 0.8*Math.PI); g.stroke();
    });
  }
  function buildPylonSprite(color) {
    return spriteCache('pylon_' + color, 80, 80, (g) => {
      g.fillStyle = '#1a1228';
      g.fillRect(8, 8, 64, 64);
      g.strokeStyle = '#0a0612'; g.lineWidth = 2;
      g.strokeRect(8+0.5, 8+0.5, 63, 63);
      g.fillStyle = color;
      g.beginPath(); g.arc(40, 40, 18, 0, Math.PI*2); g.fill();
      g.strokeStyle = '#0a0612'; g.lineWidth = 2;
      g.beginPath(); g.arc(40, 40, 18, 0, Math.PI*2); g.stroke();
      // Inner rune
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(40, 40, 6, 0, Math.PI*2);
      g.fill();
    });
  }

  // ---------- Boss logic ----------
  function currentExpectedId() {
    return ELEMENTS[state.boss.stage]?.id || null;
  }
  function shootElement(elId) {
    if (state.boss.state !== 'ready') return;
    const expected = currentExpectedId();
    // v1.5.0: a second press of the element that just landed is ignored, never punished
    const prevEl = ELEMENTS[state.boss.stage - 1];
    if (expected !== elId && prevEl && prevEl.id === elId && (performance.now() / 1000 - (state.lastHitT || 0)) < 2) return;
    // and on Easy a wrong element just gets a reminder, the order is kept
    const _dW = (window.__difficulty && window.__difficulty.get()) || {};
    if (expected !== elId && _dW.id === 'easy') {
      sfx('wrong');
      const want = ELEMENTS[state.boss.stage];
      speak('Not that one. Next is ' + (want ? want.label : '') + '.', 2200);
      return;
    }
    if (expected !== elId) {
      sfx('wrong');
      speak('WRONG ELEMENT! Reset the order.', 2400);
      state.boss.stage = 0;
      state.objectives.forEach(o => o.done = false);
      state.boss.mossLevel = 0;
      if (window.HorridorsTasks) window.HorridorsTasks.refresh();
      return;
    }
    if (state.chargeAmt < 1) {
      sfx('wrong');
      speak('Pylon not charged yet!', 1600);
      return;
    }
    // Fire projectile from player toward boss
    const tx = state.boss.x + state.boss.w/2;
    const ty = state.boss.y + state.boss.h/2;
    const sx = player.x + player.w/2, sy = player.y + player.h/2;
    const dx = tx - sx, dy = ty - sy;
    const d = Math.hypot(dx, dy) || 1;
    const spd = 620;
    projectiles.push({ x: sx, y: sy, vx: dx/d * spd, vy: dy/d * spd, life: 1.6, r: 18, element: elId, trail: [] });
    sfx(elId);
    state.chargeAmt = 0;
    state.lastShotT = performance.now() / 1000;
  }

  function bossHit(elId) {
    // Advance stage
    const el = ELEMENTS[state.boss.stage];
    if (!el || el.id !== elId) return;
    state.objectives.find(o => o.id === elId).done = true;
    state.boss.stage++;
    state.lastHitT = performance.now() / 1000;
    state.boss.mossLevel = Math.min(4, state.boss.stage);
    state.boss.shake = 1.2;
    state.screenFlash = 0.6;
    sfx('bossHit');
    if (state.boss.stage >= ELEMENTS.length && (state.round || 1) < 2) {
      // v1.5.0: Round 2. He shakes off the moss and stomps the pylons into new places.
      state.boss.state = 'stunned';
      sfx('win');
      speak('He\'s full of moss... wait. He\'s shaking it off!', 2600);
      setTimeout(() => {
        const goRound2 = () => {
          state.round = 2;
          movePylons();
          state.boss.stage = 0; state.boss.mossLevel = 0; state.boss.state = 'ready'; state.boss.shake = 0;
          state.objectives.forEach(o => o.done = false);
          state.charge = null; state.chargeAmt = 0;
          projectiles.length = 0; bossZaps.length = 0; bossPunchCd = 2.5;
          justPressed.clear();
          state.run = (state.run || 0) + 1;            // the 3D view builds the room afresh with the pylons in their new places
          state.scene = 'play';
          if (window.HorridorsTasks) window.HorridorsTasks.refresh('l7', l7DoneIds);
          speak(`Round 2! FIRE first again. Find the red pylon, then ${fireWord(1)}.`, 3600);
        };
        state.scene = 'story';
        if (window.HorridorsCut) window.HorridorsCut.play('l7mid', { onDone: goRound2, lastLabel: 'Round 2' });
        else goRound2();
      }, 2400);
      return;
    }
    if (state.boss.stage >= ELEMENTS.length) {
      state.boss.state = 'defeated';
      sfx('win');
      speak('Blacky Pants is FULL MOSS. He\'s just a big snoring bush now.', 2800);
      setTimeout(() => {
        speak("He's sleeping now. Mossy and peaceful. Good night, big guy.", 2800);
      }, 2800);
      setTimeout(() => {
        speak('Only one door left, Chester. Mum is just through it.', 2600);
      }, 5600);
      setTimeout(() => {
        state.ending = true; state.scene = 'end';
        document.getElementById('overlay-l7-end')?.classList.remove('hidden');
      }, 8400);
    } else {
      const next = ELEMENTS[state.boss.stage];
      speak(`Nice hit! Next: ${next.label}.`, 2400);
    }
  }

  // v1.5.0: Round 2 moves every pylon to a different corner
  const PYLON_HOME = PYLONS.map(p => ({ x: p.x, y: p.y }));
  function movePylons() {
    const spots = PYLON_HOME.map(q => ({ x: q.x, y: q.y }));
    // fire -> water's corner, thunder -> earth's, earth -> thunder's, water -> fire's (nobody stays put)
    const order = [3, 2, 1, 0];
    PYLONS.forEach((p, k) => { p.x = spots[order[k]].x; p.y = spots[order[k]].y; });
  }
  function homePylons() { PYLONS.forEach((p, k) => { p.x = PYLON_HOME[k].x; p.y = PYLON_HOME[k].y; }); }

  // v1.14.0: the numbers this fight uses. Extreme stays exactly as it was in v1.13 (speed 1.6, rate 1.6, three punches):
  // every harder Extreme that was tried (five or seven punches, quicker punches) could not be won by the test robot.
  function l7Tune() {
    const d = (window.__difficulty && window.__difficulty.get()) || { speedMul: 1, aggroMul: 1, extraShots: 0 };
    if (d.id === 'extreme') return { speedMul: 1.6, aggroMul: 1.6, extraShots: 0 };
    return d;
  }

  function bossPunch() {
    const sx = state.boss.x + state.boss.w/2, sy = state.boss.y + state.boss.h/2;
    const tx = player.x + player.w/2, ty = player.y + player.h/2;
    const dx = tx - sx, dy = ty - sy;
    const d = Math.hypot(dx, dy) || 1;
    // Faster base zap, and throw a spread (3 projectiles: straight + ±15° angles)
    const baseVx = dx / d, baseVy = dy / d;
    const _dL7 = l7Tune();
    // First person on Easy: Chester cannot see a punch coming from behind, so they fly a little slower.
    const SPEED = 240 * _dL7.speedMul * ((fpOn() && window.HorridorsFP.tier() === 'easy') ? FP_EASY_SLOW : 1);
    // (and on Easy in first person he throws one punch at a time, not three, so one step to the side always gets clear)
    // v1.14.0: Hard throws five punches in a fan when you play from above. Easy, Medium and Extreme throw three, as before.
    // In first person Hard also keeps three (they are still faster and come more often): the test robot could not win with five.
    const _fan = [[0, 0.26, -0.26], [0, 0.24, -0.24, 0.48, -0.48]][fpOn() ? 0 : Math.min(1, _dL7.extraShots || 0)];
    const angles = (fpOn() && window.HorridorsFP.tier() === 'easy') ? [0] : _fan; // center + ~15° spread
    for (const a of angles) {
      const cs = Math.cos(a), sn = Math.sin(a);
      const vx = (baseVx * cs - baseVy * sn) * SPEED;
      const vy = (baseVx * sn + baseVy * cs) * SPEED;
      bossZaps.push({ x: sx, y: sy, vx, vy, life: 3.2, r: 16 });
    }
    try { sfx && sfx('boom'); } catch(e){}
  }

  let bossPunchCd = 2.0;

  // ---------- Update ----------
  function update(dt) {
    if (state.scene !== 'play') return;
    if (state.speakerT > 0) state.speakerT -= dt;
    if (state.hitCd > 0) state.hitCd -= dt;
    if (state.boss.shake > 0) state.boss.shake -= dt;
    if (state.screenFlash > 0) state.screenFlash -= dt;

    // Boss movement — slow patrol L/R, if not defeated
    state.boss.bob = Math.sin(performance.now() / 500) * 5;
    if (state.boss.state === 'ready') {
      const _dL7m = l7Tune();
      state.boss.x += state.boss.vx * 70 * _dL7m.speedMul * dt;
      if (state.boss.x < state.boss.patrolMin) { state.boss.x = state.boss.patrolMin; state.boss.vx = 1; }
      if (state.boss.x > state.boss.patrolMax) { state.boss.x = state.boss.patrolMax; state.boss.vx = -1; }
      bossPunchCd -= dt;
      if (bossPunchCd <= 0) {
        bossPunch();
        bossPunchCd = (1.6 + Math.random() * 1.0) / Math.max(0.5, _dL7m.aggroMul);
      }
    }

    // Input
    let dx = 0, dy = 0;
    const fp = fpOn();
    if (wasPressed('v') && window.HorridorsFP && window.HorridorsFP.can(7)) window.HorridorsFP.toggle();
    if (fp) {
      // First person: walking is measured from the way Chester is looking (see fp-view.js). The look angle lives in player.fpa.
      if (typeof player.fpa !== 'number') player.fpa = -Math.PI / 2;       // he starts out looking up the room at Blacky Pants
      const m = window.HorridorsFP.walk(player, dt, isDown, 'fpa');
      dx = m.dx; dy = m.dy;
      player.fpMove = !!(dx || dy);
      player.facing = Math.cos(player.fpa) >= 0 ? 1 : -1;
      if (player.fpMove) player.walkPhase = (player.walkPhase || 0) + dt * 9;
    } else {
      if (keys.has('arrowleft') || keys.has('a')) { dx -= 1; player.facing = -1; }
      if (keys.has('arrowright') || keys.has('d')) { dx += 1; player.facing = 1; }
      if (keys.has('arrowup') || keys.has('w')) dy -= 1;
      if (keys.has('arrowdown') || keys.has('s')) dy += 1;
      if (dx && dy) { dx *= 0.707; dy *= 0.707; }
      player.fpa = undefined; player.pitch = 0; player.fpMove = false;
    }
    L7_3D.guide = fp ? window.HorridorsFP.guide(l7Goal(), dt, false) : null;
    const SPEED = 210;
    moveWithCollision(player, dx * SPEED * dt, dy * SPEED * dt);
    // First person: each pylon's post stands just behind its pad. From above Chester's picture simply passes in front of it;
    // through his own eyes he would walk into the middle of it, so here the post is solid.
    if (fp) for (const q of PYLONS) {
      const o = { x: q.x + q.w / 2 - 30, y: q.y + q.h / 2 - 86, w: 60, h: 48 };
      if (!rectIntersect(player, o)) continue;
      const l = player.x + player.w - o.x, r = o.x + o.w - player.x, u = player.y + player.h - o.y, d = o.y + o.h - player.y, m = Math.min(l, r, u, d);
      if (m === l) player.x = o.x - player.w; else if (m === r) player.x = o.x + o.w; else if (m === u) player.y = o.y - player.h; else player.y = o.y + o.h;
    }

    // Thistle follows player
    thistle.trail.push({ x: player.x, y: player.y });
    if (thistle.trail.length > 22) thistle.trail.shift();
    const target = thistle.trail[0] || { x: player.x - 30, y: player.y };
    const tdx = target.x - thistle.x, tdy = target.y - thistle.y;
    const tD = Math.hypot(tdx, tdy);
    if (tD > 6) {
      const tvx = (tdx / tD) * 190 * dt, tvy = (tdy / tD) * 190 * dt;
      moveWithCollision(thistle, Math.max(-9, Math.min(9, tvx)), Math.max(-9, Math.min(9, tvy)));
    }

    // Find pylon the player is standing on
    let onPylon = null;
    for (const p of PYLONS) {
      if (rectIntersect(player, { x: p.x, y: p.y, w: p.w, h: p.h })) { onPylon = p; break; }
    }
    if (onPylon) {
      // Valid only if it matches current stage
      const expected = currentExpectedId();
      if (onPylon.id === expected) {
        state.charge = onPylon.id;
        const chT = state.chargeTime || 1.1;
        state.chargeAmt = Math.min(1, state.chargeAmt + dt / chT);
        if (state.chargeAmt >= 1 && state.chargeAmt - dt / chT < 1) sfx('full');
      } else {
        // On wrong pylon — tell them
        state.charge = onPylon.id;
        state.chargeAmt = 0;
      }
    } else {
      state.charge = null;
      state.chargeAmt = Math.max(0, state.chargeAmt - dt / 2.2);
    }

    // Element hotkeys (1..4) — desktop
    if (wasPressed('1')) shootElement('fire');
    if (wasPressed('2')) shootElement('thunder');
    if (wasPressed('3')) shootElement('earth');
    if (wasPressed('4')) shootElement('water');
    // Tablet/mobile: A button (key 'e') fires whichever pylon is charged
    if (wasPressed('e', 'E') && state.charge && state.chargeAmt >= 1) {
      shootElement(state.charge);
    }

    // Update projectiles
    for (const pr of projectiles) {
      pr.trail.push({ x: pr.x, y: pr.y });
      if (pr.trail.length > 14) pr.trail.shift();
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      // Hit boss
      const bx = state.boss.x + state.boss.w/2, by = state.boss.y + state.boss.h/2;
      if (Math.hypot(pr.x - bx, pr.y - by) < 70 + pr.r && state.boss.state === 'ready') {
        pr.life = 0;
        bossHit(pr.element);
      }
      if (pr.x < ARENA.x1 || pr.x > ARENA.x2 || pr.y < ARENA.y1 || pr.y > ARENA.y2) pr.life = 0;
    }
    for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].life <= 0) projectiles.splice(i, 1);

    // Boss zaps hit player
    for (const z of bossZaps) {
      z.x += z.vx * dt; z.y += z.vy * dt; z.life -= dt;
      const dxp = z.x - (player.x + player.w/2);
      const dyp = z.y - (player.y + player.h/2);
      if (state.hitCd <= 0 && Math.hypot(dxp, dyp) < z.r + 12) {
        z.life = 0; state.hitCd = 0.9 + (state.shieldBonus || 0); state.hp--;
        state.screenFlash = 0.7; sfx('hit');
        if (state.hp <= 0) {
          speak('Knocked down. Restarting the fight.', 2400);
          state.hp = maxHearts();          // every heart comes back, shop extras included
          state.boss.stage = 0; state.boss.mossLevel = 0;   // in Round 2 you stay in Round 2
          state.objectives.forEach(o => o.done = false);
          player.x = WORLD_W/2 - 11; player.y = ARENA.y2 - 80;
        } else speak(`Ouch! ${state.hp} hits left.`, 1600);
      }
      if (z.x < ARENA.x1 || z.x > ARENA.x2 || z.y < ARENA.y1 || z.y > ARENA.y2) z.life = 0;
    }
    for (let i = bossZaps.length - 1; i >= 0; i--) if (bossZaps[i].life <= 0) bossZaps.splice(i, 1);

    // Camera
    let tCamX = player.x + player.w/2 - VIEW_W/2;
    let tCamY = player.y + player.h/2 - VIEW_H/2;
    tCamX = Math.max(0, Math.min(WORLD_W - VIEW_W, tCamX));
    tCamY = Math.max(0, Math.min(WORLD_H - VIEW_H, tCamY));
    cam.x += (tCamX - cam.x) * Math.min(1, dt * 6);
    cam.y += (tCamY - cam.y) * Math.min(1, dt * 6);

    // AIR crystal (Elemental Hand): blown in from the ceiling vents. Floats
    // near the top-center of the arena. Pickup only matters if player already
    // has the Grabpack and doesn't yet own Air.
    if (window.HorridorsWallet && window.HorridorsWallet.hasGrabpack() && !window.HorridorsWallet.hasElement('air')) {
      if (!state.airCrystal) {
        // Floated down from the ceiling vent and settled just to the LEFT of
        // the player's spawn point — so it's visible in the camera on round 1
        // and can be grabbed before the boss fight begins in earnest.
        state.airCrystal = {
          // Just to the left of the player's spawn column but safely inside the
          // camera's default horizontal window, so it's visible immediately.
          x: WORLD_W / 2 - 210,
          y: ARENA.y2 - 170,
          w: 22, h: 22, collected: false,
        };
        if (!state.airCrystalHinted) {
          state.airCrystalHinted = true;
          setTimeout(() => { try { speak('💨 A breeze flutters to your LEFT — Air crystal.', 3400); } catch(e) {} }, 1600);
        }
      }
      const it = state.airCrystal;
      if (!it.collected && rectIntersect(player, it)) {
        it.collected = true;
        sfx('charge');
        window.HorridorsWallet.unlockElement('air');
        window.HorridorsWallet.addCoins(3);
        speak('💨 AIR crystal! The vent breeze slotted it in.', 3600);
      }
    }

    if (window.HorridorsTasks) window.HorridorsTasks.refresh('l7', l7DoneIds);
    justPressed.clear();
  }

  // ---------- First person (through Chester's eyes) ----------
  // Everything here is switched off unless the first-person picture is really on screen,
  // so the game from above plays exactly as before.
  const FP_EASY_SLOW = 0.72;
  function fpOn() { const f = window.HorridorsFP; return !!(f && f.active(7)); }
  // The next thing Chester needs to do, as a spot in the level: the pylon to stand on, then Blacky Pants once it is charged.
  function l7Goal() {
    if (state.scene !== 'play' || state.boss.state !== 'ready') return null;
    const id = currentExpectedId(); if (!id) return null;
    if (state.charge === id && state.chargeAmt >= 1) return { x: state.boss.x + state.boss.w / 2, y: state.boss.y + state.boss.h - 10, top: 3.0, key: 'fire' + (state.round || 1) + id };
    const p = PYLONS.find((q) => q.id === id);
    return p ? { x: p.x + p.w / 2, y: p.y + p.h / 2, top: 2.2, key: 'pylon' + (state.round || 1) + id } : null;
  }
  function fpHud() {
    const FPH = window.HorridorsFP;
    const px = player.x + player.w / 2, py = player.y + player.h / 2;
    const rects = [{ x: ARENA.x1, y: ARENA.y1, w: ARENA.x2 - ARENA.x1, h: ARENA.y2 - ARENA.y1, color: '#3a3448' }];
    for (const p of PYLONS) rects.push({ x: p.x - 8, y: p.y - 8, w: p.w + 16, h: p.h + 16, color: p.color });
    const P = { x: px, y: py, facing: typeof player.fpa === 'number' ? player.fpa : 0 };
    const threats = [];
    let warn = null, wd = 340;
    if (state.scene === 'play' && state.boss.state === 'ready') {
      threats.push({ x: state.boss.x + state.boss.w / 2, y: state.boss.y + state.boss.h / 2, color: '#ff4a5a' });
      for (const z of bossZaps) {
        threats.push({ x: z.x, y: z.y, color: '#c9a0ff' });
        // only warn about a punch that is flying towards Chester and that he is not already looking at
        const dx = px - z.x, dy = py - z.y, d = Math.hypot(dx, dy) || 1, sp = Math.hypot(z.vx, z.vy) || 1;
        const closing = (dx * z.vx + dy * z.vy) / (d * sp);
        if (d < wd && closing > 0.9) { const w = FPH.where(P, z.x, z.y); if (w !== 'in front of you') { wd = d; warn = 'Punch coming ' + (w === 'behind you' ? 'from behind you' : w) + '. Step to the side'; } }
      }
    }
    FPH.hud({ bounds: { x: ARENA.x1 - 20, y: ARENA.y1 - 20, w: ARENA.x2 - ARENA.x1 + 40, h: ARENA.y2 - ARENA.y1 + 40 }, rects, doors: [], player: P, goal: state.scene === 'play' ? L7_3D.guide : null, threats, warn, time: FPH.time() });
  }
  // Tell the player how the controls work whenever the view is switched during play.
  window.addEventListener('horridors:view', (e) => {
    if (!running || state.scene !== 'play') return;
    speak(window.HorridorsFP.switchWords(!!(e.detail && e.detail.view === 'fp')), e.detail && e.detail.view === 'fp' ? 5200 : 2600);
  });

  function l7DoneIds() {
    const done = new Set();
    for (const o of state.objectives) if (o.done) done.add(o.id);
    return done;
  }
  function registerTasks() {
    if (!window.HorridorsTasks) return;
    window.HorridorsTasks.setLevel('l7', 'Level 7: Elements (2 rounds)', [
      { id: 'fire',    label: '🔥 Fire first' },
      { id: 'thunder', label: '⚡ Then Thunder' },
      { id: 'earth',   label: '🌱 Then Earth' },
      { id: 'water',   label: '💧 Finish with Water' },
    ], l7DoneIds);
  }

  // ---------- Render ----------
  function drawFloor() {
    const grad = ctx.createLinearGradient(0, ARENA.y1, 0, ARENA.y2);
    grad.addColorStop(0, '#221430');
    grad.addColorStop(1, '#0c0618');
    ctx.fillStyle = grad;
    ctx.fillRect(ARENA.x1, ARENA.y1, ARENA.x2 - ARENA.x1, ARENA.y2 - ARENA.y1);
    // Magic circle in center
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 120, 255, 0.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(WORLD_W/2, WORLD_H/2, 280, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(WORLD_W/2, WORLD_H/2, 210, 0, Math.PI*2); ctx.stroke();
    ctx.restore();
    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
    for (let x = ARENA.x1; x < ARENA.x2; x += 80) { ctx.beginPath(); ctx.moveTo(x, ARENA.y1); ctx.lineTo(x, ARENA.y2); ctx.stroke(); }
    for (let y = ARENA.y1; y < ARENA.y2; y += 80) { ctx.beginPath(); ctx.moveTo(ARENA.x1, y); ctx.lineTo(ARENA.x2, y); ctx.stroke(); }
  }
  function drawWalls() {
    ctx.fillStyle = '#0c0612';
    ctx.fillRect(0, 0, WORLD_W, ARENA.y1);
    ctx.fillRect(0, ARENA.y2, WORLD_W, WORLD_H - ARENA.y2);
    ctx.fillRect(0, 0, ARENA.x1, WORLD_H);
    ctx.fillRect(ARENA.x2, 0, WORLD_W - ARENA.x2, WORLD_H);
  }
  function drawPylons() {
    for (const p of PYLONS) {
      const sprite = buildPylonSprite(p.color);
      const expected = currentExpectedId();
      const isNext = p.id === expected && state.boss.state === 'ready';
      // Glow when it's the expected pylon
      if (isNext) {
        const pulse = 0.4 + 0.4 * Math.sin(performance.now() / 250);
        ctx.save();
        ctx.globalAlpha = pulse;
        const cx = p.x + p.w/2, cy = p.y + p.h/2;
        const g = ctx.createRadialGradient(cx, cy, 5, cx, cy, 90);
        g.addColorStop(0, p.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - 90, cy - 90, 180, 180);
        ctx.restore();
      }
      ctx.drawImage(sprite, p.x - 8, p.y - 8);
      // Label
      ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(ELEMENTS.find(e=>e.id===p.id).label, p.x + p.w/2, p.y - 14);
      // Charge bar if player is on this pylon
      if (state.charge === p.id && state.boss.state === 'ready') {
        const bw = p.w, bh = 6;
        ctx.fillStyle = '#1a1228';
        ctx.fillRect(p.x, p.y + p.h + 6, bw, bh);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y + p.h + 6, bw * state.chargeAmt, bh);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
        ctx.strokeRect(p.x + 0.5, p.y + p.h + 6 + 0.5, bw - 1, bh - 1);
        if (state.chargeAmt >= 1 && isNext) {
          ctx.fillStyle = '#fff'; ctx.font = '800 12px system-ui';
          const isTouch = document.body.classList.contains('has-touch') || ('ontouchstart' in window);
          const keyLabel = isTouch ? 'A' : ELEMENTS.find(e=>e.id===p.id).key;
          ctx.fillText(`PRESS ${keyLabel}`, p.x + p.w/2, p.y + p.h + 30);
        }
      }
    }
  }
  function drawBoss() {
    const s = state.boss;
    const sprite = buildBlackyPantsSprite(s.mossLevel);
    const shake = s.shake > 0 ? (Math.random() - 0.5) * 6 : 0;
    ctx.drawImage(sprite, s.x + shake, s.y + s.bob);
    // Health pips — 4 slots
    const bw = 120, bh = 8;
    const bx = s.x + s.w/2 - bw/2, by = s.y - 16;
    ctx.fillStyle = '#0a0612';
    ctx.fillRect(bx, by, bw, bh);
    for (let i = 0; i < 4; i++) {
      const fill = i < s.stage;
      ctx.fillStyle = fill ? ELEMENTS[i].color : '#3a2a48';
      ctx.fillRect(bx + i * (bw/4), by, bw/4 - 2, bh);
    }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('BLACKY PANTS', s.x + s.w/2, by - 4);
  }
  function drawProjectiles() {
    for (const pr of projectiles) {
      const el = ELEMENTS.find(e => e.id === pr.element);
      // Trail
      for (let i = 0; i < pr.trail.length; i++) {
        const t = pr.trail[i];
        ctx.fillStyle = el.color;
        ctx.globalAlpha = (i / pr.trail.length) * 0.8;
        ctx.beginPath(); ctx.arc(t.x, t.y, pr.r * (i / pr.trail.length) * 0.6 + 2, 0, Math.PI*2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Core
      const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r * 2);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.4, el.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(pr.x - pr.r*2, pr.y - pr.r*2, pr.r*4, pr.r*4);
    }
  }
  function drawBossZaps() {
    for (const z of bossZaps) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      const g = ctx.createRadialGradient(z.x, z.y, 2, z.x, z.y, z.r * 2);
      g.addColorStop(0, '#d9b4ff');
      g.addColorStop(1, 'rgba(100,50,160,0)');
      ctx.fillStyle = g;
      ctx.fillRect(z.x - z.r*2, z.y - z.r*2, z.r*4, z.r*4);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.5, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    }
  }
  function drawPlayerSprite() {
    if (window.HorridorsSprites && window.HorridorsSprites.drawCharacter) {
      window.HorridorsSprites.drawChesterWalk(ctx, player.x + player.w/2, player.y + player.h + 8, (player.facing !== undefined ? (Math.cos(player.facing) >= 0 ? 1 : -1) : 1), 56);
      return;
    }
}
  function drawThistleFollower() {
    if (window.HorridorsSprites && window.HorridorsSprites.drawCharacter) {
      window.HorridorsSprites.drawCharacter(ctx, 'thistle', thistle.x, thistle.y + 8, 1, 56);
      return;
    }
}
  function drawAirCrystal() {
    const it = state.airCrystal;
    if (!it || it.collected) return;
    if (!(window.HorridorsWallet && window.HorridorsWallet.hasGrabpack())) return;
    if (window.HorridorsWallet.hasElement('air')) return;
    const t = performance.now() / 1000;
    const cx = it.x + it.w/2;
    const cy = it.y + it.h/2 + Math.sin(t * 2) * 3;
    const pulse = 0.7 + 0.3 * Math.sin(t * 3);
    const color = '#cfe6ff';
    ctx.save();
    // Wispy breeze rings around it — wider so the crystal reads from a distance.
    ctx.strokeStyle = 'rgba(207,230,255,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const r = 18 + i * 7 + Math.sin(t * 2 + i) * 2;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    // Brighter, bigger glow.
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 40);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color + '99');
    grad.addColorStop(0.7, color + '33');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad; ctx.globalAlpha = 0.95 * pulse;
    ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // Diamond body (bigger to match 22px hitbox)
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx + 9, cy);
    ctx.lineTo(cx, cy + 11);
    ctx.lineTo(cx - 9, cy);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(cx - 2, cy - 3, 2, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }

  // Where the page's own buttons sit (coins, gems, Clues, Tasks), measured in picture units,
  // so the words painted here never hide underneath them.
  const hudClear = { t: -1e9, top: 34, bottom: VIEW_H - 14 };
  function measureHudClear() {
    const now = performance.now();
    if (now - hudClear.t < 400) return hudClear;
    hudClear.t = now;
    let top = 34, bottom = VIEW_H - 14;
    try {
      const cr = canvas.getBoundingClientRect();
      if (cr.width > 0 && cr.height > 0) {
        const k = VIEW_H / cr.height;
        for (const id of ['hud-coins', 'btn-gems', 'btn-notes', 'btn-tasks']) {
          const el = document.getElementById(id); if (!el) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (r.left - cr.left > cr.width * 0.6 || r.right < cr.left) continue;
          const t = (r.top - cr.top) * k, b = (r.bottom - cr.top) * k;
          if (b < VIEW_H * 0.45) top = Math.max(top, b + 8);
          else if (t > VIEW_H * 0.45) bottom = Math.min(bottom, t - 8);
        }
      }
    } catch (e) { /* keep the usual places */ }
    hudClear.top = Math.min(top, VIEW_H * 0.4);
    hudClear.bottom = Math.max(bottom, VIEW_H * 0.6);
    return hudClear;
  }
  // The most hearts Chester can have in this fight (the shop can add to the usual three)
  function maxHearts() {
    const W = window.HorridorsWallet;
    return 3 + (W && W.hasPowerup('extraHp') ? 1 : 0) + (W && W.hasPowerup('smallHeart') ? 1 : 0);
  }

  function drawHUD() {
    const clear = measureHudClear();
    ctx.save();
    ctx.resetTransform && ctx.resetTransform();
    // Title strip: name, hit count and hearts sit together in the middle, clear of the coin counter and the fullscreen button
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, VIEW_W, 30);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const nameTxt = 'LEVEL 7: BLACKY PANTS  ROUND ' + (state.round || 1) + ' OF 2';
    const hitTxt = `Hits ${Math.min(4, state.boss.stage)} / 4`;
    const nHearts = Math.max(3, maxHearts(), state.hp);
    const nameW = ctx.measureText(nameTxt).width, gapW = 18, hitW = ctx.measureText(hitTxt).width, heartsW = nHearts * 22;
    const tx0 = VIEW_W / 2 - (nameW + gapW + hitW + gapW + heartsW) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff7a45';
    ctx.fillText(nameTxt, tx0, 15);
    ctx.fillStyle = '#fff';
    ctx.fillText(hitTxt, tx0 + nameW + gapW, 15);
    // Hearts
    for (let i = 0; i < nHearts; i++) {
      ctx.fillStyle = i < state.hp ? '#ff6a9a' : '#3a2230';
      ctx.beginPath();
      const hx = tx0 + nameW + gapW + hitW + gapW + 11 + i * 22, hy = 11;
      ctx.moveTo(hx, hy + 4);
      ctx.bezierCurveTo(hx - 10, hy - 6, hx - 14, hy + 4, hx, hy + 10);
      ctx.bezierCurveTo(hx + 14, hy + 4, hx + 10, hy - 6, hx, hy + 4);
      ctx.fill();
    }
    // Next element prompt, on a dark strip under the counters
    const next = ELEMENTS[state.boss.stage];
    if (next && state.boss.state === 'ready' && state.scene === 'play') {
      const hintTxt = `NEXT: ${next.label}  (stand on the matching pylon, then ${fireWord(next.key)})`;
      ctx.font = '800 13px system-ui';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const hw = ctx.measureText(hintTxt).width + 24, hy = clear.top;
      ctx.fillStyle = 'rgba(8,4,16,0.72)';
      ctx.fillRect(VIEW_W / 2 - hw / 2, hy, hw, 24);
      ctx.fillStyle = next.color;
      ctx.fillText(hintTxt, VIEW_W / 2, hy + 12);
    }
    // Speaker line, above the Clues and Tasks buttons
    if (state.speakerLine && state.speakerT > 0) {
      const line = state.speakerLine;
      const w = Math.min(VIEW_W - 60, 720);
      const x = (VIEW_W - w) / 2, y = Math.min(VIEW_H - 70, clear.bottom - 48);
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(x, y, w, 48);
      ctx.strokeStyle = next ? next.color : '#ff7a45'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 48 - 1);
      ctx.fillStyle = '#fff';
      ctx.font = '600 14px system-ui';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(line, VIEW_W/2, y + 24);
    }
    if (state.screenFlash > 0) {
      // in 3D the hit already shows as a burst and a little shake, so the whole-screen flash is kept gentle
      ctx.fillStyle = `rgba(255, 160, 80, ${Math.min(document.body.classList.contains('h3d-on') ? 0.12 : 0.35, state.screenFlash)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  // Everything the 3D view needs to draw this room (see h3d-levels.js, LV.l7)
  const L7_3D = { W: WORLD_W, H: WORLD_H, ARENA, PYLONS, ELEMENTS, obstacles, projectiles, bossZaps, player, thistle, state, guide: null, mark: null };

  function render() {
    if (window.H3D && window.H3D.frame('l7', L7_3D)) {
      if (window.HorridorsFP) { window.HorridorsFP.play(fpOn() && state.scene === 'play' && !cutscene.active); if (fpOn()) fpHud(); }
      // The room is drawn in 3D underneath; this canvas only carries the words on top
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      drawHUD();
      return;
    }
    ctx.fillStyle = '#09040f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    // v1.2.9: fit the WHOLE arena on screen. The arena (1400x820) is bigger
    // than the view (960x600); the old follow-camera cropped the four
    // pylons off the edges, so the level felt "super zoomed in".
    // Leave a strip at the top for the HUD + NEXT objective line.
    const HUD_TOP = 56;
    const Z = Math.min(VIEW_W / WORLD_W, (VIEW_H - HUD_TOP) / WORLD_H);
    const offX = (VIEW_W - WORLD_W * Z) / 2;
    const offY = HUD_TOP + ((VIEW_H - HUD_TOP) - WORLD_H * Z) / 2;
    ctx.translate(offX, offY);
    ctx.scale(Z, Z);
    drawFloor();
    drawWalls();
    drawPylons();
    drawBoss();
    drawBossZaps();
    drawProjectiles();
    drawAirCrystal();
    drawThistleFollower();
    drawPlayerSprite();
    ctx.restore();
    drawHUD();
  }

  let running = false; let lastT = 0;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    update(dt); render();
    requestAnimationFrame(loop);
  }

  // Cutscene wiring
  function showCutscene() {
    cutscene.active = true; cutscene.page = 0;
    const ov = document.getElementById('overlay-l7-intro');
    if (ov) { ov.classList.remove('hidden'); renderCutscenePage(); }
  }
  function renderCutscenePage() {
    const p = cutscene.pages[cutscene.page];
    document.getElementById('l7-intro-title').textContent = p.title;
    document.getElementById('l7-intro-text').textContent = p.text;
    document.getElementById('btn-l7-intro-next').textContent = (cutscene.page === cutscene.pages.length - 1) ? 'Begin' : 'Next →';
  }
  function advanceCutscene() {
    if (cutscene.page < cutscene.pages.length - 1) { cutscene.page++; renderCutscenePage(); }
    else { cutscene.active = false; document.getElementById('overlay-l7-intro').classList.add('hidden'); showShop(); }
  }

  // ---- Shop (opens between intro and battle) ----
  const SHOP_ITEMS = [
    { id: 'extraHp',      name: 'Extra Heart',        desc: '+1 HP (4 hits instead of 3)', cost: 15 },
    { id: 'fasterCharge', name: 'Faster Charge',      desc: 'Pylon fills in 0.7s (was 1.1s)', cost: 20 },
    { id: 'shield',       name: 'Shield Aura',        desc: 'Extra 1s invuln after every hit', cost: 25 },
  ];
  function renderShop() {
    const W = window.HorridorsWallet;
    const coinCountEl = document.getElementById('shop-coin-count');
    if (coinCountEl && W) coinCountEl.textContent = W.getCoins();
    const host = document.getElementById('shop-items');
    if (!host) return;
    host.innerHTML = '';
    for (const it of SHOP_ITEMS) {
      const owned = W && W.hasPowerup(it.id);
      const canAfford = W && W.getCoins() >= it.cost;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;background:#1a1130;border:1px solid #3a2a5a;border-radius:8px;';
      row.innerHTML = `
        <div style="flex:1;">
          <div style="font:700 15px system-ui;color:#f2e8ff;">${it.name} <span style="font:600 12px system-ui;color:#ffd84a;">— ${it.cost} coins</span></div>
          <div style="font:500 12px system-ui;color:#b5a3d0;margin-top:2px;">${it.desc}</div>
        </div>
        <button data-shop-id="${it.id}" style="padding:8px 14px;border-radius:6px;border:none;font:700 13px system-ui;cursor:${owned||!canAfford?'default':'pointer'};background:${owned?'#4aa86b':(canAfford?'#ffd84a':'#3a2a5a')};color:${owned?'#fff':(canAfford?'#1a1024':'#7a6aa0')};" ${owned||!canAfford?'disabled':''}>${owned?'Owned ✓':(canAfford?'Buy':'Not enough')}</button>
      `;
      host.appendChild(row);
    }
    host.querySelectorAll('button[data-shop-id]').forEach(b => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-shop-id');
        const it = SHOP_ITEMS.find(x => x.id === id);
        if (W && W.buyPowerup(id, it.cost)) {
          sfx('full');
          renderShop();
        } else sfx('wrong');
      });
    });
  }
  function showShop() {
    const ov = document.getElementById('overlay-l7-shop');
    if (!ov) { actuallyBegin(); return; }
    ov.classList.remove('hidden');
    renderShop();
  }
  document.getElementById('btn-shop-done')?.addEventListener('click', () => {
    document.getElementById('overlay-l7-shop')?.classList.add('hidden');
    actuallyBegin();
  });

  function resetL7State() {
    state.run = (state.run || 0) + 1;          // tells the 3D view to build the room afresh
    state.scene = 'play';
    state.round = 1; homePylons();
    state.boss.stage = 0; state.boss.mossLevel = 0; state.boss.state = 'ready';
    state.boss.x = WORLD_W/2 - 70; state.boss.y = ARENA.y1 + 180;
    state.boss.vx = 1; state.boss.shake = 0;
    state.charge = null; state.chargeAmt = 0;
    // Apply shop powerups before battle
    const W = window.HorridorsWallet;
    state.hp = 3 + (W && W.hasPowerup('extraHp') ? 1 : 0) + (W && W.hasPowerup('smallHeart') ? 1 : 0);
    state.hitCd = 0;
    state.chargeTime = (W && W.hasPowerup('fasterCharge')) ? 0.7 : 1.1;
    state.shieldBonus = (W && W.hasPowerup('shield')) ? 1.0 : 0;
    state.speakerLine = null; state.speakerT = 0; state.ending = false;
    state.objectives.forEach(o => o.done = false);
    player.x = WORLD_W/2 - 11; player.y = ARENA.y2 - 80; player.fpa = undefined; player.pitch = 0;
    thistle.x = WORLD_W/2 - 40; thistle.y = ARENA.y2 - 80; thistle.trail = [];
    projectiles.length = 0; bossZaps.length = 0;
    buildWorld();
  }

  function start() {
    const toHide = [
      'overlay-title','overlay-end','overlay-caught','overlay-notes',
      'overlay-l2-title','overlay-l2-end',
      'overlay-l3-title','overlay-l3-end',
      'overlay-l4-title','overlay-l4-end',
      'overlay-l5-intro','overlay-l5-end',
      'overlay-l6-intro','overlay-l6-end',
      'overlay-l7-end','overlay-l8-intro','overlay-l8-end','overlay-credits',
    ];
    for (const id of toHide) document.getElementById(id)?.classList.add('hidden');
    const hud = document.getElementById('hud'); if (hud) hud.classList.add('hidden');
    try { if (typeof __setActiveLevelClass === 'function') __setActiveLevelClass(7); } catch (e) { /* cosmetic only */ }
    showCutscene();
  }
  function actuallyBegin() {
    ensureAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    startAmbient();
    resetL7State();
    if (!running) {
      running = true;
      window.addEventListener('keydown', keydown);
      window.addEventListener('keyup', keyup);
      window.addEventListener('blur', blur);
      lastT = performance.now();
      requestAnimationFrame(loop);
    }
    registerTasks();
    setTimeout(() => speak(`🔥 FIRE first! Stand on the red pylon, then ${fireWord(1)}.`, 3600), 500);
  }

  document.getElementById('btn-l7-intro-next')?.addEventListener('click', advanceCutscene);
  document.getElementById('btn-l7-intro-skip')?.addEventListener('click', () => {
    cutscene.active = false;
    document.getElementById('overlay-l7-intro').classList.add('hidden');
    showShop();
  });
  document.getElementById('btn-l7-replay')?.addEventListener('click', () => {
    document.getElementById('overlay-l7-end').classList.add('hidden');
    resetL7State();
    speak('Round two!', 1600);
  });
  document.getElementById('btn-l7-home')?.addEventListener('click', () => {
    running = false; stopAmbient();
    window.removeEventListener('keydown', keydown);
    window.removeEventListener('keyup', keyup);
    window.removeEventListener('blur', blur);
    window.location.reload();
  });
  document.getElementById('btn-l7-next')?.addEventListener('click', () => {
    document.getElementById('overlay-l7-end').classList.add('hidden');
    running = false; stopAmbient();
    window.removeEventListener('keydown', keydown);
    window.removeEventListener('keyup', keyup);
    window.removeEventListener('blur', blur);
    if (window.H3D) window.H3D.release();        // Level 8 starts its own 3D picture after its intro
    if (window.__startLevel8) window.__startLevel8();
  });

  function resumeLevel7() {
    ensureAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    startAmbient();
    if (!running) {
      window.addEventListener('keydown', keydown);
      window.addEventListener('keyup', keyup);
      window.addEventListener('blur', blur);
      running = true;
      lastT = performance.now();
      requestAnimationFrame(loop);
    }
    ['overlay-l7-intro','overlay-l7-end','overlay-caught']
      .forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('hidden'); });
  }

  window.__startLevel7 = start;
  window.__horridorsL7 = {
    audioCtx: () => audioCtx, masterGain: () => masterGain,
    resume: resumeLevel7,
    isRunning: () => running,
    stop: () => {
      running = false; stopAmbient();
      if (window.H3D) window.H3D.release();
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
    },
  };
  // Handle for automated checks (same idea as the other levels)
  window.__level7 = {
    state, player, thistle, projectiles, bossZaps, PYLONS, ELEMENTS, obstacles, goal: l7Goal,
    teleport: (x, y) => { player.x = x; player.y = y; thistle.trail.length = 0; },
    press: (k) => { justPressed.add(String(k)); },
    bossPunch,
  };
  console.log('[Level 7] Loaded. Call window.__startLevel7() to begin.');
})();
