const cv = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas:cv, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMappingExposure = 1.06;
const scene = new THREE.Scene();
const skyCv = document.createElement('canvas'); skyCv.width = 4; skyCv.height = 256;
const skyTex = new THREE.CanvasTexture(skyCv);
skyTex.colorSpace = THREE.SRGBColorSpace;
scene.background = skyTex;
scene.fog = new THREE.Fog(0xa8dcf3, 95, 340);
const camera = new THREE.PerspectiveCamera(64, 1, 0.1, 420);
const SUN_DIR = new THREE.Vector3(-40, 70, -30).normalize();
const sunGlow = new THREE.Mesh(new THREE.CircleGeometry(78, 28), new THREE.MeshBasicMaterial({color:0xffe8a0, transparent:true, opacity:0.18, depthWrite:false}));
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(26, 26), new THREE.MeshBasicMaterial({color:0xfff2b0, transparent:true, opacity:0.85, depthWrite:false}));
sunGlow.renderOrder = -2; sunDisc.renderOrder = -1;
scene.add(sunGlow); scene.add(sunDisc);

const hemi = new THREE.HemisphereLight(0xffffff, 0x5d7a3a, 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3c9, 1.18);
sun.position.set(-40, 70, -30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 3;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 190;
sun.shadow.camera.left = -34; sun.shadow.camera.right = 34;
sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -22;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.06;
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
scene.add(sun.target);
const amb = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(amb);
// a soft fill from the opposite side so the wall away from the windows is not a black slab
const fill = new THREE.DirectionalLight(0xffe6c8, 0.5);
fill.position.set(-55, 40, -30);
scene.add(fill); scene.add(fill.target);

function setSky(t){
  // no fog indoors: the room is enclosed, and fog was hazing the far end of the desk
  scene.fog = t.interior ? null : (scene.fog || new THREE.Fog(0xa8dcf3, 95, 340));
  const g2 = skyCv.getContext('2d');
  const grd = g2.createLinearGradient(0,0,0,256);
  grd.addColorStop(0, t.sky[0]); grd.addColorStop(0.45, t.sky[1]);
  grd.addColorStop(0.72, t.sky[2]); grd.addColorStop(1, t.sky[3]);
  g2.fillStyle = grd; g2.fillRect(0,0,4,256);
  skyTex.needsUpdate = true;
  if (scene.fog){ scene.fog.color.setHex(t.fog); scene.fog.near = t.fogNear; scene.fog.far = t.fogFar; }
  sun.color.setHex(t.sun); sun.intensity = t.sunI;
  amb.intensity = t.amb;
  hemi.intensity = t.hemi || 1.0;
  hemi.color.setHex(t.hemiSky || 0xffffff);
  hemi.groundColor.setHex(t.hemiGround || 0x5d7a3a);
  sunDisc.material.color.setHex(t.sun); sunGlow.material.color.setHex(t.sun);
}

const ROAD_HALF = 4.2;
let LEVEL_LEN = 420;
const STEP = 4;
const rnd = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(12345);

function makeTex(draw, size){
  const c = document.createElement('canvas'); c.width = c.height = size || 256;
  const g = c.getContext('2d'); draw(g, size || 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const mat = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:0.62, metalness:0.02}, extra||{}));
/* glossy plastic / painted metal */
const matM = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:0.32, metalness:0.55}, extra||{}));
/* glass: see-through, smooth, slight tint */
const matG = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:0.06, metalness:0.1, transparent:true, opacity:0.32, depthWrite:false}, extra||{}));
/* soft contact shadow blob */
let _blobTex = null;
function blobTex(){
  if (_blobTex) return _blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64,64,0,64,64,64);
  grd.addColorStop(0,'rgba(0,0,0,0.62)'); grd.addColorStop(0.42,'rgba(0,0,0,0.34)');
  grd.addColorStop(0.75,'rgba(0,0,0,0.10)'); grd.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0,0,128,128);
  _blobTex = new THREE.CanvasTexture(c); return _blobTex;
}
function contactBlob(x,y,z,r,parent,op){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r*2, r*2),
    new THREE.MeshBasicMaterial({map:blobTex(), transparent:true, depthWrite:false, opacity:op===undefined?0.9:op}));
  m.rotation.x = -Math.PI/2; m.position.set(x,y,z); m.renderOrder = 2;
  (parent||worldGroup).add(m); return m;
}
/* additive glow sprite for lamp bulbs */
let _glowTex = null;
function glowTex(){
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64,64,0,64,64,64);
  grd.addColorStop(0,'rgba(255,238,190,0.95)'); grd.addColorStop(0.25,'rgba(255,226,160,0.45)');
  grd.addColorStop(0.6,'rgba(255,214,140,0.12)'); grd.addColorStop(1,'rgba(255,210,130,0)');
  g.fillStyle = grd; g.fillRect(0,0,128,128);
  _glowTex = new THREE.CanvasTexture(c); return _glowTex;
}
function glowSprite(x,y,z,size,parent){
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(), color:0xffffff, transparent:true, opacity:0.55, blending:THREE.AdditiveBlending, depthWrite:false}));
  sp.position.set(x,y,z); sp.scale.set(size,size,1); (parent||worldGroup).add(sp); return sp;
}
const box = (w,h,d,c) => new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(c));
const cyl = (rt,rb,h,seg,c) => new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12), mat(c));
const sph = (r,c,seg) => new THREE.Mesh(new THREE.SphereGeometry(r,seg||14,(seg||14)/2|0), mat(c));

/* ---------- path ---------- */
let pts = [], tangents = [];
function buildPath(seed){
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed);
  pts = []; tangents = [];
  const n = Math.ceil(LEVEL_LEN/STEP)+3;
  const a1 = 0.0105 + r()*0.004, a2 = 0.0030 + r()*0.0018, p1 = r()*6.28, p2 = r()*6.28;
  let x = 0, z = 0;
  for (let i=0;i<n;i++){
    const s = i*STEP;
    const ang = Math.sin(s*a1+p1)*1.18 + Math.sin(s*a2+p2)*0.74;
    x += Math.sin(ang)*STEP; z -= Math.cos(ang)*STEP;
    pts.push(new THREE.Vector3(x, 0, z));
  }
  for (let i=0;i<n;i++){
    const a = pts[Math.max(0,i-1)], b = pts[Math.min(n-1,i+1)];
    tangents.push(new THREE.Vector3().subVectors(b,a).normalize());
  }
}
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
function pathAt(s){
  const f = Math.max(0, Math.min(pts.length-2.001, s/STEP));
  const i = f|0, t = f-i;
  const p = _v1.copy(pts[i]).lerp(pts[i+1], t);
  const tg = _v2.copy(tangents[i]).lerp(tangents[i+1], t).normalize();
  return {p, tg};
}
function worldAt(s, u, out){
  const {p, tg} = pathAt(s);
  const px = -tg.z, pz = tg.x;
  out = out || new THREE.Vector3();
  return out.set(p.x + px*u, dipAt(s), p.z + pz*u);
}

/* ---------- world group ---------- */
let worldGroup = new THREE.Group();
scene.add(worldGroup);
function clearWorld(){
  worldGroup.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); });
  scene.remove(worldGroup);
  worldGroup = new THREE.Group();
  scene.add(worldGroup);
}

/* ---------- shared prop geometry ---------- */
const propGeos = {
  cone: new THREE.ConeGeometry(1,1,7),
  box: new THREE.BoxGeometry(1,1,1),
  sphere: new THREE.SphereGeometry(1,10,7),
  cyl: new THREE.CylinderGeometry(1,1,1,10)
};
function addMesh(geo, m, sx, sy, sz, x, y, z, ry){
  const o = new THREE.Mesh(geo, m);
  o.scale.set(sx, sy, sz);
  o.position.set(x, y, z);
  if (ry) o.rotation.y = ry;
  o.castShadow = true; o.receiveShadow = true;
  worldGroup.add(o);
  return o;
}
/* ---------- Kenney CC0 models: unpack, prepare, place ---------- */
/* Assets are packed gzip+base64 in assets.js, so the game stays one file with no extra requests. */
const KM = {};
let KM_READY = false;
let GLTFLoaderCls = null;

async function unpackGz(b64){
  const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const st = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(st).arrayBuffer();
}

function prepModel(scene){
  scene.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(scene);
  const size = bb.getSize(new THREE.Vector3());
  const c = bb.getCenter(new THREE.Vector3());
  scene.position.set(-c.x, -bb.min.y, -c.z);
  const root = new THREE.Group();
  root.add(scene);
  root.traverse(o => {
    if (!o.isMesh) return;
    o.userData.keep = true;
    o.castShadow = true; o.receiveShadow = true;
    const m = o.material;
    if (m && m.isMeshStandardMaterial){
      m.metalness = 0;
      m.roughness = Math.max(0.45, m.roughness || 0.7);
      m.side = THREE.FrontSide;
    }
  });
  return { root, size };
}

async function loadModels(){
  try {
    if (typeof DecompressionStream === 'undefined' || typeof atob === 'undefined') return;
    if (!GLTFLoaderCls){
      const src = new TextDecoder().decode(await unpackGz(GLTF_SRC_GZ));
      GLTFLoaderCls = new Function('THREE', src)(THREE);
    }
    const loader = new GLTFLoaderCls();
    const cm = 'data:image/png;base64,' + COLORMAP_B64;
    loader.manager.setURLModifier(u => (/colormap/i.test(u) ? cm : u));
    const keys = Object.keys(ASSET_GZ);
    for (const k of keys){
      try {
        const bin = await unpackGz(ASSET_GZ[k]);
        const gl = await new Promise((res, rej) => loader.parse(bin, '', res, rej));
        KM[k] = prepModel(gl.scene);
      } catch(e){ /* this prop falls back to its primitive build */ }
    }
    KM_READY = Object.keys(KM).length > 0;
  } catch(e){ KM_READY = false; }
}

