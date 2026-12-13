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

      S.chester = h.char('chester', 1.5); S.chester.auto = false;
      S.grin = h.char('grinpatch', 1.75, '#ff8a8a');
      S.hollow = h.char('hollow', 1.7, '#b8c8ff');
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      h.focus(px, py);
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
      h.put(S.scanName, S.scanPx, S.scanPy - 70, 2.9);
      S.scanUse.visible = ready; h.put(S.scanUse, S.scanPx - 50 + Math.sin(t * 5) * 6, S.scanPy + 20, 1.9);
      S.scanOpen.visible = open; h.put(S.scanOpen, S.scanPx, S.scanPy + 40, 1.6);
      S.treasureLamp.on = open;

      // furniture states
      for (const r of S.furn) {
        const f = r.f;
        if (r.tick) r.tick.visible = st.searched.has(f.id);
        if (f.kind === 'panel') {
          r.glow.visible = !!(st.puzzleSolved || st.hasBattery);
          if (r.glow.visible) { r.glow.material.color.set(st.puzzleSolved ? '#7dffb8' : '#ffffff'); r.glow.material.opacity = 0.5 + 0.15 * Math.sin(t * 3); }
        } else if (f.kind === 'tchest') {
          const pulse = 0.6 + Math.sin(t * 2.5) * 0.4;
          r.glow.material.opacity = 0.35 + pulse * 0.4;
          r.label.position.y = 1.7 + Math.sin(t * 2.5) * 0.06;
        }
      }
      // pick-ups (new ones can appear when furniture is searched)
      for (const it of L.items) {
        let o = S.items.get(it);
        if (it.collected) { if (o) o.group.visible = false; continue; }
        if (!o) { o = h.item(it.icon, { color: it.gemColor }); S.items.set(it, o); }
        o.group.visible = true; h.put(o, it.x, it.y);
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
      {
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
          const g = new THREE.Group(); g.position.set(cx * M, 1.42, cy * M); g.rotation.x = -0.62;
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
          S.gauges.push({ key, needle, glow });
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
      S.chester = h.char('chester', 1.5); S.chester.auto = false;
      S.inky = h.char('inkybin', 1.1, '#9affc8'); S.inky.autoFace = false;
      S.drip = h.char('drip', 1.9, '#9af0dc');
      S.socky = h.char('sockyshok', 1.5, '#9af08a'); S.socky.auto = false;
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, HUB = L.HUB;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const solved = !!st.valveSolved;
      h.focus(px, py);
      h.put(S.chester, px, py);
      S.chester.face = Math.cos(p.facing || 0) >= 0 ? 1 : -1;
      S.chester.moving = st.scene === 'play' && (Math.abs(p.vx || 0) + Math.abs(p.vy || 0)) > 1;
      S.chester.alpha = st.hidden ? 0.4 : 1;
      // Chester climbs the stairs
      let climb = 0;
      if (solved && px > HUB.ex && px < HUB.ex + HUB.ew && py > S.stairTop) climb = Math.min(6, Math.floor((py - S.stairTop) / S.stairStep) + 1) * 0.1;
      S.chester.y += (climb - S.chester.y) * (1 - Math.exp(-14 * dt));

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
      }
      for (const n of S.names) h.put(n.s, n.x, n.y, 3.25 - h.sinkAt(n.x, n.y));

      // furniture that changes
      for (const g of S.gauges) {
        const v = st.gaugeValues[g.key] || 0;
        g.needle.rotation.z = -((-135 + (v / 9) * 270) * Math.PI / 180);
        g.glow.material.opacity = 0.38 + 0.1 * Math.sin(t * 2 + v);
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
          r.off.visible = !ok; r.ready.visible = ok && !solved;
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
        }
        o.group.visible = true; h.put(o, it.x, it.y);
      }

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
      S.chester = h.char('chester', 1.5); S.chester.autoFace = false;
      S.ex = h.char('expreshon', 2.4, '#ffb070'); S.ex.autoFace = false;
      S.eye = h.glow('#ff8a40', 1.5, { sprite: true, opacity: 0.8 });
      S.eyePool = h.glow('#ff7a30', 3.6, { opacity: 0.35 });
      h.dark = 0.36;
    },

    update(h, L, dt, t) {
      const S = this.s, st = L.state, p = L.player, e = L.expression, C = L.CORR, M = h.M;
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const tier = l3Tier(), easy = tier === 'easy', hard = tier === 'hard';
      const ease = (k) => 1 - Math.exp(-k * dt);
      h.focus(px, py);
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
      S.eye.visible = eyeOn; S.eyePool.visible = eyeOn;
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
      for (const n of S.names) h.put(n.s, n.x, n.y, 3.25 - h.sinkAt(n.sx, n.y));

      // furniture: a tick once searched; a glow when Chester is close (always, on Easy)
      for (const r of S.furn) {
        const f = r.f, near = Math.hypot(px - r.cx, py - r.cy) < 70;
        r.tick.visible = !!f.searched;
        r.glow.visible = !f.searched && (near || easy);
        if (r.glow.visible) r.glow.material.opacity = near ? 0.55 + 0.15 * Math.sin(t * 4) : 0.22 + 0.06 * Math.sin(t * 2 + r.cx);
      }

      // the mirror
      const mSolved = !!st.mirrorSolved;
      S.mirrorFrame.color.set(mSolved ? '#6fd68a' : '#a87a4a'); S.mirrorFrame.emissiveIntensity = mSolved ? 0.35 : 0;
      S.mirrorLabel.visible = !mSolved;
      S.mirrorGlow.visible = !mSolved && (st.fuses >= 3 || Math.hypot(p.x - S.mirrorAt.x, p.y - S.mirrorAt.y) < 70);
      if (S.mirrorGlow.visible) S.mirrorGlow.material.opacity = 0.35 + 0.15 * Math.sin(t * 3);

      // fuse box and keypad
      S.fuseBar.color.set(st.fuses > 0 ? '#a4ffb6' : '#5a3a20');
      h.put(S.fuseLabel, S.fuseAt.x, S.fuseAt.y, 2.6 - h.sinkAt(S.fuseAt.x, C.y1 + 10));
      const cSolved = !!st.codeSolved, padReady = !!st.breakerSolved && !cSolved;
      S.padMat.color.set(cSolved ? '#a4ffb6' : '#ffae5a');
      if (!cSolved) S.padMat.color.multiplyScalar(padReady ? 0.75 + 0.25 * Math.sin(t * 4) : 0.8);
      h.put(S.padLabel, S.padAt.x, S.padAt.y, 2.45 - h.sinkAt(S.padAt.x, C.y1 + 10));
      S.padGlow.visible = padReady; if (padReady) S.padGlow.material.opacity = 0.3 + 0.15 * Math.sin(t * 3);

      // the way out
      S.doorMat.color.set(cSolved ? '#fff5c4' : '#3a2418'); S.doorMat.emissiveIntensity = cSolved ? 0.9 + 0.1 * Math.sin(t * 3) : 0;
      S.exitGlow.visible = cSolved; S.exitLamp.on = cSolved;
      if (cSolved) S.exitGlow.material.opacity = 0.4 + 0.15 * Math.sin(t * 3);
      S.exitLocked.visible = !cSolved; S.exitOpen.visible = cSolved;
      h.put(S.exitLocked, S.exitAt.x - 24, S.exitAt.y, 2.95);
      h.put(S.exitOpen, S.exitAt.x - 70 + Math.sin(t * 4) * 5, S.exitAt.y, 2.95);

      // power switches: grey until the mirror is solved, then amber, then green once thrown
      const unlocked = mSolved;
      for (const r of S.sw) {
        const on = !!(st.switchesOn && st.switchesOn[r.sw.id]);
        const col = !unlocked ? '#8a6a5a' : (on ? '#a4ffb6' : '#ffae5a');
        r.rim.color.set(col); r.num.material.color.set(col);
        r.y += ((on ? 1.72 : 1.28) - r.y) * ease(12); r.lever.position.y = r.y;
        const near = Math.hypot(px - r.cx, py - r.cy) < 70;
        r.glow.visible = unlocked && !st.breakerSolved && !on;
        if (r.glow.visible) r.glow.material.opacity = (near ? 0.5 : 0.28) + 0.12 * Math.sin(t * 3 + r.cx);
      }

      // coins, stars and the hidden gem
      for (const r of S.coins) r.o.group.visible = !r.c.got;
      for (const it of L.items) {
        let o = S.items.get(it);
        if (!o) { o = h.item(it.kind === 'star' ? 'star' : 'gem', { color: it.gemColor }); S.items.set(it, o); h.put(o, it.x + it.w / 2, it.y + it.h / 2); }
        o.group.visible = !it.collected;
      }
    },
  };
})();
