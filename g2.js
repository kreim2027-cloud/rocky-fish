
function updateLampLights(){
  if (!lampLights.length) return;
  let found = [];
  for (const lp of lampPosts){
    if (lp.s < G.s - 8) continue;
    found.push(lp);
    if (found.length >= lampLights.length) break;
  }
  lampLights.forEach((L, i) => {
    const lp = found[i];
    if (!lp){ L.intensity = 0; return; }
    L.position.copy(lp.pos);
    const d = Math.abs(lp.s - G.s);
    L.intensity = Math.max(0, 1 - d / 34) * (theme.interior ? 34 : 9);
  });
}

function buildClusters(seed){
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 133);
  for (let s = 24; s < LEVEL_LEN - 24; s += 17){
    const side = r() < 0.5 ? -1 : 1;
    const cu = side * (roadHalfAt(s) + 7 + r() * 9);
    const n = 3 + (r() * 5) | 0;
    for (let i = 0; i < n; i++){
      const p = worldAt(s + (r() - 0.5) * 9, cu + (r() - 0.5) * 7, new THREE.Vector3());
      const k = theme.props[(r() * theme.props.length) | 0];
      const fn = PROPS[k];
      if (fn) fn(p, 0.55 + r() * 0.8, r);
    }
  }
}

function buildLandmarks(seed){
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 211);
  const big = { garden:'sun', coop:'haystack', greenhouse:'pot', tunnel:'pipe', forest:'shroom' };
  const key = big[theme.key] || theme.props[0];
  for (let s = 120; s < LEVEL_LEN - 80; s += 190){
    const side = r() < 0.5 ? -1 : 1;
    const u = side * (roadHalfAt(s) + 12 + r() * 6);
    const p = worldAt(s, u, new THREE.Vector3());
    const fn = PROPS[key];
    if (fn) fn(p, 2.6 + r() * 0.9, r);
  }
}
/* ================= WORLD 1: THE GIANT OFFICE ================= */
/* Every prop below is built from primitives: no external assets. */

function px(p, y, w, h, d, col, ry){ return addMesh(propGeos.box, mat(col), w, h, d, p.x, y, p.z, ry || 0); }

function propBookStack(p, sc, r){
  if (hasModel('books')){ const h = 3.4 * sc / 2.6; putModel('books', p.x, 0, p.z, h, r() * 6.28); return h; }
  const cols = [0xc0392b, 0x2f6fb0, 0x2f8f4a, 0xe0a020, 0x7d4bb0, 0xd9552f];
  let y = 0;
  const n = 3 + ((r() * 3) | 0);
  for (let i = 0; i < n; i++){
    const h = (0.55 + r() * 0.45) * sc * 2;
    const w = (2.4 + r() * 1.2) * sc;
    const d = (3.0 + r() * 0.9) * sc;
    px(p, y + h / 2, w, h, d, cols[(r() * cols.length) | 0], (r() - 0.5) * 0.5);
    px(p, y + h + 0.06, w * 0.92, 0.12, d * 0.9, 0xf7f3e3, (r() - 0.5) * 0.5);
    y += h + 0.1;
  }
}
function propPencilCup(p, sc, r){
  addMesh(propGeos.cyl, mat(0x3f6fb0), 1.9 * sc, 4.2 * sc, 1.9 * sc, p.x, 2.1 * sc, p.z);
  addMesh(propGeos.cyl, mat(0x2c4f80), 2.0 * sc, 0.4 * sc, 2.0 * sc, p.x, 4.1 * sc, p.z);
  const cols = [0xffcc33, 0xe23b3b, 0x2f8f4a, 0xf06292];
  for (let i = 0; i < 4; i++){
    const a = (i / 4) * 6.28 + r();
    const off = 0.55 * sc;
    addMesh(propGeos.cyl, mat(cols[i]), 0.32 * sc, 6.5 * sc, 0.32 * sc, p.x + Math.cos(a) * off, 6.4 * sc, p.z + Math.sin(a) * off, 0);
    addMesh(propGeos.cone, mat(0xf0c39a), 0.32 * sc, 0.9 * sc, 0.32 * sc, p.x + Math.cos(a) * off * 1.2, 9.9 * sc, p.z + Math.sin(a) * off * 1.2, 0);
  }
}
function propEraserBig(p, sc, r){
  px(p, 1.1 * sc, 4.6 * sc, 2.2 * sc, 2.4 * sc, 0xf3c6d0, r() * 0.4);
  px(p, 1.1 * sc, 4.7 * sc, 1.0 * sc, 2.5 * sc, 0x3f6fb0, r() * 0.4);
}
function propRulerBig(p, sc, r){
  px(p, 0.35 * sc, 3.2 * sc, 0.5 * sc, 16 * sc, 0xf2d98b, r() * 0.3);
  for (let i = 0; i < 8; i++) px(p, 0.62 * sc, 0.18 * sc, 0.12 * sc, 1.2 * sc, 0x6b5a2a, 0);
}
function propDeskLamp(p, sc, r){
  if (hasModel('lamp')){
    const h = 6.4 * sc / 2.6;
    putModel('lamp', p.x, 0, p.z, h, r() * 6.28);
    return h;
  }
  addMesh(propGeos.cyl, mat(0x2b2f3a), 3.4 * sc, 0.7 * sc, 3.4 * sc, p.x, 0.35 * sc, p.z);
  addMesh(propGeos.cyl, mat(0x2b2f3a), 0.45 * sc, 9 * sc, 0.45 * sc, p.x, 4.8 * sc, p.z, 0);
  const shade = addMesh(propGeos.cone, mat(0xe8a33d), 4.6 * sc, 3.2 * sc, 4.6 * sc, p.x + 1.2 * sc, 9.6 * sc, p.z, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.9 * sc, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
  bulb.position.set(p.x + 1.2 * sc, 8.3 * sc, p.z); worldGroup.add(bulb);
  return 9.6 * sc;
}
function propKeyboard(p, sc, r){
  if (hasModel('keyboard')){ const h = 1.5 * sc / 2.6; putModel('keyboard', p.x, 0, p.z, 7.2 * sc / 2.6, r() * 6.28, 'x'); return h; }
  px(p, 0.3 * sc, 9 * sc, 0.6 * sc, 4 * sc, 0x3a3646, r() * 0.2);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++)
    px(p, 0.7 * sc, 0.62 * sc, 0.22 * sc, 0.62 * sc, 0xdad7e0, 0);
}
function propMug(p, sc, r){
  addMesh(propGeos.cyl, mat(0xf7f3e3), 2.6 * sc, 3.4 * sc, 2.6 * sc, p.x, 1.7 * sc, p.z);
  addMesh(propGeos.cyl, mat(0x8a5c2e), 2.2 * sc, 0.2 * sc, 2.2 * sc, p.x, 3.4 * sc, p.z);
  const h = new THREE.Mesh(new THREE.TorusGeometry(1.0 * sc, 0.22 * sc, 6, 12), mat(0xf7f3e3));
  h.position.set(p.x + 1.4 * sc, 1.9 * sc, p.z); worldGroup.add(h);
}
function propStickyNotes(p, sc, r){
  const cols = [0xffd166, 0xf06292, 0x7ec850, 0x6fb7e8];
  for (let i = 0; i < 3; i++)
    px(p, 0.12 + i * 0.1, 2.6 * sc, 0.1 * sc, 2.6 * sc, cols[i % cols.length], r() * 0.7);
}
function propClip(p, sc, r){
  px(p, 0.9 * sc, 2.4 * sc, 0.35 * sc, 0.5 * sc, 0x2b2f3a, r() * 0.5);
  px(p, 0.35 * sc, 2.0 * sc, 0.3 * sc, 0.45 * sc, 0x4b5163, r() * 0.5);
}
function propPlantDesk(p, sc, r){
  if (hasModel('plant')){ const h = 5.4 * sc / 2.6; putModel('plant', p.x, 0, p.z, h, r() * 6.28); return h; }
  addMesh(propGeos.cyl, mat(0xc96b4a), 2.4 * sc, 2.6 * sc, 2.4 * sc, p.x, 1.3 * sc, p.z);
  for (let i = 0; i < 5; i++)
    addMesh(propGeos.sphere, mat(0x3f8f36), 2.0 * sc, 1.6 * sc, 2.0 * sc, p.x + (r() - 0.5) * 2.4 * sc, 3.2 * sc + r() * 1.6 * sc, p.z + (r() - 0.5) * 2.4 * sc);
}
function propMonitor(p, sc, r, face){
  if (hasModel('screen')){
    const h = 6.6 * sc / 2.6;
    const m = KM.screen;
    const g = putModel('screen', p.x, 0, p.z, h, face === undefined ? r() * 6.28 : face);
    if (g){
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(m.size.x * 0.74, m.size.y * 0.56),
        new THREE.MeshBasicMaterial({ color: 0x8fd8ff }));
      scr.position.set(0, m.size.y * 0.60, m.size.z * 0.5 + 0.004);
      g.add(scr);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(m.size.x * 0.96, m.size.y * 0.80),
        new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.16, depthWrite: false }));
      glow.position.set(0, m.size.y * 0.60, m.size.z * 0.5 + 0.002);
      g.add(glow);
    }
    return h;
  }
  px(p, 0.4 * sc, 5.0 * sc, 0.5 * sc, 3.0 * sc, 0x2b2f3a, r() * 0.2);
  px(p, 4.2 * sc, 9.0 * sc, 5.6 * sc, 0.6 * sc, 0x24222c, r() * 0.2);
  const scr = new THREE.Mesh(new THREE.BoxGeometry(8.2 * sc, 4.8 * sc, 0.2 * sc), new THREE.MeshBasicMaterial({ color: 0x63d2ff }));
  scr.position.set(p.x, 4.2 * sc, p.z); worldGroup.add(scr);
}
function propPaperStack(p, sc, r){
  for (let i = 0; i < 6; i++) px(p, 0.08 + i * 0.12, 3.6 * sc, 0.1 * sc, 4.6 * sc, 0xf7f3e3, (r() - 0.5) * 0.25);
}
function propMouse(p, sc, r){
  if (hasModel('mouse')){ const h = 0.9 * sc / 2.6; putModel('mouse', p.x, 0, p.z, 1.5 * sc / 2.6, r() * 6.28, 'x'); return h; }
  const m = addMesh(propGeos.sphere, mat(0x3a3646), 1.6 * sc, 0.9 * sc, 2.4 * sc, p.x, 0.5 * sc, p.z);
}
function propChair(p, sc, r, face){
  const h = 9.5 * sc / 2.6;
  if (hasModel('chair')){ putModel('chair', p.x, 0, p.z, h, face === undefined ? r() * 6.28 : face); return h; }
  px(p, 4.2 * sc, 4.4 * sc, 0.6 * sc, 4.4 * sc, 0x3a3646, r() * 0.5);
  addMesh(propGeos.cyl, mat(0x2b2f3a), 0.5 * sc, 4.2 * sc, 0.5 * sc, p.x, 2.1 * sc, p.z);
  px(p, 0.3 * sc, 4.6 * sc, 0.5 * sc, 4.6 * sc, 0x2b2f3a, r() * 0.5);
  return h;
}
function propBookcase(p, sc, r, face){
  const h = 14 * sc / 2.6;
  if (hasModel('bookcase')){ putModel('bookcase', p.x, 0, p.z, h, face === undefined ? r() * 6.28 : face); return h; }
  px(p, h / 2, 6 * sc / 2.6, h, 2.2 * sc / 2.6, 0x8a5c2e, r() * 0.3);
  return h;
}
function propLaptop(p, sc, r, face){
  const h = 2.2 * sc / 2.6;
  if (hasModel('laptop')){ putModel('laptop', p.x, 0, p.z, h, face === undefined ? r() * 6.28 : face); return h; }
  px(p, 0.2 * sc, 6 * sc / 2.6, 0.2, 4.4 * sc / 2.6, 0x3a3646, r() * 0.3);
  return h;
}
function propBin(p, sc, r){
  const h = 4.6 * sc / 2.6;
  if (hasModel('trash')){ putModel('trash', p.x, 0, p.z, h, r() * 6.28); return h; }
  addMesh(propGeos.cyl, mat(0x8f9aa6), 2.2 * sc / 2.6, h, 2.2 * sc / 2.6, p.x, h / 2, p.z);
  return h;
}