function hasModel(k){ return !!KM[k]; }

/* Place a model with its base on y, scaled so one axis measures `target`. */
function putModel(k, x, y, z, target, ry, axis){
  const m = KM[k]; if (!m) return null;
  const g = m.root.clone(true);
  const dim = m.size[axis || 'y'] || 1;
  const s = target ? target / dim : 1;
  g.scale.setScalar(s);
  g.position.set(x, y, z);
  g.rotation.y = ry || 0;
  worldGroup.add(g);
  g.userData.model = k;
  const foot = Math.max(m.size.x || 1, m.size.z || 1) * s * 0.62;
  if (foot > 0.5 && foot < 26) contactBlob(x, y + 0.045, z, foot, worldGroup, 0.55);
  return g;
}
/* yaw that turns a prop's +Z face toward the road */
function faceRoad(side, tg){ return Math.atan2(side * tg.z, -side * tg.x); }
/* ================= drawn UI icons: no emoji, no system-font dependency ================= */
const ICON = {
  coin: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="#ffcf3f" stroke="#c8890f" stroke-width="2"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="#c8890f" stroke-width="2"/></svg>',
  star: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.7 6.1 20.8l1.2-6.6L2.5 9.6l6.6-.9z" fill="#ffd166" stroke="#b8860b" stroke-width="1.3"/></svg>',
  starOff: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.7 6.1 20.8l1.2-6.6L2.5 9.6l6.6-.9z" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.4)" stroke-width="1.3"/></svg>',
  wrench: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.6 3.2a5.6 5.6 0 00-5.2 7.6L3.6 17.6l2.8 2.8 6.8-6.8a5.6 5.6 0 007.6-5.2l-3.4 3.4-2.9-2.9z" fill="#dfe6ea" stroke="#8b96a3" stroke-width="1.2"/></svg>',
  car: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14.4l1.7-4.6A2 2 0 016.6 8.4h10.8a2 2 0 011.9 1.4L21 14.4V19h-3.2v-2H6.2v2H3z" fill="#9fd6ff" stroke="#3b6fa0" stroke-width="1.3"/><circle cx="7.2" cy="15" r="1.5" fill="#2b2f3a"/><circle cx="16.8" cy="15" r="1.5" fill="#2b2f3a"/></svg>',
  trophy: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 3h9.2v4.2a4.6 4.6 0 01-9.2 0z" fill="#ffd166" stroke="#b8860b" stroke-width="1.3"/><path d="M7.4 4.2H4.2v1.9a3 3 0 003 3M16.6 4.2h3.2v1.9a3 3 0 01-3 3" fill="none" stroke="#b8860b" stroke-width="1.5"/><path d="M11.2 12h1.6v5.4h-1.6z" fill="#b8860b"/><path d="M7.6 19.6h8.8V22H7.6z" fill="#b8860b"/></svg>',
  flag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.4v19.2" stroke="#dfe6ea" stroke-width="2"/><path d="M7 3.4h11l-2.6 4L18 11.4H7z" fill="#ff5c5c" stroke="#c23b3b" stroke-width="1"/></svg>',
  boom: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.2L20 6l-3.4 5.2L23 13l-6.6 1.4L18 21l-6-3.4L10 23l-1.6-6.6L2 17l4.6-4.4L3 7l6.4.8z" fill="#ff8a3d" stroke="#c1541a" stroke-width="1.1"/></svg>',
  stop: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3.4" fill="#e23b3b" stroke="#a02323" stroke-width="1.3"/><rect x="9" y="9" width="6" height="6" rx="1" fill="#fff" opacity=".85"/></svg>',
  hole: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13.4" rx="9" ry="6.2" fill="#14141c"/><ellipse cx="12" cy="11.6" rx="9" ry="6.2" fill="#3a4152" stroke="#8b96a3" stroke-width="1.2"/></svg>',
  lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.4" fill="#8b96a3"/><path d="M8 10V7.6a4 4 0 018 0V10" fill="none" stroke="#8b96a3" stroke-width="2"/></svg>',
  spd: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l3 6 6 1.4-4.4 4.2 1 6.2L12 17.6 6.4 20.8l1-6.2L3 10.4 9 9z" fill="#ffd166" stroke="#b8860b" stroke-width="1.1"/></svg>',
  accel: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.4 2L5 13.4h5.2L9.4 22 19 10.2h-5.4z" fill="#ffd166" stroke="#b8860b" stroke-width="1.1"/></svg>',
  ctl: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="#dfe6ea" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#ff8a3d" stroke="#c1541a" stroke-width="1"/></svg>',
  boost: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4c2.6 4 5.4 6.6 5.4 10.4A5.4 5.4 0 016.6 12.8C6.6 9 9.4 6.4 12 2.4z" fill="#ff7a2f" stroke="#c1541a" stroke-width="1.2"/><path d="M12 10.6c1.2 1.8 2.2 2.8 2.2 4.2a2.2 2.2 0 11-4.4 0c0-1.4 1-2.4 2.2-4.2z" fill="#ffd166"/></svg>',
  sndOn: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4h3.2L12 5.4v13.2L7.2 14.6H4z" fill="#fff"/><path d="M15.2 8.6a5 5 0 010 6.8M17.6 6.2a8.4 8.4 0 010 11.6" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
  sndOff: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4h3.2L12 5.4v13.2L7.2 14.6H4z" fill="#fff"/><path d="M15.4 9.6l5 4.8M20.4 9.6l-5 4.8" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
  menu: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="#fff" stroke-width="2.2"/></svg>',
  pause: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.4" y="5" width="4" height="14" rx="1.4" fill="#fff"/><rect x="13.6" y="5" width="4" height="14" rx="1.4" fill="#fff"/></svg>'
};
/* ---------- world: themes, textures, props, obstacles ---------- */
const TEX = {};
function makeBump(draw, size){
  const c = document.createElement('canvas'); c.width = c.height = size || 256;
  const g = c.getContext('2d'); draw(g, size || 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function texFrom(name, draw){
  if (TEX[name]) return TEX[name];
  const t = makeTex(draw, 256);
  TEX[name] = t; return t;
}
function grassTexFn(g,n){
  g.fillStyle = '#6cae3c'; g.fillRect(0,0,n,n);
  for (let i=0;i<3200;i++){
    g.fillStyle = ['#61a236','#79bd48','#5a9631','#84c755'][(Math.random()*4)|0];
    g.globalAlpha = 0.3 + Math.random()*0.5;
    g.fillRect(Math.random()*n, Math.random()*n, 2+Math.random()*4, 2+Math.random()*4);
  }
  g.globalAlpha = 1;
}
function dirtTexFn(g,n){
  g.fillStyle = '#c8a06b'; g.fillRect(0,0,n,n);
  for (let i=0;i<2600;i++){
    g.fillStyle = ['#b78f5c','#d6b183','#a97f4e','#e0bd92'][(Math.random()*4)|0];
    g.globalAlpha = 0.25 + Math.random()*0.5;
    g.beginPath(); g.arc(Math.random()*n, Math.random()*n, 1+Math.random()*3, 0, 6.28); g.fill();
  }
  g.globalAlpha = 1;
}
function woodTexFn(g,n){
  g.fillStyle = '#b07f47'; g.fillRect(0,0,n,n);
  for (let i=0;i<60;i++){
    g.strokeStyle = ['#9a6b38','#c08e55','#8a5c2e'][(Math.random()*3)|0];
    g.globalAlpha = 0.35; g.lineWidth = 1+Math.random()*3;
    const y = Math.random()*n;
    g.beginPath(); g.moveTo(0,y); g.bezierCurveTo(n*0.3,y+8,n*0.7,y-8,n,y); g.stroke();
  }
  g.globalAlpha = 1;
}
function concreteTexFn(g,n){
  g.fillStyle = '#b9b9b4'; g.fillRect(0,0,n,n);
  for (let i=0;i<2400;i++){
    g.fillStyle = ['#a8a8a3','#c9c9c4','#9e9e99'][(Math.random()*3)|0];
    g.globalAlpha = 0.3; g.fillRect(Math.random()*n, Math.random()*n, 2, 2);
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#a0a09b'; g.lineWidth = 2;
  for (let i=0;i<=n;i+=64){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,n); g.moveTo(0,i); g.lineTo(n,i); g.stroke(); }
}
function strawTexFn(g,n){
  g.fillStyle = '#d9b25f'; g.fillRect(0,0,n,n);
  for (let i=0;i<1800;i++){
    g.strokeStyle = ['#c99f45','#e8c877','#b98d35'][(Math.random()*3)|0];
    g.globalAlpha = 0.5; g.lineWidth = 1+Math.random()*2;
    const x = Math.random()*n, y = Math.random()*n, a = Math.random()*3.14;
    g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*12, y+Math.sin(a)*12); g.stroke();
  }
  g.globalAlpha = 1;
}
function mossTexFn(g,n){
  g.fillStyle = '#4c7a35'; g.fillRect(0,0,n,n);
  for (let i=0;i<3000;i++){
    g.fillStyle = ['#3f6a2c','#5c8f3f','#365c26','#6ba04a'][(Math.random()*4)|0];
    g.globalAlpha = 0.35 + Math.random()*0.4;
    g.beginPath(); g.arc(Math.random()*n, Math.random()*n, 1+Math.random()*4, 0, 6.28); g.fill();
  }
  g.globalAlpha = 1;
}

/* ---------- obstacle kinds ---------- */
function gCan(){ const g=new THREE.Group(); const b=cyl(1,1,2.4,12,0xdde3e8); b.position.y=1.2; g.add(b); const r2=cyl(1.02,1.02,0.7,12,0xe94b5a); r2.position.y=1.2; g.add(r2); return g; }
function gBlock(){ const g=new THREE.Group(); const b=box(4.6,2.2,3.4,0xa9773f); b.position.y=1.1; g.add(b); const t=box(4.8,0.4,3.6,0x8a5c2e); t.position.y=2.2; g.add(t); return g; }
function gBucket(){ const g=new THREE.Group(); const b=cyl(1.25,1.05,2.6,14,0x3d7fd6); b.position.y=1.3; g.add(b); const h=new THREE.Mesh(new THREE.TorusGeometry(1.2,0.14,6,14), mat(0x2b5fa8)); h.position.y=2.7; h.rotation.x=Math.PI/2; g.add(h); return g; }
function gPine(){ const g=new THREE.Group(); for(let i=0;i<4;i++){ const s=sph(1.15-i*0.16,0x7a4a22,9); s.position.y=0.9+i*0.75; s.scale.y=0.85; g.add(s);} return g; }
function gHose(){ const g=new THREE.Group(); const t=new THREE.Mesh(new THREE.TorusGeometry(1.7,0.45,7,16), mat(0x2f8f4a)); t.position.y=0.5; t.rotation.x=Math.PI/2; g.add(t); const t2=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.4,7,14), mat(0x39a85a)); t2.position.y=1.1; t2.rotation.x=Math.PI/2; g.add(t2); return g; }
function gHay(){ const g=new THREE.Group(); const b=box(4.2,2.6,3.2,0xd9b25f); b.position.y=1.3; g.add(b); for(let i=0;i<3;i++){ const s=box(4.3,0.16,3.3,0xc49a45); s.position.y=0.6+i*0.8; g.add(s);} return g; }
function gNest(){ const g=new THREE.Group(); const b=box(3.2,2.4,2.4,0x9c6b3c); b.position.y=1.2; g.add(b); const hole=cyl(0.85,0.85,0.3,14,0x2b1a10); hole.rotation.x=Math.PI/2; hole.position.set(0,1.5,1.25); g.add(hole); return g; }
function gEgg(){ const g=new THREE.Group(); const e=sph(0.85,0xf7f3e3,12); e.scale.set(1,1.25,1); e.position.y=0.95; g.add(e); return g; }
function gFeeder(){ const g=new THREE.Group(); const b=cyl(1.5,1.2,2.2,14,0x4f7ee8); b.position.y=1.1; g.add(b); const c=new THREE.Mesh(new THREE.ConeGeometry(1.7,1.2,14), mat(0x3a63c9)); c.position.y=2.7; g.add(c); return g; }
function gTrough(){ const g=new THREE.Group(); const b=box(4.6,1.4,2.2,0x8d99a6); b.position.y=0.7; g.add(b); const w=box(4.2,0.3,1.8,0x4fa8e8); w.position.y=1.3; g.add(w); return g; }
function gPerch(){ const g=new THREE.Group(); const p=cyl(0.22,0.22,5,10,0x8a5c2e); p.rotation.z=Math.PI/2; p.position.y=2.4; g.add(p); for(const sx of [-2,2]){ const l=cyl(0.2,0.2,2.4,8,0x6f452c); l.position.set(sx,1.2,0); g.add(l);} return g; }
function gPot(){ const g=new THREE.Group(); const p=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.05,2.2,14), mat(0xc96b4a)); p.position.y=1.1; g.add(p); const soil=cyl(1.45,1.45,0.3,14,0x5e3f24); soil.position.y=2.1; g.add(soil); for(let i=0;i<3;i++){ const s=sph(0.6,0x3f8f36,8); s.position.set((i-1)*0.6,2.7+Math.random()*0.4,0); g.add(s);} return g; }
function gTray(){ const g=new THREE.Group(); for(let i=0;i<3;i++){ const t=box(3.4,0.5,2.4,0x2b2b33); t.position.y=0.25+i*0.55; g.add(t); const gs=box(3.1,0.2,2.1,0x63b345); gs.position.y=0.5+i*0.55; g.add(gs);} return g; }
function gSack(){ const g=new THREE.Group(); const b=box(2.6,3.2,2.2,0xd6c6a0); b.position.y=1.6; g.add(b); const t=cyl(0.6,0.9,0.8,10,0xb9a780); t.position.y=3.4; g.add(t); return g; }
function gVine(){ const g=new THREE.Group(); const p=cyl(0.16,0.16,4.4,8,0x6f452c); p.position.y=2.2; g.add(p); for(let i=0;i<5;i++){ const s=sph(0.75,0xe23b3b,9); s.position.set((Math.random()-0.5)*1.6,1.2+Math.random()*3,0); g.add(s);} return g; }
function gPipe(){ const g=new THREE.Group(); const p=cyl(0.9,0.9,5.4,12,0x8d99a6); p.rotation.z=Math.PI/2; p.position.y=0.95; g.add(p); const r=new THREE.Mesh(new THREE.TorusGeometry(0.95,0.16,6,12), mat(0x6f7b88)); r.rotation.y=Math.PI/2; r.position.set(2.4,0.95,0); g.add(r); return g; }
function gCrate(){ const g=new THREE.Group(); const b=box(3.6,3,3.2,0x8a5c2e); b.position.y=1.5; g.add(b); const f=box(3.8,0.25,3.4,0x6f452c); f.position.y=2.9; g.add(f); return g; }
function gJunction(){ const g=new THREE.Group(); const b=box(2.8,3.4,1.2,0x6f7b88); b.position.y=1.7; g.add(b); const d=box(1.6,0.9,0.2,0xffcc33); d.position.set(0,2.4,0.7); g.add(d); return g; }
function gCone(){ const g=new THREE.Group(); const c=new THREE.Mesh(new THREE.ConeGeometry(1.3,2.8,12), mat(0xf26522)); c.position.y=1.4; g.add(c); const w=cyl(0.85,0.95,0.4,12,0xf7f3e3); w.position.y=1.5; g.add(w); return g; }
function gBarrel(){ const g=new THREE.Group(); const b=cyl(1.4,1.4,3,14,0x2f8f4a); b.position.y=1.5; g.add(b); const r1=cyl(1.45,1.45,0.24,14,0x1f6b36); r1.position.y=2.2; g.add(r1); const r2=r1.clone(); r2.position.y=0.8; g.add(r2); return g; }
function gLog(){ const g=new THREE.Group(); const l=cyl(1.2,1.2,6,12,0x8a5c2e); l.rotation.z=Math.PI/2; l.position.y=1.15; g.add(l); const e=new THREE.Mesh(new THREE.CircleGeometry(1.15,12), mat(0xb98d5c)); e.rotation.y=Math.PI/2; e.position.set(3.02,1.15,0); g.add(e); return g; }
function gStump(){ const g=new THREE.Group(); const s=cyl(1.7,1.9,2.2,12,0x6f452c); s.position.y=1.1; g.add(s); const t=new THREE.Mesh(new THREE.CircleGeometry(1.7,12), mat(0xb98d5c)); t.rotation.x=-Math.PI/2; t.position.y=2.21; g.add(t); return g; }
function gRock(){ const g=new THREE.Group(); const r=new THREE.Mesh(new THREE.DodecahedronGeometry(2,0), mat(0x8d99a6)); r.position.y=1.5; r.scale.set(1.3,0.9,1.1); g.add(r); return g; }
function gShroom(){ const g=new THREE.Group(); const s=cyl(0.7,0.8,2,10,0xf3e6c8); s.position.y=1; g.add(s); const c=sph(2,0xf06292,12); c.scale.y=0.7; c.position.y=2.3; g.add(c); return g; }
function gRoot(){ const g=new THREE.Group(); const r=cyl(0.5,0.5,5,8,0x6f452c); r.rotation.z=Math.PI/2; r.position.y=0.6; g.add(r); const r2=cyl(0.35,0.35,3,8,0x5c3a24); r2.rotation.set(0,0.7,Math.PI/2); r2.position.set(0.8,0.5,0.8); g.add(r2); return g; }

