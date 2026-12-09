  LEVEL_LEN = theme.len;
  levelSeed = seed || ((Math.random()*1e9)|0);
  setSky(theme);
  clearWorld();
  buildPath(levelSeed);
  if (theme.key === 'office'){ ramps = []; pits = []; pinchZones = []; bumps = []; muds = []; } else buildFeatures(levelSeed);
  buildRoad();
  buildRoadLines();
  buildGround();
  buildGrass();
  if (theme.interior){
    buildInterior(levelSeed);
  } else {
    buildScenery();
    buildProps();
    buildClusters(levelSeed);
    buildCrowd(levelSeed);
    buildLamps(levelSeed);
    buildLandmarks(levelSeed);
    buildLampLights();
  }
  buildObstacles(levelSeed);
}
/* ---------- roadside dressing: crowd, lamps, clusters, landmarks ---------- */
let crowd = [], lampPosts = [], lampLights = [];

const SHIRTS = [0xe23b3b, 0x2f8f4a, 0x3b6fe2, 0xffcc33, 0xff7a2f, 0x8e44ad, 0xf06292, 0x20c4c4, 0xf7f3e3, 0x3a3f4d];
const SKINS = [0xf0c39a, 0xd9a066, 0xa8703f, 0x8d5524, 0xf7d7b5];
const HAIRS = [0x2b1a10, 0x6f452c, 0xffcc33, 0x1a1a22, 0x9c6b3c];

function person(p, yaw, sc, r){
  const shirt = SHIRTS[(r()*SHIRTS.length)|0], skin = SKINS[(r()*SKINS.length)|0], hair = HAIRS[(r()*HAIRS.length)|0];
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.3), mat(0x3a3646));
  legs.position.y = 0.31; g.add(legs);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 0.34), mat(shirt));
  body.position.y = 0.95; g.add(body);
  const arms = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.18), mat(shirt));
  arms.position.set(0, 1.12, 0); g.add(arms);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat(skin));
  head.position.y = 1.5; g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 6, 0, 6.28, 0, 1.3), mat(hair));
  cap.position.y = 1.55; g.add(cap);
  g.position.set(p.x, 0, p.z);
  g.rotation.y = yaw;
  g.scale.setScalar(sc);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  worldGroup.add(g);
  return g;
}

function buildCrowd(seed){
  crowd = [];
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 77);
  const step = theme.len > 700 ? 19 : 16;
  for (let s = 60; s < LEVEL_LEN - 40; s += step){
    for (const side of [-1, 1]){
      if (r() > 0.72) continue;
      const u = side * (roadHalfAt(s) + 2.6 + r() * 5.5);
      const p = worldAt(s + r() * step * 0.6, u, new THREE.Vector3());
      const yaw = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z) + (side > 0 ? -1.3 : 1.3) + (r() - 0.5) * 0.8;
      const g = person(p, yaw, 0.85 + r() * 0.4, r);
      crowd.push({ g, phase: r() * 6.28, amp: 0.06 + r() * 0.1 });
      if (r() < 0.3){
        const q = worldAt(s + r() * step * 0.6, u + side * (1.4 + r()), new THREE.Vector3());
        const g2 = person(q, yaw + (r() - 0.5), 0.8 + r() * 0.35, r);
        crowd.push({ g: g2, phase: r() * 6.28, amp: 0.05 + r() * 0.08 });
      }
    }
  }
}

function buildLamps(seed){
  lampPosts = [];
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 91);
  const step = 46;
  for (let s = 34; s < LEVEL_LEN - 20; s += step){
    const side = (Math.round(s / step) % 2) ? 1 : -1;
    const u = side * (roadHalfAt(s) + 2.0);
    const p = worldAt(s, u, new THREE.Vector3());
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.2, 8), mat(0x3a3646));
    post.position.set(p.x, 3.1, p.z); post.castShadow = true; worldGroup.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.16), mat(0x3a3646));
    arm.position.set(p.x - side * 0.7, 6.1, p.z);
    arm.rotation.y = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z);
    worldGroup.add(arm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({color:0xfff2b0}));
    bulb.position.set(p.x - side * 1.35, 5.95, p.z); worldGroup.add(bulb);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.5, 14), new THREE.MeshBasicMaterial({color:0xffe8a0, transparent:true, opacity:0.16, depthWrite:false}));
    halo.position.copy(bulb.position); worldGroup.add(halo);
    glowSprite(bulb.position.x, bulb.position.y, bulb.position.z, 2.8, worldGroup);
    lampPosts.push({ s, pos: new THREE.Vector3(p.x - side * 1.35, 5.9, p.z), halo });
  }
}