function propPhone(p, sc, r){
  const ry = r() * 0.6;
  px(p, 0.34 * sc, 3.6 * sc, 0.68 * sc, 6.8 * sc, 0x22262f, ry);
  addMesh(propGeos.box, new THREE.MeshBasicMaterial({ color: 0x8fdcff }), 3.1 * sc, 0.08 * sc, 6.1 * sc, p.x, 0.72 * sc, p.z, ry);
  addMesh(propGeos.box, mat(0x3a4152), 0.5 * sc, 0.3 * sc, 0.5 * sc, p.x, 0.7 * sc, p.z + 3.5 * sc, ry);
}
function propStapler(p, sc, r){
  const ry = r() * 0.5;
  px(p, 0.5 * sc, 2.8 * sc, 1.0 * sc, 6.6 * sc, 0x3b4152, ry);
  px(p, 1.6 * sc, 2.5 * sc, 1.1 * sc, 5.8 * sc, 0x99a2b4, ry);
  px(p, 2.5 * sc, 1.3 * sc, 1.5 * sc, 1.7 * sc, 0x2b2f3a, ry);
}
/* ---- obstacle bodies (world 1) ---- */
function makePencilRoll(){ const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 9, 10), mat(0xffcc33));
  body.rotation.z = Math.PI / 2; g.add(body);
  const wood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 10), mat(0xf0c39a));
  wood.rotation.z = -Math.PI / 2; wood.position.x = 5.1; g.add(wood);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), mat(0x24222c));
  lead.rotation.z = -Math.PI / 2; lead.position.x = 5.6; g.add(lead);
  const er = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.5, 10), mat(0xf06292));
  er.rotation.z = Math.PI / 2; er.position.x = -4.7; g.add(er);
  return g; }
function makeEraserFall(){ const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 2.2), mat(0xf3c6d0)); b.position.y = 0.9; g.add(b);
  const s = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.9, 2.3), mat(0x3f6fb0)); s.position.y = 0.9; g.add(s);
  return g; }
function makeSpoonSwing(){ const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 9, 8), mat(0xc9ced6));
  handle.position.y = -4.5; g.add(handle);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, 6.28, 0, 2.2), mat(0xc9ced6));
  bowl.position.y = -9.2; bowl.scale.y = 0.6; g.add(bowl);
  return g; }
function makeFanBox(){ const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.28, 8, 20), mat(0x3a3646)); g.add(ring);
  for (let i = 0; i < 4; i++){
    const bl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.9), mat(0xdfe6ea));
    bl.position.set(Math.cos(i * 1.57) * 1.2, Math.sin(i * 1.57) * 1.2, 0);
    bl.rotation.z = i * 1.57 + 0.5; g.add(bl);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 10), mat(0x2b2f3a));
  hub.rotation.x = Math.PI / 2; g.add(hub);
  return g; }

Object.assign(KINDS, {
  pencil: { w: 0.9, l: 4.5, make: makePencilRoll },
  eraser: { w: 1.9, l: 1.9, make: makeEraserFall },
  clip:   { w: 1.2, l: 1.2, make: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.4), mat(0x2b2f3a)); b.position.y = 0.6; g.add(b); return g; } },
  mugObs: { w: 1.3, l: 1.3, make: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.1, 2.6, 12), mat(0xf7f3e3)); b.position.y = 1.3; g.add(b); return g; } }
});
Object.assign(OH, { pencil: 0.9, eraser: 1.9, clip: 1.2, mugObs: 2.6 });

Object.assign(PROPS, {
  bookStack: propBookStack, pencilCup: propPencilCup, eraserBig: propEraserBig, rulerBig: propRulerBig,
  deskLamp: propDeskLamp, keyboard: propKeyboard, mug: propMug, stickyNotes: propStickyNotes,
  clipBig: propClip, plantDesk: propPlantDesk, monitor: propMonitor, paperStack: propPaperStack, mouseProp: propMouse,
  phone: propPhone, stapler: propStapler, chairDesk: propChair, bookcase: propBookcase, laptop: propLaptop, bin: propBin
});


/* ---- flat desk clutter, batched into one instanced mesh per sheet type ---- */
function scatterDecals(seed, texFn, count, uMin, uMax, sizeMin, sizeMax, y, sMin, sMax){
  const tex = makeTex(texFn, 128);
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const matr = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.0 });
  const inst = new THREE.InstancedMesh(geo, matr, count);
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(),
        pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const rr = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed);
  for (let i = 0; i < count; i++){
    const s0 = (sMin === undefined ? 16 : sMin), s1 = (sMax === undefined ? LEVEL_LEN - 24 : sMax);
    const s = s0 + rr() * Math.max(1, s1 - s0);
    const side = rr() < 0.5 ? -1 : 1;
    const u = side * (uMin + rr() * (uMax - uMin));
    const p = worldAt(s, u, new THREE.Vector3());
    const w = sizeMin + rr() * (sizeMax - sizeMin);
    pos.set(p.x, y + rr() * 0.012, p.z);
    q.setFromAxisAngle(up, rr() * 6.283);
    sc.set(w, 1, w * (0.62 + rr() * 0.7));
    mm.compose(pos, q, sc);
    inst.setMatrixAt(i, mm);
  }
  inst.instanceMatrix.needsUpdate = true;
  worldGroup.add(inst);
  return inst;
}
function paperSheetTex(g, n){
  g.fillStyle = '#fbf7ea'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++){
    g.fillStyle = ['#f4eedb', '#fffdf2'][(Math.random() * 2) | 0];
    g.globalAlpha = 0.18 + Math.random() * 0.3;
    g.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 1 + Math.random() * 2);
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#9fb8d0'; g.lineWidth = 1.2; g.globalAlpha = 0.55;
  for (let k = 0; k < 9; k++){
    const y = n * (0.16 + k * 0.088);
    g.beginPath(); g.moveTo(n * 0.12, y); g.lineTo(n * (0.6 + Math.random() * 0.28), y); g.stroke();
  }
  g.globalAlpha = 1;
  const sh = g.createLinearGradient(0, 0, n, 0);
  sh.addColorStop(0, 'rgba(120,92,58,0.18)'); sh.addColorStop(0.08, 'rgba(120,92,58,0)');
  sh.addColorStop(0.92, 'rgba(120,92,58,0)'); sh.addColorStop(1, 'rgba(120,92,58,0.18)');
  g.fillStyle = sh; g.fillRect(0, 0, n, n);
}
function stickyNoteTex(g, n){
  g.fillStyle = '#ffd166'; g.fillRect(0, 0, n, n);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, n, n * 0.12);
  g.strokeStyle = '#c9a23f'; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, n - 1.5, n - 1.5);
  g.strokeStyle = '#6b5a2a'; g.globalAlpha = 0.55; g.lineWidth = 1.6;
  for (let k = 0; k < 4; k++){
    const y = n * (0.3 + k * 0.16);
    g.beginPath(); g.moveTo(n * 0.16, y); g.lineTo(n * (0.62 + Math.random() * 0.2), y); g.stroke();
  }
  g.globalAlpha = 1;
}


/* ---- three stretches inside world 1: the desk top, a shelf, then down on the floor ---- */
const SEG_DESK_END = 430, SEG_SHELF_END = 880;
function segAt(s){ return s < SEG_DESK_END ? 'desk' : (s < SEG_SHELF_END ? 'shelf' : 'floor'); }