const KINDS = {
  can:{w:1.0,l:1.0,make:gCan}, block:{w:2.0,l:1.6,make:gBlock}, bucket:{w:1.2,l:1.2,make:gBucket},
  pinecone:{w:1.1,l:1.1,make:gPine}, hose:{w:1.8,l:1.8,make:gHose},
  hay:{w:1.9,l:1.5,make:gHay}, nest:{w:1.5,l:1.1,make:gNest}, egg:{w:0.8,l:0.8,make:gEgg},
  feeder:{w:1.4,l:1.4,make:gFeeder}, trough:{w:2.0,l:1.0,make:gTrough}, perch:{w:2.0,l:0.5,make:gPerch},
  pot:{w:1.4,l:1.4,make:gPot}, tray:{w:1.6,l:1.1,make:gTray}, sack:{w:1.2,l:1.0,make:gSack},
  vine:{w:0.9,l:0.9,make:gVine}, pipe:{w:2.2,l:0.8,make:gPipe}, crate:{w:1.7,l:1.5,make:gCrate},
  junction:{w:1.3,l:0.55,make:gJunction}, cone:{w:1.2,l:1.2,make:gCone}, barrel:{w:1.3,l:1.3,make:gBarrel},
  log:{w:2.1,l:1.1,make:gLog}, stump:{w:1.6,l:1.6,make:gStump}, rock:{w:2.0,l:1.6,make:gRock},
  shroom:{w:2.1,l:2.1,make:gShroom}, root:{w:1.9,l:0.8,make:gRoot}
};

/* ---------- scenery props per theme ---------- */
function propCarrot(p,sc,r){ addMesh(propGeos.cone, mat(0xe8742b), 1.6*sc, 7*sc, 1.6*sc, p.x, 3.5*sc, p.z, r()*3);
  for(let i=0;i<3;i++) addMesh(propGeos.cone, mat(0x3f8f36), 0.7*sc, 3.2*sc, 0.7*sc, p.x+(r()-0.5)*1.6, 7*sc, p.z+(r()-0.5)*1.6, r()*3); }
