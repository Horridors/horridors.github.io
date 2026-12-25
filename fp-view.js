// =====================================================================
// HORRIDORS: first-person view helper for Chapter 1 (fp-view.js)
// Designed by Chester Edmunds. Built by Dad using AI.
//
// The 3D engine (h3d.js) draws the picture. This file looks after the
// things a player needs when seeing the level through Chester's eyes:
//   * the switch between "from above" and "first person"
//   * the LOOK stick on touch screens, dragging a finger on the picture, and mouse-drag looking on a computer
//   * the Look speed setting (Slow, Normal, Fast), shared with Chapter 2
//   * the little map, the "turn this way" arrows and the warning pill
// Levels ask HorridorsFP.active(n) every frame; when it says no they
// behave exactly as before.
// =====================================================================
(function () {
  'use strict';
  const FP = window.HorridorsFP = {};
  const H = () => window.H3D;
  const isTouch = () => !!(window.HorridorsTouch && window.HorridorsTouch.isTouch && window.HorridorsTouch.isTouch());
  FP.touch = isTouch;
  // Can this level be shown in first person at all (3D working, level supports it)?
  FP.can = (n) => !!(H() && H().canFp && H().canFp('l' + n));
  // Is the first-person picture on screen right now for this level?
  FP.active = (n) => !!(H() && H().fp && H().active && H().levelId === 'l' + n);
  FP.wanted = () => !!(H() && H().view === 'fp');

  // ---------------- looking around ----------------
  const look = { x: 0, y: 0, on: false, mdx: 0, mdy: 0, tdx: 0, tdy: 0, drag: false };
  // LOOK_RATE: how fast the right stick turns Chester at full push on Normal look speed (was 2.6 before v1.14.3).
  const LOOK_RATE = 4.0, DEAD = 0.14, PITCH_FROM = 0.35;
  // Look speed: one setting for both chapters, kept on this device. Slow is about the old stick speed.
  // It scales the right stick and dragging on the picture (finger or mouse). Arrow keys are not changed.
  const LOOK_KEY = 'horridors:look', LOOK_ORDER = ['slow', 'normal', 'fast'];
  const LOOK_NAMES = { slow: 'Slow', normal: 'Normal', fast: 'Fast' }, LOOK_MULT = { slow: 0.65, normal: 1, fast: 1.4 };
  let lookSpeed = 'normal';
  try { const v = window.localStorage.getItem(LOOK_KEY); if (LOOK_MULT[v]) lookSpeed = v; } catch (e) {}
  const lookMult = () => LOOK_MULT[lookSpeed] || 1;
  function syncLookButton() { const b = document.getElementById('btn-look-title'); if (b) b.textContent = 'Look speed: ' + LOOK_NAMES[lookSpeed]; }
  FP.lookSpeed = () => lookSpeed;
  FP.setLookSpeed = function (v) {
    if (!LOOK_MULT[v]) return;
    lookSpeed = v;
    try { window.localStorage.setItem(LOOK_KEY, v); } catch (e) {}
    syncLookButton();
  };
  FP.nextLookSpeed = function () { FP.setLookSpeed(LOOK_ORDER[(LOOK_ORDER.indexOf(lookSpeed) + 1) % LOOK_ORDER.length]); };
  // Called once a frame by the level. Gives back how far to turn (radians, + = to the right) and tilt (+ = up),
  // and whether the view should drift back to level.
  FP.look = function (dt) {
    let yaw = 0, pitch = 0;
    const lx = look.x, ly = look.y;
    const m = lookMult();
    if (Math.abs(lx) > DEAD) yaw += lx * (0.55 + 0.45 * Math.abs(lx)) * LOOK_RATE * m * dt;
    if (Math.abs(ly) > PITCH_FROM) pitch -= Math.sign(ly) * (Math.abs(ly) - PITCH_FROM) / (1 - PITCH_FROM) * 1.8 * m * dt;
    yaw += look.mdx * 0.0042 * m; pitch -= look.mdy * 0.0032 * m;      // mouse drag
    yaw += look.tdx * 0.0065 * m; pitch -= look.tdy * 0.0050 * m;      // finger drag on the picture (same feel as Chapter 2)
    look.mdx = 0; look.mdy = 0; look.tdx = 0; look.tdy = 0;
    return { yaw, pitch, level: !(look.drag || (look.on && Math.abs(ly) > PITCH_FROM)) };
  };
  FP.lookState = look;

  function buildLookStick() {
    const root = document.getElementById('touch-controls');
    if (!root || document.getElementById('fp-look')) return;
    const el = document.createElement('div');
    el.id = 'fp-look';
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Look around stick');
    el.innerHTML = '<div class="fp-look-base" aria-hidden="true"><span class="fp-look-ind l">\u25C0</span><span class="fp-look-ind r">\u25B6</span><div class="fp-look-knob">LOOK</div></div>';
    root.appendChild(el);
    const base = el.firstElementChild, knob = base.lastElementChild;
    let id = null, viaTouch = false;
    function set(cx, cy) {
      const r = base.getBoundingClientRect(), max = r.width * 0.38;
      let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      // a phone held upright shows the game turned on its side: turn the finger movement the same way
      if (document.body.classList.contains('pseudo-fullscreen') && !document.body.classList.contains('portrait-native') && r.height > 0 && window.innerHeight > window.innerWidth) { const t = dx; dx = dy; dy = -t; }
      const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px))';
      look.x = dx / max; look.y = dy / max; look.on = true;
      el.classList.add('in-use');
    }
    function end() {
      id = null; look.x = 0; look.y = 0; look.on = false;
      knob.style.transform = 'translate(-50%, -50%)';
      el.classList.remove('in-use');
    }
    FP.resetLook = end;
    const opt = { passive: false };
    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (id !== null) return;
      const t = e.changedTouches[0]; id = t.identifier; viaTouch = true; set(t.clientX, t.clientY);
    }, opt);
    el.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (!viaTouch) return;
      for (const t of e.changedTouches) if (t.identifier === id) set(t.clientX, t.clientY);
    }, opt);
    for (const type of ['touchend', 'touchcancel']) {
      el.addEventListener(type, (e) => { if (!viaTouch) return; for (const t of e.changedTouches) if (t.identifier === id) end(); }, opt);
    }
    // mouse or pen on a touch laptop
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || id !== null) return;
      id = e.pointerId; viaTouch = false;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      set(e.clientX, e.clientY);
    }, opt);
    el.addEventListener('pointermove', (e) => { if (!viaTouch && id === e.pointerId) set(e.clientX, e.clientY); }, opt);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(type, (e) => { if (!viaTouch && id === e.pointerId) end(); }, opt);
    }
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', end);
    document.addEventListener('visibilitychange', () => { if (document.hidden) end(); });
  }

  // mouse on a computer: hold the button on the picture and drag to look around
  function wireMouseLook() {
    const frame = document.getElementById('game-frame');
    if (!frame || frame._fpMouse) return;
    frame._fpMouse = true;
    let pid = null, lx = 0, ly = 0, sx = 0, sy = 0, moving = false;
    frame.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0 || !H() || !H().fp) return;
      if (!document.body.classList.contains('fp-play')) return;          // only while walking about
      const t = e.target;
      if (t && t.closest && t.closest('button, a, input, select, textarea, label, .overlay, #touch-controls, #fp-look')) return;
      pid = e.pointerId; lx = sx = e.clientX; ly = sy = e.clientY; moving = false;
    });
    // The drag only starts after the mouse has really moved, so a plain click (for example
    // on the speech box to close it) still works as a click.
    window.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId) return;
      if (!moving) {
        if (Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return;
        moving = true; look.drag = true; lx = e.clientX; ly = e.clientY;
        document.body.classList.add('fp-dragging');
        return;
      }
      look.mdx += e.clientX - lx; look.mdy += e.clientY - ly; lx = e.clientX; ly = e.clientY;
    });
    const up = (e) => { if (e && e.pointerId !== undefined && pid !== e.pointerId) return; pid = null; moving = false; look.drag = false; document.body.classList.remove('fp-dragging'); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    window.addEventListener('blur', () => up());
  }

  // touch screens: drag a finger anywhere on the picture to look around (as well as the LOOK stick)
  function wireTouchLook() {
    const frame = document.getElementById('game-frame');
    if (!frame || frame._fpTouch) return;
    frame._fpTouch = true;
    let tid = null, lx = 0, ly = 0, sx = 0, sy = 0, moving = false;
    const SKIP = 'button, a, input, select, textarea, label, .overlay, .touch-stick, .touch-actions, .touch-btn, #fp-look, #subtitle';
    const sideways = () => document.body.classList.contains('pseudo-fullscreen') && !document.body.classList.contains('portrait-native') && window.innerHeight > window.innerWidth;
    const stop = () => { if (tid === null) return; tid = null; moving = false; look.drag = false; };
    frame.addEventListener('touchstart', (e) => {
      if (tid !== null || !H() || !H().fp || !document.body.classList.contains('fp-play')) return;
      const t = e.changedTouches[0], el = e.target;
      if (el && el.closest && el.closest(SKIP)) return;
      tid = t.identifier; lx = sx = t.clientX; ly = sy = t.clientY; moving = false;
    }, { passive: true });
    frame.addEventListener('touchmove', (e) => {
      if (tid === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier !== tid) continue;
        if (!H() || !H().fp || !document.body.classList.contains('fp-play')) { stop(); return; }
        if (e.cancelable) e.preventDefault();              // the page must not scroll or zoom while looking
        if (!moving) {
          if (Math.hypot(t.clientX - sx, t.clientY - sy) < 6) return;   // a plain tap is still a tap
          moving = true; look.drag = true; lx = t.clientX; ly = t.clientY;
          return;
        }
        let dx = t.clientX - lx, dy = t.clientY - ly;
        // a phone held upright shows the game turned on its side: turn the finger movement the same way
        if (sideways()) { const k = dx; dx = dy; dy = -k; }
        look.tdx += dx; look.tdy += dy; lx = t.clientX; ly = t.clientY;
      }
    }, { passive: false });
    for (const type of ['touchend', 'touchcancel']) {
      frame.addEventListener(type, (e) => { for (const t of e.changedTouches) if (t.identifier === tid) stop(); }, { passive: true });
    }
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  }

  // ---------------- the switch ----------------
  const NAMES = { top: 'From above', fp: 'First person' };
  function syncButtons() {
    const v = H() ? H().view : 'top', ok = !!(H() && !H().off && !H().failed);
    const tb = document.getElementById('btn-view-title');
    if (tb) { tb.textContent = 'View: ' + NAMES[v]; tb.setAttribute('aria-pressed', v === 'fp' ? 'true' : 'false'); const row = tb.closest('.title-view-row'); if (row) row.style.display = ok ? '' : 'none'; }
    const pb = document.getElementById('btn-view');
    if (pb) { pb.textContent = (v === 'fp' ? 'View: first person' : 'View: from above') + (isTouch() ? '' : ' (V)'); pb.setAttribute('aria-pressed', v === 'fp' ? 'true' : 'false'); }
  }
  FP.set = function (v) {
    if (!H() || !H().setView) return;
    H().setView(v);
    if (FP.resetLook) FP.resetLook();
    look.mdx = look.mdy = look.tdx = look.tdy = 0;
    syncButtons();
    try { window.dispatchEvent(new CustomEvent('horridors:view', { detail: { view: H().view } })); } catch (e) {}
  };
  FP.toggle = function () { FP.set(FP.wanted() ? 'top' : 'fp'); };

  // ---------------- walking, shared by every level ----------------
  // One call a frame from a level while the first-person picture is on.
  //   p     the level's player. The way he looks is kept in p[key] (radians, 0 = east, turning clockwise on the map) and p.pitch.
  //   down  the level's own "is this key held" test: down('w', 'arrowup')
  //   key   'facing' for levels that already keep an angle there, 'fpa' for levels whose facing is only left or right
  // Gives back which way to walk in the flat game's own axes (length 1 at most, a little less when backing away).
  //   keyboard: W / Up forward, S / Down back, A and D step sideways, Left and Right turn, mouse drag looks
  //   touch:    left stick walks and steps sideways, right LOOK stick turns (and tilts a little)
  FP.walk = function (p, dt, down, key) {
    key = key || 'facing';
    const touch = isTouch();
    let fwd = 0, side = 0, turn = 0;
    if (down('w', 'arrowup')) fwd += 1;
    if (down('s', 'arrowdown')) fwd -= 1;
    if (down('a')) side -= 1;
    if (down('d')) side += 1;
    if (touch) { if (down('arrowleft')) side -= 1; if (down('arrowright')) side += 1; }
    else { if (down('arrowleft')) turn -= 1; if (down('arrowright')) turn += 1; }
    const lk = FP.look(dt);
    let f = (typeof p[key] === 'number' ? p[key] : 0) + turn * 2.3 * dt + lk.yaw;
    if (f > Math.PI) f -= Math.PI * 2; else if (f < -Math.PI) f += Math.PI * 2;
    p[key] = f;
    p.pitch = Math.max(-0.45, Math.min(0.35, (p.pitch || 0) + lk.pitch));
    if (lk.level) p.pitch *= Math.exp(-3 * dt);
    if (fwd && side) { fwd *= 0.7071; side *= 0.7071; }
    if (fwd < 0) fwd *= 0.75;          // walking backwards is a little slower
    const c = Math.cos(f), sn = Math.sin(f);
    return { dx: fwd * c - side * sn, dy: fwd * sn + side * c, fwd, side };
  };
  // Picking what the Use button acts on: things Chester is looking at win over things beside or behind him.
  // d2 is the distance squared; the answer is a score (smaller wins). facing is his look angle.
  FP.score = function (facing, dx, dy, d2) {
    if (d2 < 1) return d2;
    const cosb = (dx * Math.cos(facing) + dy * Math.sin(facing)) / Math.sqrt(d2), w = 1 + 1.4 * (1 - cosb);
    return d2 * w * w;
  };
  // Which setting the game is on ('easy', 'medium', 'hard', 'extreme').
  FP.tier = function () { try { return (window.__difficulty && window.__difficulty.id && window.__difficulty.id()) || 'medium'; } catch (e) { return 'medium'; } };
  // "in front of you", "on your left" and so on, for the warning words. P = { x, y, facing }
  FP.where = function (P, x, y) { const b = FP.bearing(P, x, y), a = Math.abs(b); return a > 2.1 ? 'behind you' : (a < 0.8 ? 'in front of you' : (b > 0 ? 'on your right' : 'on your left')); };
  // body.fp-play: first person AND walking about (not a title, puzzle or caught screen). It shows the LOOK stick and the grab cursor.
  let playOn = false;
  FP.play = function (on) { on = !!on; if (on !== playOn) { playOn = on; document.body.classList.toggle('fp-play', on); } };
  // The gold guide arrow: straight away on Easy, after a wait on Medium and Hard, never on Extreme.
  // A level hands over its next goal ({ x, y, top, key } or null) every frame and gets back the goal to show (or null).
  const GUIDE_WAIT = { easy: 3, medium: 20, hard: 45, extreme: Infinity };
  const GUIDE_WAIT_URGENT = { easy: 0, medium: 4, hard: 10, extreme: Infinity };
  const gd = { key: '', t: 0, time: 0 };
  FP.guide = function (goal, dt, urgent) {
    gd.time += dt;
    const key = goal ? String(goal.key) : '';
    if (key !== gd.key) { gd.key = key; gd.t = 0; } else gd.t += dt;
    const wait = (urgent ? GUIDE_WAIT_URGENT : GUIDE_WAIT)[FP.tier()];
    return (goal && gd.t >= (wait == null ? 20 : wait)) ? goal : null;
  };
  FP.time = function () { return gd.time; };
  // What to say when the view is switched in the middle of a level.
  FP.switchWords = function (toFp) {
    if (!toFp) return 'Back to the view from above.';
    return isTouch() ? 'First person. Left stick walks. To look around, use the right stick or drag the picture.' : 'First person. W walks forward. Left and Right arrows turn. Drag the mouse to look.';
  };

  // ---------------- map, turn arrows, warning ----------------
  let ui = null;
  function ensureUI() {
    if (ui) return ui;
    const frame = document.getElementById('game-frame');
    if (!frame) return null;
    const mk = (tag, id, cls) => { const e = document.createElement(tag); e.id = id; e.className = cls || 'ui-layer'; frame.appendChild(e); return e; };
    const map = mk('canvas', 'fp-map'); map.width = 440; map.height = 184; map.setAttribute('aria-hidden', 'true');
    const warn = mk('div', 'fp-warn'); warn.setAttribute('role', 'status');
    const tl = mk('div', 'fp-turn-l', 'ui-layer fp-turn'); tl.textContent = '\u25C0';
    const tr = mk('div', 'fp-turn-r', 'ui-layer fp-turn'); tr.textContent = '\u25B6';
    ui = { map, g: map.getContext('2d'), warn, tl, tr, warnText: null, turn: 0 };
    buildLookStick(); wireMouseLook(); wireTouchLook();
    return ui;
  }
  const norm = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
  // angle from where the player is facing to a spot: 0 = straight ahead, + = to the right, PI = behind
  FP.bearing = function (p, x, y) { return norm(Math.atan2(y - p.y, x - p.x) - p.facing); };

  // d = { bounds:{x,y,w,h}, rects:[{x,y,w,h,color}], doors:[{x,y,locked,open}], player:{x,y,facing},
  //       goal:{x,y}|null, threats:[{x,y,color}], warn:string|null, time:seconds }
  FP.hud = function (d) {
    const u = ensureUI(); if (!u) return;
    const g = u.g, W = u.map.width, Hh = u.map.height, B = d.bounds;
    const pad = 10, sc = Math.min((W - pad * 2) / B.w, (Hh - pad * 2) / B.h);
    const ox = (W - B.w * sc) / 2 - B.x * sc, oy = (Hh - B.h * sc) / 2 - B.y * sc;
    const X = (x) => ox + x * sc, Y = (y) => oy + y * sc;
    g.clearRect(0, 0, W, Hh);
    g.fillStyle = 'rgba(8,8,14,0.78)';
    g.beginPath(); const r = 16; g.moveTo(r, 0); g.arcTo(W, 0, W, Hh, r); g.arcTo(W, Hh, 0, Hh, r); g.arcTo(0, Hh, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.closePath(); g.fill();
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.28)'; g.stroke();
    for (const q of d.rects) { g.fillStyle = q.color; g.fillRect(X(q.x), Y(q.y), q.w * sc, q.h * sc); }
    for (const q of d.doors) { g.fillStyle = q.open ? '#5cff8a' : (q.locked ? '#ff4a5a' : '#ffd94a'); g.fillRect(X(q.x) - 7, Y(q.y) - 3, 14, 7); }
    const t = d.time || 0;
    if (d.goal) {
      const gx = X(d.goal.x), gy = Y(d.goal.y), pr = 7 + 3 * Math.sin(t * 5);
      g.fillStyle = 'rgba(255,217,74,0.35)'; g.beginPath(); g.arc(gx, gy, pr + 6, 0, 7); g.fill();
      g.fillStyle = '#ffe070'; g.strokeStyle = '#3a2a00'; g.lineWidth = 2; g.beginPath(); g.arc(gx, gy, pr, 0, 7); g.fill(); g.stroke();
    }
    for (const q of (d.threats || [])) {
      g.fillStyle = q.color || '#ff4a5a'; g.strokeStyle = '#000'; g.lineWidth = 2;
      g.beginPath(); g.arc(X(q.x), Y(q.y), 8, 0, 7); g.fill(); g.stroke();
    }
    // Chester: a white arrowhead pointing the way he is looking
    const p = d.player;
    g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.facing);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#000'; g.lineWidth = 2.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, 9); g.lineTo(-4, 0); g.lineTo(-9, -9); g.closePath(); g.stroke(); g.fill();
    g.restore();
    // "turn this way" arrows at the screen edges when the next thing to do is not in view
    let turn = 0;
    if (d.goal) { const b = FP.bearing(p, d.goal.x, d.goal.y); if (Math.abs(b) > 0.95) turn = b > 0 ? 1 : -1; }
    if (turn !== u.turn) { u.turn = turn; u.tl.classList.toggle('show', turn < 0); u.tr.classList.toggle('show', turn > 0); }
    const w = d.warn || '';
    if (w !== u.warnText) { u.warnText = w; u.warn.textContent = w; u.warn.classList.toggle('show', !!w); }
  };

  function boot() {
    syncButtons();
    const tb = document.getElementById('btn-view-title');
    if (tb) tb.addEventListener('click', (e) => { e.preventDefault(); FP.toggle(); });
    const lb = document.getElementById('btn-look-title');
    if (lb) { syncLookButton(); lb.addEventListener('click', (e) => { e.preventDefault(); FP.nextLookSpeed(); }); }
    const pb = document.getElementById('btn-view');
    if (pb) pb.addEventListener('click', (e) => { e.preventDefault(); pb.blur(); FP.toggle(); });
    // the engine may decide later that 3D is not available: keep the buttons honest
    setTimeout(syncButtons, 1500); setTimeout(syncButtons, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