/* a ground ribbon over one stretch, so the surface under the road changes with the stretch */
function groundRibbon(s0, s1, halfW, y, texFn, tint, rough){
  const pos = [], uv = [], idx = [];
  let v = 0, k = 0;
  for (let s = s0; s <= s1; s += STEP){
    const tg = pathAt(s).tg, px = -tg.z, pz = tg.x;
    const l = worldAt(s, -halfW, new THREE.Vector3()), r2 = worldAt(s, halfW, new THREE.Vector3());
    pos.push(l.x, l.y + y, l.z, r2.x, r2.y + y, r2.z);
    uv.push(0, s / 18, 2.4, s / 18);
    if (k > 0){ const a = v - 2, b = v; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    v += 2; k++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const tex = makeTex(texFn, 256);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, color: tint, roughness: rough, metalness: 0.0, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  worldGroup.add(m);
  return m;
}
function carpetTex(g, n){
  g.fillStyle = '#4a5568'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 5200; i++){
    g.fillStyle = ['#414c5e', '#546074', '#3b4556', '#5c6a80'][(Math.random() * 4) | 0];
    g.globalAlpha = 0.25 + Math.random() * 0.4;
    g.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  g.globalAlpha = 1;
}
function shelfBoardTex(g, n){
  g.fillStyle = '#b58a52'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 70; i++){
    g.strokeStyle = ['#a67c46', '#c79a61', '#96703e'][(Math.random() * 3) | 0];
    g.globalAlpha = 0.35; g.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * n;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(n * 0.3, y + 7, n * 0.7, y - 7, n, y); g.stroke();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#8a6535'; g.lineWidth = 3; g.globalAlpha = 0.5;
  for (let k = 1; k < 3; k++){ const y = n * k / 3; g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); }
  g.globalAlpha = 1;
}

/* ---- the desk itself, and the room it sits in ---- */
const OUT_AT = 300;

function buildOutdoorGround(){
  const grassDraw = (g, size) => {
    g.fillStyle = '#4f7a3a'; g.fillRect(0, 0, size, size);
    for (let i = 0; i < 260; i++){
      g.fillStyle = i % 3 ? '#578540' : '#456b33';
      g.fillRect(Math.random()*size, Math.random()*size, 3 + Math.random()*5, 3 + Math.random()*5);
    }
  };
  // richer grass: patches, tufts and worn dirt, so the ground is not one flat colour
  const fieldDraw = (g, size) => {
    g.fillStyle = '#4a7434'; g.fillRect(0, 0, size, size);
    for (let i = 0; i < 90; i++){
      g.fillStyle = ['#3f6a2e', '#547f39', '#5f8a3f', '#436f31'][i % 4];
      const w = 18 + Math.random()*70, h = 18 + Math.random()*70;
      g.globalAlpha = 0.55;
      g.beginPath(); g.ellipse(Math.random()*size, Math.random()*size, w, h, Math.random()*3, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 900; i++){
      g.fillStyle = i % 5 ? '#3b6329' : '#6b9448';
      g.fillRect(Math.random()*size, Math.random()*size, 2 + Math.random()*4, 2 + Math.random()*4);
    }
    for (let i = 0; i < 14; i++){
      g.strokeStyle = 'rgba(120,104,66,0.30)'; g.lineWidth = 1 + Math.random()*3;
      g.beginPath(); g.moveTo(Math.random()*size, Math.random()*size);
      g.lineTo(Math.random()*size, Math.random()*size); g.stroke();
    }
  };
  groundRibbon(OUT_AT - 14, LEVEL_LEN - 2, 70, -0.45, fieldDraw, 0xffffff, 0.95);
  // pines and rocks, so the open stretch reads as land rather than a plane
  const rr = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(levelSeed + 3319);
  for (let s = OUT_AT - 6; s < LEVEL_LEN - 10; s += 11){
    for (const side of [-1, 1]){
      if (rr() < 0.32) continue;
      const u = side * (roadHalfAt(s) + 5 + rr()*26);
      const p = worldAt(s, u, new THREE.Vector3());
      if (rr() < 0.62){
        const h = 3.4 + rr()*4.2;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, h*0.42, 6), mat(0x5b452c));
        trunk.position.set(p.x, p.y + h*0.21, p.z);
        worldGroup.add(trunk);
        const top = new THREE.Mesh(new THREE.ConeGeometry(1.1 + rr()*0.8, h*0.8, 7), mat(0x2f6b3a));
        top.position.set(p.x, p.y + h*0.62, p.z);
        top.castShadow = true;
        worldGroup.add(top);
      } else {
        const w = 1.1 + rr()*2.2;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(w, 0), mat(0x8a8f88));
        rock.position.set(p.x, p.y + w*0.45, p.z);
        rock.rotation.set(rr()*3, rr()*3, rr()*3);
        rock.castShadow = true;
        worldGroup.add(rock);
      }
    }
  }

  // ---- roadside furniture: fences, bushes, marker posts, billboards, hills ----
  const woodM = mat(0x9a7a4e), woodD = mat(0x6d5233), leafM = mat(0x3f7a3c), postM = mat(0xe6e2d8);
  const yawAt = s2 => Math.atan2(pathAt(s2).tg.x, pathAt(s2).tg.z);
  // field patches: big soft quads of a different green, so the ground reads as land at speed
  for (let s = OUT_AT; s < LEVEL_LEN - 40; s += 34){
    for (const side of [-1, 1]){
      if (rr() < 0.25) continue;
      const u = side * (16 + rr()*40);
      const p = worldAt(s, u, new THREE.Vector3());
      const w = 26 + rr()*26, l = 30 + rr()*34;
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshLambertMaterial({ color: rr() < 0.5 ? 0x5d8a42 : 0x3d6a2e }));
      patch.rotation.x = -Math.PI / 2; patch.rotation.z = rr()*3;
      patch.position.set(p.x, p.y - 0.40, p.z);
      worldGroup.add(patch);
    }
  }
  // continuous fence runs on alternating sides
  for (let s = OUT_AT; s < LEVEL_LEN - 40; s += 96){
    const side = (Math.round(s / 96) % 2) ? 1 : -1;
    for (let q = s; q < Math.min(s + 72, LEVEL_LEN - 30); q += 8){
      const u = side * (roadHalfAt(q) + 3.0);
      const p = worldAt(q, u, new THREE.Vector3());
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.22), woodM);
      post.position.set(p.x, p.y + 0.95, p.z);
      post.rotation.y = yawAt(q);
      post.castShadow = true; worldGroup.add(post);
      if (q + 8 < Math.min(s + 72, LEVEL_LEN - 30)){
        const nx = worldAt(q + 8, u, new THREE.Vector3());
        const dx = nx.x - p.x, dz = nx.z - p.z, len = Math.hypot(dx, dz);
        for (const dy of [0.72, 1.28]){
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.15, len), woodD);
          rail.position.set((p.x + nx.x) / 2, p.y + dy, (p.z + nx.z) / 2);
          rail.rotation.y = Math.atan2(dx, dz);
          worldGroup.add(rail);
        }
      }
    }
  }
  // bushes and marker posts on the other side
  for (let s = OUT_AT + 6; s < LEVEL_LEN - 30; s += 11){
    const side = (Math.round(s / 11) % 2) ? 1 : -1;
    const t = rr();
    const u = side * (roadHalfAt(s) + 3.6 + rr()*2.4);
    const p = worldAt(s, u, new THREE.Vector3());
    if (t < 0.55){
      for (let k = 0; k < 3; k++){
        const r2 = 0.9 + rr()*1.3;
        const b = new THREE.Mesh(new THREE.SphereGeometry(r2, 9, 7), leafM);
        b.position.set(p.x + (rr()-0.5)*2.2, p.y + r2*0.68, p.z + (rr()-0.5)*2.2);
        b.scale.y = 0.8; b.castShadow = true; worldGroup.add(b);
      }
    } else if (t < 0.78){
      const mp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 0.16), postM);
      mp.position.set(p.x, p.y + 0.8, p.z); worldGroup.add(mp);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.26, 0.19), mat(0xd8402f));
      band.position.set(p.x, p.y + 1.28, p.z); worldGroup.add(band);
    }
  }
  // billboards: a landmark every ~150 m, so there is something to pass at speed
  for (let s = OUT_AT + 70; s < LEVEL_LEN - 60; s += 150){
    const side = (Math.round(s / 150) % 2) ? -1 : 1;
    const u = side * (roadHalfAt(s) + 7.5);
    const p = worldAt(s, u, new THREE.Vector3());
    const yaw = yawAt(s) + Math.PI / 2;
    for (const off of [-2.1, 2.1]){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 0.24), woodD);
      leg.position.set(p.x + Math.cos(yaw) * off, p.y + 2.2, p.z - Math.sin(yaw) * off);
      leg.rotation.y = yaw; worldGroup.add(leg);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.0, 0.18), mat([0xe8563c, 0x2f7fd0, 0xf2b23c][Math.round(s / 150) % 3]));
    panel.position.set(p.x, p.y + 5.2, p.z);
    panel.rotation.y = yaw;
    panel.castShadow = true; worldGroup.add(panel);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.24, 0.26), mat(0xf4f1e8));
    rim.position.set(p.x, p.y + 6.75, p.z); rim.rotation.y = yaw; worldGroup.add(rim);
  }
  // distant hills, so the horizon has shape instead of a flat line
  for (let s = OUT_AT; s < LEVEL_LEN; s += 46){
    for (const side of [-1, 1]){
      if (rr() < 0.35) continue;
      const u = side * (95 + rr()*70);
      const p = worldAt(s, u, new THREE.Vector3());
      const h = 9 + rr()*16, rad = 26 + rr()*30;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), mat(0x5c7f4a));
      hill.position.set(p.x, p.y + h/2 - 1.5, p.z);
      hill.rotation.y = rr()*3;
      worldGroup.add(hill);
    }
  }
}