function propTomato(p,sc,r){ addMesh(propGeos.sphere, mat(0xe23b3b), 2.6*sc, 2.3*sc, 2.6*sc, p.x, 2.3*sc, p.z); addMesh(propGeos.cyl, mat(0x3f8f36), 0.5*sc, 0.9*sc, 0.5*sc, p.x, 4.6*sc, p.z); }
function propCabbage(p,sc,r){ addMesh(propGeos.sphere, mat(0x7ec850), 2.4*sc, 1.9*sc, 2.4*sc, p.x, 1.9*sc, p.z); addMesh(propGeos.sphere, mat(0x3f8f36), 1.5*sc, 1.2*sc, 1.5*sc, p.x+1.4*sc, 1.4*sc, p.z+0.6*sc); }
function propCan(p,sc,r){ addMesh(propGeos.cyl, mat(0xb9c3cc), 1.7*sc, 5.4*sc, 1.7*sc, p.x, 2.7*sc, p.z); addMesh(propGeos.cyl, mat(0x4f7ee8), 1.85*sc, 0.9*sc, 1.85*sc, p.x, 4.6*sc, p.z); addMesh(propGeos.box, mat(0x8d99a6), 3.4*sc, 0.5*sc, 0.5*sc, p.x, 5.2*sc, p.z, 0.3); }
function propCrate(p,sc,r){ addMesh(propGeos.box, mat(0xa9773f), 4.4*sc, 3.2*sc, 4.4*sc, p.x, 1.6*sc, p.z, r()); addMesh(propGeos.box, mat(0x8a5c2e), 4.6*sc, 0.4*sc, 4.6*sc, p.x, 3.1*sc, p.z, r()); }
function propFork(p,sc,r){ addMesh(propGeos.box, mat(0xa9773f), 0.8*sc, 9*sc, 0.8*sc, p.x, 4.5*sc, p.z); for(let i=0;i<3;i++) addMesh(propGeos.box, mat(0xb9c3cc), 0.5*sc, 2.4*sc, 0.4*sc, p.x-1.1*sc+i*1.1*sc, 0.9*sc, p.z); }
function propPlanter(p,sc,r){ addMesh(propGeos.box, mat(0x8a5c2e), 9*sc, 2.4*sc, 5*sc, p.x, 1.2*sc, p.z, r()*0.6); addMesh(propGeos.box, mat(0x5e3f24), 8.4*sc, 0.5*sc, 4.4*sc, p.x, 2.5*sc, p.z, 0); }
function propMush(p,sc,r){ addMesh(propGeos.cyl, mat(0xf3e6c8), 1.2*sc, 4.4*sc, 1.2*sc, p.x, 2.2*sc, p.z); addMesh(propGeos.sphere, mat(0xf06292), 3.4*sc, 2*sc, 3.4*sc, p.x, 4.6*sc, p.z); }
function propSun(p,sc,r){ addMesh(propGeos.cyl, mat(0x3f8f36), 0.35*sc, 11*sc, 0.35*sc, p.x, 5.5*sc, p.z); addMesh(propGeos.cyl, mat(0xffcc33), 2.6*sc, 0.6*sc, 2.6*sc, p.x, 11*sc, p.z); addMesh(propGeos.sphere, mat(0xffcc33), 1.5*sc, 1.1*sc, 1.5*sc, p.x, 11.4*sc, p.z); }
function propHayStack(p,sc,r){ addMesh(propGeos.box, mat(0xd9b25f), 7*sc, 4*sc, 5*sc, p.x, 2*sc, p.z, r()*0.5); addMesh(propGeos.box, mat(0xc49a45), 7.2*sc, 0.4*sc, 5.2*sc, p.x, 3.9*sc, p.z, r()*0.5); }
function propEggPile(p,sc,r){ for(let i=0;i<5;i++){ const e=addMesh(propGeos.sphere, mat(0xf7f3e3), 1.1*sc, 1.4*sc, 1.1*sc, p.x+(r()-0.5)*3*sc, 0.9*sc, p.z+(r()-0.5)*3*sc); } }
function propChicken(p,sc,r){ addMesh(propGeos.sphere, mat(0xf7f3e3), 1.8*sc, 1.5*sc, 1.4*sc, p.x, 1.6*sc, p.z); addMesh(propGeos.sphere, mat(0xf7f3e3), 0.9*sc, 0.9*sc, 0.9*sc, p.x+1.4*sc, 2.9*sc, p.z); addMesh(propGeos.cone, mat(0xffcc33), 0.3*sc, 0.6*sc, 0.3*sc, p.x+2.2*sc, 2.8*sc, p.z, 1.57); addMesh(propGeos.sphere, mat(0xe23b3b), 0.25*sc, 0.4*sc, 0.25*sc, p.x+1.4*sc, 3.6*sc, p.z); }
function propNestBox(p,sc,r){ addMesh(propGeos.box, mat(0x9c6b3c), 5*sc, 3.6*sc, 3*sc, p.x, 1.8*sc, p.z, r()*0.4); addMesh(propGeos.cyl, mat(0x2b1a10), 1.1*sc, 0.3*sc, 1.1*sc, p.x, 2.2*sc, p.z+1.5*sc, 0); }
function propFeederBig(p,sc,r){ addMesh(propGeos.cyl, mat(0x4f7ee8), 1.9*sc, 4.2*sc, 1.9*sc, p.x, 2.1*sc, p.z); addMesh(propGeos.cone, mat(0x3a63c9), 2.2*sc, 1.6*sc, 2.2*sc, p.x, 4.9*sc, p.z); }
function propPotBig(p,sc,r){ addMesh(propGeos.cyl, mat(0xc96b4a), 2.4*sc, 3.4*sc, 2.4*sc, p.x, 1.7*sc, p.z); addMesh(propGeos.cyl, mat(0x5e3f24), 2.3*sc, 0.4*sc, 2.3*sc, p.x, 3.4*sc, p.z); }
function propTrayBig(p,sc,r){ for(let i=0;i<3;i++){ addMesh(propGeos.box, mat(0x2b2b33), 5.4*sc, 0.5*sc, 3.4*sc, p.x, 0.3*sc+i*0.6*sc, p.z, 0); addMesh(propGeos.box, mat(0x63b345), 5*sc, 0.2*sc, 3*sc, p.x, 0.6*sc+i*0.6*sc, p.z, 0);} }
function propVineRow(p,sc,r){ addMesh(propGeos.cyl, mat(0x6f452c), 0.2*sc, 7*sc, 0.2*sc, p.x, 3.5*sc, p.z); for(let i=0;i<5;i++) addMesh(propGeos.sphere, mat(0xe23b3b), 1.1*sc, 1.1*sc, 1.1*sc, p.x+(r()-0.5)*3*sc, 1.6*sc+i*1.3*sc, p.z+(r()-0.5)*1.4*sc); }
function propSackBig(p,sc,r){ addMesh(propGeos.box, mat(0xd6c6a0), 3.6*sc, 4.4*sc, 3*sc, p.x, 2.2*sc, p.z, r()*0.4); }
function propGlass(p,sc,r){ const m=new THREE.MeshLambertMaterial({color:0x9fd8f5, transparent:true, opacity:0.35}); const b=new THREE.Mesh(propGeos.box, m); b.scale.set(6*sc, 9*sc, 0.2*sc); b.position.set(p.x, 4.5*sc, p.z); b.rotation.y = r()*3; worldGroup.add(b); addMesh(propGeos.box, mat(0x8d99a6), 6.2*sc, 0.3*sc, 0.4*sc, p.x, 9*sc, p.z, 0); }
function propPipeBig(p,sc,r){ addMesh(propGeos.cyl, mat(0x8d99a6), 1.6*sc, 8*sc, 1.6*sc, p.x, 4*sc, p.z, 0); addMesh(propGeos.cyl, mat(0x6f7b88), 1.8*sc, 0.5*sc, 1.8*sc, p.x, 6*sc, p.z); }
function propCable(p,sc,r){ for(let i=0;i<3;i++) addMesh(propGeos.cyl, mat(0x2b2b33), 0.18*sc, 14*sc, 0.18*sc, p.x+i*0.5, 7*sc, p.z, 0); }
function propJunctionBig(p,sc,r){ addMesh(propGeos.box, mat(0x6f7b88), 4*sc, 5*sc, 1.6*sc, p.x, 2.5*sc, p.z, r()*0.3); addMesh(propGeos.box, mat(0xffcc33), 2*sc, 1*sc, 0.3*sc, p.x, 3.4*sc, p.z); }
function propLadder(p,sc,r){ for(const sx of [-0.5,0.5]) addMesh(propGeos.box, mat(0xb9c3cc), 0.3*sc, 9*sc, 0.3*sc, p.x+sx*1.4*sc, 4.5*sc, p.z); for(let i=0;i<5;i++) addMesh(propGeos.box, mat(0xb9c3cc), 1.6*sc, 0.25*sc, 0.25*sc, p.x, 1*sc+i*1.8*sc, p.z); }
function propPineTree(p,sc,r){ addMesh(propGeos.cyl, mat(0x6f452c), 1.2*sc, 10*sc, 1.2*sc, p.x, 5*sc, p.z); for(let i=0;i<3;i++) addMesh(propGeos.cone, mat(0x2f6b3a), (5-i)*sc, 7*sc, (5-i)*sc, p.x, 8*sc+i*4*sc, p.z); }
function propLogPile(p,sc,r){ for(let i=0;i<3;i++) addMesh(propGeos.cyl, mat(0x8a5c2e), 1.1*sc, 6*sc, 1.1*sc, p.x, 1.1*sc+i*0.2, p.z+i*2.2*sc, 0); }
function propRockBig(p,sc,r){ addMesh(new THREE.DodecahedronGeometry(1,0), mat(0x8d99a6), 4*sc, 2.6*sc, 3.4*sc, p.x, 2*sc, p.z, r()*3); }
function propFern(p,sc,r){ for(let i=0;i<6;i++) addMesh(propGeos.cone, mat(0x3f8f36), 0.5*sc, 5*sc, 0.5*sc, p.x+(r()-0.5)*2*sc, 2.5*sc, p.z+(r()-0.5)*2*sc, r()*3); }
function propShroomBig(p,sc,r){ addMesh(propGeos.cyl, mat(0xf3e6c8), 1.6*sc, 5*sc, 1.6*sc, p.x, 2.5*sc, p.z); addMesh(propGeos.sphere, mat(0xf06292), 4.6*sc, 2.6*sc, 4.6*sc, p.x, 5.4*sc, p.z); }

