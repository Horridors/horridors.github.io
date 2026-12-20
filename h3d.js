// =====================================================================
// HORRIDORS 3D ENGINE (h3d.js)
// Designed by Chester Edmunds. Built by Dad using AI.
//
// Draws the Chapter 1 levels as a real 3D world in the same look as
// Chapter 2 Level 1: cracked pink plaster walls, tiled floors, moonlight
// with soft shadows, a torch glow on Chester, and the approved
// 3D-cartoon character pictures standing up in the world.
//
// The game rules do NOT live here. Each level keeps its own logic and
// simply hands its data to H3D.frame(levelId, data) every frame.
// If WebGL is missing (or the address has ?2d=1) H3D.frame returns false
// and the level draws itself the old flat way.
// =====================================================================
(function () {
  'use strict';
  const H3D = window.H3D = {
    version: 'h3d-1.1',
    off: /[?&]2d=1/.test(location.search),
    failed: false, ready: false, active: false, levelId: null, error: null,
  };
  window.H3DLevels = window.H3DLevels || {};
  // Which way the player sees the level: 'top' (from above, the usual way) or 'fp' (through Chester's eyes).
  // Only levels whose adapter says fp: true can be played in first person; every other level stays from above.
  H3D.view = 'top'; H3D.fp = false;
  try { if (localStorage.getItem('horridors:view') === 'fp') H3D.view = 'fp'; } catch (e) {}
  H3D.setView = function (v) {
    H3D.view = v === 'fp' ? 'fp' : 'top';
    try { localStorage.setItem('horridors:view', H3D.view); } catch (e) {}
  };
  H3D.canFp = function (id) { const a = window.H3DLevels[id]; return !!(a && a.fp) && !H3D.off && !H3D.failed; };
  const M = 1 / 40;                       // 40 pixels of the flat game = 1 metre
  H3D.M = M;
  let THREE = null, ENGINE = null, loading = false;

  // hud = the level still paints its own on-screen display on the flat canvas, which then sits on top (see-through).
  function setActive(on, hud) {
    hud = !!(on && hud);
    if (H3D.active === on && H3D.hud === hud) return;
    H3D.active = on; H3D.hud = hud;
    document.body.classList.toggle('h3d-on', on);
    document.body.classList.toggle('h3d-hud', hud);
  }
  function fail(why, err) {
    H3D.failed = true; H3D.error = String(why) + (err ? ': ' + (err && err.message || err) : '');
    setActive(false); H3D.fp = false; document.body.classList.remove('h3d-fp');
    try { console.warn('[h3d] falling back to flat drawing.', H3D.error); } catch (e) {}
  }
  function loadThree() {
    if (loading || THREE || H3D.failed || H3D.off) return;
    loading = true;
    let url;
    try { url = new URL('./vendor/three.module.min.js', document.baseURI).href; } catch (e) { return fail('bad url', e); }
    import(url).then((mod) => {
      THREE = mod;
      try { ENGINE = createEngine(mod); H3D.ready = true; H3D.debug = ENGINE.debug; } catch (e) { fail('engine start', e); }
    }).catch((e) => fail('three.js did not load', e));
  }
  // Called by every level, every frame. Returns true if the 3D picture was drawn.
  H3D.frame = function (id, L) {
    if (H3D.off || H3D.failed) return false;
    const adapter = window.H3DLevels[id];
    if (!adapter) { setActive(false); return false; }
    if (!ENGINE) { loadThree(); return false; }
    try { return ENGINE.frame(id, L, adapter); } catch (e) { fail('frame ' + id, e); return false; }
  };
  // Levels call this when they stop, so the 3D picture does not sit on top of menus drawn the flat way.
  H3D.release = function () { setActive(false); H3D.fp = false; document.body.classList.remove('h3d-fp'); };
  if (!H3D.off) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadThree); else loadThree();
  }

  // -------------------------------------------------------------------
  function createEngine(THREE) {
    const touchMode = !!(window.HorridorsTouch && window.HorridorsTouch.isTouch && window.HorridorsTouch.isTouch()) ||
      (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
    const frameEl = document.getElementById('game-frame');
    const flat = document.getElementById('game');
    if (!frameEl || !flat) throw new Error('no game frame');
    const canvas = document.createElement('canvas');
    canvas.id = 'game3d';
    canvas.setAttribute('aria-hidden', 'true');
    frameEl.insertBefore(canvas, flat.nextSibling);
    const tintEl = document.createElement('div');
    tintEl.id = 'h3d-tint';
    frameEl.insertBefore(tintEl, canvas.nextSibling);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touchMode ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('graphics context lost'); });

    const scene = new THREE.Scene();
    const BG = new THREE.Color('#05060c');
    scene.background = BG;
    scene.fog = new THREE.Fog(BG.getHex(), 28, 52);

    const camera = new THREE.PerspectiveCamera(42, 1.6, 0.5, 110);
    const CAM_OFFSET = new THREE.Vector3(0, 12.9, 8.7);   // above and south of the player
    const camTarget = new THREE.Vector3(), camLook = new THREE.Vector3();
    let camSnap = true, camShake = 0;

    const hemi = new THREE.HemisphereLight('#9fb4dc', '#2c2620', 1.25);
    scene.add(hemi);
    const moon = new THREE.DirectionalLight('#bcd0ff', 1.5);
    moon.castShadow = true;
    moon.shadow.mapSize.set(touchMode ? 1024 : 2048, touchMode ? 1024 : 2048);
    moon.shadow.camera.left = -21; moon.shadow.camera.right = 21;
    moon.shadow.camera.top = 17; moon.shadow.camera.bottom = -17;
    moon.shadow.camera.near = 1; moon.shadow.camera.far = 60;
    moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
    scene.add(moon); scene.add(moon.target);
    const torch = new THREE.PointLight('#ffe2b0', 16, 11, 1.6);
    scene.add(torch);
    // A fixed pool of real lamp lights, handed to whichever lamps are nearest to Chester.
    const POOL = 4, pool = [];
    for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight('#ffffff', 0, 13, 1.7); scene.add(l); pool.push(l); }

    // ---------------- helpers ----------------
    function mulberry32(a) {
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function canvasTex(c, repeat) {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    }
    const _col = new THREE.Color();
    function shade(hex, f) { _col.set(hex); return '#' + _col.multiplyScalar(f).getHexString(); }
    function mix(a, b, t) { _col.set(a); const c2 = new THREE.Color(b); return '#' + _col.lerp(c2, t).getHexString(); }

    function drawCrack(g, x, y, len, ang, width, rng, depth) {
      g.beginPath(); g.moveTo(x, y);
      let px = x, py = y, a = ang;
      const steps = Math.max(3, Math.floor(len / 9));
      for (let i = 0; i < steps; i++) {
        a += (rng() - 0.5) * 1.1;
        px += Math.cos(a) * (len / steps); py += Math.sin(a) * (len / steps);
        g.lineTo(px, py);
        if (depth > 0 && rng() < 0.28) {
          g.stroke();
          drawCrack(g, px, py, len * 0.45, a + (rng() < 0.5 ? 1 : -1) * (0.6 + rng() * 0.6), Math.max(1, width * 0.6), rng, depth - 1);
          g.beginPath(); g.moveTo(px, py);
        }
      }
      g.lineWidth = width; g.stroke();
    }
    // Cracked plaster. base = wall colour (pink by default, Chester's choice).
    const plasterCache = {};
    function plasterTexture(base) {
      if (plasterCache[base]) return plasterCache[base];
      const S = 512, c = makeCanvas(S, S), g = c.getContext('2d'), rng = mulberry32(77);
      g.fillStyle = base; g.fillRect(0, 0, S, S);
      const darkBlot = shade(base, 0.42), lightBlot = mix(base, '#ffffff', 0.7);
      for (let i = 0; i < 260; i++) {
        const x = rng() * S, y = rng() * S, r = 14 + rng() * 60;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        const dark = rng() < 0.6;
        _col.set(dark ? darkBlot : lightBlot);
        gr.addColorStop(0, 'rgba(' + Math.round(_col.r * 255) + ',' + Math.round(_col.g * 255) + ',' + Math.round(_col.b * 255) + ',' + (dark ? 0.20 : 0.16) + ')');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 5; i++) {            // patches where plaster fell off and bricks show
        const bx = rng() * (S - 120), by = rng() * (S - 90), bw = 70 + rng() * 60, bh = 40 + rng() * 50;
        g.save(); g.beginPath();
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2, rr = 0.75 + rng() * 0.35;
          const px = bx + bw / 2 + Math.cos(a) * bw / 2 * rr, py = by + bh / 2 + Math.sin(a) * bh / 2 * rr;
          if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath(); g.clip();
        g.fillStyle = '#5a3b30'; g.fillRect(bx - 10, by - 10, bw + 20, bh + 20);
        for (let yy = by - 10, row = 0; yy < by + bh + 10; yy += 14, row++) {
          for (let xx = bx - 30 + (row % 2) * 16; xx < bx + bw + 10; xx += 32) {
            g.fillStyle = rng() < 0.5 ? '#8a4a38' : '#7a4132';
            g.fillRect(xx + 1, yy + 1, 30, 12);
          }
        }
        g.restore();
      }
      for (let i = 0; i < 14; i++) {           // water stains running down
        const x = rng() * S, w = 6 + rng() * 22, h = 80 + rng() * 260;
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, 'rgba(60,30,44,0.30)'); gr.addColorStop(1, 'rgba(60,30,44,0)');
        g.fillStyle = gr; g.fillRect(x, 0, w, h);
      }
      g.strokeStyle = 'rgba(18,20,16,0.9)'; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) drawCrack(g, rng() * S, rng() * S, 120 + rng() * 200, rng() * Math.PI * 2, 2.6, rng, 2);
      g.strokeStyle = 'rgba(18,20,16,0.5)';
      for (let i = 0; i < 16; i++) drawCrack(g, rng() * S, rng() * S, 40 + rng() * 80, rng() * Math.PI * 2, 1.2, rng, 1);
      const gr2 = g.createLinearGradient(0, S - 90, 0, S);
      gr2.addColorStop(0, 'rgba(20,22,18,0)'); gr2.addColorStop(1, 'rgba(20,22,18,0.55)');
      g.fillStyle = gr2; g.fillRect(0, S - 90, S, 90);
      return (plasterCache[base] = canvasTex(c, true));
    }
    const glowCache = {};
    function glowTexture(inner, outer) {
      const key = inner + '|' + outer;
      if (glowCache[key]) return glowCache[key];
      const c = makeCanvas(128, 128), g = c.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
      gr.addColorStop(0, inner); gr.addColorStop(0.5, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      return (glowCache[key] = canvasTex(c, false));
    }
    function rgba(hex, a) { _col.set(hex); return 'rgba(' + Math.round(_col.r * 255) + ',' + Math.round(_col.g * 255) + ',' + Math.round(_col.b * 255) + ',' + a + ')'; }

    // ---------------- batches: many boxes in one mesh ----------------
    function makeBatch() { return { pos: [], nor: [], col: [], uv: [], idx: [] }; }
    const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();
    const _c1 = new THREE.Color(), _c2 = new THREE.Color();
    const FACES = [
      { n: [0, 1, 0],  v: [[-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [-.5, .5, -.5]] },
      { n: [0, -1, 0], v: [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5]] },
      { n: [0, 0, 1],  v: [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]] },
      { n: [0, 0, -1], v: [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]] },
      { n: [1, 0, 0],  v: [[.5, -.5, .5], [.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5]] },
      { n: [-1, 0, 0], v: [[-.5, -.5, -.5], [-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5]] },
    ];
    // Push a box. (cx,cy,cz) centre. rot = [rx, ry, rz]. capBatch: if given, the top face goes there instead.
    function pushBox(b, cx, cy, cz, sx, sy, sz, color, rot, topColor, capBatch) {
      _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0, 'YXZ');
      _q.setFromEuler(_e);
      _c1.set(color); _c2.set(topColor || color);
      for (let f = 0; f < 6; f++) {
        const F = FACES[f];
        if (f === 1 && cy - sy / 2 < 0.02 && !rot) continue;
        const tb = (f === 0 && capBatch) ? capBatch : b;
        const base = tb.pos.length / 3;
        const cc = f === 0 ? _c2 : _c1;
        for (let k = 0; k < 4; k++) {
          _v.set(F.v[k][0] * sx, F.v[k][1] * sy, F.v[k][2] * sz).applyQuaternion(_q);
          const wx = _v.x + cx, wy = _v.y + cy, wz = _v.z + cz;
          tb.pos.push(wx, wy, wz);
          tb.col.push(cc.r, cc.g, cc.b);
          if (f <= 1) tb.uv.push(wx / 3, wz / 3);
          else if (f <= 3) tb.uv.push(wx / 3, wy / 3);
          else tb.uv.push(wz / 3, wy / 3);
        }
        _v.set(F.n[0], F.n[1], F.n[2]).applyQuaternion(_q);
        for (let k = 0; k < 4; k++) tb.nor.push(_v.x, _v.y, _v.z);
        tb.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    // Upright many-sided tube (barrels, bins, baskets, table legs). r0 = bottom radius, r1 = top radius.
    function pushCyl(b, cx, cy, cz, r0, r1, h, color, sides, topColor) {
      sides = sides || 10;
      _c1.set(color); _c2.set(topColor || color);
      const y0 = cy - h / 2, y1 = cy + h / 2;
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
        const base = b.pos.length / 3;
        const k = 0.9 + 0.1 * Math.cos(a0 * 3);
        b.pos.push(cx + Math.sin(a0) * r0, y0, cz + Math.cos(a0) * r0, cx + Math.sin(a1) * r0, y0, cz + Math.cos(a1) * r0,
          cx + Math.sin(a1) * r1, y1, cz + Math.cos(a1) * r1, cx + Math.sin(a0) * r1, y1, cz + Math.cos(a0) * r1);
        const am = (a0 + a1) / 2;
        for (let j = 0; j < 4; j++) { b.nor.push(Math.sin(am), 0, Math.cos(am)); b.col.push(_c1.r * k, _c1.g * k, _c1.b * k); b.uv.push(0, 0); }
        b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        const tb = b.pos.length / 3;
        b.pos.push(cx, y1, cz, cx + Math.sin(a0) * r1, y1, cz + Math.cos(a0) * r1, cx + Math.sin(a1) * r1, y1, cz + Math.cos(a1) * r1);
        for (let j = 0; j < 3; j++) { b.nor.push(0, 1, 0); b.col.push(_c2.r, _c2.g, _c2.b); b.uv.push(0, 0); }
        b.idx.push(tb, tb + 1, tb + 2);
      }
    }
    // Chunky ball (globes, knobs).
    function pushBall(b, cx, cy, cz, r, color, color2) {
      const SEG = 8, RING = 6;
      for (let j = 0; j < RING; j++) {
        const p0 = (j / RING) * Math.PI, p1 = ((j + 1) / RING) * Math.PI;
        for (let i = 0; i < SEG; i++) {
          const a0 = (i / SEG) * Math.PI * 2, a1 = ((i + 1) / SEG) * Math.PI * 2;
          const base = b.pos.length / 3;
          const pts = [[a0, p1], [a1, p1], [a1, p0], [a0, p0]];
          _c1.set(color2 && ((i * 3 + j * 5) % 4 === 0 || (i + j) % 5 === 0) ? color2 : color);
          for (const [a, p] of pts) {
            const nx = Math.sin(p) * Math.sin(a), ny = Math.cos(p), nz = Math.sin(p) * Math.cos(a);
            b.pos.push(cx + nx * r, cy + ny * r, cz + nz * r); b.nor.push(nx, ny, nz); b.col.push(_c1.r, _c1.g, _c1.b); b.uv.push(0, 0);
          }
          b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
    // A flat five-pointed star lying in the ground plane (stood upright by whoever uses it).
    function pushStar(b, R, r, th, color, edge) {
      const pts = [];
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rad = i % 2 ? r : R; pts.push([Math.sin(a) * rad, -Math.cos(a) * rad]); }
      _c1.set(color); _c2.set(edge || color);
      for (const side of [1, -1]) {
        const base = b.pos.length / 3, y = side * th / 2;
        b.pos.push(0, y * 1.5, 0); b.nor.push(0, side, 0); b.col.push(_c1.r, _c1.g, _c1.b); b.uv.push(0, 0);
        for (const q of pts) { b.pos.push(q[0], y, q[1]); b.nor.push(0, side, 0); b.col.push(_c1.r, _c1.g, _c1.b); b.uv.push(0, 0); }
        for (let i = 0; i < 10; i++) { const i0 = base + 1 + i, i1 = base + 1 + (i + 1) % 10; if (side > 0) b.idx.push(base, i1, i0); else b.idx.push(base, i0, i1); }
      }
      for (let i = 0; i < 10; i++) {
        const A = pts[i], Bq = pts[(i + 1) % 10], base = b.pos.length / 3;
        let nx = Bq[1] - A[1], nz = -(Bq[0] - A[0]); const len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
        if (nx * (A[0] + Bq[0]) + nz * (A[1] + Bq[1]) < 0) { nx = -nx; nz = -nz; }
        b.pos.push(Bq[0], -th / 2, Bq[1], A[0], -th / 2, A[1], A[0], th / 2, A[1], Bq[0], th / 2, Bq[1]);
        for (let j = 0; j < 4; j++) { b.nor.push(nx, 0, nz); b.col.push(_c2.r, _c2.g, _c2.b); b.uv.push(0, 0); }
        b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    function batchGeometry(b) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setIndex(b.idx);
      g.computeBoundingSphere();
      return g;
    }
    function batchMesh(b, material, shadows) {
      const m = new THREE.Mesh(batchGeometry(b), material);
      m.castShadow = shadows !== false; m.receiveShadow = true;
      return m;
    }
    const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.86, metalness: 0.04 });
    const capMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    const wallMats = {};
    function wallMaterial(base, glow) {
      const key = base + '|' + glow;
      if (!wallMats[key]) {
        const tex = plasterTexture(base);
        wallMats[key] = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.95, metalness: 0, emissive: glow, emissiveMap: tex, emissiveIntensity: 0.2 });
      }
      return wallMats[key];
    }

    // ---------------- the level being shown ----------------
    let cur = null;        // { id, L, adapter, group, ... }
    const WALL_H = 2.6, LOW_H = 0.6;

    function disposeLevel() {
      if (!cur) return;
      scene.remove(cur.group);
      cur.group.traverse((o) => {
        if (o.geometry && !o.geometry._shared) o.geometry.dispose();
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of mats) { if (m._shared) continue; if (m.map && m.map._own) m.map.dispose(); m.dispose(); }
      });
      cur = null;
    }

    // Build walls and floor from the level's flat rectangles.
    function buildWorld(h, spec) {
      const Wpx = spec.width, Hpx = spec.height;
      const wallH = spec.wallH || WALL_H;
      const plaster = spec.plaster || '#ea9cbe', glow = spec.glow || '#ff5fa2';
      const capColor = spec.capColor || '#2e2a38';
      // 1. A grid whose lines sit exactly on every wall edge (so walls keep their true size).
      const xsS = new Set([0, Wpx]), ysS = new Set([0, Hpx]);
      const solids = [];
      for (const r of spec.solids) {
        const x0 = clamp(r.x, 0, Wpx), x1 = clamp(r.x + r.w, 0, Wpx), y0 = clamp(r.y, 0, Hpx), y1 = clamp(r.y + r.h, 0, Hpx);
        if (x1 - x0 < 0.5 || y1 - y0 < 0.5) continue;
        solids.push([x0, y0, x1, y1]); xsS.add(x0); xsS.add(x1); ysS.add(y0); ysS.add(y1);
      }
      function refine(set) {
        const a = Array.from(set).sort((p, q) => p - q), out = [];
        for (let i = 0; i < a.length; i++) {
          if (i > 0) { const g = a[i] - a[i - 1], n = Math.ceil(g / 40); for (let k = 1; k < n; k++) out.push(a[i - 1] + g * k / n); }
          out.push(a[i]);
        }
        return out;
      }
      const xs = refine(xsS), ys = refine(ysS);
      const nx = xs.length - 1, ny = ys.length - 1;
      const xi = new Map(), yi = new Map();
      xs.forEach((v, i) => xi.set(v, i)); ys.forEach((v, i) => yi.set(v, i));
      const solid = new Uint8Array(nx * ny), floor = new Uint8Array(nx * ny);
      for (const [x0, y0, x1, y1] of solids) {
        const i0 = xi.get(x0), i1 = xi.get(x1), j0 = yi.get(y0), j1 = yi.get(y1);
        for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) solid[j * nx + i] = 1;
      }
      function cellOf(arr, v) { let lo = 0, hi = arr.length - 2; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (arr[mid] <= v) lo = mid; else hi = mid - 1; } return lo; }
      // 2. Flood fill from where Chester can stand: that is the real floor. Everything else is solid building.
      const stack = [];
      for (const s of spec.seeds) {
        const i = cellOf(xs, clamp(s.x, 0, Wpx - 1)), j = cellOf(ys, clamp(s.y, 0, Hpx - 1));
        if (!solid[j * nx + i] && !floor[j * nx + i]) { floor[j * nx + i] = 1; stack.push(i, j); }
      }
      while (stack.length) {
        const j = stack.pop(), i = stack.pop();
        if (i > 0 && !solid[j * nx + i - 1] && !floor[j * nx + i - 1]) { floor[j * nx + i - 1] = 1; stack.push(i - 1, j); }
        if (i < nx - 1 && !solid[j * nx + i + 1] && !floor[j * nx + i + 1]) { floor[j * nx + i + 1] = 1; stack.push(i + 1, j); }
        if (j > 0 && !solid[(j - 1) * nx + i] && !floor[(j - 1) * nx + i]) { floor[(j - 1) * nx + i] = 1; stack.push(i, j - 1); }
        if (j < ny - 1 && !solid[(j + 1) * nx + i] && !floor[(j + 1) * nx + i]) { floor[(j + 1) * nx + i] = 1; stack.push(i, j + 1); }
      }
      // 3. For every solid cell: how far is the floor to the north and to the south (same column)?
      const nN = new Float32Array(nx * ny).fill(Infinity), nS = new Float32Array(nx * ny).fill(Infinity);
      for (let i = 0; i < nx; i++) {
        let last = -Infinity;
        for (let j = 0; j < ny; j++) { if (floor[j * nx + i]) last = ys[j + 1]; else if (last > -Infinity) nN[j * nx + i] = ys[j] - last; }
        last = Infinity;
        for (let j = ny - 1; j >= 0; j--) { if (floor[j * nx + i]) last = ys[j]; else if (last < Infinity) nS[j * nx + i] = last - ys[j + 1]; }
      }
      // true distance to the nearest floor (two sweeps)
      const dist = new Float32Array(nx * ny).fill(Infinity);
      const cxs = new Float32Array(nx), cys = new Float32Array(ny);
      for (let i = 0; i < nx; i++) cxs[i] = (xs[i] + xs[i + 1]) / 2;
      for (let j = 0; j < ny; j++) cys[j] = (ys[j] + ys[j + 1]) / 2;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (floor[j * nx + i]) dist[j * nx + i] = 0;
      function relax(i, j, i2, j2) {
        if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= ny) return;
        const d0 = dist[j2 * nx + i2]; if (d0 === Infinity) return;
        let step = Math.hypot(cxs[i] - cxs[i2], cys[j] - cys[j2]);
        if (d0 === 0) step = Math.min(xs[i + 1] - xs[i], ys[j + 1] - ys[j]) / 2;   // touching the floor
        if (d0 + step < dist[j * nx + i]) dist[j * nx + i] = d0 + step;
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (floor[j * nx + i]) continue; relax(i, j, i - 1, j); relax(i, j, i, j - 1); relax(i, j, i - 1, j - 1); relax(i, j, i + 1, j - 1); }
        for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { if (floor[j * nx + i]) continue; relax(i, j, i + 1, j); relax(i, j, i, j + 1); relax(i, j, i + 1, j + 1); relax(i, j, i - 1, j + 1); }
      }
      // 4. Decide what each solid cell becomes.
      //    0 nothing, 1 tall wall, 2 divider (tall, but sinks when Chester walks behind it)
      const RIM = spec.rim || 60, DIV = spec.divDepth || 96;
      const cls = new Uint8Array(nx * ny);
      // for every column: the most southern bit of floor in it, and the same looking a little left and right
      const southOf = new Float32Array(nx).fill(-Infinity), southNear = new Float32Array(nx).fill(-Infinity);
      let fMinX = Infinity, fMaxX = -Infinity, fMinY = Infinity, fMaxY = -Infinity;
      for (let i = 0; i < nx; i++) for (let j = ny - 1; j >= 0; j--) if (floor[j * nx + i]) {
        if (southOf[i] === -Infinity) southOf[i] = ys[j + 1];
        fMinX = Math.min(fMinX, xs[i]); fMaxX = Math.max(fMaxX, xs[i + 1]); fMinY = Math.min(fMinY, ys[j]); fMaxY = Math.max(fMaxY, ys[j + 1]);
      }
      for (let i = 0; i < nx; i++) for (let a = 0; a < nx; a++) {
        if (southOf[a] > southNear[i] && xs[a] <= xs[i + 1] + RIM && xs[a + 1] >= xs[i] - RIM) southNear[i] = southOf[a];
      }
      h.bounds = { minX: fMinX * M, maxX: fMaxX * M, minZ: fMinY * M, maxZ: fMaxY * M };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i; if (floor[k]) continue;
        if (nN[k] <= DIV) cls[k] = nS[k] < Infinity ? 2 : 0;                 // south edge of the map: handled as a low wall below
        else if (nN[k] < Infinity && nS[k] === Infinity) cls[k] = 0;        // empty space south of everything: leave it open so the camera can see in
        else if (dist[k] > RIM) cls[k] = 0;
        else if (nN[k] === Infinity && nS[k] === Infinity && ys[j] >= southNear[i] - 0.5) cls[k] = 0;   // nothing sticks out south of the floor
        else cls[k] = 1;
      }
      // First person: Chester is inside the building, so every wall next to the floor stands at full height (nothing sinks, nothing is left open).
      if (h.fp) for (let k = 0; k < nx * ny; k++) if (!floor[k]) cls[k] = dist[k] <= RIM ? 1 : 0;
      // divider cells -> connected groups
      const comp = new Int32Array(nx * ny).fill(-1); const comps = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k0 = j * nx + i; if (cls[k0] !== 2 || comp[k0] >= 0) continue;
        const id = comps.length, c = { id, minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, k: 1, sides: makeBatch(), caps: makeBatch(), boxes: [] };
        comps.push(c); comp[k0] = id; const st = [i, j];
        while (st.length) {
          const jj = st.pop(), ii = st.pop();
          c.minX = Math.min(c.minX, xs[ii]); c.maxX = Math.max(c.maxX, xs[ii + 1]); c.minY = Math.min(c.minY, ys[jj]); c.maxY = Math.max(c.maxY, ys[jj + 1]);
          const nb = [[ii - 1, jj], [ii + 1, jj], [ii, jj - 1], [ii, jj + 1]];
          for (const [a, b2] of nb) { if (a < 0 || b2 < 0 || a >= nx || b2 >= ny) continue; const kk = b2 * nx + a; if (cls[kk] === 2 && comp[kk] < 0) { comp[kk] = id; st.push(a, b2); } }
        }
      }
      // 5. Merge cells into big boxes.
      const sides = makeBatch(), caps = makeBatch();
      const done = new Uint8Array(nx * ny);
      const keyOf = (k) => cls[k] === 0 ? 0 : (cls[k] === 1 ? 1 : 2 + comp[k]);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k0 = j * nx + i, key = keyOf(k0); if (!key || done[k0]) continue;
        let i1 = i; while (i1 + 1 < nx && !done[j * nx + i1 + 1] && keyOf(j * nx + i1 + 1) === key) i1++;
        let j1 = j;
        outer: while (j1 + 1 < ny) { for (let a = i; a <= i1; a++) { const kk = (j1 + 1) * nx + a; if (done[kk] || keyOf(kk) !== key) break outer; } j1++; }
        for (let b2 = j; b2 <= j1; b2++) for (let a = i; a <= i1; a++) done[b2 * nx + a] = 1;
        const x0 = xs[i] * M, x1 = xs[i1 + 1] * M, z0 = ys[j] * M, z1 = ys[j1 + 1] * M;
        const sb = key === 1 ? sides : comps[key - 2].sides, cb = key === 1 ? caps : comps[key - 2].caps;
        pushBox(sb, (x0 + x1) / 2, wallH / 2, (z0 + z1) / 2, x1 - x0, wallH, z1 - z0, '#ffffff', null, capColor, cb);
        if (key !== 1) comps[key - 2].boxes.push([xs[i], ys[j], xs[i1 + 1], ys[j1 + 1]]);     // kept for levels that sink walls piece by piece (h.sinkBoxes)
      }
      // low wall along the south edge of the floor (so the camera can always see in)
      const rng = mulberry32(hashStr(h.id) + 5);
      const LOWT = 24;
      for (let j = 1; j < ny; j++) {
        let i = 0;
        while (i < nx) {
          const ok = (a) => !h.fp && !floor[j * nx + a] && floor[(j - 1) * nx + a] && nS[j * nx + a] === Infinity;
          if (!ok(i)) { i++; continue; }
          let i1 = i; while (i1 + 1 < nx && ok(i1 + 1)) i1++;
          const x0 = xs[i] * M, x1 = xs[i1 + 1] * M, z0 = ys[j] * M, z1 = (ys[j] + LOWT) * M;
          pushBox(sides, (x0 + x1) / 2, LOW_H / 2, (z0 + z1) / 2, x1 - x0, LOW_H, z1 - z0, '#d8d8d0', null, capColor, caps);
          i = i1 + 1;
        }
      }
      const wmat = wallMaterial(plaster, glow);
      if (sides.idx.length) h.group.add(batchMesh(sides, wmat));
      if (caps.idx.length) h.group.add(batchMesh(caps, capMat));
      for (const c of comps) {
        c.group = new THREE.Group();
        c.group.add(batchMesh(c.sides, wmat)); c.group.add(batchMesh(c.caps, capMat));
        c.sides = c.caps = null;
        h.group.add(c.group);
      }
      h.dividers = comps; h.wallH = wallH;
      if (h.fp) {          // a ceiling over the whole level (seen only from inside)
        const cm = new THREE.Mesh(new THREE.PlaneGeometry(Wpx * M, Hpx * M), new THREE.MeshStandardMaterial({ color: spec.ceiling || '#6a6470', roughness: 1, metalness: 0, emissive: spec.ceiling || '#6a6470', emissiveIntensity: 0.10 }));
        cm.rotation.x = Math.PI / 2; cm.position.set(Wpx * M / 2, wallH, Hpx * M / 2);
        h.group.add(cm); h.ceiling = cm;
      }
      // Optional: a flat black lid over the empty space outside the level, so floor glows and torch beams stop at the edge.
      if (spec.voidCover) {
        const vb = makeBatch(), vdone = new Uint8Array(nx * ny);
        const isVoid = (k) => !floor[k] && cls[k] === 0 && !vdone[k];
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          if (!isVoid(j * nx + i)) continue;
          let i1 = i; while (i1 + 1 < nx && isVoid(j * nx + i1 + 1)) i1++;
          let j1 = j;
          outerV: while (j1 + 1 < ny) { for (let a2 = i; a2 <= i1; a2++) if (!isVoid((j1 + 1) * nx + a2)) break outerV; j1++; }
          for (let b2 = j; b2 <= j1; b2++) for (let a2 = i; a2 <= i1; a2++) vdone[b2 * nx + a2] = 1;
          const x0 = xs[i] * M, x1 = xs[i1 + 1] * M, z0 = ys[j] * M, z1 = ys[j1 + 1] * M;
          pushBox(vb, (x0 + x1) / 2, 0.13, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0, '#000000');
        }
        if (vb.idx.length) { const vm = new THREE.Mesh(batchGeometry(vb), new THREE.MeshBasicMaterial({ color: BG, fog: false })); h.group.add(vm); }
      }
      h.grid = { xs, ys, nx, ny, floor, cellOf };

      // 6. The floor: one big painted picture.
      const maxTex = touchMode ? 2048 : 3072;
      const ts = Math.min(1, maxTex / Math.max(Wpx, Hpx));
      const fc = makeCanvas(Math.ceil(Wpx * ts), Math.ceil(Hpx * ts)), g = fc.getContext('2d');
      g.fillStyle = '#050509'; g.fillRect(0, 0, fc.width, fc.height);
      g.save(); g.scale(ts, ts);
      const frng = mulberry32(hashStr(h.id) + 31);
      for (const f of (spec.floors || [])) paintFloor(g, f, frng);
      // grime, stains and cracks, only where there is floor
      g.save(); g.beginPath();
      for (const f of (spec.floors || [])) g.rect(f.x, f.y, f.w, f.h);
      g.clip();
      const area = (spec.floors || []).reduce((s, f) => s + f.w * f.h, 0);
      const nG = Math.round(area / 1600);
      for (let n = 0; n < nG; n++) {
        const f = spec.floors[Math.floor(frng() * spec.floors.length)];
        const x = f.x + frng() * f.w, y = f.y + frng() * f.h, rad = 8 + frng() * 46;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(20,18,14,' + (0.10 + frng() * 0.16).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      g.lineCap = 'round'; g.strokeStyle = 'rgba(12,12,10,0.8)';
      g.lineCap = 'round'; g.strokeStyle = 'rgba(12,12,10,0.7)';
      for (let n = 0; n < Math.round(area / 110000); n++) {
        const f = spec.floors[Math.floor(frng() * spec.floors.length)];
        drawCrack(g, f.x + frng() * f.w, f.y + frng() * f.h, 50 + frng() * 130, frng() * Math.PI * 2, 1.7, frng, 1);
      }
      // soft pools of light under every lamp
      g.globalCompositeOperation = 'lighter';
      for (const l of (spec.lamps || [])) {
        const r = l.r || 190;
        const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
        gr.addColorStop(0, rgba(l.color || '#ffd9a0', 0.20)); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(l.x - r, l.y - r, r * 2, r * 2);
      }
      g.restore(); g.restore();
      if (spec.paint) { g.save(); g.scale(ts, ts); spec.paint(g); g.restore(); }
      const ftex = canvasTex(fc, false); ftex.anisotropy = 8; ftex._own = true;
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(Wpx * M, Hpx * M), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.92, metalness: 0.02 }));
      fm.rotation.x = -Math.PI / 2; fm.position.set(Wpx * M / 2, 0, Hpx * M / 2); fm.receiveShadow = true;
      h.group.add(fm);
      // lamps
      for (const l of (spec.lamps || [])) addLamp(h, l);
    }

    function paintFloor(g, f, rng) {
      const { x, y, w, h } = f, a = f.a || '#555', b = f.b || shade(a, 0.85), s = f.size || 20;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = a; g.fillRect(x, y, w, h);
      const style = f.style || 'tile';
      if (style === 'lino' || style === 'check') {
        for (let yy = y, r = 0; yy < y + h; yy += s, r++) for (let xx = x, c = 0; xx < x + w; xx += s, c++) {
          let col = (r + c) % 2 ? b : a;
          if (style === 'lino' && rng() < 0.045) col = '#4a4a48';
          g.fillStyle = col; g.fillRect(xx, yy, s, s);
          g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1; g.strokeRect(xx + 0.5, yy + 0.5, s - 1, s - 1);
        }
      } else if (style === 'plank') {
        for (let yy = y; yy < y + h; yy += s) {
          let xx = x - rng() * 60;
          while (xx < x + w) {
            const len = 70 + rng() * 90;
            g.fillStyle = shade(a, 0.86 + rng() * 0.26); g.fillRect(xx, yy, len, s);
            g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1; g.strokeRect(xx + 0.5, yy + 0.5, len - 1, s - 1);
            xx += len;
          }
        }
      } else if (style === 'concrete') {
        for (let yy = y; yy < y + h; yy += s) for (let xx = x; xx < x + w; xx += s) {
          g.fillStyle = shade(a, 0.94 + rng() * 0.12); g.fillRect(xx, yy, s, s);
          g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.strokeRect(xx + 0.5, yy + 0.5, s - 1, s - 1);
        }
      } else if (style === 'carpet') {
        for (let n = 0; n < w * h / 14; n++) {
          g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
          g.fillRect(x + rng() * w, y + rng() * h, 2, 2);
        }
        g.strokeStyle = b; g.lineWidth = 6; g.strokeRect(x + 9, y + 9, w - 18, h - 18);
      } else {
        g.strokeStyle = b; g.lineWidth = 1;
        for (let xx = x; xx < x + w; xx += s) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); }
        for (let yy = y; yy < y + h; yy += s) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
      }
      g.restore();
    }

    const tubeGeo = new THREE.BoxGeometry(1.5, 0.08, 0.22); tubeGeo._shared = true;
    const rodGeo = new THREE.BoxGeometry(0.03, 0.5, 0.03); rodGeo._shared = true;
    const rodMat = new THREE.MeshBasicMaterial({ color: '#15171c' }); rodMat._shared = true;
    function addLamp(h, l) {
      const color = l.color || '#ffd9a0';
      const x = l.x * M, z = l.y * M;
      const tube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ color }));
      tube.position.set(x, h.fp ? (h.wallH || WALL_H) - 0.05 : 3.3, z); h.group.add(tube);
      if (l.fixture === false) tube.visible = false;      // light only: nothing hanging in the way of the furniture
      const lamp = { x, z, color: new THREE.Color(color), base: l.power || 26, tube, seed: h.rng() * 100, broken: l.flicker != null ? l.flicker : h.rng() < 0.4, now: 1, on: true };
      h.lamps.push(lamp);
      return lamp;
    }

    // ---------------- characters: the approved pictures ----------------
    // [file, picture width, picture height, the box the character fills inside the picture]
    const CHARS = {
      chester:   ['chester.png',   354, 512, [95, 28, 260, 438]],
      mum:       ['mum.png',       354, 512, [110, 4, 243, 472]],
      thistle:   ['thistle.png',   354, 512, [27, 0, 328, 512]],
      grinpatch: ['grinpatch.png', 354, 512, [52, 92, 305, 393]],
      hollow:    ['hollow.png',    347, 512, [68, 62, 278, 418]],
      drip:      ['drip.png',      343, 512, [46, 6, 298, 439]],
      inkybin:   ['inkybin.png',   354, 512, [15, 4, 329, 508]],
      expreshon: ['expreshon.png', 354, 512, [50, 35, 304, 425]],
      exlena:    ['exlena.png',    354, 512, [82, 43, 272, 438]],
      sockyshok: ['sockyshok.png', 347, 512, [53, 56, 295, 390]],
      blacky:    ['blacky.png',    341, 512, [78, 23, 264, 455]],
    };
    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin('anonymous');
    const charTex = {};
    function charTexture(name) {
      if (!charTex[name]) {
        const url = new URL('./characters/' + CHARS[name][0], document.baseURI).href;
        // if the picture is refused (some hosts hand back a cached copy without sharing headers), ask once more with a fresh address
        const t = texLoader.load(url, undefined, undefined, () => {
          texLoader.load(url + '?h3d=1', (t2) => { t.image = t2.image; t.needsUpdate = true; }, undefined, () => console.warn('[h3d] picture failed to load', name));
        });
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        charTex[name] = t;
      }
      return charTex[name];
    }
    const blobTex = glowTexture('rgba(0,0,0,0.75)', 'rgba(0,0,0,0.4)');
    const TILT = 0.42;
    function makeChar(h, name, height, ghostColor) {
      const C = CHARS[name]; if (!C) throw new Error('unknown character ' + name);
      const [, pw, ph, bb] = C;
      const pad = 3, bx0 = Math.max(0, bb[0] - pad), bx1 = Math.min(pw, bb[2] + pad), by0 = Math.max(0, bb[1] - pad), by1 = Math.min(ph, bb[3] + 1);
      const aspect = (bx1 - bx0) / (by1 - by0), width = height * aspect;
      const geo = new THREE.PlaneGeometry(width, height);
      geo.translate(0, height / 2, 0);
      const uv = geo.attributes.uv;
      const u0 = bx0 / pw, u1 = bx1 / pw, v0 = 1 - by1 / ph, v1 = 1 - by0 / ph;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) < 0.5 ? u0 : u1, uv.getY(i) < 0.5 ? v0 : v1);
      const tex = charTexture(name);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, color: '#ffffff', toneMapped: false });
      const plane = new THREE.Mesh(geo, mat);
      const gmat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false, side: THREE.DoubleSide, color: ghostColor || '#ffffff', toneMapped: false });
      const ghost = new THREE.Mesh(geo, gmat); ghost.renderOrder = 50;
      const pivot = new THREE.Group(); pivot.add(ghost, plane);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.25, width * 0.8), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.85 }));
      shadow.material.map = blobTex;
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03;
      const g = new THREE.Group(); g.add(shadow, pivot);
      h.group.add(g);
      const ch = { name, group: g, pivot, plane, ghost, shadow, mat, gmat, height, width, x: 0, z: 0, y: 0, face: 1, walkT: 0, moving: false, lying: 0, lean: 0, alpha: 1, tint: 1, squash: 1, visible: true, _px: null, _pz: null, auto: true };
      h.chars.push(ch);
      return ch;
    }
    function updateChars(h, dt, t) {
      const yawTop = Math.atan2(camera.position.x - camLook.x, camera.position.z - camLook.z);
      for (const ch of h.chars) {
        ch.group.visible = ch.visible && !(h.fp && ch.self);      // in first person you do not see your own picture
        if (!ch.group.visible) { ch._px = null; continue; }
        // first person: every picture stands straight up and turns to face Chester
        const yaw = h.fp ? Math.atan2(camera.position.x - ch.x, camera.position.z - ch.z) : yawTop;
        if (ch.auto) {          // work out "is it walking" and "which way is it facing" from how it moved
          if (ch._px != null) {
            const dx = ch.x - ch._px, dz = ch.z - ch._pz, sp = Math.hypot(dx, dz) / Math.max(dt, 0.001);
            ch.moving = sp > 0.25 && sp < 40;
            if (ch.autoFace !== false && Math.abs(dx) > 0.004) ch.face = dx > 0 ? 1 : -1;
          }
          ch._px = ch.x; ch._pz = ch.z;
        }
        ch.group.position.set(ch.x, ch.y, ch.z);
        if (ch.moving) ch.walkT += dt * 11; else ch.walkT = 0;
        const bob = ch.moving ? Math.abs(Math.sin(ch.walkT)) * 0.09 * ch.height / 1.5 : Math.sin(t * 1.8 + ch.height) * 0.012;
        const sway = ch.moving ? Math.sin(ch.walkT) * 0.07 : 0;
        ch.pivot.rotation.order = 'YXZ';
        ch.pivot.rotation.y = yaw;
        ch.pivot.rotation.x = h.fp ? 0 : -TILT;
        ch.pivot.position.y = bob + ch.lying * ch.width * 0.42 + (ch.hover || 0);
        const roll = sway + ch.lean + ch.lying * Math.PI / 2;
        ch.plane.rotation.z = roll; ch.ghost.rotation.z = roll;
        const sx = ch.face >= 0 ? 1 : -1;
        ch.plane.scale.set(sx, ch.squash, 1); ch.ghost.scale.set(sx, ch.squash, 1);
        ch.mat.opacity = ch.alpha; ch.mat.color.setScalar(ch.tint);
        if (ch.tintColor) ch.mat.color.set(ch.tintColor);
        ch.gmat.opacity = (h.fp ? 0.2 : 0.3) * ch.alpha * (1 - ch.lying);
        ch.shadow.material.opacity = 0.85 * ch.alpha;
      }
    }

    // ---------------- floating words, glows, pick-ups, doors ----------------
    const labelTex = {};
    function makeLabel(h, text, o) {
      o = o || {};
      const px = 64, font = (o.weight || 'bold') + ' ' + px + 'px Inter, "Segoe UI", Arial, sans-serif';
      const key = text + '|' + (o.color || '') + '|' + (o.glow || '') + '|' + (o.bg || '');
      let rec = labelTex[key];
      if (!rec) {
        const m = makeCanvas(8, 8).getContext('2d'); m.font = font;
        const tw = Math.ceil(m.measureText(text).width), padX = o.bg ? 30 : 22, padY = 20;
        const c = makeCanvas(tw + padX * 2, px + padY * 2), g = c.getContext('2d');
        if (o.bg) { g.fillStyle = o.bg; const r = 22; g.beginPath(); g.moveTo(r, 0); g.arcTo(c.width, 0, c.width, c.height, r); g.arcTo(c.width, c.height, 0, c.height, r); g.arcTo(0, c.height, 0, 0, r); g.arcTo(0, 0, c.width, 0, r); g.closePath(); g.fill(); }
        g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = o.glow || 'rgba(0,0,0,0.95)'; g.shadowBlur = 14;
        g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineJoin = 'round';
        g.strokeText(text, c.width / 2, c.height / 2 + 3);
        g.fillStyle = o.color || '#ffffff';
        g.fillText(text, c.width / 2, c.height / 2 + 3);
        const tex = canvasTex(c, false);
        rec = labelTex[key] = { tex, aspect: c.width / c.height };
      }
      const mat = new THREE.SpriteMaterial({ map: rec.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
      const s = new THREE.Sprite(mat);
      const hm = o.size || 0.42;
      s.scale.set(hm * rec.aspect, hm, 1);
      s.renderOrder = 60;
      h.group.add(s);
      return s;
    }
    const planeGeo = new THREE.PlaneGeometry(1, 1); planeGeo._shared = true;
    // a soft round glow lying on the floor (or standing up if o.upright)
    function makeGlow(h, color, size, o) {
      o = o || {};
      const mat = new THREE.MeshBasicMaterial({ map: glowTexture(rgba(color, 0.9), rgba(color, 0.35)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o.opacity != null ? o.opacity : 0.7, toneMapped: false });
      if (o.sprite) {          // a glow that always faces the camera and shows through walls (a monster's eye in the dark)
        const sm = new THREE.SpriteMaterial({ map: mat.map, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: mat.opacity, toneMapped: false });
        mat.dispose();
        const sp = new THREE.Sprite(sm); sp.scale.set(size, size, 1); sp.renderOrder = 55; h.group.add(sp);
        return sp;
      }
      const m = new THREE.Mesh(planeGeo, mat);
      m.scale.set(size, size, 1);
      if (!o.upright) { m.rotation.x = -Math.PI / 2; m.position.y = 0.04; }
      m.renderOrder = 4;
      h.group.add(m);
      return m;
    }
    // Shallow water lying over part of the floor. rects are in flat-game pixels.
    let waterTex = null;
    function waterTexture() {
      if (waterTex) return waterTex;
      const S = 256, c = makeCanvas(S, S), g = c.getContext('2d'), rng = mulberry32(77);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, S, S);
      g.lineCap = 'round';
      for (let n = 0; n < 26; n++) {
        const x = rng() * S, y = rng() * S, r = 8 + rng() * 26, a0 = rng() * 6.28, a1 = a0 + 1.2 + rng() * 3.4;
        g.strokeStyle = 'rgba(255,255,255,' + (0.25 + rng() * 0.45).toFixed(2) + ')'; g.lineWidth = 1.5 + rng() * 2;
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.55, 0, a0, a1); g.stroke(); }
      }
      waterTex = canvasTex(c, true); waterTex._shared = true;
      return waterTex;
    }
    function makeWater(h, rects, o) {
      o = o || {};
      const tex = waterTexture().clone(); tex.needsUpdate = true; tex._own = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      const mat = new THREE.MeshStandardMaterial({ color: o.color || '#2ba1b5', map: tex, transparent: true, opacity: o.opacity != null ? o.opacity : 0.5, roughness: 0.12, metalness: 0.1, depthWrite: false, emissive: o.color || '#2ba1b5', emissiveIntensity: 0.12 });
      const g = new THREE.Group();
      for (const r of rects) {
        const geo = new THREE.PlaneGeometry(r.w * M, r.h * M);
        const uv = geo.attributes.uv;       // one ripple tile every 3.2 m, lined up across pieces
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (r.x + uv.getX(i) * r.w) * M / 3.2, (r.y + (1 - uv.getY(i)) * r.h) * M / 3.2);
        const m = new THREE.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2; m.position.set((r.x + r.w / 2) * M, o.y != null ? o.y : 0.07, (r.y + r.h / 2) * M);
        m.receiveShadow = true; m.renderOrder = 2;
        g.add(m);
      }
      h.group.add(g);
      const w = { group: g, mat, tex, level: 1 };
      h.waters.push(w);
      return w;
    }
    // The torch beam: a soft bright wedge on the floor in front of Chester.
    function makeBeam(h, o) {
      o = o || {};
      const reach = (o.reach || 240) * M, half = o.half || Math.PI / 4.5;
      const geo = new THREE.CircleGeometry(reach, 24, -half, half * 2);
      const mat = new THREE.MeshBasicMaterial({ map: glowTexture('rgba(255,246,214,0.95)', 'rgba(255,236,190,0.5)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o.opacity != null ? o.opacity : 0.5, toneMapped: false });
      if (h.fp) mat.opacity *= 0.28;      // seen from Chester's own eyes the wedge is right under the camera: keep it faint and let the light do the work
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2; m.position.y = 0.1; m.renderOrder = 5;
      const g = new THREE.Group(); g.add(m);
      const spot = new THREE.PointLight('#fff0c8', 0, reach * 1.3, 1.4); spot.position.set(reach * 0.55, 1.1, 0); g.add(spot);
      h.group.add(g);
      const beam = { group: g, mat, spot, on: true, angle: 0, power: o.power != null ? o.power : 9, base: mat.opacity };
      h.beams.push(beam);
      return beam;
    }
    // small pick-ups
    function makeItem(h, icon, o) {
      o = o || {};
      const b = makeBatch();
      let glowCol = '#ffd94a';
      if (icon === 'coin') { pushCyl(b, 0, 0, 0, 0.2, 0.2, 0.06, '#ffcf3a', 12, '#ffe98a'); pushCyl(b, 0, 0.035, 0, 0.12, 0.12, 0.02, '#e0a520', 10, '#f2c230'); }
      else if (icon === 'gem') { glowCol = o.color || '#ffb347'; pushCyl(b, 0, 0.11, 0, 0.2, 0.02, 0.22, glowCol, 6, mix(glowCol, '#ffffff', 0.5)); pushCyl(b, 0, -0.11, 0, 0.02, 0.2, 0.22, shade(glowCol, 0.8), 6); }
      else if (icon === 'key' || icon === 'key_small' || icon === 'key_brass') {
        const c = icon === 'key_brass' ? '#d09038' : (icon === 'key_small' ? '#dadada' : '#ffd94a');
        pushCyl(b, -0.16, 0, 0, 0.11, 0.11, 0.05, c, 8, mix(c, '#ffffff', 0.3)); pushCyl(b, -0.16, 0.03, 0, 0.05, 0.05, 0.02, '#20180c', 8);
        pushBox(b, 0.08, 0, 0, 0.36, 0.05, 0.06, c); pushBox(b, 0.2, 0, 0.06, 0.05, 0.05, 0.1, c); pushBox(b, 0.11, 0, 0.05, 0.05, 0.05, 0.07, c);
      } else if (icon === 'battery') { glowCol = '#9ad0ff'; pushBox(b, 0, 0, 0, 0.36, 0.2, 0.2, '#30343a'); pushBox(b, -0.1, 0, 0, 0.12, 0.21, 0.21, '#e0b020'); pushBox(b, 0.2, 0, 0, 0.05, 0.1, 0.1, '#c8c8c8'); }
      else if (icon === 'keycard') { glowCol = '#ff5a6a'; pushBox(b, 0, 0, 0, 0.42, 0.03, 0.28, '#e8303e', null, '#ff4a5a'); pushBox(b, 0, 0.02, -0.07, 0.4, 0.01, 0.06, '#ffffff'); pushBox(b, -0.12, 0.02, 0.06, 0.1, 0.01, 0.08, '#ffd94a'); }
      else if (icon === 'crystal') { glowCol = o.color || '#6ac8ff'; pushCyl(b, 0, 0.17, 0, 0.19, 0.02, 0.34, glowCol, 4, mix(glowCol, '#ffffff', 0.6)); pushCyl(b, 0, -0.17, 0, 0.02, 0.19, 0.34, shade(glowCol, 0.75), 4); }
      else if (icon === 'star') { glowCol = '#ffd24a'; pushStar(b, 0.3, 0.135, 0.08, '#fff3a8', '#ffb13a'); }
      else if (icon === 'fishtreat') { glowCol = '#ffb074'; pushBox(b, 0, 0, 0, 0.34, 0.12, 0.16, '#ffb074'); pushBox(b, 0.2, 0, 0, 0.1, 0.16, 0.2, '#c9723c'); pushBox(b, -0.06, 0, 0, 0.05, 0.125, 0.165, '#c9723c'); }
      else { glowCol = o.color || '#9ad0ff'; pushBall(b, 0, 0, 0, 0.16, glowCol); }
      const mesh = batchMesh(b, propMat, false);
      const spin = new THREE.Group(); spin.add(mesh);
      if (icon === 'coin') mesh.rotation.x = Math.PI / 2;
      else if (icon === 'star') mesh.rotation.x = Math.PI / 2 - 0.55;      // leaning back so its face looks up at the camera
      else if (icon !== 'gem' && icon !== 'crystal') mesh.rotation.x = 0.7;
      const g = new THREE.Group(); g.add(spin);
      const glow = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: glowTexture(rgba(glowCol, 0.9), rgba(glowCol, 0.35)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6, toneMapped: false }));
      glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; glow.scale.set(icon === 'crystal' ? 2.2 : 1.1, icon === 'crystal' ? 2.2 : 1.1, 1); g.add(glow);
      const sh = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6 }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; sh.scale.set(0.5, 0.35, 1); g.add(sh);
      h.group.add(g);
      const it = { group: g, spin, glow, seed: h.rng() * 10, speed: icon === 'star' ? 1.7 : (icon === 'coin' || icon === 'gem' || icon === 'crystal' ? 2.4 : 1.1), lift: o.lift != null ? o.lift : 0.55, sway: icon === 'star' };
      h.items.push(it);
      return it;
    }
    // A double door standing in a gap of a wall that runs east to west.
    function makeDoor(h, o) {
      const w = o.w * M, ht = o.h || 2.2, g = new THREE.Group();
      g.position.set(o.x * M, 0, o.y * M);
      const frameMat = new THREE.MeshStandardMaterial({ color: o.frame || '#3a2418', roughness: 0.8 });
      const panelMat = new THREE.MeshStandardMaterial({ color: o.panel || '#6a4628', roughness: 0.7, emissive: o.accent || '#ffd94a', emissiveIntensity: 0 });
      const knobMat = new THREE.MeshStandardMaterial({ color: o.accent || '#ffd94a', roughness: 0.35, metalness: 0.5, emissive: o.accent || '#ffd94a', emissiveIntensity: 0.25 });
      const box = (sx, sy, sz, mat, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || g).add(m); return m; };
      box(0.14, ht + 0.12, 0.34, frameMat, -w / 2 - 0.03, (ht + 0.12) / 2, 0);
      box(0.14, ht + 0.12, 0.34, frameMat, w / 2 + 0.03, (ht + 0.12) / 2, 0);
      box(w + 0.2, 0.14, 0.34, frameMat, 0, ht + 0.12, 0);
      if (h.fp) {          // fill the gap between the top of the door frame and the ceiling
        const top = ht + 0.19, wh = h.wallH || WALL_H;
        if (wh - top > 0.02) box(w + 0.34, wh - top, 0.3, new THREE.MeshStandardMaterial({ color: o.lintel || '#b98aa0', roughness: 0.95 }), 0, top + (wh - top) / 2, 0);
      }
      const leaves = [];
      for (const side of [-1, 1]) {
        const piv = new THREE.Group(); piv.position.set(side * w / 2, 0, 0); g.add(piv);
        const lw = w / 2 - 0.02;
        box(lw, ht, 0.1, panelMat, -side * lw / 2, ht / 2, 0, piv);
        box(lw * 0.68, ht * 0.3, 0.13, frameMat, -side * lw / 2, ht * 0.72, 0, piv).material = new THREE.MeshStandardMaterial({ color: o.frame || '#3a2418', roughness: 0.8, transparent: true, opacity: 0.55 });
        box(lw * 0.68, ht * 0.3, 0.13, frameMat, -side * lw / 2, ht * 0.3, 0, piv).material = new THREE.MeshStandardMaterial({ color: o.frame || '#3a2418', roughness: 0.8, transparent: true, opacity: 0.55 });
        box(0.09, 0.09, 0.22, knobMat, -side * (lw - 0.14), ht * 0.5, 0, piv);
        leaves.push({ piv, side });
      }
      h.group.add(g);
      const d = { group: g, leaves, panelMat, knobMat, frameMat, open: 0, target: 0, height: ht, px: o.x, py: o.y, glow: 0 };
      h.doors.push(d);
      return d;
    }

    // ---------------- furniture (built from boxes, like the Chapter 2 shop) ----------------
    // Every builder gets a box helper B(x, y, z, sx, sy, sz, colour, rot, topColour) that works in the
    // prop's own space: x across (-w/2..w/2), z front to back (-d/2 back/north .. d/2 front/south), y up.
    const WOOD = '#7a5234', WOOD_D = '#5a3a24', WOOD_L = '#9a6c44', METAL = '#59616b';
    const BOOKS = ['#a8473e', '#c4923c', '#4a779c', '#66905a', '#bdb7a0', '#84609a', '#3f6e68', '#b06a3a'];
    const TOYS = ['#e2574c', '#f2c230', '#4a9bd8', '#6cc070', '#e08ad0', '#f28c38'];
    function shelfUnit(B, w, d, rng, o) {
      // a set of shelves full of things. Runs along whichever side is longer.
      const long = d > w * 1.3, L = long ? d : w, T = long ? w : d, H = o.h || 1.9;
      const bx = (x, y, z, sx, sy, sz, c, r, t) => long ? B(z, y, x, sz, sy, sx, c, r, t) : B(x, y, z, sx, sy, sz, c, r, t);
      const frame = o.frame, board = o.board || shade(frame, 1.15);
      bx(-L / 2 + 0.04, H / 2, 0, 0.08, H, T, frame); bx(L / 2 - 0.04, H / 2, 0, 0.08, H, T, frame);
      bx(0, H - 0.03, 0, L, 0.06, T, frame, null, board);
      if (o.back !== false) bx(0, H / 2, long ? 0 : -T / 2 + 0.03, L - 0.1, H - 0.1, 0.05, shade(frame, 0.75));
      const levels = o.levels || 4;
      for (let k = 0; k < levels; k++) {
        const y = 0.12 + k * (H - 0.2) / levels;
        bx(0, y, 0, L - 0.1, 0.05, T - 0.04, board);
        const sidesN = long ? [-1, 1] : [1];
        for (const sd of sidesN) {
          let p = -L / 2 + 0.12;
          while (p < L / 2 - 0.2) {
            const bw = o.books ? 0.07 + rng() * 0.08 : 0.16 + rng() * 0.2;
            if (rng() < (o.fill || 0.8)) {
              const bh = ((H - 0.2) / levels) * (0.5 + rng() * 0.38), bd = Math.min(T * (long ? 0.42 : 0.7), 0.3);
              const col = o.palette[Math.floor(rng() * o.palette.length)];
              const zc = long ? sd * (T / 2 - bd / 2 - 0.03) : (T / 2 - bd / 2 - 0.04);
              bx(p + bw / 2, y + 0.025 + bh / 2, zc, bw, bh, bd, col);
            }
            p += bw + (o.books ? 0.008 : 0.05 + rng() * 0.08);
          }
        }
      }
    }
    function lockerUnit(B, w, d, rng, col) {
      const H = 2.0, dd = Math.min(d, 1.5), z0 = d / 2 - dd / 2;      // stands at the front of its space
      B(0, H / 2 + 0.06, z0, w, H, dd, col, null, shade(col, 0.7));
      for (const s of [-1, 1]) B(s * (w / 2 - 0.08), 0.03, z0, 0.1, 0.06, dd - 0.1, '#20242a');
      const fz = z0 + dd / 2 + 0.012;
      B(0, H / 2 + 0.06, fz, w - 0.12, H - 0.14, 0.02, shade(col, 1.12));
      for (let k = 0; k < 4; k++) B(0, H - 0.3 - k * 0.07, fz + 0.012, w * 0.5, 0.03, 0.02, shade(col, 0.45));
      for (let k = 0; k < 3; k++) B(0, 0.34 + k * 0.07, fz + 0.012, w * 0.5, 0.03, 0.02, shade(col, 0.45));
      B(w * 0.3, H * 0.55, fz + 0.03, 0.06, 0.2, 0.05, '#d8dde2');
      B(-w * 0.18, H * 0.66, fz + 0.012, 0.22, 0.14, 0.02, '#f0ead8');
      if (d - dd > 0.15) {           // boxes stacked behind it so the space reads as "full"
        const bz = -d / 2 + (d - dd) / 2;
        B(-w * 0.14, 0.3, bz, w * 0.6, 0.6, (d - dd) * 0.8, '#b58a52', [0, 0.1, 0], '#c79a60');
        B(w * 0.2, 0.2, bz + 0.05, w * 0.4, 0.4, (d - dd) * 0.6, '#8a6a40', [0, -0.2, 0]);
      }
    }
    function tableUnit(B, w, d, H, top, leg, thick) {
      B(0, H - thick / 2, 0, w, thick, d, top, null, shade(top, 1.12));
      const lx = w / 2 - 0.1, lz = d / 2 - 0.1;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * lx, (H - thick) / 2, sz * lz, 0.1, H - thick, 0.1, leg);
    }
    function chestUnit(B, w, d, body, band, lock, lid) {
      const hB = 0.48, hL = 0.26;
      B(0, hB / 2, 0, w, hB, d, body);
      B(0, hB + hL / 2, 0, w, hL, d * 0.96, lid || shade(body, 1.12), null, shade(lid || body, 1.25));
      B(0, hB + hL + 0.04, 0, w * 0.98, 0.08, d * 0.7, lid || shade(body, 1.12), null, shade(lid || body, 1.25));
      for (const s of [-0.32, 0.32]) { B(s * w, (hB + hL) / 2, 0, 0.09, hB + hL + 0.03, d + 0.03, band); B(s * w, hB + hL + 0.06, 0, 0.09, 0.1, d * 0.72, band); }
      B(0, hB, 0, w + 0.02, 0.06, d + 0.03, band);
      B(0, hB - 0.05, d / 2 + 0.03, 0.16, 0.2, 0.05, lock);
    }
    const PROPS = {
      bed(B, w, d, rng) {
        B(0, 0.2, 0, w, 0.3, d, WOOD); B(-w / 2 + 0.06, 0.5, 0, 0.12, 1.0, d, WOOD_D, null, WOOD);
        B(w / 2 - 0.05, 0.32, 0, 0.1, 0.64, d, WOOD_D);
        B(0.02, 0.44, 0, w - 0.24, 0.2, d - 0.1, '#e8e2d4');
        B(-w / 2 + 0.42, 0.6, 0, 0.5, 0.14, d * 0.62, '#f4f0e6', [0, 0, 0.08]);
        B(w * 0.16, 0.57, 0, w * 0.6, 0.1, d - 0.06, '#3e6f9e', null, '#4f86b8');
        for (let k = 0; k < 4; k++) B(w * 0.16 - w * 0.24 + k * w * 0.16, 0.625, 0, 0.04, 0.012, d - 0.08, '#2f5a84');
      },
      chest(B, w, d) { chestUnit(B, w, d, '#3d7f86', '#2c3238', '#e0b040', '#4b949a'); },
      tchest(B, w, d) { chestUnit(B, w, d, '#8a5a2a', '#f2c230', '#fff2a0', '#a06a30'); },
      shelf(B, w, d, rng) { shelfUnit(B, w, d, rng, { frame: '#7fb89a', board: '#9bd0b2', palette: TOYS, levels: 3, h: 1.7, fill: 0.6 }); },
      bookcase(B, w, d, rng) { shelfUnit(B, w, d, rng, { frame: WOOD, board: WOOD_L, palette: BOOKS, levels: 4, h: 2.0, books: true, fill: 0.93, back: false }); },
      cabinet(B, w, d) {
        const H = 2.05, dd = Math.min(d, 1.2), z0 = d / 2 - dd / 2;
        B(0, H / 2, z0, w, H, dd, WOOD_D, null, shade(WOOD_D, 0.8));
        B(0, H + 0.05, z0, w + 0.1, 0.1, dd + 0.08, WOOD);
        const fz = z0 + dd / 2 + 0.015;
        for (const s of [-1, 1]) { B(s * w * 0.24, H / 2, fz, w * 0.44, H - 0.2, 0.03, WOOD); B(s * w * 0.24, H * 0.62, fz + 0.012, w * 0.3, H * 0.4, 0.02, WOOD_D); B(s * 0.06, H * 0.5, fz + 0.04, 0.05, 0.12, 0.05, '#d8b040'); }
        if (d - dd > 0.15) B(0, 0.25, -d / 2 + (d - dd) / 2, w * 0.8, 0.5, (d - dd) * 0.8, '#6a4a30');
      },
      blocks(B, w, d, rng) {
        const s = Math.min(w, d) * 0.36;
        const spots = [[-0.3, 0, 0.1], [0.12, 0, 0.2], [-0.05, 0, -0.25], [0.32, 0, -0.18], [-0.1, 1, 0.12], [0.1, 1, -0.2], [-0.02, 2, 0.0]];
        spots.forEach(([x, lv, z], k) => B(x * w, s / 2 + lv * s, z * d, s, s, s, TOYS[k % TOYS.length], [0, rng() * 0.6 - 0.3, 0], shade(TOYS[k % TOYS.length], 1.15)));
      },
      horse(B, w, d) {
        const c = '#e8d8b0', br = '#7a4a26';
        for (const s of [-1, 1]) { B(0, 0.06, s * d * 0.28, w * 0.96, 0.08, 0.1, br); B(-w * 0.44, 0.13, s * d * 0.28, 0.14, 0.1, 0.1, br, [0, 0, -0.5]); B(w * 0.44, 0.13, s * d * 0.28, 0.14, 0.1, 0.1, br, [0, 0, 0.5]); }
        for (const sx of [-0.24, 0.24]) for (const sz of [-1, 1]) B(sx * w, 0.36, sz * d * 0.24, 0.1, 0.56, 0.1, c);
        B(0, 0.78, 0, w * 0.62, 0.36, d * 0.5, c, null, shade(c, 1.06));
        B(0, 0.98, 0, w * 0.3, 0.06, d * 0.54, '#c8323a');
        B(w * 0.32, 1.1, 0, 0.2, 0.5, d * 0.3, c, [0, 0, -0.45]);
        B(w * 0.45, 1.3, 0, 0.36, 0.22, d * 0.3, c, [0, 0, -0.25]);
        B(w * 0.26, 1.2, 0, 0.08, 0.5, d * 0.14, br, [0, 0, -0.45]);
        B(-w * 0.36, 0.86, 0, 0.1, 0.44, 0.1, br, [0, 0, 0.6]);
        B(w * 0.5, 1.36, d * 0.155, 0.05, 0.05, 0.02, '#1a1a1a');
      },
      doll(B, w, d) {
        const H = 1.05, wall = '#d9a0b0';
        B(0, 0.05, 0, w, 0.1, d, '#5a4a40');
        B(0, 0.1 + H / 2, -d * 0.1, w * 0.9, H, d * 0.7, wall);
        B(0, 0.1 + H * 0.5, d * 0.255, w * 0.86, 0.05, 0.04, '#6a4636'); 
        for (const sx of [-0.28, 0, 0.28]) for (const sy of [0.28, 0.76]) B(sx * w, 0.1 + H * sy, d * 0.255, w * 0.16, H * 0.24, 0.03, sx === 0 && sy < 0.5 ? '#5a3a2a' : '#3a2a3a');
        const rw = w * 0.56;
        B(-w * 0.22, 0.1 + H + 0.24, -d * 0.1, rw, 0.08, d * 0.8, '#2a2630', [0, 0, 0.62]);
        B(w * 0.22, 0.1 + H + 0.24, -d * 0.1, rw, 0.08, d * 0.8, '#2a2630', [0, 0, -0.62]);
        B(0, 0.1 + H + 0.18, -d * 0.1, w * 0.5, 0.36, d * 0.68, wall);
        B(w * 0.26, 0.1 + H + 0.5, -d * 0.2, 0.14, 0.4, 0.14, '#5a3b30');
      },
      drawer(B, w, d) {
        const H = 1.0, c = '#e2cc6a';
        B(0, H / 2, 0, w, H, d, c, null, shade(c, 1.12));
        B(0, H + 0.03, 0, w + 0.08, 0.06, d + 0.06, shade(c, 1.05));
        for (let k = 0; k < 3; k++) { B(0, 0.2 + k * 0.3, d / 2 + 0.012, w - 0.14, 0.24, 0.03, shade(c, 0.9)); for (const s of [-0.22, 0.22]) B(s * w, 0.2 + k * 0.3, d / 2 + 0.04, 0.07, 0.07, 0.05, '#8a6a2a'); }
        B(w * 0.12, H + 0.09, 0.02, 0.26, 0.06, 0.08, '#d83a3a', [0, 0.4, 0]);
      },
      rug(B, w, d) {
        B(0, 0.012, 0, w, 0.024, d, '#9fc6ae');
        const n = 7; for (let k = 0; k < n; k++) if (k % 2) B(-w / 2 + (k + 0.5) * w / n, 0.02, 0, w / n * 0.7, 0.024, d * 0.94, '#e6e2cc');
        B(0, 0.018, d / 2 - 0.03, w, 0.03, 0.06, '#6f9a84'); B(0, 0.018, -d / 2 + 0.03, w, 0.03, 0.06, '#6f9a84');
      },
      panel(B, w, d) {
        // the picture lock: a big framed board standing against the back of its space
        const H = 1.7, z0 = -d / 2 + 0.1;
        B(0, 0.12, z0 + 0.1, w, 0.24, 0.5, WOOD_D);
        B(0, 0.24 + H / 2, z0, w, H, 0.16, '#c8a23a', null, '#e0bc50');
        B(0, 0.24 + H / 2, z0 + 0.085, w - 0.2, H - 0.2, 0.03, '#3d3530');
        const cols = ['#c85a4a', '#4a8fc8', '#5cae6a', '#e0c050'];
        for (let k = 0; k < 4; k++) B(-w * 0.33 + k * w * 0.22, 0.24 + H * 0.64, z0 + 0.105, w * 0.17, H * 0.34, 0.02, cols[k]);
        B(0, 0.24 + H * 0.26, z0 + 0.105, w * 0.3, H * 0.26, 0.03, '#d8b040', null, '#f0d060');
        B(0, 0.24 + H * 0.24, z0 + 0.125, 0.09, 0.14, 0.02, '#1a1410');
      },
      table(B, w, d) { tableUnit(B, w, d, 0.82, WOOD, WOOD_D, 0.1); },
      workbench(B, w, d, rng) {
        tableUnit(B, w, d, 0.9, '#a8854e', WOOD_D, 0.12);
        B(0, 0.25, 0, w - 0.3, 0.06, d - 0.3, WOOD);
        B(-w * 0.34, 1.02, -d * 0.1, 0.36, 0.24, 0.3, '#39495e'); B(-w * 0.34, 1.16, 0.08, 0.14, 0.12, 0.3, '#52647c');
        B(w * 0.1, 0.93, 0.05, 0.4, 0.05, 0.08, '#8a939e', [0, 0.5, 0]); B(w * 0.26, 0.93, -0.1, 0.34, 0.05, 0.07, '#8a939e', [0, -0.7, 0]);
        B(w * 0.36, 0.98, 0.12, 0.26, 0.16, 0.2, '#c8323a');
        B(w * 0.22, 0.4, 0, 0.5, 0.26, d * 0.5, '#6a7a56');
      },
      chair(B, w, d) {
        const s = Math.min(w, d, 0.8);
        tableUnit(B, s, s, 0.5, '#b8433e', WOOD_D, 0.1);
        B(0, 0.92, -s / 2 + 0.05, s, 0.2, 0.07, WOOD); B(0, 0.7, -s / 2 + 0.05, s, 0.08, 0.07, WOOD);
        for (const sx of [-1, 1]) B(sx * (s / 2 - 0.05), 0.76, -s / 2 + 0.05, 0.08, 0.54, 0.08, WOOD_D);
      },
      basket(B, w, d, rng, R) {
        const r = Math.min(w, d) / 2;
        R.cyl(0, 0.26, 0, r * 0.74, r, 0.52, '#c89a42', 10, '#5a4220');
        R.cyl(0, 0.53, 0, r * 1.04, r * 1.04, 0.06, '#dcb052', 10, '#4a3618');
        for (const s of [-1, 1]) B(s * r * 1.02, 0.62, 0, 0.08, 0.16, 0.3, '#b08632');
        B(0.06, 0.52, 0.02, r * 0.9, 0.12, r * 0.8, '#b8433e', [0.1, 0.5, 0.1]);
      },
      clock(B, w, d) {
        const ww = Math.min(w, 0.8), dd = Math.min(d, 0.6), z0 = d / 2 - dd / 2;
        B(0, 0.12, z0, ww + 0.1, 0.24, dd + 0.08, WOOD_D);
        B(0, 0.95, z0, ww * 0.74, 1.5, dd * 0.8, WOOD);
        B(0, 0.95, z0 + dd * 0.4 + 0.012, ww * 0.46, 1.1, 0.02, '#2a1c14');
        B(0, 0.7, z0 + dd * 0.4 + 0.03, 0.05, 0.6, 0.02, '#d8b040'); B(0, 0.42, z0 + dd * 0.4 + 0.035, 0.16, 0.16, 0.03, '#e8c850');
        B(0, 1.98, z0, ww, 0.56, dd, WOOD, null, WOOD_D);
        B(0, 1.98, z0 + dd / 2 + 0.012, ww * 0.74, 0.42, 0.02, '#efe6c8');
        B(0, 2.03, z0 + dd / 2 + 0.03, 0.03, 0.18, 0.02, '#1a1410'); B(0.05, 1.98, z0 + dd / 2 + 0.03, 0.12, 0.03, 0.02, '#1a1410');
        B(0, 2.3, z0, ww * 0.7, 0.1, dd * 0.8, WOOD_D);
      },
      locker(B, w, d, rng) { lockerUnit(B, w, d, rng, '#c8372e'); },
      locker_g(B, w, d, rng) { lockerUnit(B, w, d, rng, '#4f9e48'); },
      locker_b(B, w, d, rng) { lockerUnit(B, w, d, rng, '#4a7fc0'); },
      crate(B, w, d) {
        const H = Math.min(1.0, Math.max(w, d) * 0.6), c = '#8a6238';
        B(0, H / 2, 0, w, H, d, c, null, shade(c, 1.15));
        for (const s of [-1, 1]) { B(s * (w / 2 - 0.06), H / 2, d / 2 + 0.012, 0.12, H, 0.03, WOOD_D); B(0, H / 2 + s * (H / 2 - 0.06), d / 2 + 0.012, w, 0.12, 0.03, WOOD_D); }
        B(0, H / 2, d / 2 + 0.01, w * 1.1, 0.1, 0.02, WOOD_D, [0, 0, Math.atan2(H, w)]);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - 0.05), H + 0.01, sz * (d / 2 - 0.05), 0.14, 0.03, 0.14, '#3a3f46');
      },
      box(B, w, d) {
        const H = Math.min(0.95, Math.max(w, d) * 0.5), c = '#c69a5c';
        B(0, H / 2, 0, w, H, d, c, null, shade(c, 1.12));
        B(0, H + 0.005, 0, 0.14, 0.012, d, '#e2cfa0'); B(0, H * 0.75, d / 2 + 0.01, 0.14, H * 0.5, 0.012, '#e2cfa0');
      },
      barrel(B, w, d, rng, R) {
        const r = Math.min(w, d) / 2;
        R.cyl(0, 0.2, 0, r * 0.82, r, 0.4, '#7a5234', 12); R.cyl(0, 0.6, 0, r, r, 0.4, '#84593a', 12); R.cyl(0, 1.0, 0, r, r * 0.82, 0.4, '#7a5234', 12, '#5c3e26');
        for (const y of [0.12, 0.42, 0.78, 1.1]) R.cyl(0, y, 0, r * (y > 0.3 && y < 0.9 ? 1.03 : 0.93), r * (y > 0.3 && y < 0.9 ? 1.03 : 0.93), 0.06, '#4a4f58', 12);
      },
      shelf2(B, w, d, rng) {
        // a low bench shelf
        B(0, 0.52, 0, w, 0.08, d, '#5b7f9e', null, '#6f96b8');
        for (const s of [-1, 1]) B(s * (w / 2 - 0.12), 0.25, 0, 0.1, 0.5, d * 0.9, '#3f5a72');
        B(0, 0.2, 0, w - 0.3, 0.05, d * 0.8, '#4a6a86');
        let p = -w / 2 + 0.2; while (p < w / 2 - 0.3) { const s = 0.16 + rng() * 0.2; if (rng() < 0.7) B(p + s / 2, 0.56 + s / 2, 0, s, s, Math.min(d * 0.7, s), BOOKS[Math.floor(rng() * BOOKS.length)], [0, rng() * 0.4, 0]); p += s + 0.1 + rng() * 0.2; }
      },
      mop(B, w, d, rng, R) {
        R.cyl(0, 0.22, d * 0.2, 0.22, 0.26, 0.44, '#4a7fc0', 10, '#1c2c40');
        B(0.02, 0.75, -d * 0.02, 0.05, 1.5, 0.05, '#b08a52', [0.42, 0, 0.06]);
        B(0, 0.06, -d * 0.36, 0.36, 0.12, 0.3, '#c9c4b2', [0, 0.3, 0]);
      },
      desk(B, w, d) {
        tableUnit(B, w, d, 0.82, '#6a3f24', '#4a2c1a', 0.1);
        B(0, 0.6, 0, w - 0.3, 0.2, d - 0.2, '#5a3520'); B(0, 0.6, d / 2 - 0.08, 0.2, 0.05, 0.05, '#d8b040');
        B(-w * 0.3, 0.86, -d * 0.1, 0.2, 0.04, 0.14, '#2a2a2a'); B(-w * 0.3, 1.02, -d * 0.1, 0.04, 0.3, 0.04, '#c8a030');
        B(-w * 0.26, 1.18, -d * 0.06, 0.36, 0.1, 0.18, '#2f8a56', null, '#3fae6e');
        B(w * 0.14, 0.87, 0.02, 0.4, 0.06, 0.3, '#e8dcb0', [0, 0.15, 0], '#f4ecc8');
      },
      globe(B, w, d, rng, R) {
        const r = Math.min(w, d, 0.9) * 0.46;
        R.cyl(0, 0.05, 0, r * 0.9, r * 0.9, 0.1, WOOD_D, 10); R.cyl(0, 0.45, 0, 0.05, 0.05, 0.7, WOOD, 6);
        R.ball(0, 0.8 + r, 0, r, '#3f7fae', '#5c9a52');
        B(0, 0.8 + r, 0, 0.05, r * 2.3, 0.05, '#c8a030', [0, 0, 0.4]);
      },
      bin(B, w, d, rng, R) {
        const r = Math.min(w, d) / 2 * 0.9;
        R.cyl(0, 0.36, 0, r * 0.8, r, 0.72, '#3a5a4a', 10, '#16201a');
        for (let k = 0; k < 4; k++) B((rng() - 0.5) * r, 0.74 + rng() * 0.06, (rng() - 0.5) * r, 0.16, 0.12, 0.16, '#efece2', [rng(), rng() * 3, rng()]);
      },
      // ---- Level 2: the flooded sublevel ----
      tank(B, w, d) {
        const H = 1.25, st = 0.5;
        B(0, st / 2, 0, w, st, d, '#3b4a52', null, '#4b5c66');                      // stand
        B(0, st + 0.04, 0, w + 0.06, 0.08, d + 0.06, '#5a7680');
        B(0, st + 0.1 + (H - 0.3) / 2, 0, w - 0.08, H - 0.3, d - 0.08, '#2a8fa6', null, '#45c2d8');   // the water
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - 0.03), st + H / 2, sz * (d / 2 - 0.03), 0.06, H, 0.06, '#5a7680');
        for (const sz of [-1, 1]) B(0, st + H, sz * (d / 2 - 0.03), w + 0.04, 0.07, 0.1, '#5a7680', null, '#6f8c96');      // open top: just a rim
        for (const sx of [-1, 1]) B(sx * (w / 2 - 0.03), st + H, 0, 0.1, 0.07, d + 0.04, '#5a7680', null, '#6f8c96');
        B(-w * 0.25, st + 0.2, 0, 0.3, 0.2, d * 0.4, '#d98a6a'); B(w * 0.2, st + 0.28, 0.05, 0.12, 0.4, 0.12, '#4fae6a'); B(w * 0.3, st + 0.24, -0.1, 0.1, 0.32, 0.1, '#3f9a5a');
      },
      shelf_aq(B, w, d) {
        const H = 1.15, dd = Math.max(d, 0.5);
        for (const s of [-1, 1]) B(s * (w / 2 - 0.05), H / 2, 0, 0.1, H, dd, '#5a3c22');
        for (const y of [0.3, 0.72, H]) B(0, y, 0, w, 0.07, dd, '#6b4a2a', null, '#7d5a36');
        const cols = ['#7ad7ff', '#ffd68a', '#b99cff', '#bff0d0'];
        for (let i = 0; i < 4; i++) { const x = -w / 2 + (i + 0.5) * w / 4; B(x, H + 0.2, 0, 0.28, 0.32, 0.28, cols[i], null, mix(cols[i], '#ffffff', 0.4)); B(x, H + 0.38, 0, 0.3, 0.06, 0.3, '#3a2a1a'); B(x + 0.1, 0.84, 0, 0.22, 0.18, 0.24, cols[(i + 2) % 4]); }
      },
      cabinet_teal(B, w, d) {
        const H = 1.9;
        B(0, H / 2, 0, w, H, d, '#4b7f88', null, '#5e96a0');
        for (const s of [-1, 1]) { B(s * w * 0.24, H / 2, d / 2 + 0.012, w * 0.44, H - 0.24, 0.03, '#355f67'); B(s * 0.07, H * 0.5, d / 2 + 0.04, 0.05, 0.14, 0.05, '#e8eef0'); }
        B(0, 0.04, 0, w + 0.06, 0.08, d + 0.06, '#2c4a50');
      },
      bucket(B, w, d, rng, R) {
        const r = Math.min(w, d) / 2;
        R.cyl(0, 0.3, 0, r * 0.72, r, 0.6, '#5b6f82', 12, '#2a8fa6');
        R.cyl(0, 0.6, 0, r * 1.04, r * 1.04, 0.05, '#7f93a6', 12, '#2a8fa6');
        B(0, 0.8, 0, r * 2.1, 0.04, 0.04, '#c0cbd2'); for (const s of [-1, 1]) B(s * r * 1.02, 0.7, 0, 0.04, 0.22, 0.04, '#c0cbd2');
      },
      book(B, w, d) {
        B(0, 0.05, 0, w, 0.1, Math.max(d, 0.5), '#5c2a2a', [0, 0.12, 0], '#7a3838');
        B(0, 0.105, 0, w * 0.8, 0.012, Math.max(d, 0.5) * 0.7, '#f5d06b', [0, 0.12, 0]);
        B(w * 0.38, 0.05, 0, 0.03, 0.08, Math.max(d, 0.5) * 0.94, '#efe6c8', [0, 0.12, 0]);
      },
      pipes(B, w, d, rng, R) {
        // a bank of big pipes standing against the back wall
        const n = 5;
        for (let k = 0; k < n; k++) { const x = -w / 2 + (k + 0.5) * w / n; R.cyl(x, 1.05, 0, 0.17, 0.17, 2.1, k % 2 ? '#8a98a0' : '#9aa8b0', 10, '#6d7a82'); R.cyl(x, 0.5 + (k % 3) * 0.5, 0, 0.215, 0.215, 0.1, '#6d7a82', 10); }
        B(0, 1.75, 0, w, 0.2, 0.2, '#7d8b93'); B(0, 0.28, 0, w, 0.16, 0.16, '#7d8b93');
        B(-w * 0.3, 1.3, 0.2, 0.2, 0.2, 0.06, '#c04242'); B(w * 0.22, 0.9, 0.2, 0.2, 0.2, 0.06, '#d5a64e');
      },
      pump(B, w, d, rng, R) {
        B(0, 0.12, 0, w, 0.24, d, '#3d444d');
        B(0, 0.62, 0, w * 0.84, 0.76, d * 0.8, '#6a7480', null, '#7d8894');
        R.cyl(0, 1.2, 0, 0.3, 0.3, 0.44, '#c04242', 12, '#d85a5a'); R.cyl(0, 1.48, 0, 0.1, 0.1, 0.16, '#30343a', 8);
        R.cyl(w * 0.34, 0.75, 0, 0.11, 0.11, 1.5, '#8a6a3a', 8); B(w * 0.2, 1.46, 0, 0.36, 0.1, 0.1, '#8a6a3a');
        B(-w * 0.28, 0.7, d * 0.4 + 0.02, 0.26, 0.26, 0.04, '#efe6c8'); B(-w * 0.28, 0.72, d * 0.4 + 0.045, 0.03, 0.14, 0.02, '#1a1a22', [0, 0, 0.7]);
      },
      wheel(B, w, d, rng, R) {
        // the stand for the pipe wheel. The wheel itself is added by the level so it can turn and change colour.
        B(0, 0.1, 0, w * 0.9, 0.2, d * 0.9, '#2c3a42');
        R.cyl(0, 0.62, 0, 0.16, 0.2, 0.9, '#3a4d56', 10, '#4a5f6a');
        B(0, 1.02, 0.1, 0.3, 0.3, 0.3, '#3a4d56', [0.5, 0, 0]);
      },
      panel_blue(B, w, d) {
        const H = 1.0, dd = Math.max(d, 0.7);
        B(0, H / 2, 0, w, H, dd, '#1c3a55', null, '#27507a');
        B(0, H + 0.14, -dd * 0.12, w, 0.4, dd * 0.6, '#1c3a55', [-0.5, 0, 0], '#27507a');
        B(-w * 0.34, 0.5, dd / 2 + 0.012, 0.3, 0.4, 0.02, '#ffd94a'); B(-w * 0.34, 0.5, dd / 2 + 0.025, 0.05, 0.22, 0.02, '#1a1a22');
      },
      panel_big(B, w, d) {
        const H = 1.05, dd = Math.max(d, 0.9);
        B(0, H / 2, 0, w, H, dd, '#3a2f34', null, '#4a3d44');
        B(0, H + 0.34, -dd / 2 + 0.1, w, 0.68, 0.2, '#2e262a', null, '#4a3d44');       // the back board with the lights
        for (const s of [-1, 1]) B(s * (w / 2 - 0.05), H + 0.2, -dd * 0.05, 0.1, 0.4, dd * 0.8, '#3a2f34');
        for (let k = 0; k < 6; k++) B(-w / 2 + (k + 0.5) * w / 6, H + 0.02, dd * 0.18, w / 9, 0.05, 0.22, k % 2 ? '#8a939e' : '#59616b');
      },
      locker_grey(B, w, d, rng) { lockerUnit(B, w, d, rng, '#6f8290'); },
      gauge(B, w, d, rng, R) {
        // post and round dial housing. The face, needle and colour ring are added by the level.
        R.cyl(0, 0.06, 0, 0.26, 0.3, 0.12, '#2a2a33', 10);
        R.cyl(0, 0.62, 0, 0.07, 0.07, 1.1, '#4a4f58', 8);
      },
      console(B, w, d) {
        const H = 0.86;
        B(0, H / 2, 0, w, H, d, '#2a2a33', null, '#3a3a46');
        B(0, H + 0.06, d * 0.2, w * 0.8, 0.05, d * 0.36, '#15151c', [0.08, 0, 0]);          // keyboard
        for (let k = 0; k < 5; k++) B(-w * 0.3 + k * w * 0.15, H + 0.1, d * 0.2, w * 0.1, 0.02, d * 0.26, '#4a4a55', [0.08, 0, 0]);
        B(0, H + 0.5, -d * 0.2, w * 0.86, 0.78, 0.16, '#1c1c24', [-0.14, 0, 0]);             // monitor
        B(0, H + 0.1, -d * 0.2, 0.2, 0.2, 0.14, '#1c1c24');
      },
      ochair(B, w, d, rng, R) {
        const s = Math.min(w, d, 0.8);
        for (let k = 0; k < 5; k++) B(Math.sin(k * 1.2566) * s * 0.3, 0.05, Math.cos(k * 1.2566) * s * 0.3, 0.1, 0.06, s * 0.6, '#2a2a33', [0, k * 1.2566, 0]);
        R.cyl(0, 0.28, 0, 0.05, 0.05, 0.44, '#8a939e', 8);
        B(0, 0.54, 0, s, 0.12, s, '#4a4a55', null, '#5a5a66');
        B(0, 0.98, -s / 2 + 0.05, s * 0.92, 0.66, 0.1, '#4a4a55', [0.1, 0, 0], '#5a5a66');
      },
      crate_red(B, w, d) {
        const H = Math.min(1.0, Math.max(w, d) * 0.6), c = '#a63e32';
        B(0, H / 2, 0, w, H, d, c, null, shade(c, 1.15));
        for (const s of [-1, 1]) { B(s * (w / 2 - 0.06), H / 2, d / 2 + 0.012, 0.12, H, 0.03, shade(c, 0.6)); B(0, H / 2 + s * (H / 2 - 0.06), d / 2 + 0.012, w, 0.12, 0.03, shade(c, 0.6)); }
        B(0, H / 2, d / 2 + 0.01, w * 1.1, 0.1, 0.02, shade(c, 0.6), [0, 0, Math.atan2(H, w)]);
      },
      board(B, w, d) {
        // a notice board on two legs
        const H = 1.25, z0 = -d / 2 + 0.12;
        for (const s of [-1, 1]) B(s * (w / 2 - 0.1), 0.95, z0, 0.1, 1.9, 0.1, '#3a2f20');
        B(0, 0.7 + H / 2, z0 + 0.04, w, H, 0.1, '#3a2f20', null, '#4a3d2a');
        B(0, 0.7 + H / 2, z0 + 0.1, w - 0.16, H - 0.16, 0.02, '#c8a86a');
        const pc = ['#f4ecc8', '#ffd68a', '#bff0d0', '#f4ecc8', '#ffb0a0'];
        for (let k = 0; k < 5; k++) B(-w * 0.34 + (k % 3) * w * 0.33, 0.7 + H * (k < 3 ? 0.68 : 0.3), z0 + 0.118, w * 0.24, H * 0.3, 0.012, pc[k], [0, 0, (k % 2 ? 0.06 : -0.05)]);
      },
      // ---- Level 3: the changed corridor ----
      plush(B, w, d, rng, R) {
        // a heap of soft toys
        const cols = ['#e8a0b8', '#a8c8f0', '#f0d890', '#b8e0b0', '#c8a8e8', '#f0b890'];
        B(0, 0.03, 0, w, 0.06, d, '#6a5a7a', null, '#7a6a8a');
        const spots = [[-0.28, 0.26, 0.12, 0.26], [0.26, 0.24, 0.16, 0.24], [0.0, 0.28, -0.2, 0.28], [-0.1, 0.62, 0.02, 0.24], [0.16, 0.56, -0.1, 0.2], [0.02, 0.9, -0.03, 0.19]];
        spots.forEach(([x, y, z, r], k) => {
          const c = cols[k % cols.length];
          R.ball(x * w, y, z * d, r, c, shade(c, 0.86));
          R.ball(x * w - r * 0.62, y + r * 0.78, z * d, r * 0.34, shade(c, 0.9)); R.ball(x * w + r * 0.62, y + r * 0.78, z * d, r * 0.34, shade(c, 0.9));
          B(x * w - r * 0.34, y + r * 0.16, z * d + r * 0.93, 0.05, 0.05, 0.03, '#1a1a22'); B(x * w + r * 0.34, y + r * 0.16, z * d + r * 0.93, 0.05, 0.05, 0.03, '#1a1a22');
        });
      },
      easel(B, w, d) {
        // a painting on a stand, hanging crooked
        const z0 = d * 0.05;
        for (const s of [-1, 1]) B(s * w * 0.3, 0.95, z0, 0.08, 1.95, 0.08, WOOD_D, [-0.2, 0, s * -0.1]);
        B(0, 0.9, z0 - 0.5, 0.08, 1.85, 0.08, WOOD_D, [0.3, 0, 0]);
        B(0, 0.6, z0 + 0.2, w * 0.74, 0.07, 0.16, WOOD);
        const tilt = [-0.2, 0, 0.17], py = 1.26, pz = z0 + 0.1, pw = w * 0.8, ph = 1.05;
        B(0, py, pz, pw, ph, 0.07, '#c8a23a', tilt, '#e0bc50');
        B(0, py, pz + 0.04, pw - 0.16, ph - 0.16, 0.03, '#40598c', tilt);
        B(-pw * 0.12, py - 0.2, pz + 0.085, pw * 0.56, 0.3, 0.02, '#4f8a5c', tilt);
        B(pw * 0.2, py + 0.18, pz - 0.0, 0.24, 0.24, 0.1, '#f0d890', tilt);
        B(-pw * 0.2, py + 0.12, pz + 0.02, 0.32, 0.12, 0.085, '#c88a9a', tilt);
      },
      armchair(B, w, d) {
        const c = '#8a3a3a', ww = Math.min(w, 1.4), dd = Math.min(d, 1.2);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (ww / 2 - 0.1), 0.07, sz * (dd / 2 - 0.1), 0.1, 0.14, 0.1, WOOD_D);
        B(0, 0.36, 0.04, ww - 0.36, 0.44, dd - 0.16, c, null, shade(c, 1.18));
        B(0, 0.62, 0.08, ww - 0.44, 0.1, dd - 0.34, '#a84a4a', null, '#bb5a5a');
        B(0, 0.9, -dd / 2 + 0.14, ww - 0.1, 1.5, 0.26, c, [-0.1, 0, 0], shade(c, 1.18));
        for (const s of [-1, 1]) B(s * (ww / 2 - 0.11), 0.52, 0.03, 0.22, 0.76, dd - 0.14, shade(c, 0.9), null, shade(c, 1.1));
        B(ww * 0.1, 0.7, 0.14, 0.34, 0.06, 0.26, '#3f6a8a', [0, 0.3, 0], '#f4ecc8');       // a book left on the seat
      },
      steelcab(B, w, d) {
        const H = 1.95, c = '#8f9ba6';
        B(0, 0.05, 0, w, 0.1, d, '#3a4048');
        B(0, 0.1 + H / 2, 0, w - 0.04, H, d - 0.04, c, null, shade(c, 0.8));
        for (const s of [-1, 1]) {
          B(s * w * 0.235, 0.1 + H / 2, d / 2 - 0.005, w * 0.43, H - 0.16, 0.03, shade(c, 1.1));
          B(s * 0.07, 0.1 + H * 0.52, d / 2 + 0.025, 0.05, 0.24, 0.05, '#30363c');
          for (let k = 0; k < 3; k++) B(s * w * 0.235, 0.1 + H - 0.26 - k * 0.07, d / 2 + 0.012, w * 0.26, 0.03, 0.02, shade(c, 0.5));
        }
        B(-w * 0.22, 0.1 + H * 0.62, d / 2 + 0.014, 0.26, 0.16, 0.02, '#f4d23a');          // warning sticker
      },
      rubble(B, w, d, rng) {
        // a heap of broken wall
        const cols = ['#b88098', '#8a6474', '#6a5560', '#9a9088', '#77706a'];
        for (let k = 0; k < 16; k++) {
          const a = rng() * 6.283, rr = Math.sqrt(rng()) * 0.46, s = 0.2 + rng() * 0.36, lift = (1 - rr * 1.9) * 0.55;
          B(Math.cos(a) * rr * w, s * 0.4 + Math.max(0, lift) * rng(), Math.sin(a) * rr * d, s * 1.3, s * 0.8, s, cols[k % cols.length], [rng() * 0.8 - 0.4, rng() * 3, rng() * 0.8 - 0.4]);
        }
        B(0, 0.2, 0, w * 0.6, 0.4, d * 0.6, '#6a5560', [0, 0.4, 0], '#8a6474');
        B(-w * 0.1, 0.56, 0.05, w * 0.36, 0.34, d * 0.34, '#b88098', [0.2, 1.0, 0.25]);
      },
      wreck(B, w, d, rng) {
        // a set of shelves that has fallen over
        B(0, 0.34, 0, w * 0.98, 0.1, d * 0.94, WOOD, [0, 0.1, 0.32], WOOD_L);
        B(0, 0.2, 0.06, w * 0.94, 0.08, d * 0.5, WOOD_D, [0.06, -0.14, 0.2]);
        for (const s of [-1, 1]) B(s * w * 0.08 - 0.02, 0.38, s * d * 0.44, w * 0.98, 0.5, 0.08, WOOD_D, [0, 0.1, 0.32]);
        for (let k = 0; k < 4; k++) B(-w * 0.3 + k * w * 0.2, 0.42 + (k - 1.5) * 0.14, 0, 0.07, 0.4, d * 0.86, WOOD_D, [0, 0.1, 0.32]);
        for (let k = 0; k < 7; k++) { const c = BOOKS[Math.floor(rng() * BOOKS.length)]; B((rng() - 0.3) * w * 0.9, 0.05, (rng() - 0.5) * d * 1.05, 0.3, 0.07, 0.22, c, [0, rng() * 3, 0], mix(c, '#ffffff', 0.25)); }
        B(w * 0.36, 0.14, -d * 0.2, 0.3, 0.28, 0.3, '#c69a5c', [0.2, 0.6, 0.1]);
      },
      stairs(B, w, d) {
        // steps going up and away (north to south is "up" on screen for the exit stairwell)
        const n = 6, sd = d / n;
        for (let k = 0; k < n; k++) { const hh = 0.16 * (k + 1); B(0, hh / 2, -d / 2 + (k + 0.5) * sd, w, hh, sd, k % 2 ? '#5b6b75' : '#48555f', null, k % 2 ? '#6e808c' : '#5b6b75'); }
      },
    };
    H3D.propKinds = Object.keys(PROPS);
    // Put a piece of furniture in the world. rect is in flat-game pixels.
    function addProp(h, kind, rect, o) {
      o = o || {};
      const fn = PROPS[kind] || PROPS.box;
      const b = o.batch || h.propBatch;
      const w = rect.w * M, d = rect.h * M, cx = (rect.x + rect.w / 2) * M, cz = (rect.y + rect.h / 2) * M;
      const rng = mulberry32(hashStr((o.id || kind) + '|' + rect.x + '|' + rect.y));
      const B = (x, y, z, sx, sy, sz, c, r, t) => pushBox(b, cx + x, y, cz + z, sx, sy, sz, c, r, t);
      const R = {
        cyl: (x, y, z, r0, r1, hh, c, sides, top) => pushCyl(b, cx + x, y, cz + z, r0, r1, hh, c, sides, top),
        ball: (x, y, z, r, c, c2) => pushBall(b, cx + x, y, cz + z, r, c, c2),
      };
      fn(B, w, d, rng, R);
    }

    // ---------------- per-frame ----------------
    const _vv = new THREE.Vector3();
    let lastNow = 0, sizeW = 0, sizeH = 0;
    function resize() {
      const w = Math.max(1, frameEl.clientWidth), hh = Math.max(1, frameEl.clientHeight);
      if (w === sizeW && hh === sizeH) return;
      sizeW = w; sizeH = hh;
      renderer.setSize(w, hh, false);
      camera.aspect = w / hh; camera.updateProjectionMatrix();
    }
    function buildLevel(id, L, adapter) {
      disposeLevel();
      const group = new THREE.Group();
      const h = {
        id, L, adapter, group, THREE, M, touchMode,
        get aspect() { return camera.aspect; },          // width over height of the picture (a level that fits a whole room on screen needs it)
        rng: mulberry32(hashStr(id) + 1), chars: [], items: [], doors: [], lamps: [], dividers: [], waters: [], beams: [], propBatch: makeBatch(),
        fp: !!(adapter.fp && H3D.view === 'fp'), eye: 1.25, lookYaw: 0, lookPitch: 0, bob: 0,
        focusX: 0, focusZ: 0, tint: null, rooms: null, sinkBoxes: false, dropDepth: 280, nearDepth: 0, torch: 1, time: 0, dark: 1,
        // building tools for the level files
        world: (spec) => buildWorld(h, spec),
        prop: (kind, rect, o) => addProp(h, kind, rect, o),
        char: (name, height, ghost) => makeChar(h, name, height, ghost),
        label: (text, o) => makeLabel(h, text, o),
        glow: (color, size, o) => makeGlow(h, color, size, o),
        item: (icon, o) => makeItem(h, icon, o),
        door: (o) => makeDoor(h, o),
        lamp: (l) => addLamp(h, l),
        water: (rects, o) => makeWater(h, rects, o),
        beam: (o) => makeBeam(h, o),
        batch: makeBatch, box: pushBox, cyl: pushCyl, ball: pushBall,
        mesh: (b, shadows) => { const m = batchMesh(b, propMat, shadows); h.group.add(m); return m; },
        add: (o) => { h.group.add(o); return o; },
        put: (o, px, py, y) => { const t = o.group || o; t.position.x = px * M; t.position.z = py * M; if (y != null) t.position.y = y; if (o.group && o.x !== undefined) { o.x = px * M; o.z = py * M; } },
        focus: (px, py) => { h.focusX = px * M; h.focusZ = py * M; },
        // first person: which way Chester is looking. facing is the flat game's angle (0 = east, turning clockwise on the map), pitch is up (+) and down (-)
        look: (facing, pitch, bob) => { h.lookYaw = -facing - Math.PI / 2; h.lookPitch = pitch || 0; h.bob = bob || 0; },
        shake: (a) => { camShake = Math.max(camShake, a); },
        sinkAt: (px, py) => { for (const c of h.dividers) if (px >= c.minX - 50 && px <= c.maxX + 50 && py >= c.minY - 50 && py <= c.maxY + 50) return c.sink || 0; return 0; },
        shade, mix,
      };
      adapter.build(h, L);
      if (h.propBatch.idx.length) h.group.add(batchMesh(h.propBatch, propMat));
      h.propBatch = null;
      scene.add(group);
      cur = h; camSnap = true;
      H3D.levelId = id;
    }
    function frame(id, L, adapter) {
      const now = performance.now();
      // a level can hand over a "key" that changes whenever it lays itself out again (restart): then the room is rebuilt
      const key = adapter.key ? adapter.key(L) : 0;
      const wantFp = !!(adapter.fp && H3D.view === 'fp');
      if (!cur || cur.id !== id || cur.L !== L || cur.key !== key || cur.fp !== wantFp) { buildLevel(id, L, adapter); cur.key = key; lastNow = now; }
      const h = cur;
      if (H3D.fp !== h.fp) { H3D.fp = h.fp; document.body.classList.toggle('h3d-fp', h.fp); }
      const fov = h.fp ? clamp(2 * Math.atan(Math.tan(0.72) / Math.max(0.6, camera.aspect)) * 180 / Math.PI, 56, 92) : 42, nearP = h.fp ? 0.07 : 0.5;
      if (camera.fov !== fov || camera.near !== nearP) { camera.fov = fov; camera.near = nearP; camera.updateProjectionMatrix(); }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)); lastNow = now;
      h.time += dt; const t = h.time;
      resize();
      adapter.update(h, L, dt, t);

      // walls that sink when Chester walks behind them
      const fpx = h.focusX / M, fpy = h.focusZ / M, maxSink = h.wallH - LOW_H;
      for (const c of h.dividers) {
        let behind = fpx >= c.minX - 40 && fpx <= c.maxX + 40 && fpy <= c.minY + 4 && fpy >= c.minY - h.dropDepth;
        // a level whose walls join up into odd shapes can ask for this instead: the wall drops when Chester is north of any piece of it
        if (h.sinkBoxes) behind = c.boxes.some((b) => fpx >= b[0] - 40 && fpx <= b[2] + 40 && fpy <= b[1] + 4 && fpy >= b[1] - h.dropDepth);
        // a level can name its rooms: then the whole front wall of the room Chester is in drops together
        if (h.rooms) {
          // (a level can also ask for short walls close in front of Chester to drop: h.nearDepth, in flat-game pixels)
          behind = !!h.nearDepth && fpx >= c.minX - 40 && fpx <= c.maxX + 40 && fpy <= c.minY + 4 && fpy >= c.minY - h.nearDepth;
          for (const r of h.rooms) {
            if (fpx < r.x || fpx > r.x + r.w || fpy < r.y || fpy > r.y + r.h) continue;
            if (c.maxX > r.x && c.minX < r.x + r.w && c.minY >= r.y + r.h - 30 && c.minY <= r.y + r.h + 60) behind = true;
          }
        }
        const target = behind ? maxSink : 0;
        c.sink = (c.sink || 0) + (target - (c.sink || 0)) * (1 - Math.exp(-9 * dt));
        if (Math.abs(c.sink - target) < 0.002) c.sink = target;
        c.group.position.y = -c.sink;
      }
      // doors
      for (const d of h.doors) {
        d.open += (d.target - d.open) * (1 - Math.exp(-7 * dt));
        for (const lf of d.leaves) lf.piv.rotation.y = -lf.side * d.open * 1.75;
        d.panelMat.emissiveIntensity = d.glow * (0.22 + 0.16 * Math.sin(t * 3));
        d.group.position.y = -h.sinkAt(d.px, d.py);
      }
      // water drifts; torch beams turn with Chester
      for (const w of h.waters) { w.tex.offset.set(t * 0.035, Math.sin(t * 0.4) * 0.05 + t * 0.02); }
      for (const b of h.beams) {
        b.group.visible = b.on;
        b.group.rotation.y = -b.angle;
        b.spot.intensity = b.on ? b.power : 0;
        b.mat.opacity = b.base * (0.92 + 0.08 * Math.sin(t * 9));
      }
      // pick-ups
      for (const it of h.items) {
        if (!it.group.visible) continue;
        it.spin.rotation.y = it.sway ? Math.sin(t * it.speed + it.seed) * 0.7 : t * it.speed + it.seed;      // stars rock from side to side, the rest turn right round
        it.spin.position.y = it.lift + Math.sin(t * 3.2 + it.seed) * 0.07;
        it.glow.material.opacity = 0.5 + 0.2 * Math.sin(t * 4 + it.seed);
      }
      // camera
      let tx = h.focusX, tz = h.focusZ;
      if (h.bounds) {          // do not waste the screen on empty space outside the level
        const B = h.bounds, mx = Math.min(4.5, (B.maxX - B.minX) / 2), mzS = Math.min(3.6, (B.maxZ - B.minZ) / 2), mzN = Math.min(3.0, (B.maxZ - B.minZ) / 2);
        tx = clamp(tx, B.minX + mx, B.maxX - mx); tz = clamp(tz, B.minZ + mzN, B.maxZ - mzS);
      }
      const k = camSnap || Math.hypot(tx - camTarget.x, tz - camTarget.z) > 9 ? 1 : 1 - Math.exp(-9 * dt);
      camTarget.x += (tx - camTarget.x) * k; camTarget.z += (tz - camTarget.z) * k;
      camSnap = false;
      const cs = h.camScale || 1;          // a level can ask for the camera to stand further back (big open rooms); 1 is the usual distance
      const fs = h.fogScale || 1;          // ...and for the mist to start further away to match
      if (scene.fog.near !== 28 * fs) { scene.fog.near = 28 * fs; scene.fog.far = 52 * fs; }
      if (h.fp) {
        // through Chester's eyes: stand where he stands, look where he looks (a much gentler shake than from above)
        camTarget.x = h.focusX; camTarget.z = h.focusZ;
        camera.position.set(h.focusX, h.eye + h.bob, h.focusZ);
        if (camShake > 0.001) { camera.position.y += (Math.random() - 0.5) * camShake * 0.15; camShake *= Math.exp(-6 * dt); }
        camera.rotation.order = 'YXZ';
        camera.rotation.set(clamp(h.lookPitch, -1.2, 1.2), h.lookYaw, 0);
        camLook.set(h.focusX - Math.sin(h.lookYaw), h.eye, h.focusZ - Math.cos(h.lookYaw));
        torch.position.set(h.focusX, 1.7, h.focusZ);
        torch.intensity = 7 * h.torch;
      } else {
      camera.position.set(camTarget.x + CAM_OFFSET.x * cs, CAM_OFFSET.y * cs, camTarget.z + CAM_OFFSET.z * cs);
      camLook.set(camTarget.x, 0.9, camTarget.z);
      if (camShake > 0.001) {
        camera.position.x += (Math.random() - 0.5) * camShake; camera.position.y += (Math.random() - 0.5) * camShake;
        camShake *= Math.exp(-6 * dt);
      }
      camera.lookAt(camLook);
      // lights
      torch.position.set(h.focusX, 2.2, h.focusZ);
      torch.intensity = 16 * h.torch;
      }
      hemi.intensity = 1.25 * h.dark; moon.intensity = 1.5 * h.dark;
      const sx = Math.round(camTarget.x), sz = Math.round(camTarget.z);
      moon.position.set(sx - 9, 22, sz + 10); moon.target.position.set(sx, 0, sz);
      for (const l of h.lamps) {
        let f = 1;
        if (l.broken) { const n = Math.sin(t * 13 + l.seed) + Math.sin(t * 31.7 + l.seed * 2); f = n > 1.25 ? 0.25 : 1; }
        l.now = l.on ? f : 0;
        l.tube.material.color.copy(l.color).multiplyScalar(0.25 + 0.75 * l.now);
        l.d = Math.hypot(l.x - h.focusX, l.z - h.focusZ);
      }
      const near = h.lamps.slice().sort((a, b) => a.d - b.d);
      for (let i = 0; i < POOL; i++) {
        const l = near[i], pl = pool[i];
        if (!l) { pl.intensity = 0; continue; }
        const fade = clamp(1 - (l.d - 9) / 5, 0, 1);
        pl.position.set(l.x, h.fp ? h.wallH - 0.45 : 3.0, l.z); pl.color.copy(l.color); pl.intensity = l.base * l.now * fade;
      }
      updateChars(h, dt, t);
      // screen tint (alarm red and so on)
      const tint = h.tint || '';
      if (tintEl._v !== tint) { tintEl._v = tint; tintEl.style.background = tint || 'transparent'; }
      renderer.render(scene, camera);
      setActive(true, adapter.hud);
      return true;
    }
    function project(px, py, y) {
      _vv.set(px * M, y || 0, py * M).project(camera);
      return { x: (_vv.x + 1) / 2, y: (1 - _vv.y) / 2 };
    }
    return {
      frame,
      debug: { get cur() { return cur; }, scene, camera, renderer, project, get info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs ? renderer.info.programs.length : 0, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }; } },
    };
  }
})();