function buildInterior(seed){
  const K_END = Math.min(pts.length, Math.floor(OUT_AT / STEP) + 1);
  lampPosts = [];
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 907);
  const mid = pts[(pts.length / 2) | 0];

  // desk edge: a visible lip and a drop to the carpet
  for (let s = 0; s < Math.min(SEG_DESK_END, OUT_AT); s += 8){
    const tg = pathAt(s).tg, pxv = -tg.z, pzv = tg.x, p = worldAt(s, 0, new THREE.Vector3());
    const w = 19;
    for (const side of [-1, 1]){
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 8.2), mat(0x8a5c2e));
      lip.position.set(p.x + pxv * side * w, -0.5, p.z + pzv * side * w);
      lip.rotation.y = Math.atan2(tg.x, tg.z);
      worldGroup.add(lip);
    }
  }
  // carpet floor far below the desk
  // carpet floor below the desk: sized to the room, so it never shows outdoors
  {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2200, 430), mat(0x3a4152));
    floor.rotateX(-Math.PI / 2);
    const fm = worldAt(165, 0, new THREE.Vector3());
    floor.position.set(fm.x, -42, fm.z);
    floor.rotation.y = Math.atan2(pathAt(165).tg.x, pathAt(165).tg.z);
    worldGroup.add(floor);
  }

  // ---- the room: continuous wall ribbon each side, shelf underside overhead ----
  const WALL_U = 52, WALL_LO = -42, WALL_HI = 78, CEIL_Y = 76;
  for (const side of [-1, 1]){
    const pos = [], uv = [], idx = [];
    for (let k = 0; k < K_END; k++){
      const sAt = k * STEP, w = worldAt(sAt, side * WALL_U, new THREE.Vector3());
      pos.push(w.x, WALL_LO, w.z, w.x, WALL_HI, w.z);
      uv.push(sAt / 26, 0, sAt / 26, 1);
    }
    for (let k = 0; k < K_END - 1; k++){
      const a = k * 2, b = a + 2;
      if (side > 0) idx.push(a, b, a + 1, a + 1, b, b + 1);
      else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide })));
  }
  // the room has a ceiling: one light ribbon over the whole width, so the top of the
  // frame reads as the inside of a room rather than a heavy lid
  {
    const pos = [], idx = [], uv = [];
    for (let k = 0; k < K_END; k++){
      const sAt = k * STEP;
      const l = worldAt(sAt, -56, new THREE.Vector3()), rr = worldAt(sAt, 56, new THREE.Vector3());
      pos.push(l.x, CEIL_Y, l.z, rr.x, CEIL_Y, rr.z);
      uv.push(0, sAt / 26, 1, sAt / 26);
    }
    for (let k = 0; k < K_END - 1; k++){
      const a = k * 2, b = a + 2;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    cg.setIndex(idx); cg.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xf2e8d4 })));
    // a shallow painted band along each side, so the ceiling has an edge and the lamps hang off it
    for (const side of [-1, 1]){
      const bp = [], bi = [], buv = [];
      for (let k = 0; k < K_END; k++){
        const sAt = k * STEP;
        const e = worldAt(sAt, side * 19, new THREE.Vector3());
        bp.push(e.x, CEIL_Y, e.z, e.x, CEIL_Y - 1.5, e.z);
        buv.push(sAt / 30, 0, sAt / 30, 1);
      }
      for (let k = 0; k < K_END - 1; k++){
        const a = k * 2, b = a + 2;
        bi.push(a, b, a + 1, a + 1, b, b + 1);
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(buv, 2));
      bg.setIndex(bi); bg.computeVertexNormals();
      worldGroup.add(new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xe0d2b6, side: THREE.DoubleSide })));
    }
  }
  for (let sAt = 70; sAt < Math.min(LEVEL_LEN - 60, OUT_AT - 20); sAt += 128){
    const p = worldAt(sAt, 51.4, new THREE.Vector3());
    const yaw = Math.atan2(pathAt(sAt).tg.x, pathAt(sAt).tg.z);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.3, 30, 34), new THREE.MeshBasicMaterial({ color: 0xf2f8ff }));
    pane.position.set(p.x, 27, p.z); pane.rotation.y = yaw; worldGroup.add(pane);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 34, 38), new THREE.MeshBasicMaterial({ color: 0xdceaf7, transparent: true, opacity: 0.35 }));
    glow.position.set(p.x - 0.5, 27, p.z); glow.rotation.y = yaw; worldGroup.add(glow);
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(78, 62), new THREE.MeshBasicMaterial({ map: daylightTex(), transparent: true, opacity: 0.75, depthWrite: false }));
    const sp2 = worldAt(sAt, 50.6, new THREE.Vector3());
    spill.position.set(sp2.x, 27, sp2.z); spill.rotation.y = yaw + Math.PI / 2;
    worldGroup.add(spill);
    for (const dy of [-16, 16]){
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 38), mat(0xe9e2d2));
      bar.position.set(p.x - 0.6, 27 + dy, p.z); bar.rotation.y = yaw; worldGroup.add(bar);
    }
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.7, 34, 1.4), mat(0xe9e2d2));
    mull.position.set(p.x - 0.6, 27, p.z); mull.rotation.y = yaw; worldGroup.add(mull);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 40), mat(0xe9e2d2));
    sill.position.set(p.x - 1.0, 10.5, p.z); sill.rotation.y = yaw; worldGroup.add(sill);
  }

  // hanging lamps over the desk, so the upper band has shape
  for (let sAt = 120; sAt < Math.min(LEVEL_LEN - 40, OUT_AT - 20); sAt += 140){
    const p = worldAt(sAt, (Math.round(sAt / 140) % 2 ? 1 : -1) * 15.5, new THREE.Vector3());
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 22, 6), mat(0x2b2f3a));
    cord.position.set(p.x, CEIL_Y - 11, p.z); worldGroup.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.6, 16, 1, true), mat(0x2f6f8f));
    shade.position.set(p.x, CEIL_Y - 23, p.z); worldGroup.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    bulb.position.set(p.x, CEIL_Y - 24.6, p.z); worldGroup.add(bulb);
    glowSprite(p.x, CEIL_Y - 24.6, p.z, 4.2, worldGroup);
    lampPosts.push({ s: sAt, pos: new THREE.Vector3(p.x, CEIL_Y - 26, p.z) });
  }
  // framed pictures on the walls
  const FRAMES = [0x8a6a44, 0x3f6fb0, 0x7d4bb0];
  let fr = 0;
  for (let sAt = 55; sAt < Math.min(LEVEL_LEN - 60, OUT_AT - 20); sAt += 96){
    const side = (fr % 2) ? -1 : 1;
    const wp = worldAt(sAt, side * (WALL_U - 1.2), new THREE.Vector3());
    const yaw = Math.atan2(pathAt(sAt).tg.x, pathAt(sAt).tg.z);
    const w = 16, h = 12;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.6, h + 2.4, w + 2.4), mat(FRAMES[fr % FRAMES.length]));
    frame.position.set(wp.x, 26, wp.z); frame.rotation.y = yaw; worldGroup.add(frame);
    const inward = worldAt(sAt, side * (WALL_U - 1.7), new THREE.Vector3());
    const pic = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, w), new THREE.MeshBasicMaterial({ color: 0xdfe8f2 }));
    pic.position.set(inward.x, 26, inward.z); pic.rotation.y = yaw; worldGroup.add(pic);
    fr++;
  }

  // ---- dense desk clutter either side of the road, so the desk never reads empty ----
  const LANDMARKS = [propDeskLamp, propMonitor, propChair, propBookcase, propPencilCup,
                     propDeskLamp, propBookStack, propPlantDesk, propMug, propStapler,
                     propBin, propPencilCup, propPhone, propMonitor, propStickyNotes, propPaperStack];
  /* tall props stand further back so they frame the road instead of blocking the view ahead */
  const TALL = new Set([propDeskLamp, propMonitor, propChair, propBookcase, propPencilCup, propPlantDesk]);
  let k = 0;
  for (let s = 30; s < Math.min(SEG_DESK_END - 24, OUT_AT); s += 33){
    for (const side of [-1, 1]){
      if (r() > 0.86) continue;
      const sUse = s + r() * 15;
      const sc = 2.2 + r() * 1.2;
      const fn = LANDMARKS[k % LANDMARKS.length];
      const u = side * (ROAD_HALF + 1.4 + 1.75 * sc + (TALL.has(fn) ? 4.2 : 0) + r() * 3.4);
      const p = worldAt(sUse, u, new THREE.Vector3());
      const tgu = pathAt(sUse).tg;
      const h = fn(p, sc, r, faceRoad(side, tgu)) || 6;
      if (fn === propDeskLamp) lampPosts.push({ s: sUse, pos: new THREE.Vector3(p.x, h * 0.94, p.z) });
      k++;
    }
  }
  const MID = [propBookStack, propStapler, propStickyNotes, propPaperStack,
               propEraserBig, propClip, propPhone, propClip, propStickyNotes, propPaperStack,
               propEraserBig, propStapler];
  let m2 = 0;
  for (let s = 18; s < Math.min(SEG_DESK_END - 16, OUT_AT); s += 13){
    for (const side of [-1, 1]){
      if (r() > 0.64) continue;
      const sUse = s + r() * 10;
      const sc2 = 1.3 + r() * 1.1;
      const u = side * (ROAD_HALF + 1.2 + 1.15 * sc2 + r() * 5.0);
      const p = worldAt(sUse, u, new THREE.Vector3());
      MID[m2 % MID.length](p, sc2, r);
      m2++;
    }
  }
  /* flat clutter on the desk surface: one instanced draw per sheet type, so the
     surface is busy without adding draw calls */
  scatterDecals(seed + 11, paperSheetTex, 170, ROAD_HALF + 1.1, 17.8, 1.5, 4.8, 0.05, 16, Math.min(SEG_DESK_END - 14, OUT_AT));
  scatterDecals(seed + 23, stickyNoteTex, 95, ROAD_HALF + 0.9, 17.0, 0.9, 2.1, 0.062, 16, Math.min(SEG_DESK_END - 14, OUT_AT));

  /* ---- stretch 2: the shelf. Books stand shoulder to shoulder either side, so the
     road reads as a gap between rows of books on a wooden board. ---- */
  groundRibbon(Math.min(SEG_DESK_END - 12, OUT_AT - 2), Math.min(SEG_SHELF_END + 10, OUT_AT - 1), 46, 0.012, shelfBoardTex, 0xffffff, 0.85);
  const BOOK_COLS = [0xc0392b, 0x2f6fb0, 0x2f8f4a, 0xe0a020, 0x7d4bb0, 0xd9552f, 0x2b6f6f, 0xd8d2c0, 0x8a3b5c];
  let bk = 0;
  for (let s = Math.max(SEG_DESK_END + 4, OUT_AT + 1); s < Math.min(SEG_SHELF_END - 4, OUT_AT); s += 3.4){
    for (const side of [-1, 1]){
      const h = 7 + r() * 9;
      const w = 1.4 + r() * 1.2;
      const d = 4.6 + r() * 2.2;
      const u = side * (ROAD_HALF + 1.5 + d * 0.5 + r() * 1.2);
      const p = worldAt(s + r() * 1.4, u, new THREE.Vector3());
      const yaw = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z) + (r() - 0.5) * 0.12;
      const book = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), mat(BOOK_COLS[bk % BOOK_COLS.length]));
      book.position.set(p.x, h / 2, p.z);
      book.rotation.y = yaw;
      book.castShadow = true; book.receiveShadow = true;
      worldGroup.add(book);
      const band = new THREE.Mesh(new THREE.BoxGeometry(d * 1.01, h * 0.10, w * 1.02), mat(0xf0e3c4));
      band.position.set(p.x, h * 0.72, p.z); band.rotation.y = yaw; worldGroup.add(band);
      bk++;
      if (r() < 0.18){
        const lean = new THREE.Mesh(new THREE.BoxGeometry(d * 0.9, 1.2 + r(), w * 1.6), mat(BOOK_COLS[(bk + 3) % BOOK_COLS.length]));
        lean.position.set(p.x + (r() - 0.5) * 2, 0.6, p.z + (r() - 0.5) * 2);
        lean.rotation.y = yaw + 0.5; worldGroup.add(lean);
      }
    }
  }
  // the shelf edge either side, with a drop beyond it
  for (const side of [-1, 1]){
    const pos2 = [], idx2 = [];
    let v2 = 0, kk = 0;
    for (let s = Math.min(SEG_DESK_END - 12, OUT_AT - 2); s <= Math.min(SEG_SHELF_END + 10, OUT_AT - 1); s += STEP){
      const w = worldAt(s, side * 30, new THREE.Vector3());
      const w2 = worldAt(s, side * 34, new THREE.Vector3());
      pos2.push(w.x, 0.02, w.z, w2.x, -9, w2.z);
      if (kk > 0){ const a = v2 - 2, b = v2; idx2.push(a, b, a + 1, a + 1, b, b + 1); }
      v2 += 2; kk++;
    }
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3));
    g2.setIndex(idx2); g2.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ color: 0x8a6535, roughness: 0.85, side: THREE.DoubleSide })));
  }

  /* ---- stretch 3: down on the floor. Carpet, table legs, dust and cables. ---- */
  groundRibbon(Math.min(SEG_SHELF_END - 10, OUT_AT - 2), Math.min(LEVEL_LEN + 10, OUT_AT - 1), 62, 0.012, carpetTex, 0xffffff, 0.95);
  groundRibbon(Math.min(SEG_SHELF_END - 10, OUT_AT - 2), Math.min(LEVEL_LEN + 10, OUT_AT - 1), ROAD_HALF * 1.36, 0.045, carpetTex, 0xffffff, 0.95);
  for (let s = Math.max(SEG_SHELF_END + 6, OUT_AT + 1); s < Math.min(LEVEL_LEN - 20, OUT_AT); s += 26){
    const side = (Math.round(s / 26) % 2) ? 1 : -1;
    const u = side * (ROAD_HALF + 6 + r() * 9);
    const p = worldAt(s, u, new THREE.Vector3());
    const rad = 2.4 + r() * 2.2, hh = 52 + r() * 14;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.12, hh, 12), mat(0x6f4a2a));
    leg.position.set(p.x, hh / 2, p.z); leg.castShadow = true; worldGroup.add(leg);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.25, rad * 1.35, 1.6, 12), mat(0x3a3646));
    foot.position.set(p.x, 0.8, p.z); worldGroup.add(foot);
  }
  for (let i = 0; i < 46; i++){
    const s = OUT_AT - 1 + r() * 0.1;
    const side = r() < 0.5 ? -1 : 1;
    const u = side * (ROAD_HALF + 1.2 + r() * 14);
    const p = worldAt(s, u, new THREE.Vector3());
    const rr2 = 0.8 + r() * 2.2;
    const bunny = new THREE.Mesh(new THREE.SphereGeometry(rr2, 8, 6), mat(0x9aa3b0));
    bunny.scale.y = 0.55;
    bunny.position.set(p.x, rr2 * 0.5, p.z); worldGroup.add(bunny);
    contactBlob(p.x, 0.03, p.z, rr2 * 1.6, worldGroup, 0.5);
  }
  for (let i = 0; i < 7; i++){
    const s = OUT_AT - 1 + r() * 0.1;
    const side = r() < 0.5 ? -1 : 1;
    const p = worldAt(s, side * (ROAD_HALF + 4 + r() * 8), new THREE.Vector3());
    const coil = new THREE.Mesh(new THREE.TorusGeometry(3 + r() * 2, 0.55, 7, 18), mat(0x2b2f3a));
    coil.rotation.x = Math.PI / 2;
    coil.position.set(p.x, 0.6, p.z); worldGroup.add(coil);
  }

  // a mouse mat beside the start, so the desk surface reads immediately
  const mp = worldAt(34, -13.6, new THREE.Vector3());
  if (hasModel('rug')){
    putModel('rug', mp.x, 0.06, mp.z, 11, Math.atan2(pathAt(30).tg.x, pathAt(30).tg.z), 'x');
  } else {
    const matPad = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 22), mat(0x2c3550));
    matPad.position.set(mp.x, 0.1, mp.z);
    matPad.rotation.y = Math.atan2(pathAt(30).tg.x, pathAt(30).tg.z);
    worldPadAdd(matPad);
  }

  /* ---- the last hundred metres: the run used to go quiet out here ----
     Same furniture, but dressed as densely as the rest of the floor so the
     finish does not feel like the level ran out of things to show. */
  {
    const rr = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 3311);
    const FIN0 = LEVEL_LEN - 112, FIN1 = LEVEL_LEN - 6;
    const place = (pad) => {
      const s2 = FIN0 + rr() * (FIN1 - FIN0);
      const side = rr() < 0.5 ? -1 : 1;
      const u = side * (ROAD_HALF + pad + rr() * 9.5);
      return { s2, p: worldAt(s2, u, new THREE.Vector3()) };
    };
    for (let i = 0; i < 18; i++){
      const { p } = place(1.8);
      const rad = 1.0 + rr() * 1.7;
      const bunny = new THREE.Mesh(new THREE.SphereGeometry(rad, 9, 7), mat(rr() < 0.4 ? 0xbcbfc4 : 0x94969e));
      bunny.scale.set(1, 0.48 + rr() * 0.22, 1);
      bunny.position.set(p.x, rad * 0.4, p.z);
      bunny.castShadow = true;
      worldGroup.add(bunny);
      contactBlob(p.x, 0.03, p.z, rad * 1.7, worldGroup, 0.42);
    }
    for (let i = 0; i < 7; i++){
      const { p } = place(2.4);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(2.2 + rr() * 2.4, 0.46, 7, 16), mat(rr() < 0.5 ? 0x2b2f3a : 0x3c4452));
      coil.rotation.x = Math.PI / 2; coil.rotation.z = rr() * 6.28;
      coil.position.set(p.x, 0.5, p.z);
      worldGroup.add(coil);
      contactBlob(p.x, 0.03, p.z, 3.2, worldGroup, 0.35);
    }
    for (let i = 0; i < 6; i++){
      const { p } = place(2.0);
      const rad = 1.0 + rr() * 0.9;
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 0), mat(0xefe8d8, { flatShading: true, roughness: 0.92 }));
      ball.rotation.set(rr() * 6.28, rr() * 6.28, rr() * 6.28);
      ball.position.set(p.x, rad * 0.85, p.z);
      ball.castShadow = true;
      worldGroup.add(ball);
      contactBlob(p.x, 0.03, p.z, rad * 2.0, worldGroup, 0.4);
    }
    for (let i = 0; i < 5; i++){
      const { p } = place(2.2);
      const yaw = rr() * 6.28, len = 7 + rr() * 2.5;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, len, 8), mat([0xf0b429, 0x3b6fe2, 0xd9552f, 0x2f8f4a][(rr() * 4) | 0]));
      body.rotation.z = Math.PI / 2; body.rotation.y = yaw;
      body.position.set(p.x, 0.3, p.z);
      body.castShadow = true;
      worldGroup.add(body);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 8), mat(0xf4e3c3));
      tip.rotation.z = -Math.PI / 2; tip.rotation.y = yaw;
      tip.position.set(p.x + Math.cos(yaw) * (len / 2 + 0.4), 0.3, p.z - Math.sin(yaw) * (len / 2 + 0.4));
      worldGroup.add(tip);
      contactBlob(p.x, 0.03, p.z, len * 0.55, worldGroup, 0.3);
    }
    for (let i = 0; i < 3; i++){
      const { p } = place(2.6);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(5.6 + rr() * 1.6, 0.9, 4.0), mat([0xc0392b, 0x2f6fb0, 0x7d4bb0][i % 3]));
      bk.rotation.y = rr() * 6.28;
      bk.position.set(p.x, 0.46, p.z);
      bk.castShadow = true;
      worldGroup.add(bk);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(5.1 + rr() * 1.2, 0.62, 3.7), mat(0xf3ecd9));
      pages.rotation.y = bk.rotation.y;
      pages.position.set(p.x, 0.46, p.z);
      worldGroup.add(pages);
      contactBlob(p.x, 0.03, p.z, 4.4, worldGroup, 0.4);
    }
    for (let i = 0; i < 22; i++){
      const { p } = place(1.2);
      const rad = 0.16 + rr() * 0.34;
      const crumb = new THREE.Mesh(new THREE.SphereGeometry(rad, 6, 5), mat(rr() < 0.5 ? 0x8a6a44 : 0xc9a86a));
      crumb.scale.y = 0.6;
      crumb.position.set(p.x, rad * 0.5, p.z);
      worldGroup.add(crumb);
    }
    // a guaranteed cluster on the run-in, so the approach always reads dressed
    for (let i = 0; i < 12; i++){
      const s2 = LEVEL_LEN - 52 + (i / 11) * 42;
      const side = (i % 2) ? 1 : -1;
      const p = worldAt(s2, side * (ROAD_HALF + 1.5 + (i % 3) * 1.5), new THREE.Vector3());
      if (i % 3 === 0){
        const rad = 1.2 + rr() * 1.1;
        const bunny = new THREE.Mesh(new THREE.SphereGeometry(rad, 9, 7), mat(0xa9adb5));
        bunny.scale.set(1, 0.5, 1);
        bunny.position.set(p.x, rad * 0.4, p.z);
        bunny.castShadow = true;
        worldGroup.add(bunny);
        contactBlob(p.x, 0.03, p.z, rad * 1.8, worldGroup, 0.42);
      } else if (i % 3 === 1){
        const rad = 1.1 + rr() * 0.7;
        const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 0), mat(0xefe8d8, { flatShading: true, roughness: 0.92 }));
        ball.rotation.set(rr() * 6.28, rr() * 6.28, rr() * 6.28);
        ball.position.set(p.x, rad * 0.8, p.z);
        ball.castShadow = true;
        worldGroup.add(ball);
        contactBlob(p.x, 0.03, p.z, rad * 2, worldGroup, 0.4);
      } else {
        const yaw = rr() * 6.28, len = 6.5 + rr() * 2;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, len, 8), mat(0xf0b429));
        body.rotation.z = Math.PI / 2; body.rotation.y = yaw;
        body.position.set(p.x, 0.28, p.z);
        body.castShadow = true;
        worldGroup.add(body);
        contactBlob(p.x, 0.03, p.z, len * 0.55, worldGroup, 0.3);
      }
    }
    for (const side of [-1, 1]){
      const p = worldAt(LEVEL_LEN - 15, side * (ROAD_HALF + 2.6), new THREE.Vector3());
      const rad = 2.9;
      const bunny = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), mat(0xaab3c0));
      bunny.scale.set(1.1, 0.5, 1.1);
      bunny.position.set(p.x, rad * 0.4, p.z);
      bunny.castShadow = true;
      worldGroup.add(bunny);
      contactBlob(p.x, 0.03, p.z, rad * 1.8, worldGroup, 0.45);
    }
  }

  lampPosts.sort((a, b) => a.s - b.s);
  buildLampLights();
}
function worldPadAdd(m){ worldGroup.add(m); }