const PROPS = {
  carrot:propCarrot, tomato:propTomato, cabbage:propCabbage, can:propCan, crate:propCrate, fork:propFork,
  planter:propPlanter, mush:propMush, sun:propSun, haystack:propHayStack, eggpile:propEggPile, chicken:propChicken,
  nestbox:propNestBox, feeder:propFeederBig, pot:propPotBig, tray:propTrayBig, vine:propVineRow, sack:propSackBig,
  glass:propGlass, pipe:propPipeBig, cable:propCable, junction:propJunctionBig, ladder:propLadder,
  pine:propPineTree, logpile:propLogPile, rock:propRockBig, fern:propFern, shroom:propShroomBig
};

const THEMES = [
  { key:'garden', label:'الحديقة', labelEn:'The Garden', emoji:'', len:520,
    sky:['#4fa8e8','#8fd0f0','#cbe9f5','#f0e2c0'], fog:0xa8dcf3, fogNear:95, fogFar:340,
    ground:{tex:'grass', repeat:[70,130]}, road:{tex:'dirt', color:0xd8a76a, edge:0xb9814a}, shoulder:0x7d5a33,
    sun:0xfff3c9, sunI:1.35, amb:0.28, gate:0x2f8f4a, grassCol:0x63b345,
    props:['carrot','tomato','cabbage','can','crate','fork','planter','mush','sun'],
    obstacles:['can','block','bucket','pinecone','hose'] },
  { key:'coop', label:'بيت الفراخ', labelEn:'The Coop', emoji:'', len:650,
    sky:['#7fb6d8','#cfe0c2','#f0dcae','#e6c184'], fog:0xe4d3a6, fogNear:80, fogFar:300,
    ground:{tex:'straw', repeat:[80,140]}, road:{tex:'dirt', color:0xc79a5e, edge:0xa87b45}, shoulder:0x8a6238,
    sun:0xffe6b0, sunI:1.3, amb:0.32, gate:0xc74a3a, grassCol:0xa89445, fence:true,
    hemiGround:0x8a7a3a,
    props:['haystack','eggpile','chicken','nestbox','feeder','crate'],
    obstacles:['hay','nest','egg','feeder','trough','perch'] },
  { key:'greenhouse', label:'الصوبة', labelEn:'The Greenhouse', emoji:'', len:800,
    sky:['#9fd6d0','#cdeae2','#e8f4e6','#f2f0d8'], fog:0xd8ece4, fogNear:70, fogFar:280,
    ground:{tex:'concrete', repeat:[60,110]}, road:{tex:'concrete', color:0xcfd6cf, edge:0xa9b3ab}, shoulder:0x8f9a92,
    sun:0xe8fff4, sunI:1.2, amb:0.42, gate:0x2f8f8a, grassCol:0x4f9d6a, glass:true,
    hemiGround:0x6f8f6a,
    props:['pot','tray','vine','sack','glass','can'],
    obstacles:['pot','tray','sack','vine','bucket','can'] },
  { key:'tunnel', label:'النفق', labelEn:'The Tunnel', emoji:'', len:950,
    sky:['#1b1f2e','#252b3d','#2f3548','#3a3f52'], fog:0x2a2f40, fogNear:34, fogFar:165,
    ground:{tex:'concrete', repeat:[50,100]}, road:{tex:'concrete', color:0x5a5e66, edge:0x3c4048}, shoulder:0x2f333c,
    sun:0xcfd8ff, sunI:0.85, amb:0.42, gate:0xffcc33, grassCol:0x3a3f4d,
    hemi:0.55, hemiSky:0x8f9fd8, hemiGround:0x2a2f40, walls:true, wallCol:0x3a3f4d,
    props:['pipe','cable','junction','ladder','crate'],
    obstacles:['crate','pipe','junction','cone','barrel'] },
  { key:'forest', label:'الغابة', labelEn:'The Forest', emoji:'', len:1100,
    sky:['#2f6b4a','#4f8f63','#8fbf8a','#cfe0b8'], fog:0x9fc4a0, fogNear:70, fogFar:290,
    ground:{tex:'moss', repeat:[70,140]}, road:{tex:'dirt', color:0xa8895f, edge:0x8a6b45}, shoulder:0x5c4630,
    sun:0xffe9b8, sunI:1.15, amb:0.36, gate:0x3f7a4a, grassCol:0x2f6b3a,
    hemiGround:0x2f4a2a,
    props:['pine','logpile','rock','fern','shroom','mush'],
    obstacles:['log','stump','rock','shroom','root'] }
];
let theme = THEMES[0];

function buildGrass(){
  if (theme.noGrass) return;
  const count = 950;
  const inst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 1, 4), mat(theme.grassCol), count);
  const d = new THREE.Object3D();
  for (let i=0;i<count;i++){
    const s = 10 + rnd()*LEVEL_LEN;
    const side = rnd()<0.5 ? -1 : 1;
    const u = side*(ROAD_HALF*1.6 + rnd()*20);
    const p = worldAt(s, u, new THREE.Vector3());
    const h = 2.0 + rnd()*6;
    d.position.set(p.x, h/2, p.z);
    d.scale.set(1+rnd()*1.3, h, 1+rnd()*1.3);
    d.rotation.y = rnd()*6.28;
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  worldGroup.add(inst);
}
function buildScenery(){
  if (theme.key === 'office'){ buildOfficeScenery(); return; }
  const mid = pts[(pts.length/2)|0];
  if (theme.key === 'tunnel'){
    for (let s=0; s<LEVEL_LEN; s+=14){
      for (const side of [-1,1]){
        const p = worldAt(s, side*(ROAD_HALF+4), new THREE.Vector3());
        const wall = box(3, 16, 15, 0x3a3f4d);
        wall.position.set(p.x, 8, p.z);
        wall.rotation.y = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z);
        worldGroup.add(wall);
      }
      if (s % 42 === 0){
        const p = worldAt(s, 0, new THREE.Vector3());
        const lamp = cyl(0.5, 0.5, 3, 8, 0x1f2430); lamp.position.set(p.x, 12, p.z); worldGroup.add(lamp);
        const bulb = sph(0.8, 0xfff2b0, 8); bulb.position.set(p.x, 10.4, p.z);
        bulb.material = new THREE.MeshBasicMaterial({color:0xfff2b0}); worldGroup.add(bulb);
      }
    }
    return;
  }
  if (theme.glass){
    const glassM = new THREE.MeshLambertMaterial({color:0xdff6f0, transparent:true, opacity:0.2, side:THREE.DoubleSide});
    const frameM = mat(0xf2f7f4);
    for (let s=0; s<LEVEL_LEN; s+=18){
      const yaw = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z);
      for (const side of [-1,1]){
        const p = worldAt(s, side*(ROAD_HALF+3.4), new THREE.Vector3());
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.25, 13, 18), glassM);
        panel.position.set(p.x, 6.5, p.z); panel.rotation.y = yaw; worldGroup.add(panel);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 13, 0.45), frameM);
        post.position.set(p.x, 6.5, p.z); worldGroup.add(post);
      }
      const c = worldAt(s, 0, new THREE.Vector3());
      const arc = new THREE.Mesh(new THREE.TorusGeometry(ROAD_HALF+3.4, 0.3, 6, 18, Math.PI), frameM);
      arc.position.set(c.x, 0, c.z); arc.rotation.y = yaw; worldGroup.add(arc);
    }
    return;
  }
  if (theme.fence){
    const fM = mat(0x9c6b3c);
    for (let s=4; s<LEVEL_LEN; s+=7){
      const yaw = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z);
      for (const side of [-1,1]){
        const p = worldAt(s, side*(ROAD_HALF+2.4), new THREE.Vector3());
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.35), fM);
        post.position.set(p.x, 1.6, p.z); post.rotation.y = yaw; worldGroup.add(post);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 7), fM);
        rail.position.set(p.x, 2.3, p.z); rail.rotation.y = yaw; worldGroup.add(rail);
        const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 7), fM);
        rail2.position.set(p.x, 1.2, p.z); rail2.rotation.y = yaw; worldGroup.add(rail2);
      }
    }
  }
  const hillCol = theme.key === 'forest' ? 0x3f6b4a : 0x6fa85a;
  for (let i=0;i<12;i++){
    const s = (i/12)*LEVEL_LEN + Math.random()*40;
    const side = Math.random() < 0.5 ? -1 : 1;
    const u = side * (95 + Math.random()*115);
    const p = worldAt(s, u, new THREE.Vector3());
    const h = 40 + Math.random()*45;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(65 + Math.random()*55, h, 6), mat(hillCol));
    hill.position.set(p.x, h/2 - 14, p.z);
    hill.rotation.y = Math.random()*3;
    worldGroup.add(hill);
  }
  const cloudMat = new THREE.MeshLambertMaterial({color:0xffffff, transparent:true, opacity:0.9});
  for (let i=0;i<8;i++){
    const cg = new THREE.Group();
    for (let k=0;k<3;k++){
      const puff = new THREE.Mesh(new THREE.SphereGeometry(9 + Math.random()*7, 8, 6), cloudMat);
      puff.position.set((k-1)*13 + Math.random()*4, Math.random()*4, Math.random()*4);
      puff.scale.y = 0.6;
      cg.add(puff);
    }
    cg.position.set(mid.x + (Math.random()-0.5)*460, 100 + Math.random()*45, mid.z + (Math.random()-0.5)*680);
    worldGroup.add(cg);
  }
}
function buildProps(){
  for (let s=10; s<LEVEL_LEN; s+=6.5){
    const side = rnd()<0.5?-1:1;
    const u = side*(ROAD_HALF*1.45 + rnd()*13);
    const p = worldAt(s, u, new THREE.Vector3());
    const k = theme.props[(rnd()*theme.props.length)|0];
    const fn = PROPS[k];
    if (fn) fn(p, 0.7 + rnd()*0.7, rnd);
    if (rnd() < 0.55){
      const cu = side*(ROAD_HALF*1.15 + rnd()*2.2);
      const cp = worldAt(s + rnd()*4, cu, new THREE.Vector3());
      addMesh(propGeos.sphere, mat(theme.grassCol), 0.9 + rnd()*0.9, 0.7 + rnd()*0.6, 0.9 + rnd()*0.9, cp.x, 0.4, cp.z);
    }
  }
}

