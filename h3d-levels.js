// =====================================================================
// HORRIDORS 3D: one small "adapter" per Chapter 1 level.
// Designed by Chester Edmunds. Built by Dad using AI.
//
// An adapter has two jobs:
//   build(h, L)        make the 3D room once, from the level's own data
//   update(h, L, dt,t) every frame, copy where things are and what state they are in
// The level's rules, puzzles, saves and sounds are NOT here. They stay in the level file.
// =====================================================================
(function () {
  'use strict';
  const LV = window.H3DLevels = window.H3DLevels || {};

  // ---------------------------------------------------------------
  // LEVEL 1: The Corridor (Toy Room, Puzzle Room, Supply Room, Library)
  // ---------------------------------------------------------------
  LV.l1 = {
    fp: true,          // Level 1 can also be played through Chester's eyes (the first-person trial)
    build(h, L) {
      const C = L.CORR, T = L.TREASURE, rooms = Object.values(L.ROOMS);
      const S = this.s = { doors: [], furn: [], items: new Map() };
      const floors = [
        { x: C.left, y: C.top, w: C.right - C.left, h: C.bot - C.top, style: 'lino', a: '#b8b49c', b: '#6f9088', size: 20 },
        { x: C.right, y: C.top, w: T.x + T.w - C.right, h: C.bot - C.top, style: 'check', a: '#c9982e', b: '#a67a22', size: 20 },
      ];
      const look = {
        toy:    { style: 'check',    a: '#8a66a0', b: '#7a5890', size: 40, lamp: '#ffd9c0' },
        puzzle: { style: 'check',    a: '#56688e', b: '#4a5a7e', size: 20, lamp: '#dcc8ff' },
        supply: { style: 'concrete', a: '#7a705e', size: 40, lamp: '#ffe6b4' },
        lib:    { style: 'plank',    a: '#6a5238', size: 14, lamp: '#c8dcff' },
      };
      const lamps = [];
      for (const x of [330, 700, 1220, 1740, 2160]) lamps.push({ x, y: (C.top + C.bot) / 2, color: '#ffd9a0', power: 26 });   // kept clear of the doors
      for (const r of rooms) {
        const lk = look[r.id];
        floors.push({ x: r.left, y: r.top, w: r.w, h: r.bottom - r.top, style: lk.style, a: lk.a, b: lk.b, size: lk.size });
        floors.push({ x: r.doorX - 40, y: r.bottom, w: 80, h: C.top - r.bottom, style: 'lino', a: '#b8b49c', b: '#6f9088', size: 20 });
        lamps.push({ x: r.left + r.w / 2, y: r.top + 170, color: lk.lamp, power: 26, flicker: false, fixture: false });
        lamps.push({ x: r.left + r.w / 2, y: r.bottom - 170, color: lk.lamp, power: 24, fixture: false });
      }
      h.world({
        width: L.W, height: L.H,
        solids: L.walls.filter((w) => !w._isFurn && w !== L.scannerWall),
        seeds: [{ x: 260, y: 990 }, { x: T.x + T.w / 2, y: (C.top + C.bot) / 2 }],
        floors, lamps,
      });
      h.dropDepth = 700;       // a room's front wall stays down the whole time Chester is in that room
      h.rooms = rooms.map((r) => ({ x: r.left - 10, y: r.top - 10, w: r.w + 20, h: r.bottom - r.top + 22 }));
      S.treasureLamp = h.lamp({ x: T.x + T.w / 2 - 20, y: (C.top + C.bot) / 2, color: '#ffd94a', power: 30, flicker: false });

      // furniture
      for (const f of L.furniture) {
        const rect = f._wall || f;
        h.prop(f.kind, rect, { id: f.id });
        const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
        const rec = { f, cx, cy };
        if (f.kind === 'panel') {
          rec.label = h.label('PICTURE PANEL', { size: 0.4 }); h.put(rec.label, cx, cy, 2.5);
          rec.glow = h.glow('#4a7af0', 3.2); h.put(rec.glow, cx, cy + 34);
        } else if (f.kind === 'tchest') {
          rec.label = h.label('TREASURE!', { size: 0.46, color: '#ffe070' }); h.put(rec.label, cx, cy, 1.7);
          rec.glow = h.glow('#ffd94a', 3.4); h.put(rec.glow, cx, cy);
        } else if (f.kind === 'locker' || f.kind === 'locker_g' || f.kind === 'locker_b') {
          rec.label = h.label(String(f.label || '').split(' ')[0].toUpperCase(), { size: 0.34 }); h.put(rec.label, cx, cy + rect.h / 2, 2.55);
        }
        if (f.prompt && ['pz_panel', 'sp_locker1', 'tr_chest'].indexOf(f.id) < 0) {
          rec.tick = h.label('\u2713', { size: 0.6, color: '#4af0a0' }); h.put(rec.tick, cx, cy, 2.3); rec.tick.visible = false;
        }
        S.furn.push(rec);
      }

      // the four room doors
      for (const d of L.doors) {
        const p = L.doorPalette(d), x = d.room.doorX, y = L.ROOM_BOT + 6;
        const door = h.door({ x, y, w: 80, frame: p.frameColor, panel: p.panelColor, accent: p.accentColor });
        const rec = { d, door, x, y };
        rec.name = h.label(d.room.name.toUpperCase(), { size: 0.46 });
        rec.locked = h.label('LOCKED', { size: 0.32, color: '#ff8090' });
        rec.arrow = h.label('\u25BC', { size: 0.6, color: p.accentColor });
        // a chunky red padlock on the front of the door
        const b = h.batch();
        h.box(b, 0, 0, 0, 0.42, 0.34, 0.12, '#ff4a5a'); h.box(b, 0, -0.02, 0.065, 0.1, 0.14, 0.02, '#ffffff');
        h.box(b, -0.12, 0.26, 0, 0.06, 0.2, 0.06, '#e8e8f0'); h.box(b, 0.12, 0.26, 0, 0.06, 0.2, 0.06, '#e8e8f0'); h.box(b, 0, 0.37, 0, 0.3, 0.06, 0.06, '#e8e8f0');
        rec.padlock = h.mesh(b, false); h.put(rec.padlock, x, y + 5, 1.25);
        S.doors.push(rec);
      }

      // the scanner door at the far end (runs north to south)
      {
        const w = L.scannerWall, THREE = h.THREE;
        const g = new THREE.Group();
        const len = w.h * h.M, cx = (w.x + w.w / 2) * h.M, cz = (w.y + w.h / 2) * h.M;
        const b = h.batch();
        h.box(b, 0, 1.2, 0, 0.3, 2.4, len, '#4a2226', null, '#2a1418');
        for (let k = 0; k < 6; k++) h.box(b, -0.16, 0.3 + k * 0.38, 0, 0.04, 0.05, len - 0.2, '#2a1014');
        for (const s of [-1, 1]) h.box(b, 0, 1.3, s * (len / 2 - 0.08), 0.42, 2.6, 0.16, '#1c1c24');
        h.box(b, -0.19, 1.3, 0, 0.08, 0.7, 0.5, '#15151c');
        g.add(h.mesh(b));
        S.readerMat = new THREE.MeshBasicMaterial({ color: '#ff4a5a' });
        const reader = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.26), S.readerMat); reader.position.set(-0.24, 1.36, 0); g.add(reader);
        g.position.set(cx, 0, cz); h.add(g);
        S.scanner = g; S.scanY = 0; S.scanPx = w.x; S.scanPy = w.y + w.h / 2;
        S.scanGlow = h.glow('#5cff8a', 4.2); h.put(S.scanGlow, w.x - 40, w.y + w.h / 2);
        S.scanName = h.label('SCANNER', { size: 0.4, color: '#cfcfe0' });
        S.scanUse = h.label('USE KEYCARD \u25B6', { size: 0.44, color: '#bdffce', glow: '#5cff8a' });
        S.scanOpen = h.label('OPEN \u25B6', { size: 0.4, color: '#5cff8a' });
      }

      S.chester = h.char('chester', 1.5); S.chester.auto = false; S.chester.self = true;
      S.grin = h.char('grinpatch', 1.75, '#ff8a8a');
      S.hollow = h.char('hollow', 1.7, '#b8c8ff');
      if (L.state.doorsOpen.scanner) S.scanY = -2.45;
      if (h.fp) {
        // first person only: a gold arrow over the next thing to do, and a small marker on the thing the Use button will act on
        S.guide = h.label('\u25BC', { size: 0.62, color: '#ffe070', glow: '#ffb000' }); S.guide.visible = false;
        S.guideGlow = h.glow('#ffd94a', 2.4); S.guideGlow.visible = false;
        S.mark = h.label('\u25C6', { size: 0.2, color: '#bfe8ff', glow: '#58c8ff' }); S.mark.visible = false;
        for (const r of S.doors) r.name.scale.multiplyScalar(0.8);
      }
    },
    // first person: which part of the level a spot is in ('c' = the corridor and the little doorways, or a room's id)
    zone(L, x, y) {
      if (y >= L.ROOM_BOT + 14) return 'c';
      for (const r of Object.values(L.ROOMS)) if (x >= r.left - 12 && x <= r.right + 12) return r.id;
      return 'c';
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      h.focus(px, py);
      const fp = h.fp, zNow = fp ? this.zone(L, px, py) : '';
      // first person: floating words only show for things in the same room as Chester and not too far away (they would otherwise show through every wall)
      const near = (x, y, far) => !fp || (this.zone(L, x, y) === zNow && Math.hypot(x - px, y - py) < far);
      if (fp) h.look(p.facing || 0, p.pitch || 0, (st.scene === 'play' && (Math.abs(p.vx || 0) + Math.abs(p.vy || 0)) > 1) ? Math.sin(p.walkPhase || 0) * 0.016 : 0);
      h.put(S.chester, px, py);
      S.chester.face = Math.cos(p.facing || 0) >= 0 ? 1 : -1;
      S.chester.moving = st.scene === 'play' && (Math.abs(p.vx || 0) + Math.abs(p.vy || 0)) > 1;
      S.chester.alpha = st.hidden ? 0.4 : 1;
      S.grin.visible = !!L.monster.active;
      if (S.grin.visible) h.put(S.grin, L.monster.x + L.monster.w / 2, L.monster.y + L.monster.h / 2);
      S.hollow.visible = !!L.hollow.active;
      if (S.hollow.visible) h.put(S.hollow, L.hollow.x + L.hollow.w / 2, L.hollow.y + L.hollow.h / 2);

      // doors
      for (const r of S.doors) {
        const d = r.d, pal = L.doorPalette(d), sink = h.sinkAt(r.x, r.y);
        r.door.target = d.open ? 1 : 0;
        r.door.glow = (!d.locked && !d.open) ? 1 : 0;
        r.door.panelMat.color.set(pal.panelColor);
        r.name.material.opacity = d.locked ? 0.82 : 1;
        if (fp) {          // on the corridor side of the doorway, under the ceiling
          const ly = L.CORR.top + 8, show = near(r.x, ly, 760);
          r.name.visible = show; h.put(r.name, r.x, ly, 2.36);
          r.locked.visible = show && d.locked && !d.open; h.put(r.locked, r.x, ly, 2.02);
          r.arrow.visible = show && !d.locked && !d.open && !(L.guide && L.guide.key === 'door:' + d.id); h.put(r.arrow, r.x, ly, 1.96 + Math.sin(t * 4) * 0.08);
          r.padlock.visible = d.locked && !d.open; r.padlock.position.y = 1.25;
          continue;
        }
        h.put(r.name, r.x, r.y, 3.25 - sink);
        r.locked.visible = d.locked && !d.open; h.put(r.locked, r.x, r.y, 2.84 - sink);
        r.arrow.visible = !d.locked && !d.open; h.put(r.arrow, r.x, r.y + 30, 2.75 + Math.sin(t * 4) * 0.12 - sink);
        r.padlock.visible = d.locked && !d.open; r.padlock.position.y = 1.25 - sink;
      }
      // scanner door
      const open = !!st.doorsOpen.scanner, expired = !!st.chase.expired, ready = !!st.hasKeycard && !open;
      S.scanY += ((open ? -2.45 : 0) - S.scanY) * (1 - Math.exp(-5 * dt));
      S.scanner.position.y = S.scanY;
      S.readerMat.color.set(ready ? '#5cff8a' : (expired ? '#2a0a10' : '#ff4a5a'));
      if (!expired || ready) S.readerMat.color.multiplyScalar(0.7 + 0.3 * Math.sin(t * 4));
      S.scanGlow.visible = ready; S.scanGlow.material.opacity = 0.45 + 0.2 * Math.sin(t * 5);
      h.put(S.scanName, S.scanPx, S.scanPy - (fp ? 0 : 70), fp ? 2.36 : 2.9);
      if (fp) S.scanName.visible = near(S.scanPx - 20, S.scanPy, 900);
      S.scanUse.visible = ready; h.put(S.scanUse, S.scanPx - 50 + Math.sin(t * 5) * 6, S.scanPy + 20, 1.9);
      S.scanOpen.visible = open; h.put(S.scanOpen, S.scanPx, S.scanPy + 40, 1.6);
      S.treasureLamp.on = open;

      // furniture states
      for (const r of S.furn) {
        const f = r.f;
        if (r.tick) { r.tick.visible = st.searched.has(f.id) && near(r.cx, r.cy, 420); if (fp) r.tick.position.y = 1.85; }
        if (fp && r.label && f.kind !== 'tchest') { r.label.visible = near(r.cx, r.cy, 520); r.label.position.y = f.kind === 'panel' ? 2.1 : 2.3; }
        if (f.kind === 'panel') {
          r.glow.visible = !!(st.puzzleSolved || st.hasBattery);
          if (r.glow.visible) { r.glow.material.color.set(st.puzzleSolved ? '#7dffb8' : '#ffffff'); r.glow.material.opacity = 0.5 + 0.15 * Math.sin(t * 3); }
        } else if (f.kind === 'tchest') {
          const pulse = 0.6 + Math.sin(t * 2.5) * 0.4;
          r.glow.material.opacity = 0.35 + pulse * 0.4;
          r.label.position.y = 1.7 + Math.sin(t * 2.5) * 0.06;
          if (fp) r.label.visible = !!st.doorsOpen.scanner;          // not through the closed scanner door
        }
      }
      // pick-ups (new ones can appear when furniture is searched)
      for (const it of L.items) {
        let o = S.items.get(it);
        if (it.collected) { if (o) o.group.visible = false; continue; }
        if (!o) { o = h.item(it.icon, { color: it.gemColor }); S.items.set(it, o); if (fp) o.group.scale.setScalar(0.62); }
        o.group.visible = true; h.put(o, it.x, it.y);
      }
      if (fp) {
        const g = L.guide, m = L.mark;
        S.guide.visible = S.guideGlow.visible = !!g;
        if (g) { h.put(S.guide, g.x, g.y, (g.top || 2.05) + Math.sin(t * 4) * 0.1); h.put(S.guideGlow, g.x, g.y); S.guideGlow.material.opacity = 0.4 + 0.2 * Math.sin(t * 4); }
        S.mark.visible = !!m;
        if (m) h.put(S.mark, m.x, m.y, (m.top || 1.5) + Math.sin(t * 6) * 0.04);
      }
      // mood
      h.torch = (st.flashlightOn && st.hasFlashlight) ? 1 : 0.3;
      if (st.chase.active) {
        const a = 0.16 + Math.sin(st.alarmFlash * Math.PI * 2 / 0.8) * 0.07;
        h.tint = 'rgba(255,30,50,' + a.toFixed(3) + ')';
      } else h.tint = null;
    },
  };

  // ---------------------------------------------------------------
  // First person, shared by every level: where Chester looks, the gold arrow over the next thing to do,
  // and the small marker on the thing the Use button will act on. A level hands these over as L.guide and L.mark.
  // ---------------------------------------------------------------
  function fpLook(h, p, playing) {
    const moving = playing && (p.fpMove !== undefined ? p.fpMove : (Math.abs(p.vx || 0) + Math.abs(p.vy || 0)) > 1);
    h.look(p.fpa !== undefined ? p.fpa : (p.facing || 0), p.pitch || 0, moving ? Math.sin(p.walkPhase || 0) * 0.016 : 0);
  }
  function fpMarkers(h, S) {
    S.guide = h.label('\u25BC', { size: 0.62, color: '#ffe070', glow: '#ffb000' }); S.guide.visible = false;
    S.guideGlow = h.glow('#ffd94a', 2.4); S.guideGlow.visible = false;
    S.mark = h.label('\u25C6', { size: 0.2, color: '#bfe8ff', glow: '#58c8ff' }); S.mark.visible = false;
    // coins are sized for the view from above; seen from Chester's height they would look huge
    if (S.coins) for (const r of S.coins) if (r && r.o && r.o.group) r.o.group.scale.setScalar(0.62);
  }
  function fpMarkersTick(h, S, L, t) {
    const g = L.guide, m = L.mark;
    S.guide.visible = S.guideGlow.visible = !!g;
    if (g) { h.put(S.guide, g.x, g.y, (g.top || 2.05) + Math.sin(t * 4) * 0.1); h.put(S.guideGlow, g.x, g.y); S.guideGlow.material.opacity = 0.4 + 0.2 * Math.sin(t * 4); }
    S.mark.visible = !!m;
    if (m) h.put(S.mark, m.x, m.y, (m.top || 1.5) + Math.sin(t * 6) * 0.04);
  }

  // ---------------------------------------------------------------
  // LEVEL 2: The Flooded Sublevel (Aquarium, Pipes, Control Room)
  // ---------------------------------------------------------------
  const L2_KIND = { cabinet: 'cabinet_teal', locker: 'locker_grey', chair: 'ochair', gauge_red: 'gauge', gauge_blue: 'gauge', gauge_yellow: 'gauge' };
  const L2_GAUGE = { gauge_red: ['red', '#ff5a5a'], gauge_blue: ['blue', '#5aa0ff'], gauge_yellow: ['yellow', '#ffdc5a'] };
  function canvasTexture(THREE, w, hh, paint) {
    const c = document.createElement('canvas'); c.width = w; c.height = hh;
    paint(c.getContext('2d'), w, hh);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t._own = true;
    return t;
  }
  LV.l2 = {
    fp: true,        // can also be played through Chester's eyes
    hud: true,       // this level paints its objectives and inventory on the flat canvas, which stays on top
    key(L) { return L.walls._run || 0; },
    build(h, L) {
      const THREE = h.THREE, M = h.M, HUB = L.HUB, R = L.ROOMS;
      const S = this.s = { furn: [], items: new Map(), coins: [], gauges: [] };
      const hubCol = { style: 'check', a: '#2c6a78', b: '#245c6a', size: 30 };
      const floors = [
        Object.assign({ x: HUB.hx, y: HUB.hy, w: HUB.hw, h: HUB.hh }, hubCol),
        Object.assign({ x: HUB.vx, y: HUB.vy, w: HUB.vw, h: HUB.vh }, hubCol),
        { x: HUB.ex, y: HUB.ey, w: HUB.ew, h: HUB.eh, style: 'check', a: '#265e6c', b: '#1f505e', size: 30 },
        { x: R.aquarium.left, y: R.aquarium.top, w: R.aquarium.w, h: R.aquarium.h, style: 'check', a: '#35707c', b: '#2d6470', size: 40 },
        { x: R.pipe.left, y: R.pipe.top, w: R.pipe.w, h: R.pipe.h, style: 'concrete', a: '#3c5068', size: 40 },
        { x: R.control.left, y: R.control.top, w: R.control.w, h: R.control.h, style: 'check', a: '#5a3c5a', b: '#4e324e', size: 40 },
      ];
      const lamps = [];
      for (let lx = 380; lx <= HUB.hx + HUB.hw; lx += 280) lamps.push({ x: lx, y: HUB.hy + 90, color: '#b4dce6', power: 22, fixture: lx !== 940 && lx > R.aquarium.right && lx < R.control.left });   // (no tube in front of the notice board or inside the rooms)
      lamps.push({ x: HUB.vx + HUB.vw / 2, y: HUB.vy + 400, color: '#b4dce6', power: 20, flicker: false, fixture: false });
      lamps.push({ x: HUB.vx + HUB.vw / 2, y: HUB.vy + 760, color: '#b4dce6', power: 22, flicker: false, fixture: false });
      const roomLamp = (x, y, color, power) => lamps.push({ x, y, color, power, flicker: false, fixture: false });
      roomLamp(R.aquarium.cx, R.aquarium.top + 120, '#8ce6dc', 24); roomLamp(R.aquarium.cx, R.aquarium.bottom - 100, '#8ce6dc', 22);
      roomLamp(R.pipe.cx - 100, R.pipe.top + 120, '#c8dcff', 24);   roomLamp(R.pipe.cx + 120, R.pipe.top + 280, '#c8dcff', 22);
      roomLamp(R.control.cx, R.control.top + 120, '#ffc8c8', 24);   roomLamp(R.control.cx, R.control.bottom - 120, '#ffc8c8', 22);
      // The hub's side walls carry on a little way inside the three rooms. Standing full height they would hide the
      // furniture, so those inside pieces become low kerbs (they still block Chester exactly as before).
      const inner = [R.aquarium, R.pipe, R.control].map((r) => ({ x0: r.left + 10, y0: r.top + 10, x1: r.right - 10, y1: r.bottom - 10 }));
      const solids = [], kerbs = [];
      for (const w of L.walls) {
        if (w._isFurn) continue;
        let pieces = [{ x: w.x, y: w.y, w: w.w, h: w.h }];
        if (h.fp) { solids.push(pieces[0]); continue; }      // first person: Chester is inside, so every wall stands at full height
        for (const r of inner) {
          const next = [];
          for (const p of pieces) {
            const ix0 = Math.max(p.x, r.x0), iy0 = Math.max(p.y, r.y0), ix1 = Math.min(p.x + p.w, r.x1), iy1 = Math.min(p.y + p.h, r.y1);
            if (ix1 - ix0 <= 0.5 || iy1 - iy0 <= 0.5) { next.push(p); continue; }
            kerbs.push({ x: ix0, y: iy0, w: ix1 - ix0, h: iy1 - iy0 });
            if (p.w >= p.h) {
              if (ix0 > p.x) next.push({ x: p.x, y: p.y, w: ix0 - p.x, h: p.h });
              if (ix1 < p.x + p.w) next.push({ x: ix1, y: p.y, w: p.x + p.w - ix1, h: p.h });
            } else {
              if (iy0 > p.y) next.push({ x: p.x, y: p.y, w: p.w, h: iy0 - p.y });
              if (iy1 < p.y + p.h) next.push({ x: p.x, y: iy1, w: p.w, h: p.y + p.h - iy1 });
            }
          }
          pieces = next;
        }
        for (const p of pieces) solids.push(p);
      }
      h.world({
        width: L.W, height: L.H,
        solids, voidCover: true,
        seeds: [{ x: 1200, y: 1030 }],
        floors, lamps,
      });
      h.rooms = [R.aquarium, R.pipe, R.control].map((r) => ({ x: r.left - 10, y: r.top - 10, w: r.w + 20, h: r.h + 22 }));
      h.dropDepth = 700;
      if (!h.fp) {
        const b = h.batch();
        for (const k of kerbs) h.box(b, (k.x + k.w / 2) * M, 0.3, (k.y + k.h / 2) * M, Math.max(k.w * M, 0.3), 0.6, Math.max(k.h * M, 0.3), '#d48aae', null, '#2e2a38');
        // low side walls for the passage that runs south to the stairs (tall ones would stand in front of the hub)
        const y0 = HUB.hy + HUB.hh, y1 = HUB.ey + HUB.eh + 24;
        for (const x of [HUB.vx - 14, HUB.vx + HUB.vw - 10]) h.box(b, (x + 12) * M, 0.3, (y0 + y1) / 2 * M, 24 * M, 0.6, (y1 - y0) * M, '#d48aae', null, '#2e2a38');
        h.mesh(b);
      }

      // the flood: shallow water over the whole hub. The stairwell drains when the control panel is solved.
      const cross = HUB.hy + HUB.hh;
      S.water = h.water([
        { x: HUB.hx, y: HUB.hy, w: HUB.hw, h: HUB.hh },
        { x: HUB.vx, y: HUB.vy, w: HUB.vw, h: HUB.hy - HUB.vy },
        { x: HUB.vx, y: cross, w: HUB.vw, h: HUB.vy + HUB.vh - cross },
      ]);
      S.exitWater = h.water([{ x: HUB.ex, y: HUB.vy + HUB.vh, w: HUB.ew, h: HUB.ey + HUB.eh - (HUB.vy + HUB.vh) }]);

      // the exit stairs (they appear when the flood drains)
      {
        const b = h.batch(), n = 6, sd = 0.6;
        for (let k = 0; k < n; k++) { const hh = 0.1 * (k + 1); h.box(b, 0, hh / 2, (k + 0.5) * sd, (HUB.ew - 24) * M, hh, sd, k % 2 ? '#6e808c' : '#56646e', null, k % 2 ? '#8496a2' : '#6e808c'); }
        S.stairs = h.mesh(b); h.put(S.stairs, HUB.ex + HUB.ew / 2, L.EXIT.y - 30, 0);
        S.stairTop = L.EXIT.y - 30; S.stairStep = sd / M;
        S.exitLamp = h.lamp({ x: HUB.ex + HUB.ew / 2, y: HUB.ey + 100, color: '#ffdc8c', power: 30, flicker: false, fixture: false });
        S.exitGlow = h.glow('#ffdc8c', 5); h.put(S.exitGlow, HUB.ex + HUB.ew / 2, L.EXIT.y + 40);
        S.exitLabel = h.label('\u25BC EXIT \u25BC', { size: 0.5, color: '#f5e6a8', glow: '#ffdc8c' });
      }

      // room names over the doorways
      S.names = [
        { s: h.label('AQUARIUM', { size: 0.46, color: '#bfeee0' }), x: R.aquarium.right - 5, y: HUB.hy + 90 },
        { s: h.label('PIPES', { size: 0.46, color: '#cfe0ff' }), x: HUB.vx + HUB.vw / 2, y: R.pipe.bottom - 5 },
        { s: h.label('CONTROL', { size: 0.46, color: '#ffd0d0' }), x: R.control.left + 5, y: HUB.hy + 90 },
      ];

      // furniture
      const basic = (color) => new THREE.MeshBasicMaterial({ color });
      const seen = new Set();
      for (const f of L.furniture) {
        if (seen.has(f.id)) continue;      // (the level lists its furniture again on every restart)
        seen.add(f.id);
        let kind = L2_KIND[f.art] || f.art;
        if (f.id === 'aq_barrel') kind = 'bucket';
        h.prop(kind, f, { id: f.id });
        const cx = f.x + f.w / 2, cy = f.y + f.h / 2, w = f.w * M, d = f.h * M;
        const rec = { f, cx, cy };
        if (L2_GAUGE[f.art]) {
          // a round dial on a post, tipped back so it can be read from above
          const [key, col] = L2_GAUGE[f.art];
          // (through Chester's eyes it stands upright at eye height instead, and turns to face him)
          const g = new THREE.Group(); g.position.set(cx * M, h.fp ? 1.36 : 1.42, cy * M); g.rotation.order = 'YXZ'; g.rotation.x = h.fp ? -0.1 : -0.62;
          const house = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.16), new THREE.MeshStandardMaterial({ color: '#2a2a33', roughness: 0.7 })); house.castShadow = true; g.add(house);
          const ring = new THREE.Mesh(new THREE.CircleGeometry(0.47, 28), basic(col)); ring.position.z = 0.083; g.add(ring);
          const faceTex = canvasTexture(THREE, 256, 256, (c) => {
            c.fillStyle = '#f7e9cf'; c.beginPath(); c.arc(128, 128, 126, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#1a1a22'; c.font = 'bold 34px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            for (let v = 0; v <= 9; v++) {
              const a = (-135 + v * 30) * Math.PI / 180;
              c.fillText(String(v), 128 + Math.cos(a) * 96, 130 + Math.sin(a) * 96);
              c.fillRect(128 + Math.cos(a) * 68 - 2, 128 + Math.sin(a) * 68 - 2, 4, 4);
            }
          });
          const face = new THREE.Mesh(new THREE.CircleGeometry(0.41, 28), new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false })); face.position.z = 0.086; g.add(face);
          const ng = new THREE.BoxGeometry(0.3, 0.05, 0.02); ng.translate(0.13, 0, 0);
          const needle = new THREE.Mesh(ng, basic(col)); needle.position.z = 0.1; g.add(needle);
          const hub = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), basic('#1a1a22')); hub.position.z = 0.112; g.add(hub);
          h.add(g);
          const glow = h.glow(col, 2.6, { opacity: 0.45 }); h.put(glow, cx, cy + 20);
          S.gauges.push({ key, needle, glow, g, cx, cy });
        } else if (f.art === 'wheel') {
          const g = new THREE.Group(); g.position.set(cx * M, 1.12, cy * M + 0.3); g.rotation.x = -0.55;
          rec.wheelMat = new THREE.MeshStandardMaterial({ color: '#d5a64e', roughness: 0.45, metalness: 0.4, emissive: '#7ee2a8', emissiveIntensity: 0 });
          const spin = new THREE.Group(); g.add(spin);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 8, 22), rec.wheelMat); rim.castShadow = true; spin.add(rim);
          for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.06), rec.wheelMat); sp.rotation.z = k * Math.PI / 3; spin.add(sp); }
          const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 10), rec.wheelMat); boss.rotation.x = Math.PI / 2; spin.add(boss);
          h.add(g); rec.wheel = spin;
          rec.glow = h.glow('#ffd94a', 2.8, { opacity: 0.4 }); h.put(rec.glow, cx, cy + 20);
        } else if (f.art === 'panel_big') {
          const dd = Math.max(d, 0.9);
          rec.lights = [basic('#6a2a2a'), basic('#6a2a2a')];
          for (let k = 0; k < 10; k++) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.05), rec.lights[k % 2]);
            m.position.set(cx * M - w / 2 + (k + 0.5) * w / 10, 1.42, cy * M - dd / 2 + 0.215); h.add(m);
          }
          rec.off = h.label('OFFLINE', { size: 0.36, color: '#ff8a8a' }); h.put(rec.off, cx, cy, 2.25);
          rec.ready = h.label('READY', { size: 0.4, color: '#7ee2a8', glow: '#7ee2a8' }); h.put(rec.ready, cx, cy, 2.25);
          rec.glow = h.glow('#7ee2a8', 4.2, { opacity: 0.4 }); h.put(rec.glow, cx, cy + 50);
        } else if (f.art === 'panel_blue') {
          const dd = Math.max(d, 0.7);
          rec.lights = [basic('#7ad7ff'), basic('#2a5a7a')];
          for (let k = 0; k < 4; k++) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.05), rec.lights[k % 2]);
            m.position.set(cx * M - w * 0.12 + k * w * 0.16, 0.6, cy * M + dd / 2 + 0.03); h.add(m);
          }
        } else if (f.art === 'console') {
          const tex = canvasTexture(THREE, 256, 128, (c) => {
            c.fillStyle = '#072a14'; c.fillRect(0, 0, 256, 128);
            c.fillStyle = '#7ee2a8'; c.font = 'bold 26px monospace'; c.fillText('> SYSTEM...', 14, 40);
            c.fillRect(14, 62, 150, 6); c.fillRect(14, 82, 100, 6); c.fillRect(14, 102, 18, 14);
          });
          const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86 - 0.14, 0.64), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
          scr.position.set(cx * M, 0.86 + 0.5 + 0.013, cy * M - d * 0.2 + 0.09); scr.rotation.x = -0.14; h.add(scr);
          rec.screen = scr;
        } else if (f.id === 'aq_tank_big') {
          // Inky Bin peeps out of the top of his tank until Chester makes friends with him
          rec.inky = h.char('inkybin', 0.85); rec.inky.auto = false; rec.inky.y = 1.25;
          h.put(rec.inky, cx, cy);
        }
        S.furn.push(rec);
      }

      // coins
      for (const c of L.coins) { const o = h.item('coin'); h.put(o, c.x, c.y); S.coins.push({ c, o }); }

      S.beam = h.beam({ reach: 240, half: Math.PI / 4.5 });
      S.inkyGlow = h.glow('#82ffb4', 4.2, { opacity: 0.5 });
      S.chester = h.char('chester', 1.5); S.chester.auto = false; S.chester.self = true;
      S.inky = h.char('inkybin', 1.1, '#9affc8'); S.inky.autoFace = false;
      S.drip = h.char('drip', 1.9, '#9af0dc');
      S.socky = h.char('sockyshok', 1.5, '#9af08a'); S.socky.auto = false;
      if (h.fp) fpMarkers(h, S);
    },
    // first person: which part of the level a spot is in ('h' = the flooded hub, or a room's id)
    zone(L, x, y) {
      for (const r of Object.values(L.ROOMS)) if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return r.id;
      return 'h';
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, HUB = L.HUB;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const solved = !!st.valveSolved;
      h.focus(px, py);
      const fp = h.fp, zNow = fp ? this.zone(L, px, py) : '';
      // first person: floating words only show for things in the same part of the level and not too far away (they would otherwise show through every wall)
      const near = (x, y, far) => !fp || (this.zone(L, x, y) === zNow && Math.hypot(x - px, y - py) < far);
      if (fp) fpLook(h, p, st.scene === 'play');
      h.put(S.chester, px, py);
      S.chester.face = Math.cos(p.facing || 0) >= 0 ? 1 : -1;
      S.chester.moving = st.scene === 'play' && (Math.abs(p.vx || 0) + Math.abs(p.vy || 0)) > 1;
      S.chester.alpha = st.hidden ? 0.4 : 1;
      // Chester climbs the stairs
      let climb = 0;
      if (solved && px > HUB.ex && px < HUB.ex + HUB.ew && py > S.stairTop) climb = Math.min(6, Math.floor((py - S.stairTop) / S.stairStep) + 1) * 0.1;
      S.chester.y += (climb - S.chester.y) * (1 - Math.exp(-14 * dt));
      if (fp) h.eye = 1.25 + S.chester.y;

      // the torch
      const torchOn = !!(st.flashlightOn && st.hasFlashlight);
      S.beam.on = torchOn; S.beam.angle = p.facing || 0;
      h.put(S.beam, px, py);
      h.torch = torchOn ? 0.75 : 0.45;

      // friends and the Drip
      const sq = L.squidley;
      S.inky.visible = !!sq.active;
      S.inkyGlow.visible = !!sq.active;
      if (sq.active) {
        h.put(S.inky, sq.x - 14, sq.y + 14); S.inky.hover = 0.25 + Math.sin(sq.bob || t * 2) * 0.08;
        S.inky.face = sq.x <= px ? 1 : -1;
        h.put(S.inkyGlow, sq.x - 14, sq.y + 14); S.inkyGlow.material.opacity = 0.42 + 0.1 * Math.sin(t * 2.4);
      }
      const dr = L.drip;
      S.drip.visible = !!dr.active;
      if (dr.active) h.put(S.drip, dr.x, dr.y + 16);
      const so = st.socky;
      S.socky.visible = !!(so && so.active);
      if (S.socky.visible) {
        // in the flat game he is drawn on top of the furniture: here he steps forward until he is clear of it
        if (S.sockyAt !== so.x + ',' + so.y) {
          S.sockyAt = so.x + ',' + so.y; S.sockyY = so.y + 26;
          for (let n = 0; n < 30; n++) {
            if (!L.furniture.some((f) => so.x > f.x - 24 && so.x < f.x + f.w + 24 && S.sockyY > f.y - 6 && S.sockyY < f.y + f.h + 14)) break;
            S.sockyY += 6;
          }
        }
        h.put(S.socky, so.x, S.sockyY); S.socky.hover = 0.06 + Math.sin(so.bob || t * 2) * 0.06; S.socky.face = px >= so.x ? 1 : -1; }

      // water and the way out
      S.exitWater.group.visible = !solved;
      S.water.mat.opacity = solved ? 0.3 : 0.5;
      S.stairs.visible = solved; S.exitGlow.visible = solved; S.exitLabel.visible = solved; S.exitLamp.on = solved;
      if (solved) {
        S.exitGlow.material.opacity = 0.4 + 0.2 * Math.sin(t * 3);
        h.put(S.exitLabel, HUB.ex + HUB.ew / 2, L.EXIT.y + 20, 1.9 + Math.sin(t * 3) * 0.08);
        if (fp) S.exitLabel.visible = zNow === 'h' && Math.hypot(HUB.ex + HUB.ew / 2 - px, L.EXIT.y - py) < 700;
      }
      for (const n of S.names) {
        h.put(n.s, n.x, n.y, fp ? 2.36 : 3.25 - h.sinkAt(n.x, n.y));
        if (fp) n.s.visible = zNow === 'h' && Math.hypot(n.x - px, n.y - py) < 760;      // read from the hub, over each doorway
      }

      // furniture that changes
      for (const g of S.gauges) {
        const v = st.gaugeValues[g.key] || 0;
        g.needle.rotation.z = -((-135 + (v / 9) * 270) * Math.PI / 180);
        g.glow.material.opacity = 0.38 + 0.1 * Math.sin(t * 2 + v);
        if (fp && Math.hypot(px - g.cx, py - g.cy) > 12) {
          let d = Math.atan2(px - g.cx, py - g.cy) - g.g.rotation.y;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          g.g.rotation.y += d * Math.min(1, 6 * (dt || 0.016));
        }
      }
      for (const r of S.furn) {
        const f = r.f;
        if (r.wheel) {
          r.wheelMat.color.set(st.cipherSolved ? '#7ee2a8' : '#d5a64e');
          r.wheelMat.emissiveIntensity = st.cipherSolved ? 0.35 : 0;
          if (st.cipherSolved) r.wheel.rotation.z -= dt * 0.25;
          r.glow.visible = !st.cipherSolved; r.glow.material.opacity = 0.3 + 0.15 * Math.sin(t * 3);
        } else if (f.art === 'panel_big') {
          const ok = !!st.cipherSolved;
          r.lights[0].color.set(ok ? (Math.sin(t * 3.3) > 0 ? '#7ee2a8' : '#294823') : '#6a2a2a');
          r.lights[1].color.set(ok ? (Math.sin(t * 3.3) > 0 ? '#294823' : '#7ee2a8') : '#6a2a2a');
          r.off.visible = !ok && near(r.cx, r.cy, 600); r.ready.visible = ok && !solved && near(r.cx, r.cy, 600);
          r.glow.visible = ok && !solved; r.glow.material.opacity = 0.3 + 0.15 * Math.sin(t * 3);
        } else if (f.art === 'panel_blue') {
          const on = Math.sin(t * 2.5) > 0;
          r.lights[0].color.set(on ? '#7ad7ff' : '#2a5a7a'); r.lights[1].color.set(on ? '#2a5a7a' : '#7ad7ff');
        } else if (r.inky) {
          r.inky.visible = !st.hasSquidley && !sq.active;
          r.inky.hover = Math.sin(t * 1.6) * 0.1;
        }
      }

      // coins and pick-ups (pick-ups come and go as furniture is searched)
      for (const r of S.coins) r.o.group.visible = !r.c.got;
      for (const [it, o] of S.items) o.group.visible = false;
      for (const it of L.items) {
        let o = S.items.get(it);
        if (!o) {
          let color = it.gemColor || it.crystalColor;
          if (it.icon === 'crystal' && window.HorridorsWallet && window.HorridorsWallet.elementMeta) { const m = window.HorridorsWallet.elementMeta(it.element); if (m && m.color) color = m.color; }
          o = h.item(it.icon, { color }); S.items.set(it, o);
          if (fp) o.group.scale.setScalar(0.62);
        }
        o.group.visible = true; h.put(o, it.x, it.y);
      }
      if (fp) fpMarkersTick(h, S, L, t);

      // mood: dim, and darker still while the Drip is about
      const want = dr.active && st.scene === 'play' ? 0.42 : 0.56;
      h.dark += (want - h.dark) * (1 - Math.exp(-3 * dt));
      h.tint = st.zapFlash > 0 ? null : (dr.active ? 'rgba(20,60,110,0.10)' : null);
    },
  };

  // ---------------------------------------------------------------
  // LEVEL 3: The Changed Corridor (smashed lights, Chester's torch, Ex Preshon)
  // ---------------------------------------------------------------
  const L3_KIND = { t1: 'chest', t2: 'plush', t3: 'doll', p1: 'bookcase', p2: 'desk', p3: 'easel', s1: 'steelcab', s2: 'crate', s3: 'mop', l1: 'bookcase', l2: 'armchair' };
  const L3_LOOK = {
    toy:    { style: 'check', a: '#7c5876', b: '#6a4a66', size: 40 },
    puzzle: { style: 'check', a: '#56647e', b: '#49566e', size: 40 },
    supply: { style: 'concrete', a: '#5c6e60', size: 40 },
    lib:    { style: 'plank', a: '#77593a', size: 14 },
  };
  const L3_LAMPS = [400, 800, 1200, 1600, 2000];
  function l3Tier() { try { return (window.__difficulty && window.__difficulty.id && window.__difficulty.id()) || 'normal'; } catch (e) { return 'normal'; } }
  LV.l3 = {
    fp: true,        // can also be played through Chester's eyes
    hud: true,       // the hint, objectives and code boxes are painted on the flat canvas, which stays on top
    key(L) { return L.obstacles._run || 0; },
    build(h, L) {
      const THREE = h.THREE, M = h.M, C = L.CORR, rooms = Object.keys(L.ROOMS).map((id) => Object.assign({ id }, L.ROOMS[id]));
      const S = this.s = { furn: [], items: new Map(), coins: [], lamps: [], wallBits: [], sw: [], tint: 0.5 };
      const basic = (color) => new THREE.MeshBasicMaterial({ color });
      const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0.05 }, o || {}));
      const boxMesh = (g, sx, sy, sz, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); g.add(m); return m; };
      const eastX = L.exitDoor.x + L.exitDoor.w;            // the wall the way out is set into
      const corr = { style: 'check', a: '#6e4c40', b: '#5c3e34', size: 40 };

      const floors = [Object.assign({ x: C.x1 - 10, y: C.y1, w: eastX - (C.x1 - 10), h: C.y2 - C.y1 }, corr)];
      for (const r of rooms) {
        floors.push(Object.assign({ x: r.x1 - 20, y: r.y2, w: r.x2 - r.x1 + 40, h: C.y1 - r.y2 }, corr));      // the doorstep between room and corridor
        floors.push(Object.assign({ x: r.x1, y: r.y1, w: r.x2 - r.x1, h: r.y2 - r.y1 }, L3_LOOK[r.id] || corr));
      }
      // the two heaps of wreckage in the corridor are furniture here, not wall
      const heaps = L.obstacles.filter((o) => o.y > C.y1 && o.y + o.h < C.y2 && o.w < 200);
      const lamps = L3_LAMPS.map((x) => ({ x, y: C.y1 + 34, color: '#ff5032', power: 12, flicker: false, fixture: false, r: 120 }));
      h.world({
        width: L.W, height: L.H,
        solids: L.obstacles.filter((o) => heaps.indexOf(o) < 0), voidCover: true,
        seeds: [{ x: 261, y: 1001 }],
        floors, lamps,
        paint(g) {
          // chalk scribbles on the floor, and glass from the smashed bulbs
          g.lineCap = 'round'; g.strokeStyle = 'rgba(255,196,140,0.5)'; g.lineWidth = 2.2;
          for (const [x, y] of [[520, 780], [1020, 780], [1560, 780], [2120, 780]]) {
            g.beginPath(); g.ellipse(x, y, 16, 7, 0, 0, Math.PI * 2); g.stroke();
            g.beginPath(); g.arc(x, y, 3.4, 0, Math.PI * 2); g.stroke();
          }
          g.strokeStyle = 'rgba(240,170,120,0.4)';
          for (const r of rooms) {
            const x0 = r.x1 + 30;
            g.beginPath(); g.moveTo(x0, 690);
            for (let x = 0; x <= 90; x += 6) g.lineTo(x0 + x, 690 + Math.sin(x * 0.3 + r.x1) * 6);
            g.stroke();
          }
          g.fillStyle = 'rgba(235,240,255,0.75)';
          let n = 7;
          const speck = (x, y) => { n = (n * 9301 + 49297) % 233280; const a = n / 233280; n = (n * 9301 + 49297) % 233280; const b2 = n / 233280; g.fillRect(x + (a - 0.5) * 70, y + b2 * 34, 2 + a * 2.4, 1.6 + b2 * 1.8); };
          for (const r of rooms) for (const bx of [r.x1 + 50, r.x2 - 150]) for (let k = 0; k < 16; k++) speck(bx, r.y1 + 12);
        },
      });
      // the front of a room (its own wall and the corridor wall just past it) drops while Chester is inside
      h.rooms = [];
      for (const r of rooms) {
        h.rooms.push({ x: r.x1 - 20, y: r.y1 - 20, w: r.x2 - r.x1 + 40, h: (r.y2 + 30) - (r.y1 - 20) });
        h.rooms.push({ x: r.x1 - 20, y: r.y1 - 20, w: r.x2 - r.x1 + 40, h: C.y1 - (r.y1 - 20) });
      }
      h.dropDepth = 700;

      // red emergency lamps on the corridor wall: the only lights Ex Preshon did not smash
      S.lamps = h.lamps.slice();
      L3_LAMPS.forEach((x, i) => {
        const g = new THREE.Group(); g.position.set(x * M, 0, (C.y1 + 1) * M);
        boxMesh(g, 0.5, 0.26, 0.14, std('#2a1a1c'), 0, 2.2, 0.07);
        const mat = basic('#ff5032'); boxMesh(g, 0.36, 0.16, 0.12, mat, 0, 2.2, 0.16);
        h.add(g);
        const pool = h.glow('#ff4a2a', 4.6, { opacity: 0.3 }); h.put(pool, x, C.y1 + 46);
        S.lamps[i]._l3 = { g, mat, pool, x };
        S.wallBits.push({ g, x, y: C.y1 + 10 });
      });

      // smashed bulbs on the back wall of every room
      {
        const b = h.batch();
        for (const r of rooms) for (const bx of [r.x1 + 50, r.x2 - 150]) {
          const x = bx * M, z = r.y1 * M;
          h.box(b, x, 2.36, z + 0.14, 0.3, 0.1, 0.28, '#3a2a2a');
          h.box(b, x, 2.24, z + 0.16, 0.14, 0.16, 0.14, '#8a8478');
          h.box(b, x - 0.06, 2.12, z + 0.16, 0.03, 0.14, 0.02, '#e8eef4', [0, 0, 0.4]);
          h.box(b, x + 0.05, 2.1, z + 0.17, 0.03, 0.18, 0.02, '#e8eef4', [0, 0, -0.3]);
          h.box(b, x + 0.01, 2.13, z + 0.12, 0.02, 0.1, 0.03, '#d0d8e0', [0.3, 0, 0.1]);
        }
        h.mesh(b, false);
      }
      // scribbled eyes on the back walls
      {
        const tex = canvasTexture(THREE, 256, 128, (c) => {
          c.strokeStyle = 'rgba(255,200,150,0.95)'; c.lineWidth = 7; c.lineCap = 'round';
          c.beginPath(); c.ellipse(128, 64, 104, 42, 0, 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.arc(128, 64, 20, 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.moveTo(40, 22); c.lineTo(30, 6); c.moveTo(128, 12); c.lineTo(128, 0); c.moveTo(216, 22); c.lineTo(226, 6); c.stroke();
        });
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false });
        for (const r of rooms) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), mat);
          m.position.set((r.x1 + 130) * M, 1.45, r.y1 * M + 0.012); m.rotation.z = (r.x1 % 7 - 3) * 0.03; h.add(m);
        }
      }
      // the note taped up by the entrance
      {
        const tex = canvasTexture(THREE, 512, 300, (c) => {
          c.fillStyle = '#efe3c8'; c.fillRect(0, 0, 512, 300);
          c.fillStyle = 'rgba(120,90,50,0.10)'; for (let k = 0; k < 9; k++) c.fillRect(0, 26 + k * 32, 512, 2);
          c.fillStyle = '#8a3a22'; c.font = 'bold 46px "Comic Sans MS", "Comic Neue", system-ui, sans-serif'; c.textBaseline = 'top';
          c.fillText('HE SMASHED', 26, 18); c.fillText('ALL THE LIGHTS!!', 26, 70);
          c.fillStyle = '#3a2418'; c.font = '38px "Comic Sans MS", "Comic Neue", system-ui, sans-serif';
          c.fillText('ex preshon hates', 26, 138); c.fillText('the bright. keep', 26, 184); c.fillText('your torch ON.', 26, 230);
          c.fillStyle = '#aa5533'; c.font = 'bold 50px sans-serif'; c.fillText(':(', 420, 222);
        });
        const g = new THREE.Group(); g.position.set(305 * M, 0, C.y1 * M);
        const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.35), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        paper.position.set(0, 1.42, 0.02); paper.rotation.z = -0.035; g.add(paper);
        boxMesh(g, 0.7, 0.16, 0.012, basic('#fff6c0'), 0, 2.1, 0.03);
        h.add(g); S.note = paper; S.wallBits.push({ g, x: 305, y: C.y1 + 10 });
      }

      // room names over the doorways
      S.names = rooms.map((r) => ({ s: h.label(r.name.toUpperCase(), { size: 0.46, color: '#ffd9c0' }), x: r.dx, y: r.y2 + 10, sx: r.dx - 60 }));

      // the two heaps in the corridor
      heaps.forEach((o, k) => h.prop(o.w > 60 ? 'wreck' : 'rubble', o, { id: 'heap' + k }));

      // furniture to search
      for (const f of L.furniture) {
        h.prop(L3_KIND[f.id] || 'box', f, { id: f.id });
        const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
        const rec = { f, cx, cy };
        rec.glow = h.glow('#ffae5a', Math.max(f.w, f.h) * M * 2.3, { opacity: 0.4 }); h.put(rec.glow, cx, cy + 8);
        rec.tick = h.label('\u2713', { size: 0.6, color: '#4af0a0' }); h.put(rec.tick, cx, cy, 2.35); rec.tick.visible = false;
        S.furn.push(rec);
      }

      // the mirror in the Library
      {
        const me = L.mirrorEntry, cx = me.x + me.w / 2, cy = me.y + me.h / 2;
        const g = new THREE.Group(); g.position.set(cx * M, 0, cy * M);
        S.mirrorFrame = std('#a87a4a', { roughness: 0.5, metalness: 0.3, emissive: '#a4ffb6', emissiveIntensity: 0 });
        boxMesh(g, 1.1, 1.9, 0.1, S.mirrorFrame, 0, 1.2, 0);
        boxMesh(g, 1.3, 0.14, 0.5, S.mirrorFrame, 0, 0.07, 0);
        boxMesh(g, 0.14, 0.3, 0.14, S.mirrorFrame, 0, 0.2, 0);
        const tex = canvasTexture(THREE, 128, 256, (c) => {
          const gr = c.createLinearGradient(0, 0, 128, 256); gr.addColorStop(0, '#dcecff'); gr.addColorStop(0.5, '#8fb0d8'); gr.addColorStop(1, '#4a6890');
          c.fillStyle = gr; c.fillRect(0, 0, 128, 256);
          c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 10; c.lineCap = 'round';
          c.beginPath(); c.moveTo(22, 96); c.lineTo(70, 26); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(34, 128); c.lineTo(96, 40); c.stroke();
        });
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.7), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); glass.position.set(0, 1.2, 0.055); g.add(glass);
        h.add(g); S.mirrorGlass = glass.material;
        S.mirrorLabel = h.label('MIRROR', { size: 0.4, color: '#ffd166' }); h.put(S.mirrorLabel, cx, cy, 2.6);
        S.mirrorGlow = h.glow('#ffd166', 3.4, { opacity: 0.4 }); h.put(S.mirrorGlow, cx, cy + 24);
        S.mirrorAt = { x: me.x, y: me.y };
      }

      // the fuse box on the corridor wall
      {
        const fb = L.fuseBox, cx = fb.x + fb.w / 2;
        const g = new THREE.Group(); g.position.set(cx * M, 0, C.y1 * M);
        boxMesh(g, 1.0, 1.4, 0.16, std('#4a2c20'), 0, 1.4, 0.08);
        boxMesh(g, 1.1, 0.08, 0.2, basic('#ff7a5a'), 0, 2.12, 0.1); boxMesh(g, 1.1, 0.08, 0.2, basic('#ff7a5a'), 0, 0.68, 0.1);
        boxMesh(g, 0.2, 0.2, 0.05, basic('#ffae5a'), -0.24, 1.78, 0.17); boxMesh(g, 0.2, 0.2, 0.05, basic('#ffae5a'), 0.24, 1.78, 0.17);
        S.fuseBar = basic('#5a3a20'); boxMesh(g, 0.68, 0.16, 0.05, S.fuseBar, 0, 1.4, 0.17);
        boxMesh(g, 0.68, 0.3, 0.04, std('#2a1a14'), 0, 1.02, 0.17);
        h.add(g); S.wallBits.push({ g, x: cx, y: C.y1 + 10 });
        S.fuseLabel = h.label('FUSE BOX', { size: 0.34, color: '#ff9a7a' }); S.fuseAt = { x: cx, y: C.y1 + 6 };
      }

      // the keypad by the way out
      {
        const cp = L.codePanel, cx = cp.x + cp.w / 2;
        const g = new THREE.Group(); g.position.set(cx * M, 0, C.y1 * M);
        boxMesh(g, 0.8, 1.2, 0.14, std('#1c161c'), 0, 1.45, 0.07);
        S.padMat = basic('#ffae5a');
        for (let k = 0; k < 4; k++) boxMesh(g, 0.6, 0.17, 0.04, S.padMat, 0, 1.87 - k * 0.27, 0.15);
        h.add(g); S.wallBits.push({ g, x: cx, y: C.y1 + 10 });
        S.padLabel = h.label('CODE', { size: 0.34, color: '#ffcf9b' }); S.padAt = { x: cx, y: C.y1 + 6 };
        S.padGlow = h.glow('#ffae5a', 3.0, { opacity: 0.35 }); h.put(S.padGlow, cx, C.y1 + 36);
      }

      // the way out: a door set into the wall at the far end of the corridor
      {
        const d = L.exitDoor, len = d.h * M, cz = (d.y + d.h / 2) * M;
        const g = new THREE.Group(); g.position.set(eastX * M, 0, cz);
        const fm = std('#5a3a20');
        for (const s of [-1, 1]) boxMesh(g, 0.22, 2.4, 0.2, fm, -0.1, 1.2, s * (len / 2 + 0.1));
        boxMesh(g, 0.22, 0.22, len + 0.4, fm, -0.1, 2.5, 0);
        S.doorMat = std('#3a2418', { emissive: '#fff0b8', emissiveIntensity: 0 });
        S.doorPanel = boxMesh(g, 0.1, 2.38, len, S.doorMat, -0.07, 1.19, 0);
        boxMesh(g, 0.06, 0.14, 0.14, std('#d8b040', { metalness: 0.5, roughness: 0.4 }), -0.15, 1.15, len / 2 - 0.3);
        h.add(g);
        S.exitAt = { x: eastX, y: d.y + d.h / 2 };
        S.exitLocked = h.label('LOCKED', { size: 0.34, color: '#ff8090' });
        S.exitOpen = h.label('EXIT \u25B6', { size: 0.5, color: '#f5e6a8', glow: '#ffdc8c' });
        S.exitGlow = h.glow('#ffe6a0', 6, { opacity: 0.5 }); h.put(S.exitGlow, eastX - 50, d.y + d.h / 2);
        S.exitLamp = h.lamp({ x: eastX - 50, y: d.y + d.h / 2, color: '#ffe6b0', power: 26, flicker: false, fixture: false });
      }

      // the three power switches, each on its own stand
      for (const sw of L.switches) {
        const cx = sw.x + sw.w / 2, cy = sw.y + sw.h / 2;
        const g = new THREE.Group(); g.position.set(cx * M, 0, cy * M);
        boxMesh(g, 0.5, 0.1, 0.4, std('#2a2420'), 0, 0.05, 0);
        boxMesh(g, 0.12, 1.0, 0.1, std('#3a322c'), 0, 0.55, 0);
        const rim = basic('#8a6a5a');
        boxMesh(g, 0.78, 1.0, 0.1, rim, 0, 1.5, 0);
        boxMesh(g, 0.66, 0.88, 0.1, std('#2a2218'), 0, 1.5, 0.012);
        boxMesh(g, 0.16, 0.62, 0.04, basic('#0a0604'), 0, 1.5, 0.07);
        const lever = boxMesh(g, 0.36, 0.16, 0.14, rim, 0, 1.28, 0.12);
        g.rotation.x = -0.12;
        h.add(g);
        const num = h.label(sw.label, { size: 0.62, color: '#ffffff' }); h.put(num, cx, cy, 2.55);
        const glow = h.glow('#ffae5a', 3.0, { opacity: 0.4 }); h.put(glow, cx, cy + 22);
        S.sw.push({ sw, cx, cy, rim, lever, num, glow, y: 1.28 });
      }

      // coins
      for (const c of L.coins) { const o = h.item('coin'); h.put(o, c.x, c.y); S.coins.push({ c, o }); }

      S.beam = h.beam({ reach: 250, half: Math.PI / 5.5, opacity: 0.44, power: 11 });
      S.chester = h.char('chester', 1.5); S.chester.autoFace = false; S.chester.self = true;
      S.ex = h.char('expreshon', 2.4, '#ffb070'); S.ex.autoFace = false;
      S.eye = h.glow('#ff8a40', 1.5, { sprite: true, opacity: 0.8 });
      S.eyePool = h.glow('#ff7a30', 3.6, { opacity: 0.35 });
      h.dark = 0.36;
      if (h.fp) fpMarkers(h, S);
    },
    // first person: which part of the level a spot is in ('c' = the corridor, or a room's id; a room's doorstep counts as the room)
    zone(L, x, y) {
      if (y >= L.CORR.y1 - 20) return 'c';
      for (const id of Object.keys(L.ROOMS)) { const r = L.ROOMS[id]; if (x >= r.x1 - 20 && x <= r.x2 + 20) return id; }
      return 'c';
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, e = L.expression, C = L.CORR, M = h.M;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const tier = l3Tier(), easy = tier === 'easy', hard = tier === 'hard';
      const ease = (k) => 1 - Math.exp(-k * dt);
      h.focus(px, py);
      const fp = h.fp, zNow = fp ? this.zone(L, px, py) : '';
      // first person: floating words only show for things in the same part of the level and not too far away (they would otherwise show through every wall)
      const near = (x, y, far) => !fp || (this.zone(L, x, y) === zNow && Math.hypot(x - px, y - py) < far);
      const lift = (top) => (fp ? Math.min(top, 2.3) : top);
      if (fp) fpLook(h, p, st.scene === 'play');
      h.put(S.chester, px, py);
      S.chester.face = Math.cos(p.facing || 0) >= 0 ? 1 : -1;
      if (st.scene !== 'play') S.chester.moving = false;

      // the torch: the main light in this level
      const charge = Math.max(0, Math.min(1, st.flashlightCharge == null ? 1 : st.flashlightCharge));
      const torchOn = !!(st.flashlightOn && charge > 0);
      const reach = (easy ? 1.4 : (hard ? 0.85 : 1)) * (0.55 + 0.45 * charge);
      S.beam.on = torchOn; S.beam.angle = p.facing || 0; S.beam.group.scale.setScalar(reach);
      h.put(S.beam, px, py);
      h.torch = torchOn ? (easy ? 1.15 : (hard ? 0.8 : 0.95)) * (0.6 + 0.4 * charge) : (easy ? 0.5 : 0.34);
      const wantDark = easy ? 0.5 : (hard ? 0.27 : 0.36);
      h.dark += (wantDark - h.dark) * ease(3);
      h.tint = 'rgba(120,20,10,' + (0.05 + Math.sin(t * 1.2) * 0.03).toFixed(3) + ')';

      // Ex Preshon: dim in the dark, bright when the torch has him. His eye always shows.
      S.ex.visible = !!e.spawned;
      const eyeOn = !!e.spawned && e.eyeGlow > 0;
      S.eye.visible = eyeOn && (!fp || this.zone(L, e.x + e.w / 2, e.y + e.h / 2) === zNow);      // (his eye glows through walls from above; from Chester's own eyes only when he is really in view)
      S.eyePool.visible = eyeOn;
      if (e.spawned) {
        const ex = e.x + e.w / 2, ey = e.y + e.h - 11;
        h.put(S.ex, ex, ey);
        S.ex.face = px >= ex ? 1 : -1;
        const lit = e.state === 'recoil' || e.state === 'frozen';
        S.tint += ((lit ? 1 : 0.5) - S.tint) * ease(8);
        S.ex.tint = Math.min(1.35, S.tint + (e.hurtFlash > 0 ? 0.35 : 0));
        S.ex.lean = e.state === 'recoil' ? -0.1 * S.ex.face : (e.state === 'charge' ? 0.06 * S.ex.face : 0);
        const pulse = 0.7 + Math.sin(t * 4) * 0.3;
        S.eye.position.set(ex * M - 0.05 * S.ex.face, 1.71, ey * M - 0.64); S.eye.material.opacity = 0.75 * pulse;
        h.put(S.eyePool, ex, ey); S.eyePool.material.opacity = 0.3 * pulse;
      }

      // the red emergency lamps pulse, each in its own time
      for (const l of S.lamps) {
        const r = l._l3; if (!r) continue;
        const pulse = 0.5 + Math.sin(t * 1.4 + r.x) * 0.5;
        l.base = 4 + 12 * pulse;
        r.mat.color.setRGB(0.35 + 0.65 * pulse, 0.1 + 0.2 * pulse, 0.08 + 0.1 * pulse);
        r.pool.material.opacity = 0.12 + 0.3 * pulse;
      }
      // things fixed to the corridor wall go down with it when it drops
      for (const w of S.wallBits) w.g.position.y = -h.sinkAt(w.x, w.y);
      for (const n of S.names) {
        h.put(n.s, n.x, fp ? C.y1 + 6 : n.y, fp ? 2.36 : 3.25 - h.sinkAt(n.sx, n.y));
        if (fp) n.s.visible = zNow === 'c' && Math.hypot(n.x - px, C.y1 - py) < 760;      // read from the corridor, over each doorway
      }

      // furniture: a tick once searched; a glow when Chester is close (always, on Easy)
      for (const r of S.furn) {
        const f = r.f, near = Math.hypot(px - r.cx, py - r.cy) < 70;
        r.tick.visible = !!f.searched;
        if (fp) { r.tick.visible = !!f.searched && this.zone(L, r.cx, r.cy) === zNow; r.tick.position.y = 1.85; }
        r.glow.visible = !f.searched && (near || easy);
        if (r.glow.visible) r.glow.material.opacity = near ? 0.55 + 0.15 * Math.sin(t * 4) : 0.22 + 0.06 * Math.sin(t * 2 + r.cx);
      }

      // the mirror
      const mSolved = !!st.mirrorSolved;
      S.mirrorFrame.color.set(mSolved ? '#6fd68a' : '#a87a4a'); S.mirrorFrame.emissiveIntensity = mSolved ? 0.35 : 0;
      S.mirrorLabel.visible = !mSolved && near(S.mirrorAt.x, S.mirrorAt.y, 700);
      if (fp) S.mirrorLabel.position.y = 2.36;
      S.mirrorGlow.visible = !mSolved && (st.fuses >= 3 || Math.hypot(p.x - S.mirrorAt.x, p.y - S.mirrorAt.y) < 70);
      if (S.mirrorGlow.visible) S.mirrorGlow.material.opacity = 0.35 + 0.15 * Math.sin(t * 3);

      // fuse box and keypad
      S.fuseBar.color.set(st.fuses > 0 ? '#a4ffb6' : '#5a3a20');
      h.put(S.fuseLabel, S.fuseAt.x, S.fuseAt.y, lift(2.6) - h.sinkAt(S.fuseAt.x, C.y1 + 10));
      if (fp) { S.fuseLabel.visible = zNow === 'c' && Math.hypot(S.fuseAt.x - px, S.fuseAt.y - py) < 620; S.padLabel.visible = zNow === 'c' && Math.hypot(S.padAt.x - px, S.padAt.y - py) < 620; }
      const cSolved = !!st.codeSolved, padReady = !!st.breakerSolved && !cSolved;
      S.padMat.color.set(cSolved ? '#a4ffb6' : '#ffae5a');
      if (!cSolved) S.padMat.color.multiplyScalar(padReady ? 0.75 + 0.25 * Math.sin(t * 4) : 0.8);
      h.put(S.padLabel, S.padAt.x, S.padAt.y, lift(2.45) - h.sinkAt(S.padAt.x, C.y1 + 10));
      S.padGlow.visible = padReady; if (padReady) S.padGlow.material.opacity = 0.3 + 0.15 * Math.sin(t * 3);

      // the way out
      S.doorMat.color.set(cSolved ? '#fff5c4' : '#3a2418'); S.doorMat.emissiveIntensity = cSolved ? 0.9 + 0.1 * Math.sin(t * 3) : 0;
      S.exitGlow.visible = cSolved; S.exitLamp.on = cSolved;
      if (cSolved) S.exitGlow.material.opacity = 0.4 + 0.15 * Math.sin(t * 3);
      const exitSeen = !fp || (zNow === 'c' && Math.hypot(S.exitAt.x - px, S.exitAt.y - py) < 900);
      S.exitLocked.visible = !cSolved && exitSeen; S.exitOpen.visible = cSolved && exitSeen;
      h.put(S.exitLocked, S.exitAt.x - 24, S.exitAt.y, lift(2.95));
      h.put(S.exitOpen, S.exitAt.x - 70 + Math.sin(t * 4) * 5, S.exitAt.y, lift(2.95));

      // power switches: grey until the mirror is solved, then amber, then green once thrown
      const unlocked = mSolved;
      for (const r of S.sw) {
        const on = !!(st.switchesOn && st.switchesOn[r.sw.id]);
        const col = !unlocked ? '#8a6a5a' : (on ? '#a4ffb6' : '#ffae5a');
        r.rim.color.set(col); r.num.material.color.set(col);
        if (fp) { r.num.visible = near(r.cx, r.cy, 700); r.num.position.y = 2.3; }
        r.y += ((on ? 1.72 : 1.28) - r.y) * ease(12); r.lever.position.y = r.y;
        const close = Math.hypot(px - r.cx, py - r.cy) < 70;
        r.glow.visible = unlocked && !st.breakerSolved && !on;
        if (r.glow.visible) r.glow.material.opacity = (close ? 0.5 : 0.28) + 0.12 * Math.sin(t * 3 + r.cx);
      }

      // coins, stars and the hidden gem
      for (const r of S.coins) r.o.group.visible = !r.c.got;
      for (const it of L.items) {
        let o = S.items.get(it);
        if (!o) { o = h.item(it.kind === 'star' ? 'star' : 'gem', { color: it.gemColor }); S.items.set(it, o); h.put(o, it.x + it.w / 2, it.y + it.h / 2); if (fp) o.group.scale.setScalar(0.62); }
        o.group.visible = !it.collected;
      }
      if (fp) fpMarkersTick(h, S, L, t);
    },
  };

  // ---------------------------------------------------------------
  // LEVEL 4: The Basement (Ex Preshon and Exlena, four keys, three candles, the furnace hatch)
  // ---------------------------------------------------------------
  const L4_LOOK = {
    upper:  { style: 'check', a: '#4c4c74', b: '#3e3e62', size: 40 },
    middle: { style: 'check', a: '#5c4a6a', b: '#4c3c5a', size: 40 },
    lower:  { style: 'check', a: '#6e4452', b: '#5a3644', size: 40 },
  };
  LV.l4 = {
    fp: true,        // can also be played through Chester's eyes
    hud: true,       // the hint, objectives and counters are painted on the flat canvas, which stays on top
    key(L) { return L.obstacles._run || 0; },
    build(h, L) {
      const THREE = h.THREE, M = h.M, CH = L.CHAMBERS;
      const S = this.s = { items: new Map(), coins: [], candles: [], stairs: [], tEx: 0.5, tEl: 0.7 };
      const basic = (color) => new THREE.MeshBasicMaterial({ color });
      const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0.05 }, o || {}));
      const boxMesh = (g, sx, sy, sz, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); g.add(m); return m; };
      const SOUTH = 50;                                   // a strip added below the map so the bottom edge gets its low wall
      const hatch = L.furnaceHatch, hx = hatch.x + hatch.w / 2, hy = hatch.y + hatch.h / 2;

      const floors = [];
      for (const k of Object.keys(CH)) {
        const c = CH[k];
        floors.push(Object.assign({ x: c.x1, y: c.y1, w: c.x2 - c.x1, h: (k === 'lower' ? L.H : c.y2) - c.y1 }, L4_LOOK[k]));
      }
      for (const s of L.STAIRS) floors.push({ x: s.x, y: s.y1, w: s.w, h: s.y2 - s.y1, style: 'concrete', a: '#5a566e', size: 40 });
      // dim blue lamps at the stairs, so the way down can be found in the dark
      const lamps = L.STAIRS.map((s) => ({ x: s.x + s.w / 2, y: s.y1 - 30, color: '#8fa8ff', power: 9, flicker: false, fixture: false, r: 130 }));
      h.world({
        width: L.W, height: L.H + SOUTH,
        solids: L.obstacles.concat([{ x: 0, y: L.H, w: L.W, h: SOUTH }]), voidCover: true,
        seeds: [{ x: 231, y: 231 }],
        floors, lamps, divDepth: 320,
        paint(g) {
          // steps on the stairs
          for (const s of L.STAIRS) {
            const n = 7, sd = (s.y2 - s.y1) / n;
            for (let k = 0; k < n; k++) {
              g.fillStyle = k % 2 ? 'rgba(0,0,0,0.20)' : 'rgba(255,255,255,0.05)'; g.fillRect(s.x, s.y1 + k * sd, s.w, sd);
              g.fillStyle = 'rgba(210,215,255,0.35)'; g.fillRect(s.x, s.y1 + k * sd, s.w, 2);
            }
            // a chalk arrow pointing the way down
            const ax = s.x + s.w / 2, ay = s.y1 - 64;
            g.strokeStyle = 'rgba(220,225,255,0.6)'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
            g.beginPath(); g.moveTo(ax, ay - 26); g.lineTo(ax, ay + 20); g.moveTo(ax - 14, ay + 6); g.lineTo(ax, ay + 22); g.lineTo(ax + 14, ay + 6); g.stroke();
          }
          // drains in the floor
          for (const [x, y] of [[900, 250], [1650, 470], [2300, 380], [520, 1060], [1150, 860], [1700, 1040], [2350, 800], [620, 1500], [1650, 1350], [2300, 1420]]) {
            g.fillStyle = 'rgba(8,8,14,0.75)'; g.fillRect(x - 15, y - 15, 30, 30);
            g.strokeStyle = 'rgba(150,155,180,0.5)'; g.lineWidth = 1.6; g.strokeRect(x - 15, y - 15, 30, 30);
            for (let k = -9; k <= 9; k += 6) { g.beginPath(); g.moveTo(x + k, y - 12); g.lineTo(x + k, y + 12); g.stroke(); }
          }
          // soot and a warm stain round the furnace hatch
          const gr = g.createRadialGradient(hx, hy, 10, hx, hy, 150);
          gr.addColorStop(0, 'rgba(20,8,6,0.6)'); gr.addColorStop(0.5, 'rgba(120,40,16,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.fillRect(hx - 150, hy - 150, 300, 300);
          // chalk rings where the three candles stand
          g.strokeStyle = 'rgba(255,214,160,0.45)'; g.lineWidth = 2.4;
          for (const c of L.candles) { g.beginPath(); g.ellipse(c.x + c.w / 2, c.y + 40, 30, 22, 0, 0, Math.PI * 2); g.stroke(); }
        },
      });
      // the walls here join up into odd shapes, so each drops when Chester is north of any piece of it
      h.sinkBoxes = true;
      h.dropDepth = 470;

      // old pipes and vents along the back wall of the first chamber (that wall never drops)
      {
        const b = h.batch(), z = CH.upper.y1 * M;
        for (let x = CH.upper.x1 + 20; x < CH.upper.x2 - 40; x += 240) {
          h.box(b, (x + 120) * M, 2.2, z + 0.1, 6.0, 0.13, 0.13, '#5a5266');
          h.box(b, x * M, 2.2, z + 0.1, 0.1, 0.22, 0.22, '#8a7a5a');
        }
        for (const x of [520, 1180, 1760, 2360]) {
          h.box(b, x * M, 1.1, z + 0.1, 0.13, 2.2, 0.13, '#4e4860');
          h.box(b, (x + 110) * M, 1.5, z + 0.05, 0.9, 0.6, 0.06, '#2a2632');
          for (let k = 0; k < 4; k++) h.box(b, (x + 110) * M, 1.3 + k * 0.13, z + 0.09, 0.8, 0.04, 0.03, '#6a6478');
        }
        h.mesh(b, false);
      }

      // words over each stairway
      const names = ['STORAGE', 'STORAGE', 'FURNACE ROOM'];
      L.STAIRS.forEach((s, k) => {
        const lab = h.label('\u25BC ' + names[k], { size: 0.42, color: '#cfd6ff' });
        const pool = h.glow('#8fa8ff', 3.4, { opacity: 0.22 }); h.put(pool, s.x + s.w / 2, s.y1 - 26);
        S.stairs.push({ lab, x: s.x + s.w / 2, y: s.y1 + 14, pool });
      });

      // the three candle stands
      for (const c of L.candles) {
        const cx = c.x + c.w / 2, cy = c.y + 40;
        const b = h.batch(), x = cx * M, z = cy * M;
        h.cyl(b, x, 0.05, z, 0.3, 0.24, 0.1, '#2a2226', 10, '#3a3036');
        h.cyl(b, x, 0.62, z, 0.05, 0.05, 1.06, '#3a3036', 8);
        h.cyl(b, x, 1.18, z, 0.12, 0.22, 0.08, '#4a3c32', 10, '#5a4a3c');
        h.cyl(b, x, 1.38, z, 0.075, 0.075, 0.34, '#f0e2c0', 10, '#fff4d8');
        h.cyl(b, x, 1.57, z, 0.012, 0.012, 0.05, '#2a1a10', 5);
        h.mesh(b, true);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a8', toneMapped: false }));
        flame.position.set(x, 1.7, z); h.add(flame);
        const halo = h.glow('#ffb040', 1.1, { sprite: true, opacity: 0.8 }); halo.position.set(x, 1.72, z);
        const pool = h.glow('#ff9a3a', 5.2, { opacity: 0.45 }); h.put(pool, cx, cy);
        const ring = h.glow('#ffd166', 2.6, { opacity: 0.4 }); h.put(ring, cx, cy);
        const lamp = h.lamp({ x: cx, y: cy, color: '#ffb060', power: 22, flicker: false, fixture: false });
        const num = h.label(String(c.id + 1), { size: 0.7, color: '#ffffff' }); h.put(num, cx, cy, 2.3);
        S.candles.push({ c, cx, cy, flame, halo, pool, ring, lamp, num });
      }

      // Mum's note, lying where she dropped it
      {
        const n = L.candleNote, cx = n.x + n.w / 2, cy = n.y + n.h / 2;
        const tex = canvasTexture(THREE, 160, 190, (c) => {
          c.fillStyle = '#efe3bc'; c.fillRect(0, 0, 160, 190);
          c.strokeStyle = '#6a5626'; c.lineWidth = 5; c.lineCap = 'round';
          for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(20, 34 + k * 30); c.lineTo(k === 4 ? 96 : 140, 34 + k * 30); c.stroke(); }
        });
        const g = new THREE.Group(); g.position.set(cx * M, 0, cy * M);
        const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.74), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
        paper.rotation.x = -0.75; g.add(paper);
        h.add(g);
        S.note = { n, g, paper, glow: h.glow('#ffd878', 3.0, { opacity: 0.5 }), lab: h.label('NOTE', { size: 0.36, color: '#ffe9a8' }) };
        h.put(S.note.glow, cx, cy); h.put(S.note.lab, cx, cy, 1.55);
      }

      // the furnace hatch in the floor
      {
        const g = new THREE.Group(); g.position.set(hx * M, 0, hy * M);
        const w = hatch.w * M, d = hatch.h * M;
        boxMesh(g, w + 0.3, 0.1, d + 0.3, std('#2a2428', { metalness: 0.4, roughness: 0.6 }), 0, 0.05, 0);
        S.hatchMat = std('#3a3038', { metalness: 0.3, roughness: 0.6, emissive: '#ff7a20', emissiveIntensity: 0 });
        boxMesh(g, w, 0.08, d, S.hatchMat, 0, 0.1, 0);
        S.barMat = basic('#15101a');
        for (let k = 1; k < 4; k++) boxMesh(g, w, 0.05, 0.07, S.barMat, 0, 0.16, -d / 2 + (d * k) / 4);
        boxMesh(g, 0.3, 0.1, 0.09, std('#8a7a5a', { metalness: 0.5 }), w / 2 - 0.25, 0.17, d / 2 - 0.16);
        h.add(g);
        S.hatchGlow = h.glow('#ff8a30', 6.5, { opacity: 0.5 }); h.put(S.hatchGlow, hx, hy);
        S.hatchLamp = h.lamp({ x: hx, y: hy, color: '#ff9a40', power: 30, flicker: false, fixture: false });
        S.hatchLocked = h.label('LOCKED', { size: 0.36, color: '#ffb0a0' }); h.put(S.hatchLocked, hx, hy, 1.25);
        S.hatchOpen = h.label('\u25BC FURNACE', { size: 0.52, color: '#fff2cc', glow: '#ffa040' }); h.put(S.hatchOpen, hx, hy, 1.4);
      }

      // coins
      for (const c of L.coins) { const o = h.item('coin'); h.put(o, c.x, c.y); S.coins.push({ c, o }); }

      S.beam = h.beam({ reach: 340, half: Math.PI / 3.6, opacity: 0.4, power: 11 });
      S.chester = h.char('chester', 1.5); S.chester.autoFace = false; S.chester.self = true;
      S.ex = h.char('expreshon', 2.4, '#ffb070'); S.ex.autoFace = false;
      S.exEye = h.glow('#ff8a40', 1.5, { sprite: true, opacity: 0.8 });
      S.exPool = h.glow('#ff7a30', 3.6, { opacity: 0.35 });
      S.el = h.char('exlena', 2.2, '#ff8ac8'); S.el.autoFace = false;
      S.elEye = h.glow('#ff6ab8', 1.3, { sprite: true, opacity: 0.8 });
      S.elPool = h.glow('#ff5aa8', 3.4, { opacity: 0.35 });
      h.dark = 0.36;
      if (h.fp) fpMarkers(h, S);
    },
    // first person: which of the three chambers a spot is in (each stairway counts with the chamber above it until halfway down)
    zone(L, x, y) { return y < 630 ? 'upper' : (y < 1190 ? 'middle' : 'lower'); },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, e = L.expression, x = L.exlena, M = h.M;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const tier = l3Tier(), easy = tier === 'easy', hard = tier === 'hard';
      const ease = (k) => 1 - Math.exp(-k * dt);
      h.focus(px, py);
      const fp = h.fp, zNow = fp ? this.zone(L, px, py) : '';
      // first person: floating words and glowing eyes only show for things in the same chamber and not too far away (they would otherwise show through every wall)
      const near = (ax, ay, far) => !fp || (this.zone(L, ax, ay) === zNow && Math.hypot(ax - px, ay - py) < far);
      if (fp) fpLook(h, p, st.scene === 'play');
      h.put(S.chester, px, py);
      S.chester.face = Math.cos(p.facing || 0) >= 0 ? 1 : -1;
      if (st.scene !== 'play') S.chester.moving = false;
      if (st.shakeT > 0) h.shake(0.22);

      // the torch
      const charge = Math.max(0, Math.min(1, st.flashlightCharge == null ? 1 : st.flashlightCharge));
      const torchOn = !!(st.flashlightOn && charge > 0);
      S.beam.on = torchOn; S.beam.angle = p.facing || 0; S.beam.group.scale.setScalar((easy ? 1.15 : 1) * (0.7 + 0.3 * charge));
      h.put(S.beam, px, py);
      h.torch = torchOn ? (easy ? 1.15 : (hard ? 0.8 : 0.95)) * (0.6 + 0.4 * charge) : (easy ? 0.5 : 0.34);
      const hatchOpen = !!L.furnaceHatch.unlocked;
      const wantDark = (easy ? 0.5 : (hard ? 0.27 : 0.36)) + (hatchOpen ? 0.06 : 0);
      h.dark += (wantDark - h.dark) * ease(3);
      h.tint = hatchOpen ? 'rgba(150,50,10,' + (0.05 + Math.sin(t * 2) * 0.02).toFixed(3) + ')' : 'rgba(40,20,90,0.06)';

      // Ex Preshon: dim in the dark, bright when the torch has him. His eye always shows.
      S.ex.visible = !!e.spawned;
      const exEye = !!e.spawned && e.eyeGlow > 0;
      S.exEye.visible = exEye && near(e.x + e.w / 2, e.y + e.h / 2, 1400); S.exPool.visible = exEye;
      if (e.spawned) {
        const ex = e.x + e.w / 2, ey = e.y + e.h - 11;
        h.put(S.ex, ex, ey);
        S.ex.face = px >= ex ? 1 : -1;
        const lit = e.state === 'recoil' || e.state === 'frozen';
        S.tEx += ((lit ? 1 : 0.5) - S.tEx) * ease(8);
        S.ex.tint = Math.min(1.35, S.tEx + (e.hurtFlash > 0 ? 0.35 : 0));
        S.ex.lean = e.state === 'recoil' ? -0.1 * S.ex.face : (e.state === 'charge' ? 0.06 * S.ex.face : 0);
        const pulse = 0.7 + Math.sin(t * 4) * 0.3;
        S.exEye.position.set(ex * M - 0.05 * S.ex.face, 1.71, ey * M - 0.64); S.exEye.material.opacity = 0.75 * pulse * Math.min(1, e.eyeGlow);
        h.put(S.exPool, ex, ey); S.exPool.material.opacity = 0.3 * pulse;
      }
      // Exlena: the torch does not bother her; she backs off when Chester is carrying a key and looking her way
      S.el.visible = !!x.spawned; S.elEye.visible = !!x.spawned && near(x.x + x.w / 2, x.y + x.h / 2, 1400); S.elPool.visible = !!x.spawned;
      if (x.spawned) {
        const lx = x.x + x.w / 2, ly = x.y + x.h - 9;
        h.put(S.el, lx, ly);
        S.el.face = px >= lx ? 1 : -1;
        const back = x.state === 'recoil';
        S.tEl += ((back ? 1 : 0.7) - S.tEl) * ease(8);
        S.el.tint = S.tEl;
        S.el.lean = back ? -0.1 * S.el.face : 0.05 * S.el.face;
        const pulse = 0.7 + Math.sin(t * 3.4 + 1) * 0.3;
        S.elEye.position.set(lx * M + 0.02 * S.el.face, 1.46, ly * M - 0.62); S.elEye.material.opacity = 0.7 * pulse;
        h.put(S.elPool, lx, ly); S.elPool.material.opacity = 0.3 * pulse;
      }

      // candles: a flame once lit. The next one to light glows (always on Easy, otherwise when Chester is close).
      const noteRead = !!st.candleNoteRead, solved = !!st.candlePuzzleSolved;
      const next = st.candleOrder ? st.candleOrder[st.candleProgress || 0] : -1;
      for (const r of S.candles) {
        const lit = !!r.c.lit, fl = 0.9 + 0.2 * Math.sin(t * 12 + r.c.id * 2.1) + 0.06 * Math.sin(t * 31 + r.c.id);
        r.flame.visible = lit; r.halo.visible = lit; r.pool.visible = lit; r.lamp.on = lit;
        if (lit) { r.flame.scale.set(1, fl, 1); r.halo.material.opacity = 0.75 * fl; r.pool.material.opacity = 0.4 * fl; r.lamp.base = 22 * fl; }
        r.num.material.color.set(lit ? '#ffcf80' : (noteRead ? '#ffe9c8' : '#a89484'));
        if (fp) r.num.visible = near(r.cx, r.cy, 900);
        const close = Math.hypot(px - r.cx, py - r.cy) < 80;
        const isNext = noteRead && !solved && r.c.id === next;
        r.ring.visible = !lit && !solved && (close || (easy && isNext));
        if (r.ring.visible) r.ring.material.opacity = (isNext ? 0.5 : 0.25) + 0.15 * Math.sin(t * 4 + r.cx);
      }

      // Mum's note
      {
        const N = S.note, show = !N.n.read;
        N.g.visible = show; N.glow.visible = show; N.lab.visible = show && near(N.n.x, N.n.y, 700);
        if (show) { N.g.position.y = 0.62 + Math.sin(t * 1.6) * 0.06; N.paper.rotation.z = Math.sin(t * 0.9) * 0.08; N.glow.material.opacity = 0.35 + 0.2 * Math.sin(t * 2); }
      }

      // the furnace hatch
      S.hatchMat.color.set(hatchOpen ? '#ffa840' : '#3a3038'); S.hatchMat.emissiveIntensity = hatchOpen ? 0.8 + 0.2 * Math.sin(t * 4) : 0;
      S.barMat.color.set(hatchOpen ? '#ff8c28' : '#15101a');
      S.hatchLamp.on = hatchOpen;
      S.hatchGlow.material.opacity = hatchOpen ? 0.45 + 0.2 * Math.sin(t * 4) : 0.1 + 0.04 * Math.sin(t * 1.5);
      const hatchSeen = near(L.furnaceHatch.x, L.furnaceHatch.y, 900);
      S.hatchLocked.visible = !hatchOpen && hatchSeen; S.hatchOpen.visible = hatchOpen && hatchSeen;
      if (hatchOpen) S.hatchOpen.position.y = 1.4 + Math.sin(t * 4) * 0.08;

      // words over the stairs
      for (const r of S.stairs) {
        h.put(r.lab, r.x, r.y, fp ? 2.36 : 3.05 - h.sinkAt(r.x - 60, r.y));
        if (fp) r.lab.visible = near(r.x, r.y - 40, 800);
      }

      // coins, keys, stars, the hidden gem and the fire crystal
      for (const r of S.coins) r.o.group.visible = !r.c.got;
      for (const it of L.items) {
        let o = S.items.get(it);
        if (!o) {
          if (it.kind === 'key') { o = h.item('key_small'); o.halo = h.glow('#a8c8ff', 2.6, { opacity: 0.45 }); h.put(o.halo, it.x + it.w / 2, it.y + it.h / 2); }
          else if (it.kind === 'star') o = h.item('star');
          else if (it.kind === 'crystal') {
            let col = '#ff8a3a';
            try { const m = window.HorridorsWallet && window.HorridorsWallet.elementMeta && window.HorridorsWallet.elementMeta(it.element); if (m && m.color) col = m.color; } catch (err) { /* keep the default */ }
            o = h.item('crystal', { color: col });
          } else o = h.item('gem', { color: it.gemColor });
          S.items.set(it, o); h.put(o, it.x + it.w / 2, it.y + it.h / 2);
          if (fp) o.group.scale.setScalar(0.62);
        }
        o.group.visible = !it.collected;
        if (o.halo) { o.halo.visible = !it.collected; o.halo.material.opacity = 0.35 + 0.15 * Math.sin(t * 3 + it.x); }
      }
      if (fp) fpMarkersTick(h, S, L, t);
    },
  };
  // ---------------------------------------------------------------
  // LEVEL 5: The Naughty Room (no monsters: Thistle signals from her cell, Chester copies it on three switches)
  // ---------------------------------------------------------------
  LV.l5 = {
    fp: true,        // can also be played through Chester's eyes
    hud: true,       // the title strip, the hint and the speaker line are painted on the flat canvas, which stays on top
    key(L) { return L.state.run || 0; },
    build(h, L) {
      const THREE = h.THREE, M = h.M, CO = L.CORRIDOR, TC = L.THISTLE, EX = L.EXIT;
      const S = this.s = { coins: [], switches: [], cells: [], pips: [], sig: [], barsY: 0, fx: null, fy: null, heartT: 0 };
      const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.1 }, o || {}));
      const basic = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
      const tcx = (TC.x1 + TC.x2) / 2;
      S.tcx = tcx; S.tcy = TC.y2 - 115;                   // where Thistle stands: far enough back that the top rail does not cross her

      // The cell bars and the three switches block Chester in the game, but they are not walls: they are built by hand below.
      const isBar = (o) => o.h === 10 && L.CELLS.some((c) => o.x === c.x1 + 10 && o.y === c.y2 - 10);
      const isSwitch = (o) => L.SWITCHES.some((sw) => o.x === sw.x && o.y === sw.y && o.w === sw.w && o.h === sw.h);
      const solids = L.obstacles.filter((o) => !isBar(o) && !isSwitch(o));
      // (once Thistle is free the game has already taken her bars away, so nothing needs filtering for that)

      const floors = [{ x: 60, y: CO.y1, w: L.W - 120, h: CO.y2 - CO.y1, style: 'check', a: '#54466c', b: '#463a5c', size: 60 }];
      for (const c of L.CELLS) {
        const mine = c === TC;
        floors.push({ x: c.x1 + 10, y: 10, w: c.x2 - c.x1 - 20, h: c.y2 - 10, style: 'concrete', a: mine ? '#6a5a4a' : '#4a4456', size: 40 });
      }
      const lamps = [];
      for (let x = 300; x < L.W - 100; x += 450) lamps.push({ x, y: (CO.y1 + CO.y2) / 2, color: '#c8b8ff', power: 20, flicker: false, fixture: false, r: 210 });
      lamps.push({ x: tcx, y: TC.y2 - 110, color: '#ffd98a', power: 13, flicker: false, fixture: false, r: 200 });
      h.world({
        width: L.W, height: L.H, solids, voidCover: true, rim: 150,
        seeds: [{ x: 200, y: (CO.y1 + CO.y2) / 2 }],
        floors, lamps,
        paint(g) {
          // a worn path down the middle of the corridor
          g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(60, (CO.y1 + CO.y2) / 2 - 46, L.W - 120, 92);
          // a yellow line in front of every cell: "stand behind the line"
          for (const c of L.CELLS) {
            g.fillStyle = c === TC ? 'rgba(255,216,74,0.55)' : 'rgba(255,216,74,0.16)';
            g.fillRect(c.x1 + 10, c.y2 + 18, c.x2 - c.x1 - 20, 5);
          }
          // a coloured mat in front of each switch, matching its button
          for (const sw of L.SWITCHES) {
            const cx = sw.x + sw.w / 2;
            g.fillStyle = sw.color; g.globalAlpha = 0.2; g.fillRect(cx - 62, sw.y - 74, 124, 70); g.globalAlpha = 1;
            g.strokeStyle = sw.color; g.globalAlpha = 0.55; g.lineWidth = 3; g.strokeRect(cx - 62, sw.y - 74, 124, 70); g.globalAlpha = 1;
          }
          // Thistle's rug, painted on the floor so the signal light tints it instead of washing it out
          {
            const rx = (TC.x1 + TC.x2) / 2 - 95, ry = TC.y2 - 185, rw = 190, rh = 130;
            g.fillStyle = '#7a3f52'; g.fillRect(rx, ry, rw, rh);
            g.fillStyle = '#c9905a'; for (let k = 0; k < 4; k++) g.fillRect(rx + 16 + k * 44, ry + 8, 14, rh - 16);
            g.strokeStyle = '#e8c070'; g.lineWidth = 4; g.strokeRect(rx + 4, ry + 4, rw - 8, rh - 8);
          }
          // chalk tally marks on the floor of the empty cells
          g.strokeStyle = 'rgba(230,230,240,0.3)'; g.lineWidth = 2.4; g.lineCap = 'round';
          L.CELLS.forEach((c, n) => {
            if (c === TC) return;
            const x0 = c.x1 + 46 + (n % 2) * 90, y0 = c.y2 - 120;
            for (let k = 0; k < 4 + (n % 3); k++) { g.beginPath(); g.moveTo(x0 + k * 9, y0); g.lineTo(x0 + k * 9 + 2, y0 + 30); g.stroke(); }
            g.beginPath(); g.moveTo(x0 - 6, y0 + 22); g.lineTo(x0 + 34, y0 + 6); g.stroke();
          });
          // green arrows on the floor leading to the way out
          const ey = EX.y + EX.h / 2;
          g.strokeStyle = 'rgba(120,240,150,0.5)'; g.lineWidth = 6; g.lineJoin = 'round';
          for (let k = 0; k < 3; k++) { const ax = EX.x - 150 + k * 50; g.beginPath(); g.moveTo(ax, ey - 26); g.lineTo(ax + 24, ey); g.lineTo(ax, ey + 26); g.stroke(); }
        },
      });

      // cell fronts: bars, a top rail, a sign, and a bench and stool inside the empty ones
      const barsFor = (c) => {
        const b = h.batch(), z = (c.y2 - 5) * M, x1 = c.x1 + 10, x2 = c.x2 - 10, w = (x2 - x1) * M, cx = ((x1 + x2) / 2) * M;
        for (let x = x1 + 10; x <= x2 - 10 + 0.5; x += 17) h.cyl(b, x * M, 1.1, z, 0.032, 0.032, 2.2, '#9a8caa', 6);
        h.box(b, cx, 2.2, z, w, 0.09, 0.09, '#6b5a7a');
        h.box(b, cx, 0.65, z, w, 0.06, 0.07, '#6b5a7a');
        h.box(b, cx, 0.05, z, w, 0.1, 0.1, '#5a4a68');
        return b;
      };
      // Through Chester's eyes there is a gap between the top rail and the ceiling. A dark board fills it, so the
      // cell number and the little lights sit on something solid instead of hanging in the air.
      if (h.fp) {
        const b = h.batch(), top = h.wallH || 2.6;
        for (const c of L.CELLS) h.box(b, ((c.x1 + c.x2) / 2) * M, (2.245 + top) / 2, (c.y2 - 5) * M, (c.x2 - c.x1 - 20) * M, top - 2.245, 0.1, '#2e2638', null, '#2e2638');
        h.mesh(b);
      }
      L.CELLS.forEach((c, n) => {
        const cx = (c.x1 + c.x2) / 2;
        if (c === TC) return;
        const b = barsFor(c);
        h.mesh(b, true);
        // a plain bench and a stool, near the front where the camera can see them
        const left = n % 2 === 0;
        h.prop('bed', { x: left ? c.x1 + 22 : c.x2 - 92, y: c.y2 - 190, w: 70, h: 130 }, { id: 'l5bed' + n });
        h.prop('bucket', { x: left ? c.x2 - 70 : c.x1 + 36, y: c.y2 - 90, w: 30, h: 30 }, { id: 'l5bucket' + n });
        const sign = h.label('CELL ' + (n + 1), { size: 0.3, color: '#b8aec8' }); h.put(sign, cx, c.y2 - 5, h.fp ? 2.36 : 2.62);
        sign.userData.at = { x: cx, y: c.y2 };
        S.cells.push({ sign });
      });
      // Thistle's own bars: a separate piece, so it can slide down into the floor when the lock opens
      {
        const b = barsFor(TC);
        S.bars = h.mesh(b, true);
        const n = L.CELLS.indexOf(TC);
        S.cellSign = h.label('CELL ' + (n + 1), { size: 0.3, color: '#ffe9a8' }); h.put(S.cellSign, tcx - 110, TC.y2 - 5, h.fp ? 2.36 : 2.62);
        S.locked = h.label('LOCKED', { size: 0.34, color: '#ffb0a0', bg: 'rgba(60,14,24,0.85)' }); h.put(S.locked, h.fp ? tcx + 110 : tcx, TC.y2 - 5, h.fp ? 2.36 : 1.5);      // (first person: up on the board, where it cannot cover Thistle or her signal)
        S.open = h.label('OPEN', { size: 0.4, color: '#b8ffc4', bg: 'rgba(16,60,26,0.85)' }); h.put(S.open, tcx, TC.y2 - 5, h.fp ? 2.36 : 2.62);
        // four little lights over the door, one for each stage of the pattern
        const N = (L.state.patternLen || [0, 0, 0, 0]).length;
        for (let k = 0; k < N; k++) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.1), basic('#3a2a4a'));
          m.position.set(tcx * M + (k - (N - 1) / 2) * 0.38, 2.45, (TC.y2 - 5) * M + 0.06); h.add(m);
          S.pips.push(m);
        }
        // a small rug and a stool, so her cell looks lived in
        h.prop('bed', { x: TC.x1 + 24, y: TC.y2 - 250, w: 70, h: 130 }, { id: 'l5bedT' });
      }

      // Thistle: in her cell at first, then following Chester
      S.thistle = h.char('thistle', 1.55, '#ffe07a'); S.thistle.autoFace = false;
      S.tPool = h.glow('#ffd84a', 6.5, { opacity: 0.4 }); h.put(S.tPool, S.tcx, S.tcy);
      S.tArrow = h.label('\u25BC THISTLE', { size: 0.44, color: '#ffe07a', glow: '#ffb020' });
      S.heart = h.label('\u2665', { size: 0.5, color: '#ff7a9a', bg: 'rgba(255,240,170,0.95)' });
      // her signal: a big coloured badge with the letter of the switch, the same badge that floats over that switch
      S.sigGlow = h.glow('#ffffff', 3.2, { sprite: true, opacity: 0.9 });
      S.sigPool = h.glow('#ffffff', 9, { opacity: 0.4 }); h.put(S.sigPool, S.tcx, S.tcy);
      S.sigLamp = h.lamp({ x: S.tcx, y: S.tcy + 40, color: '#ffffff', power: 20, flicker: false, fixture: false });
      for (const sw of L.SWITCHES) {
        const badge = h.label(sw.label, { size: 1.0, color: '#1a1020', bg: sw.color });
        badge.position.set(S.tcx * M, h.fp ? 2.2 : 3.0, S.tcy * M);      // high enough that it never covers her hat (first person: under the ceiling, and smaller)
        if (h.fp) badge.scale.multiplyScalar(0.55);
        badge.userData.sx = badge.scale.x; badge.userData.sy = badge.scale.y;
        S.sig.push(badge);
      }

      // the three switches: a dark stand with a big coloured button on top
      for (const sw of L.SWITCHES) {
        const cx = sw.x + sw.w / 2, cy = sw.y + sw.h / 2, x = cx * M, z = cy * M;
        const b = h.batch();
        h.box(b, x, 0.38, z, sw.w * M, 0.76, sw.h * M, '#2a2230', null, '#3a3044');
        h.box(b, x, 0.03, z, sw.w * M + 0.2, 0.06, sw.h * M + 0.2, '#1c1622');
        h.mesh(b, true);
        const mat = std(sw.color, { emissive: sw.color, emissiveIntensity: 0.25, roughness: 0.4 });
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.2, 20), mat);
        btn.position.set(x, 0.86, z); h.add(btn);
        const badge = h.label(sw.label, { size: 0.62, color: '#1a1020', bg: sw.color }); h.put(badge, cx, cy, 1.5);
        badge.userData.sx = badge.scale.x; badge.userData.sy = badge.scale.y;
        const pool = h.glow(sw.color, 5.5, { opacity: 0.5 }); h.put(pool, cx, cy - 30);
        const use = h.label(document.body.classList.contains('has-touch') ? 'TAP A' : 'PRESS E', { size: 0.3, color: '#ffffff', bg: 'rgba(10,6,18,0.8)' });
        h.put(use, cx, sw.y + sw.h + 6, 0.4);            // a plate on the front of the stand, clear of the letter badge above
        S.switches.push({ sw, cx, cy, mat, btn, badge, pool, use });
      }

      // the way out, at the far east end of the corridor
      {
        const ex = EX.x + EX.w / 2, ey = EX.y + EX.h / 2, wx = (L.W - 60) * M, d = EX.h * M;
        const g = new THREE.Group(); g.position.set(wx - 0.08, 0, ey * M);
        const frameMat = std('#3d3548');
        const post = (z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 0.2), frameMat); m.position.set(0, 1.2, z); g.add(m); };
        post(-d / 2); post(d / 2);
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, d + 0.2), frameMat); top.position.set(0, 2.4, 0); g.add(top);
        S.exitMat = std('#2a2a34', { emissive: '#40ff80', emissiveIntensity: 0 });
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, d - 0.2), S.exitMat); door.position.set(0.02, 1.15, 0); g.add(door);
        h.add(g);
        S.exitGlow = h.glow('#64f08c', 8, { opacity: 0.5 }); h.put(S.exitGlow, ex, ey);
        S.exitLamp = h.lamp({ x: ex, y: ey, color: '#7affa0', power: 30, flicker: false, fixture: false });
        S.exitLocked = h.label('LOCKED', { size: 0.34, color: '#c8c8d4' }); h.put(S.exitLocked, ex + 20, ey, 2.2);
        S.exitOpen = h.label('EXIT \u25B6', { size: 0.56, color: '#d0ffd8', glow: '#30c060' }); h.put(S.exitOpen, ex, ey, 2.2);
      }

      for (const c of L.coins) { const o = h.item('coin'); h.put(o, c.x, c.y); if (h.fp) o.group.scale.setScalar(0.62); S.coins.push({ c, o }); }
      S.gem = h.item('gem', { color: '#6bd87a' }); h.put(S.gem, 2069, 549);
      S.earth = h.item('crystal', { color: '#7ac266' }); h.put(S.earth, 271, 551);
      if (h.fp) { S.gem.group.scale.setScalar(0.62); S.earth.group.scale.setScalar(0.62); }

      S.chester = h.char('chester', 1.5); S.chester.autoFace = false; S.chester.self = true;
      h.dark = 0.62; h.torch = 0.75;
      if (h.fp) fpMarkers(h, S);
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, M = h.M, TC = L.THISTLE;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const ease = (k) => 1 - Math.exp(-k * dt);
      const freed = !!st.thistleFreed;

      // Camera: follows Chester, but while Thistle is signalling it drifts over to her cell (as the flat game does)
      let fx = px, fy = py;
      if (st.showingPattern && !freed) { fx = S.tcx * 0.75 + px * 0.25; fy = 250 + (py - 250) * 0.15; }   // far enough north that her signal badge sits clear of the hint strip
      if (S.fx == null || Math.hypot(fx - S.fx, fy - S.fy) > 520) { S.fx = fx; S.fy = fy; }   // a big jump (restart, test jump): do not glide
      S.fx += (fx - S.fx) * ease(4); S.fy += (fy - S.fy) * ease(4);
      const fp = h.fp;
      if (fp) { h.focus(px, py); fpLook(h, p, st.scene === 'play'); } else h.focus(S.fx, S.fy);
      // first person: floating words only show when they are fairly close (they would otherwise show from one end of the corridor to the other)
      const near = (ax, ay, far) => !fp || Math.hypot(ax - px, ay - py) < far;

      h.put(S.chester, px, py);
      S.chester.face = (p.facing || 1) >= 0 ? 1 : -1;
      if (st.scene !== 'play') S.chester.moving = false;

      // which switch is lit: the one Thistle is showing, or the one Chester has just pressed
      const showing = !!(st.showingPattern && st.showPhase === 'on' && st.showIdx < st.pattern.length);
      const showId = showing ? st.pattern[st.showIdx] : -1;
      const pressId = st.lastSwitchFlashT > 0 ? st.lastSwitchFlashId : -1;

      // Thistle
      const comp = st.thistleCompanion;
      if (freed && comp) {
        // glide from where she stood in the cell to where the game puts her, so she does not pop forward when the bars drop
        if (S.tx == null) { S.tx = S.tcx; S.ty = S.tcy; }
        let gx = comp.x + comp.w / 2, gy = comp.y + comp.h / 2;
        // the game lets her catch right up with Chester; in 3D that would hide him, so she stops a step behind him
        if (fp) { if (Math.hypot(gx - px, gy - py) < 46) { gx = px - Math.cos(p.fpa || 0) * 46; gy = py - Math.sin(p.fpa || 0) * 46; } }
        else if (Math.hypot(gx - px, gy - py) < 40) { gx = px - ((p.facing || 1) >= 0 ? 1 : -1) * 40; gy = py - 4; }
        S.tx += (gx - S.tx) * ease(9); S.ty += (gy - S.ty) * ease(9);
        const cx = S.tx, cy = S.ty;
        h.put(S.thistle, cx, cy);
        S.thistle.auto = true;
        S.thistle.face = px >= cx ? 1 : -1;
        S.thistle.hover = 0;
        const heart = (comp.waveT || 0) % 6 < 1.4;
        S.heart.visible = heart;
        if (heart) S.heart.position.set(cx * M + 0.45, 1.95 + Math.sin(t * 5) * 0.05, cy * M);
      } else {
        h.put(S.thistle, S.tcx, S.tcy); S.tx = null;
        S.thistle.face = px >= S.tcx ? 1 : -1;
        S.thistle.hover = showing ? 0.1 : Math.abs(Math.sin(t * 2.1)) * 0.03;      // a little hop with each signal
        S.heart.visible = false;
      }
      S.thistle.visible = !freed || !!comp;
      S.tPool.visible = !freed; S.tArrow.visible = !freed && !showing;
      if (!freed) {
        S.tPool.material.opacity = 0.3 + 0.14 * Math.sin(t * 2);
        S.tArrow.position.set(S.tcx * M, (fp ? 2.2 : 2.6) + Math.sin(t * 3.6) * (fp ? 0.05 : 0.1), S.tcy * M);
      }
      // her signal badge
      S.sig.forEach((b, k) => { b.visible = showId === k; if (b.visible) { const sc = 1.0 + 0.08 * Math.sin(t * 14); b.scale.set(sc * b.userData.sx, sc * b.userData.sy, 1); } });
      S.sigGlow.visible = showing; S.sigPool.visible = showing; S.sigLamp.on = showing;
      if (showing) {
        const col = L.SWITCHES[showId].color;
        S.sigGlow.material.color.set(col); S.sigGlow.position.set(S.tcx * M, fp ? 2.2 : 3.0, S.tcy * M - 0.05);
        S.sigPool.material.color.set(col); S.sigLamp.color.set(col);
      }

      // her bars slide down into the floor when the lock opens
      S.barsY += ((freed ? -2.5 : 0) - S.barsY) * ease(3);
      S.bars.position.y = S.barsY; S.bars.visible = S.barsY > -2.45;
      S.locked.visible = !freed; S.open.visible = freed; S.cellSign.visible = !freed;
      if (fp) { const tn = near(S.tcx, TC.y2, 900); S.locked.visible = S.locked.visible && tn; S.open.visible = S.open.visible && tn; S.cellSign.visible = S.cellSign.visible && tn; for (const c of S.cells) c.sign.visible = near(c.sign.userData.at.x, c.sign.userData.at.y, 650); }
      S.pips.forEach((m, k) => m.material.color.set(freed || k < st.stage ? '#6bd87a' : (k === st.stage && !freed ? (Math.sin(t * 5) > 0 ? '#ffd84a' : '#8a6a2a') : '#3a2a4a')));

      // switches
      for (const r of S.switches) {
        const lit = showId === r.sw.id || pressId === r.sw.id;
        r.mat.emissiveIntensity = lit ? 1.5 : 0.22;
        r.btn.position.y = pressId === r.sw.id ? 0.8 : 0.86;
        r.pool.visible = lit; if (lit) r.pool.material.opacity = 0.55;
        const sc = lit ? 1.25 : 1; r.badge.scale.set(r.badge.userData.sx * sc, r.badge.userData.sy * sc, 1);
        const near = Math.hypot(px - r.cx, py - r.cy) < 60;
        r.use.visible = near && !freed && !st.showingPattern && st.pattern.length > 0;
      }

      // the way out
      S.exitMat.color.set(freed ? '#2c7a44' : '#2a2a34'); S.exitMat.emissiveIntensity = freed ? 0.6 + 0.25 * Math.sin(t * 4) : 0;
      S.exitGlow.visible = freed; S.exitLamp.on = freed; S.exitLocked.visible = !freed && near(L.EXIT.x, L.EXIT.y + 80, 900); S.exitOpen.visible = freed;
      if (freed) { S.exitGlow.material.opacity = 0.4 + 0.18 * Math.sin(t * 4); S.exitOpen.position.y = 2.2 + Math.sin(t * 4) * 0.07; }

      // a calm, cool room: no monsters here. It warms up a little once Thistle is out.
      const wantDark = freed ? 0.78 : 0.62;
      h.dark += (wantDark - h.dark) * ease(2);
      h.tint = freed ? 'rgba(255,220,120,0.04)' : 'rgba(40,60,140,0.07)';

      // coins, the hidden gem and the earth crystal
      for (const r of S.coins) r.o.group.visible = !r.c.got;
      let gemOn = false, earthOn = false;
      try {
        const gm = window._l5Gem;
        gemOn = !!gm && !gm.collected && !(window.HorridorsStory && window.HorridorsStory.hasGem('l5_badge'));
        const W = window.HorridorsWallet, er = window._l5Earth;
        earthOn = !!(W && W.hasGrabpack() && !W.hasElement('earth') && er && !er.collected);
      } catch (e) { /* leave them hidden */ }
      S.gem.group.visible = gemOn; S.earth.group.visible = earthOn;
      if (fp) fpMarkersTick(h, S, L, t);
    },
  };
  // ---------------------------------------------------------------
  // LEVEL 6: Socky Shok's Room (an old arcade: Socky throws zaps while Chester carries three plugs to the socket)
  // ---------------------------------------------------------------
  LV.l6 = {
    fp: true,        // can also be played through Chester's eyes
    hud: true,       // title, plug count, hearts, hint and speaker line are painted on the flat canvas, which stays on top
    key(L) { return L.state.run || 0; },
    build(h, L) {
      const THREE = h.THREE, M = h.M, A = L.ARENA, SK = L.SOCKET, st = L.state;
      const S = this.s = { coins: [], plugs: [], zaps: [], screens: [], bulbs: [], pulses: [], genLights: [], leds: [], off: 0, hitT: 0, fx: null, fy: null, tx: null, ty: null };
      const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0.1 }, o || {}));
      const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color, toneMapped: false }, o || {}));
      const midX = L.W / 2;
      const STAGE_Y = 80, STAGE_H = 0.35;                 // the strip between the back wall and where Chester can walk is a raised stage
      const stageZ = ((STAGE_Y + A.y1) / 2) * M;
      S.sockyX = st.socky.x + st.socky.w / 2; S.sockyY = st.socky.y + st.socky.h - 6;
      S.sockX = SK.x + SK.w / 2; S.sockY = SK.y + SK.h / 2;

      // The two big speakers block Chester in the game; they are built by hand below. The back wall is drawn thinner
      // so that a stage of arcade machines fits in front of it (Chester still stops at the same line).
      const isSpeaker = (o) => o.w === 60 && o.h === 60;
      const solids = [
        { x: 0, y: 0, w: L.W, h: STAGE_Y },
        { x: 0, y: A.y2, w: L.W, h: L.H - A.y2 },
        { x: 0, y: 0, w: A.x1, h: L.H },
        { x: A.x2, y: 0, w: L.W - A.x2, h: L.H },
      ];
      const stations = (st.plugs || []).map((p) => ({ x: p.homeX + p.w / 2, y: p.homeY + p.h / 2 }));
      // floor cables: from every plug station to Socky, and the fat red one from the main socket
      const cablePaths = stations.map((q, n) => {
        if (n === 2) return [[q.x, q.y], [q.x - 250, q.y - 40], [q.x - 260, S.sockyY + 60], [S.sockyX - 26, S.sockyY + 6]];
        const dir = q.x < midX ? 1 : -1;
        return [[q.x, q.y], [q.x + dir * 170, q.y + 130], [S.sockyX - dir * 280, S.sockyY + 110], [S.sockyX - dir * 30, S.sockyY + 4]];
      });
      const bez = (c, u) => {
        const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u;
        return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
      };
      S.cablePaths = cablePaths; S.bez = bez;
      const cableCol = ['#ffd84a', '#4ab8ff', '#7aff8a'];

      h.world({
        width: L.W, height: L.H, solids, voidCover: true, rim: 80, wallH: 3.3,
        seeds: [{ x: 200, y: 700 }],
        floors: [{ x: A.x1, y: STAGE_Y, w: A.x2 - A.x1, h: A.y2 - STAGE_Y, style: 'check', a: '#3b2658', b: '#2f1d49', size: 80 }],
        lamps: [],
        paint(g) {
          const rng = (() => { let a = 6061; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
          // arcade carpet: little bolts and stars scattered over the tiles
          for (let k = 0; k < 90; k++) {
            const x = A.x1 + 30 + rng() * (A.x2 - A.x1 - 60), y = A.y1 + 30 + rng() * (A.y2 - A.y1 - 60), r = 7 + rng() * 6;
            g.save(); g.translate(x, y); g.rotate(rng() * 6.28);
            g.fillStyle = ['rgba(111,224,197,0.16)', 'rgba(255,106,154,0.15)', 'rgba(255,216,74,0.14)'][k % 3];
            g.beginPath();
            if (k % 2) { g.moveTo(-r * 0.2, -r); g.lineTo(r * 0.5, -r * 0.1); g.lineTo(0, -r * 0.1); g.lineTo(r * 0.2, r); g.lineTo(-r * 0.5, r * 0.1); g.lineTo(0, r * 0.1); }
            else for (let i = 0; i < 10; i++) { const a2 = i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr); }
            g.closePath(); g.fill(); g.restore();
          }
          // a glowing line along the foot of the stage
          g.fillStyle = 'rgba(255,90,200,0.35)'; g.fillRect(A.x1, A.y1, A.x2 - A.x1, 6);
          // the cables on the floor
          const drawCable = (c, col, wide) => {
            g.lineCap = 'round'; g.lineJoin = 'round';
            g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = wide + 6; g.beginPath(); g.moveTo(c[0][0] + 3, c[0][1] + 4); g.bezierCurveTo(c[1][0] + 3, c[1][1] + 4, c[2][0] + 3, c[2][1] + 4, c[3][0] + 3, c[3][1] + 4); g.stroke();
            g.strokeStyle = '#17121c'; g.lineWidth = wide; g.beginPath(); g.moveTo(c[0][0], c[0][1]); g.bezierCurveTo(c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]); g.stroke();
            g.strokeStyle = col; g.globalAlpha = 0.8; g.lineWidth = wide * 0.55;          // a coloured rubber cable with a dark edge (a solid line: dashes made it look like a road)
            g.beginPath(); g.moveTo(c[0][0], c[0][1]); g.bezierCurveTo(c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]); g.stroke();
            g.strokeStyle = '#fff'; g.globalAlpha = 0.28; g.lineWidth = Math.max(1, wide * 0.14);
            g.beginPath(); g.moveTo(c[0][0] - 1, c[0][1] - 1); g.bezierCurveTo(c[1][0] - 1, c[1][1] - 1, c[2][0] - 1, c[2][1] - 1, c[3][0] - 1, c[3][1] - 1); g.stroke();
            g.globalAlpha = 1;
          };
          cablePaths.forEach((c, n) => drawCable(c, cableCol[n], 8));
          // the rug in the middle of the room (the cables run underneath it)
          const rx = midX - 180, ry = 380, rw = 360, rh = 220;
          g.fillStyle = '#6a2530'; g.fillRect(rx, ry, rw, rh);
          g.fillStyle = '#8a3040'; g.fillRect(rx + 14, ry + 14, rw - 28, rh - 28);
          g.strokeStyle = '#e0a860'; g.lineWidth = 4; g.strokeRect(rx + 8, ry + 8, rw - 16, rh - 16);
          g.fillStyle = '#e0a860';
          for (let i = 0; i < 9; i++) { const zx = rx + 30 + i * 38; g.beginPath(); g.moveTo(zx, ry + 30); g.lineTo(zx + 14, ry + 44); g.lineTo(zx + 28, ry + 30); g.lineTo(zx + 14, ry + 36); g.closePath(); g.fill(); g.beginPath(); g.moveTo(zx, ry + rh - 30); g.lineTo(zx + 14, ry + rh - 44); g.lineTo(zx + 28, ry + rh - 30); g.lineTo(zx + 14, ry + rh - 36); g.closePath(); g.fill(); }
          g.fillStyle = '#c9905a'; for (let i = 0; i < 24; i++) { g.fillRect(rx + 6 + i * 15, ry - 9, 4, 9); g.fillRect(rx + 6 + i * 15, ry + rh, 4, 9); }
          // the main cable, from the socket on the rug straight to Socky
          drawCable([[S.sockX, SK.y + 4], [S.sockX + 34, SK.y - 40], [S.sockyX - 30, S.sockyY + 70], [S.sockyX, S.sockyY + 8]], '#ff5a6a', 11);
          // a striped plate under every plug station
          for (const q of stations) {
            g.save(); g.translate(q.x, q.y);
            g.fillStyle = '#221a2c'; g.fillRect(-46, -46, 92, 92);
            g.save(); g.beginPath(); g.rect(-46, -46, 92, 92); g.clip();
            g.strokeStyle = 'rgba(255,216,74,0.75)'; g.lineWidth = 9;
            for (let k = -8; k < 9; k++) { g.beginPath(); g.moveTo(k * 26 - 60, 60); g.lineTo(k * 26 + 60, -60); g.stroke(); }
            g.restore();
            g.fillStyle = '#2c2436'; g.fillRect(-32, -32, 64, 64);
            g.strokeStyle = '#ffd84a'; g.lineWidth = 3; g.strokeRect(-32, -32, 64, 64);
            g.restore();
          }
          // a few stray socks on the floor
          const sockAt = (x, y, rot, col, band) => {
            g.save(); g.translate(x, y); g.rotate(rot); g.scale(0.62, 0.62); g.fillStyle = col;
            g.beginPath(); g.moveTo(-7, -20); g.lineTo(7, -20); g.lineTo(7, 4); g.quadraticCurveTo(24, 6, 22, 16); g.quadraticCurveTo(10, 24, -7, 16); g.closePath(); g.fill();
            g.fillStyle = band; g.fillRect(-7, -20, 14, 6); g.restore();
          };
          sockAt(330, 430, 0.5, '#e0557a', '#fff'); sockAt(1210, 520, -0.9, '#4cb9d6', '#ffe07a'); sockAt(470, 660, 2.2, '#ffd84a', '#e0557a');
          sockAt(1090, 700, 1.1, '#7aff8a', '#fff'); sockAt(1330, 360, -0.3, '#b48cff', '#fff'); sockAt(250, 560, -1.6, '#ff9a4a', '#fff');
        },
      });

      // ---------- the stage and everything on it ----------
      const b = h.batch();
      const x1m = A.x1 * M, x2m = A.x2 * M, wm = x2m - x1m, cxm = (x1m + x2m) / 2;
      h.box(b, cxm, STAGE_H / 2, stageZ, wm, STAGE_H, (A.y1 - STAGE_Y) * M, '#2a1c3a', null, '#3d2b55');
      const edgeMat = basic('#ff5ac8'); S.edgeMat = edgeMat;
      { const e = new THREE.Mesh(new THREE.BoxGeometry(wm, 0.07, 0.05), edgeMat); e.position.set(cxm, STAGE_H - 0.02, A.y1 * M + 0.02); h.add(e); }

      // screen pictures for the machines
      const scr = (paint) => canvasTexture(THREE, 128, 96, (c, w, hh) => { c.fillStyle = '#05060f'; c.fillRect(0, 0, w, hh); paint(c, w, hh); });
      const SCREENS = [
        scr((c) => { c.fillStyle = '#ffe14a'; c.beginPath(); c.moveTo(70, 8); c.lineTo(40, 50); c.lineTo(60, 50); c.lineTo(48, 88); c.lineTo(92, 40); c.lineTo(70, 40); c.lineTo(84, 8); c.closePath(); c.fill(); c.fillStyle = '#6fe0c5'; c.font = 'bold 18px Arial'; c.fillText('ZAP', 6, 24); }),
        scr((c) => { c.fillStyle = '#7aff8a'; for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) { c.fillRect(14 + q * 18, 12 + r * 16, 11, 8); c.fillRect(11 + q * 18, 16 + r * 16, 17, 3); } c.fillStyle = '#fff'; c.fillRect(58, 82, 14, 6); c.fillRect(64, 60, 2, 10); }),
        scr((c) => { c.fillStyle = '#fff'; c.fillRect(10, 30, 6, 30); c.fillRect(112, 44, 6, 30); c.fillRect(70, 40, 7, 7); c.setLineDash([6, 6]); c.strokeStyle = '#888'; c.beginPath(); c.moveTo(64, 0); c.lineTo(64, 96); c.stroke(); c.setLineDash([]); c.font = 'bold 16px Arial'; c.fillText('3', 44, 18); c.fillText('1', 76, 18); }),
        scr((c) => { c.strokeStyle = '#4a6aff'; c.lineWidth = 4; c.strokeRect(8, 8, 112, 80); c.strokeRect(30, 30, 30, 18); c.strokeRect(74, 52, 26, 18); c.fillStyle = '#ffe14a'; c.beginPath(); c.moveTo(22, 64); c.arc(22, 64, 9, 0.5, 5.8); c.closePath(); c.fill(); c.fillStyle = '#ffd0d0'; for (let q = 0; q < 6; q++) c.fillRect(40 + q * 12, 62, 4, 4); }),
        scr((c) => { c.fillStyle = '#e0557a'; c.beginPath(); c.moveTo(50, 12); c.lineTo(74, 12); c.lineTo(74, 52); c.quadraticCurveTo(100, 56, 98, 74); c.quadraticCurveTo(76, 88, 50, 74); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(50, 12, 24, 9); c.fillStyle = '#6fe0c5'; c.font = 'bold 14px Arial'; c.fillText('SOCK', 4, 90); }),
      ];
      const mq = (txt, col) => canvasTexture(THREE, 256, 64, (c, w, hh) => { c.fillStyle = '#12081e'; c.fillRect(0, 0, w, hh); c.fillStyle = col; c.font = 'bold 38px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = col; c.shadowBlur = 12; c.fillText(txt, w / 2, hh / 2 + 2); });
      const NAMES = [['ZAP ATTACK', '#ffe14a'], ['SOCK HOP', '#ff7ab0'], ['PLUG RUN', '#6fe0c5'], ['BOLT', '#9ab8ff'], ['STATIC', '#b48cff'], ['SHOK!', '#ff9a4a']];
      const MARQ = NAMES.map((n) => mq(n[0], n[1]));
      const BODY = ['#c8372e', '#3a6fd0', '#e0a020', '#3fae6a', '#8a4fd0', '#e05a9a'];
      const cz = 104 * M, y0 = STAGE_H;
      const arcade = (xpx, n) => {
        const x = xpx * M, col = BODY[n % BODY.length], dark = h.shade(col, 0.55);
        h.box(b, x, y0 + 0.925, cz, 0.86, 1.85, 0.9, col, null, h.shade(col, 1.2));
        h.box(b, x - 0.45, y0 + 0.95, cz + 0.06, 0.06, 1.9, 1.0, dark); h.box(b, x + 0.45, y0 + 0.95, cz + 0.06, 0.06, 1.9, 1.0, dark);
        h.box(b, x, y0 + 0.92, cz + 0.58, 0.86, 0.1, 0.34, '#1c1622', null, '#2c2436');          // control panel
        h.cyl(b, x - 0.2, y0 + 1.04, cz + 0.6, 0.02, 0.02, 0.14, '#d8dde2', 6); h.ball(b, x - 0.2, y0 + 1.13, cz + 0.6, 0.05, '#ff4a5a');
        h.cyl(b, x + 0.08, y0 + 0.99, cz + 0.62, 0.045, 0.045, 0.04, '#ffd84a', 8); h.cyl(b, x + 0.22, y0 + 0.99, cz + 0.58, 0.045, 0.045, 0.04, '#4ab8ff', 8);
        h.box(b, x, y0 + 0.4, cz + 0.46, 0.3, 0.36, 0.03, '#1c1622');                             // coin door
        const sm = basic('#ffffff', { map: SCREENS[n % SCREENS.length] });
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.5), sm); sc.position.set(x, y0 + 1.36, cz + 0.462); sc.rotation.x = -0.12; h.add(sc);
        const mm = basic('#ffffff', { map: MARQ[n % MARQ.length] });
        const mk = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), mm); mk.position.set(x, y0 + 1.73, cz + 0.462); h.add(mk);
        S.screens.push({ m: sm, seed: n * 1.7, k: 1 }, { m: mm, seed: n * 2.3 + 1, k: 0.4 });
      };
      const stack = (xpx) => {                 // a tall stack of loudspeakers
        const x = xpx * M;
        h.box(b, x, y0 + 1.0, cz, 1.05, 2.0, 0.95, '#1d1824', null, '#2b2434');
        for (const yy of [0.5, 1.45]) {
          const ring = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), basic('#0a070e')); ring.position.set(x, y0 + yy, cz + 0.48); h.add(ring);
          const cone = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), std('#3a3346', { roughness: 0.9 })); cone.position.set(x, y0 + yy, cz + 0.485); h.add(cone);
          const cap = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), basic('#15101c')); cap.position.set(x, y0 + yy, cz + 0.49); h.add(cap);
        }
      };
      const claw = (xpx) => {                  // a claw machine full of socks
        const x = xpx * M;
        h.box(b, x, y0 + 0.4, cz, 1.0, 0.8, 0.9, '#d0407a', null, '#e86a9a');
        h.box(b, x, y0 + 1.86, cz, 1.0, 0.16, 0.9, '#d0407a', null, '#e86a9a');
        for (const sx of [-0.47, 0.47]) for (const sz of [-0.42, 0.42]) h.box(b, x + sx, y0 + 1.3, cz + sz, 0.06, 1.0, 0.06, '#f2c230');
        const cols = ['#e0557a', '#4cb9d6', '#ffd84a', '#7aff8a', '#b48cff', '#ff9a4a', '#ffffff'];
        for (let k = 0; k < 14; k++) h.box(b, x - 0.34 + (k % 5) * 0.17, y0 + 0.86 + Math.floor(k / 5) * 0.1, cz - 0.2 + ((k * 7) % 5) * 0.11, 0.16, 0.1, 0.24, cols[k % cols.length], [0, (k * 1.3) % 3.1, 0]);
        h.cyl(b, x + 0.1, y0 + 1.6, cz, 0.015, 0.015, 0.4, '#d8dde2', 5); h.box(b, x + 0.1, y0 + 1.36, cz, 0.16, 0.08, 0.16, '#d8dde2');
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.8), new THREE.MeshStandardMaterial({ color: '#9adfff', transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false }));
        glass.position.set(x, y0 + 1.3, cz); h.add(glass);
        h.box(b, x, y0 + 0.5, cz + 0.46, 0.34, 0.24, 0.03, '#1c1622');
      };
      // left half of the stage, then the same in mirror on the right; the middle is kept for Socky's generator
      const row = ['stack', 'a', 'a', 'claw', 'a', 'a', 'a', 'stack'];
      let n = 0;
      row.forEach((kind, k) => {
        const lx = 132 + k * 66, rx = L.W - lx;
        for (const xpx of [lx, rx]) {
          if (kind === 'a') arcade(xpx, n++); else if (kind === 'claw') claw(xpx); else stack(xpx);
        }
      });

      // Socky's generator, centre stage: three big lamps (one for each plug still feeding him) and two coil towers
      {
        const gx = midX * M;
        h.box(b, gx, y0 + 0.75, cz - 0.05, 4.2, 1.5, 1.0, '#3a3f4a', null, '#4c5260');
        h.box(b, gx, y0 + 0.75, cz + 0.47, 3.9, 1.2, 0.04, '#2c3038');
        h.box(b, gx, y0 + 1.56, cz - 0.05, 4.4, 0.12, 1.1, '#f2c230', null, '#ffd84a');
        for (const sx of [-1.75, 1.75]) {
          h.cyl(b, gx + sx, y0 + 1.95, cz - 0.05, 0.16, 0.2, 0.7, '#8a6a3a', 10);
          for (let k = 0; k < 4; k++) h.cyl(b, gx + sx, y0 + 1.7 + k * 0.16, cz - 0.05, 0.23, 0.23, 0.05, '#c9905a', 10);
        }
        S.coilMat = basic('#bff0ff');
        for (const sx of [-1.75, 1.75]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), S.coilMat); m.position.set(gx + sx, y0 + 2.42, cz - 0.05); h.add(m); }
        S.coilGlow = [-1.75, 1.75].map((sx) => { const g2 = h.glow('#8ae0ff', 1.6, { sprite: true, opacity: 0.7 }); g2.position.set(gx + sx, y0 + 2.42, cz - 0.05); return g2; });
        for (let k = 0; k < 3; k++) {
          const mat = basic(cableCol[k]);
          const m = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), mat); m.position.set(gx + (k - 1) * 0.95, y0 + 0.9, cz + 0.5); h.add(m);
          const rim = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.37, 20), basic('#15101c')); rim.position.copy(m.position); rim.position.z += 0.002; h.add(rim);
          S.genLights.push({ mat, on: new THREE.Color(cableCol[k]), off: new THREE.Color('#2a2630') });
        }
        const plate = canvasTexture(THREE, 256, 64, (c, w, hh) => { c.fillStyle = '#ffd84a'; c.fillRect(0, 0, w, hh); c.fillStyle = '#17121c'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SOCKY POWER', w / 2, hh / 2 + 2); c.lineWidth = 5; c.strokeStyle = '#17121c'; c.strokeRect(4, 4, w - 8, hh - 8); });
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), basic('#ffffff', { map: plate })); pm.position.set(gx, y0 + 0.33, cz + 0.5); h.add(pm);
        // cables hanging from the generator down to Socky's back
        const cc = ['#1a1420', '#b83a48', '#1a1420', '#2e6fa8', '#1a1420', '#c9a030'];
        cc.forEach((col, k) => {
          const sx = (k - 2.5) * 0.42, ex = (k - 2.5) * 0.07;
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(gx + sx, y0 + 1.6, cz + 0.3), new THREE.Vector3(gx + sx * 0.8, y0 + 1.2, cz + 1.3),
            new THREE.Vector3(gx + sx * 0.45, 0.75 + (k % 2) * 0.12, S.sockyY * M - 1.7), new THREE.Vector3(gx + ex, 1.15, S.sockyY * M - 0.12)]);
          const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.035, 5), std(col, { roughness: 0.5 })); h.add(tube);
        });
      }
      h.mesh(b, true);

      // ---------- the back wall: a neon sign, a washing line of socks, and coloured bulbs ----------
      const wallZ = STAGE_Y * M + 0.03;
      {
        const tex = canvasTexture(THREE, 1024, 192, (c, w, hh) => {
          c.clearRect(0, 0, w, hh);
          c.font = 'bold 120px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
          c.shadowColor = '#ff5ac8'; c.shadowBlur = 34; c.strokeStyle = '#ff5ac8'; c.lineWidth = 16; c.strokeText('SOCKY SHOK', w / 2, hh / 2 + 6);
          c.shadowColor = '#6ff0ff'; c.shadowBlur = 18; c.fillStyle = '#eaffff'; c.fillText('SOCKY SHOK', w / 2, hh / 2 + 6);
          c.shadowBlur = 16; c.shadowColor = '#ffe14a'; c.fillStyle = '#ffe14a';
          for (const bx of [70, w - 70]) { c.beginPath(); c.moveTo(bx + 14, 26); c.lineTo(bx - 26, 104); c.lineTo(bx - 2, 104); c.lineTo(bx - 18, 168); c.lineTo(bx + 30, 84); c.lineTo(bx + 4, 84); c.lineTo(bx + 26, 26); c.closePath(); c.fill(); }
        });
        S.signMat = basic('#ffffff', { map: tex, transparent: true });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), S.signMat); m.position.set(midX * M, 2.72, wallZ); h.add(m);
        const tex2 = canvasTexture(THREE, 512, 128, (c, w, hh) => {
          c.clearRect(0, 0, w, hh);
          c.strokeStyle = '#e8e0d0'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(w / 2, 34, w, 14); c.stroke();
          const cols = ['#e0557a', '#4cb9d6', '#ffd84a', '#7aff8a', '#b48cff', '#ff9a4a'];
          for (let k = 0; k < 6; k++) {
            const x = 44 + k * 85, y = 14 + 20 * (1 - Math.pow((x - w / 2) / (w / 2), 2));
            c.save(); c.translate(x, y); c.rotate((k % 2 ? 1 : -1) * 0.08);
            c.fillStyle = cols[k]; c.beginPath(); c.moveTo(-13, 0); c.lineTo(13, 0); c.lineTo(13, 46); c.quadraticCurveTo(44, 50, 42, 70); c.quadraticCurveTo(20, 86, -13, 72); c.closePath(); c.fill();
            c.fillStyle = '#ffffff'; c.fillRect(-13, 0, 26, 11); c.fillStyle = '#8a6a3a'; c.fillRect(-3, -8, 6, 14); c.restore();
          }
        });
        tex2.wrapS = THREE.RepeatWrapping; tex2.repeat.set(3, 1);
        const lineMat = new THREE.MeshBasicMaterial({ map: tex2, transparent: true, alphaTest: 0.3, toneMapped: false, color: '#b8a8c8' });
        for (const side of [-1, 1]) {
          const w = 12.6, m2 = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.05), lineMat);
          m2.position.set(midX * M + side * (3.5 + w / 2), 2.62, wallZ); h.add(m2);
        }
        // coloured bulbs along the top of the back wall and both side walls; they chase along in turn
        const bulbCols = ['#ff5a6a', '#ffd84a', '#6fe0c5', '#b48cff'];
        const spots = [];
        for (let x = A.x1 + 16; x <= A.x2 - 16; x += 26) spots.push([x * M, 3.22 - 0.1 * Math.abs(Math.sin((x - A.x1) / 104 * Math.PI)), wallZ + 0.03]);
        for (let y = STAGE_Y + 30; y <= A.y2 - 20; y += 26) { const sag = 0.1 * Math.abs(Math.sin((y - STAGE_Y) / 104 * Math.PI)); spots.push([A.x1 * M + 0.06, 3.22 - sag, y * M], [A.x2 * M - 0.06, 3.22 - sag, y * M]); }
        const geo = new THREE.SphereGeometry(0.075, 8, 6), dummy = new THREE.Object3D();
        bulbCols.forEach((col, ci) => {
          const mine = spots.filter((_, k) => k % bulbCols.length === ci);
          const mat = basic(col), im = new THREE.InstancedMesh(geo, mat, mine.length);
          mine.forEach((q, k) => { dummy.position.set(q[0], q[1], q[2]); dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix); });
          im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; h.add(im);
          S.bulbs.push({ mat, on: new THREE.Color(col) });
        });
        // neon tubes standing against the side walls
        S.neonA = basic('#6ff0ff'); S.neonB = basic('#ff5ac8');
        for (let k = 0; k < 4; k++) for (const side of [0, 1]) {
          const m3 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.3, 0.07), (k + side) % 2 ? S.neonA : S.neonB);
          m3.position.set(side ? A.x2 * M - 0.06 : A.x1 * M + 0.06, 1.35, (A.y1 + 90 + k * 160) * M); h.add(m3);
        }
      }

      // ---------- the two big floor speakers by the front wall (these do block Chester) ----------
      {
        const sb = h.batch();
        for (const o of L.obstacles.filter(isSpeaker)) {
          const x = (o.x + o.w / 2) * M, z = (o.y + o.h / 2) * M;
          h.box(sb, x, 0.8, z, o.w * M, 1.6, o.h * M, '#1d1824', null, '#2b2434');
          h.box(sb, x, 1.63, z + 0.42, o.w * M * 0.5, 0.06, 0.1, '#4a4258');          // carry handle
          for (const q of [-0.3, 0.3]) h.cyl(sb, x + q, 1.62, z, 0.2, 0.2, 0.04, '#0d0912', 14, '#3a3346');        // two round grilles on top
        }
        h.mesh(sb, true);
      }

      // ---------- lights ----------
      S.lamps = [];
      const L2 = (x, y, color, power, flicker) => { const l = h.lamp({ x, y, color, power, flicker: !!flicker, fixture: false }); S.lamps.push({ l, base: power, col: new THREE.Color(color) }); return l; };
      L2(300, 230, '#6ff0ff', 20); L2(560, 230, '#ff5ac8', 18); L2(1040, 230, '#ff5ac8', 18); L2(1300, 230, '#6ff0ff', 20);
      L2(260, 620, '#b48cff', 16); L2(1340, 620, '#b48cff', 16); L2(midX, 520, '#ffb070', 16);
      S.sockyLamp = L2(S.sockyX, S.sockyY + 40, '#9ad8ff', 30, true);

      // ---------- Socky ----------
      S.socky = h.char('sockyshok', 2.2, '#8ae0ff'); S.socky.auto = false;
      S.ring = h.glow('#ff4a5a', 4.2, { opacity: 0 }); h.put(S.ring, S.sockyX, S.sockyY);
      S.charge = h.glow('#bff0ff', 1.2, { sprite: true, opacity: 0 });
      S.sockyTag = h.label('SOCKY SHOK', { size: 0.4, color: '#bff0ff', glow: '#2090ff' });
      S.zzz = h.label('z z z', { size: 0.5, color: '#c8d0e0' }); S.zzz.visible = false;

      // ---------- the three plug stations ----------
      const plugModel = () => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.24), std('#ffd84a', { emissive: '#a07000', emissiveIntensity: 0.5, roughness: 0.45 })); g.add(body);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.2), std('#e0a020')); grip.position.y = 0.3; g.add(grip);
        for (const sx of [-0.11, 0.11]) { const pr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.1), std('#e8eef2', { metalness: 0.7, roughness: 0.3 })); pr.position.set(sx, -0.34, 0); g.add(pr); }
        const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 8), std('#17121c')); tail.position.y = 0.5; g.add(tail);
        g.scale.setScalar(1.35); h.add(g); return g;
      };
      const touch = document.body.classList.contains('has-touch');
      stations.forEach((q, k) => {
        const model = plugModel();
        const glow = h.glow('#ffd84a', 1.5, { sprite: true, opacity: 0.55 });
        const pool = h.glow('#ffd84a', 4.2, { opacity: 0.5 }); h.put(pool, q.x, q.y);
        const arrow = h.label('\u25BC PLUG', { size: 0.4, color: '#ffe07a', glow: '#ffb020' });
        const use = h.label(touch ? 'TAP A' : 'PRESS E', { size: 0.32, color: '#ffffff', bg: 'rgba(10,6,18,0.82)' });
        const lamp = h.lamp({ x: q.x, y: q.y, color: '#ffd84a', power: 14, flicker: false, fixture: false });
        const pulse = h.glow(cableCol[k], 1.1, { opacity: 0.9 });
        S.plugs.push({ q, model, glow, pool, arrow, use, lamp, pulse, lift: 0, k });
      });
      S.carried = plugModel(); S.carried.visible = false;

      // ---------- the socket on the rug ----------
      {
        const sb = h.batch(), x = S.sockX * M, z = S.sockY * M, w = SK.w * M, d = SK.h * M;
        h.box(sb, x, 0.05, z, w + 0.3, 0.1, d + 0.3, '#2a2230', null, '#3a3044');
        h.box(sb, x, 0.11, z, w, 0.06, d, '#e8e0d0', null, '#f4eee0');
        for (let k = 0; k < 3; k++) for (const sx of [-0.1, 0.1]) h.box(sb, x + (k - 1) * 0.5 + sx, 0.145, z + 0.22, 0.06, 0.02, 0.2, '#17121c');
        h.mesh(sb, true);
        for (let k = 0; k < 3; k++) {
          const mat = basic('#2a2630'); const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.1), mat); m.position.set(x + (k - 1) * 0.5, 0.16, z - 0.32); h.add(m);
          S.leds.push(mat);
        }
        // the main plug: big and red, with its cable running off to Socky
        const g = new THREE.Group();
        S.mainMat = std('#c8303a', { emissive: '#ff2030', emissiveIntensity: 0.15, roughness: 0.45 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.36), S.mainMat); body.position.y = 0.25; g.add(body);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.26), std('#8a1a22')); grip.position.y = 0.58; g.add(grip);
        g.position.set(x, 0.14, z - 0.02); h.add(g); S.main = g;
        S.mainGlow = h.glow('#ff4a5a', 2.2, { sprite: true, opacity: 0 }); S.mainGlow.position.set(x, 0.6, z);
        S.sockPool = h.glow('#7aff8a', 5.5, { opacity: 0 }); h.put(S.sockPool, S.sockX, S.sockY);
        S.sockArrow = h.label('\u25BC SOCKET', { size: 0.44, color: '#b8ffc4', glow: '#30c060' });
        S.mainArrow = h.label('\u25BC PULL THE MAIN PLUG', { size: 0.46, color: '#ffd0d0', glow: '#ff3040' });
        S.sockUse = h.label(touch ? 'TAP A' : 'PRESS E', { size: 0.32, color: '#ffffff', bg: 'rgba(10,6,18,0.82)' });
      }

      // ---------- zaps: a small pool of glowing balls ----------
      for (let k = 0; k < 10; k++) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), basic('#eaffff')); h.add(ball);
        const glow = h.glow('#4ab8ff', 1.5, { sprite: true, opacity: 0.85 });
        const pool = h.glow('#4ab8ff', 2.6, { opacity: 0.6 });
        ball.visible = glow.visible = pool.visible = false;
        S.zaps.push({ ball, glow, pool });
      }

      for (const c of L.coins) { const o = h.item('coin'); h.put(o, c.x, c.y); S.coins.push({ c, o }); }

      S.thistle = h.char('thistle', 1.55, '#ffe07a');
      S.chester = h.char('chester', 1.5); S.chester.autoFace = false; S.chester.self = true;
      h.dark = 0.6; h.torch = 0.8;
      if (h.fp) { fpMarkers(h, S); for (const r of S.coins) r.o.group.scale.setScalar(0.62); }
      h.camScale = 1.28;                     // a big open arena: stand further back so Socky and his zaps stay in view
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, M = h.M, so = st.socky;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const ease = (k) => 1 - Math.exp(-k * dt);
      const dead = !!so.defeated, live = !dead;
      const plugged = st.pluggedCount || 0, carrying = p.carrying || null;

      // camera: on Chester
      if (S.fx == null || Math.hypot(px - S.fx, py - S.fy) > 520) { S.fx = px; S.fy = py; }
      S.fx += (px - S.fx) * ease(6); S.fy += (py - S.fy) * ease(6);
      const fp = h.fp;
      if (fp) { h.focus(px, py); fpLook(h, p, st.scene === 'play'); }
      else h.focus(S.fx, Math.min(S.fy, 640));          // near the front wall the camera stops following, so Socky stays in the picture

      // Chester (he blinks for a moment after a shock)
      h.put(S.chester, px, py);
      S.chester.face = (p.facing || 1) >= 0 ? 1 : -1;
      S.chester.alpha = st.hitCd > 0 && Math.sin(t * 30) > 0 ? 0.4 : 1;
      if (st.scene !== 'play') S.chester.moving = false;
      if (st.hitCd > 1.15 && S.hitT <= 0) { h.shake(0.3); S.hitT = 0.4; }
      if (S.hitT > 0) S.hitT -= dt;

      // Thistle keeps close, but stops a step behind Chester so she never hides him
      {
        const th = L.thistle; let gx = th.x + th.w / 2, gy = th.y + th.h / 2;
        if (fp) { if (Math.hypot(gx - px, gy - py) < 46) { gx = px - Math.cos(p.fpa || 0) * 46; gy = py - Math.sin(p.fpa || 0) * 46; } }
        else if (Math.hypot(gx - px, gy - py) < 40) { gx = px - ((p.facing || 1) >= 0 ? 1 : -1) * 40; gy = py - 4; }
        if (S.tx == null || Math.hypot(gx - S.tx, gy - S.ty) > 400) { S.tx = gx; S.ty = gy; }
        S.tx += (gx - S.tx) * ease(9); S.ty += (gy - S.ty) * ease(9);
        h.put(S.thistle, S.tx, S.ty);
      }

      // the power-down: 0 while Socky is running, easing to 1 once he is unplugged
      S.off += ((dead ? 1 : 0) - S.off) * ease(1.6);
      const on = 1 - S.off;

      // Socky
      const jit = so.shake > 0 ? 6 : 0;
      h.put(S.socky, S.sockyX + (Math.random() - 0.5) * jit, S.sockyY);
      S.socky.face = px >= S.sockyX ? 1 : -1;
      S.socky.hover = live ? 0.1 + Math.sin(t * 2.6) * 0.07 : 0;
      S.socky.lean = dead ? 0.22 * S.off : (so.shake > 0 ? Math.sin(t * 40) * 0.08 : 0);
      S.socky.squash = 1 - 0.12 * S.off;
      S.socky.tint = (1 - 0.6 * S.off) * (so.shake > 0 ? 1.3 : 1);
      S.socky.moving = false;
      const firing = live && st.scene === 'play' && so.zapCd < 0.45;
      S.charge.material.opacity += ((firing ? 0.95 : 0) - S.charge.material.opacity) * ease(14);
      S.charge.position.set(S.sockyX * M + S.socky.face * 0.55, 1.35 + S.socky.hover, S.sockyY * M + 0.1);
      const cs = 0.8 + (firing ? (0.45 - so.zapCd) * 3 : 0); S.charge.scale.set(cs, cs, 1);
      S.ring.material.opacity = live ? (0.12 + plugged * 0.14) * (0.75 + 0.25 * Math.sin(t * 7)) : 0;
      S.sockyTag.visible = live; S.sockyTag.position.set(S.sockyX * M, 2.75 + S.socky.hover, S.sockyY * M);
      S.zzz.visible = S.off > 0.6; S.zzz.position.set(S.sockyX * M + 0.7, 2.3 + Math.sin(t * 1.6) * 0.1, S.sockyY * M);

      // plugs
      let nearest = null, nd = 1e9;
      for (const r of S.plugs) {
        const pl = st.plugs[r.k]; if (!pl) continue;
        const here = !pl.collected && carrying !== pl;
        const d = Math.hypot(px - r.q.x, py - r.q.y);
        if (here && d < nd) { nd = d; nearest = r; }
        r.lift += (((here && d < 80) ? 1 : 0) - r.lift) * ease(8);
        r.model.visible = here; r.glow.visible = here; r.pool.visible = here; r.lamp.on = here;
        const y = 0.85 + r.lift * (fp ? 0.3 : 1.25) + Math.sin(t * 3.2 + r.k) * 0.07;          // (first person: it only lifts a little, so it stays in front of Chester's eyes)
        r.model.position.set(r.q.x * M, y, r.q.y * M); r.model.rotation.y = Math.sin(t * 1.4 + r.k) * 0.5;
        r.glow.position.set(r.q.x * M, y, r.q.y * M); r.glow.material.opacity = 0.55 * (1 - 0.55 * r.lift);          // the glow fades as the plug lifts, so the plug itself stays easy to see
        r.pool.material.opacity = 0.35 + 0.15 * Math.sin(t * 4 + r.k);
        r.arrow.visible = false; r.use.visible = false;
        // the little light running along its cable to Socky: only while this plug is still feeding him
        r.pulse.visible = here && live;
        if (r.pulse.visible) { const u = (t * 0.45 + r.k * 0.33) % 1, q = S.bez(S.cablePaths[r.k], u); h.put(r.pulse, q[0], q[1]); r.pulse.material.opacity = 0.9 * Math.sin(u * Math.PI); }
      }
      const wantPlug = live && !carrying && plugged < 3 && st.scene === 'play';
      if (wantPlug && nearest) {
        const r = nearest, y = r.model.position.y;
        if (nd < 46) { r.use.visible = true; r.use.position.set(r.q.x * M, y + 0.62, r.q.y * M); }
        else { r.arrow.visible = true; r.arrow.position.set(r.q.x * M, y + 0.75 + Math.sin(t * 3.6) * 0.08, r.q.y * M); }
      }
      // every plug shows its arrow when Chester is far from all of them, so he can see where to go
      if (wantPlug) for (const r of S.plugs) if (r !== nearest && r.model.visible) { r.arrow.visible = true; r.arrow.position.set(r.q.x * M, r.model.position.y + 0.75 + Math.sin(t * 3.6 + r.k) * 0.08, r.q.y * M); }
      S.carried.visible = !!carrying && live;
      if (S.carried.visible) {
        if (fp) {          // first person: the plug is held out in front, low and to the right
          const a = p.fpa || 0, fx = px + Math.cos(a) * 46 - Math.sin(a) * 20, fy = py + Math.sin(a) * 46 + Math.cos(a) * 20;
          S.carried.position.set(fx * M, 0.86 + Math.sin(t * 6) * 0.015, fy * M); S.carried.rotation.y = -a + 0.5; S.carried.scale.setScalar(0.5);
        } else { S.carried.position.set(px * M, 2.3 + Math.sin(t * 6) * 0.04, py * M); S.carried.rotation.y = Math.sin(t * 2) * 0.3; S.carried.scale.setScalar(1); }
      }

      // the socket and the main plug
      const nearSock = Math.abs(px - S.sockX) < L.SOCKET.w / 2 + 22 && Math.abs(py - S.sockY) < L.SOCKET.h / 2 + 26;
      S.leds.forEach((m, k) => m.color.set(k < plugged ? '#7aff8a' : '#2a2630'));
      const finalStep = live && plugged >= 3;
      S.sockPool.material.opacity = live && (carrying || finalStep) ? 0.35 + 0.2 * Math.sin(t * 5) : 0;
      S.sockPool.material.color.set(finalStep ? '#ff4a5a' : '#7aff8a');
      const sx = S.sockX * M, sz = S.sockY * M;
      S.sockArrow.visible = live && !!carrying && !nearSock; S.sockArrow.position.set(sx, 1.5 + Math.sin(t * 3.6) * 0.08, sz);
      S.mainArrow.visible = finalStep && !nearSock; S.mainArrow.position.set(sx, 1.6 + Math.sin(t * 4.5) * 0.1, sz);
      S.sockUse.visible = live && nearSock && (!!carrying || finalStep) && st.scene === 'play'; S.sockUse.position.set(sx, 1.25, sz + 0.5);
      S.mainMat.emissiveIntensity = finalStep ? 0.9 + 0.5 * Math.sin(t * 8) : 0.15 * on;
      S.mainGlow.material.opacity = finalStep ? 0.5 + 0.3 * Math.sin(t * 8) : 0;
      S.main.position.y = 0.14 + (finalStep ? Math.abs(Math.sin(t * 5)) * 0.08 : 0) + S.off * 0.55;
      S.main.rotation.z = S.off * 0.9;

      // zaps
      const zs = L.zaps;
      for (let k = 0; k < S.zaps.length; k++) {
        const o = S.zaps[k], z = zs[k], vis = !!z;
        o.ball.visible = o.glow.visible = o.pool.visible = vis;
        if (!vis) continue;
        const y = 0.75 + Math.sin(t * 20 + k) * 0.05;
        o.ball.position.set(z.x * M, y, z.y * M); o.glow.position.set(z.x * M, y, z.y * M);
        const sc = 1.3 + 0.35 * Math.sin(t * 26 + k * 2); o.glow.scale.set(sc, sc, 1);
        h.put(o.pool, z.x, z.y);
      }
      if (so.shake > 1.0) h.shake(0.22);            // the jolt when a plug goes into the socket

      // the room's power: screens flicker, bulbs chase, and everything dies down when Socky is unplugged
      for (const r of S.screens) { const f = 0.82 + 0.18 * Math.sin(t * (5 + r.seed % 3) + r.seed * 4) * r.k; r.m.color.setScalar(Math.max(0.05, f * on)); }
      S.bulbs.forEach((r, k) => { const lit = dead ? 0.55 : (Math.floor(t * 3) % S.bulbs.length === k ? 1 : 0.4); r.mat.color.copy(r.on).multiplyScalar(lit); if (dead) r.mat.color.lerp(new h.THREE.Color('#ffd9a0'), 0.6 * S.off); });
      const flick = Math.sin(t * 13) > -0.92 ? 1 : 0.35;
      S.signMat.color.setScalar(Math.max(0.06, on * flick));
      S.neonA.color.set('#6ff0ff').multiplyScalar(Math.max(0.08, on)); S.neonB.color.set('#ff5ac8').multiplyScalar(Math.max(0.08, on));
      S.edgeMat.color.set('#ff5ac8').multiplyScalar(Math.max(0.1, on));
      S.coilMat.color.set('#bff0ff').multiplyScalar(Math.max(0.12, on * (0.7 + 0.3 * Math.sin(t * 17))));
      for (const g of S.coilGlow) g.material.opacity = 0.7 * on * (0.6 + 0.4 * Math.sin(t * 17));
      S.genLights.forEach((r, k) => { const feeding = live && k >= plugged; r.mat.color.copy(feeding ? r.on : r.off); if (feeding) r.mat.color.multiplyScalar(0.75 + 0.25 * Math.sin(t * 6 + k)); });
      for (const r of S.lamps) { r.l.base = r.base * (0.25 + 0.75 * on); }
      S.sockyLamp.on = live;

      // mood: cool and electric while he is running, warm and calm once he is off
      const wantDark = dead ? 0.86 : 0.6;
      h.dark += (wantDark - h.dark) * ease(1.5);
      h.tint = dead ? 'rgba(255,210,120,0.05)' : 'rgba(60,40,160,0.07)';

      for (const r of S.coins) r.o.group.visible = !r.c.got;
      if (fp) fpMarkersTick(h, S, L, t);
    },
  };

  // ------------------------------------------------------------------------------------------
  // Level 7: Blacky Pants. The boiler room. Four element pylons in the corners, a magic circle
  // in the middle, the big boiler on a platform along the back wall. The whole arena stays on
  // screen (as it does in the flat game), so Chester can always see all four pylons.
  // ------------------------------------------------------------------------------------------
  LV.l7 = {
    fp: true,        // can also be played through Chester's eyes
    hud: true,       // title, hit count, hearts, the NEXT line and the speaker line are painted on the flat canvas, which stays on top
    key(L) { return L.state.run || 0; },
    build(h, L) {
      const THREE = h.THREE, M = h.M, A = L.ARENA, st = L.state;
      const S = this.s = { pylons: [], shots: [], zaps: [], steam: [], alarms: [], leaves: [], flowers: [], sparks: [], pips: [], off: 0, hitT: 0, burst: 0, lastStage: 0, tx: null, ty: null };
      const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0.1 }, o || {}));
      const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color, toneMapped: false }, o || {}));
      const midX = L.W / 2, midY = (A.y1 + A.y2) / 2;
      const STAGE_Y = 50, STAGE_H = 0.3;                  // the strip between the back wall and where Chester can walk is a raised platform
      const y0 = STAGE_H, cz = ((STAGE_Y + A.y1) / 2) * M;
      const touch = document.body.classList.contains('has-touch');
      const EL = {}; for (const e of L.ELEMENTS) EL[e.id] = e;
      const NAME = { fire: 'FIRE', thunder: 'THUNDER', earth: 'EARTH', water: 'WATER' };
      S.cx = midX; S.cy = midY;

      const solids = [
        { x: 0, y: 0, w: L.W, h: STAGE_Y },
        { x: 0, y: A.y2, w: L.W, h: L.H - A.y2 },
        { x: 0, y: 0, w: A.x1, h: L.H },
        { x: A.x2, y: 0, w: L.W - A.x2, h: L.H },
      ];
      const pads = L.PYLONS.map((p) => ({ p, x: p.x + p.w / 2, y: p.y + p.h / 2, color: p.color }));
      // the glowing channels in the floor, from every pylon to the magic circle
      const RING = 210;
      S.channels = pads.map((q) => { const dx = midX - q.x, dy = midY - q.y, d = Math.hypot(dx, dy); return [q.x + dx / d * 40, q.y + dy / d * 40, midX - dx / d * RING, midY - dy / d * RING]; });

      h.world({
        width: L.W, height: L.H, solids, voidCover: true, rim: 80, wallH: h.fp ? 5.6 : 3.4,          // (first person: a high ceiling, so Blacky Pants fits under it)
        seeds: [{ x: midX, y: A.y2 - 80 }],
        floors: [{ x: A.x1, y: STAGE_Y, w: A.x2 - A.x1, h: A.y2 - STAGE_Y, style: 'check', a: '#2c2238', b: '#251b30', size: 80 }],
        lamps: [],
        paint(g) {
          const rng = (() => { let a = 7071; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
          // worn patches and soot on the stone tiles
          for (let k = 0; k < 36; k++) {
            const x = A.x1 + 40 + rng() * (A.x2 - A.x1 - 80), y = A.y1 + 30 + rng() * (A.y2 - A.y1 - 60), r = 26 + rng() * 44;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            gr.addColorStop(0, k % 3 ? 'rgba(0,0,0,0.22)' : 'rgba(120,90,160,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
          }
          // hazard stripes along the foot of the boiler platform
          g.save(); g.beginPath(); g.rect(A.x1, A.y1, A.x2 - A.x1, 12); g.clip();
          g.fillStyle = '#17121c'; g.fillRect(A.x1, A.y1, A.x2 - A.x1, 12);
          g.strokeStyle = 'rgba(255,190,60,0.7)'; g.lineWidth = 8;
          for (let x = A.x1 - 20; x < A.x2 + 20; x += 26) { g.beginPath(); g.moveTo(x, A.y1 + 16); g.lineTo(x + 16, A.y1 - 4); g.stroke(); }
          g.restore();
          // the channels: a dark groove with a line of the element's colour
          g.lineCap = 'round';
          S.channels.forEach((c, k) => {
            g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 12; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[2], c[3]); g.stroke();
            g.strokeStyle = pads[k].color; g.globalAlpha = 0.5; g.lineWidth = 4; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[2], c[3]); g.stroke(); g.globalAlpha = 1;
          });
          // the magic circle in the middle of the room
          g.save(); g.translate(midX, midY);
          const halo = g.createRadialGradient(0, 0, 40, 0, 0, 300);
          halo.addColorStop(0, 'rgba(170,100,255,0.16)'); halo.addColorStop(0.7, 'rgba(170,100,255,0.07)'); halo.addColorStop(1, 'rgba(170,100,255,0)');
          g.fillStyle = halo; g.beginPath(); g.arc(0, 0, 300, 0, 6.3); g.fill();
          g.strokeStyle = 'rgba(205,140,255,0.62)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 280, 0, 6.3); g.stroke();
          g.lineWidth = 3; g.beginPath(); g.arc(0, 0, RING, 0, 6.3); g.stroke();
          g.strokeStyle = 'rgba(205,140,255,0.4)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 120, 0, 6.3); g.stroke();
          // little marks between the two big rings
          for (let k = 0; k < 28; k++) {
            const a = k / 28 * 6.2832; g.save(); g.rotate(a); g.translate(245, 0); g.rotate(Math.PI / 2);
            g.strokeStyle = 'rgba(225,180,255,0.6)'; g.lineWidth = 3; g.beginPath();
            const kind = k % 4;
            if (kind === 0) { g.moveTo(-9, 10); g.lineTo(0, -10); g.lineTo(9, 10); }
            else if (kind === 1) { g.arc(0, 0, 9, 0, 6.3); }
            else if (kind === 2) { g.moveTo(-9, -9); g.lineTo(9, 9); g.moveTo(9, -9); g.lineTo(-9, 9); }
            else { g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(0, -10); g.lineTo(0, 10); }
            g.stroke(); g.restore();
          }
          // a four-pointed star in the middle, one point for each element
          const pts = pads.map((q) => Math.atan2(q.y - midY, q.x - midX));
          pts.forEach((a, k) => {
            g.save(); g.rotate(a); g.fillStyle = pads[k].color; g.globalAlpha = 0.38;
            g.beginPath(); g.moveTo(118, 0); g.lineTo(24, -20); g.lineTo(0, 0); g.lineTo(24, 20); g.closePath(); g.fill(); g.restore();
          });
          g.restore();
          // the pad at every pylon: a metal plate with a ring of the element's colour
          for (const q of pads) {
            g.save(); g.translate(q.x, q.y);
            g.fillStyle = '#1a1422'; g.fillRect(-44, -44, 88, 88);
            g.strokeStyle = '#3c3248'; g.lineWidth = 4; g.strokeRect(-42, -42, 84, 84);
            for (const sx of [-34, 34]) for (const sy of [-34, 34]) { g.fillStyle = '#5a5068'; g.beginPath(); g.arc(sx, sy, 4, 0, 6.3); g.fill(); }
            g.strokeStyle = q.color; g.globalAlpha = 0.9; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 31, 0, 6.3); g.stroke(); g.globalAlpha = 1;
            g.restore();
          }
          // what each element leaves on the floor around its pylon
          const near = (id) => pads.find((q) => q.p.id === id);
          { const q = near('fire'); if (q) for (let k = 0; k < 7; k++) { const x = q.x + 30 + rng() * 120, y = q.y - 30 + rng() * 130, r = 12 + rng() * 22; const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(10,6,6,0.55)'); gr.addColorStop(1, 'rgba(10,6,6,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
          { const q = near('thunder'); if (q) { g.strokeStyle = 'rgba(255,225,74,0.28)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { let x = q.x - 40 - rng() * 30, y = q.y - 30 + rng() * 110; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 5; i++) { x -= 10 + rng() * 14; y += (rng() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); } } }
          { const q = near('earth'); if (q) for (let k = 0; k < 16; k++) { const x = q.x + 20 + rng() * 150, y = q.y - 90 + rng() * 150, r = 6 + rng() * 13; g.fillStyle = k % 2 ? 'rgba(74,130,58,0.5)' : 'rgba(110,160,80,0.4)'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rng() * 3, 0, 6.3); g.fill(); } }
          { const q = near('water'); if (q) for (let k = 0; k < 6; k++) { const x = q.x - 30 - rng() * 150, y = q.y - 80 + rng() * 140, r = 12 + rng() * 22; g.fillStyle = 'rgba(111,191,255,0.20)'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, rng() * 3, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(200,235,255,0.28)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.15, r * 0.5, r * 0.25, 0, 3.4, 5.6); g.stroke(); } }
          // two drain grates
          for (const gx of [midX - 420, midX + 420]) {
            g.fillStyle = '#0f0b14'; g.fillRect(gx - 26, A.y1 + 40, 52, 30);
            g.strokeStyle = '#4a4258'; g.lineWidth = 2; g.strokeRect(gx - 26, A.y1 + 40, 52, 30);
            for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(gx - 20 + i * 8, A.y1 + 44); g.lineTo(gx - 20 + i * 8, A.y1 + 66); g.stroke(); }
          }
        },
      });

      // ---------- the platform along the back wall, and the boiler ----------
      const b = h.batch();
      const x1m = A.x1 * M, x2m = A.x2 * M, wm = x2m - x1m, cxm = (x1m + x2m) / 2, gx = midX * M;
      h.box(b, cxm, STAGE_H / 2, cz, wm, STAGE_H, (A.y1 - STAGE_Y) * M, '#2a2430', null, '#3a3342');
      const wallZ = STAGE_Y * M + 0.03;
      const iron = std('#3d3846', { roughness: 0.55, metalness: 0.45 }), brass = std('#b8863a', { roughness: 0.4, metalness: 0.6 }), copper = std('#a85f3a', { roughness: 0.45, metalness: 0.55 });
      const add = (geo, mat, x, y, z, rx, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; m.castShadow = true; h.add(m); return m; };
      {
        // the boiler: a fat iron drum with brass bands, a domed top and a chimney
        const R = 0.82, HT = 2.2;
        add(new THREE.CylinderGeometry(R, R, HT, 28), iron, gx, y0 + HT / 2, cz);
        add(new THREE.SphereGeometry(R, 28, 12, 0, 6.2832, 0, 1.5708), iron, gx, y0 + HT, cz);
        for (const yy of [0.25, 1.15, 2.05]) add(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.09, 28), brass, gx, y0 + yy, cz);
        for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832; h.ball(b, gx + Math.cos(a) * (R + 0.03), y0 + 1.15, cz + Math.sin(a) * (R + 0.03), 0.04, '#d8a850'); }
        add(new THREE.CylinderGeometry(0.2, 0.2, 1.3, 14), iron, gx, y0 + HT + R + 0.4, cz - 0.2);
        add(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 14), brass, gx, y0 + HT + R + 1.0, cz - 0.2);
        // the furnace door: a round window with fire behind its bars
        const fire = canvasTexture(THREE, 128, 128, (c, w, hh) => {
          c.clearRect(0, 0, w, hh);
          c.save(); c.beginPath(); c.arc(64, 64, 60, 0, 6.3); c.clip();
          const gr = c.createRadialGradient(64, 86, 4, 64, 70, 64); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.35, '#ffb030'); gr.addColorStop(0.8, '#e04818'); gr.addColorStop(1, '#801808');
          c.fillStyle = gr; c.fillRect(0, 0, w, hh);
          c.fillStyle = 'rgba(255,240,170,0.9)';
          for (const fx of [34, 64, 94]) { c.beginPath(); c.moveTo(fx - 16, 110); c.quadraticCurveTo(fx - 12, 60, fx, 34); c.quadraticCurveTo(fx + 12, 60, fx + 16, 110); c.closePath(); c.fill(); }
          c.restore();
          c.strokeStyle = '#17121c'; c.lineWidth = 7; for (let x = 28; x <= 100; x += 18) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x, 122); c.stroke(); }
          c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 59, 0, 6.3); c.stroke();
        });
        S.fireMat = basic('#ffffff', { map: fire, transparent: true });
        add(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 22), iron, gx, y0 + 0.7, cz + R - 0.02, Math.PI / 2);
        const door = new THREE.Mesh(new THREE.CircleGeometry(0.4, 26), S.fireMat); door.position.set(gx, y0 + 0.7, cz + R + 0.04); h.add(door);
        S.fireGlow = h.glow('#ff8a30', 3.4, { sprite: true, opacity: 0.5 }); S.fireGlow.position.set(gx, y0 + 0.8, cz + R + 0.2);
        S.firePool = h.glow('#ff8a30', 6.5, { opacity: 0.4 }); h.put(S.firePool, midX, A.y1 + 46);
        // the pressure dial: its needle drops every time Blacky is hit
        const dial = canvasTexture(THREE, 128, 128, (c, w, hh) => {
          c.clearRect(0, 0, w, hh);
          c.fillStyle = '#b8863a'; c.beginPath(); c.arc(64, 64, 62, 0, 6.3); c.fill();
          c.fillStyle = '#f4eee0'; c.beginPath(); c.arc(64, 64, 52, 0, 6.3); c.fill();
          const cols = ['#4aa86b', '#ffd84a', '#ff9a4a', '#e0403a'];
          cols.forEach((col, k) => { c.strokeStyle = col; c.lineWidth = 11; c.beginPath(); c.arc(64, 64, 41, Math.PI * (1 + k * 0.25) + 0.03, Math.PI * (1.25 + k * 0.25) - 0.03); c.stroke(); });
          c.fillStyle = '#17121c'; c.beginPath(); c.arc(64, 64, 7, 0, 6.3); c.fill();
        });
        const dm = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), basic('#ffffff', { map: dial, transparent: true })); dm.position.set(gx, y0 + 1.68, cz + R + 0.03); h.add(dm);
        const needle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.01), basic('#c81e28')); needle.geometry.translate(0, 0.1, 0);
        needle.position.set(gx, y0 + 1.68, cz + R + 0.045); h.add(needle); S.needle = needle;
      }
      // big pipes along the back wall, with joints, wheels and leaks
      {
        const pipe = (xa, xb, y, r, mat) => add(new THREE.CylinderGeometry(r, r, Math.abs(xb - xa), 12), mat, (xa + xb) / 2, y, wallZ + r + 0.04, 0, Math.PI / 2);
        const elbow = (x, ya, yb, r, mat) => add(new THREE.CylinderGeometry(r, r, Math.abs(yb - ya), 12), mat, x, (ya + yb) / 2, wallZ + r + 0.04);
        const joint = (x, y, r) => add(new THREE.CylinderGeometry(r + 0.045, r + 0.045, 0.12, 12), brass, x, y, wallZ + r + 0.04, 0, Math.PI / 2);
        const wheelGeo = new THREE.TorusGeometry(0.17, 0.035, 8, 18), redMat = std('#c8303a', { roughness: 0.5 });
        const wheel = (x, y) => { const m = new THREE.Mesh(wheelGeo, redMat); m.position.set(x, y, wallZ + 0.36); h.add(m); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8), brass); hub.rotation.x = Math.PI / 2; hub.position.set(x, y, wallZ + 0.27); h.add(hub); S.wheels = S.wheels || []; S.wheels.push(m); };
        for (const side of [-1, 1]) {
          const xa = gx + side * 0.8, xb = gx + side * (wm / 2 - 0.25);
          pipe(xa, xb, 2.55, 0.15, copper); pipe(xa, xb, 1.95, 0.1, iron);
          elbow(xb, 0.3, 2.55, 0.15, copper);
          for (const f of [0.22, 0.5, 0.78]) { const x = xa + (xb - xa) * f; joint(x, 2.55, 0.15); joint(x + side * 0.9, 1.95, 0.1); }
          wheel(xa + (xb - xa) * 0.36, 1.95); wheel(xa + (xb - xa) * 0.66, 2.55);
          // leaks: puffs of steam that rise and fade
          for (const f of [0.22, 0.78]) {
            const x = xa + (xb - xa) * f;
            for (let k = 0; k < 3; k++) { const sp = h.glow('#e8ecf4', 0.6, { sprite: true, opacity: 0 }); S.steam.push({ sp, x, y: 2.62, z: wallZ + 0.3, ph: k / 3 + f }); }
          }
        }
        // two water tanks on the left, a coal bunker and barrels on the right
        for (const dx of [-6.6, -5.4]) {
          const x = gx + dx;
          add(new THREE.CylinderGeometry(0.46, 0.46, 1.5, 18), std('#4a6278', { roughness: 0.5, metalness: 0.4 }), x, y0 + 0.75, cz - 0.1);
          add(new THREE.CylinderGeometry(0.49, 0.49, 0.07, 18), brass, x, y0 + 0.4, cz - 0.1); add(new THREE.CylinderGeometry(0.49, 0.49, 0.07, 18), brass, x, y0 + 1.15, cz - 0.1);
          add(new THREE.SphereGeometry(0.46, 18, 8, 0, 6.2832, 0, 1.5708), std('#4a6278', { roughness: 0.5, metalness: 0.4 }), x, y0 + 1.5, cz - 0.1);
        }
        { const x = gx + 6.0;
          h.box(b, x, y0 + 0.35, cz - 0.1, 1.9, 0.7, 1.1, '#4a3a2e', null, '#17121c');
          h.box(b, x, y0 + 0.72, cz + 0.44, 1.9, 0.06, 0.06, '#6a5440'); h.box(b, x - 0.95, y0 + 0.4, cz - 0.1, 0.08, 0.8, 1.14, '#6a5440'); h.box(b, x + 0.95, y0 + 0.4, cz - 0.1, 0.08, 0.8, 1.14, '#6a5440');
          const rr = (() => { let a = 99; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
          for (let k = 0; k < 26; k++) h.ball(b, x - 0.8 + rr() * 1.6, y0 + 0.66 + rr() * 0.22 * (1 - Math.abs(rr() - 0.5)), cz - 0.5 + rr() * 0.8, 0.11 + rr() * 0.07, k % 3 ? '#15121a' : '#221c2a');
          h.box(b, x - 1.25, y0 + 0.7, cz + 0.2, 0.05, 1.4, 0.05, '#8a6a3a', [0, 0, 0.22]); h.box(b, x - 1.1, y0 + 0.08, cz + 0.2, 0.3, 0.05, 0.34, '#9aa0aa', [0, 0, 0.22]);          // a shovel leaning on the bunker
        }
        for (const [dx, hh2, col] of [[8.3, 0.9, '#7a4a2a'], [9.2, 0.9, '#6a3f24'], [3.2, 0.9, '#7a4a2a'], [-3.3, 0.9, '#6a3f24'], [-8.4, 0.9, '#7a4a2a']]) {
          const x = gx + dx;
          h.cyl(b, x, y0 + hh2 / 2, cz + 0.05, 0.34, 0.34, hh2, col, 14, h.shade(col, 1.25));
          h.cyl(b, x, y0 + 0.2, cz + 0.05, 0.36, 0.36, 0.05, '#3d3846', 14); h.cyl(b, x, y0 + 0.7, cz + 0.05, 0.36, 0.36, 0.05, '#3d3846', 14);
        }
        for (const [dx, sz] of [[-9.6, 0.8], [-10.5, 0.6], [10.4, 0.7]]) { const x = gx + dx; h.box(b, x, y0 + sz / 2, cz, sz, sz, sz, '#8a6a42', [0, dx * 0.07, 0], '#a07c50'); h.box(b, x, y0 + sz / 2, cz + sz / 2 + 0.005, sz * 0.8, sz * 0.12, 0.02, '#5c4428', [0, dx * 0.07, 0]); }
      }
      h.mesh(b, true);

      // ---------- on the back wall: the sign, Blacky's spare trousers on a line, two vents ----------
      {
        const sign = canvasTexture(THREE, 512, 160, (c, w, hh) => {
          c.fillStyle = '#f2c230'; c.fillRect(0, 0, w, hh);
          c.strokeStyle = '#17121c'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, hh - 12);
          c.fillStyle = '#17121c'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = 'bold 66px Arial'; c.fillText('BOILER ROOM', w / 2, 62);
          c.font = 'bold 36px Arial'; c.fillText('KEEP OUT (please)', w / 2, 120);
          for (const x of [26, w - 26]) for (const y of [26, hh - 26]) { c.beginPath(); c.arc(x, y, 6, 0, 6.3); c.fill(); }
        });
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.81), basic('#d8d0c0', { map: sign })); sm.position.set(gx + 4.6, 1.25, wallZ + 0.01); h.add(sm);
        const line = canvasTexture(THREE, 512, 160, (c, w, hh) => {
          c.clearRect(0, 0, w, hh);
          c.strokeStyle = '#e8e0d0'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(w / 2, 36, w, 14); c.stroke();
          for (let k = 0; k < 4; k++) {
            const x = 70 + k * 124, y = 14 + 22 * (1 - Math.pow((x - w / 2) / (w / 2), 2));
            c.save(); c.translate(x, y); c.rotate((k % 2 ? 1 : -1) * 0.06);
            c.fillStyle = '#16121c'; c.beginPath(); c.moveTo(-34, 0); c.lineTo(34, 0); c.lineTo(38, 112); c.lineTo(8, 112); c.lineTo(0, 44); c.lineTo(-8, 112); c.lineTo(-38, 112); c.closePath(); c.fill();
            // scribbles, like his trousers
            c.strokeStyle = 'rgba(120,110,140,0.75)'; c.lineWidth = 2; c.beginPath();
            for (let i = 0; i < 9; i++) { const yy = 10 + i * 11; c.moveTo(-30 + (i % 2) * 4, yy); c.lineTo(-6, yy + 6); c.moveTo(8, yy + 3); c.lineTo(30 - (i % 2) * 4, yy + 8); }
            c.stroke();
            c.fillStyle = '#3a3344'; c.fillRect(-34, 0, 68, 9);
            c.fillStyle = '#8a6a3a'; c.fillRect(-26, -9, 6, 15); c.fillRect(20, -9, 6, 15);
            c.restore();
          }
        });
        const lm = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), new THREE.MeshBasicMaterial({ map: line, transparent: true, alphaTest: 0.3, toneMapped: false, color: '#c8c0d0' }));
        lm.position.set(gx - 4.4, 1.05, wallZ + 0.02); h.add(lm);
        const vent = canvasTexture(THREE, 128, 96, (c, w, hh) => {
          c.fillStyle = '#5a5262'; c.fillRect(0, 0, w, hh); c.fillStyle = '#0d0a12'; c.fillRect(8, 8, w - 16, hh - 16);
          c.fillStyle = '#6e6678'; for (let y = 14; y < hh - 12; y += 13) c.fillRect(8, y, w - 16, 6);
          c.fillStyle = '#8a8296'; for (const x of [5, w - 5]) for (const y of [5, hh - 5]) { c.beginPath(); c.arc(x, y, 3, 0, 6.3); c.fill(); }
        });
        for (const dx of [-9.4, 9.4]) { const vm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.82), basic('#b8b0c0', { map: vent })); vm.position.set(gx + dx, 1.3, wallZ + 0.01); h.add(vm); }
      }
      // ---------- side walls: copper pipes and red warning lamps (they calm down when Blacky is asleep) ----------
      {
        const lampGeo = new THREE.SphereGeometry(0.13, 12, 8), cageGeo = new THREE.BoxGeometry(0.2, 0.36, 0.2);
        for (const side of [0, 1]) {
          const x = side ? A.x2 * M - 0.12 : A.x1 * M + 0.12, len = (A.y2 - STAGE_Y) * M;
          add(new THREE.CylinderGeometry(0.09, 0.09, len, 10), copper, x, 2.5, (STAGE_Y + A.y2) / 2 * M, Math.PI / 2);
          for (let k = 0; k < 4; k++) {
            const z = (A.y1 + 70 + k * 165) * M;
            add(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8), iron, x, 1.25, z + 0.9);
            const mat = basic('#ff4038'); const m = new THREE.Mesh(lampGeo, mat); m.position.set(x + (side ? -0.06 : 0.06), 2.0, z); h.add(m);
            const base = new THREE.Mesh(cageGeo, iron); base.position.set(x, 2.26, z); h.add(base);
            const glow = h.glow('#ff4038', 1.5, { sprite: true, opacity: 0.5 }); glow.position.copy(m.position);
            S.alarms.push({ mat, glow, ph: k * 0.8 + side * 0.4 });
          }
        }
      }

      // ---------- the four pylons ----------
      const PK = 1.4;                                   // the room is seen from far back, so the posts are built big
      // a flame that always faces the camera (a cone looked like a pointer from above)
      const flameTex = canvasTexture(THREE, 96, 128, (g, w, hh) => {
        const paint = (c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2, hh * (1 - k) + 4); g.bezierCurveTo(w / 2 + w * 0.5 * k, hh * (1 - 0.45 * k), w / 2 + w * 0.42 * k, hh - 4, w / 2, hh - 4); g.bezierCurveTo(w / 2 - w * 0.42 * k, hh - 4, w / 2 - w * 0.5 * k, hh * (1 - 0.45 * k), w / 2, hh * (1 - k) + 4); g.fill(); };
        paint('#ff5a2a', 0.96); paint('#ff9a3a', 0.74); paint('#ffd84a', 0.52); paint('#fff6c8', 0.28);
      });
      pads.forEach((q, k) => {
        const id = q.p.id, col = q.color, e = EL[id];
        const x = q.x * M, z = q.y * M, pz = z - 1.55;          // the post stands behind the pad, so it never hides Chester
        const pb = h.batch();
        const bx = (dx, y, dz, sx, sy, sz, c, tc) => h.box(pb, x + dx * PK, y * PK, pz + dz * PK, sx * PK, sy * PK, sz * PK, c, null, tc);
        const cy = (dx, y, dz, r0, r1, hh, c, n, tc) => h.cyl(pb, x + dx * PK, y * PK, pz + dz * PK, r0 * PK, r1 * PK, hh * PK, c, n, tc);
        const bl = (dx, y, dz, r, c) => h.ball(pb, x + dx * PK, y * PK, pz + dz * PK, r * PK, c);
        bx(0, 0.1, 0, 0.9, 0.2, 0.7, '#4a4458', '#5c566c');
        bx(0, 0.85, 0, 0.56, 1.3, 0.5, '#6a6478', '#7c7690');
        bx(0, 0.34, 0, 0.6, 0.08, 0.54, col); bx(0, 1.36, 0, 0.6, 0.08, 0.54, col);
        bx(0, 1.55, 0, 0.74, 0.1, 0.66, '#4a4458', '#5c566c');
        bx(0, 0.85, 0.26, 0.2, 1.0, 0.02, '#120e18');          // the slot for the charge bar
        const top = 1.6, anim = { id };
        if (id === 'fire') {
          cy(0, top + 0.14, 0, 0.34, 0.2, 0.28, '#3d3846', 14, '#17121c');
          for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; bl(Math.cos(a) * 0.17, top + 0.3, Math.sin(a) * 0.17, 0.09, i % 2 ? '#15121a' : '#3a1a10'); }
          anim.flames = [[0, 1], [-0.16, 0.62], [0.17, 0.7]].map(([dx, sc]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false })); m.center.set(0.5, 0); m.position.set(x + dx * PK, (top + 0.3) * PK, pz + 0.02); m.userData.sc = sc; h.add(m); return m; });
        } else if (id === 'thunder') {
          cy(0, top + 0.45, 0, 0.05, 0.08, 0.9, '#9aa0aa', 8);
          for (let i = 0; i < 4; i++) cy(0, top + 0.14 + i * 0.16, 0, 0.2 - i * 0.03, 0.2 - i * 0.03, 0.05, '#c9905a', 12);
          anim.orbMat = basic('#fff6b0'); const orb = new THREE.Mesh(new THREE.SphereGeometry(0.17 * PK, 14, 10), anim.orbMat); orb.position.set(x, (top + 0.98) * PK, pz); h.add(orb);
        } else if (id === 'earth') {
          cy(0, top + 0.17, 0, 0.3, 0.2, 0.34, '#a85f3a', 12, '#4a3020');
          for (const [dx, dy, dz, r, c] of [[0, 0.52, 0, 0.26, '#5c9a48'], [-0.2, 0.44, 0.05, 0.19, '#4a823a'], [0.2, 0.45, -0.03, 0.2, '#6aae54'], [0.03, 0.74, 0.02, 0.17, '#7cc064'], [-0.08, 0.36, 0.18, 0.14, '#6aae54']]) bl(dx, top + dy, dz, r, c);
          bl(0.14, top + 0.7, 0.14, 0.06, '#ff9ac8'); bl(-0.17, top + 0.6, 0.15, 0.05, '#ffe07a');
        } else {
          cy(0, top + 0.1, 0, 0.4, 0.3, 0.2, '#6a7888', 16, '#4a9ae0');
          cy(0, top + 0.3, 0, 0.07, 0.1, 0.3, '#6a7888', 10);
          anim.drop = new THREE.Mesh(new THREE.SphereGeometry(0.16 * PK, 14, 10), basic('#9ad4ff')); anim.drop.position.set(x, (top + 0.66) * PK, pz); h.add(anim.drop);
        }
        h.mesh(pb, true);
        const glow = h.glow(col, 2.3, { sprite: true, opacity: 0.4 }); glow.position.set(x, (top + 0.62) * PK, pz);
        const pool = h.glow(col, 5.2, { opacity: 0.3 }); h.put(pool, q.x, q.y);
        const fillMat = basic(col, { transparent: true, opacity: 0.55, depthWrite: false });
        const fill = new THREE.Mesh(new THREE.CircleGeometry(0.76, 28), fillMat); fill.rotation.x = -Math.PI / 2; fill.position.set(x, 0.05, z); fill.renderOrder = 5; h.add(fill);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.15 * PK, 0.94 * PK, 0.02), basic(col)); bar.geometry.translate(0, 0.47 * PK, 0); bar.position.set(x, 0.38 * PK, pz + 0.275 * PK); h.add(bar);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.2, 22, 1, true), basic(col, { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.set(x, 1.6, z); h.add(beam);
        const lamp = h.lamp({ x: q.x, y: q.y - 30, color: col, power: 12, flicker: false, fixture: false });
        const name = h.label(NAME[id], { size: 0.56, color: col });
        const arrow = h.label('\u25BC ' + NAME[id], { size: 0.86, color: '#ffffff', glow: col });
        const use = h.label(touch ? 'TAP A' : 'PRESS ' + e.key, { size: 0.66, color: '#ffffff', bg: 'rgba(10,6,18,0.85)' });
        const notYet = h.label('NOT THIS ONE YET', { size: 0.5, color: '#ffd0d0', bg: 'rgba(10,6,18,0.8)' });
        const done = h.label('\u2713', { size: 0.9, color: '#b8ffc4', glow: '#30c060' });
        const pulse = h.glow(col, 1.6, { opacity: 0.9 });
        S.pylons.push({ q, k, id, col, x, z, pz, top: top * PK, anim, glow, pool, fill, fillMat, bar, beam, lamp, name, arrow, use, notYet, done, pulse, order: L.ELEMENTS.findIndex((v) => v.id === id) });
      });

      // ---------- Blacky Pants ----------
      const BH = 4.2;
      S.boss = h.char('blacky', BH, '#b48cff'); S.boss.auto = false;
      S.bossW = S.boss.width;
      {
        // moss and leaves that grow on him with every hit (they ride on his picture, so they turn and sway with him)
        const leaf = canvasTexture(THREE, 64, 64, (c) => {
          c.clearRect(0, 0, 64, 64);
          for (const [x, y, r, col] of [[32, 34, 22, '#4a823a'], [22, 26, 14, '#5c9a48'], [42, 28, 13, '#3f7232'], [32, 44, 13, '#6aae54'], [28, 22, 7, '#8cd070']]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
        });
        const leafMat = new THREE.MeshBasicMaterial({ map: leaf, transparent: true, alphaTest: 0.4, toneMapped: false });
        const geo = new THREE.PlaneGeometry(1, 1);
        const rr = (() => { let a = 4242; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
        const w = S.bossW;
        for (let k = 0; k < 32; k++) {
          const band = k % 4;                    // spread each hit's moss over his whole body, feet first
          const fy = [0.1, 0.34, 0.56, 0.78][band] + (rr() - 0.5) * 0.2, half = (fy > 0.7 ? 0.2 : 0.36) * w;
          const m = new THREE.Mesh(geo, leafMat); m.position.set((rr() * 2 - 1) * half, fy * BH, 0.02 + k * 0.0006);
          m.userData.size = 0.44 + rr() * 0.4; m.userData.level = 1 + Math.floor(k / 8); m.userData.s = 0; m.scale.setScalar(0.001); m.rotation.z = rr() * 6.28;
          S.boss.plane.add(m); S.leaves.push(m);
        }
        const flowerTex = (col) => canvasTexture(THREE, 48, 48, (c) => { c.clearRect(0, 0, 48, 48); c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; c.beginPath(); c.arc(24 + Math.cos(a) * 11, 24 + Math.sin(a) * 11, 9, 0, 6.3); c.fill(); } c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(24, 24, 7, 0, 6.3); c.fill(); });
        const fm = ['#ff9ac8', '#ffffff', '#c8a0ff'].map((c) => new THREE.MeshBasicMaterial({ map: flowerTex(c), transparent: true, alphaTest: 0.4, toneMapped: false }));
        for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(geo, fm[k % 3]); m.position.set((rr() * 2 - 1) * 0.3 * w, (0.15 + rr() * 0.62) * BH, 0.05 + k * 0.0006); m.userData.size = 0.27 + rr() * 0.13; m.userData.s = 0; m.scale.setScalar(0.001); S.boss.plane.add(m); S.flowers.push(m); }
      }
      S.tag = h.label('BLACKY PANTS', { size: 0.62, color: '#ffffff', glow: '#a060ff' });
      S.zzz = h.label('z z z', { size: 0.9, color: '#d8e8d0' }); S.zzz.visible = false;
      {
        // four pips over his head, one for each element that has landed
        const mk = (color, sx, sy, ro) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color, depthTest: false, depthWrite: false, toneMapped: false })); s.scale.set(sx, sy, 1); s.renderOrder = ro; h.add(s); return s; };
        S.pipBack = mk('#0a0612', 2.34, 0.34, 60);
        for (let k = 0; k < 4; k++) S.pips.push(mk('#3a2a48', 0.5, 0.22, 61));
      }
      S.burstGlow = h.glow('#ffffff', 5.5, { sprite: true, opacity: 0 });
      S.ring = h.glow('#a060ff', 5.2, { opacity: 0.3 });
      for (let k = 0; k < 3; k++) S.sparks.push(h.glow('#ffe14a', 0.5, { sprite: true, opacity: 0 }));

      // ---------- Chester's element shots, and Blacky's purple punches ----------
      for (let k = 0; k < 4; k++) {
        const mat = basic('#ffffff'); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat); h.add(ball);
        const glow = h.glow('#ffffff', 2.6, { sprite: true, opacity: 0.9 });
        const pool = h.glow('#ffffff', 3.4, { opacity: 0.6 });
        const trail = []; for (let i = 0; i < 6; i++) trail.push(h.glow('#ffffff', 1.0, { sprite: true, opacity: 0 }));
        ball.visible = glow.visible = pool.visible = false;
        S.shots.push({ ball, mat, glow, pool, trail, el: null });
      }
      for (let k = 0; k < 24; k++) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), basic('#f4e8ff')); h.add(ball);
        const glow = h.glow('#b070ff', 1.7, { sprite: true, opacity: 0.85 });
        const pool = h.glow('#b070ff', 2.8, { opacity: 0.55 });
        ball.visible = glow.visible = pool.visible = false;
        S.zaps.push({ ball, glow, pool });
      }
      S.chargeGlow = h.glow('#ffffff', 2.4, { sprite: true, opacity: 0 });

      // the Air crystal (only there for a player with the Grabpack who has not found Air yet)
      S.air = h.item('crystal', { color: '#cfe6ff' }); S.air.group.visible = false;

      // ---------- lights ----------
      S.lamps = [];
      const L2 = (x, y, color, power, flicker) => { const l = h.lamp({ x, y, color, power, flicker: !!flicker, fixture: false }); S.lamps.push({ l, base: power }); return l; };
      S.fireLamp = L2(midX, A.y1 + 40, '#ff8a30', 34, true);
      L2(midX, midY, '#b070ff', 22); L2(midX - 300, midY, '#8a6aff', 12); L2(midX + 300, midY, '#8a6aff', 12);

      S.thistle = h.char('thistle', 1.9, '#ffe07a');          // a little bigger than usual: this room is seen from far back
      S.chester = h.char('chester', 1.85); S.chester.autoFace = false; S.chester.self = true;
      h.dark = 0.66; h.torch = 0.9;
      if (h.fp) fpMarkers(h, S);
      h.camScale = 1.9; h.fogScale = 2.2;
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, M = h.M, bo = st.boss, A = L.ARENA, THREE = h.THREE;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const ease = (k) => 1 - Math.exp(-k * dt);
      const dead = bo.state === 'defeated', live = !dead, playing = st.scene === 'play';
      const stage = bo.stage || 0;
      const expected = live && L.ELEMENTS[stage] ? L.ELEMENTS[stage].id : null;

      // camera: the whole arena, leaning a little towards Chester. A narrow picture stands further back.
      const asp = h.aspect || 1.6;
      // On a touch screen the joystick and the A and B buttons sit over the bottom corners, so the camera
      // stands a touch further back and leans more, which keeps the pylon Chester is using clear of them.
      const tch = document.body.classList.contains('has-touch'), far = tch ? 2.06 : 1.9;
      h.camScale = Math.max(far, far * 1.6 / asp);
      const fp = h.fp;
      if (fp) { h.focus(px, py); fpLook(h, p, playing); }
      else h.focus(S.cx + (px - S.cx) * (tch ? 0.2 : 0.08), S.cy - 6 + (py - S.cy) * (tch ? 0.14 : 0.06));

      // Chester (he blinks for a moment after a punch lands)
      h.put(S.chester, px, py);
      S.chester.face = (p.facing || 1) >= 0 ? 1 : -1;
      S.chester.alpha = st.hitCd > 0 && Math.sin(t * 30) > 0 ? 0.4 : 1;
      if (!playing) S.chester.moving = false;
      if (st.screenFlash > 0.62 && st.hitCd > 0.5 && S.hitT <= 0) { h.shake(0.45); S.hitT = 0.5; }
      if (S.hitT > 0) S.hitT -= dt;

      // Thistle keeps close, but stops a step behind Chester so she never hides him
      {
        const th = L.thistle; let gx = th.x + th.w / 2, gy = th.y + th.h / 2;
        if (fp) { if (Math.hypot(gx - px, gy - py) < 56) { gx = px - Math.cos(p.fpa || 0) * 56; gy = py - Math.sin(p.fpa || 0) * 56; } }
        else if (Math.hypot(gx - px, gy - py) < 52) { gx = px - ((p.facing || 1) >= 0 ? 1 : -1) * 52; gy = py - 4; }
        if (S.tx == null || Math.hypot(gx - S.tx, gy - S.ty) > 400) { S.tx = gx; S.ty = gy; }
        S.tx += (gx - S.tx) * ease(9); S.ty += (gy - S.ty) * ease(9);
        h.put(S.thistle, S.tx, S.ty);
      }

      // the calm after the fight: 0 while Blacky is up, easing to 1 once he is asleep
      S.off += ((dead ? 1 : 0) - S.off) * ease(1.4);
      const on = 1 - S.off;

      // ---------- Blacky ----------
      const bx = bo.x + bo.w / 2, by = bo.y + bo.h * 0.75;          // where his feet are
      const jit = bo.shake > 0 ? 7 : 0;
      h.put(S.boss, bx + (Math.random() - 0.5) * jit, by);
      if (live) S.boss.face = px >= bx ? 1 : -1;
      S.boss.moving = live && playing;
      S.boss.lean = live ? (bo.shake > 0 ? Math.sin(t * 38) * 0.07 : 0) : 0;
      S.boss.squash = dead ? 0.84 + Math.sin(t * 1.6) * 0.025 : 1;
      const moss = Math.min(4, bo.mossLevel || 0);
      if (!S.mossCol) { S.mossCol = new THREE.Color(); S.white = new THREE.Color('#ffffff'); S.green = new THREE.Color('#86c86c'); }
      S.mossCol.copy(S.white).lerp(S.green, 0.19 * moss).multiplyScalar(bo.shake > 0.6 ? 1.35 : 1);
      S.boss.tintColor = S.mossCol;
      for (const m of S.leaves) { const want = m.userData.level <= moss ? m.userData.size : 0.001; m.userData.s += (want - m.userData.s) * ease(5); m.scale.setScalar(Math.max(0.001, m.userData.s)); m.visible = m.userData.s > 0.01; }
      for (const m of S.flowers) { const want = dead ? m.userData.size : 0.001; m.userData.s += (want - m.userData.s) * ease(2.2); m.scale.setScalar(Math.max(0.001, m.userData.s)); m.visible = m.userData.s > 0.01; }
      const headY = S.boss.height * S.boss.squash;
      S.tag.visible = live; S.tag.position.set(bx * M, headY + 0.85, by * M);
      S.pipBack.visible = live; S.pipBack.position.set(bx * M, headY + 0.3, by * M);
      S.pips.forEach((s, k) => { s.visible = live; s.position.set(bx * M + (k - 1.5) * 0.56, headY + 0.3, by * M); s.material.color.set(k < stage ? L.ELEMENTS[k].color : '#3a2a48'); });
      S.zzz.visible = S.off > 0.5; S.zzz.position.set(bx * M + 1.0, headY + 0.3 + Math.sin(t * 1.5) * 0.12, by * M);
      S.ring.material.opacity = live ? 0.3 + 0.1 * Math.sin(t * 5) : 0; h.put(S.ring, bx, by);
      // a burst of the element's colour when a shot lands
      if (stage !== S.lastStage) { if (stage > S.lastStage && stage > 0) { S.burst = 1; S.burstGlow.material.color.set(L.ELEMENTS[stage - 1].color); h.shake(0.4); } S.lastStage = stage; }
      S.burst = Math.max(0, S.burst - dt * 1.6);
      S.burstGlow.material.opacity = S.burst * 0.9; S.burstGlow.position.set(bx * M, 1.7, by * M); S.burstGlow.scale.setScalar(4 + (1 - S.burst) * 5);
      // thunder leaves him seeing stars
      S.sparks.forEach((s, k) => { const vis = live && stage >= 2; s.material.opacity = vis ? 0.9 : 0; const a = t * 3 + k * 2.094; s.position.set(bx * M + Math.cos(a) * 0.7, headY + 0.02 + Math.sin(t * 5 + k) * 0.05, by * M + Math.sin(a) * 0.28); });

      // ---------- pylons ----------
      for (const r of S.pylons) {
        const isNext = r.id === expected && playing, isDone = r.order < stage || dead;
        const standing = st.charge === r.id, amt = standing && isNext ? Math.max(0, Math.min(1, st.chargeAmt)) : 0, full = amt >= 1;
        const beat = 0.5 + 0.5 * Math.sin(t * 5 + r.k);
        r.glow.material.opacity = isNext ? 0.6 + 0.3 * beat : (isDone ? 0.3 : 0.16);
        r.pool.material.opacity = isNext ? 0.4 + 0.3 * beat : 0.08;
        r.lamp.on = isNext || isDone; r.lamp.base = isNext ? 20 : 7;
        r.fill.visible = amt > 0.01; r.fill.scale.setScalar(0.12 + 0.88 * amt); r.fillMat.opacity = full ? 0.6 + 0.3 * Math.sin(t * 12) : 0.5;
        r.bar.visible = amt > 0.01 || isDone; r.bar.scale.y = Math.max(0.02, isDone ? 1 : amt);
        r.beam.material.opacity += ((full ? 0.13 + 0.05 * Math.sin(t * 12) : 0) - r.beam.material.opacity) * ease(10);
        r.beam.visible = r.beam.material.opacity > 0.01;
        const ly = r.top + 1.9;
        r.arrow.visible = isNext && !standing; r.arrow.position.set(r.x + (r.q.x < L.W / 2 ? 0.9 : -0.9), ly + 0.25 + Math.sin(t * 4) * 0.1, r.pz);          // nudged inwards so the big label never runs off the screen edge
        r.name.visible = !r.arrow.visible && !isDone; r.name.position.set(r.x, ly, r.pz);
        r.done.visible = isDone; r.done.position.set(r.x, ly, r.pz);
        r.use.visible = full; r.use.position.set(r.x, 3.0, r.z + 0.1);
        r.notYet.visible = standing && !isNext && !isDone && live && playing; r.notYet.position.set(r.x, 2.9, r.z + 0.1);
        // the light running along the floor channel to the magic circle
        r.pulse.visible = isNext;
        if (isNext) { const c = S.channels[r.k], u = (t * 0.7) % 1; h.put(r.pulse, c[0] + (c[2] - c[0]) * u, c[1] + (c[3] - c[1]) * u); r.pulse.material.opacity = 0.9 * Math.sin(u * Math.PI); }
        const a = r.anim, lively = isNext ? 1 : 0.55;
        if (a.flames) a.flames.forEach((m, i) => { const s = m.userData.sc * (0.6 + 0.4 * lively); m.scale.set(0.8 * s * (1 + 0.1 * Math.sin(t * 13 + i * 2)), 1.25 * s * (1 + 0.16 * Math.sin(t * 17 + i * 1.7)), 1); });
        if (a.orbMat) a.orbMat.color.setScalar(isNext ? (Math.sin(t * 31) > 0.2 ? 1 : 0.6) : 0.5);
        if (a.drop) a.drop.position.y = r.top + 0.92 + Math.abs(Math.sin(t * (isNext ? 4 : 2))) * 0.16;
      }
      // Chester glows with the element while he charges it
      const charging = playing && st.charge && st.charge === expected && st.chargeAmt > 0.02;
      S.chargeGlow.material.opacity += ((charging ? 0.25 + 0.5 * st.chargeAmt : 0) - S.chargeGlow.material.opacity) * ease(10);
      if (charging) S.chargeGlow.material.color.set(L.ELEMENTS[stage].color);
      if (fp) S.chargeGlow.material.opacity = 0;          // first person: this glow would sit right on Chester's eyes; the pad and its beam of light show the charge instead
      S.chargeGlow.position.set(px * M, 1.1, py * M); S.chargeGlow.scale.setScalar(2.4 + st.chargeAmt * 1.4 + (st.chargeAmt >= 1 ? 0.3 * Math.sin(t * 12) : 0));

      // ---------- shots and punches ----------
      const prs = L.projectiles;
      for (let k = 0; k < S.shots.length; k++) {
        const o = S.shots[k], pr = prs[k], vis = !!pr;
        o.ball.visible = o.glow.visible = o.pool.visible = vis;
        if (!vis) { for (const g of o.trail) g.material.opacity = 0; o.el = null; continue; }
        if (o.el !== pr.element) { o.el = pr.element; const col = (L.ELEMENTS.find((e) => e.id === pr.element) || {}).color || '#ffffff'; o.glow.material.color.set(col); o.pool.material.color.set(col); for (const g of o.trail) g.material.color.set(col); }
        o.ball.position.set(pr.x * M, 1.0, pr.y * M); o.glow.position.copy(o.ball.position); h.put(o.pool, pr.x, pr.y);
        const sc = 2.4 + 0.5 * Math.sin(t * 30); o.glow.scale.set(sc, sc, 1);
        const tr = pr.trail || [];
        o.trail.forEach((g, i) => { const q = tr[tr.length - 2 - i * 2]; if (!q) { g.material.opacity = 0; return; } g.position.set(q.x * M, 1.0, q.y * M); g.material.opacity = 0.7 * (1 - i / o.trail.length); const s2 = 1.5 * (1 - i / (o.trail.length + 1)); g.scale.set(s2, s2, 1); });
      }
      const zs = L.bossZaps;
      for (let k = 0; k < S.zaps.length; k++) {
        const o = S.zaps[k], z = zs[k], vis = !!z;
        o.ball.visible = o.glow.visible = o.pool.visible = vis;
        if (!vis) continue;
        const y = 0.8 + Math.sin(t * 18 + k) * 0.05;
        o.ball.position.set(z.x * M, y, z.y * M); o.glow.position.set(z.x * M, y, z.y * M);
        const sc = 1.5 + 0.35 * Math.sin(t * 24 + k * 2); o.glow.scale.set(sc, sc, 1);
        h.put(o.pool, z.x, z.y);
      }

      // the Air crystal
      {
        const it = st.airCrystal, W = window.HorridorsWallet;
        const show = !!it && !it.collected && !!W && W.hasGrabpack() && !W.hasElement('air');
        S.air.group.visible = show;
        if (show) h.put(S.air, it.x + it.w / 2, it.y + it.h / 2);
      }

      // ---------- the room ----------
      const fl = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 7.3);
      S.fireMat.color.setScalar(fl * (0.45 + 0.55 * on));
      S.fireGlow.material.opacity = 0.5 * fl * (0.4 + 0.6 * on); S.firePool.material.opacity = 0.4 * fl * (0.4 + 0.6 * on);
      S.fireLamp.base = 34 * (0.4 + 0.6 * on);
      S.needle.rotation.z = (stage / 2 - 1) * 1.34 + (live ? Math.sin(t * 9) * 0.05 : 0);          // red (right) at the start, down to green (left) when he is asleep
      for (const s of S.steam) { const u = (t * 0.45 + s.ph) % 1; s.sp.position.set(s.x + Math.sin(u * 5 + s.ph * 9) * 0.12, s.y + u * 1.1, s.z); s.sp.material.opacity = 0.34 * Math.sin(u * Math.PI) * (0.35 + 0.65 * on); const sc = 0.4 + u * 0.9; s.sp.scale.set(sc, sc, 1); }
      if (S.wheels) S.wheels.forEach((m, k) => { m.rotation.z = Math.sin(t * 0.6 + k) * 0.5 * on; });
      for (const r of S.alarms) {
        const beat = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3.2 + r.ph));
        if (dead) { r.mat.color.set('#7aff8a').multiplyScalar(0.5 + 0.3 * S.off); r.glow.material.color.set('#7aff8a'); r.glow.material.opacity = 0.3; }
        else { r.mat.color.set('#ff4038').multiplyScalar(0.4 + 0.6 * beat); r.glow.material.color.set('#ff4038'); r.glow.material.opacity = 0.15 + 0.45 * beat; }
      }

      // mood: purple and tense during the fight, soft and green once he is asleep
      const wantDark = dead ? 0.9 : 0.66;
      h.dark += (wantDark - h.dark) * ease(1.5);
      h.tint = dead ? 'rgba(140,220,120,0.06)' : 'rgba(90,40,160,0.07)';
      if (fp) fpMarkersTick(h, S, L, t);
    },
  };

  // ------------------------------------------------------------------------------------------
  // Level 8: The Final Match. A torch-lit pit with the red match rings painted on the floor.
  // Mum's cage stands on the platform along the back wall (in the flat game it sits on the floor,
  // where everyone can walk through it), so Chester runs up to the foot of the platform to bash it.
  // The whole pit stays on screen, as in Level 7, so he can always see who is coming.
  // ------------------------------------------------------------------------------------------
  LV.l8 = {
    fp: true,        // can also be played through Chester's eyes
    hud: true,       // title, Horridors left, hearts, the goal line and the speaker line are painted on the flat canvas, which stays on top
    key(L) { return L.state.run || 0; },
    // The camera: how far back it stands, how much it leans towards Chester (sideways, towards the
    // near wall, towards the back wall) and how far north of the middle it looks. It leans more
    // towards the near wall, so Chester never ends up under the speaker line, the Clues and Tasks
    // buttons, or (on a touch screen) the joystick and the A and B buttons.
    cam: { keys: { far: 1.82, lx: 0.42, s: 0.45, n: 0.15, north: 44 }, touch: { far: 1.95, lx: 0.5, s: 0.6, n: 0.3, north: 30 } },
    build(h, L) {
      const THREE = h.THREE, M = h.M, A = L.ARENA, cg = L.cage;
      const S = this.s = { foes: new Map(), recs: [], shots: [], bars: [], torches: [], hearts: [], tx: null, ty: null, ix: null, iy: null, hitT: 0, bash: 0, lastBroken: 0, lastShake: 0, ding: 0, wasPlay: false, freeT: 0, calm: 0, warm: 0, seenFoe: false, zoom: 1, outX: null };
      const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0.1 }, o || {}));
      const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color, toneMapped: false }, o || {}));
      const midX = L.W / 2, midY = (A.y1 + A.y2) / 2;
      const STAGE_Y = 50, STAGE_H = 0.3;                  // the strip between the back wall and where Chester can walk is a raised platform
      const y0 = STAGE_H, cz = ((STAGE_Y + A.y1) / 2) * M;
      const cageX = cg.x + cg.w / 2;
      S.cx = midX; S.cy = midY; S.cageX = cageX; S.y0 = y0; S.stageMid = (STAGE_Y + A.y1) / 2;
      S.touch = document.body.classList.contains('has-touch');

      const solids = [
        { x: 0, y: 0, w: L.W, h: STAGE_Y },
        { x: 0, y: A.y2, w: L.W, h: L.H - A.y2 },
        { x: 0, y: 0, w: A.x1, h: L.H },
        { x: A.x2, y: 0, w: L.W - A.x2, h: L.H },
      ];

      h.world({
        width: L.W, height: L.H, solids, voidCover: true, rim: 80, wallH: h.fp ? 5.6 : 3.4,          // (first person: a high ceiling, so Mum's cage on its platform fits under it)
        seeds: [{ x: midX, y: A.y2 - 80 }],
        floors: [{ x: A.x1, y: STAGE_Y, w: A.x2 - A.x1, h: A.y2 - STAGE_Y, style: 'check', a: '#2d2836', b: '#25212d', size: 80 }],
        lamps: [],
        paint(g) {
          const rng = (() => { let a = 8088; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
          // worn patches and scuffs on the stone
          for (let k = 0; k < 40; k++) {
            const x = A.x1 + 40 + rng() * (A.x2 - A.x1 - 80), y = A.y1 + 30 + rng() * (A.y2 - A.y1 - 60), r = 26 + rng() * 46;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            gr.addColorStop(0, k % 3 ? 'rgba(0,0,0,0.2)' : 'rgba(150,120,170,0.09)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
          }
          // a stone step with brass studs along the foot of the platform
          g.fillStyle = '#17131d'; g.fillRect(A.x1, A.y1, A.x2 - A.x1, 10);
          g.fillStyle = '#b8863a'; for (let x = A.x1 + 20; x < A.x2; x += 40) { g.beginPath(); g.arc(x, A.y1 + 5, 2.6, 0, 6.3); g.fill(); }
          // the match rings
          g.save(); g.translate(midX, midY);
          const halo = g.createRadialGradient(0, 0, 30, 0, 0, 330);
          halo.addColorStop(0, 'rgba(227,77,111,0.13)'); halo.addColorStop(0.75, 'rgba(227,77,111,0.06)'); halo.addColorStop(1, 'rgba(227,77,111,0)');
          g.fillStyle = halo; g.beginPath(); g.arc(0, 0, 330, 0, 6.3); g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 320, 0, 6.3); g.stroke();
          g.strokeStyle = 'rgba(236,84,118,0.85)'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 320, 0, 6.3); g.stroke();
          g.strokeStyle = 'rgba(255,214,120,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 306, 0, 6.3); g.stroke();
          g.strokeStyle = 'rgba(236,84,118,0.6)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 200, 0, 6.3); g.stroke();
          // little marks between the rings
          for (let k = 0; k < 24; k++) {
            const a = k / 24 * 6.2832; g.save(); g.rotate(a); g.translate(260, 0);
            g.fillStyle = k % 2 ? 'rgba(255,214,120,0.45)' : 'rgba(236,84,118,0.55)';
            g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, -8); g.lineTo(14, 0); g.lineTo(0, 8); g.closePath(); g.fill(); g.restore();
          }
          // a star in the middle
          g.fillStyle = 'rgba(236,84,118,0.5)'; g.strokeStyle = 'rgba(255,214,120,0.6)'; g.lineWidth = 3;
          g.beginPath();
          for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 46 : 110; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          g.closePath(); g.fill(); g.stroke();
          g.restore();
          // where to stand to bash the cage: a worn plate at the foot of the platform
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cageX - 96, A.y1 + 12, 192, 70);
          g.strokeStyle = 'rgba(255,214,120,0.55)'; g.lineWidth = 3; g.setLineDash([14, 9]); g.strokeRect(cageX - 92, A.y1 + 16, 184, 62); g.setLineDash([]);
          // two drain grates
          for (const gx of [midX - 520, midX + 520]) {
            g.fillStyle = '#0f0b14'; g.fillRect(gx - 26, A.y2 - 90, 52, 30);
            g.strokeStyle = '#4a4258'; g.lineWidth = 2; g.strokeRect(gx - 26, A.y2 - 90, 52, 30);
            for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(gx - 20 + i * 8, A.y2 - 86); g.lineTo(gx - 20 + i * 8, A.y2 - 64); g.stroke(); }
          }
        },
      });

      // ---------- the platform along the back wall ----------
      const b = h.batch();
      const x1m = A.x1 * M, x2m = A.x2 * M, wm = x2m - x1m, cxm = (x1m + x2m) / 2;
      h.box(b, cxm, STAGE_H / 2, cz, wm, STAGE_H, (A.y1 - STAGE_Y) * M, '#2c2734', null, '#3d3747');
      const wallZ = STAGE_Y * M + 0.03;
      const iron = std('#4a4654', { roughness: 0.5, metalness: 0.55 }), brass = std('#c8963c', { roughness: 0.4, metalness: 0.6 });
      const add = (geo, mat, x, y, z, rx, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; m.castShadow = true; h.add(m); return m; };

      // ---------- Mum's cage ----------
      const CH = 3.2, gx = cageX * M, cw = cg.w * M;
      const zb = (STAGE_Y + 10) * M, zf = (A.y1 - 8) * M, cd = zf - zb, czc = (zb + zf) / 2;
      S.cageFront = zf; S.cageTop = y0 + CH;
      {
        h.box(b, gx, y0 + 0.04, czc, cw + 0.2, 0.08, cd + 0.2, '#2a2630', null, '#34303c');             // floor plate
        // no roof: the camera looks down from above, and Mum has to be seen. Just a rail round the top.
        h.box(b, gx, y0 + CH, zb, cw + 0.14, 0.12, 0.12, '#3a3644');
        for (const sx of [-1, 1]) h.box(b, gx + sx * cw / 2, y0 + CH, czc, 0.12, 0.12, cd + 0.14, '#3a3644');
        for (const sx of [-1, 1]) for (const z of [zb, zf]) h.box(b, gx + sx * cw / 2, y0 + CH / 2, z, 0.14, CH, 0.14, '#3a3644');
        h.box(b, gx, y0 + 0.2, zf, cw, 0.09, 0.09, '#3a3644'); h.box(b, gx, y0 + CH, zf, cw + 0.14, 0.12, 0.12, '#3a3644');
        for (let k = 1; k < 10; k++) h.box(b, gx - cw / 2 + k * cw / 10, y0 + CH / 2, zb, 0.07, CH, 0.07, '#3a3644');          // back bars
        for (const sx of [-1, 1]) for (let k = 1; k < 5; k++) h.box(b, gx + sx * cw / 2, y0 + CH / 2, zb + k * cd / 5, 0.07, CH, 0.07, '#3a3644');   // side bars
        // the front bars stand on their own, so they can bend and break
        const N = 12, barGeo = new THREE.CylinderGeometry(0.055, 0.055, CH - 0.1, 8); barGeo.translate(0, (CH - 0.1) / 2, 0);
        for (let k = 0; k < N; k++) {
          const m = add(barGeo, iron, gx - cw / 2 + (k + 0.5) * cw / N, y0 + 0.05, zf + 0.02);
          const grp = k === 0 || k === N - 1 ? 0 : k <= 3 ? 1 : k >= 8 ? 2 : 3;          // 1 = left bunch, 2 = right bunch, 3 = the middle
          S.bars.push({ m, grp, k, side: k < N / 2 ? 1 : -1, rx: 0, rz: 0 });
        }
        // a big brass padlock on the front
        const lock = new THREE.Group(); lock.position.set(gx, y0 + 1.25, zf + 0.12);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.14), brass); body.castShadow = true; lock.add(body);
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 16, Math.PI), iron); loop.position.y = 0.18; lock.add(loop);
        const hole = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), basic('#17121c')); hole.position.set(0, -0.02, 0.075); lock.add(hole);
        h.add(lock); S.lock = lock;
        // the sign on top
        const sign = canvasTexture(THREE, 256, 96, (c, w, hh) => {
          c.fillStyle = '#e34d6f'; c.fillRect(0, 0, w, hh);
          c.strokeStyle = '#1a0612'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, hh - 10);
          c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 66px Arial'; c.fillText('MUM', w / 2, hh / 2 + 4);
        });
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), basic('#ffffff', { map: sign })); sm.position.set(gx, y0 + CH + 0.5, zf + 0.06); sm.rotation.x = -0.35; h.add(sm);
        h.box(b, gx - 0.5, y0 + CH + 0.16, zf + 0.02, 0.06, 0.24, 0.06, '#3a3644'); h.box(b, gx + 0.5, y0 + CH + 0.16, zf + 0.02, 0.06, 0.24, 0.06, '#3a3644');
      }

      // ---------- torches: four on the back wall (where the flat game has them) and two on each side wall ----------
      const flameTex = canvasTexture(THREE, 96, 128, (g, w, hh) => {
        g.clearRect(0, 0, w, hh);
        const paint = (c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2, hh * (1 - k) + 4); g.bezierCurveTo(w / 2 + w * 0.5 * k, hh * (1 - 0.45 * k), w / 2 + w * 0.42 * k, hh - 4, w / 2, hh - 4); g.bezierCurveTo(w / 2 - w * 0.42 * k, hh - 4, w / 2 - w * 0.5 * k, hh * (1 - 0.45 * k), w / 2, hh * (1 - k) + 4); g.fill(); };
        paint('#ff5a2a', 0.96); paint('#ff9a3a', 0.74); paint('#ffd84a', 0.52); paint('#fff6c8', 0.28);
      });
      const torch = (x, y, z, lx, ly, power, big) => {
        const k = big ? 1 : 0.8;
        h.box(b, x, y - 0.3 * k, z, 0.09, 0.6 * k, 0.09, '#5c4428');                 // the wooden handle
        h.cyl(b, x, y + 0.02, z, 0.17 * k, 0.1 * k, 0.2 * k, '#3d3846', 10, '#17121c');   // the iron cup
        h.box(b, x, y - 0.42 * k, z - 0.06, 0.2, 0.07, 0.16, '#3d3846');             // the bracket on the wall
        const flames = [[0, 1], [-0.1, 0.6], [0.11, 0.68]].map(([dx, sc]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, toneMapped: false })); m.center.set(0.5, 0); m.position.set(x + dx * k, y + 0.08, z + 0.02); m.userData.sc = sc * k; h.add(m); return m; });
        const glow = h.glow('#ff9a3a', 2.6 * k, { sprite: true, opacity: 0.5 }); glow.position.set(x, y + 0.35, z + 0.05);
        const pool = h.glow('#ff9a3a', big ? 7 : 5, { opacity: 0.3 }); h.put(pool, lx, ly);
        const lamp = h.lamp({ x: lx, y: ly, color: '#ffb060', power, flicker: false, fixture: false });
        S.torches.push({ flames, glow, pool, lamp, power, ph: S.torches.length * 1.7 });
      };
      for (const tx of [200, 600, 1000, 1400]) torch(tx * M, 2.45, wallZ + 0.16, tx, A.y1 + 40, 26, true);
      for (const ty of [330, 620]) { torch(A.x1 * M + 0.16, 2.3, ty * M, A.x1 + 70, ty, 15, false); torch(A.x2 * M - 0.16, 2.3, ty * M, A.x2 - 70, ty, 15, false); }

      // ---------- on the back wall: two banners ----------
      {
        const banner = canvasTexture(THREE, 256, 352, (c, w, hh) => {
          c.clearRect(0, 0, w, hh);
          c.beginPath(); c.moveTo(8, 8); c.lineTo(w - 8, 8); c.lineTo(w - 8, hh - 60); c.lineTo(w / 2, hh - 8); c.lineTo(8, hh - 60); c.closePath();
          const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#8c1f3a'); gr.addColorStop(0.5, '#b82c4e'); gr.addColorStop(1, '#8c1f3a');
          c.fillStyle = gr; c.fill(); c.strokeStyle = '#f2c860'; c.lineWidth = 8; c.stroke();
          c.fillStyle = '#f2c860'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = 'bold 44px Arial'; c.fillText('THE', w / 2, 62);
          c.font = 'bold 60px Arial'; c.fillText('FINAL', w / 2, 122); c.fillText('MATCH', w / 2, 186);
          c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 16 : 38; c.lineTo(w / 2 + Math.cos(a) * r, 258 + Math.sin(a) * r); } c.closePath(); c.fill();
          c.fillStyle = '#5c4428'; c.fillRect(0, 0, w, 14);
        });
        const mat = new THREE.MeshBasicMaterial({ map: banner, transparent: true, alphaTest: 0.3, toneMapped: false, color: '#d8ccd4' });
        for (const bx of [400, 1200]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.4), mat); m.position.set(bx * M, 1.95, wallZ + 0.02); h.add(m); }
      }

      // ---------- on the platform: pillars, the bell, the round card, a stool and bucket, crates and barrels ----------
      for (const px of [300, 1300]) {
        const x = px * M;
        h.box(b, x, y0 + 0.12, cz - 0.3, 0.9, 0.24, 0.9, '#5a5466', null, '#6c6678');
        h.cyl(b, x, y0 + 1.5, cz - 0.3, 0.32, 0.32, 2.6, '#6a6476', 14);
        h.box(b, x, y0 + 2.9, cz - 0.3, 0.9, 0.24, 0.9, '#5a5466', null, '#6c6678');
      }
      {
        // the bell that starts the match
        const x = 950 * M, z = cz + 0.35;
        h.box(b, x, y0 + 0.75, z, 0.1, 1.5, 0.1, '#6a4a2a'); h.box(b, x + 0.22, y0 + 1.46, z, 0.56, 0.08, 0.08, '#6a4a2a'); h.box(b, x, y0 + 0.05, z, 0.5, 0.1, 0.4, '#5c4428');
        const bell = new THREE.Group(); bell.position.set(x + 0.42, y0 + 1.42, z);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 10, 0, 6.2832, 0, 1.5708), brass); dome.position.y = -0.34; dome.castShadow = true; bell.add(dome);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 18), brass); rim.position.y = -0.34; bell.add(rim);
        const clap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), iron); clap.position.y = -0.42; bell.add(clap);
        h.add(bell); S.bell = bell;
        S.dingLabel = h.label('DING!', { size: 0.8, color: '#ffe07a', glow: '#ff9a3a' }); S.dingLabel.visible = false;
        S.bellPos = [x + 0.42, y0 + 2.0, z];
      }
      {
        // the round card on a stand
        const card = canvasTexture(THREE, 192, 144, (c, w, hh) => {
          c.fillStyle = '#f4eee0'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#17121c'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, hh - 8);
          c.fillStyle = '#17121c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 34px Arial'; c.fillText('ROUND', w / 2, 40);
          c.fillStyle = '#e34d6f'; c.font = 'bold 84px Arial'; c.fillText('8', w / 2, 98);
        });
        const x = 640 * M, z = cz + 0.3;
        h.box(b, x - 0.2, y0 + 0.6, z - 0.12, 0.06, 1.2, 0.06, '#6a4a2a', [0.14, 0, 0.1]); h.box(b, x + 0.2, y0 + 0.6, z - 0.12, 0.06, 1.2, 0.06, '#6a4a2a', [0.14, 0, -0.1]);
        const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.72), basic('#e8e0d8', { map: card })); cm.position.set(x, y0 + 1.25, z); cm.rotation.x = -0.3; h.add(cm);
        // a corner stool, a bucket and a towel
        const sx = 520 * M;
        h.cyl(b, sx, y0 + 0.5, cz + 0.3, 0.26, 0.26, 0.08, '#c8303a', 14, '#e0485a'); h.cyl(b, sx, y0 + 0.24, cz + 0.3, 0.05, 0.05, 0.48, '#9aa0aa', 8);
        h.cyl(b, sx, y0 + 0.02, cz + 0.3, 0.2, 0.2, 0.04, '#9aa0aa', 12);
        h.cyl(b, sx + 0.6, y0 + 0.18, cz + 0.4, 0.2, 0.15, 0.36, '#7a8698', 12, '#4a9ae0');
        h.box(b, sx + 0.6, y0 + 0.38, cz + 0.56, 0.3, 0.05, 0.16, '#f4eee0', [0.5, 0, 0]);
      }
      for (const [px, hh2, col] of [[150, 0.9, '#7a4a2a'], [1110, 0.9, '#6a3f24'], [1450, 0.9, '#7a4a2a'], [1490, 0.9, '#6a3f24']]) {
        const x = px * M, z = cz + (px === 1490 ? 0.5 : 0);
        h.cyl(b, x, y0 + hh2 / 2, z, 0.34, 0.34, hh2, col, 14, h.shade(col, 1.25));
        h.cyl(b, x, y0 + 0.2, z, 0.36, 0.36, 0.05, '#3d3846', 14); h.cyl(b, x, y0 + 0.7, z, 0.36, 0.36, 0.05, '#3d3846', 14);
      }
      for (const [px, sz, rot] of [[120, 0.7, 0.2], [210, 0.85, -0.15], [1380, 0.8, 0.12]]) { const x = px * M; h.box(b, x, y0 + sz / 2, cz - (px === 120 ? -0.5 : 0.2), sz, sz, sz, '#8a6a42', [0, rot, 0], '#a07c50'); }
      h.mesh(b, true);

      // ---------- the Horridors: their pictures wait off stage until the flat game sends them in ----------
      // (from above they are built big, because the pit is seen from far back; through Chester's eyes they are the sizes he met them at in the earlier levels)
      const HT = h.fp ? { socky: 2.2, expre: 2.4, exlena: 2.5, drip: 1.9 } : { socky: 3.2, expre: 3.4, exlena: 3.5, drip: 2.6 }, GHOST = { socky: '#8ae0ff', expre: '#ffb070', exlena: '#ff8ac8', drip: '#9af0dc' };
      const mkSprite = (color, sx, sy, ro) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color, depthTest: false, depthWrite: false, toneMapped: false })); s.scale.set(sx, sy, 1); s.renderOrder = ro; s.visible = false; h.add(s); return s; };
      S.mkFoe = (kind) => {
        const def = L.ENEMY_DEFS[kind];
        const ch = h.char(L.ENEMY_CHAR[kind], HT[kind] || 2.6, GHOST[kind]); ch.auto = false; ch.visible = false;
        const tag = h.label(def.name, { size: 0.5, color: '#ffffff', glow: def.color }); tag.visible = false;
        const back = mkSprite('#0a0612', 1.6, 0.24, 60), fill = mkSprite('#6ee870', 1.5, 0.14, 61); fill.center.set(0, 0.5);
        const ring = h.glow(def.color, 3.4, { opacity: 0.3 }); ring.visible = false;
        const puff = h.glow(def.color, 4, { sprite: true, opacity: 0 }); puff.visible = false;
        const r = { kind, def, ch, tag, back, fill, ring, puff, e: null, age: 0 };
        S.recs.push(r); return r;
      };
      for (const kind of ['drip', 'expre', 'socky', 'exlena', 'drip', 'drip']) S.mkFoe(kind);

      // ---------- blasts, ink and the Horridors' shots ----------
      const ballGeo = new THREE.SphereGeometry(1, 12, 8);
      for (let k = 0; k < 40; k++) {
        const mat = basic('#ffffff'); const ball = new THREE.Mesh(ballGeo, mat); h.add(ball);
        const glow = h.glow('#ffffff', 1.8, { sprite: true, opacity: 0.85 });
        const pool = h.glow('#ffffff', 2.6, { opacity: 0.5 });
        ball.visible = glow.visible = pool.visible = false;
        S.shots.push({ ball, mat, glow, pool, sig: '' });
      }

      // ---------- Mum, and what happens when she is free ----------
      S.mum = h.char('mum', 2.9, '#ffd0e0'); S.mum.auto = false;
      S.mumGlow = h.glow('#ffd0a0', 3.2, { sprite: true, opacity: 0.22 }); S.mumGlow.position.set(gx, y0 + 1.5, czc);
      S.mumPool = h.glow('#ffd8a0', 6, { opacity: 0 });
      S.mumLamp = h.lamp({ x: cageX, y: S.stageMid, color: '#ffd0a0', power: 9, flicker: false, fixture: false });
      for (let k = 0; k < 5; k++) { const s = h.label('\u2665', { size: 0.5, color: '#ff7aa8', glow: '#ff3a78' }); s.visible = false; S.hearts.push(s); }
      S.bashGlow = h.glow('#fff0b0', 4, { sprite: true, opacity: 0 });
      S.pad = h.glow('#ffe07a', 4.6, { opacity: 0 }); h.put(S.pad, cageX, A.y1 + 46);
      S.arrow = h.label('\u25B2 MUM', { size: 0.8, color: '#ffffff', glow: '#ffb040' }); S.arrow.visible = false;
      S.use = h.label(S.touch ? 'TAP A' : 'PRESS E', { size: 0.62, color: '#ffffff', bg: 'rgba(10,6,18,0.85)' }); S.use.visible = false;

      // ---------- Chester's side ----------
      S.pow = h.glow('#fff6c0', 1.5, { sprite: true, opacity: 0 });
      S.orb = h.glow('#ffffff', 0.8, { sprite: true, opacity: 0 });
      S.centre = h.lamp({ x: midX, y: midY, color: '#ff9ab0', power: 16, flicker: false, fixture: false });
      S.me = h.glow('#8ad8ff', 2.6, { opacity: 0.4 });          // a soft ring under Chester, so he is easy to find in a crowd
      S.inky = h.char('inkybin', 1.9, '#9affc8'); S.inky.autoFace = false;
      S.thistle = h.char('thistle', 2.1, '#ffe07a');          // a little bigger than usual: this room is seen from far back
      S.chester = h.char('chester', 2.05, '#bfe8ff'); S.chester.autoFace = false; S.chester.self = true;
      if (h.fp) fpMarkers(h, S);
      h.dark = 0.7; h.torch = 0.9;
      h.camScale = this.cam.keys.far; h.fogScale = 2.2;
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, M = h.M, A = L.ARENA, cg = L.cage, EL = L.ELEMENTS;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const ease = (k) => 1 - Math.exp(-k * dt);
      const playing = st.scene === 'play', freed = !!st.motherFreed;
      const face = (p.facing || 1) >= 0 ? 1 : -1;
      const left = L.left(), allDown = playing && left === 0 && !freed;

      // camera: the whole pit, leaning a little towards Chester. A narrow picture stands further back.
      // On a touch screen the joystick and the A and B buttons sit over the bottom corners, so the camera
      // stands a touch further back and leans more.
      const C = S.touch ? this.cam.touch : this.cam.keys, asp = h.aspect || 1.6, far = C.far;
      // When the fight is over and Chester is at the cage the camera comes in closer, and closer still when Mum is free.
      const nearCage = px > cg.x - 30 && px < cg.x + cg.w + 30 && py > cg.y - 30 && py < cg.y + cg.h + 60;
      S.zoom += ((freed ? 0.64 : (allDown && nearCage ? 0.82 : 1)) - S.zoom) * ease(freed ? 1.1 : 2);
      h.camScale = Math.max(far, far * 1.6 / asp) * S.zoom;
      const zf = Math.max(0, Math.min(1, (1 - S.zoom) / 0.36));
      const fx = S.cx + (px - S.cx) * C.lx, fy = S.cy - C.north + (py - S.cy) * (py > S.cy ? C.s : C.n);
      const cxm = (S.cageX + Math.max(S.cageX - 160, Math.min(S.cageX + 160, px))) / 2, cym = A.y1 + 50;
      const fp = h.fp, la = typeof p.fpa === 'number' ? p.fpa : 0, lc = Math.cos(la), ls = Math.sin(la);
      if (fp) { h.focus(px, py); fpLook(h, p, playing); }
      else h.focus(fx + (cxm - fx) * zf, fy + (cym - fy) * zf);

      // the bell rings when the match starts and whenever another Horridor comes in
      if (playing && !S.wasPlay) S.ding = 1.5;
      S.wasPlay = playing;
      S.ding = Math.max(0, S.ding - dt);
      S.bell.rotation.z = Math.sin(t * 16) * 0.4 * Math.min(1, S.ding);
      S.dingLabel.visible = S.ding > 0.05;
      if (S.dingLabel.visible) { S.dingLabel.position.set(S.bellPos[0], S.bellPos[1] + (1.5 - S.ding) * 0.5, S.bellPos[2]); S.dingLabel.material.opacity = Math.min(1, S.ding * 2); }

      // a knock: the picture shakes a little (gently, this is for a young player)
      const sh = st.screenShake || 0;
      if (sh > S.lastShake + 0.05) h.shake(Math.min(0.45, 0.2 + sh * 0.3));
      S.lastShake = sh;

      // ---------- Chester (he blinks for a moment after he is hit, and leans into a punch) ----------
      const pk = Math.max(0, Math.min(1, (p.punchT || 0) / 0.25));
      h.put(S.chester, px + face * 9 * pk, py + 6);
      h.put(S.me, px, py + 6); S.me.material.opacity = fp ? 0 : 0.34 + 0.08 * Math.sin(t * 4);
      S.chester.face = face;
      S.chester.lean = -face * 0.24 * pk;
      S.chester.alpha = st.hitCd > 0 && Math.sin(t * 30) > 0 ? 0.4 : 1;
      if (!playing) S.chester.moving = false;
      S.pow.material.opacity = pk * 0.95; S.pow.position.set((px + face * 40) * M, 1.05, py * M + 0.05); S.pow.scale.setScalar(0.9 + (1 - pk) * 1.3);
      if (fp) { S.pow.position.set((px + lc * 46) * M, 1.0, (py + ls * 46) * M); S.pow.scale.setScalar(0.5 + (1 - pk) * 0.7); }          // first person: the punch lands just in front of his eyes
      // the next blast waits by his hand, in its element's colour
      {
        const el = EL[p.elemIdx || 0], show = playing && !freed && !!el;
        const ready = (p.blastCd || 0) <= 0;
        S.orb.material.opacity += ((show ? (ready ? 0.95 : 0.3) : 0) - S.orb.material.opacity) * ease(12);
        if (el) S.orb.material.color.set(el.color);
        S.orb.position.set((px - face * 16) * M, 1.5 + Math.sin(t * 5) * 0.06, py * M + 0.04);
        S.orb.scale.setScalar(ready ? 0.8 + 0.08 * Math.sin(t * 8) : 0.5);
        // first person: the blast waits low in front of him on the right, like something held in his hand
        if (fp) { S.orb.position.set((px + lc * 26 - ls * 13) * M, 0.92 + Math.sin(t * 5) * 0.02, (py + ls * 26 + lc * 13) * M); S.orb.scale.setScalar(ready ? 0.3 + 0.03 * Math.sin(t * 8) : 0.18); }
      }

      // Thistle and Inky Bin keep close, but stand a step behind Chester so they never hide him
      {
        const th = L.thistle; let gx = th.x + th.w / 2, gy = th.y + th.h / 2;
        if (fp) { if (Math.hypot(gx - px, gy - py) < 60) { gx = px - lc * 60 + ls * 26; gy = py - ls * 60 - lc * 26; } }
        else if (Math.hypot(gx - px, gy - py) < 56) { gx = px - face * 56; gy = py - 4; }
        if (S.tx == null || Math.hypot(gx - S.tx, gy - S.ty) > 400) { S.tx = gx; S.ty = gy; }
        S.tx += (gx - S.tx) * ease(9); S.ty += (gy - S.ty) * ease(9);
        h.put(S.thistle, S.tx, S.ty);
        S.thistle.alpha = th.hurtT > 0 && Math.sin(t * 30) > 0 ? 0.45 : 1;
        const ib = L.inkybin; let ix = ib.x + ib.w / 2, iy = ib.y + ib.h / 2;
        if (fp) { if (Math.hypot(ix - px, iy - py) < 100) { ix = px - lc * 104 - ls * 30; iy = py - ls * 104 + lc * 30; } }
        else if (Math.hypot(ix - px, iy - py) < 100) { ix = px - face * 108; iy = py + 16; }
        ix = Math.max(A.x1 + 30, Math.min(A.x2 - 30, ix)); iy = Math.min(A.y2 - 14, iy);
        if (S.ix == null || Math.hypot(ix - S.ix, iy - S.iy) > 400) { S.ix = ix; S.iy = iy; }
        S.ix += (ix - S.ix) * ease(7); S.iy += (iy - S.iy) * ease(7);
        h.put(S.inky, S.ix, S.iy);
        S.inky.face = face; S.inky.hover = 0.05 + Math.abs(Math.sin((ib.bob || 0) * 0.9)) * 0.1;
        S.inky.alpha = ib.hurtT > 0 && Math.sin(t * 30) > 0 ? 0.45 : 1;
      }

      // ---------- the Horridors ----------
      // first let go of any picture whose Horridor has left the fight (the flat game starts the fight again after a knock-out)
      for (const r of S.recs) if (r.e && L.enemies.indexOf(r.e) < 0) {
        S.foes.delete(r.e); r.e = null;
        r.ch.visible = r.tag.visible = r.back.visible = r.fill.visible = r.ring.visible = r.puff.visible = false;
      }
      for (const e of L.enemies) {
        let r = S.foes.get(e);
        if (!r) {
          r = S.recs.find((q) => !q.e && q.kind === e.kind) || S.mkFoe(e.kind);
          r.e = e; r.age = 0; S.foes.set(e, r);
          if (S.seenFoe && playing) S.ding = 1.2;          // ding: here comes another one
          S.seenFoe = true;
        }
        r.age += dt;
        const ch = r.ch, fx = e.x + e.w / 2, fy = e.y + e.h * 0.55;          // feet a little below the middle of its box, so Chester stands in front when they are side by side
        const k = e.dead ? Math.max(0, e.deadT / 1.2) : 1;
        const pop = Math.min(1, r.age / 0.4), grow = 1 - Math.pow(1 - pop, 3);
        ch.visible = k > 0.02;
        h.put(ch, fx, fy);
        if (!e.dead) ch.face = px >= fx ? 1 : -1;
        ch.moving = !e.dead && playing;
        ch.alpha = k;
        ch.lean = e.dead ? (1 - k) * 0.9 * ch.face : (e.hurtT > 0 ? Math.sin(t * 40) * 0.05 : 0);
        ch.squash = e.dead ? 0.55 + 0.45 * k : 0.25 + 0.75 * grow;
        ch.tint = !e.dead && e.hurtT > 0 ? 1 + Math.min(1, e.hurtT * 4) * 0.7 : 1;
        const live = !e.dead, head = ch.height * ch.squash + 0.3, ex = fx * M, ez = fy * M;
        r.tag.visible = live && pop >= 1; r.tag.position.set(ex, head + 0.5, ez);
        r.back.visible = r.fill.visible = live && pop >= 1;
        const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
        r.back.position.set(ex, head + 0.1, ez);
        r.fill.position.set(ex - 0.75, head + 0.1, ez); r.fill.scale.set(Math.max(0.001, 1.5 * ratio), 0.14, 1);
        r.fill.material.color.set(ratio > 0.6 ? '#6ee870' : ratio > 0.3 ? '#ffd84a' : '#e34d6f');
        r.ring.visible = k > 0.02; h.put(r.ring, fx, fy); r.ring.material.opacity = (live ? 0.26 + 0.08 * Math.sin(t * 5 + fx) : 0.5 * k); r.ring.scale.setScalar(live ? 3.4 : 3.4 + (1 - k) * 3);
        // a puff of light when it arrives, and another when it goes down
        const puffA = live ? (1 - pop) * 0.8 : k * (1 - k) * 2.4;
        r.puff.visible = puffA > 0.02; r.puff.material.opacity = puffA; r.puff.position.set(ex, 1.3, ez); r.puff.scale.setScalar(live ? 2 + pop * 3 : 3 + (1 - k) * 4);
      }

      // ---------- blasts, ink and the Horridors' shots ----------
      const prs = L.projectiles;
      for (let k = 0; k < S.shots.length; k++) {
        const o = S.shots[k], pr = prs[k], vis = !!pr;
        o.ball.visible = o.glow.visible = o.pool.visible = vis;
        if (!vis) { o.sig = ''; continue; }
        const mine = pr.team === 'ally', blast = mine && !!pr.element;
        const sig = blast ? pr.color : (mine ? 'ink' : 'foe');
        if (sig !== o.sig) {
          o.sig = sig;
          o.mat.color.set(blast ? '#ffffff' : mine ? '#3a1a5c' : '#eaf6ff');
          const gc = blast ? pr.color : mine ? '#8a4ae0' : '#6fbfff';
          o.glow.material.color.set(gc); o.pool.material.color.set(gc);
        }
        const r = Math.max(0.16, (pr.r || 8) * M * (blast ? 1.0 : mine ? 1.1 : 1.5));
        const y = (mine ? 1.0 : 0.85) + Math.sin(t * 18 + k) * 0.04;
        o.ball.scale.setScalar(r); o.ball.position.set(pr.x * M, y, pr.y * M); o.glow.position.copy(o.ball.position);
        const sc = r * (blast ? 7 : mine ? 5 : 3.6) * (1 + 0.14 * Math.sin(t * 26 + k * 2)); o.glow.scale.set(sc, sc, 1);
        o.glow.material.opacity = blast ? 0.9 : mine ? 0.55 : 0.6;
        h.put(o.pool, pr.x, pr.y); o.pool.scale.setScalar(r * (blast ? 9 : 6)); o.pool.material.opacity = blast ? 0.55 : 0.32;
      }

      // ---------- Mum's cage ----------
      const broken = st.cageBroken || 0;
      if (broken !== S.lastBroken) { if (broken > S.lastBroken) S.bash = 1; S.lastBroken = broken; }
      S.bash = Math.max(0, S.bash - dt * 2.2);
      S.bashGlow.material.opacity = S.bash * 0.9; S.bashGlow.position.set(S.cageX * M, S.y0 + 1.4, S.cageFront + 0.3); S.bashGlow.scale.setScalar(3 + (1 - S.bash) * 4);
      for (const bar of S.bars) {
        let rx = 0, rz = 0;
        if (bar.grp === 1 && broken >= 1) { rx = broken >= 3 ? 0.7 : 0.42; rz = (broken >= 3 ? 0.5 : 0.2) + (3 - bar.k) * 0.06; }
        else if (bar.grp === 2 && broken >= 2) { rx = broken >= 3 ? 0.7 : 0.42; rz = -((broken >= 3 ? 0.5 : 0.2) + (bar.k - 8) * 0.06); }
        else if (bar.grp === 3 && broken >= 3) { rx = 0.5 + (bar.k % 2) * 0.14; rz = bar.side * (1.28 + (bar.k % 2) * 0.1); }
        else if (bar.grp === 3 && broken >= 1) { rx = 0.05 * broken; }
        bar.rx += (rx - bar.rx) * ease(9); bar.rz += (rz - bar.rz) * ease(9);
        const rattle = S.bash > 0.2 ? Math.sin(t * 60 + bar.k) * 0.03 * S.bash : 0;
        bar.m.rotation.set(bar.rx, 0, bar.rz + rattle);
      }
      S.lock.visible = broken < 3;
      S.lock.rotation.z = Math.sin(t * 50) * 0.25 * S.bash + (broken === 2 ? 0.3 : 0);
      {
        const near = nearCage;
        const beat = 0.5 + 0.5 * Math.sin(t * 5);
        S.pad.material.opacity += ((allDown ? 0.35 + 0.3 * beat : 0) - S.pad.material.opacity) * ease(6);
        S.arrow.visible = allDown && !near; S.arrow.position.set(S.cageX * M, 1.2 + Math.sin(t * 4) * 0.12, (A.y1 + 60) * M);          // over the plate at the foot of the cage, where it stays on screen from anywhere in the pit
        S.use.visible = allDown && near; S.use.position.set(S.cageX * M, 1.3, (A.y1 + 96) * M);
      }

      // ---------- Mum: behind the bars until the cage is open, then she steps down to Chester ----------
      {
        if (freed) S.freeT += dt; else S.freeT = 0;
        const u0 = Math.max(0, Math.min(1, (S.freeT - 1.0) / 2.2)), u = u0 * u0 * (3 - 2 * u0);
        const inY = A.y1 - 22, outY = A.y1 + 44;          // just behind the front bars: her picture leans back to face the camera, and further in her head would go through the back wall
        // she steps down on the side Chester is facing: Thistle and Inky Bin stand behind him, so that side is clear
        if (!freed) S.outX = null;
        else if (S.outX == null) { let ox = Math.max(S.cageX - 90, Math.min(S.cageX + 90, px + face * 78)); if (Math.abs(ox - px) < 56) ox = Math.abs(S.cageX - px) >= 56 ? S.cageX : px - face * 78; S.outX = ox; }
        const outX = S.outX == null ? S.cageX : S.outX;
        const mx = S.cageX + (outX - S.cageX) * u, my = inY + (outY - inY) * u;
        const down = Math.max(0, Math.min(1, (my - (A.y1 - 14)) / 30));
        h.put(S.mum, mx, my); S.mum.y = S.y0 * (1 - down);
        S.mum.moving = u0 > 0 && u0 < 1;
        S.mum.face = px >= mx ? 1 : -1;
        S.mum.tint = freed ? 1 : 0.82;
        S.mum.lean = !freed && S.bash > 0.2 ? Math.sin(t * 30) * 0.03 : 0;
        S.warm += ((freed ? 1 : 0) - S.warm) * ease(1.2);
        S.mumGlow.position.set(mx * M, S.mum.y + 1.5, my * M); S.mumGlow.material.opacity = 0.22 + 0.4 * S.warm; S.mumGlow.scale.setScalar(3.2 + 2 * S.warm);
        h.put(S.mumPool, mx, my); S.mumPool.material.opacity = 0.5 * S.warm;
        S.mumLamp.base = 9 + 26 * S.warm;
        S.hearts.forEach((s, i) => {
          const on = freed && u0 >= 1; s.visible = on; if (!on) return;
          const c = (t * 0.5 + i / S.hearts.length) % 1;
          s.position.set(mx * M + Math.sin(i * 2.4 + t * 1.3) * 0.7, 2.4 + c * 1.6, my * M); s.material.opacity = Math.sin(c * Math.PI);
        });
      }

      // ---------- torches and mood ----------
      S.calm += ((left === 0 ? 1 : 0) - S.calm) * ease(1.2);
      for (const r of S.torches) {
        const fl = 0.82 + 0.18 * Math.sin(t * 11 + r.ph) * Math.sin(t * 7.3 + r.ph * 2);
        r.flames.forEach((m, i) => { const s = m.userData.sc; m.scale.set(0.8 * s * (1 + 0.1 * Math.sin(t * 13 + i * 2 + r.ph)), 1.25 * s * (1 + 0.16 * Math.sin(t * 17 + i * 1.7 + r.ph)), 1); });
        r.glow.material.opacity = 0.5 * fl; r.pool.material.opacity = 0.3 * fl; r.lamp.base = r.power * fl;
      }
      S.centre.base = 16 * (1 - 0.5 * S.calm);
      // tense and red while the Horridors are up, quiet once they are down, warm when Mum is free
      const wantDark = freed ? 0.84 : (left === 0 ? 0.78 : 0.7);
      h.dark += (wantDark - h.dark) * ease(1.5);
      h.tint = freed ? 'rgba(255,190,110,0.04)' : (left === 0 ? 'rgba(120,120,200,0.05)' : 'rgba(170,40,70,0.06)');
      if (fp) fpMarkersTick(h, S, L, t);
    },
  };
})();