const OFFICE_THEME = {
  key: 'office', label: 'المكتب العملاق', labelEn: 'The Giant Desk', emoji: '', len: 1400,
  interior: true,
  sky: ['#3f8fd0', '#7ec0e8', '#c8e6f2', '#eaf3e0'], fog: 0xbcd8e8, fogNear: 150, fogFar: 460,
  ground: { tex: 'desk', repeat: [26, 90] }, road: { tex: 'deskroad', color: 0xfdfbf3, edge: 0xe6dcc6 }, shoulder: 0xb98d58,
  sun: 0xfff2da, sunI: 2.30, amb: 0.30, gate: 0x3f6fb0, grassCol: 0x8a6a44,
  hemi: 0.44, hemiSky: 0xfff6e6, hemiGround: 0x5b452e, noGrass: true,
  props: ['bookStack', 'pencilCup', 'eraserBig', 'rulerBig', 'deskLamp', 'keyboard', 'mug', 'stickyNotes', 'clipBig', 'plantDesk', 'paperStack', 'mouseProp'],
  obstacles: ['pencil', 'eraser', 'clip', 'mugObs']
};
THEMES.length = 0;
THEMES.push(OFFICE_THEME);

/* ---- desk textures ---- */
/* Wood grain runs along the desk length (texture V axis). */
function deskWoodColor(g, n){
  g.fillStyle = '#c2935a'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 26; i++){
    const x = Math.random() * n, w = n * (0.02 + Math.random() * 0.07);
    g.fillStyle = ['#d3ac76','#c1995f','#cf9f66','#bb8e54'][(Math.random()*4)|0];
    g.globalAlpha = 0.22 + Math.random() * 0.2;
    g.fillRect(x, 0, w, n);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 520; i++){
    const x = Math.random() * n;
    const amp = 1.5 + Math.random() * 5, ph = Math.random() * 6.28;
    g.strokeStyle = ['#a87b45','#b78a52','#d8b47e','#9c6f3c'][(Math.random()*4)|0];
    g.globalAlpha = 0.16 + Math.random() * 0.32;
    g.lineWidth = 0.6 + Math.random() * 2.2;
    g.beginPath();
    for (let y = 0; y <= n; y += 8){
      const xx = x + Math.sin(y * 0.02 + ph) * amp;
      if (y === 0) g.moveTo(xx, y); else g.lineTo(xx, y);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 5; i++){
    const kx = Math.random() * n, ky = Math.random() * n, kr = 3 + Math.random() * 7;
    for (let r = kr * 2.4; r > 0; r -= 1.6){
      g.strokeStyle = '#9a6d3a'; g.globalAlpha = 0.16 + Math.random() * 0.14;
      g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(kx, ky, r * 0.55, r, 0, 0, 6.28); g.stroke();
    }
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#8a5f31'; g.lineWidth = 2.2; g.globalAlpha = 0.5;
  for (let k = 1; k < 4; k++){
    const y = n * k / 4;
    g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke();
  }
  g.globalAlpha = 1;
}
function deskWoodBump(g, n){
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 520; i++){
    const x = Math.random() * n;
    const amp = 1.5 + Math.random() * 5, ph = Math.random() * 6.28;
    g.strokeStyle = Math.random() > 0.5 ? '#9a9a9a' : '#6a6a6a';
    g.globalAlpha = 0.18 + Math.random() * 0.3;
    g.lineWidth = 0.6 + Math.random() * 2.2;
    g.beginPath();
    for (let y = 0; y <= n; y += 8){
      const xx = x + Math.sin(y * 0.02 + ph) * amp;
      if (y === 0) g.moveTo(xx, y); else g.lineTo(xx, y);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#4a4a4a'; g.lineWidth = 2.4;
  for (let k = 1; k < 4; k++){
    const y = n * k / 4;
    g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke();
  }
}
function deskTexFn(g, n){ deskWoodColor(g, n); }
function deskRoadTexFn(g, n){
  // ruled notebook paper: cream sheet, blue rules across, red margin along one side
  g.fillStyle = '#fbf6e7'; g.fillRect(0, 0, n, n);
  // paper fibre
  for (let i = 0; i < 5200; i++){
    g.fillStyle = ['#f4eedb','#fffdf2','#efe7d2'][(Math.random()*3)|0];
    g.globalAlpha = 0.10 + Math.random() * 0.30;
    g.fillRect(Math.random()*n, Math.random()*n, 1 + Math.random()*2.4, 1 + Math.random()*1.6);
  }
  g.globalAlpha = 1;
  // faint crumple shading so the sheet is not a flat fill
  for (let i = 0; i < 22; i++){
    g.strokeStyle = Math.random() > 0.5 ? '#e7dcc2' : '#fffdf4';
    g.globalAlpha = 0.16 + Math.random() * 0.16;
    g.lineWidth = 6 + Math.random() * 26;
    const y = Math.random() * n;
    g.beginPath(); g.moveTo(-10, y); g.bezierCurveTo(n*0.35, y + (Math.random()-0.5)*30, n*0.7, y + (Math.random()-0.5)*30, n+10, y); g.stroke();
  }
  g.globalAlpha = 1;
  // rules
  g.strokeStyle = '#a9c7e0'; g.lineWidth = 2; g.globalAlpha = 0.75;
  for (let k = 0; k < 4; k++){
    const y = (k + 0.5) * n / 4;
    g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke();
  }
  g.strokeStyle = '#e0909f'; g.lineWidth = 3; g.globalAlpha = 0.8;
  g.beginPath(); g.moveTo(n * 0.17, 0); g.lineTo(n * 0.17, n); g.stroke();
  g.globalAlpha = 1;
  // soft shading toward the sheet edges, so the strip has thickness
  const grd = g.createLinearGradient(0, 0, n, 0);
  grd.addColorStop(0, 'rgba(120,92,58,0.30)');
  grd.addColorStop(0.06, 'rgba(120,92,58,0)');
  grd.addColorStop(0.94, 'rgba(120,92,58,0)');
  grd.addColorStop(1, 'rgba(120,92,58,0.30)');
  g.fillStyle = grd; g.fillRect(0, 0, n, n);
}
function daylightTex(){
  return makeTex((g, n) => {
    const grd = g.createRadialGradient(n / 2, n / 2, n * 0.05, n / 2, n / 2, n * 0.52);
    grd.addColorStop(0, 'rgba(255,252,240,0.95)');
    grd.addColorStop(0.55, 'rgba(255,250,232,0.45)');
    grd.addColorStop(1, 'rgba(255,250,232,0)');
    g.fillStyle = grd; g.fillRect(0, 0, n, n);
  }, 128);
}
function wallTex(){
  return makeTex((g, n) => {
    g.fillStyle = '#e0d3ba'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 60; i++){
      g.fillStyle = ['#dccfb5', '#e8dcc6'][(Math.random() * 2) | 0];
      g.globalAlpha = 0.45; g.fillRect(Math.random() * n, 0, 2 + Math.random() * 6, n);
    }
    g.globalAlpha = 1;
    const wg = g.createLinearGradient(0, 0, 0, n);
    wg.addColorStop(0, 'rgba(255,250,238,0.35)');
    wg.addColorStop(0.45, 'rgba(255,250,238,0)');
    wg.addColorStop(1, 'rgba(92,70,44,0.30)');
    g.fillStyle = wg; g.fillRect(0, 0, n, n);
    g.fillStyle = '#bda98a'; g.fillRect(0, n * 0.30, n, 6);
    g.fillRect(0, n * 0.72, n, 8);
    g.fillStyle = '#c6b394'; g.fillRect(0, n * 0.72 + 8, n, n);
    g.strokeStyle = '#c2ae90'; g.lineWidth = 2;
    for (let x = 0; x < n; x += n / 4){ g.beginPath(); g.moveTo(x, n * 0.72); g.lineTo(x, n); g.stroke(); }
  }, 256);
}
function shelfTex(){
  return makeTex((g, n) => {
    g.fillStyle = '#a98a63'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 40; i++){
      g.strokeStyle = ['#9a7b56', '#b99a72', '#8d6f4c'][(Math.random() * 3) | 0];
      g.globalAlpha = 0.45; g.lineWidth = 1 + Math.random() * 3;
      const y = Math.random() * n;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(n * 0.3, y + 8, n * 0.7, y - 8, n, y); g.stroke();
    }
    g.globalAlpha = 1;
  }, 256);
}
TEXFN.desk = deskTexFn;
TEXFN.deskroad = deskRoadTexFn;
/* ============ WORLD 1 OBSTACLES: pencil, eraser, fan, spoon ============ */
let w1 = { pencils: [], erasers: [], fans: [], spoons: [] };