/* ---------- textures per theme ---------- */
const TEXFN = { grass:grassTexFn, dirt:dirtTexFn, straw:strawTexFn, concrete:concreteTexFn, moss:mossTexFn, wood:woodTexFn };
function getTex(name){ return texFrom(name, TEXFN[name]); }

/* ---------- road width pinches ---------- */
let pinchZones = [];
function roadHalfAt(s){
  let w = ROAD_HALF;
  for (const p of pinchZones){
    let t = 0;
    if (s > p.s0 - p.fade && s < p.s1 + p.fade){
      if (s < p.s0) t = 1 - (p.s0 - s)/p.fade;
      else if (s > p.s1) t = 1 - (s - p.s1)/p.fade;
      else t = 1;
      t = Math.max(0, Math.min(1, t));
      t = t*t*(3-2*t);
      w = Math.min(w, ROAD_HALF - (ROAD_HALF - p.w) * t);
    }
  }
  return w;
}

/* ---------- features ---------- */
let obstacles = [], coinList = [], stars = [], ramps = [], pits = [], movers = [], bumps = [], muds = [];
function wedgeGeo(w, len, h){
  const hw = w/2;
  const pos = [
    -hw,0,0,  hw,0,0,  -hw,0,len,  hw,0,len,
    -hw,h,len,  hw,h,len
  ];
  const idx = [
    0,2,1, 1,2,3,          // bottom
    0,1,5, 0,5,4,          // slope
    2,4,5, 2,5,3,          // back
    0,4,2,                 // left
    1,3,5                  // right
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function buildRoadLines(){
  const n = pts.length;
  const inPit = i => { const s = i*STEP; for (const p of pits) if (s > p.s0 - 1 && s < p.s1 + 1) return true; return false; };
  const add = (offsetFn, width, color, op) => {
    const pos = [], idx = [];
    for (let i=0;i<n;i++){
      const tg = tangents[i], px = -tg.z, pz = tg.x, p = pts[i];
      const w = roadHalfAt(i*STEP), o = offsetFn(w, i);
      const ly = dipAt(i*STEP);
      pos.push(p.x+px*(o+width), ly+0.1, p.z+pz*(o+width));
      pos.push(p.x+px*(o-width), ly+0.1, p.z+pz*(o-width));
    }
    for (let i=0;i<n-1;i++){
      if (inPit(i) || inPit(i+1)) continue;
      const a = i*2, b = (i+1)*2;
      idx.push(a, b, a+1, a+1, b, b+1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color, transparent:true, opacity:op, depthWrite:false, side:THREE.DoubleSide}));
    m.renderOrder = 1;
    worldGroup.add(m);
  };
  add((w) => w - 0.55, 0.17, 0xf7eccd, 0.72);
  add((w) => -(w - 0.55), 0.17, 0xf7eccd, 0.72);
  // centre dashes
  const pos = [], idx = [];
  let v = 0;
  for (let s = 8; s < LEVEL_LEN - 6; s += 9){
    const a = worldAt(s, 0, new THREE.Vector3()), b = worldAt(s + 4, 0, new THREE.Vector3());
    const ta = pathAt(s).tg, tb = pathAt(s + 4).tg;
    const pa = {x:-ta.z, z:ta.x}, pb = {x:-tb.z, z:tb.x};
    pos.push(a.x+pa.x*0.22, a.y+0.1, a.z+pa.z*0.22); pos.push(a.x-pa.x*0.22, a.y+0.1, a.z-pa.z*0.22);
    pos.push(b.x+pb.x*0.22, b.y+0.1, b.z+pb.z*0.22); pos.push(b.x-pb.x*0.22, b.y+0.1, b.z-pb.z*0.22);
    idx.push(v, v+2, v+1, v+1, v+2, v+3);
    v += 4;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  dg.setIndex(idx); dg.computeVertexNormals();
  const dm = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({color:0xfff3c4, transparent:true, opacity:0.6, depthWrite:false, side:THREE.DoubleSide}));
  dm.renderOrder = 1;
  worldGroup.add(dm);
}

/* ---- authored sections ----
   The road is not one corridor: it changes character as it goes. Each section tints the
   road surface and drops an arch at its boundary, so the change is visible in a still
   frame, not only in how it drives. */
const SECTION_PLAN = [
  { at: 0.00, name: 'البداية',   nameEn: 'Start',      road: 0xffffff, edge: 0xffffff, accent: 0xffcc33 },
  { at: 0.20, name: 'الطين',     nameEn: 'Red clay',   road: 0xd9743f, edge: 0x9a4426, accent: 0xff8a4a },
  { at: 0.42, name: 'الحجر',     nameEn: 'Stone',      road: 0x9fb0bd, edge: 0x6b7885, accent: 0x7fd0ff },
  { at: 0.64, name: 'الغابة',    nameEn: 'Forest',     road: 0x74965a, edge: 0x486036, accent: 0x9dffa8 },
  { at: 0.84, name: 'الخط الأخير', nameEn: 'Last run', road: 0x3a3550, edge: 0x241f36, accent: 0xff4d6d }
];
function sectionIndexAt(s){
  const f = s / Math.max(1, LEVEL_LEN);
  let idx = 0;
  for (let i = 0; i < SECTION_PLAN.length; i++) if (f >= SECTION_PLAN[i].at) idx = i;
  return idx;
}
function sectionTint(s){
  const i = sectionIndexAt(s);
  const sec = SECTION_PLAN[i], prev = SECTION_PLAN[Math.max(0, i - 1)];
  if (i === 0) return { road: new THREE.Color(sec.road), edge: new THREE.Color(sec.edge) };
  const span = Math.max(10, Math.min(34, LEVEL_LEN * 0.04));
  const k = Math.max(0, Math.min(1, (s - sec.at * LEVEL_LEN) / span));
  return {
    road: new THREE.Color(prev.road).lerp(new THREE.Color(sec.road), k),
    edge: new THREE.Color(prev.edge).lerp(new THREE.Color(sec.edge), k)
  };
}

/* the chute: past the room the ground is open, so the road can drop for real */
const CHUTES = [380];
function dipAt(s){
  let y = 0;
  for (let i = 0; i < CHUTES.length; i++){
    const d = s - CHUTES[i];
    if (d < -52 || d > 250) continue;
    if (d < 0){ const k = (d + 52) / 52; y += 5.5 * (k*k*(3-2*k)); }
    else if (d < 120){ const k = d / 120; y += 5.5 - 30.5 * (k*k*(3-2*k)); }
    else if (d < 170) y += -25;
    else { const k = (d - 170) / 80; y += -25 + 25 * (k*k*(3-2*k)); }
  }
  return y;
}
function dipSlope(s){ return (dipAt(s + 2.5) - dipAt(s - 2.5)) / 5; }

function buildRoad(){
  const n = pts.length;
  const pos = [], idx = [], col = [], uv = [];
  const cRoad = new THREE.Color(theme.road.color), cEdge = new THREE.Color(theme.road.edge);
  const inPit = i => {
    const s = i*STEP;
    for (const p of pits) if (s > p.s0 && s < p.s1) return true;
    return false;
  };
  const rowStart = [];
  for (let i=0;i<n;i++){
    const tg = tangents[i], px = -tg.z, pz = tg.x, p = pts[i];
    const w = roadHalfAt(i*STEP);
    const vv = i*STEP/9;
    const tint = sectionTint(i*STEP);
    const rc = cRoad.clone().multiply(tint.road), ec = cEdge.clone().multiply(tint.edge);
    rowStart.push(pos.length/3);
    const dy = dipAt(i*STEP);
    pos.push(p.x+px*w, dy+0.07, p.z+pz*w); col.push(ec.r,ec.g,ec.b); uv.push(0, vv);
    pos.push(p.x+px*(w-0.9), dy+0.08, p.z+pz*(w-0.9)); col.push(rc.r,rc.g,rc.b); uv.push(0.12, vv);
    pos.push(p.x-px*(w-0.9), dy+0.08, p.z-pz*(w-0.9)); col.push(rc.r,rc.g,rc.b); uv.push(0.88, vv);
    pos.push(p.x-px*w, dy+0.07, p.z-pz*w); col.push(ec.r,ec.g,ec.b); uv.push(1, vv);
  }
  for (let i=0;i<n-1;i++){
    if (inPit(i) || inPit(i+1)) continue;
    const a = rowStart[i], b = rowStart[i+1];
    for (let k=0;k<3;k++){ idx.push(a+k, b+k, a+k+1, a+k+1, b+k, b+k+1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const roadTex = getTex(theme.road.tex).clone(); roadTex.needsUpdate = true; roadTex.repeat.set(1, 1);
  const roadMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors:true, map: roadTex, roughness:0.9, metalness:0.0, side:THREE.DoubleSide}));
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);
  // shoulder
  const sp = [], si = [], suv = [];
  for (let i=0;i<n;i++){
    const tg = tangents[i], px = -tg.z, pz = tg.x, p = pts[i], w = roadHalfAt(i*STEP)*1.34;
    const sy = dipAt(i*STEP);
    sp.push(p.x+px*w, sy+0.035, p.z+pz*w);
    sp.push(p.x-px*w, sy+0.035, p.z-pz*w);
    suv.push(0, i*STEP/14, 1.6, i*STEP/14);
  }
  for (let i=0;i<n-1;i++){ if (inPit(i) || inPit(i+1)) continue; const a=i*2,b=(i+1)*2; si.push(a,b,a+1, a+1,b,b+1); }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp,3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(suv,2));
  sg.setIndex(si); sg.computeVertexNormals();
  const shTex = getTex('desk').clone(); shTex.needsUpdate = true; shTex.repeat.set(1, 1);
  const shMesh = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({color:theme.shoulder, map: shTex, roughness:0.8, metalness:0.0, side:THREE.DoubleSide}));
  shMesh.receiveShadow = true;
  worldGroup.add(shMesh);
  // pits
  for (const p of pits){
    const mid = (p.s0+p.s1)/2, len = p.s1-p.s0;
    const c = worldAt(mid, 0, new THREE.Vector3());
    const yaw = Math.atan2(pathAt(mid).tg.x, pathAt(mid).tg.z);
    const hole = box(ROAD_HALF*2.6, 9, len+2, 0x14141c);
    hole.position.set(c.x, -4.5, c.z); hole.rotation.y = yaw;
    worldGroup.add(hole);
    for (const side of [-1,1]){
      const edge = worldAt(mid, side*(ROAD_HALF*1.3), new THREE.Vector3());
      const rim = box(0.7, 0.9, len+2, 0xf2c14e);
      rim.position.set(edge.x, 0.45, edge.z); rim.rotation.y = yaw; worldGroup.add(rim);
    }
    // warning stripes before the pit
    for (let k=0;k<3;k++){
      const ws = p.s0 - 21 - k*3.2;
      const wc = worldAt(ws, 0, new THREE.Vector3());
      const stripe = box(ROAD_HALF*2, 0.06, 0.8, k%2 ? 0x1d1d22 : 0xffcc33);
      stripe.position.set(wc.x, 0.1, wc.z); stripe.rotation.y = Math.atan2(pathAt(ws).tg.x, pathAt(ws).tg.z);
      worldGroup.add(stripe);
    }
  }
  // start line
  const sl = box(ROAD_HALF*2, 0.05, 0.6, 0xf4f4f4);
  worldAt(2, 0, sl.position); sl.position.y = 0.1;
  const stg = pathAt(2).tg;
  sl.rotation.y = Math.atan2(stg.x, stg.z);
  worldGroup.add(sl);
  buildGate(LEVEL_LEN - 14, theme.gate, true, true);
  // a coloured arch marks each section boundary
  for (let i = 1; i < SECTION_PLAN.length; i++){
    buildGate(SECTION_PLAN[i].at * LEVEL_LEN, SECTION_PLAN[i].accent, false, false);
  }
}
function buildGate(sAt, col, checkered, tall){
  const g = new THREE.Group();
  const {tg} = pathAt(sAt);
  const p = worldAt(sAt, 0, new THREE.Vector3());
  const yaw = Math.atan2(tg.x, tg.z);
  const halfW = tall ? ROAD_HALF + 2.2 : ROAD_HALF - 0.7;
  const postH = tall ? 12 : 7.2;
  for (const sx of [-1, 1]){
    const post = cyl(0.55, 0.62, postH, 10, col);
    post.position.set(sx*halfW, postH/2, 0); g.add(post);
    const cap = sph(0.7, 0xf3e6c8, 10);
    cap.position.set(sx*halfW, postH + 0.1, 0); g.add(cap);
  }
  const bar = box(halfW*2 + 0.4, 0.9, 0.9, col);
  bar.position.set(0, postH + 0.1, 0); g.add(bar);
  if (checkered){
    for (let i=0;i<8;i++){
      const t = box((ROAD_HALF*2 - 1.6)/8, 0.55, 0.95, i%2 ? 0xffffff : 0x1d1d22);
      t.position.set(-(ROAD_HALF*2 - 1.6)/2 + (ROAD_HALF*2 - 1.6)/8*(i+0.5), 6.55, 0);
      g.add(t);
    }
  }
  g.position.copy(p);
  g.rotation.y = yaw;
  worldGroup.add(g);
  return g;
}
function buildSectionProps(){
  // each authored section gets its own roadside scenery so the change reads in a still frame
  const styleFor = i => {
    switch (i){
      case 1: return { h: [3.2, 6.4], w: [1.1, 2.0], gap: 10, side: 2.4, jitter: 3.2, top: true };
      case 2: return { h: [2.2, 4.6], w: [1.4, 2.6], gap: 12, side: 2.8, jitter: 3.6, top: false };
      case 3: return { h: [2.6, 5.2], w: [0.8, 1.4], gap: 7,  side: 2.2, jitter: 4.4, top: true };
      default: return { h: [4.0, 7.5], w: [1.2, 2.2], gap: 9, side: 2.6, jitter: 3.0, top: true };
    }
  };
  for (let i = 1; i < SECTION_PLAN.length; i++){
    const sec = SECTION_PLAN[i], st = styleFor(i);
    const s0 = sec.at * LEVEL_LEN;
    const s1 = (i + 1 < SECTION_PLAN.length ? SECTION_PLAN[i+1].at : 0.98) * LEVEL_LEN;
    const base = new THREE.Color(sec.accent);
    for (let s = s0 + 8; s < s1 - 8; s += st.gap){
      for (const side of [-1, 1]){
        if (rnd() < 0.25) continue;
        const h = st.h[0] + rnd()*(st.h[1]-st.h[0]);
        const w = st.w[0] + rnd()*(st.w[1]-st.w[0]);
        const c = base.clone().multiplyScalar(0.55 + rnd()*0.5);
        const m = box(w, h, w, c.getHex());
        const u = side * (roadHalfAt(s) + st.side + rnd()*st.jitter);
        worldAt(s, u, m.position);
        m.position.y = m.position.y + h/2;
        m.rotation.y = rnd()*Math.PI;
        m.castShadow = true;
        worldGroup.add(m);
        if (st.top){
          const cap = box(w*1.25, 0.28, w*1.25, new THREE.Color(sec.accent).multiplyScalar(0.95).getHex());
          cap.position.set(m.position.x, m.position.y + h/2 + 0.14, m.position.z);
          cap.rotation.y = m.rotation.y;
          worldGroup.add(cap);
        }
      }
    }
  }
}