function buildLampLights(){
  for (const L of lampLights){ scene.remove(L); }
  lampLights = [];
  const n = theme.interior ? 4 : 3;
  for (let i = 0; i < n; i++){
    const L = theme.interior ? new THREE.PointLight(0xffe3b8, 0, 95, 1.5) : new THREE.PointLight(0xffdca0, 0, 26, 1.6);
    scene.add(L);
    lampLights.push(L);
  }
}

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

/* ---- the desk itself, and the room it sits in ---- */
function buildInterior(seed){
  lampPosts = [];
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed + 907);
  const mid = pts[(pts.length / 2) | 0];

  // desk edge: a visible lip and a drop to the carpet
  for (let s = 0; s < LEVEL_LEN; s += 8){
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
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2200, 3400), mat(0x3a4152));
  floor.rotateX(-Math.PI / 2); floor.position.set(mid.x, -42, mid.z);
  worldGroup.add(floor);

  // ---- the room: continuous wall ribbon each side, shelf underside overhead ----
  const WALL_U = 52, WALL_LO = -42, WALL_HI = 78, CEIL_Y = 76;
  for (const side of [-1, 1]){
    const pos = [], uv = [], idx = [];
    for (let k = 0; k < pts.length; k++){
      const sAt = k * STEP, w = worldAt(sAt, side * WALL_U, new THREE.Vector3());
      pos.push(w.x, WALL_LO, w.z, w.x, WALL_HI, w.z);
      uv.push(sAt / 26, 0, sAt / 26, 1);
    }
    for (let k = 0; k < pts.length - 1; k++){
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
    for (let k = 0; k < pts.length; k++){
      const sAt = k * STEP;
      const l = worldAt(sAt, -56, new THREE.Vector3()), rr = worldAt(sAt, 56, new THREE.Vector3());
      pos.push(l.x, CEIL_Y, l.z, rr.x, CEIL_Y, rr.z);
      uv.push(0, sAt / 26, 1, sAt / 26);
    }
    for (let k = 0; k < pts.length - 1; k++){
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
      for (let k = 0; k < pts.length; k++){
        const sAt = k * STEP;
        const e = worldAt(sAt, side * 19, new THREE.Vector3());
        bp.push(e.x, CEIL_Y, e.z, e.x, CEIL_Y - 1.5, e.z);
        buv.push(sAt / 30, 0, sAt / 30, 1);
      }
      for (let k = 0; k < pts.length - 1; k++){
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
  for (let sAt = 70; sAt < LEVEL_LEN - 60; sAt += 128){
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
  for (let sAt = 120; sAt < LEVEL_LEN - 40; sAt += 140){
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
  for (let sAt = 55; sAt < LEVEL_LEN - 60; sAt += 96){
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

  // ---- landmarks big enough to read at speed, alternating sides ----
  const LANDMARKS = [propDeskLamp, propMonitor, propChair, propBookcase, propKeyboard,
                     propDeskLamp, propBookStack, propPlantDesk, propLaptop, propMug,
                     propBin, propPencilCup, propStapler, propPhone, propStickyNotes, propPaperStack];
  let k = 0;
  for (let s = 38; s < LEVEL_LEN - 40; s += 46){
    const side = (k % 2) ? 1 : -1;
    const u = side * (10.5 + r() * 2.5);
    const sUse = s + r() * 8;
    const p = worldAt(sUse, u, new THREE.Vector3());
    const fn = LANDMARKS[k % LANDMARKS.length];
    const sc = 2.4 + r() * 0.9;
    const tgu = pathAt(sUse).tg;
    const face = faceRoad(side, tgu);
    const h = fn(p, sc, r, face) || 6;
    if (fn === propDeskLamp) lampPosts.push({ s: sUse, pos: new THREE.Vector3(p.x, h * 0.94, p.z) });
    k++;
  }
  const SMALL = [propClip, propStickyNotes, propPaperStack, propMouse, propEraserBig];
  let m = 0;
  for (let s = 24; s < LEVEL_LEN - 20; s += 23){
    const side = (m % 2) ? 1 : -1;
    const u = side * (6.4 + r() * 2.2);
    const p = worldAt(s + r() * 9, u, new THREE.Vector3());
    SMALL[m % SMALL.length](p, 1.1 + r() * 0.7, r);
    m++;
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
  lampPosts.sort((a, b) => a.s - b.s);
  buildLampLights();
}
function worldPadAdd(m){ worldGroup.add(m); }

const OFFICE_THEME = {
  key: 'office', label: 'المكتب العملاق', labelEn: 'The Giant Desk', emoji: '', len: 1400,
  interior: true,
  sky: ['#b3a184', '#c2b092', '#cdbb9c', '#c6b494'], fog: 0xc6b494, fogNear: 105, fogFar: 330,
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
    const u = (r() < 0.5 ? -1 : 1) * (0.9 + r() * (hw - 2.2));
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

  const N = 12, first = 170, last = Math.max(first + 240, LEVEL_LEN - 70);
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
    pc.u = pc.side * (hw + 6) - pc.side * cycle * (hw * 2 + 12);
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
const car = new THREE.Group();
const wheels = [];
let driverHead = null;
let wheelSpinDir = 1, wheelR = 0.52;
let carBlob = null;

function buildCar(){
  for (let i = car.children.length - 1; i >= 0; i--) car.remove(car.children[i]);
  wheels.length = 0; driverHead = null; wheelSpinDir = 1; wheelR = 0.52;
  const key = (typeof CAR !== 'undefined' && CAR && CAR.model) ? CAR.model : 'c_racer';
  if (hasModel(key)) buildModelCar(key); else buildPrimitiveCar();
  if (!car.parent) scene.add(car);
  if (!carBlob) carBlob = contactBlob(0, 0.08, 0, 1.75, scene, 0.8);
}

/* the garage cars are real modelled toy racers (Kenney CC0) */
function buildModelCar(key){
  const m = KM[key];
  const g = m.root.clone(true);
  const s = 3.05 / (m.size.z || 1);
  g.scale.setScalar(s);
  g.rotation.y = Math.PI;            // the kit's cars are modelled facing -Z
  car.add(g);
  g.traverse(o => { if (o.isMesh && /wheel/i.test(o.name)) wheels.push(o); });
  wheelSpinDir = -1;
  wheelR = 0.125 * s;
  car.userData.modelKey = key;
  car.userData.paint = []; car.userData.accent = []; car.userData.neon = [];
}

function buildPrimitiveCar(){
  const bodyM = mat(0xff7a2f), body2 = mat(0xe04f18), darkM = mat(0x2a2634), glassM = mat(0x9fe0ff),
        tireM = mat(0x15131c), hubM = mat(0xdfe6ea), chromeM = mat(0xb9c3cc),
        headM = new THREE.MeshBasicMaterial({color:0xfff6c4}), tailM = new THREE.MeshBasicMaterial({color:0xff3b3b});
  const box = (w,h,d,m,x,y,z,ry) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), m); b.position.set(x,y,z); if (ry) b.rotation.y = ry; car.add(b); return b; };

  // floor pan + main body
  box(1.62, 0.16, 3.05, darkM, 0, 0.42, 0);
  box(1.76, 0.46, 2.5, bodyM, 0, 0.72, 0);
  box(1.62, 0.26, 0.74, body2, 0, 0.9, 1.3);
  box(1.62, 0.24, 0.62, body2, 0, 0.9, -1.24);
  // side fenders
  box(0.34, 0.42, 1.9, body2, 0.9, 0.6, 0.05);
  box(0.34, 0.42, 1.9, body2, -0.9, 0.6, 0.05);
  // side numbers / stripe
  box(0.09, 0.1, 2.3, mat(0xffd166), 0.89, 0.86, 0);
  box(0.09, 0.1, 2.3, mat(0xffd166), -0.89, 0.86, 0);
  // cockpit
  box(1.28, 0.46, 1.16, darkM, 0, 1.14, -0.08);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 0.08), glassM);
  wind.position.set(0, 1.3, 0.46); wind.rotation.x = -0.4; car.add(wind);
  box(1.3, 0.1, 0.12, chromeM, 0, 1.4, -0.62); // roll bar
  // driver
  box(0.6, 0.5, 0.36, mat(0x2f8f4a), 0, 1.38, -0.16);
  box(0.16, 0.3, 0.16, mat(0xf0c39a), 0.36, 1.3, 0.05, 0.3);
  box(0.16, 0.3, 0.16, mat(0xf0c39a), -0.36, 1.3, 0.05, -0.3);
  driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), mat(0xf0c39a));
  driverHead.position.set(0, 1.78, -0.14); car.add(driverHead);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, 6.28, 0, 1.45), mat(0x2f8f4a));
  cap.position.set(0, 1.82, -0.14); car.add(cap);
  box(0.44, 0.07, 0.28, mat(0x26733c), 0, 1.76, 0.12);
  // rear wing
  box(1.78, 0.09, 0.44, bodyM, 0, 1.56, -1.44);
  box(0.1, 0.36, 0.5, darkM, 0.86, 1.44, -1.44);
  box(0.1, 0.36, 0.5, darkM, -0.86, 1.44, -1.44);
  box(0.1, 0.3, 0.1, darkM, 0.5, 1.36, -1.4);
  box(0.1, 0.3, 0.1, darkM, -0.5, 1.36, -1.4);
  // lights
  for (const sx of [-0.58, 0.58]){
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), tailM);
    tl.position.set(sx, 0.82, -1.56); car.add(tl);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), headM);
    hl.position.set(sx, 0.88, 1.66); car.add(hl);
  }
  box(1.7, 0.14, 0.14, chromeM, 0, 0.62, -1.58); // rear bumper
  // hood roundel
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 18), mat(0xf7f3e3));
  disc.position.set(0, 1.04, 1.22); car.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 20), mat(0x2a2634));
  ring.rotation.x = Math.PI / 2; ring.position.set(0, 1.05, 1.22); car.add(ring);
  // antenna
  box(0.05, 1.35, 0.05, darkM, -0.7, 1.95, -1.3);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), tailM);
  tip.position.set(-0.7, 2.62, -1.3); car.add(tip);
  // wheels
  const wg = new THREE.CylinderGeometry(0.57, 0.57, 0.42, 16);
  for (const [x, z] of [[-0.95, 1.02], [0.95, 1.02], [-0.95, -1.02], [0.95, -1.02]]){
    const w = new THREE.Mesh(wg, tireM);
    w.rotation.z = Math.PI / 2; w.position.set(x, 0.57, z);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 12), hubM);
    hub.rotation.z = Math.PI / 2; hub.position.set(x, 0.57, z);
    car.add(w); car.add(hub);
    wheels.push(w);
  }
  car.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // parts the garage can repaint
  car.userData.paint = car.children.filter(m => m.material && m.material.color && [0xff7a2f, 0xe04f18].includes(m.material.color.getHex()));
  car.userData.accent = car.children.filter(m => m.material && m.material.color && m.material.color.getHex() === 0xffd166);
  car.userData.neon = car.children.filter(m => m.material && m.material.color && m.material.color.getHex() === 0xff3b3b);
  car.userData.modelKey = 'primitive';
}
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 16), new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.25}));
shadow.rotation.x = -Math.PI/2; shadow.position.y = 0.06; scene.add(shadow);
/* ---------- sound: everything synthesised in the browser, no audio files ---------- */
let AC = null, master = null, comp = null, musicBus = null, sfxBus = null, engBus = null, muted = false;
let eng = null, mus = null, noiseBuf = null;