function warnMarker(s, u, color){
  const p = worldAt(s, u, new THREE.Vector3());
  const m = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.7, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(p.x, 0.12, p.z);
  worldGroup.add(m);
  return m;
}

function buildW1Obstacles(seed){
  w1 = { pencils: [], erasers: [], fans: [], spoons: [] };
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 401);
  const hw = ROAD_HALF;

  function addPencil(s){
    const g = makePencilRoll();
    g.rotation.y = Math.PI / 2;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    worldGroup.add(g);
    const warn = warnMarker(s, 0, 0xffcc33);
    w1.pencils.push({ s, g, warn, phase: r() * 6.28, u: -hw - 6, hit: false, side: r() < 0.5 ? 1 : -1 });
  }
  function addEraser(s){
    const u = (r() < 0.5 ? -1 : 1) * (3.2 + r() * Math.max(0.4, hw - 4.2));   // lands clear of the centre lane
    const g = makeEraserFall();
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    worldGroup.add(g);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(2.2, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.0, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    const sp = worldAt(s, u, new THREE.Vector3());
    shadow.position.set(sp.x, 0.13, sp.z);
    worldGroup.add(shadow);
    w1.erasers.push({ s, u, g, shadow, y: 22, vy: 0, landed: false, armed: false });
  }
  function addFan(s0){
    const len = 42;
    const side = r() < 0.5 ? 1 : -1;
    const fanG = makeFanBox();
    const fp = worldAt(s0 + len * 0.5, side * (hw + 3.4), new THREE.Vector3());
    fanG.position.copy(fp); fanG.position.y = 3.2;
    fanG.rotation.y = Math.atan2(pathAt(s0).tg.x, pathAt(s0).tg.z) + Math.PI / 2;
    fanG.traverse(o => { if (o.isMesh) o.castShadow = true; });
    worldGroup.add(fanG);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 3.4, 8), mat(0x2b2f3a));
    post.position.set(fp.x, 1.6, fp.z); worldGroup.add(post);
    const stripes = [];
    for (let k = 0; k < 5; k++){
      const q = worldAt(s0 + 6 + k * 7, 0, new THREE.Vector3());
      const st = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2, 0.04, 0.7), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.35, depthWrite: false }));
      st.position.set(q.x, 0.12, q.z);
      st.rotation.y = Math.atan2(pathAt(s0).tg.x, pathAt(s0).tg.z);
      worldGroup.add(st); stripes.push(st);
    }
    w1.fans.push({ s0, s1: s0 + len, side, fanG, stripes, spin: 0 });
  }
  function addSpoon(s){
    const pivot = worldAt(s, 0, new THREE.Vector3());
    pivot.y = 13;
    const g = makeSpoonSwing();
    g.position.copy(pivot);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    worldGroup.add(g);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2.6, 0.5, 0.5), mat(0x6b7280));
    bar.position.set(pivot.x, pivot.y + 0.2, pivot.z);
    bar.rotation.y = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z);
    worldGroup.add(bar);
    const warn = warnMarker(s, 0, 0xff7a2f);
    w1.spoons.push({ s, g, warn, phase: r() * 6.28, amp: 0.95, spd: 1.15, u: 0 });
  }

  const N = 9, first = 700, last = LEVEL_LEN - 40;   // clear runway through the room, the drop and the run-out
  for (let i = 0; i < N; i++){
    const s = first + (last - first) * (i / (N - 1)) + (r() - 0.5) * 20;
    const kind = i % 4;
    if (kind === 0) addPencil(s);
    else if (kind === 1) addEraser(s);
    else if (kind === 2) addFan(s - 18);
    else addSpoon(s);
  }
}

function updateW1Obstacles(dt, t){
  const hw = roadHalfAt(G.s);
  // pencils roll across
  for (const pc of w1.pencils){
    const d = G.s - pc.s;
    const cycle = ((t * 0.42 + pc.phase) % 1);
    pc.u = pc.side * (hw + 6) - pc.side * cycle * (hw + 6 - 1.9);   // rolls across its own half only, so the centre lane stays open
    const p = worldAt(pc.s, pc.u, new THREE.Vector3());
    pc.g.position.set(p.x, 0.44, p.z);
    pc.g.rotation.x = cycle * 26 * pc.side;
    pc.g.rotation.y = Math.atan2(pathAt(pc.s).tg.x, pathAt(pc.s).tg.z) + Math.PI / 2;
    const near = Math.abs(d) < 26 && Math.abs(d) > 2;
    pc.warn.material.opacity = near ? 0.45 + 0.4 * Math.sin(t * 9) : 0.15;
    if (!pc.hit && Math.abs(d) < 4.6 && Math.abs(pc.u - G.u) < 1.5 && G.y < 1.0){ pc.hit = true; crash('hit'); }
  }
  // erasers fall when the car gets close
  for (const er of w1.erasers){
    const d = er.s - G.s;
    if (!er.armed && d < 46 && d > 0){ er.armed = true; er.shadow.material.opacity = 0.42; }
    if (er.armed && !er.landed){
      er.vy -= 46 * dt;
      er.y += er.vy * dt;
      if (er.y <= 0){ er.y = 0; er.landed = true; G.shake = Math.max(G.shake, 0.4); sndLand(true); }
    }
    const p = worldAt(er.s, er.u, new THREE.Vector3());
    er.g.position.set(p.x, er.y, p.z);
    er.g.rotation.y = Math.atan2(pathAt(er.s).tg.x, pathAt(er.s).tg.z);
    if (er.landed && Math.abs(G.s - er.s) < 2.6 && Math.abs(G.u - er.u) < 2.4 && G.y < 1.6) crash('hit');
  }
  // fans push sideways
  for (const f of w1.fans){
    f.spin += dt * 14;
    f.fanG.children.forEach((c, i) => { if (i < 4) c.rotation.z = f.spin + i * 1.57; });
    const inside = G.s > f.s0 && G.s < f.s1;
    for (const st of f.stripes) st.material.opacity = inside ? 0.55 : 0.22;
    if (inside && G.mode === 'run'){
      G.u += f.side * 1.7 * dt;
      G.uVel += f.side * 0.7 * dt;
    }
  }
  // spoons swing across
  for (const sp of w1.spoons){
    const a = Math.sin(t * sp.spd + sp.phase) * sp.amp;
    sp.u = Math.sin(a) * (hw + 1.6);
    const p = worldAt(sp.s, 0, new THREE.Vector3());
    sp.g.rotation.z = a;
    sp.g.rotation.y = Math.atan2(pathAt(sp.s).tg.x, pathAt(sp.s).tg.z);
    const near = Math.abs(G.s - sp.s) < 34;
    sp.warn.material.opacity = near ? 0.5 + 0.35 * Math.sin(t * 8) : 0.15;
    if (Math.abs(G.s - sp.s) < 3.4 && Math.abs(sp.u - G.u) < 1.6 && G.y < 6) crash('hit');
  }
}
/* ================= PLAYER CAR (hand-built, parametric) ================= */
const car = new THREE.Group();
const wheels = [];
let driverHead = null;
let wheelSpinDir = 1, wheelR = 0.40;
let carBlob = null;