function buildGround(){
  if (theme.interior){ buildDeskTop(); return; }
  const g = new THREE.PlaneGeometry(1400, 2600, 1, 1);
  g.rotateX(-Math.PI/2);
  const gt = getTex(theme.ground.tex).clone(); gt.needsUpdate = true;
  gt.repeat.set(theme.ground.repeat[0], theme.ground.repeat[1]);
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({color:0xffffff, map: gt}));
  mesh.receiveShadow = true;
  const mid = pts[(pts.length/2)|0];
  mesh.position.set(mid.x, -0.06, mid.z);
  worldGroup.add(mesh);
}

function buildDeskTop(){
  const gt = makeTex(deskWoodColor, 512);
  gt.repeat.set(5, 1.6);
  const gb = makeBump(deskWoodBump, 512);
  gb.repeat.set(5, 1.6);
  const deskMat = new THREE.MeshStandardMaterial({ map: gt, bumpMap: gb, bumpScale: 0.06, roughness: 0.82, metalness: 0.0, side: THREE.DoubleSide });
  const pos = [], uv = [], idx = [];
  const OUT = 19;
  const K_OUT = Math.min(pts.length, Math.floor(300 / STEP) + 1); // the desk ends where the room ends
  for (let k = 0; k < K_OUT; k++){
    const sAt = k * STEP;
    const l = worldAt(sAt, -OUT, new THREE.Vector3()), r = worldAt(sAt, OUT, new THREE.Vector3());
    pos.push(l.x, l.y+0.04, l.z, r.x, r.y+0.04, r.z);
    uv.push(0, sAt / 12, 1, sAt / 12);
  }
  for (let k = 0; k < K_OUT - 1; k++){
    const a = k * 2, b = a + 2;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, deskMat);
  mesh.receiveShadow = true;
  worldGroup.add(mesh);
  for (const side of [-1, 1]){
    const ep = [], ei = [];
    for (let k = 0; k < K_OUT; k++){
      const sAt = k * STEP;
      const e = worldAt(sAt, side * OUT, new THREE.Vector3());
      ep.push(e.x, 0.05, e.z, e.x, -1.4, e.z);
    }
    for (let k = 0; k < K_OUT - 1; k++){
      const a = k * 2, b = a + 2;
      if (side > 0) ei.push(a, b, a + 1, a + 1, b, b + 1); else ei.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3));
    eg.setIndex(ei); eg.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ map: gt, bumpMap: gb, bumpScale: 0.06, roughness: 0.8, metalness: 0.0, color: 0xd8b183, side: THREE.DoubleSide })));
  }
}

/* ---------- obstacle heights ---------- */
const OH = { egg:1.7, hose:1.3, trough:1.5, log:2.1, root:1.1, nest:2.3, shroom:3.2, rock:2.8, block:2.2, hay:2.6, perch:2.4, pot:2.4, tray:1.9, sack:3.2, vine:3.6, pipe:1.9, junction:3.4, cone:2.8, barrel:3, crate:3, can:2.4, bucket:2.7, pinecone:3.2, feeder:2.7 };
const oh = k => OH[k] || 2.4;