function audioInit(){
  if (AC){ if (AC.state === 'suspended') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try { AC = new C(); } catch(e){ AC = null; return; }
  comp = AC.createDynamicsCompressor();
  comp.threshold.value = -15; comp.knee.value = 14; comp.ratio.value = 4.5;
  comp.attack.value = 0.004; comp.release.value = 0.16;
  comp.connect(AC.destination);
  master = AC.createGain(); master.gain.value = muted ? 0 : 1; master.connect(comp);
  musicBus = AC.createGain(); musicBus.gain.value = 0.0001; musicBus.connect(master);
  sfxBus = AC.createGain(); sfxBus.gain.value = 0.95; sfxBus.connect(master);
  engBus = AC.createGain(); engBus.gain.value = 1.0; engBus.connect(master);
  // one noise buffer for every percussive sound
  const n = AC.sampleRate * 1.2 | 0;
  noiseBuf = AC.createBuffer(1, n, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  musicStart();
}
function setMute(m){
  muted = !!m;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 1, AC.currentTime, 0.05);
}
function aNow(){ return AC ? AC.currentTime : 0; }

/* ---- small helpers ---- */
function env(g, t, peak, atk, dec){
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dec);
}
function noiseSrc(t, dur, rate){
  const s = AC.createBufferSource();
  s.buffer = noiseBuf;
  s.playbackRate.value = rate || 1;
  s.loop = true;
  s.start(t, Math.random() * 0.9);
  s.stop(t + dur + 0.02);
  return s;
}
function noiseHit(t, dur, vol, freq, q, type, rate){
  const s = noiseSrc(t, dur, rate);
  const f = AC.createBiquadFilter(); f.type = type || 'bandpass';
  f.frequency.setValueAtTime(freq, t); f.Q.value = q || 1;
  const g = AC.createGain(); env(g, t, vol, 0.003, dur);
  s.connect(f); f.connect(g); g.connect(sfxBus);
  return f;
}
function tone(f, dur, type, vol, f2, when){
  if (!AC) return;
  const t0 = aNow() + (when || 0);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  env(g, t0, vol || 0.18, 0.006, dur);
  o.connect(g); g.connect(sfxBus);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
function noiseBurst(dur, vol, freq, q, when){
  if (!AC) return;
  noiseHit(aNow() + (when || 0), dur, vol || 0.22, freq || 900, q || 0.9);
}

/* ================= ENGINE ================= */
function engineStart(){
  if (!AC || eng) return;
  const t = AC.currentTime;
  const o1 = AC.createOscillator(); o1.type = 'sawtooth';
  const o2 = AC.createOscillator(); o2.type = 'square';
  const o3 = AC.createOscillator(); o3.type = 'sawtooth';
  const sub = AC.createOscillator(); sub.type = 'sine';
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 7;
  const grit = AC.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++){ const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.6); }
  grit.curve = curve;
  const g = AC.createGain(); g.gain.value = 0.0001;
  const trem = AC.createGain(); trem.gain.value = 1;
  const lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 11;
  const lfoG = AC.createGain(); lfoG.gain.value = 0.14;
  lfo.connect(lfoG); lfoG.connect(trem.gain);
  o1.frequency.value = 60; o2.frequency.value = 30; o3.frequency.value = 61; sub.frequency.value = 15;
  o1.connect(lp); o2.connect(lp); o3.connect(lp); lp.connect(grit); grit.connect(trem);
  sub.connect(trem);
  trem.connect(g); g.connect(engBus);
  o1.start(t); o2.start(t); o3.start(t); sub.start(t); lfo.start(t);
  eng = { o1, o2, o3, sub, lp, g, lfo, boost: 0 };
  g.gain.setTargetAtTime(0.11, t, 0.2);
}
function engineUpdate(v){
  if (!eng || !AC) return;
  const t = AC.currentTime;
  const b = eng.boost;
  const sp = Math.max(0, v);
  const f = (46 + sp * 4.6) * (1 + b * 0.45);
  eng.o1.frequency.setTargetAtTime(f, t, 0.07);