/* each garage car gets its own proportions so the five read as five different cars */
const CAR_SHAPE = {
  // wingH / wingW / bar / duck / spare are the rear-view signature: the chase camera
  // only ever shows the back of the car, so that is where the five have to differ.
  racerx: { len:1.00, wid:1.00, ride:1.00, wr:1.00, roof:'coupe', wing:1.00, wingW:0.94, wingH:0.46, bar:'wide',  open:false },
  bolt:   { len:0.93, wid:1.04, ride:0.93, wr:1.16, roof:'fast',  wing:1.30, wingW:1.00, wingH:0.54, bar:'thin',  open:false },
  dune:   { len:0.99, wid:1.10, ride:1.16, wr:1.34, roof:'none',  wing:0.60, wingW:0.66, wingH:0.10, bar:'none', spare:true, open:true  },
  gecko:  { len:1.10, wid:1.02, ride:0.90, wr:1.00, roof:'long',  wing:0.82, wingW:0.96, wingH:0.05, bar:'none', duck:true,  open:false },
  night:  { len:1.04, wid:1.03, ride:0.95, wr:1.06, roof:'coupe', wing:1.42, wingW:0.94, wingH:0.34, bar:'neon',  open:false }
};

/* extrude a side profile (points are [z, y]) across the car's width */
function extrudeProfile(pts, width, material, bevel){
  const sh = new THREE.Shape();
  pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
  sh.closePath();
  const b = bevel === undefined ? 0.035 : bevel;
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: width, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b,
    bevelSegments: 2, curveSegments: 6, steps: 1
  });
  g.translate(0, 0, -width / 2);
  g.rotateY(-Math.PI / 2);
  const m = new THREE.Mesh(g, material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/* pull the sides in as they rise, so the body has a shoulder instead of flat slab sides */
function taperGeo(geo, y0, y1, k){
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++){
    const y = p.getY(i);
    const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    p.setX(i, p.getX(i) * (1 - k * t));
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
}

/* ---------------- car model seam ----------------
   A separate model module can replace the car without touching the rest of the game.
   Drop one in before the game boots:

     window.ROCKY_CAR_MODEL = {
       version: 3,
       build(ctx) {
         // ctx: { THREE, car, key, paint, accent, shape, add }
         // return { root, rider, riderHome, head, wheels, wheelR, paintParts, accParts }
         //   root       the Object3D to add under car (required)
         //   rider      group the game leans and throws off on a hit
         //   wheels     array of Object3D the game spins
         //   wheelR     wheel radius, used for spin rate
       }
     };

   Everything the game needs comes from that object; if the module is missing or throws,
   buildCarV2 below is the built-in fallback. Nothing else in the game knows the mesh. */
function carModelModule(){
  return (typeof window !== 'undefined' && window.ROCKY_CAR_MODEL && typeof window.ROCKY_CAR_MODEL.build === 'function')
    ? window.ROCKY_CAR_MODEL : null;
}

function buildCar(){
  for (let i = car.children.length - 1; i >= 0; i--) car.remove(car.children[i]);
  wheels.length = 0; driverHead = null; wheelSpinDir = 1; wheelR = 0.40;
  const key = (typeof CAR !== 'undefined' && CAR) ? CAR.key : 'racerx';
  const bodyCol = (typeof CAR !== 'undefined' && CAR) ? CAR.body : 0x3aa862;
  const accCol = (typeof CAR !== 'undefined' && CAR) ? CAR.accent : 0x9aa3b0;
  const ext = carModelModule();
  let usedExt = false;
  if (ext){
    try {
      const out = ext.build({
        THREE: THREE, car: car, key: key, paint: bodyCol, accent: accCol,
        shape: CAR_SHAPE[key] || CAR_SHAPE.racerx
      }) || {};
      if (out.root){
        if (out.root.parent !== car) car.add(out.root);
        if (out.rider){
          car.userData.rider = out.rider;
          car.userData.riderHome = out.riderHome || { x: out.rider.position.x, y: out.rider.position.y, z: out.rider.position.z };
        }
        if (out.head) driverHead = out.head;
        if (Array.isArray(out.wheels)) wheels.push(...out.wheels);
        if (typeof out.wheelR === 'number') wheelR = out.wheelR;
        car.userData.paint = Array.isArray(out.paintParts) ? out.paintParts : [];
        car.userData.accent = Array.isArray(out.accParts) ? out.accParts : [];
        if (out.api && typeof out.api.setSpin === 'function'){
          let ang = 0;
          car.userData.api = out.api;
          car.userData.spinFn = delta => { ang += delta; out.api.setSpin(ang); };
        }
        car.userData.modelKey = 'ext:' + key + ':' + (ext.version || 1);
        usedExt = true;
      }
    } catch(e){
      if (typeof console !== 'undefined') console.warn('ROCKY_CAR_MODEL failed, using built-in car', e);
    }
  }
  if (!usedExt){
    buildCarV2(key, bodyCol, accCol);
    car.userData.modelKey = 'v2:' + key;
  }
  if (!car.parent) scene.add(car);
  if (!carBlob) carBlob = contactBlob(0, 0.08, 0, 1.70, scene, 0.78);
}

function buildCarV2(key, bodyCol, accCol){
  const P = CAR_SHAPE[key] || CAR_SHAPE.racerx;
  const L = 3.10 * P.len, W = 1.52 * P.wid, WR = 0.40 * P.wr;
  wheelR = WR;
  const paint  = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.26, metalness: 0.38 });
  const accent = new THREE.MeshStandardMaterial({ color: accCol, roughness: 0.36, metalness: 0.42 });
  const dark   = new THREE.MeshStandardMaterial({ color: 0x22202a, roughness: 0.58, metalness: 0.30 });
  const tireM  = new THREE.MeshStandardMaterial({ color: 0x151319, roughness: 0.93, metalness: 0.04 });
  const hubM   = new THREE.MeshStandardMaterial({ color: 0xd4dae1, roughness: 0.24, metalness: 0.90 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: 0.12, metalness: 0.96 });
  const glass  = new THREE.MeshStandardMaterial({ color: 0x2c3d4e, roughness: 0.06, metalness: 0.70, transparent: true, opacity: 0.70 });
  const headM  = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xfff0b0, emissiveIntensity: 1.0, roughness: 0.22 });
  const tailM  = new THREE.MeshStandardMaterial({ color: 0xff3b2f, emissive: 0xff2a1a, emissiveIntensity: 0.85, roughness: 0.28 });

  const paintParts = [], accParts = [];
  const add = (m) => { m.castShadow = true; car.add(m); return m; };

  const hp   = 0.20 * P.ride;   // bottom of the bodywork
  const deck = 0.78 * P.ride;   // belt line
  const top  = 1.16 * P.ride;   // roof

  /* ---- lower body: one extruded side profile, tapered for a shoulder ---- */
  const prof = [
    [ L*0.500, hp+0.06], [ L*0.510, hp+0.26], [ L*0.484, hp+0.37],
    [ L*0.400, hp+0.45], [ L*0.168, hp+0.53], [ L*0.032, hp+0.57],
    [-L*0.277, hp+0.60], [-L*0.445, hp+0.57], [-L*0.500, hp+0.41],
    [-L*0.510, hp+0.18], [-L*0.471, hp+0.02], [ L*0.420, hp-0.02]
  ];
  const bodyMesh = extrudeProfile(prof, W, paint);
  taperGeo(bodyMesh.geometry, hp, deck + 0.02, 0.28);
  add(bodyMesh); paintParts.push(bodyMesh);

  /* ---- cabin: a narrower glass house with painted pillars and roof ---- */
  if (P.roof !== 'none'){
    const zF = L * (P.roof === 'long' ? 0.13 : 0.16);
    const zR = -L * (P.roof === 'long' ? 0.27 : 0.20);
    const cabPts = [
      [ zF, deck - 0.02 ], [ zF - L*0.15, top - 0.04 ],
      [ zR, top ], [ zR - L*0.10, deck - 0.02 ]
    ];
    const cab = extrudeProfile(cabPts, W * 0.72, glass, 0.02);
    taperGeo(cab.geometry, deck, top, 0.13);
    add(cab);
    const roofPts = [
      [ cabPts[1][0] + 0.01, cabPts[1][1] - 0.03 ], [ cabPts[2][0] - 0.01, cabPts[2][1] - 0.02 ],
      [ cabPts[2][0] - 0.01, cabPts[2][1] + 0.035 ], [ cabPts[1][0] + 0.01, cabPts[1][1] + 0.035 ]
    ];
    const roof = extrudeProfile(roofPts, W * 0.76, paint, 0.02);
    taperGeo(roof.geometry, deck, top, 0.13);
    add(roof); paintParts.push(roof);
    /* A and C pillars, so the glass reads as a windscreen rather than a dark band */
    const pA = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.075), paint);
    pA.position.set(0, 0, 0);
    for (const sx of [-1, 1]){
      const a = pA.clone(); a.position.set(sx * W * 0.375, (deck + top) / 2, (cabPts[0][0] + cabPts[1][0]) / 2);
      a.rotation.x = -0.86; add(a); paintParts.push(a);
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.075), paint);
      c.position.set(sx * W * 0.375, (deck + top) / 2 - 0.03, (cabPts[2][0] + cabPts[3][0]) / 2);
      c.rotation.x = 0.66; add(c); paintParts.push(c);
    }
  } else {
    const tub = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.18, L * 0.30), dark);
    tub.position.set(0, deck + 0.05, -L * 0.02); add(tub);
    const bar = new THREE.Mesh(new THREE.TorusGeometry(W * 0.26, 0.045, 6, 14, Math.PI), chrome);
    bar.rotation.y = Math.PI / 2; bar.position.set(0, deck + 0.06, -L * 0.15); add(bar);
  }

  /* ---- the rider: a whole person in the seat, not a floating head ----
     He sits in the cockpit with his shoulders at the roof line and his hands on
     the wheel, so from any camera angle he reads as attached to the car. */
  const rider = new THREE.Group();
  const suitM  = new THREE.MeshStandardMaterial({ color: 0x2f6fb0, roughness: 0.62, metalness: 0.05 });
  const suitD  = new THREE.MeshStandardMaterial({ color: 0x1f2f4a, roughness: 0.68, metalness: 0.05 });
  const gloveM = new THREE.MeshStandardMaterial({ color: 0x24242c, roughness: 0.55, metalness: 0.10 });
  const skinM  = new THREE.MeshStandardMaterial({ color: 0xf0c39a, roughness: 0.72 });
  const bootM  = new THREE.MeshStandardMaterial({ color: 0x1b1b22, roughness: 0.66 });
  const visorM = new THREE.MeshStandardMaterial({ color: 0x121826, roughness: 0.12, metalness: 0.75 });
  const box = (w, h, d, m, x, y, z, rx, ry, rz) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    if (rx) o.rotation.x = rx; if (ry) o.rotation.y = ry; if (rz) o.rotation.z = rz;
    o.castShadow = true;
    rider.add(o);
    return o;
  };
  const seatY = deck + 0.02;
  // seat back and the bit of chassis he is sitting in
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(W * 0.34, 0.46, 0.10), dark);
  seatBack.position.set(0, seatY + 0.22, -0.26); seatBack.rotation.x = -0.12;
  seatBack.castShadow = true; car.add(seatBack);
  // a roll hoop behind him: the silhouette needs structure above the deck
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(W * 0.30, 0.035, 6, 16, Math.PI), chrome);
  hoop.position.set(0, seatY + 0.16, -0.30);
  hoop.castShadow = true; car.add(hoop);
  // hips and thighs
  box(W * 0.28, 0.16, 0.30, suitD, 0, seatY + 0.09, -0.05);
  for (const sx of [-1, 1]){
    box(0.14, 0.13, 0.32, suitM, sx * 0.12, seatY + 0.10, 0.13, 0.10);   // thigh forward
    box(0.12, 0.28, 0.13, suitD, sx * 0.12, seatY - 0.07, 0.27, -0.18);  // shin down
    box(0.14, 0.09, 0.23, bootM, sx * 0.12, seatY - 0.21, 0.35);         // boot
  }
  // torso: a tapered barrel with a rounded back, so he reads as a person not a crate
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.150, 0.180, 0.44, 14), suitM);
  torso.position.set(0, seatY + 0.36, 0.015); torso.rotation.x = 0.17;
  torso.castShadow = true; rider.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), suitM);
  shoulders.scale.set(1.75, 0.85, 1.05);
  shoulders.position.set(0, seatY + 0.575, 0.055); shoulders.rotation.x = 0.17;
  shoulders.castShadow = true; rider.add(shoulders);
  // jacket collar and a chest stripe
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.030, 6, 14), suitD);
  collar.position.set(0, seatY + 0.625, 0.065); collar.rotation.x = Math.PI / 2 - 0.2;
  rider.add(collar);
  box(W * 0.13, 0.11, 0.05, new THREE.MeshStandardMaterial({ color: accCol, roughness: 0.4 }), 0, seatY + 0.42, 0.165, 0.17);
  // arms: shoulder, elbow, hand on the rim, so the lean carries through them
  for (const sx of [-1, 1]){
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.30, 8), suitM);
    up.position.set(sx * 0.165, seatY + 0.46, 0.16); up.rotation.set(0.85, 0, sx * 0.18);
    up.castShadow = true; rider.add(up);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.050, 0.30, 8), suitM);
    fore.position.set(sx * 0.155, seatY + 0.34, 0.36); fore.rotation.set(1.25, 0, sx * 0.10);
    fore.castShadow = true; rider.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), gloveM);
    hand.position.set(sx * 0.140, seatY + 0.29, 0.47);
    hand.castShadow = true; rider.add(hand);
  }
  // steering wheel
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 6, 16), gloveM);
  wheelRim.position.set(0, seatY + 0.30, 0.50);
  wheelRim.rotation.x = -0.55;
  wheelRim.castShadow = true; rider.add(wheelRim);
  box(0.04, 0.04, 0.16, chrome, 0, seatY + 0.26, 0.42, -0.55);
  // neck, head, helmet with a visor and a stripe
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.09, 10), skinM);
  neck.position.set(0, seatY + 0.655, 0.055); rider.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), skinM);
  head.position.set(0, seatY + 0.755, 0.055);
  head.castShadow = true; rider.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.158, 18, 14, 0, Math.PI * 2, 0, 1.85), new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.32, metalness: 0.18 }));
  helmet.position.set(0, seatY + 0.762, 0.055);
  helmet.castShadow = true; rider.add(helmet);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 12, -0.85, 1.7, 0.72, 0.78), visorM);
  visor.position.set(0, seatY + 0.755, 0.062);
  rider.add(visor);
  box(W * 0.26, 0.065, 0.03, new THREE.MeshStandardMaterial({ color: 0xe23b2e, roughness: 0.4 }), 0, seatY + 0.50, -0.135, 0); // jacket band
  // rear deck vents, so the back of the car is not one flat panel
  for (let i = 0; i < 3; i++){
    const slat = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.022, 0.05), dark);
    slat.position.set(0, deck - 0.10, -L * (0.30 + i * 0.055));
    add(slat);
  }
  rider.scale.setScalar(1.42);
  rider.position.set(0, 0, -L * 0.01);
  rider.traverse(o => { if (o.isMesh) o.castShadow = true; });
  car.add(rider);
  driverHead = head;
  car.userData.rider = rider;
  car.userData.riderHome = { x: 0, y: 0, z: -L * 0.01 };

  /* ---- wheels: tire + hub + five spokes + brake disc, grouped so they spin ---- */
  const wz = L * 0.30, wx = W * 0.52 - 0.02;
  for (const pair of [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]]){
    const rear = pair[1] < 0;
    const g = new THREE.Group();
    g.position.set(pair[0], WR, pair[1]);
    g.scale.setScalar(rear ? 1.10 : 0.96);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, WR * 0.72, 22), tireM);
    t.rotation.z = Math.PI / 2; t.castShadow = true; g.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(WR * 0.58, WR * 0.58, WR * 0.74, 20), hubM);
    h.rotation.z = Math.PI / 2; g.add(h);
    for (let i = 0; i < 5; i++){
      const s = new THREE.Mesh(new THREE.BoxGeometry(WR * 0.78, WR * 0.82, WR * 0.16), hubM);
      s.rotation.x = i * Math.PI * 2 / 5; g.add(s);
    }
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(WR * 0.32, WR * 0.32, WR * 0.80, 12), dark);
    disc.rotation.z = Math.PI / 2; g.add(disc);
    car.add(g); wheels.push(g);
    /* dark wheel well, inset, so the wheel sits in a recess */
    const well = new THREE.Mesh(new THREE.BoxGeometry(0.06, WR * 1.55, WR * 2.0), dark);
    well.position.set(pair[0] * 0.93, WR + 0.03, pair[1]); add(well);
    /* arch lip in body colour over the wheel */
    const lip = new THREE.Mesh(new THREE.TorusGeometry(WR * 1.10, WR * 0.085, 5, 14, Math.PI), paint);
    lip.rotation.y = Math.PI / 2;
    lip.position.set(pair[0] * 0.94, WR + 0.01, pair[1]);
    add(lip); paintParts.push(lip);
  }

  /* ---- colour breaks ---- */
  for (const sx of [-1, 1]){
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.085, L * 0.52), accent);
    stripe.position.set(sx * (W * 0.455), hp + 0.16, -L * 0.02);
    add(stripe); accParts.push(stripe);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, L * 0.44), dark);
    skirt.position.set(sx * (W * 0.44), hp + 0.02, 0); add(skirt);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), accent);
    mirror.position.set(sx * (W * 0.50), deck - 0.02, L * 0.115); add(mirror); accParts.push(mirror);
  }
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(W * 0.13, 0.025, L * 0.30), accent);
  hoodStripe.position.set(0, deck - 0.055, L * 0.27); add(hoodStripe); accParts.push(hoodStripe);

  /* ---- front end ---- */
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(W * 0.90, 0.13, 0.12), dark);
  bumper.position.set(0, hp + 0.08, L * 0.485); add(bumper);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.04, 0.24), dark);
  splitter.position.set(0, hp - 0.05, L * 0.44); add(splitter);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.11, 0.05), dark);
  grille.position.set(0, hp + 0.20, L * 0.492); add(grille);
  for (const sx of [-1, 1]){
    const ring = new THREE.Mesh(new THREE.BoxGeometry(W * 0.26, 0.15, 0.035), dark);
    ring.position.set(sx * W * 0.28, hp + 0.40, L * 0.474); add(ring);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.21, 0.11, 0.05), headM);
    hl.position.set(sx * W * 0.28, hp + 0.40, L * 0.487); add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.21, 0.075, 0.045), tailM);
    tl.position.set(sx * W * 0.28, hp + 0.40, -L * 0.515); add(tl);
  }

  /* ---- rear end: wing, diffuser, exhausts ---- */
  const wingH = (P.wingH === undefined ? 0.22 : P.wingH);
  const ww = W * (P.wingW === undefined ? 0.86 : P.wingW) * 0.80;
  const wy = deck + wingH + 0.22, wzz = -L * 0.46;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.045, L * 0.115), paint);
  wing.position.set(0, wy, wzz); wing.rotation.x = -0.14; add(wing); paintParts.push(wing);
  for (const sx of [-1, 1]){
    const ep2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, L * 0.16), dark);
    ep2.position.set(sx * ww * 0.50, wy + 0.02, wzz); ep2.rotation.x = -0.14; add(ep2);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.045, Math.max(0.10, wy - deck - 0.02), 0.06), dark);
    sp.position.set(sx * ww * 0.30, (wy + deck) / 2 - 0.02, wzz + 0.02); add(sp); paintParts.push(sp);
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.028, Math.max(0.11, wingH * 1.1), L * 0.13), accent);
    ep.position.set(sx * ww * 0.50, wy + 0.01, wzz); add(ep); accParts.push(ep);
  }
  // diffuser fins and twin exhausts under the rear
  for (let i = -1; i <= 1; i++){
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, L * 0.16), dark);
    fin.position.set(i * W * 0.26, hp - 0.02, -L * 0.46);
    fin.rotation.x = 0.18; add(fin);
  }
  for (const sx of [-1, 1]){
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.16, 10), chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx * W * 0.22, hp + 0.10, -L * 0.50);
    add(pipe);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 10), dark);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(sx * W * 0.22, hp + 0.10, -L * 0.545);
    add(tip);
  }

  // rear face: a recessed dark panel with the lights set into it
  {
    const inset = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, 0.26, 0.05), dark);
    inset.position.set(0, hp + 0.34, -L * 0.545);
    add(inset);
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), chrome);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, hp + 0.15, -L * 0.556);
    add(badge);
    // rear glass sloping into the deck
    const rglass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.02, L * 0.30), glass);
    rglass.position.set(0, deck + 0.26, -L * 0.27);
    rglass.rotation.x = -0.50;
    add(rglass);
  }

  /* rear light signature: a wide bar, a thin bar, or neon on the black car */
  if (P.bar === 'wide'){
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.74, 0.055, 0.05), tailM);
    bar.position.set(0, hp + 0.44, -L * 0.518); add(bar);
  } else if (P.bar === 'thin'){
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.50, 0.03, 0.05), tailM);
    bar.position.set(0, hp + 0.30, -L * 0.518); add(bar);
  } else if (P.bar === 'neon'){
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.05, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x8a5cff, emissive: 0x9d6bff, emissiveIntensity: 1.5, roughness: 0.3 }));
    bar.position.set(0, hp + 0.42, -L * 0.518); add(bar);
  }
  /* ducktail flush with the deck instead of a wing */
  if (P.duck){
    const dk = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.10, L * 0.17), paint);
    dk.position.set(0, deck + 0.05, -L * 0.40); dk.rotation.x = -0.24; add(dk); paintParts.push(dk);
  }
  /* buggy: spare wheel bolted to the tail */
  if (P.spare){
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(WR * 0.95, WR * 0.95, WR * 0.34, 16), tireM);
    sw.rotation.x = Math.PI / 2; sw.position.set(0, deck + 0.04, -L * 0.50); add(sw);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(WR * 0.44, WR * 0.44, WR * 0.36, 10), hubM);
    sh.rotation.x = Math.PI / 2; sh.position.set(0, deck + 0.04, -L * 0.50); add(sh);
  }
  const diff = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.12, 0.10), dark);
  diff.position.set(0, hp + 0.01, -L * 0.482); add(diff);
  for (const sx of [-1, 1]){
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), chrome);
    ex.rotation.x = Math.PI / 2; ex.position.set(sx * W * 0.17, hp + 0.01, -L * 0.505); add(ex);
  }

  car.traverse(o => { if (o.isMesh) o.castShadow = true; });
  car.userData.paint = paintParts;
  car.userData.accent = accParts;
  car.userData.neon = [];
}

/* soft contact shadow kept under the car (game.js moves it) */
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