/* ---------- obstacles, coins, stars, movers ---------- */
function buildObstacles(seed){
  obstacles = []; coinList = []; stars = []; movers = [];
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed+77);
  const kinds = theme.obstacles;
  const blocked = (q) => {
    for (const rp of ramps) if (q > rp.s - 26 && q < rp.s + rp.len + 2) return true;
    for (const p of pits) if (q > p.s0 - 4 && q < p.s1 + 14) return true;
    for (const pz of pinchZones) if (q > pz.s0 - 12 && q < pz.s1 + 12) return true;
    return false;
  };
  if (theme.key === 'office'){
    buildW1Obstacles(seed);
    for (let cs = 70; cs < LEVEL_LEN - 70; cs += 30){
      const cnt = 5;
      for (let i = 0; i < cnt; i++){
        const u = Math.sin((i / (cnt - 1)) * Math.PI * 1.3) * (roadHalfAt(cs) * 0.55) + (r() - 0.5) * 0.9;
        coinList.push({ s: cs + i * 3.6, u, got: false, m: null });
      }
    }
  }
  if (theme.key !== 'office'){
  let s = 150;
  let pattern = 0;
  while (s < LEVEL_LEN - 55){
    if (s > 925 && s < 1200){ s += 22; continue; }
    if (blocked(s) || blocked(s + 7)){ s += 26; continue; }
    const prog = Math.min(1, (s - 150) / Math.max(1, LEVEL_LEN * 0.65));
    pattern = s < 300 ? 0 : (pattern + 1) % 5;
    if (pattern === 4 && s > 320){
      // moving obstacle
      const k = kinds[(r()*kinds.length)|0];
      const K = KINDS[k];
      const type = r() < 0.55 ? 'slide' : 'drop';
      const g = K.make();
      g.traverse(o2 => { if (o2.isMesh) o2.castShadow = true; });
      worldGroup.add(g);
      movers.push({ k, type, s, u0: (r()-0.5)*1.4, amp: 1.6 + r()*1.2, spd: 0.8 + r()*0.6,
                    phase: r()*6.28, u: 0, y: 0, h: oh(k), w: K.w, l: K.l, m: g, dropped: false, fallV: 0 });
    } else {
      const n = pattern === 1 ? 2 : 1;
      for (let i=0;i<n;i++){
        let k = kinds[(r()*kinds.length)|0];
        if (pattern === 1){ const small = kinds.filter(x => KINDS[x].w <= 1.6); if (small.length) k = small[(r()*small.length)|0]; }
        const K = KINDS[k];
        let lane;
        const hw = roadHalfAt(s + i*7);
        if (pattern === 0) lane = (r()-0.5)*2*(hw-2.2);
        else if (pattern === 1) lane = i===0 ? -(hw-1.7) : (hw-1.7);
        else if (pattern === 2) lane = (r()-0.5)*1.2;
        else lane = (r()<0.5 ? -1 : 1) * (hw-2.1);
        const lim = Math.max(0, hw - K.w - 1.9);
        if (Math.abs(lane) > lim) lane = (lane < 0 ? -1 : 1) * lim;
        obstacles.push({k, s: s + i*7, u: lane, w: K.w, l: K.l, h: oh(k), m: null, near:false});
      }
    }
    const cs = s - 28, cnt = 4 + ((r()*4)|0);
    for (let i=0;i<cnt;i++){
      const u = Math.sin((i/(cnt-1||1))*Math.PI*1.4)*(roadHalfAt(cs)*0.5) + (r()-0.5)*1.1;
      coinList.push({s: cs + i*4.2, u, got:false, m:null});
    }
    s += (124 - 62*prog) + r()*26;
  }
  }
  for (const o of obstacles){
    const p = worldAt(o.s, o.u, new THREE.Vector3());
    const K = KINDS[o.k];
    const g = K.make();
    g.position.copy(p);
    g.rotation.y = Math.atan2(pathAt(o.s).tg.x, pathAt(o.s).tg.z) + (r()-0.5)*0.35;
    g.traverse(o2 => { if (o2.isMesh) o2.castShadow = true; });
    worldGroup.add(g);
    o.m = g;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(Math.max(o.w,o.l)*1.05, 14), new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.16}));
    sh.rotation.x = -Math.PI/2; sh.position.set(p.x, p.y+0.1, p.z); worldGroup.add(sh);
  }
  // coins
  const coinPts = [];
  for (const [rr, yy] of [[0.02,0],[0.74,0],[0.86,0.07],[0.86,0.13],[0.74,0.20],[0.02,0.20]]) coinPts.push(new THREE.Vector2(rr, yy));
  const coinGeo = new THREE.LatheGeometry(coinPts, 18);
  const coinMat = new THREE.MeshLambertMaterial({color:0xffc22e, emissive:0x7a4d00});
  for (const c of coinList){
    const m = new THREE.Mesh(coinGeo, coinMat);
    const p = worldAt(c.s, c.u, new THREE.Vector3());
    m.position.set(p.x, 1.5 + p.y, p.z);
    m.rotation.z = Math.PI/2;
    worldGroup.add(m);
    c.m = m;
  }
  // stars: three risky pickups per level
  const starMat = new THREE.MeshLambertMaterial({color:0xffe066, emissive:0x8a6a00});
  const starSpots = [];
  if (ramps.length) starSpots.push({s: ramps[0].s + ramps[0].len + 9, u: 0, y: 5.4});
  if (pinchZones.length) starSpots.push({s: (pinchZones[0].s0 + pinchZones[0].s1)/2, u: (r()<0.5?-1:1)*(pinchZones[0].w*0.5), y: 2.2});
  if (theme.key === 'office'){ starSpots.push({s: 260, u: -1.6, y: 2.2}); starSpots.push({s: 620, u: 1.6, y: 2.2}); }
  starSpots.push({s: LEVEL_LEN * 0.75, u: (r()-0.5)*4, y: 2.2});
  for (const sp of starSpots){
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), starMat);
    g.add(core);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.1, 6, 18), new THREE.MeshBasicMaterial({color:0xfff3b0}));
    halo.rotation.x = Math.PI/2; g.add(halo);
    const p = worldAt(sp.s, sp.u, new THREE.Vector3());
    g.position.set(p.x, sp.y, p.z);
    worldGroup.add(g);
    stars.push({s: sp.s, u: sp.u, y: sp.y, got:false, m:g, core});
  }
}

/* ---------- ramps, pits, pinches, bumps, mud ---------- */
function buildFeatures(seed){
  ramps = []; pits = []; pinchZones = []; bumps = []; muds = [];
  const r = (a => () => { a|=0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; })(seed+31);
  // pinch sections
  const pinchCount = 2 + (theme.len > 700 ? 1 : 0);
  for (let i=0;i<pinchCount;i++){
    const s0 = 250 + (i+0.35)*(LEVEL_LEN-380)/pinchCount + r()*40;
    const len = 34 + r()*26;
    pinchZones.push({s0, s1: s0+len, w: 2.5 + r()*0.5, fade: 18});
  }
  // ramps + pits
  const jumpCount = theme.len > 700 ? 3 : 2;
  for (let i=0;i<jumpCount;i++){
    const s = 200 + (i+0.4)*(LEVEL_LEN-320)/jumpCount + r()*30;
    const len = 7.5, h = 2.1 + r()*0.5;
    ramps.push({s, len, h});
    pits.push({s0: s + len + 3.4, s1: s + len + 3.4 + 3.2 + r()*0.8});
  }
  for (const rp of ramps){
    const c = worldAt(rp.s, 0, new THREE.Vector3());
    const yaw = Math.atan2(pathAt(rp.s).tg.x, pathAt(rp.s).tg.z);
    const m = new THREE.Mesh(wedgeGeo(ROAD_HALF*2, rp.len, rp.h), mat(0xd2601f));
    m.position.set(c.x, 0.08, c.z);
    m.rotation.y = yaw + Math.PI;   // wedge rises toward +z local
    m.receiveShadow = true; m.castShadow = true;
    worldGroup.add(m);
    for (const side of [-1,1]){
      const e = worldAt(rp.s + rp.len*0.5, side*ROAD_HALF, new THREE.Vector3());
      const rail = box(0.45, 1.2, rp.len, 0xf7f3e3);
      rail.position.set(e.x, 0.6 + rp.h*0.4, e.z); rail.rotation.y = yaw;
      worldGroup.add(rail);
    }
  }
  // bumps (speed jolts)
  for (let i=0;i<3;i++){
    const s = 300 + r()*(LEVEL_LEN-400);
    let clash = false;
    for (const rp of ramps) if (s > rp.s - 40 && s < rp.s + rp.len + 40) clash = true;
    for (const p of pits) if (s > p.s0 - 30 && s < p.s1 + 30) clash = true;
    if (clash) continue;
    bumps.push({s, used:false});
    const c = worldAt(s, 0, new THREE.Vector3());
    const yaw = Math.atan2(pathAt(s).tg.x, pathAt(s).tg.z);
    for (let k=0;k<3;k++){
      const ridge = box(ROAD_HALF*1.7, 0.22, 0.5, 0xe0c070);
      ridge.position.set(c.x, 0.16, c.z); ridge.rotation.y = yaw;
      const off = worldAt(s + k*1.4, 0, new THREE.Vector3());
      ridge.position.set(off.x, 0.16, off.z);
      worldGroup.add(ridge);
    }
  }
  // mud patches
  for (let i=0;i<2;i++){
    const s = 260 + r()*(LEVEL_LEN-380), len = 18 + r()*10;
    muds.push({s0:s, s1:s+len});
    const c = worldAt(s+len/2, 0, new THREE.Vector3());
    const yaw = Math.atan2(pathAt(s+len/2).tg.x, pathAt(s+len/2).tg.z);
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF*2, len), new THREE.MeshLambertMaterial({color:0x4a3520, transparent:true, opacity:0.9}));
    patch.rotation.x = -Math.PI/2; patch.rotation.z = -yaw;
    patch.position.set(c.x, 0.1, c.z);
    worldGroup.add(patch);
  }
}

/* ---------- build one level ---------- */
let levelSeed = 1;
function buildLevelWorld(i, seed){
  theme = THEMES[i];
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
  buildSectionProps();
  if (theme.interior){
    buildInterior(levelSeed);
    buildOutdoorGround();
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
