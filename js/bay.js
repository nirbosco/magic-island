// "The Magic Bay" vertical slice: one bay of the island at golden hour, rendered as nicely as the
// browser allows, so the look can be judged on the TV before the full game is built.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plantField, flowerField } from './plants.js';
import { grassField } from './grass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Input, mouse } from './input.js';
import { addSurface as addSurface0, floorAt, blockedAt, STEP } from './surfaces.js';
// a building you can walk on (stairs, decks) keeps its own walls; mark it so it never also becomes a solid block
const addSurface = (h, s) => { h.userData.surface = true; return addSurface0(h, s); };
import { createMinimap } from './minimap.js';
import { initBuilding } from './build.js';
import { initVehicles } from './vehicles.js';
import { initWardrobe } from './wardrobe.js';
import { initMenu } from './menu.js';
import { initGameplay } from './gameplay.js';
import { initVillage } from './village.js';
import { initSea } from './sea.js';
import { regionLoader } from './regions.js';
import { buildMangrove } from './mangrove.js';
import { buildMarket } from './market.js';
import { initQuest } from './quest.js';
import { initChapter1 } from './chapter1.js';
import { initChapter2 } from './chapter2.js';
import { initChapter3 } from './chapter3.js';
import { initChapter4 } from './chapter4.js';
import { initChapter5 } from './chapter5.js';
import { initChapter6 } from './chapter6.js';
import { initChapter7 } from './chapter7.js';
import { initMedia } from './media.js';

const solids = []; // {x,z,r} things the kids bump into
window.__solids = solids;
let building = null, minimap = null, vehicles = null, wardrobe = null, menu = null, village = null, sea = null, media = null;
let playerCount = 2; // set on the home screen: a player past this number never joins by accident
const climbs = []; // vine-covered rock pillars the kids can climb
const barriers = []; // story gates: a segment { ax, az, bx, bz, w, locked() }
const obstacles = []; // jungle path challenges: a segment { ax, az, bx, bz, w, kind: 'jump' | 'duck' }
function segDist(x, z, o) {
  const dx = o.bx - o.ax, dz = o.bz - o.az, L = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - o.ax) * dx + (z - o.az) * dz) / L));
  return Math.hypot(x - (o.ax + dx * t), z - (o.az + dz * t));
}


// ---------------- quality ----------------
const isXbox = /Xbox/i.test(navigator.userAgent);
const isSafari = /^((?!chrome|chromium|android|edg).)*safari/i.test(navigator.userAgent);
const params = new URLSearchParams(location.search);
const Q = (params.get('q') || (isXbox ? 'low' : 'high'));
const QUALITY = {
  low: { dpr: 0.75, shadows: 1024, bushes: 260, bloom: false, terrainSeg: 160, flies: 120 },
  medium: { dpr: 1.0, shadows: 2048, bushes: 480, bloom: true, terrainSeg: 220, flies: 220 },
  high: { dpr: Math.min(window.devicePixelRatio, 2), shadows: 4096, bushes: 800, bloom: true, terrainSeg: 300, flies: 360 },
}[Q];

// ---------------- renderer ----------------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.domElement.addEventListener('webglcontextlost', () => window.__diag?.('graphics memory ran out (WebGL context lost)'));
} catch (e) {
  // the browser has 3D graphics switched off: tell the player how to fix it instead of hanging on the loading screen
  const box = document.querySelector('#loading > div');
  box.innerHTML = '<div style="max-width:60vw;line-height:1.5">הדפדפן לא מאפשר גרפיקה תלת־ממדית כרגע.<br>בכרום: הגדרות ← מערכת ← להפעיל את "שימוש בהאצת גרפיקה", ואז לסגור ולפתוח את כרום מחדש.<br>אפשר גם לפתוח את המשחק בספארי.</div>';
  throw e;
}
renderer.setPixelRatio(QUALITY.dpr);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 3000);

// sun: low, warm, over the sea in front of the camera (towards -z), slightly left
const SUN_DIR = new THREE.Vector3(-0.27, 0.2, -0.96).normalize();
const SUN_COLOR = new THREE.Color('#ffc58a');
scene.fog = new THREE.Fog('#f2b98f', 120, 900);

// ---------------- loading ----------------
const manager = new THREE.LoadingManager();
const bar = document.getElementById('bar');
manager.onProgress = (u, l, t) => { bar.style.width = `${(l / t) * 100}%`; window.__load = { url: u, l, t }; window.__loadTick?.(); };
manager.onError = (u) => window.__diag?.('failed: ' + String(u).split('/').pop());
const texLoader = new THREE.TextureLoader(manager);
const anis = renderer.capabilities.getMaxAnisotropy();
function tex(url, repeat = 1, srgb = true) {
  const t = texLoader.load(url, undefined, undefined, () => console.warn('missing', url));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = anis;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const T = {
  pano: tex('assets/pano.jpg'),
  sand: tex('assets/tex-sand.jpg', 1),
  rock: tex('assets/tex-rock.jpg', 1),
  frond: tex('assets/tex-frond.png'),
  bush: tex('assets/tex-bush.png'),
  thatch: tex('assets/tex-thatch.jpg', 1),
  wood: tex('assets/tex-wood.jpg', 1),
  bark: tex('assets/tex-palmbark.jpg', 1),
  'leaf-monstera': tex('assets/leaf-monstera.png'), 'leaf-banana': tex('assets/leaf-banana.png'), 'leaf-fern': tex('assets/leaf-fern.png'),
  'leaf-croton': tex('assets/leaf-croton.png'), 'leaf-bougain': tex('assets/leaf-bougain.png'), frangipani: tex('assets/flower-frangipani.png'),
};
T.pano.wrapT = THREE.ClampToEdgeWrapping;
T.frond.wrapS = T.frond.wrapT = THREE.ClampToEdgeWrapping;
T.bush.wrapS = T.bush.wrapT = THREE.ClampToEdgeWrapping;

new HDRLoader(manager).load('assets/sky-env.hdr', (hdr) => {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  // Safari's float render targets turn the filtered environment into infinities on rough PBR surfaces
  if (!isSafari) scene.environment = pmrem.fromEquirectangular(hdr).texture;
  else hemi.intensity = 1.25;
  scene.environmentIntensity = 0.55;
  scene.environmentRotation = new THREE.Euler(0, Math.PI * 0.9, 0);
  hdr.dispose(); pmrem.dispose();
});

// ---------------- noise + terrain ----------------
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, o = 4) { let f = 0, a = 0.5, fr = 1; for (let i = 0; i < o; i++) { f += a * vnoise(x * fr, z * fr); fr *= 2.03; a *= 0.5; } return f; }
const sstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// Bay layout: beach runs along x, sea towards -z. Shoreline curves into a crescent.
function shoreZ(x) { return -8 + 0.0028 * x * x + Math.sin(x * 0.05) * 2.5; }
export function heightAt(x, z) {
  const sz = shoreZ(x);
  const d = z - sz; // >0 land, <0 sea
  let h;
  if (d > 0) {
    // beach then rising jungle hills behind
    h = 0.35 + d * 0.06 + sstep(22, 80, d) * 18 + fbm(x * 0.03, z * 0.03) * sstep(15, 60, d) * 16;
  } else {
    // lagoon floor: shallow shelf then deeper
    h = 0.35 + d * 0.09 - sstep(-30, -90, d) * 6 + (fbm(x * 0.05, z * 0.05) - 0.5) * 0.8;
  }
  // side headlands rising into the karst cliffs
  const side = sstep(70, 120, Math.abs(x));
  h = h * (1 - side) + Math.max(h, 6 + fbm(x * 0.02, z * 0.02) * 10) * side;
  // beyond the headlands: the mangrove basin (west) and the market lands (east)
  const wW = sstep(-112, -150, x), wE = sstep(112, 150, x);
  if (wW > 0) h = h * (1 - wW) + westH(x, z) * wW;
  if (wE > 0) h = h * (1 - wE) + eastH(x, z) * wE;
  // level plateaus: the temple clearing and, higher up, the kids' castle
  for (const P of [TEMPLE, CASTLE, VILLAGE, MARKET, HARBOR, LHC, VALLEY, TERRACES, SPRINGS, PEAK]) {
    const td = Math.hypot(x - P.x, z - P.z);
    const tw = 1 - sstep(P.r * 0.75, P.r * 1.35, td);
    h = h * (1 - tw) + P.h * tw;
  }
  // winding paths: smooth ramps beach -> temple -> castle
  for (const S of PATHS) {
    if (z < S.z0 - 6 || z > S.z1 + 6) continue;
    const u = Math.min(1, Math.max(0, (z - S.z0) / (S.z1 - S.z0)));
    const ramp = S.h0 + (S.h1 - S.h0) * (u * u * (3 - 2 * u));
    const off = Math.abs(x - pathX(z));
    const pw = (1 - sstep(PATH.w, PATH.w * 2.4, off)) * sstep(S.z0 - 6, S.z0 + 2, z) * (1 - sstep(S.z1 + 1, S.z1 + 6, z));
    h = h * (1 - pw) + ramp * pw;
  }
  // the village road: a gentle ramp from the jungle path up to the village square
  {
    const { t, d } = roadAt(x, z);
    if (d < ROAD.w * 2.6) {
      const ha = pathHeight(ROAD.az), u = t * t * (3 - 2 * t), hr = ha + (VILLAGE.h - ha) * u;
      const pw = 1 - sstep(ROAD.w, ROAD.w * 2.6, d);
      h = h * (1 - pw) + hr * pw;
    }
  }
  // the road east over the pass to the night market
  {
    const { t, d } = road2At(x, z);
    if (d < 13) { const hr = VILLAGE.h + (MARKET.h - VILLAGE.h) * t, pw = 1 - sstep(4, 13, d); h = h * (1 - pw) + hr * pw; }
  }
  // the road down from the market to Mango Harbor
  {
    const { t, d } = road3At(x, z);
    if (d < 12) { const hr = MARKET.h + (HARBOR.h - MARKET.h) * t, pw = 1 - sstep(4, 12, d); h = h * (1 - pw) + hr * pw; }
  }
  // the steep road up to the rice terraces, the short path west to the temple, and the climb from the springs to the peak
  {
    let r = road5At(x, z); if (r.d < 12) { const hr = VILLAGE.h + (TERRACES.h - VILLAGE.h) * r.t, pw = 1 - sstep(4, 12, r.d); h = h * (1 - pw) + hr * pw; }
    r = road5bAt(x, z); if (r.d < 12) { const hr = TERRACES.h + (TEMPLE.h - TERRACES.h) * r.t, pw = 1 - sstep(4, 12, r.d); h = h * (1 - pw) + hr * pw; }
    r = road6At(x, z); if (r.d < 10) { const hr = SPRINGS.h + (PEAK.h - SPRINGS.h) * r.t, pw = 1 - sstep(3.5, 10, r.d); h = h * (1 - pw) + hr * pw; }
  }
  // the path from the mangroves up into the waterfall valley
  {
    const { t, d } = road4At(x, z);
    if (d < 12) { const hr = 1.2 + (VALLEY.h - 1.2) * t, pw = 1 - sstep(4, 12, d); h = h * (1 - pw) + hr * pw; }
  }
  // the river: a channel from the bay through the west headland into the mangroves, with low banks to walk along
  {
    const { d } = riverAt(x, z);
    if (d < 22) {
      const bed = d < 7 ? -2.4 + (d / 7) * (d / 7) * 1.7 : -0.7 + sstep(7, 12, d) * 1.3;
      const w = 1 - sstep(12, 22, d); h = h * (1 - w) + Math.min(h, bed) * w;
    }
  }
  // the far edges of the world rise into hills
  h += sstep(-378, -415, x) * 34 + sstep(262, 296, x) * 34;
  return h;
}
function roadAt(x, z) {
  const dx = ROAD.bx - ROAD.ax, dz = ROAD.bz - ROAD.az, L2 = dx * dx + dz * dz;
  let t = ((x - ROAD.ax) * dx + (z - ROAD.az) * dz) / L2; t = Math.max(0, Math.min(1, t));
  return { t, d: Math.hypot(x - (ROAD.ax + dx * t), z - (ROAD.az + dz * t)) };
}
function pathHeight(z) { const S = PATHS[0]; const u = Math.min(1, Math.max(0, (z - S.z0) / (S.z1 - S.z0))); return S.h0 + (S.h1 - S.h0) * (u * u * (3 - 2 * u)); }
const inVillage = (x, z, m = 0) => Math.hypot(x - VILLAGE_SPOTS.tree.x, z - VILLAGE_SPOTS.tree.z) < 6.5 + m || Math.hypot(x - VILLAGE_SPOTS.tower.x, z - VILLAGE_SPOTS.tower.z) < 5 + m || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < VILLAGE.r * 0.82 + m || roadAt(x, z).d < ROAD.w + 1 + m;
// world layout shared by terrain, plants and gameplay
const TEMPLE = { x: 0, z: 96, r: 26, h: 12.5 };
const CASTLE = { x: 0, z: 152, r: 19, h: 21 };
const PATH = { z0: 9, h0: 1.4, w: 3.4 };
// the village on a terrace east of the jungle path, and the side road that leads up to it
const VILLAGE = { x: 44, z: 47, r: 23, h: 5.2 };
const VSPOT = (ang, r) => ({ x: VILLAGE.x + Math.sin(ang) * r, z: VILLAGE.z + Math.cos(ang) * r });
const VILLAGE_SPOTS = { tree: VSPOT(-0.15, 21), tower: VSPOT(2.05, 20.5) };
const ROAD = { ax: 4, az: 25, bx: 26, bz: 41, w: 3 };
// ---- the wider world: west through the headland a river winds into the mangroves; east a road crosses the pass to the night market ----
const WORLD = { x0: -420, x1: 300, z0: -90, z1: 170 };
const MARKET = { x: 198, z: 74, r: 30, h: 5.4 };
// chapter 3: Mango Harbor, a little town on the south-east coast, and its lighthouse on a cape
const HARBOR = { x: 232, z: 22, r: 22, h: 2.4 };
const LHC = { x: 253, z: -3, r: 7, h: 3.2 };
// chapter 4: the waterfall valley, north of the firefly tree, and the path that climbs to it from the mangroves
const VALLEY = { x: -330, z: 120, r: 24, h: 7.5 };
const EXIT4 = { x: -24, z: 138 };
// chapter 5: the rice terraces up the hill north-east of the village; chapter 6: the hot springs and the volcano peak above them
const TERRACES = { x: 96, z: 118, r: 20, h: 13 };
const SPRINGS = { x: 150, z: 130, r: 13, h: 24 };
const PEAK = { x: 184, z: 136, r: 10, h: 33 };
const inTown = (x, z) => Math.hypot(x - HARBOR.x, z - HARBOR.z) < HARBOR.r + 4 || Math.hypot(x - LHC.x, z - LHC.z) < LHC.r + 3 || road3At(x, z).d < 5 || road4At(x, z).d < 4.5 || Math.hypot(x - VALLEY.x, z - VALLEY.z) < 15 || road5At(x, z).d < 4.5 || road5bAt(x, z).d < 4.5 || road6At(x, z).d < 4 || Math.hypot(x - TERRACES.x, z - TERRACES.z) < 17 || Math.hypot(x - SPRINGS.x, z - SPRINGS.z) < 16 || Math.hypot(x - PEAK.x, z - PEAK.z) < 22;
function poly(pts) { const lens = []; let L = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lens.push(l); L += l; } return { pts, lens, L }; }
function polyAt(P, x, z) {
  let best = 1e9, bt = 0, acc = 0;
  for (let i = 0; i < P.pts.length - 1; i++) {
    const [ax, az] = P.pts[i], [bx, bz] = P.pts[i + 1], dx = bx - ax, dz = bz - az;
    let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz); t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) { best = d; bt = (acc + t * P.lens[i]) / P.L; }
    acc += P.lens[i];
  }
  return { d: best, t: bt };
}
const RIVER = poly([[-54, -32], [-88, -26], [-124, -14], [-160, -2], [-200, 8], [-245, 12], [-290, 24], [-335, 40], [-372, 56]]);
const ROAD2 = poly([[62, 51], [96, 57], [132, 63], [170, 70]]);
const ROAD3 = poly([[200, 56], [212, 45], [224, 34]]);
const ROAD4 = poly([[-356, 76], [-346, 90], [-338, 102]]);
const ROAD5 = poly([[58, 62], [74, 86], [86, 102]]);
const ROAD5B = poly([[78, 116], [52, 110], [24, 100]]);
const ROAD6 = poly([[160, 132], [172, 134], [180, 135]]);
function road5At(x, z) { return x < 46 || x > 98 || z < 50 || z > 114 ? FAR : polyAt(ROAD5, x, z); }
function road5bAt(x, z) { return x < 12 || x > 90 || z < 88 || z > 128 ? FAR : polyAt(ROAD5B, x, z); }
function road6At(x, z) { return x < 150 || x > 192 || z < 120 || z > 148 ? FAR : polyAt(ROAD6, x, z); }
function road4At(x, z) { return x < -372 || x > -322 || z < 64 || z > 112 ? FAR : polyAt(ROAD4, x, z); }
function road3At(x, z) { return x < 190 || x > 235 || z < 25 || z > 66 ? FAR : polyAt(ROAD3, x, z); }
const FAR = { d: 1e9, t: 0 };
export function riverAt(x, z) { return x > -40 || z > 100 || z < -60 ? FAR : polyAt(RIVER, x, z); }
function road2At(x, z) { return x < 48 || x > 185 || z < 28 || z > 95 ? FAR : polyAt(ROAD2, x, z); }
// where kids may walk: the bay and its hill, the mangrove lands in the west, the market lands in the east
function inWorld(x, z) { return (Math.abs(x) <= 72 && z > -80 && z < 168) || (x < -60 && x > -392 && z > -48 && z < 150) || (x > 60 && x < 272 && z > -12 && z < 150) || (x > 205 && x < 262 && z > -10 && z < 30); }
function westH(x, z) {
  const dR = riverAt(x, z).d;
  let h = 0.5 + (fbm(x * 0.06, z * 0.06) - 0.5) * 1.1 + sstep(28, 120, dR) * (4 + fbm(x * 0.025, z * 0.025) * 11);
  const sea = sstep(-38, -75, z); return h * (1 - sea) - 7 * sea;
}
function eastH(x, z) {
  const h = 4.4 + (fbm(x * 0.03 + 7, z * 0.03) - 0.5) * 5 + sstep(112, 168, z) * (6 + fbm(x * 0.04, z * 0.04) * 6);
  const coast = sstep(-14, 24, z); return -6 * (1 - coast) + h * coast;
}
const PATHS = [
  { z0: 9, z1: TEMPLE.z - TEMPLE.r * 0.7, h0: 1.4, h1: TEMPLE.h },
  { z0: TEMPLE.z + TEMPLE.r * 0.7, z1: CASTLE.z - CASTLE.r * 0.7, h0: TEMPLE.h, h1: CASTLE.h },
];
function pathX(z) {
  // the second path bends the other way so the castle climb feels different
  return z < TEMPLE.z ? 7 * Math.sin(z * 0.055) + 3 * Math.sin(z * 0.13 + 1.2) : -6 * Math.sin((z - TEMPLE.z) * 0.09);
}
// places the jungle must stay out of: the paths and the middle of the clearings
function keepClear(x, z, margin = 0) {
  for (const S of PATHS) if (z > S.z0 - 4 && z < S.z1 + 4 && Math.abs(x - pathX(z)) < PATH.w + 1.2 + margin) return true;
  if (inVillage(x, z, margin)) return true;
  return Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < TEMPLE.r * 0.85 + margin || Math.hypot(x - CASTLE.x, z - CASTLE.z) < CASTLE.r * 0.9 + margin;
}

// ---------------- sky + panorama backdrop ----------------
const PANO_R = 700, PANO_H = (2 * Math.PI * PANO_R) / 3, HORIZON = 0.525, PANO_ROT = -0.663;
{
  // dome for everything above the panorama: gradient matched to the painting's top colors
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#6f8fc9') }, low: { value: new THREE.Color('#f4c8a8') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 low; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); gl_FragColor = vec4(mix(low, top, pow(h,0.55)),1.); }',
  }));
  dome.userData.sky = true;
  scene.add(dome);
  window.__dome = dome;

  const cyl = new THREE.CylinderGeometry(PANO_R, PANO_R, PANO_H, 160, 1, true);
  // position so the horizon line of the painting sits at y = 0
  cyl.translate(0, PANO_H * (HORIZON - 0.5), 0);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, transparent: true,
    uniforms: { map: { value: T.pano } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    // fade the top edge into the dome
    fragmentShader: `uniform sampler2D map; varying vec2 vUv;
      void main(){ vec4 c = texture2D(map, vec2(1.0 - vUv.x, vUv.y)); float a = smoothstep(1.0, 0.9, vUv.y);
      gl_FragColor = vec4(c.rgb, a);
      #include <colorspace_fragment>
      }`,
  });
  const pano = new THREE.Mesh(cyl, m);
  // put the middle of the painting (the sun) in front of the camera (-z)
  pano.rotation.y = PANO_ROT;
  pano.renderOrder = -1;
  pano.userData.sky = true;
  scene.add(pano);
  window.__pano = pano;
}

// ---------------- lights ----------------
const hemi = new THREE.HemisphereLight('#ffd9b8', '#3f6b52', 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(SUN_COLOR, 2.6);
sun.position.copy(SUN_DIR).multiplyScalar(200);
sun.castShadow = true;
sun.shadow.mapSize.set(QUALITY.shadows, QUALITY.shadows);
Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 500 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.5;
scene.add(sun, sun.target);
// warm rim light from behind the camera so faces of objects aren't black against the sunset
const fill = new THREE.DirectionalLight('#9fc4ff', 0.6);
fill.position.set(20, 40, 80);
scene.add(fill);

// ---------------- terrain (sand + caustics + grass blend) ----------------
const W = WORLD.x1 - WORLD.x0, D = WORLD.z1 - WORLD.z0;
const SEG_PER_M = QUALITY.terrainSeg / 360;
const mudC = new THREE.Color('#6f5d43'), mudGreen = new THREE.Color('#6d7a45');
function terrainColors(tg) {
  const p = tg.attributes.position;
  const col = new Float32Array(p.count * 3);
  const sand = new THREE.Color('#e9dcc4'), wetSand = new THREE.Color('#b9a27c'), grass = new THREE.Color('#5c9f45'), jungle = new THREE.Color('#2f6b3a'), rockC = new THREE.Color('#bdb3a3');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const h = heightAt(x, z);
    p.setY(i, h);
    const d = z - shoreZ(x);
    if (d < 0.5) c.copy(wetSand).lerp(sand, sstep(-3, 0.5, d));
    else c.copy(sand).lerp(grass, sstep(10, 22, d + fbm(x * 0.2, z * 0.2) * 6)).lerp(jungle, sstep(25, 55, d));
    if (d > 3) c.lerp(jungle, sstep(2.6, 6, h));
    else if (h > 2.4) c.lerp(grass, sstep(2.4, 4.5, h));
    if (Math.abs(x) > 110) c.lerp(rockC, sstep(110, 150, Math.abs(x)) * 0.5);
    {
      const off = Math.abs(x - pathX(z));
      const onPath = PATHS.some((S) => z > S.z0 - 3 && z < S.z1 + 2);
      if (onPath) c.lerp(new THREE.Color('#a8865a'), (1 - sstep(PATH.w * 0.55, PATH.w * 1.25, off)) * sstep(PATH.z0 - 3, PATH.z0 + 3, z) * 0.85);
      const cd = Math.hypot(x - CASTLE.x, z - CASTLE.z);
      if (cd < CASTLE.r) c.lerp(new THREE.Color('#79b256'), 0.65 * (1 - sstep(CASTLE.r * 0.6, CASTLE.r, cd)));
      const td = Math.hypot(x - TEMPLE.x, z - TEMPLE.z);
      if (td < TEMPLE.r) c.lerp(new THREE.Color('#6aa24c'), 0.6 * (1 - sstep(TEMPLE.r * 0.6, TEMPLE.r, td)));
      if (td < 11 && z > TEMPLE.z - 2) c.lerp(new THREE.Color('#b9ad92'), 0.55 * (1 - sstep(8, 11, td)));
      // the village: a warm packed-earth square ringed with grass, and its road
      const vd = Math.hypot(x - VILLAGE.x, z - VILLAGE.z);
      if (vd < VILLAGE.r) c.lerp(new THREE.Color('#7fb35a'), 0.7 * (1 - sstep(VILLAGE.r * 0.7, VILLAGE.r, vd)));
      if (vd < 15) c.lerp(new THREE.Color('#c9a77a'), 0.8 * (1 - sstep(11, 15, vd)));
      const rd = roadAt(x, z).d;
      c.lerp(new THREE.Color('#b08b5c'), 0.85 * (1 - sstep(ROAD.w * 0.55, ROAD.w * 1.2, rd)));
    }
    // the outer lands: mud and mangrove green in the west, beach and meadows in the east
    const wo = Math.max(sstep(-112, -150, x), sstep(112, 150, x));
    if (wo > 0) {
      const west = x < 0, co = new THREE.Color();
      if (h < 0.25) co.copy(west ? mudC : wetSand);
      else if (h < 1.4) co.copy(west ? mudGreen : sand).lerp(grass, west ? 0.2 : sstep(0.9, 1.4, h));
      else co.copy(grass).lerp(jungle, sstep(3, 12, h) * (0.8 + fbm(x * 0.15, z * 0.15) * 0.4));
      c.lerp(co, wo);
    }
    const dRv = riverAt(x, z).d;
    if (dRv < 16 && h > -0.6) c.lerp(mudC, 0.6 * (1 - sstep(8, 16, dRv)));
    const md = Math.hypot(x - MARKET.x, z - MARKET.z);
    if (md < MARKET.r) c.lerp(new THREE.Color('#7fb35a'), 0.7 * (1 - sstep(MARKET.r * 0.7, MARKET.r, md)));
    if (md < 22) c.lerp(new THREE.Color('#c9a77a'), 0.8 * (1 - sstep(17, 22, md)));
    c.lerp(new THREE.Color('#b08b5c'), 0.85 * (1 - sstep(2.2, 4.8, road2At(x, z).d)));
    c.lerp(new THREE.Color('#b08b5c'), 0.85 * (1 - sstep(2.2, 4.8, road3At(x, z).d)));
    c.lerp(new THREE.Color('#a8865a'), 0.8 * (1 - sstep(2.0, 4.4, road4At(x, z).d)));
    for (const rd of [road5At(x, z), road5bAt(x, z)]) c.lerp(new THREE.Color('#a8865a'), 0.8 * (1 - sstep(2.0, 4.4, rd.d)));
    c.lerp(new THREE.Color('#5a5049'), 0.8 * (1 - sstep(1.8, 3.8, road6At(x, z).d)));
    { const td = Math.hypot(x - TERRACES.x, z - TERRACES.z); if (td < TERRACES.r) c.lerp(new THREE.Color('#8cc94f'), 0.7 * (1 - sstep(TERRACES.r * 0.7, TERRACES.r, td))); }
    { const sd = Math.hypot(x - SPRINGS.x, z - SPRINGS.z); if (sd < SPRINGS.r + 6) c.lerp(new THREE.Color('#9a948a'), 0.75 * (1 - sstep(SPRINGS.r * 0.6, SPRINGS.r + 6, sd))); }
    { const pd = Math.hypot(x - PEAK.x, z - PEAK.z); if (pd < PEAK.r + 14) c.lerp(new THREE.Color('#3f3936'), 0.85 * (1 - sstep(PEAK.r, PEAK.r + 14, pd))); }
    { const vd = Math.hypot(x - VALLEY.x, z - VALLEY.z); if (vd < VALLEY.r) c.lerp(new THREE.Color('#6fae5a'), 0.6 * (1 - sstep(VALLEY.r * 0.6, VALLEY.r, vd))); }
    { const hd = Math.hypot(x - HARBOR.x, z - HARBOR.z); if (hd < HARBOR.r) c.lerp(new THREE.Color('#c9b89a'), 0.8 * (1 - sstep(HARBOR.r * 0.6, HARBOR.r, hd))); }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // normals straight from the height function, so neighbouring tiles light without seams
  const nrm = new Float32Array(p.count * 3), e = 0.7, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    v.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
    nrm[i * 3] = v.x; nrm[i * 3 + 1] = v.y; nrm[i * 3 + 2] = v.z;
  }
  tg.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
}
const terrainMat = new THREE.MeshStandardMaterial({ map: T.sand, vertexColors: true, roughness: 0.95, metalness: 0 });
const causticUniforms = { uTime: { value: 0 } };
terrainMat.onBeforeCompile = (s) => {
  s.uniforms.uTime = causticUniforms.uTime;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vWPos; uniform float uTime;
    float cau(vec2 p){ float c = 0.0; vec2 q = p;
      for (int i = 0; i < 3; i++) { q += vec2(sin(q.y*1.7 + uTime*0.8), cos(q.x*1.3 - uTime*0.6)); c += sin(q.x + q.y); }
      c = clamp(abs(c) / 3.0, 0.0, 1.0); return pow(1.0 - c, 6.0); }`)
    .replace('#include <map_fragment>', `
      vec4 sandC = texture2D(map, vWPos.xz * 0.08);
      vec4 sandC2 = texture2D(map, vWPos.xz * 0.013 + 0.37);
      diffuseColor *= mix(sandC, sandC2, 0.45);
      float under = smoothstep(0.4, -0.6, vWPos.y);
      float caus = cau(vWPos.xz * 0.45);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.85, 0.9), under * 0.6);
      diffuseColor.rgb += under * caus * vec3(0.55, 0.75, 0.7) * smoothstep(-8.0, -0.5, vWPos.y);
    `);
};
// the ground is cut into tiles, so whatever is off screen is skipped
const terrainTiles = [];
for (let x0 = WORLD.x0; x0 < WORLD.x1; x0 += 120) for (let z0 = WORLD.z0; z0 < WORLD.z1; z0 += 130) {
  const w = Math.min(120, WORLD.x1 - x0), d = Math.min(130, WORLD.z1 - z0);
  const g = new THREE.PlaneGeometry(w, d, Math.max(8, Math.round(w * SEG_PER_M)), Math.max(8, Math.round(d * SEG_PER_M)));
  g.rotateX(-Math.PI / 2); g.translate(x0 + w / 2, 0, z0 + d / 2);
  terrainColors(g);
  const m = new THREE.Mesh(g, terrainMat); m.receiveShadow = true; scene.add(m); terrainTiles.push(m);
}

// ---------------- water ----------------
// height lookup texture so the water knows how deep it is (shore foam, shallow turquoise)
const HTX = 640, HTZ = 232;
const hdata = new Float32Array(HTX * HTZ);
for (let j = 0; j < HTZ; j++) for (let i = 0; i < HTX; i++) {
  const x = WORLD.x0 + (i / (HTX - 1)) * W, z = WORLD.z0 + (j / (HTZ - 1)) * D;
  hdata[j * HTX + i] = heightAt(x, z);
}
const heightTex = new THREE.DataTexture(hdata, HTX, HTZ, THREE.RedFormat, THREE.FloatType);
heightTex.minFilter = heightTex.magFilter = THREE.LinearFilter;
heightTex.needsUpdate = true;

const waterMat = new THREE.ShaderMaterial({
  transparent: true, fog: true, side: THREE.DoubleSide,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime: { value: 0 }, uSun: { value: SUN_DIR }, uSunCol: { value: SUN_COLOR }, uPano: { value: null }, uHeight: { value: null },
    uBox: { value: new THREE.Vector4(WORLD.x0, WORLD.z0, W, D) }, uPanoRot: { value: PANO_ROT },
  }]),
  vertexShader: `varying vec3 vW; uniform float uTime;
    #include <fog_pars_vertex>
    void main(){ vec3 p = position; vec4 w = modelMatrix * vec4(p,1.0);
      float d = length(w.xz - cameraPosition.xz);
      w.y += (sin(w.x*0.15+uTime*1.3)*0.08 + sin(w.z*0.21-uTime*1.1)*0.07) * smoothstep(400.0, 30.0, d);
      vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `uniform float uTime; uniform vec3 uSun; uniform vec3 uSunCol; uniform sampler2D uPano; uniform sampler2D uHeight; uniform vec4 uBox; uniform float uPanoRot;
    varying vec3 vW;
    #include <fog_pars_fragment>
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h21(i), h21(i+vec2(1.,0.)), f.x), mix(h21(i+vec2(0.,1.)), h21(i+vec2(1.,1.)), f.x), f.y); }
    float fbm2(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * vn(p); p = p * 2.07 + vec2(3.1, 1.7); a *= 0.5; } return v; }
    float wave(vec2 p){
      float w = sin(p.x*0.31+uTime*1.2)*0.35 + sin(p.y*0.27-uTime*0.9)*0.35 + sin((p.x+p.y)*0.63+uTime*1.9)*0.15;
      w += (fbm2(p*0.35 + vec2(uTime*0.25, uTime*0.18)) - 0.5) * 1.4 + (fbm2(p*1.3 - vec2(uTime*0.4, -uTime*0.3)) - 0.5) * 0.5;
      return w; }
    void main(){
      vec2 p = vW.xz; float e = 0.25;
      vec3 n = normalize(vec3(wave(p-vec2(e,0.))-wave(p+vec2(e,0.)), 3.2, wave(p-vec2(0.,e))-wave(p+vec2(0.,e))));
      vec3 v = normalize(cameraPosition - vW);
      float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      // depth from the terrain height map
      vec2 huv = (p - uBox.xy) / uBox.zw; float ground = -12.0;
      if (huv.x > 0.0 && huv.x < 1.0 && huv.y > 0.0 && huv.y < 1.0) ground = texture2D(uHeight, huv).r;
      float depth = max(0.0, vW.y - ground);
      vec3 shallow = vec3(0.25, 0.95, 0.85), mid = vec3(0.03, 0.62, 0.70), deep = vec3(0.02, 0.30, 0.48);
      vec3 body = mix(shallow, mid, smoothstep(0.3, 3.5, depth)); body = mix(body, deep, smoothstep(3.5, 14.0, depth));
      // reflection: look up the painted panorama in the reflected direction
      vec3 r = reflect(-v, n); r.y = abs(r.y);
      float ang = atan(r.x, r.z) - uPanoRot;
      float u = fract(1.0 - ang / 6.2831853);
      float elev = r.y / max(length(r.xz), 0.001);
      float vv = ${(1 - HORIZON).toFixed(3)} + elev * ${(PANO_R / PANO_H).toFixed(4)};
      vec3 refl = texture2D(uPano, vec2(u, clamp(vv, 0.478, 0.98))).rgb;
      vec3 col = mix(body, refl, fres * 0.6);
      // sun glitter
      vec3 h = normalize(uSun + v); float sp = pow(max(dot(n, h), 0.0), 1400.0) * 6.0 + pow(max(dot(n, h), 0.0), 160.0) * 0.5;
      col += uSunCol * sp;
      // shore foam
      // broken, lacy foam near the shore + a soft lapping line that comes and goes
      float foamBand = smoothstep(0.35, 0.0, depth);
      float lace = smoothstep(0.42, 0.78, fbm2(p * 1.1 + vec2(uTime * 0.12, -uTime * 0.08)) * 0.65 + fbm2(p * 3.4 - uTime * 0.25) * 0.35);
      float lapPos = 0.05 + 0.07 * (0.5 + 0.5 * sin(uTime * 0.7 + fbm2(p * 0.2) * 6.0));
      float lap = smoothstep(0.035, 0.0, abs(depth - lapPos)) * (0.4 + 0.6 * fbm2(p * 2.0 + uTime * 0.2));
      float foamWave = max(lace * foamBand, lap);
      col = mix(col, vec3(0.97, 0.98, 0.96), foamWave * 0.75);
      float alpha = mix(0.25, 0.95, smoothstep(0.0, 2.5, depth));
      alpha = max(alpha, foamWave * 0.85);
      // seen from below: the bright window overhead, a dim teal mirror at grazing angles, the sun as a shimmering disc
      if (cameraPosition.y < vW.y) {
        float up = clamp(-v.y, 0.0, 1.0);
        float win = smoothstep(0.62, 0.9, up);
        col = mix(vec3(0.05, 0.36, 0.44), vec3(0.72, 0.95, 0.96), win);
        col += uSunCol * pow(max(dot(-v, uSun), 0.0), 60.0) * 1.6 * win;
        col += vec3(0.25, 0.35, 0.3) * lace * win * 0.4;
        alpha = mix(0.96, 0.75, win);
      }
      col = clamp(col, 0.0, 20.0);
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});
waterMat.uniforms.uPano.value = T.pano;
waterMat.uniforms.uHeight.value = heightTex;
const water = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600, 160, 160).rotateX(-Math.PI / 2), waterMat);
water.position.y = 0;
water.renderOrder = 1;
scene.add(water);

// ---------------- karst cliffs ----------------
const rockMat = new THREE.MeshStandardMaterial({ map: T.rock, roughness: 0.9, color: '#cfc2b0' });
rockMat.onBeforeCompile = (s) => {
  // triplanar-ish: use world position for UVs so stretched pillars keep detail
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix*vec4(transformed,1.)).xyz; vWN = normalize(mat3(modelMatrix)*objectNormal);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
    .replace('#include <map_fragment>', `
      vec3 bw = pow(abs(vWN), vec3(4.0)); bw /= (bw.x+bw.y+bw.z);
      float sc = 0.045;
      vec4 tx = texture2D(map, vWP.zy*sc) * bw.x + texture2D(map, vWP.xz*sc) * bw.y + texture2D(map, vWP.xy*sc) * bw.z;
      diffuseColor *= tx;
      // greenery on upward facing surfaces
      float up = smoothstep(0.45, 0.8, vWN.y) * smoothstep(0.35, 0.6, tx.g + 0.25);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.33, 0.1) * (0.8 + tx.g*0.5), up);
      // darker, wetter base near the water
      diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.0, 6.0, vWP.y));
    `);
};
const jungleMat = new THREE.MeshStandardMaterial({ color: '#2f6b2a', roughness: 0.8 });
jungleMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP2;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP2 = (modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP2;').replace('#include <map_fragment>', `
    float n = sin(vWP2.x*0.9)*sin(vWP2.z*0.8)*0.5+0.5; float n2 = sin(vWP2.x*2.7+vWP2.y)*sin(vWP2.z*2.3)*0.5+0.5;
    diffuseColor.rgb *= mix(vec3(0.75,0.9,0.6), vec3(1.25,1.2,0.8), n*0.6+n2*0.4);`);
};
const mists = [];
const karstQueue = [];
function karst(x, z, r, h, seed) {
  const g = new THREE.CylinderGeometry(r * 0.75, r, h, 40, 28, false);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const a = Math.atan2(vz, vx);
    const t = (vy + h / 2) / h; // 0 bottom .. 1 top
    // bulgy, eroded profile with a notch at the waterline (like Phang Nga karsts)
    let k = 1 + 0.18 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 7 + seed * 2) + (fbm(a * 2 + seed, t * 6) - 0.5) * 0.5;
    k *= 1 - 0.28 * Math.exp(-Math.pow((t - 0.04) / 0.05, 2));
    k *= 1 - 0.35 * sstep(0.75, 1, t);
    const len = Math.hypot(vx, vz) || 1;
    vx = (vx / len) * len * k; vz = (vz / len) * len * k;
    if (t > 0.98) vy += (fbm(vx * 0.1 + seed, vz * 0.1) - 0.3) * r * 0.5;
    p.setXYZ(i, vx, vy, vz);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, rockMat);
  m.position.set(x, h / 2 - 2, z);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  // the sculpted Meshy cliff replaces this placeholder once it loads
  karstQueue.push({ x, z, r, h, seed, m });
  // hanging vines / greenery streaks down the walls
  mists.push({ x, z, r: r * 1.4 });
  return m;
}

// ---------------- foliage cards ----------------
const bushMat = new THREE.MeshStandardMaterial({ map: T.bush, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.6 });
bushMat.onBeforeCompile = (s) => {
  s.uniforms.uTime = causticUniforms.uTime;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.);
      #endif
      transformed.x += sin(uTime*1.4 + ip.x*0.3 + ip.z*0.2) * 0.06 * position.y;`);
};
// two crossed quads per bush, instanced
const bushGeo = (() => {
  const a = new THREE.PlaneGeometry(1, 1); a.translate(0, 0.5, 0);
  const b = a.clone(); b.rotateY(Math.PI / 2);
  const c = a.clone(); c.rotateY(Math.PI / 4);
  const g = new THREE.BufferGeometry();
  const merge = [a, b, c];
  const pos = [], uv = [], nor = [], idx = []; let off = 0;
  for (const m of merge) {
    pos.push(...m.attributes.position.array); uv.push(...m.attributes.uv.array);
    // normals pointing up so cards are lit like a soft canopy (no black backsides)
    for (let i = 0; i < m.attributes.position.count; i++) nor.push(0, 1, 0);
    idx.push(...Array.from(m.index.array, (i) => i + off)); off += m.attributes.position.count;
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
})();
const bushSpots = [];
function addBushCluster(cx, cz, radius, y, n, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius;
    bushSpots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: y + Math.random() * 1.2, s: size * (0.7 + Math.random() * 0.6), rot: Math.random() * 6.28 });
  }
}

// ---------------- palms ----------------
const frondMat = new THREE.MeshStandardMaterial({ map: T.frond, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55 });
frondMat.onBeforeCompile = (s) => {
  s.uniforms.uTime = causticUniforms.uTime;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float tip = uv.x; transformed.y += sin(uTime*1.7 + position.z*0.4 + float(gl_VertexID)*0.0) * 0.18 * tip * tip;`);
};
const trunkTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 64, 0); grd.addColorStop(0, '#6b4a2e'); grd.addColorStop(0.5, '#a07a52'); grd.addColorStop(1, '#6b4a2e');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = 'rgba(40,25,10,0.45)'; g.fillRect(0, y, 64, 3); g.fillStyle = 'rgba(255,230,190,0.18)'; g.fillRect(0, y + 3, 64, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t;
})();
const trunkMat = new THREE.MeshStandardMaterial({ map: T.bark, roughness: 0.9, color: '#d8cbb8' });
function frondGeo() {
  // a long curved ribbon, the frond texture runs along x (uv.x 0 = stem)
  const L = 5.2, Wd = 1.9, segs = 10;
  const g = new THREE.PlaneGeometry(L, Wd, segs, 2);
  g.translate(L / 2, 0, 0);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const t = x / L;
    p.setY(i, Math.sin(t * Math.PI * 0.55) * 1.1 - t * t * 2.6 - Math.abs(z) * 0.25);
  }
  g.computeVertexNormals();
  return g;
}
const FROND = frondGeo();
function palm(x, z, lean = 0.25, height = 9, rot = 0) {
  const y0 = heightAt(x, z) - 0.3;
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 1.5, height * 0.35, 0), new THREE.Vector3(lean * 4, height * 0.7, 0), new THREE.Vector3(lean * 6.5, height, 0),
  ]);
  const tube = new THREE.TubeGeometry(curve, 24, 0.28, 10, false);
  // taper the trunk
  const tp = tube.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const ring = Math.floor(i / 11) / 24;
    const c = curve.getPoint(ring);
    const v = new THREE.Vector3(tp.getX(i), tp.getY(i), tp.getZ(i)).sub(c).multiplyScalar(1.35 - ring * 0.55).add(c);
    tp.setXYZ(i, v.x, v.y, v.z);
  }
  tube.computeVertexNormals();
  // u around the trunk, v along it (one bark tile per ~0.9 m), plus a flared base
  const tuv = tube.attributes.uv;
  for (let i = 0; i < tuv.count; i++) { const along = tuv.getX(i), around = tuv.getY(i); tuv.setXY(i, around * 2, along * height / 0.9); }
  for (let i = 0; i < tp.count; i++) { const ring = Math.floor(i / 11) / 24; if (ring < 0.08) { const c = curve.getPoint(ring); const f = 1 + (0.08 - ring) * 6; const v = new THREE.Vector3(tp.getX(i), tp.getY(i), tp.getZ(i)).sub(c); tp.setXYZ(i, c.x + v.x * f, c.y + v.y, c.z + v.z * f); } }
  tube.computeVertexNormals();
  const trunk = new THREE.Mesh(tube, trunkMat);
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);
  const top = curve.getPoint(1);
  const crown = new THREE.Group(); crown.position.copy(top); g.add(crown);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const f = new THREE.Mesh(FROND, frondMat);
    f.rotation.y = (i / n) * Math.PI * 2 + Math.random() * 0.3;
    f.rotation.z = 0.25 + Math.random() * 0.3 - (i % 3 === 0 ? 0.35 : 0);
    f.scale.setScalar(0.85 + Math.random() * 0.35);
    f.castShadow = true;
    crown.add(f);
  }
  // coconuts
  const nutMat = new THREE.MeshStandardMaterial({ color: '#5d6b2a', roughness: 0.5 });
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), nutMat); c.position.set(Math.cos(i * 1.7) * 0.35, -0.35, Math.sin(i * 1.7) * 0.35); c.castShadow = true; crown.add(c); }
  g.position.set(x, y0, z);
  g.rotation.y = rot;
  scene.add(g);
  solids.push({ x, z, r: 0.45 });
  return g;
}

// ---------------- stilt village ----------------
const woodMat = new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.75 });
const thatchMat = new THREE.MeshStandardMaterial({ map: T.thatch, roughness: 0.9 });
const lanternMat = new THREE.MeshStandardMaterial({ color: '#ffb45c', emissive: '#ff9a3c', emissiveIntensity: 3.2, roughness: 0.4 });
const lanterns = [];
const beachLanterns = [];
function boxUV(w, h, d, m, rep = 0.5) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv; const p = g.attributes.position; const n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const u = ax > 0.5 ? p.getZ(i) : p.getX(i); const v = ay > 0.5 ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u * rep, v * rep);
  }
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}
function stiltHut(x, z, rot, s = 1) {
  const g = new THREE.Group();
  const deckY = 2.6;
  for (const [px, pz] of [[-2.6, -2.2], [2.6, -2.2], [-2.6, 2.2], [2.6, 2.2], [0, -2.2], [0, 2.2]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, deckY + 3, 8), woodMat); post.position.set(px, deckY / 2 - 1.5, pz); post.castShadow = true; g.add(post);
  }
  const deck = boxUV(6.6, 0.25, 5.6, woodMat); deck.position.y = deckY; g.add(deck);
  const walls = boxUV(4.6, 2.6, 3.8, woodMat); walls.position.y = deckY + 1.4; g.add(walls);
  // pitched thatch roof with upturned Thai-style eaves
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.6, 0); roofShape.quadraticCurveTo(-1.0, 0.7, 0, 3.6); roofShape.quadraticCurveTo(1.0, 0.7, 3.6, 0); roofShape.lineTo(3.9, 0.35); roofShape.lineTo(3.4, -0.1); roofShape.lineTo(-3.4, -0.1); roofShape.lineTo(-3.9, 0.35); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 5.2, bevelEnabled: false });
  roofGeo.translate(0, 0, -2.6);
  const rp = roofGeo.attributes.position, ruv = roofGeo.attributes.uv;
  for (let i = 0; i < ruv.count; i++) ruv.setXY(i, rp.getZ(i) * 0.35, rp.getY(i) * 0.6 + Math.abs(rp.getX(i)) * 0.3);
  const roof = new THREE.Mesh(roofGeo, thatchMat); roof.position.y = deckY + 2.7; roof.castShadow = true; roof.receiveShadow = true; g.add(roof);
  // second, smaller tier on top (layered Thai roof)
  const roof2 = new THREE.Mesh(roofGeo, thatchMat); roof2.scale.set(0.55, 0.6, 0.75); roof2.position.y = deckY + 4.9; roof2.castShadow = true; g.add(roof2);
  // gold finials (chofa) curling up from both ends of the ridge, and gold-red gable panels
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.85, roughness: 0.25, emissive: '#5a3a00', emissiveIntensity: 0.3 });
  const red = new THREE.MeshStandardMaterial({ color: '#b3262f', roughness: 0.5 });
  for (const sz of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 16, Math.PI * 1.2), gold);
    horn.position.set(0, deckY + 7.1, sz * 1.95); horn.rotation.set(0, Math.PI / 2, -0.4); horn.castShadow = true; g.add(horn);
    const panel = new THREE.Mesh(new THREE.ShapeGeometry((() => { const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(0, 1.9); sh.lineTo(1.6, 0); sh.closePath(); return sh; })()), red);
    panel.position.set(0, deckY + 3.0, sz * 2.62); if (sz < 0) panel.rotation.y = Math.PI; g.add(panel);
    const inner = new THREE.Mesh(new THREE.ShapeGeometry((() => { const sh = new THREE.Shape(); sh.moveTo(-1.0, 0.25); sh.lineTo(0, 1.45); sh.lineTo(1.0, 0.25); sh.closePath(); return sh; })()), gold);
    inner.position.copy(panel.position); inner.position.z += sz * 0.01; inner.rotation.copy(panel.rotation); g.add(inner);
    for (const sx of [-1, 1]) { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 8), gold); tip.position.set(sx * 3.75, deckY + 3.15, sz * 2.62); tip.rotation.z = -sx * 0.9; g.add(tip); }
  }
  // flower garland strung along the front eave
  const fcols = ['#ffffff', '#ffd23f', '#ff5a8a', '#ff8a3d'];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16; const fx = -3.2 + t * 6.4; const fy = deckY + 2.45 - Math.sin(t * Math.PI) * 0.45;
    const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshStandardMaterial({ color: fcols[i % 4], roughness: 0.6, emissive: fcols[i % 4], emissiveIntensity: 0.15 }));
    fl.position.set(fx, fy, 2.75); g.add(fl);
  }
  // deck railings
  const railMat = woodMat;
  for (const [rx, rz, len, ry] of [[0, 2.7, 6.4, 0], [-3.2, 0, 5.4, Math.PI / 2], [3.2, 0, 5.4, Math.PI / 2]]) {
    const rail = boxUV(len, 0.1, 0.1, railMat); rail.position.set(rx, deckY + 0.9, rz); rail.rotation.y = ry; g.add(rail);
    for (let k = -len / 2; k <= len / 2; k += 0.8) { const b = boxUV(0.08, 0.9, 0.08, railMat); b.position.set(rx + Math.cos(ry) * k, deckY + 0.45, rz - Math.sin(ry) * k); g.add(b); }
  }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.8), new THREE.MeshStandardMaterial({ color: '#2a1a10', emissive: '#ff8a3c', emissiveIntensity: 0.25 }));
  door.position.set(0, deckY + 1.05, 1.92); g.add(door);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ffb25c', emissiveIntensity: 1.6 }));
  win.position.set(1.5, deckY + 1.7, 1.92); g.add(win);
  // railings + lanterns hanging from the eaves
  for (const sx of [-1, 1]) {
    const lt = new THREE.Group(); lt.position.set(sx * 2.9, deckY + 2.5, 2.4);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5), woodMat); cord.position.y = 0.25; lt.add(cord);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), lanternMat); body.scale.y = 1.3; lt.add(body);
    g.add(lt); lanterns.push(lt);
  }
  g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s);
  scene.add(g);
  return g;
}
function walkway(x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const g = new THREE.Group();
  const deck = boxUV(1.6, 0.18, len, woodMat); deck.position.y = 2.6; g.add(deck);
  for (let i = 0; i <= len; i += 3) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5, 6), woodMat); p.position.set(s * 0.75, 0.6, -len / 2 + i); p.castShadow = true; g.add(p); }
  g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
  g.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  scene.add(g);
}

// ---------------- longtail boat ----------------
function longtail(x, z, rot) {
  const g = new THREE.Group();
  const L = 9, Wd = 1.5;
  const hull = new THREE.BufferGeometry();
  const segs = 24, pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; const zz = -L / 2 + t * L;
    const w = Wd * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.6 * (t > 0.85 ? (1 - (t - 0.85) / 0.15) * 0.9 + 0.1 : 1);
    const rise = t > 0.7 ? Math.pow((t - 0.7) / 0.3, 2.2) * 2.4 : 0;
    pos.push(-w, 0.9 + rise, zz, -w * 0.6, 0.15 + rise * 0.6, zz, 0, 0 + rise * 0.5, zz, w * 0.6, 0.15 + rise * 0.6, zz, w, 0.9 + rise, zz);
    if (i < segs) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a + 5; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hull.setIndex(idx); hull.computeVertexNormals();
  const hm = new THREE.Mesh(hull, new THREE.MeshStandardMaterial({ map: T.wood, side: THREE.DoubleSide, roughness: 0.6 }));
  hm.castShadow = true; g.add(hm);
  // colorful ribbons on the bow
  const cols = ['#ff3b6b', '#ffd23f', '#3bc6ff', '#7cff6b', '#ff8a3d'];
  const ribbons = [];
  cols.forEach((c, i) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.4, 1, 6), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.5 }));
    r.position.set(-0.25 + i * 0.12, 2.6, L / 2 - 0.25); r.geometry.translate(0, -0.7, 0); g.add(r); ribbons.push(r);
  });
  // canopy
  const can = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3, 16, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#2f6fb0', side: THREE.DoubleSide, roughness: 0.7 }));
  can.geometry = new THREE.CylinderGeometry(0.85, 0.85, 3, 16, 1, true, -Math.PI / 2, Math.PI); can.rotation.x = -Math.PI / 2; can.position.set(0, 1.5, -0.5); g.add(can);
  // long tail engine pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4), new THREE.MeshStandardMaterial({ color: '#555', metalness: 0.7, roughness: 0.3 }));
  pole.rotation.x = Math.PI / 2 - 0.2; pole.position.set(0, 0.6, -L / 2 - 1.4); g.add(pole);
  g.position.set(x, -0.15, z); g.rotation.y = rot;
  g.userData.ribbons = ribbons;
  scene.add(g);
  return g;
}

// ---------------- magical creatures ----------------
// Lantern jellyfish: glowing bells that drift above the lagoon
const jellies = [];
const jellyMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uTime: causticUniforms.uTime, uCol: { value: new THREE.Color('#ffb36b') } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv=uv; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: `uniform vec3 uCol; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
    void main(){ float rim = pow(1.0 - abs(dot(vN, vV)), 1.6); float core = smoothstep(0.0, 0.9, vUv.y);
      float stripes = 0.75 + 0.25 * sin(vUv.x * 50.0);
      vec3 c = uCol * (0.35 + rim * 1.6) * stripes + vec3(1.0,0.95,0.8) * core * 0.25;
      gl_FragColor = vec4(c * 2.2, 0.62 + rim * 0.35); }`,
});
const tentMat = new THREE.LineBasicMaterial({ color: '#ffd6a3', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending });
function jelly(x, y, z, s, hue) {
  const g = new THREE.Group();
  const bell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), jellyMat.clone());
  bell.material.uniforms.uCol.value = new THREE.Color().setHSL(hue, 0.95, 0.5);
  bell.material.uniforms.uTime = causticUniforms.uTime;
  g.add(bell);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(hue, 0.9, 0.8) }));
  inner.position.y = 0.35; g.add(inner);
  const tents = [];
  const tcol = new THREE.Color().setHSL(hue, 0.9, 0.72);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, len = 2.2 + Math.random() * 1.8;
    const tm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: causticUniforms.uTime, uPh: { value: Math.random() * 10 }, uCol: { value: tcol }, uLen: { value: len } },
      vertexShader: `uniform float uTime; uniform float uPh; uniform float uLen; varying float vT; varying float vX;
        void main(){ vec3 p = position; float t = -p.y / uLen; vT = t; vX = uv.x;
          p.x += sin(uTime * 1.6 + uPh + t * 5.0) * 0.22 * t; p.z += cos(uTime * 1.3 + uPh * 1.7 + t * 4.0) * 0.18 * t;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform vec3 uCol; varying float vT; varying float vX;
        void main(){ float edge = 1.0 - abs(vX - 0.5) * 2.0; float a = pow(edge, 2.0) * pow(1.0 - vT, 1.6) * 0.32;
          gl_FragColor = vec4(uCol * (0.6 + (1.0 - vT) * 0.6), a); }`,
    });
    for (const rot of [0, Math.PI / 2]) {
      const geo = new THREE.PlaneGeometry(0.09 + Math.random() * 0.05, len, 1, 18); geo.translate(0, -len / 2, 0);
      const m = new THREE.Mesh(geo, tm); m.rotation.y = rot + a; m.position.set(Math.cos(a) * (0.35 + Math.random() * 0.4), 0.15, Math.sin(a) * (0.35 + Math.random() * 0.4));
      g.add(m);
    }
  }
  const light = new THREE.PointLight(new THREE.Color().setHSL(hue, 0.8, 0.6), 6, 14, 2);
  light.position.y = 0.2; g.add(light);
  g.position.set(x, y, z); g.scale.setScalar(s);
  g.userData = { base: new THREE.Vector3(x, y, z), phase: Math.random() * 10, tents, bell };
  scene.add(g); jellies.push(g);
}

// Garden turtle: a gentle giant resting in the lagoon with a tiny island on its back
function gardenTurtle(x, z, rot) {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ map: T.rock, color: '#6f8f55', roughness: 0.6 });
  // shell with raised scutes: each vertex finds its nearest plate center, grooves sink between plates
  const shellGeo = new THREE.SphereGeometry(6, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2);
  const centers = [new THREE.Vector3(0, 1, 0)];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; centers.push(new THREE.Vector3(Math.cos(a) * 0.62, 0.78, Math.sin(a) * 0.62).normalize()); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; centers.push(new THREE.Vector3(Math.cos(a) * 0.95, 0.3, Math.sin(a) * 0.95).normalize()); }
  const sp = shellGeo.attributes.position; const scol = new Float32Array(sp.count * 3);
  const cA = new THREE.Color('#7da35a'), cB = new THREE.Color('#4f6b34'), cG = new THREE.Color('#33421f'), cRim = new THREE.Color('#c9b27a'), cc = new THREE.Color();
  const v = new THREE.Vector3();
  for (let i = 0; i < sp.count; i++) {
    v.set(sp.getX(i), sp.getY(i), sp.getZ(i)).normalize();
    let d1 = 9, d2 = 9, idx = 0;
    centers.forEach((c, k) => { const d = v.distanceTo(c); if (d < d1) { d2 = d1; d1 = d; idx = k; } else if (d < d2) d2 = d; });
    const edge = Math.min(1, (d2 - d1) * 9);
    const bump = 1 + edge * 0.05 + Math.max(0, 1 - d1 * 3) * 0.03;
    const rim = v.y < 0.12 ? 1.06 : 1;
    sp.setXYZ(i, sp.getX(i) * bump * rim, sp.getY(i) * bump, sp.getZ(i) * bump * rim);
    cc.copy(idx % 2 ? cA : cB).lerp(cG, 1 - edge); if (v.y < 0.12) cc.copy(cRim);
    scol[i * 3] = cc.r; scol[i * 3 + 1] = cc.g; scol[i * 3 + 2] = cc.b;
  }
  shellGeo.setAttribute('color', new THREE.BufferAttribute(scol, 3));
  shellGeo.computeVertexNormals();
  const shell = new THREE.Mesh(shellGeo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.3 }));
  shell.scale.set(1.25, 0.55, 1.0); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  const skin = new THREE.MeshPhysicalMaterial({ color: '#8fc0a0', roughness: 0.45, clearcoat: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#e6ffe0') });
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.9, 32, 24), skin); head.scale.set(1, 0.85, 1.25); head.position.set(0, 0.6, 8.2); head.castShadow = true; g.add(head);
  for (let k = 0; k < 6; k++) { const hs = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: '#5f8f72' })); const a = k * 1.1; hs.position.set(Math.cos(a) * 1.1, 1.6 + Math.sin(a) * 0.3, 7.6 + Math.sin(a * 2) * 0.5); hs.scale.set(1, 0.3, 1); g.add(hs); }
  for (const s2 of [-1, 1]) { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff9aa2', transparent: true, opacity: 0.45 })); ch.position.set(1.35 * s2, 0.65, 9.2); ch.scale.z = 0.4; g.add(ch); }
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(1.2, 2, 8, 16), skin); neck.rotation.x = Math.PI / 2 - 0.2; neck.position.set(0, 0.1, 6.6); g.add(neck);
  // big friendly eyes with eyelids
  for (const s of [-1, 1]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.1, clearcoat: 1 }));
    ew.position.set(1.05 * s, 1.25, 9.35); g.add(ew);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#1d2a22', roughness: 0.05, clearcoat: 1 }));
    ep.position.set(1.12 * s, 1.27, 9.72); g.add(ep);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); gl.position.set(1.0 * s, 1.4, 9.95); g.add(gl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), skin); lid.position.copy(ew.position); lid.rotation.x = -0.35; g.add(lid);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.07, 8, 20, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: '#3d5a46' }));
  smile.rotation.set(0.3, 0, Math.PI + 0.3); smile.position.set(0, 0.35, 10.1); g.add(smile);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 16), skin); fl.scale.set(2.0, 0.28, 0.85); fl.position.set(sx * 7.2, -0.1, sz * 3.4); fl.rotation.y = sz * sx * 0.55 + (sz > 0 ? -0.3 * sx : 0); fl.castShadow = true; g.add(fl);
    // spots on the flippers
    for (let k = 0; k < 3; k++) { const spt = new THREE.Mesh(new THREE.CircleGeometry(0.28 - k * 0.05, 12), new THREE.MeshStandardMaterial({ color: '#5f8f72' })); spt.rotation.x = -Math.PI / 2; spt.position.set(sx * (6.2 + k * 0.9), 0.36, sz * 3.4 + (k - 1) * 0.3); g.add(spt); }
  }
  // mini garden on the shell: a palm, bushes and a little waterfall pool
  g.position.set(x, -0.3, z); g.rotation.y = rot;
  scene.add(g);
  const local = (lx, lz) => new THREE.Vector3(lx, 0, lz).applyEuler(new THREE.Euler(0, rot, 0)).add(new THREE.Vector3(x, 0, z));
  const pt = local(0.8, -0.5);
  const p = palm(pt.x, pt.z, 0.18, 6, rot + 1); p.position.y = 2.6; p.scale.setScalar(0.75);
  addBushCluster(x, z, 4.2, 2.1, 22, 2.2);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6, 1, 8), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: causticUniforms.uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uTime; varying vec2 vUv; void main(){ float s = 0.6 + 0.4*sin(vUv.y*40.0 + uTime*12.0 + sin(vUv.x*20.0)*2.0); float a = smoothstep(0.0,0.2,vUv.x)*smoothstep(1.0,0.8,vUv.x); gl_FragColor = vec4(vec3(0.85,0.97,1.0)*s*1.3, a*0.85); }',
  }));
  const fp = local(3.6, 3.0); fall.position.set(fp.x, 1.6, fp.z); fall.rotation.y = rot + 0.9; fall.rotation.x = -0.35;
  scene.add(fall);
  g.userData = { head, baseY: g.position.y };
  return g;
}

// Fireflies / spirit motes: glowing points drifting over the beach
function makeGlowSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,220,1)'); grd.addColorStop(0.25, 'rgba(255,220,140,0.8)'); grd.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const flyGeo = new THREE.BufferGeometry();
const NF = QUALITY.flies;
const flyPos = new Float32Array(NF * 3), flySeed = new Float32Array(NF);
for (let i = 0; i < NF; i++) {
  flyPos[i * 3] = (Math.random() - 0.5) * 140; flyPos[i * 3 + 2] = -20 + Math.random() * 60; flyPos[i * 3 + 1] = 1 + Math.random() * 6;
  flySeed[i] = Math.random() * 100;
}
flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
flyGeo.setAttribute('seed', new THREE.BufferAttribute(flySeed, 1));
const flyMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: causticUniforms.uTime, uMap: { value: makeGlowSprite() }, uScale: { value: innerHeight * QUALITY.dpr } },
  vertexShader: `attribute float seed; uniform float uTime; uniform float uScale; varying float vA;
    void main(){ vec3 p = position; p.x += sin(uTime*0.3+seed)*3.0; p.y += sin(uTime*0.7+seed*1.3)*0.8; p.z += cos(uTime*0.25+seed*0.7)*3.0;
      vA = 0.35 + 0.65 * pow(0.5+0.5*sin(uTime*2.0+seed*5.0), 3.0);
      vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = min(uScale * 0.06 / -mv.z, uScale * 0.012); vA *= smoothstep(2.0, 6.0, -mv.z); }`,
  fragmentShader: 'uniform sampler2D uMap; varying float vA; void main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(c.rgb*2.2, c.a*vA); }',
});
scene.add(new THREE.Points(flyGeo, flyMat));

// ---------------- compose the bay ----------------
// karst cliffs framing the bay
karst(-95, -70, 22, 70, 1.3);
karst(-60, -150, 16, 60, 2.1);
karst(105, -60, 26, 82, 3.7);
karst(70, -175, 14, 48, 5.2);
karst(-150, -66, 28, 70, 6.1);
karst(-240, -80, 22, 62, 10.3);
karst(-345, -62, 26, 70, 11.7);
karst(238, -42, 24, 66, 12.9);
karst(-305, 118, 22, 58, 13.4);
karst(248, 128, 20, 54, 14.2);
karst(150, 10, 30, 75, 7.4);
karst(15, -260, 20, 55, 8.8);
karst(-30, -330, 26, 70, 9.1);

// palms along the crescent, leaning to the sea
const palmSpots = [[-38, 4, 0.35], [-26, 0, 0.45], [-12, 6, 0.3], [6, 2, 0.4], [22, 3, 0.5], [36, 8, 0.3], [52, 12, 0.45], [-52, 10, 0.4], [-64, 18, 0.3], [64, 22, 0.35]];
for (const [x, z, lean] of palmSpots) {
  const sz = shoreZ(x);
  const toSea = Math.atan2(0, -1);
  palm(x, sz + z, lean, 8 + Math.random() * 4, toSea + Math.PI / 2 + (Math.random() - 0.5) * 0.8);
}
// jungle edge behind the beach + bushes scattered on the sand
for (let i = 0; i < QUALITY.bushes; i++) {
  const x = (Math.random() - 0.5) * 230;
  const d = (Math.abs(x) < 45 ? 20 : 16) + Math.random() * 70;
  const z = shoreZ(x) + d;
  if (z > 160) continue;
  bushSpots.push({ x, z, y: heightAt(x, z) - 0.2, s: 2.2 + Math.random() * 2.8 + d * 0.03, rot: Math.random() * 6.28 });
}
// headlands on both sides: dense jungle down to the water
for (let i = 0; i < QUALITY.bushes * 0.8; i++) {
  const side = Math.random() < 0.5 ? -1 : 1;
  const x = side * (62 + Math.random() * 100);
  const z = shoreZ(x) + 2 + Math.random() * 90;
  const h = heightAt(x, z);
  if (h < 1.2 || z > 170) continue;
  bushSpots.push({ x, z, y: h - 0.3, s: 2.6 + Math.random() * 3.4, rot: Math.random() * 6.28 });
}
// background palms rising out of the jungle (instanced so it stays cheap)
{
  const crownParts = [];
  for (let i = 0; i < 9; i++) {
    const g = FROND.clone();
    g.applyMatrix4(new THREE.Matrix4().makeRotationZ(0.3 + (i % 3) * 0.12 - (i % 3 === 0 ? 0.35 : 0)));
    g.applyMatrix4(new THREE.Matrix4().makeRotationY((i / 9) * Math.PI * 2));
    crownParts.push(g);
  }
  const crownGeo = mergeGeometries(crownParts);
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 10, 8, 4); trunkGeo.translate(0, 5, 0);
  { const uv = trunkGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 11); }
  crownGeo.translate(0, 10, 0);
  const spots = [];
  for (let i = 0; i < 260 && spots.length < 70; i++) {
    const x = (Math.random() - 0.5) * 320; const z = shoreZ(x) + 14 + Math.random() * 90;
    const h = heightAt(x, z);
    if (h < 1.5 || z > 160) continue;
    if (Math.abs(x) < 45 && z < shoreZ(x) + 22) continue; // keep the camera's beach open
    if (keepClear(x, z, 2.5)) continue;
    spots.push({ x, z, y: h - 0.5, s: 0.8 + Math.random() * 0.7, r: Math.random() * 6.28, lean: (Math.random() - 0.5) * 0.25 });
  }
  // palms over the outer lands too: the east coast and meadows, the dry hills around the mangroves
  const outerPalms = 70 + Math.round(QUALITY.bushes * 0.5);
  for (let i = 0; i < 2000 && spots.length < outerPalms; i++) {
    const x = WORLD.x0 + 20 + Math.random() * (W - 40), z = -30 + Math.random() * 175;
    if (Math.abs(x) < 132) continue;
    const h = heightAt(x, z); if (h < 1.0 || h > 24) continue;
    if (Math.hypot(x - MARKET.x, z - MARKET.z) < 25 || road2At(x, z).d < 6 || riverAt(x, z).d < 12 || inTown(x, z)) continue;
    spots.push({ x, z, y: h - 0.5, s: 0.8 + Math.random() * 0.8, r: Math.random() * 6.28, lean: (Math.random() - 0.5) * 0.3 });
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, frondMat, spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  spots.forEach((sp, i) => {
    q.setFromEuler(new THREE.Euler(sp.lean, sp.r, sp.lean * 0.5));
    m4.compose(new THREE.Vector3(sp.x, sp.y, sp.z), q, new THREE.Vector3(sp.s, sp.s * (0.9 + Math.random() * 0.4), sp.s));
    trunks.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4);
  });
  trunks.castShadow = crowns.castShadow = true;
  scene.add(trunks, crowns);
}
for (let i = 0; i < 26; i++) { const x = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 50); const z = shoreZ(x) + 4 + Math.random() * 8; bushSpots.push({ x, z, y: heightAt(x, z) - 0.15, s: 1.4 + Math.random() * 1.2, rot: Math.random() * 6.28 }); }

// glowing paper lanterns on bamboo poles along the beach
{
  const bamboo = new THREE.MeshStandardMaterial({ color: '#b89a55', roughness: 0.6 });
  const lampCols = ['#ffb45c', '#ff7a8a', '#ffd36b', '#ff9a3c'];
  const xs = [-46, -30, -16, -2, 12, 26, 40];
  xs.forEach((x, i) => {
    const z = shoreZ(x) + 9 + (i % 2) * 3;
    const y0 = heightAt(x, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 8), bamboo);
    pole.position.set(x, y0 + 1.7, z); pole.castShadow = true; scene.add(pole);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), bamboo);
    arm.rotation.z = Math.PI / 2; arm.position.set(x + 0.4, y0 + 3.3, z); scene.add(arm);
    const lt = new THREE.Group(); lt.position.set(x + 0.8, y0 + 2.95, z);
    const col = lampCols[i % lampCols.length];
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 3.5, roughness: 0.5 }));
    body.scale.y = 1.25; lt.add(body);
    for (const yy of [-0.42, 0.42]) { const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), bamboo); rim.position.y = yy; lt.add(rim); }
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 6), new THREE.MeshStandardMaterial({ color: '#d13b3b' })); tassel.position.y = -0.65; tassel.rotation.x = Math.PI; lt.add(tassel);
    let pl = null;
    if (i % 2 === 0) { pl = new THREE.PointLight(col, 8, 12, 2); lt.add(pl); }
    scene.add(lt); lanterns.push(lt);
    beachLanterns.push({ group: lt, body, light: pl, x, z, lit: false });
  });
  // a few mossy rocks and shells at the waterline
  const mossRock = new THREE.MeshStandardMaterial({ map: T.rock, color: '#b6ab98', roughness: 0.8 });
  for (let i = 0; i < 18; i++) {
    const x = (Math.random() - 0.5) * 150; const z = shoreZ(x) + (Math.random() - 0.3) * 6;
    const rs = 0.6 + Math.random() * 1.4;
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), mossRock);
    r.position.set(x, heightAt(x, z) - 0.2, z); r.rotation.set(Math.random(), Math.random() * 6, Math.random()); r.scale.y = 0.6;
    r.castShadow = true; r.receiveShadow = true; scene.add(r);
    solids.push({ x, z, r: rs * 0.85 });
  }
  const shellCols = ['#ffd9e0', '#fff1d6', '#ffc7a8'];
  for (let i = 0; i < 40; i++) {
    const x = (Math.random() - 0.5) * 120; const z = shoreZ(x) + 1 + Math.random() * 10;
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.08, 9), new THREE.MeshStandardMaterial({ color: shellCols[i % 3], roughness: 0.3 }));
    sh.position.set(x, heightAt(x, z) + 0.03, z); sh.rotation.y = Math.random() * 6; scene.add(sh);
  }
}

// ---------------- grass on every green patch ----------------
grassField(scene, {
  count: { low: 6000, medium: 16000, high: 34000 }[Q],
  uTime: causticUniforms.uTime,
  accept: () => {
    // half the tufts carpet the clearings and path edges up the hill
    if (Math.random() < 0.45) {
      const P = Math.random() < 0.6 ? TEMPLE : CASTLE;
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * P.r * 1.05;
      const x = P.x + Math.cos(a) * rr, z = P.z + Math.sin(a) * rr;
      if (Math.hypot(x - P.x, z - P.z) < 11 || PATHS.some((S) => z > S.z0 - 3 && z < S.z1 + 3 && Math.abs(x - pathX(z)) < PATH.w)) return null;
      return { x, y: heightAt(x, z) - 0.03, z };
    }
    const x = (Math.random() - 0.5) * 220, z = -10 + Math.random() * 90;
    const d = z - shoreZ(x); const h = heightAt(x, z);
    if (d < 10.5 || h < 1.0 || h > 9) return null;
    if (z > PATH.z0 - 3 && Math.abs(x - pathX(z)) < PATH.w) return null;
    if (Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 15 || roadAt(x, z).d < ROAD.w || road2At(x, z).d < 5.5) return null;
    // thinner where the sand fades into grass
    if (d < 14 && Math.random() > (d - 10.5) / 3.5) return null;
    return { x, y: h - 0.03, z };
  },
});

// ---------------- Meshy models ----------------
const boats = [];
const creatures = [];
const gltf = new GLTFLoader(manager);
// load a model, scale it so its largest size (or height) matches `size`, sit its base at y = 0
function model(name, { size, by = 'height', x, z, y = null, rot = 0, onLoad }) {
  gltf.load(`assets/models/${name}.glb`, (g) => {
    const root = g.scene;
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.envMapIntensity = 0.8; } } });
    const box = new THREE.Box3().setFromObject(root);
    const dim = box.getSize(new THREE.Vector3());
    const k = size / (by === 'height' ? dim.y : Math.max(dim.x, dim.z));
    root.scale.setScalar(k);
    const box2 = new THREE.Box3().setFromObject(root);
    const c = box2.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    root.position.set(-c.x, -box2.min.y, -c.z);
    holder.add(root);
    holder.position.set(x, y === null ? heightAt(x, z) : y, z);
    holder.rotation.y = rot;
    holder.userData.file = name;
    scene.add(holder);
    onLoad && onLoad(holder);
  }, undefined, () => console.warn('model missing', name));
}
// stilt village on the right side of the bay (stilts stand in the shallow water)
// sculpted limestone cliffs from Meshy (three designs, rotated and scaled so no two look alike)
karstQueue.forEach((k, i) => {
  model(`karst-${(i % 3) + 1}`, { size: k.h * 1.05, x: k.x, z: k.z, y: -3.5, rot: k.seed * 2.3, onLoad: (hld) => {
    k.m.visible = false;
    // keep the width close to the placeholder so the composition stays the same
    const box = new THREE.Box3().setFromObject(hld); const w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    const sx = (k.r * 2.3) / w; hld.scale.x *= sx; hld.scale.z *= sx;
  } });
});
model('hut', { size: 9, x: 48, z: -18, y: -1.2, rot: -0.9 });
model('hut', { size: 10, x: 63, z: -31, y: -1.4, rot: -1.3 });
model('hut', { size: 8.5, x: 38, z: -40, y: -1.6, rot: -0.3 });
// longtail boats bobbing in the lagoon
model('boat', { size: 10, by: 'length', x: 8, z: -24, y: -0.35, rot: 0.6, onLoad: (h) => boats.push(h) });
model('boat', { size: 10, by: 'length', x: 26, z: -56, y: -0.35, rot: -0.9, onLoad: (h) => boats.push(h) });
// the garden turtle resting in the lagoon, and the little white elephant on the beach
model('turtle', { size: 16, by: 'length', x: -22, z: -44, y: -3.4, rot: 0.5, onLoad: (h) => creatures.push({ h, kind: 'turtle', y0: h.position.y }) });
// ---------------- the kids (rigged + animated by Meshy) ----------------
const kids = [];
const CLIP_ORDER = ['idle', 'walk', 'run', 'jump', 'cheer', 'wave'];
// the second animation pack: shared moves plus each kid's personal ones
const MOVE_KEYS = [['crouch', 'crouch'], ['roll', 'roll'], ['hammer', 'hammer'], ['pick_up', 'pickup'], ['leap', 'leap'], ['backflip', 'backflip'],
  ['slide', 'slide'], ['victory', 'victory'], ['stylish', 'stylish'], ['spin_jump', 'spin'], ['handstand', 'handstand'], ['dance', 'dance'],
  ['unsteady', 'unsteady'], ['hop', 'hop'], ['happy_jump', 'happyjump'], ['sway', 'sway']];
// who each kid is when you play them: speed, jump, walking style, and their own tricks
const CLIMB_KEYS = [['climbing_up', 'climbup'], ['climb_up', 'climbup'], ['climbing_down', 'climbdown'], ['climb_left', 'climbleft'], ['climb_right', 'climbright'],
  ['ladder_climb_finish', 'topout'], ['climb_finish', 'topout'], ['crawl', 'crawl'], ['swim_forward', 'swim'], ['swim_idle', 'swimidle']];
const CLIMB_SPEED = { 'kid-gal': 1.25, 'kid-or': 1.55, 'kid-shai': 0.85 };
const PERSONA = {
  'kid-gal':  { run: 4.9, walk: 1.8, jump: 5.5, accel: 7, turn: 10, walkClip: 'walk', idleFlair: 'victory', trick: 'backflip', runJump: 'leap', dash: 'slide', airJump: false },
  'kid-or':   { run: 4.4, walk: 1.7, jump: 5.0, accel: 10, turn: 14, walkClip: 'stylish', idleFlair: 'dance', trick: 'cartwheel', runJump: 'spin', dash: 'roll', airJump: true },
  'kid-shai': { run: 3.0, walk: 1.2, jump: 4.0, accel: 5, turn: 9, walkClip: 'unsteady', idleFlair: 'sway', trick: 'happyjump', runJump: 'hop', dash: 'roll', airJump: false },
};
const ONE_SHOTS = new Set(['jump', 'wave', 'cheer', 'roll', 'hammer', 'pickup', 'leap', 'backflip', 'slide', 'victory', 'spin', 'handstand', 'cartwheel', 'hop', 'happyjump']);
const RING_COLORS = ['#3d8bff', '#ff5fa2'];
// a controller only counts as a player once someone actually presses something on it
const joined = [false, false];
const idleFor = [0, 0, 0];
let lastActive = 0;
function kid(name, { x, z, rot, mode, path, player = -1 }) {
  gltf.load(`assets/models/${name}-anim.glb`, (g) => {
    const root = g.scene;
    root.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    const holder = new THREE.Group(); holder.add(root);
    holder.position.set(x, heightAt(x, z), z); holder.rotation.y = rot;
    scene.add(holder);
    const mixer = new THREE.AnimationMixer(root);
    const clips = {};
    g.animations.forEach((c, i) => {
      const n = c.name.toLowerCase();
      const key = CLIP_ORDER.find((k) => n.includes(k)) || CLIP_ORDER[i] || `c${i}`;
      const a = mixer.clipAction(c);
      clips[key] = a;
    });
    // a soft colored ring on the ground marks which controller plays this kid
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }));
    ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.y = 0.04; holder.add(ringMesh);
    console.log(name, 'clips:', g.animations.map((c) => c.name));
    const k = { name, holder, mixer, clips, mode, path, player, ringMesh, toddler: name === 'kid-shai', t: Math.random() * 10, current: null, speed: 0, heading: rot, vy: 0, lift: 0, airborne: false, action: 0, actionKey: null,
      P: PERSONA[name], idleT: 0, airJumps: 0, crouch: false, dashT: 0, dashV: 0 };
    play(k, mode === 'walk' ? 'walk' : mode);
    kids.push(k);
    refreshRing(k);
    // personal moves arrive in a second, lighter file that shares the same skeleton
    gltf.load(`assets/models/${name}-moves.glb`, (g2) => {
      g2.animations.forEach((c) => {
        const n = c.name.toLowerCase();
        const hit = MOVE_KEYS.find(([sub]) => n.includes(sub));
        if (!hit) return;
        // keep the kid in place: the controller moves them, not the animation
        for (const tr of c.tracks) {
          if (!tr.name.endsWith('.position')) continue;
          const v = tr.values; const x0 = v[0], y0 = v[1], z0 = v[2];
          // flatten the two horizontal axes of the hips; keep the up axis for jumps and crouches
          let ry = 0, rz = 0; for (let i = 0; i < v.length; i += 3) { ry = Math.max(ry, Math.abs(v[i + 1] - y0)); rz = Math.max(rz, Math.abs(v[i + 2] - z0)); }
          const upIsZ = rz > ry * 1.5 && hit[1] !== 'roll' && hit[1] !== 'slide';
          for (let i = 0; i < v.length; i += 3) { v[i] = x0; if (upIsZ) v[i + 1] = y0; else v[i + 2] = z0; }
        }
        clips[hit[1]] = mixer.clipAction(c);
      });
    });
    // climbing, crawling and swimming: the controller moves the body, so pin the hips completely
    // (crawl and swim keep their low height)
    gltf.load(`assets/models/${name}-climb.glb`, (g3) => {
      g3.animations.forEach((c) => {
        const n = c.name.toLowerCase();
        const hit = CLIMB_KEYS.find(([sub]) => n.includes(sub));
        if (!hit || clips[hit[1]]) return;
        const low = hit[1] === 'crawl' || hit[1] === 'swim' || hit[1] === 'swimidle';
        for (const tr of c.tracks) {
          if (!tr.name.endsWith('.position')) continue;
          const v = tr.values; const x0 = v[0], y0 = v[1], z0 = v[2];
          let ry = 0, rz = 0; for (let i = 0; i < v.length; i += 3) { ry = Math.max(ry, Math.abs(v[i + 1] - y0)); rz = Math.max(rz, Math.abs(v[i + 2] - z0)); }
          const upIsZ = rz > ry * 1.5;
          for (let i = 0; i < v.length; i += 3) {
            v[i] = x0;
            if (!low) { v[i + 1] = y0; v[i + 2] = z0; } else if (upIsZ) v[i + 1] = y0; else v[i + 2] = z0;
          }
        }
        clips[hit[1]] = mixer.clipAction(c);
      });
    }, undefined, () => {});
    // sitting (motorbike, tuk-tuk), hanging from the zipline, climbing a rope; and the skating stride
    const pin = (c, keepUp) => { for (const tr of c.tracks) { if (!tr.name.endsWith('.position')) continue; const v = tr.values; const x0 = v[0], y0 = v[1], z0 = v[2];
      let ry = 0, rz = 0; for (let i = 0; i < v.length; i += 3) { ry = Math.max(ry, Math.abs(v[i + 1] - y0)); rz = Math.max(rz, Math.abs(v[i + 2] - z0)); }
      const upIsZ = rz > ry * 1.5; for (let i = 0; i < v.length; i += 3) { v[i] = x0; if (!keepUp) { v[i + 1] = y0; v[i + 2] = z0; } else if (upIsZ) v[i + 1] = y0; else v[i + 2] = z0; } } };
    gltf.load(`assets/models/${name}-ride.glb`, (g4) => g4.animations.forEach((c) => {
      const n = c.name.toLowerCase();
      const key = n.includes('sit') ? 'sit' : n.includes('hang') ? 'ropehang' : n.includes('rope') ? 'ropeclimb' : null;
      if (!key) return; pin(c, key === 'sit'); clips[key] = mixer.clipAction(c);
    }), undefined, () => {});
    // straddling the motorbike seat with both hands on the handlebars
    gltf.load(`assets/models/${name}-bike.glb`, (g6) => { const c = g6.animations[0]; if (!c) return; pin(c, true); clips.bike = mixer.clipAction(c); }, undefined, () => {});
    // Or's own trick: a real cartwheel (hands on the ground, legs over the top)
    if (name === 'kid-or') gltf.load(`assets/models/${name}-cartwheel.glb`, (g5) => { const c = g5.animations[0]; if (!c) return; pin(c, true); clips.cartwheel = mixer.clipAction(c); }, undefined, () => {});
  }, undefined, () => console.warn('kid model missing', name));
}
function refreshRing(k) {
  k.ringMesh.visible = k.player >= 0 && joined[k.player];
  if (k.player >= 0) k.ringMesh.material.color.set(RING_COLORS[k.player]);
}
function clipLen(k, key, fallback) { const a = k.clips[key]; return a ? a.getClip().duration : fallback; }
function play(k, key, fade = 0.3) {
  // in the water only the swimming clips make sense (a wave or a cheer looked like standing on the sea floor)
  if (k.swim && key !== 'swim' && key !== 'swimidle') key = k.speed > 0.3 ? 'swim' : 'swimidle';
  const a = k.clips[key] || k.clips[{ stylish: 'walk', unsteady: 'walk', crouch: 'walk', leap: 'jump', spin: 'jump', hop: 'jump', happyjump: 'jump', cartwheel: 'handstand', backflip: 'jump', handstand: 'cheer', victory: 'cheer', dance: 'cheer', sway: 'idle', roll: 'jump', slide: 'run' }[key]] || k.clips.idle;
  if (!a || k.current === a) return;
  const once = k.player >= 0 && ONE_SHOTS.has(key);
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once;
  a.reset().fadeIn(fade).play();
  if (k.current) k.current.fadeOut(fade);
  k.current = a;
}
function updateKids(dt) {
  for (const k of kids) {
    k.mixer.update(dt);
    k.t += dt;
    if (k.mode === 'walk' && k.path) {
      // stroll back and forth along the beach, pausing to look at the sea
      const [ax, bx, z0] = k.path; const L = Math.abs(bx - ax); const period = L / 1.1 + 4;
      const ph = (k.t % (period * 2)) / period; // 0..2
      const going = ph < 1; const u = going ? ph : 2 - ph;
      const walkPart = Math.min(1, u * period / (period - 4));
      const x = ax + (bx - ax) * walkPart;
      const z = shoreZ(x) + z0;
      const moving = walkPart < 1 && walkPart > 0;
      k.holder.position.set(x, heightAt(x, z), z);
      k.holder.rotation.y = moving ? (going ? Math.PI / 2 : -Math.PI / 2) * Math.sign(bx - ax) : 0.2;
      play(k, moving ? 'walk' : 'wave');
    }
  }
}
kid('kid-gal', { x: -2, z: shoreZ(-2) + 7, rot: Math.PI, mode: 'idle', player: 0 });
kid('kid-or', { x: 1.5, z: shoreZ(1.5) + 7, rot: Math.PI, mode: 'idle', player: 1 });
kid('kid-shai', { x: -9.5, z: shoreZ(-9.5) + 7.5, rot: -0.25, mode: 'cheer' });
solids.push({ x: -8, z: shoreZ(-8) + 6, r: 0.9 });
model('elephant', { size: 1.75, x: -8, z: shoreZ(-8) + 6, rot: -0.4, onLoad: (h) => creatures.push({ h, kind: 'elephant', y0: h.position.y }) });

// ================= the highlands: jungle gate, path challenges, spirit houses, temple, waterfalls, castle =================
// fit a model into a box (length along its own x, height, depth): used for logs and roots that must span the path
function modelFit(name, { L, H, D, x, z, y = null, rot = 0, onLoad }) {
  gltf.load(`assets/models/${name}.glb`, (g) => {
    const root = g.scene;
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const dim = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
    root.scale.set(L / dim.x, H / dim.y, (D || L * dim.z / dim.x) / dim.z);
    const b2 = new THREE.Box3().setFromObject(root); const c = b2.getCenter(new THREE.Vector3());
    root.position.set(-c.x, -b2.min.y, -c.z);
    const holder = new THREE.Group(); holder.add(root);
    holder.position.set(x, y === null ? heightAt(x, z) : y, z); holder.rotation.y = rot;
    scene.add(holder); onLoad && onLoad(holder);
  }, undefined, () => console.warn('model missing', name));
}
const pathSlope = (z) => (pathX(z + 0.5) - pathX(z - 0.5));
// a shimmering curtain of magic vines that blocks a passage until the story opens it
const curtainMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uTime: causticUniforms.uTime, uFade: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uFade;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    void main(){
      float x = vUv.x * 14.0; float col = floor(x); float fx = fract(x) - 0.5;
      float sway = sin(uTime * 1.3 + col * 1.7 + vUv.y * 6.0) * 0.18;
      float vine = smoothstep(0.16, 0.0, abs(fx + sway));
      float drip = step(1.0 - vUv.y, 0.35 + 0.6 * h(vec2(col, 3.0)));
      float spark = pow(max(0.0, sin(vUv.y * 40.0 - uTime * 3.0 + col * 2.1)), 12.0);
      float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x) * smoothstep(0.0, 0.1, vUv.y);
      vec3 c = mix(vec3(0.25, 0.9, 0.45), vec3(1.0, 0.85, 0.35), spark);
      float a = (vine * drip * 0.85 + spark * vine * 0.8 + 0.06) * edge * uFade;
      gl_FragColor = vec4(c * a * 1.6, a);
    }`,
});
const curtains = [];
function magicCurtain(x, z, w, hgt, rot) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), curtainMat());
  m.position.set(x, heightAt(x, z) + hgt / 2, z); m.rotation.y = rot;
  scene.add(m); const c = { m, open: false }; curtains.push(c); return c;
}
const GATE_Z = 13, GATE_X = pathX(GATE_Z), UP_Z = TEMPLE.z + TEMPLE.r * 0.7 + 1, UP_X = pathX(UP_Z);
barriers.push({ ax: -78, az: GATE_Z, bx: 78, bz: GATE_Z, w: 0.7, locked: () => !game || game.step() < 1 });
barriers.push({ ax: -78, az: UP_Z, bx: 78, bz: UP_Z, w: 0.7, locked: () => !game || game.step() < 3 });
model('gate', { size: 6.4, x: GATE_X, z: GATE_Z, rot: Math.PI + Math.atan(pathSlope(GATE_Z)), onLoad: (h) => {
  const w = new THREE.Box3().setFromObject(h).getSize(new THREE.Vector3()).x;
  solids.push({ x: GATE_X - w * 0.4, z: GATE_Z, r: 0.75 }, { x: GATE_X + w * 0.4, z: GATE_Z, r: 0.75 });
} });
const gateCurtain = magicCurtain(GATE_X, GATE_Z + 0.2, 3.4, 4.2, Math.atan(pathSlope(GATE_Z)));
const upCurtain = magicCurtain(UP_X, UP_Z, 7, 4.2, Math.atan(pathSlope(UP_Z)));

// jungle path challenges: fallen logs to jump over, low roots to duck (or roll) under
[{ z: 25, kind: 'jump' }, { z: 38, kind: 'duck' }, { z: 51, kind: 'jump' }, { z: 63, kind: 'duck' }].forEach((o) => {
  const x = pathX(o.z), sl = pathSlope(o.z); const n = new THREE.Vector2(1, -sl).normalize();
  const half = o.kind === 'jump' ? 4.6 : 3.0;
  obstacles.push({ ax: x - n.x * half, az: o.z - n.y * half, bx: x + n.x * half, bz: o.z + n.y * half, w: o.kind === 'jump' ? 0.55 : 0.8, kind: o.kind });
  const rot = Math.atan2(-n.y, n.x);
  if (o.kind === 'jump') modelFit('log', { L: 9.6, H: 0.75, D: 1.1, x, z: o.z, y: heightAt(x, o.z) - 0.12, rot });
  else {
    modelFit('rootarch', { L: 6.6, H: 1.5, D: 1.8, x, z: o.z, y: heightAt(x, o.z) - 0.05, rot });
    solids.push({ x: x - n.x * 3.1, z: o.z - n.y * 3.1, r: 0.6 }, { x: x + n.x * 3.1, z: o.z + n.y * 3.1, r: 0.6 });
  }
});

// Thai spirit houses along the way: leave a flower, get a little luck
const SHRINES = [
  { x: pathX(19) + 6.2, z: 19 }, { x: pathX(45) - 6.4, z: 45 }, { x: pathX(72) + 6.6, z: 72 },
  { x: -31, z: shoreZ(-31) + 13 }, { x: pathX(126) + 6.2, z: 126 },
];
const shrineGlow = [];
SHRINES.forEach((sh, i) => {
  const px = sh.z > 8 && sh.z < 160 && Math.abs(sh.x) < 40 ? pathX(sh.z) : 0;
  model('shrine', { size: 2.3, x: sh.x, z: sh.z, rot: Math.atan2(px - sh.x, (sh.z > 8 ? sh.z : sh.z - 6) - sh.z), onLoad: () => {} });
  solids.push({ x: sh.x, z: sh.z, r: 0.45 });
  const l = new THREE.PointLight('#ffb35a', 0, 6, 2); l.position.set(sh.x, heightAt(sh.x, sh.z) + 1.9, sh.z); scene.add(l); shrineGlow.push(l);
});

// the ancient temple, its stone lion guardians and the great banyan tree
const TEMPLE_DOOR = { x: 0, z: TEMPLE.z - 4 };
let templeLight = null;
model('temple', { size: 11, x: 0, z: TEMPLE.z + 7, rot: Math.PI, onLoad: (h) => {
  // the temple is walkable: climb its front stairs, stand on its terraces; its walls still stop you
  addSurface(h, 0.25);
} });
templeLight = new THREE.PointLight('#ffcf6a', 0.6, 16, 1.6); templeLight.position.set(0, TEMPLE.h + 2.2, TEMPLE.z + 1.5); scene.add(templeLight);
const templeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.6, 60, 24, 1, true),
  new THREE.MeshBasicMaterial({ color: '#ffe09a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
templeBeam.position.set(0, TEMPLE.h + 34, TEMPLE.z + 7); scene.add(templeBeam);
[-5.2, 5.2].forEach((gx) => {
  model('guardian', { size: 2.3, x: gx, z: TEMPLE.z - 2.5, rot: Math.PI + gx * 0.04 });
  solids.push({ x: gx, z: TEMPLE.z - 2.5, r: 0.85 });
});
model('bigtree', { size: 15, x: -17, z: TEMPLE.z + 2, rot: 0.6 });
solids.push({ x: -17, z: TEMPLE.z + 2, r: 1.7 });

// waterfalls tumbling off the cliffs into little pools
const falls = [];
function waterfall(x, z, height, rot, width = 3.2) {
  const y0 = heightAt(x, z);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 1, 24), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: causticUniforms.uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += pow(1.0 - uv.y, 2.0) * 1.2; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 p = vec2(vUv.x * 9.0, vUv.y * 3.0 + uTime * 2.6);
        float s = n(p) * 0.6 + n(p * 2.3 + 7.0) * 0.4;
        float streak = smoothstep(0.35, 0.95, s);
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        vec3 c = mix(vec3(0.35, 0.78, 0.86), vec3(1.0), streak);
        float a = (0.55 + streak * 0.45) * edge * smoothstep(0.0, 0.05, vUv.y);
        gl_FragColor = vec4(c, a);
      }`,
  }));
  fall.position.set(x, y0 + height / 2, z); fall.rotation.y = rot; scene.add(fall);
  // the pool and its churning foam
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), new THREE.MeshStandardMaterial({ color: '#1f7f86', roughness: 0.35, metalness: 0, transparent: true, opacity: 0.85, envMapIntensity: 0.25 }));
  pool.rotation.x = -Math.PI / 2;
  const fw = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot));
  pool.position.set(x + fw.x * 2.2, y0 + 0.08, z + fw.z * 2.2); scene.add(pool);
  const mist = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }));
    m.scale.setScalar(2 + Math.random() * 2); m.position.set(x + fw.x * 1.2 + (Math.random() - 0.5) * width, y0 + 0.6 + Math.random(), z + fw.z * 1.2); scene.add(m); mist.push({ m, ph: Math.random() * 6, y: m.position.y });
  }
  // a rock face behind the water
  model(`karst-${(falls.length % 3) + 1}`, { size: height + 3, x: x - fw.x * 2.6, z: z - fw.z * 2.6, y: y0 - 1.5, rot: rot + 1.1 });
  solids.push({ x: x - fw.x * 2.6, z: z - fw.z * 2.6, r: 2.8 });
  falls.push({ mist, x, z, pool });
}
const mistTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
waterfall(21, TEMPLE.z + 6, 10, -Math.PI / 2 - 0.35);
waterfall(-11, 129, 8, Math.PI / 2 + 0.4, 2.6);

// vine-covered rock pillars: climb up the vines, find a treasure chest on top
const vineTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  for (let v = 0; v < 7; v++) {
    const x0 = 18 + v * 36 + (Math.random() - 0.5) * 10, ph = Math.random() * 6;
    g.strokeStyle = '#2f5a22'; g.lineWidth = 5; g.beginPath();
    for (let y = 0; y <= 512; y += 8) { const x = x0 + Math.sin(y * 0.03 + ph) * 7; y ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    for (let y = 6; y < 512; y += 14 + Math.random() * 8) {
      const x = x0 + Math.sin(y * 0.03 + ph) * 7, side = Math.random() < 0.5 ? -1 : 1;
      g.save(); g.translate(x, y); g.rotate(side * (0.6 + Math.random() * 0.5));
      g.fillStyle = ['#4e8d32', '#5fa23a', '#3f7a2a', '#73b347'][Math.floor(Math.random() * 4)];
      g.beginPath(); g.ellipse(side * 9, 0, 10, 5, 0, 0, Math.PI * 2); g.fill(); g.restore();
      if (Math.random() < 0.08) { g.fillStyle = ['#ff7eb6', '#ffd36b', '#ffffff'][Math.floor(Math.random() * 3)]; g.beginPath(); g.arc(x + side * 6, y - 3, 4.5, 0, 7); g.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anis; return t;
})();
const climbSave = JSON.parse(localStorage.getItem('magic-bay-climbs') || '[]');
function climbPillar(x, z, H, face, span = 0.55) {
  const g0 = heightAt(x, z), r = 2.1, top = g0 + H, depth = 2.5;
  const geo = new THREE.CylinderGeometry(r * 0.94, r * 1.15, H + depth, 30, 10);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const a = Math.atan2(v.x, v.z), yy = v.y;
    let k = 1 + 0.07 * Math.sin(a * 5 + yy * 0.7) + 0.05 * Math.sin(a * 11 + yy * 1.9) + 0.03 * Math.sin(yy * 3.1 + a * 3);
    // keep the climbing face smooth so the kid hugs it
    let d = Math.atan2(Math.sin(a - face), Math.cos(a - face)); if (Math.abs(d) < span + 0.15) k = 1 + (k - 1) * 0.25;
    if (yy > (H + depth) / 2 - 0.05) k *= 0.97;
    pos.setX(i, v.x * k); pos.setZ(i, v.z * k);
  }
  geo.computeVertexNormals();
  const rockMap = T.rock.clone(); rockMap.repeat.set(2.5, (H + depth) / 3.2); rockMap.needsUpdate = true;
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: rockMap, color: '#e2d4bc', roughness: 0.95 }));
  body.position.set(x, g0 - depth + (H + depth) / 2, z); body.castShadow = body.receiveShadow = true; scene.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.92, 0.35, 30), new THREE.MeshStandardMaterial({ color: '#5f9a3e', roughness: 0.9 }));
  cap.position.set(x, top - 0.12, z); cap.receiveShadow = true; scene.add(cap);
  const vm = vineTex.clone(); vm.repeat.set(1, H / 4.5); vm.needsUpdate = true;
  const vines = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.06, r + 0.06, H + 0.4, 16, 1, true, face - span, span * 2),
    new THREE.MeshStandardMaterial({ map: vm, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }));
  vines.position.set(x, g0 + H / 2 - 0.1, z); vines.castShadow = true; scene.add(vines);
  // treasure chest on top
  const chest = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.7 }), gold = new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.6, roughness: 0.35 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), wood); box.position.y = 0.25; chest.add(box);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.64), gold); band.position.y = 0.42; chest.add(band);
  const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.3); chest.add(lid);
  const lidM = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16, 1, false, 0, Math.PI), wood); lidM.rotation.z = Math.PI / 2; lidM.position.z = 0.3; lid.add(lidM);
  const glow = new THREE.PointLight('#ffd36b', 3, 5, 2); glow.position.y = 0.9; chest.add(glow);
  chest.position.set(x, top, z); chest.rotation.y = face; scene.add(chest);
  solids.push({ x, z, r: r + 0.05, top });
  const id = climbs.length;
  const c = { id, x, z, r, top, base: g0, face, span, chest, lid, glow, done: climbSave.includes(id) };
  if (c.done) { lid.rotation.x = -1.9; glow.intensity = 0.6; }
  climbs.push(c);
}
climbPillar(34, shoreZ(34) + 15, 6.5, Math.PI + 0.25);
climbPillar(pathX(57) + 9.5, 57, 7, -Math.PI / 2);
climbPillar(-13, TEMPLE.z - 15, 7.5, Math.atan2(13, 11));
// a climbable thing made from a model (a tree trunk, a tower's ladder): no treasure chest, its own reward,
// and the kid steps out onto the deck around it instead of into the middle
function addClimb({ x, z, r, top, base, face = 0, span = Math.PI, deckAt, onTop }) {
  const c = { id: 1000 + climbs.length, x, z, r, top, base, face, span, pull: 1.3, deckAt, onTop, done: false, model: true };
  climbs.push(c); return c;
}
function reachTop(k, c) {
  if (c.model) { c.onTop && c.onTop(k); k.action = clipLen(k, k.P.idleFlair, 2.5); k.actionKey = k.P.idleFlair; play(k, k.P.idleFlair, 0.2); return; }
  if (c.done) return;
  c.done = true; climbSave.push(c.id); localStorage.setItem('magic-bay-climbs', JSON.stringify(climbSave));
  c.lid.rotation.x = -1.9; c.glow.intensity = 6;
  if (game) { game.spend(k.player, -5); game.toast(`🏆 ${k.name === 'kid-gal' ? 'טיפסת' : 'טיפסת'} לראש הסלע!<small>תיבת אוצר: +5 צדפים</small>`, 3200); game.sfx.party(); }
  k.action = clipLen(k, k.P.idleFlair, 2.5); k.actionKey = k.P.idleFlair; play(k, k.P.idleFlair, 0.2);
}
function climbFace(p, tx, tz) {
  for (const c of climbs) {
    const d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d > c.r + 0.8 || p.y > c.top - 1.2) continue;
    const a = Math.atan2(p.x - c.x, p.z - c.z);
    if (Math.abs(Math.atan2(Math.sin(a - c.face), Math.cos(a - c.face))) > c.span) continue;
    if (-(tx * Math.sin(a) + tz * Math.cos(a)) > 0.55) return { c, a };
  }
  return null;
}
function startClimb(k, hit) {
  k.climb = { c: hit.c, a: hit.a, y: Math.max(k.fy ?? hit.c.base, hit.c.base), topT: 0, topDur: 0 };
  k.airborne = false; k.vy = 0; k.speed = 0; k.action = 0; k.crouch = false;
  play(k, 'climbup', 0.15); input.rumble(k.player, 0.15, 60);
}
function climbUpdate(k, s, dt) {
  const C = k.climb, c = C.c, p = k.holder.position, sp = CLIMB_SPEED[k.name] || 1.2;
  if (C.topT > 0) {
    C.topT -= dt; const f = 1 - Math.max(0, C.topT) / C.topDur;
    const rr = c.r + 0.33 - f * (c.pull ?? 1.3);
    p.x = c.x + Math.sin(C.a) * rr; p.z = c.z + Math.cos(C.a) * rr; p.y = THREE.MathUtils.lerp(C.y, c.top, Math.min(1, f * 1.5));
    if (C.topT <= 0) { k.climb = null; k.fy = c.top; p.y = c.top; k.heading = C.a + Math.PI; play(k, 'idle', 0.3); reachTop(k, c); }
    return;
  }
  if (s.bPressed) { // let go
    k.climb = null; k.airborne = true; k.vy = 0.5; k.fy = C.y;
    p.x += Math.sin(C.a) * 0.6; p.z += Math.cos(C.a) * 0.6; play(k, 'jump', 0.1); return;
  }
  const up = Math.abs(s.move.y) > 0.2 ? s.move.y : 0, side = Math.abs(s.move.x) > 0.2 ? s.move.x : 0;
  C.y += up * sp * dt;
  C.a += side * sp * 0.75 * dt / c.r;
  let d = Math.atan2(Math.sin(C.a - c.face), Math.cos(C.a - c.face)); d = Math.max(-c.span, Math.min(c.span, d)); C.a = c.face + d;
  if (C.y <= c.base && up < 0) { k.climb = null; k.fy = c.base; p.x = c.x + Math.sin(C.a) * (c.r + 0.5); p.z = c.z + Math.cos(C.a) * (c.r + 0.5); play(k, 'idle', 0.2); return; }
  C.y = Math.max(c.base, C.y);
  if (C.y >= c.top - 1.3 && up > 0) {
    if (c.deckAt) c.pull = (c.r + 0.33) - c.deckAt(C.a, c.r + 0.33);
    C.y = c.top - 1.3; C.topDur = C.topT = k.clips.topout ? Math.min(1.8, clipLen(k, 'topout', 1.2) * 0.9) : 0.9;
    play(k, k.clips.topout ? 'topout' : 'climbup', 0.12); input.rumble(k.player, 0.3, 120); return;
  }
  const rr = c.r + 0.33;
  p.x = c.x + Math.sin(C.a) * rr; p.z = c.z + Math.cos(C.a) * rr; p.y = C.y; k.fy = C.y;
  k.heading = C.a + Math.PI; k.holder.rotation.y = k.heading;
  if (up) { play(k, up > 0 ? 'climbup' : (k.clips.climbdown ? 'climbdown' : 'climbup'), 0.15); k.current.timeScale = Math.abs(up) * sp; }
  else if (side) { const key = side > 0 ? 'climbright' : 'climbleft'; play(k, k.clips[key] ? key : 'climbup', 0.15); k.current.timeScale = Math.abs(side) * sp; }
  else { play(k, 'climbup', 0.25); k.current.timeScale = 0.0001; }
}
const nearDuck = (p) => obstacles.some((o) => o.kind === 'duck' && segDist(p.x, p.z, o) < 2.4);

// the kids' castle on the hilltop, and the yard in front of it where they build
const CASTLE_AT = { x: 0, z: CASTLE.z + 7 };
model('castle', { size: 15, x: CASTLE_AT.x, z: CASTLE_AT.z, rot: Math.PI, onLoad: (h) => {
  // the white walls catch so much light they bloom out: tone them down to warm stone
  h.traverse((o) => { if (o.isMesh) { const m = o.material; m.color && m.color.multiplyScalar(0.62); if (m.emissive) m.emissive.setScalar(0); m.envMapIntensity = 0.4; m.roughness = Math.max(m.roughness ?? 0.8, 0.75); m.metalness = 0; } });
  const b = new THREE.Box3().setFromObject(h); const sz = b.getSize(new THREE.Vector3());
  for (let xx = -sz.x / 2 + 2; xx <= sz.x / 2 - 2; xx += 3) solids.push({ x: xx, z: CASTLE_AT.z + 1.5, r: Math.min(sz.z / 2, 5) });
} });
const BUILD_ZONE = { x: 0, z: CASTLE.z - 6, r: 11.5, blocked: (x, z) => z > CASTLE_AT.z - 6.5 };
// region dressing: flowers along the paths and around the clearings
{
  const pts = [];
  for (let z = 14; z < 140; z += 0.7) for (const side of [-1, 1]) {
    if (Math.random() < 0.45) continue;
    const x = pathX(z) + side * (PATH.w + 0.4 + Math.random() * 1.6);
    pts.push({ x, y: heightAt(x, z) + 0.06, z });
  }
  for (const P of [TEMPLE, CASTLE]) for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2, r = P.r * (0.45 + Math.random() * 0.45);
    const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    pts.push({ x, y: heightAt(x, z) + 0.06, z });
  }
  flowerField(scene, pts, T.frangipani);
}

const hues = [0.07, 0.95, 0.55, 0.12, 0.8, 0.5, 0.03, 0.9, 0.6];
for (let i = 0; i < 9; i++) jelly(-45 + i * 12 + Math.random() * 6, 5 + Math.random() * 9, -30 - Math.random() * 60, 1.4 + Math.random() * 1.1, hues[i]);

// soft mist banks around the base of every cliff
{
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,240,225,0.9)'); grd.addColorStop(0.5, 'rgba(255,225,205,0.35)'); grd.addColorStop(1, 'rgba(255,220,200,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const mt = new THREE.CanvasTexture(c); mt.colorSpace = THREE.SRGBColorSpace;
  const mm = new THREE.SpriteMaterial({ map: mt, transparent: true, depthWrite: false, opacity: 0.55, fog: false });
  for (const m of mists) {
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(mm);
      const a = Math.random() * Math.PI * 2;
      sp.position.set(m.x + Math.cos(a) * m.r * 0.9, 1.5 + Math.random() * 4, m.z + Math.sin(a) * m.r * 0.9);
      const sc = m.r * (1.2 + Math.random());
      sp.scale.set(sc * 1.8, sc * 0.45, 1);
      sp.userData.drift = Math.random() * 6;
      scene.add(sp);
    }
  }
}

// khom loi: paper sky lanterns drifting up over the sea
const skyLanterns = [];
{
  const geo = new THREE.CylinderGeometry(0.45, 0.32, 0.9, 10, 1, true);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffb35c', emissive: '#ff8a2a', emissiveIntensity: 4, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 46; i++) {
    const m = new THREE.Mesh(geo, mat);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9; const r = 60 + Math.random() * 260;
    m.position.set(Math.cos(a) * r, 4 + Math.random() * 80, Math.sin(a) * r - 10);
    m.scale.setScalar(1 + r / 120);
    m.userData = { v: 0.6 + Math.random() * 0.9, p: Math.random() * 10 };
    scene.add(m); skyLanterns.push(m);
  }
}

// real 3D plants instead of flat cards
{
  const pickJungle = () => { const r = Math.random(); return r < 0.24 ? 'banana' : r < 0.5 ? 'monstera' : r < 0.7 ? 'fern' : r < 0.85 ? 'croton' : 'bougain'; };
  const pickCliff = () => { const r = Math.random(); return r < 0.4 ? 'fern' : r < 0.7 ? 'bougain' : 'monstera'; };
  const spots = bushSpots.map((b) => {
    const cliff = b.y > 7;
    const species = cliff ? pickCliff() : pickJungle();
    const base = { banana: 1.0, monstera: 1.1, fern: 1.0, croton: 1.0, bougain: 1.0 }[species];
    return { x: b.x, y: b.y, z: b.z, rot: b.rot, species, s: base * Math.max(0.6, b.s / 2.6) * (0.8 + Math.random() * 0.45) };
  });
  // extra low ground cover between the bigger plants so no bare gaps show
  for (let i = 0; i < QUALITY.bushes * 0.6; i++) {
    const x = (Math.random() - 0.5) * 300; const d = (Math.abs(x) < 45 ? 20 : 13) + Math.random() * 80; const z = shoreZ(x) + d;
    const h = heightAt(x, z); if (h < 1 || z > 160) continue;
    spots.push({ x, y: h - 0.05, z, rot: Math.random() * 6.28, species: Math.random() < 0.6 ? 'fern' : 'croton', s: 0.7 + Math.random() * 0.5 });
  }
  // jungle walls hugging both sides of the paths, and a ring of jungle around each clearing
  for (let z = 14; z < 168; z += 1.1) {
    for (const side of [-1, 1]) {
      const off = PATH.w + 2.2 + Math.random() * 11;
      const x = pathX(z) + side * off, y = heightAt(x, z);
      if (keepClear(x, z, 0.5)) continue;
      const r = Math.random();
      spots.push({ x, y: y - 0.1, z, rot: Math.random() * 6.28, species: r < 0.25 ? 'banana' : r < 0.5 ? 'monstera' : r < 0.72 ? 'fern' : r < 0.86 ? 'croton' : 'bougain', s: 0.8 + Math.random() * 0.6 });
    }
  }
  for (const P of [TEMPLE, CASTLE]) {
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2, rr = P.r * (0.92 + Math.random() * 0.5);
      const x = P.x + Math.cos(a) * rr, z = P.z + Math.sin(a) * rr;
      if (keepClear(x, z, 0.5)) continue;
      const r = Math.random();
      spots.push({ x, y: heightAt(x, z) - 0.1, z, rot: Math.random() * 6.28, species: r < 0.3 ? 'banana' : r < 0.55 ? 'monstera' : r < 0.75 ? 'bougain' : 'fern', s: 0.9 + Math.random() * 0.7 });
    }
  }
  // jungle over the outer lands, kept off the river banks, the road and the market square
  for (let i = 0; i < QUALITY.bushes * 1.6; i++) {
    const x = WORLD.x0 + 15 + Math.random() * (W - 30), z = -25 + Math.random() * 170;
    if (Math.abs(x) < 125) continue;
    const h = heightAt(x, z); if (h < 0.9) continue;
    if (Math.hypot(x - MARKET.x, z - MARKET.z) < 24 || road2At(x, z).d < 5 || riverAt(x, z).d < 10 || inTown(x, z)) continue;
    spots.push({ x, y: h - 0.1, z, rot: Math.random() * 6.28, species: pickJungle(), s: 0.8 + Math.random() * 0.7 });
  }
  // denser jungle where the kids actually go: both sides of the market road, around the market, and the river hills
  const clearOuter = (x, z) => Math.hypot(x - MARKET.x, z - MARKET.z) < 23 || road2At(x, z).d < 5 || riverAt(x, z).d < 10 || inTown(x, z);
  for (let i = 0; i < QUALITY.bushes * 1.4; i++) {
    let x, z; const r = Math.random();
    if (r < 0.35) { const P = ROAD2.pts, j = Math.floor(Math.random() * (P.length - 1)), t = Math.random(), side = Math.random() < 0.5 ? -1 : 1;
      const dx = P[j + 1][0] - P[j][0], dz = P[j + 1][1] - P[j][1], L = Math.hypot(dx, dz), off = 6 + Math.random() * 22;
      x = P[j][0] + dx * t - (dz / L) * side * off; z = P[j][1] + dz * t + (dx / L) * side * off; }
    else if (r < 0.6) { const a = Math.random() * 6.28, rr = 24 + Math.random() * 22; x = MARKET.x + Math.cos(a) * rr; z = MARKET.z + Math.sin(a) * rr; }
    else { const P = RIVER.pts, j = 2 + Math.floor(Math.random() * (P.length - 3)), t = Math.random(), side = Math.random() < 0.5 ? -1 : 1;
      const dx = P[j + 1][0] - P[j][0], dz = P[j + 1][1] - P[j][1], L = Math.hypot(dx, dz), off = 20 + Math.random() * 40;
      x = P[j][0] + dx * t - (dz / L) * side * off; z = P[j][1] + dz * t + (dx / L) * side * off; }
    const h = heightAt(x, z); if (h < 0.9 || clearOuter(x, z)) continue;
    spots.push({ x, y: h - 0.1, z, rot: Math.random() * 6.28, species: pickJungle(), s: 0.85 + Math.random() * 0.8 });
  }
  for (let i = spots.length - 1; i >= 0; i--) if (keepClear(spots[i].x, spots[i].z)) spots.splice(i, 1);
  plantField(scene, spots, T, causticUniforms.uTime, { shadows: true });
  // frangipani blossoms resting on the shrubs closest to the beach
  const blossoms = [];
  for (const sp of spots) {
    if (sp.species !== 'croton' && sp.species !== 'bougain') continue;
    if (Math.random() < 0.5) continue;
    for (let k = 0; k < 4; k++) blossoms.push({ x: sp.x + (Math.random() - 0.5) * 1.6 * sp.s, y: sp.y + (1.0 + Math.random() * 0.9) * sp.s, z: sp.z + (Math.random() - 0.5) * 1.6 * sp.s });
  }
  flowerField(scene, blossoms, T.frangipani);
}

// ---------------- post processing ----------------
// multisampled render target keeps edges smooth through the post-processing chain
const composerTarget = new THREE.WebGLRenderTarget(innerWidth * QUALITY.dpr, innerHeight * QUALITY.dpr, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, composerTarget);
composer.setPixelRatio(QUALITY.dpr);
composer.addPass(new RenderPass(scene, camera));
// contact shadows where things meet the ground (heavier, so only on the high setting)
let gtao = null;
if (Q === 'high' && !isSafari && !params.has('noao')) {
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.85;
  gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.2, thickness: 1.5, scale: 1.0, samples: 12 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  composer.addPass(gtao);
  // transparent layers (sky painting, water, mist, jellyfish, sprites) must not receive contact shadows
  const origRender = gtao.render.bind(gtao);
  const hidden = [];
  gtao.render = (...args) => {
    hidden.length = 0;
    scene.traverse((o) => {
      if (!o.visible) return;
      const m = o.material;
      if (o.isSprite || o.isPoints || o.isLine || (m && (m.transparent || m.depthWrite === false || m.blending === THREE.AdditiveBlending))) { o.visible = false; hidden.push(o); }
    });
    origRender(...args);
    for (const o of hidden) o.visible = true;
  };
}
const nanGuard = () => new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      bool bad = !(c.r == c.r) || !(c.g == c.g) || !(c.b == c.b) || c.r > 1.0e3 || c.g > 1.0e3 || c.b > 1.0e3;
      gl_FragColor = bad ? vec4(0.0, 0.0, 0.0, 1.0) : vec4(min(c.rgb, vec3(12.0)), 1.0); }`,
});
composer.addPass(nanGuard());
const rays = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uStrength: { value: 0.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uSun; uniform float uStrength; varying vec2 vUv;
    void main(){ vec4 base = texture2D(tDiffuse, vUv);
      if (uStrength <= 0.001) { gl_FragColor = base; return; }
      vec2 d = (vUv - uSun) / 36.0; vec2 uv = vUv; float decay = 1.0; vec3 acc = vec3(0.0);
      for (int i = 0; i < 36; i++) { uv -= d; vec3 c = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb;
        float l = max(dot(c, vec3(0.3,0.59,0.11)) - 0.85, 0.0) * smoothstep(0.3, 0.0, distance(uv, uSun)); acc += c * l * decay; decay *= 0.96; }
      gl_FragColor = vec4(base.rgb + acc * uStrength * vec3(1.0, 0.82, 0.6), 1.0); }`,
});
if (QUALITY.bloom) composer.addPass(rays);
let bloom = null;
if (QUALITY.bloom) {
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.6, 0.82);
  composer.addPass(bloom);
}
// warm grade + vignette
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.32 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5; float v = 1.0 - dot(d, d) * uVig * 2.2;
      c.rgb *= v;
      float lum = dot(c.rgb, vec3(0.299,0.587,0.114)); c.rgb = mix(vec3(lum), c.rgb, 1.18); c.rgb = (c.rgb - 0.5) * 1.06 + 0.5;
      // lift shadows towards teal, push highlights warm
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb = mix(c.rgb + vec3(-0.01, 0.015, 0.03) * (1.0 - l), c.rgb * vec3(1.04, 1.0, 0.95), smoothstep(0.4, 1.0, l));
      gl_FragColor = vec4(c.rgb, 1.0); }`,
});
composer.addPass(new OutputPass());
if (Q !== 'low') composer.addPass(new SMAAPass());
composer.addPass(grade);

// ---------------- camera controls (gamepad + keyboard + mouse) ----------------
const cam = { x: 4, z: 0, y: 3.2, yaw: 0.0, pitch: 0.02, vy: 0 };
let cinematic = true, cineT = 0;
const keys = new Set();
addEventListener('keydown', (e) => { keys.add(e.code); if (mode === 'menu') return; if (e.code === 'KeyH' && menu) { menu.open(); return; } if (input.mode === 'kbm') return; if (e.code === 'KeyC') { cinematic = true; mode = 'cinematic'; } if (e.code === 'KeyF') { cinematic = false; mode = 'free'; } if (e.code === 'KeyP') { cinematic = false; mode = 'play'; } });
addEventListener('keyup', (e) => keys.delete(e.code));
let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  // keyboard-and-mouse: a click on the world captures the mouse, so moving it turns the camera
  if (input.mode === 'kbm' && mode === 'play' && !mouse.locked && !document.body.classList.contains('quizzing') && !document.body.classList.contains('building')) {
    lockMouse(); return;
  }
  if (mouse.locked) return;
  drag = { x: e.clientX, y: e.clientY }; if (mode === 'cinematic') { cinematic = false; mode = 'free'; } });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', (e) => { if (!drag) return; if (mode === 'play') G.yaw -= (e.clientX - drag.x) * 0.005; else { cam.yaw -= (e.clientX - drag.x) * 0.004; cam.pitch -= (e.clientY - drag.y) * 0.003; } drag = { x: e.clientX, y: e.clientY }; });
let prevY = false;
function controls(dt) {
  const pad = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).find(Boolean);
  let mx = 0, my = 0, lx = 0, ly = 0, up = 0;
  const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v);
  if (pad) {
    mx = dz(pad.axes[0]); my = -dz(pad.axes[1]); lx = dz(pad.axes[2] || 0); ly = dz(pad.axes[3] || 0);
    if (pad.buttons[0]?.pressed) up += 1; if (pad.buttons[1]?.pressed) up -= 1;
    const y = pad.buttons[3]?.pressed; if (y && !prevY) cinematic = !cinematic; prevY = y;
    if (mx || my || lx || ly) cinematic = false;
  }
  if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  if (keys.has('Space')) up += 1; if (keys.has('ShiftLeft')) up -= 1;
  if (keys.size) cinematic = cinematic && !(my || mx);
  cam.yaw -= lx * dt * 1.6; cam.pitch -= ly * dt * 1.2;
  cam.pitch = Math.max(-0.9, Math.min(0.8, cam.pitch));
  const sp = 9;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  cam.x += fx * my * sp * dt;
  cam.z += fz * my * sp * dt;
  // strafe
  cam.x += (Math.cos(cam.yaw) * mx) * sp * dt;
  cam.z += (-Math.sin(cam.yaw) * mx) * sp * dt;
  cam.y += up * dt * 6;
  const ground = Math.max(heightAt(cam.x, cam.z), 0) + 1.4;
  cam.y = Math.max(cam.y, ground);
}

// ---------------- players (controllers / keyboard) ----------------
const input = new Input(); window.__input = input;
let mode = 'cinematic'; // cinematic | play | free
// the shared camera's orbit (yaw around the kids, tilt, zoom); each player gets their own copy when the screen splits
const G = { yaw: 0, tilt: 0, zoom: 1 };
let camDist = 5.5;
const MOUSE_SENS = 1;
// camera modes the players cycle with View (keyboard V): behind the kid, facing the kid, both kids together, high overview
const CAM_MODES = [
  { id: 'behind', name: 'מאחורי הדמות', dist: 4.6, h: 1.9, look: 1.1 },
  { id: 'front', name: 'מול הדמות', dist: 3.4, h: 1.3, look: 0.95 },
  { id: 'shared', name: 'שני הילדים', dist: 5.5, h: 2.0, look: 1.4 },
  { id: 'high', name: 'מבט מלמעלה', dist: 13, h: 11, look: 0.5 },
];
let camMode = 2;
const camLabel = document.createElement('div');
camLabel.style.cssText = 'position:fixed;bottom:9vh;left:50%;transform:translateX(-50%);padding:.8vh 2vh;border-radius:3vh;background:rgba(30,20,40,.5);color:#fff;font:600 2.2vh Rubik,Arial,sans-serif;z-index:6;opacity:0;transition:opacity .4s;direction:rtl;backdrop-filter:blur(6px)';
document.body.appendChild(camLabel);
function setCamLabel(name) {
  camLabel.textContent = '🎥 ' + name; camLabel.style.opacity = 1;
  clearTimeout(setCamLabel.t); setCamLabel.t = setTimeout(() => { camLabel.style.opacity = 0; }, 1600);
}
function setCamMode(i) {
  camMode = (i + CAM_MODES.length) % CAM_MODES.length; G.tilt = 0;
  setCamLabel(CAM_MODES[camMode].name);
}
// hold View: your partner's kid hops over to stand next to you (so nobody gets lost on the island)
function regroup(i) {
  const me = kids.find((k) => k.player === i), other = kids.find((k) => k.player >= 0 && k.player !== i && joined[k.player]) || kids.find((k) => k.player < 0 && k !== me && k.holder.visible);
  if (!me || !other || other.vehicle || (game && game.busy(other)) || other.climb) return;
  const p = me.holder.position, a = me.heading + Math.PI * 0.75;
  const x = p.x + Math.sin(a) * 1.4, z = p.z + Math.cos(a) * 1.4;
  other.holder.position.set(x, heightAt(x, z), z); other.fy = undefined; other.airborne = false; other.speed = 0; other.heading = me.heading;
  other.action = 1.4; other.actionKey = 'wave'; play(other, 'wave', 0.1);
  input.rumble(i, 0.4, 160); if (other.player >= 0) input.rumble(other.player, 0.4, 160);
  game && game.toast(`✨ ${KID_NAMES[other.name] || ''} ${other.name === 'kid-gal' ? 'הגיע' : 'הגיעה'}!`, 1600);
}
const KID_NAMES = { 'kid-gal': 'גל', 'kid-or': 'אור', 'kid-shai': 'שי' };
function pushOut(p, r) {
  for (const o of solids) {
    if (o.top !== undefined && p.y > o.top - 0.4) continue; // standing on top of it
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = r + o.r;
    if (d < m) { const ux = d > 0.0001 ? dx / d : 1, uz = d > 0.0001 ? dz / d : 0; p.x = o.x + ux * m; p.z = o.z + uz * m; }
  }
}
// buildings the kids may not walk through: huts, town houses, the lighthouse, parked tuk-tuks, big tree trunks.
// Each one placed in the world gets a row of round blockers covering its footprint (found once, after it appears).
const SOLID_FILES = /^(hut|h-[a-z0-9-]+|tuktuk|bigtree|w4-crystal)$/;
function solidScan() {
  const stack = [...scene.children];
  while (stack.length) {
    const o = stack.pop();
    if (!o.visible) continue;
    if (o.userData.region || (o.isGroup && !o.userData.file && o.children.length && o.children.length < 400)) stack.push(...o.children);
    const f = o.userData.file;
    if (!f || o.userData.solidDone || o.userData.surface || !SOLID_FILES.test(f)) continue;
    o.userData.solidDone = true;
    // the footprint in the building's own frame (unrotated), then rotated back into the world
    const ry = o.rotation.y; o.rotation.y = 0; o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o); o.rotation.y = ry; o.updateMatrixWorld(true);
    if (b.isEmpty()) continue;
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    let w = (b.max.x - b.min.x) * 0.42, d = (b.max.z - b.min.z) * 0.42;
    if (f === 'bigtree') { w = d = Math.min(w, d) * 0.22; }
    const r = Math.max(0.4, Math.min(w, d)), long = Math.max(w, d), alongX = w >= d;
    const n = Math.max(1, Math.round(long / r));
    const wp = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : -long + r + (2 * (long - r) * i) / (n - 1);
      const lx = alongX ? t : 0, lz = alongX ? 0 : t;
      // local offset from the group's origin, turned by its rotation
      const ox = cx - o.position.x + lx, oz = cz - o.position.z + lz;
      wp.set(o.position.x + ox * Math.cos(ry) + oz * Math.sin(ry), 0, o.position.z - ox * Math.sin(ry) + oz * Math.cos(ry));
      if (o.parent && o.parent !== scene) o.parent.localToWorld(wp);
      solids.push({ x: wp.x, z: wp.z, r, file: f });
    }
  }
}
window.__solidScan = solidScan;
// a kid wedged inside something (a wall, a rock, a stilt hut) is lifted out to the nearest free spot
function inSolid(x, z, r = 0.3) { return solids.some((o) => o.top === undefined && Math.hypot(x - o.x, z - o.z) < o.r + r - 0.05); }
function freeSpot(k) {
  const p = k.holder.position, feet = k.fy ?? p.y;
  for (let rad = 0.8; rad < 12; rad += 0.6) {
    for (let a = 0; a < 16; a++) {
      const x = p.x + Math.sin(a / 16 * Math.PI * 2 + k.heading + Math.PI) * rad, z = p.z + Math.cos(a / 16 * Math.PI * 2 + k.heading + Math.PI) * rad;
      if (inSolid(x, z, 0.4) || blockedAt(x, z, groundAt(x, z, feet)) || heightAt(x, z) < -0.55 && !k.swim) continue;
      if (!inWorld(x, z) || Math.abs(groundAt(x, z, feet + 0.4) - feet) > 2.5) continue;
      return { x, z };
    }
  }
  return null;
}
function unstick(k, s, mag, dt, moved) {
  const p = k.holder.position;
  const wedged = blockedAt(p.x, p.z, k.fy ?? p.y) || inSolid(p.x, p.z, 0.25);
  const trying = mag > 0.5 && !moved && !k.airborne && !k.climb && !k.vehicle && k.action <= 0;
  k.stuckT = wedged ? (k.stuckT || 0) + dt * 2 : trying ? (k.stuckT || 0) + dt : 0;
  if (k.stuckT < 1.4) return;
  k.stuckT = 0;
  const f = freeSpot(k); if (!f) return;
  p.x = f.x; p.z = f.z; k.fy = groundAt(f.x, f.z, (k.fy ?? p.y) + 0.4); p.y = k.fy; k.airborne = false; k.vy = 0;
  game && game.toast && game.toast('🪄 אופס! יצאנו משם', 1400);
}
const JUMP_V = 5.0, GRAV = 13;
// ---------- swimming and diving ----------
const KID_H = { 'kid-gal': 1.38, 'kid-or': 1.28, 'kid-shai': 0.95 };
function swimStep(k, s, p, dt, bm) {
  const floorY = heightAt(p.x, p.z);
  const deep = !!k.clips.swim && floorY < -0.75;
  k.wasSwim = k.swim;
  if (deep && (!k.airborne || k.fy < -0.15)) {
    if (!k.swim) { k.swim = true; k.dive = 0; if (k.airborne && k.vy < -2) splash(p); k.airborne = false; k.vy = 0; }
    // say how to dive, each time a kid gets into the water (at most once every half minute)
    if (k.swim && clockT - (k.diveTipT ?? -99) > 30 && (k.dive || 0) < 0.1) {
      k.diveTipT = clockT;
      const kb = input.mode === 'kbm' && k.player === 0;
      game.toast(kb ? '🤿 לוחצים <b>C</b> כדי לצלול · <b>רווח</b> למעלה' : '🤿 לוחצים <b style="color:#e5534b">B</b> כדי לצלול · <b style="color:#2fb24a">A</b> למעלה', 3600);
    }
  } else if (!deep && k.swim) { k.swim = false; k.dive = 0; k.holder.rotation.x = 0; }
  if (!k.swim) return;
  k.crouch = false;
  // the head bone tells us how high the head sits in the current pose, so the face is always just out of the water
  k.headB = k.headB || k.holder.getObjectByName('Head');
  if (k.headB) { const hy = k.headB.getWorldPosition(tmpV).y - k.holder.position.y; k.headRel = k.headRel === undefined ? hy : k.headRel + (hy - k.headRel) * Math.min(1, dt * 4); }
  const headRel = k.headRel ?? (KID_H[k.name] || 1.3) * 0.85;
  const wave = Math.sin(clockT * 1.6 + p.x * 0.3) * 0.05;
  // the face and shoulders stay clearly above the water line (a kid swimming with only the hat showing looked lost)
  // swimming forward the body lies flat at head height, so it rides with the head right at the waterline and the back under it
  const surfaceY = (k.speed > 0.6 ? 0.02 : 0.1) + wave - headRel;
  // B: dive, A: up. Near the top you float back to the surface on your own
  const vin = bm ? 0 : (s.b ? 1 : 0) - (s.a ? 1 : 0);
  let maxDive = Math.max(0, surfaceY - floorY - 0.35);
  // deep water waits for Mom's diving mask
  if (typeof ch1 !== 'undefined' && !ch1.canDeep() && maxDive > 1.2) { maxDive = 1.2; if (k.dive > 1.1 && clockT - (k.maskTipT ?? -99) > 20) { k.maskTipT = clockT; game.toast('🤿 בלי מסכה אי אפשר לצלול עמוק. אמא בלגונה יכולה לעזור', 3000); } }
  // a tap of B is a real dive: the kid heads down to a comfortable depth by itself. Under the water A and B steer
  // up and down; letting go keeps the depth (no sinking, no popping up). Close to the top, A brings the kid up for air.
  if (s.bPressed && !k.dive) { k.diveTo = Math.min(maxDive, 1.8); k.dive = 0.05; play(k, 'swim', 0.2); bubbles(p, 6); splash(p); input.rumble(k.player, 0.15, 60); }
  if (vin) k.diveTo = null;
  if (k.diveTo != null && k.dive < k.diveTo) k.dive = Math.min(k.diveTo, k.dive + 2.2 * dt);
  else k.dive = Math.max(0, Math.min(maxDive, (k.dive || 0) + vin * 2.4 * dt));
  if (k.diveTo != null && k.dive >= k.diveTo - 0.02) k.diveTo = null;
  if (!vin && k.diveTo == null && k.dive > 0 && k.dive < 0.45) k.dive = Math.max(0, k.dive - dt * 1.2);
  if (k.dive > 0.3 && Math.random() < dt * 3) bubbles(k.headB ? k.headB.getWorldPosition(new THREE.Vector3()) : p.clone().setY(p.y + 1), 1);
  const target = surfaceY - k.dive;
  k.fy = k.fy === undefined ? target : k.fy + (target - k.fy) * Math.min(1, dt * 6);
  k.lift = 0;
}
// a ring of foam and droplets when someone jumps into the water
const splashes = [];
const splashMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false });
function splash(p) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.55, 28).rotateX(-Math.PI / 2), splashMat.clone());
  m.position.set(p.x, 0.06, p.z); scene.add(m); splashes.push({ m, t: 0 });
  bubbles(p.clone().setY(-0.4), 10);
}
// little air bubbles that wobble up to the surface and pop
const bubbleGeo = new THREE.SphereGeometry(0.045, 8, 6);
const bubbleMat = new THREE.MeshStandardMaterial({ color: '#e8ffff', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0, emissive: '#7fe6ff', emissiveIntensity: 0.25 });
const bubbleList = [];
function bubbles(p, n) {
  for (let i = 0; i < n; i++) {
    if (bubbleList.length > 160) break;
    const m = new THREE.Mesh(bubbleGeo, bubbleMat); m.scale.setScalar(0.6 + Math.random() * 1.2);
    m.position.set(p.x + (Math.random() - 0.5) * 0.4, Math.min(-0.05, p.y + (Math.random() - 0.5) * 0.3), p.z + (Math.random() - 0.5) * 0.4);
    scene.add(m); bubbleList.push({ m, v: 0.6 + Math.random() * 0.6, ph: Math.random() * 6 });
  }
}
function updateWater(dt, t) {
  for (let i = splashes.length - 1; i >= 0; i--) { const S = splashes[i]; S.t += dt; S.m.scale.setScalar(1 + S.t * 5); S.m.material.opacity = Math.max(0, 0.8 - S.t * 1.3); if (S.t > 0.7) { scene.remove(S.m); S.m.material.dispose(); splashes.splice(i, 1); } }
  for (let i = bubbleList.length - 1; i >= 0; i--) { const B = bubbleList[i]; B.m.position.y += B.v * dt; B.m.position.x += Math.sin(t * 6 + B.ph) * dt * 0.2; if (B.m.position.y > -0.02) { scene.remove(B.m); bubbleList.splice(i, 1); } }
  // a diving kid lies flat to swim, and stands up again near the surface
  for (const k of kids) {
    // under the water the body lies flat to swim and floats tilted when resting; at the top it stays upright
    // swimming forward the body lies along the water with the head up; resting, the kid treads water almost upright
    // (the swim-forward clip already lies flat; only the resting clip, which treads water upright, gets a slight lean)
    const want = !k.swim || k.speed > 0.6 ? 0 : k.dive > 0.5 ? 0.45 : 0.1;
    k.swimPitch = (k.swimPitch || 0) + (want - (k.swimPitch || 0)) * Math.min(1, dt * 4);
    if (k.swim || k.swimPitch > 0.01) { k.holder.rotation.order = 'YXZ'; k.holder.rotation.x = k.swimPitch; }
  }
}
const tmpV = new THREE.Vector3();
let frameNo = 0;
function updatePlayers(dt) {
  const fwd = new THREE.Vector3(), right = new THREE.Vector3();
  const swaps = [];
  for (const k of kids) {
    if (k.player < 0) { if (!k.vehicle && mode === 'play') companion(k, dt); continue; }
    const s = input.players[k.player];
    if (!s || !s.connected) continue;
    // "forward" is away from this player's own camera (each half of a split screen has its own)
    { const y = yawFor(k.player); fwd.set(-Math.sin(y), 0, -Math.cos(y)); right.set(Math.cos(y), 0, -Math.sin(y)); }
    const mag = Math.min(1, Math.hypot(s.move.x, s.move.y));
    const touched = mag > 0.2 || s.aPressed || s.bPressed || s.xPressed || s.yPressed || s.lbPressed || s.rbPressed || s.startPressed;
    const deliberate = mag > 0.55 || s.aPressed || s.xPressed || s.yPressed;
    idleFor[k.player] = touched ? 0 : (idleFor[k.player] || 0) + dt;
    if (mode === 'cinematic' && touched) mode = 'play';
    if (mode !== 'play') continue;
    // a player who hasn't touched anything for 40s while the other one plays steps back, and their kid follows along again
    if (joined[k.player] && idleFor[k.player] > 40 && joined.some((j, i) => j && i !== k.player && (idleFor[i] || 0) < 5)) { joined[k.player] = false; kids.forEach(refreshRing); game && game.swapped(); }
    if (deliberate && !joined[k.player] && k.player < playerCount) { showHint(12); joined[k.player] = true; kids.forEach(refreshRing); game && game.swapped(); }
    if (!joined[k.player]) { if (!k.vehicle) companion(k, dt); continue; }
    if (k.vehicle && vehicles) { vehicles.control(k, s, fwd, right, dt); if (touched) lastActive = k.player; continue; }
    if (touched) lastActive = k.player;
    // build mode takes over the buttons (A place, B remove, LB/RB block type, X leave)
    const bm = !!(building && building.active(k.player));
    if (bm) { building.update(k.player, k, s, k.player === 0 ? 'right' : 'left', RING_COLORS[k.player], clockT); if (k.buildHit > 0) { k.buildHit = 0; k.action = clipLen(k, 'hammer', 0.9) * 0.55; k.actionKey = 'hammer'; play(k, 'hammer', 0.08); } }
    // Start / M opens the big island map
    if (!bm && s.startPressed && !(game && game.busy(k)) && minimap) minimap.toggle();
    // switch to the next free kid (gal -> or -> shai), never one the other controller is playing
    if (!bm && (s.lbPressed || s.rbPressed) && !(game && game.busy(k))) { swaps.push({ k, dir: s.lbPressed ? -1 : 1 }); continue; }
    if (game && game.busy(k)) { k.speed = 0; play(k, k.swim ? 'swimidle' : 'idle', 0.4); continue; }
    // desired movement relative to the camera
    let tx = 0, tz = 0;
    if (mag > 0.15) { tx = fwd.x * s.move.y + right.x * s.move.x; tz = fwd.z * s.move.y + right.z * s.move.x; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; }
    const P = k.P;
    if (k.climb) { climbUpdate(k, s, dt); continue; }
    if (k.zip && village) { village.zipUpdate(k, s, dt); continue; }
    // B: tap while running = roll or slide, hold = crouch and sneak
    if (!bm && s.bPressed && !k.airborne && !k.swim && k.speed > 2.4 && k.action <= 0) {
      k.dashT = P.dash === 'slide' ? 0.85 : 0.7; k.dashV = P.dash === 'slide' ? 6.5 : 5.6;
      k.action = clipLen(k, P.dash, 0.8) * 0.95; k.actionKey = P.dash; play(k, P.dash, 0.1); input.rumble(k.player, 0.3, 120);
    }
    k.crouch = !bm && s.b && !k.airborne && k.dashT <= 0 && !k.swim;
    const running = s.source === 'pad' || s.source === 'kbm' ? mag > 0.8 : true;
    const skate = false;
    const target = mag > 0.15 && k.action <= 0 ? (k.swim ? (k.toddler ? 2.2 : (k.dive > 0.4 ? 3.6 : 3.0)) * Math.max(0.45, mag) : k.crouch ? 1.1 * Math.max(0.6, mag) : skate ? P.run * 1.35 * Math.max(0.45, mag) : running ? P.run : P.walk * Math.max(0.5, mag)) : 0;
    if (k.dashT > 0) { k.dashT -= dt; k.speed = k.dashV * Math.max(0.35, k.dashT / 0.8); }
    else k.speed += (target - k.speed) * Math.min(1, dt * (target > k.speed ? (skate ? P.accel * 0.45 : P.accel) : skate ? 1.1 : 9));
    if (mag > 0.15 && (k.action <= 0 || k.airborne)) {
      const want = Math.atan2(tx, tz);
      let d = want - k.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      k.heading += d * Math.min(1, dt * (k.airborne ? P.turn * 0.4 : P.turn));
      k.dir = { x: tx, z: tz };
    }
    const p = k.holder.position;
    if (k.dir && k.speed > 0.01) {
      const nx = p.x + k.dir.x * k.speed * dt, nz = p.z + k.dir.z * k.speed * dt;
      // stay on the island: no deep water, no climbing the cliffs
      const gh = heightAt(nx, nz);
      // stay close to the other player so both always fit on screen
      // blocked straight ahead? slide along the wall instead of stopping dead
      if (walkable(p.x, p.z, nx, nz, k)) { p.x = nx; p.z = nz; }
      else if (Math.abs(nx - p.x) > 1e-4 && walkable(p.x, p.z, nx, p.z, k)) { p.x = nx; k.speed *= 0.92; }
      else if (Math.abs(nz - p.z) > 1e-4 && walkable(p.x, p.z, p.x, nz, k)) { p.z = nz; k.speed *= 0.92; }
      else { k.speed *= 0.3; k.dashT = 0; }
    }
    const before = k._px === undefined ? 0 : Math.hypot(p.x - k._px, p.z - k._pz);
    pushOut(p, 0.35);
    unstick(k, s, mag, dt, before > k.speed * dt * 0.25 + 0.002 || k.speed < 0.2 && mag < 0.5);
    k._px = p.x; k._pz = p.z;
    // walk into the vines to start climbing
    if (!bm && mag > 0.3 && k.action <= 0 && k.clips.climbup && !k.swim) { const hit = climbFace(p, tx, tz); if (hit) { startClimb(k, hit); continue; } }
    // jump
    // A: jump (not while swimming: in the water A swims up). A running jump is each kid's own (Gal leaps far, Or spins, Shai hops); Or can jump again in the air
    // forgiving jumps: a press shortly before landing still counts, and so does one just after running off an edge
    k.jumpBuf = s.aPressed ? 0.16 : Math.max(0, (k.jumpBuf || 0) - dt);
    k.coyote = k.airborne ? Math.max(0, (k.coyote || 0) - dt) : 0.12;
    if (!bm && k.jumpBuf > 0 && (!k.airborne || (k.coyote > 0 && k.vy <= 0)) && k.dashT <= 0 && !k.swim && !k.wasSwim) {
      k.jumpBuf = 0; k.coyote = 0;
      const big = k.speed > 3.0;
      k.vy = P.jump * (big ? 1.1 : 1); k.airborne = true; k.airJumps = P.airJump ? 1 : 0;
      const clip = big ? P.runJump : 'jump';
      if (big && P.runJump === 'leap') k.speed = Math.max(k.speed, 6.2);
      play(k, clip, 0.08); k.action = 0; input.rumble(k.player, 0.25, 80);
    } else if (!bm && s.aPressed && k.airborne && k.airJumps > 0) {
      k.jumpBuf = 0; k.airJumps--; k.vy = P.jump * 0.85; play(k, 'spin', 0.05); k.current && (k.current.timeScale = 1.4); input.rumble(k.player, 0.2, 60);
    }
    // feet: terrain, or the top of blocks the kids built (they can climb onto their own houses)
    const g = groundAt(p.x, p.z, k.fy ?? p.y);
    if (k.fy === undefined) k.fy = g;
    if (!k.swim) {
      if (!k.airborne && g < k.fy - 0.25) { k.airborne = true; k.vy = 0; }
      if (k.airborne) { k.vy -= GRAV * dt; k.fy += k.vy * dt; if (k.fy <= g) { k.fy = g; k.vy = 0; k.airborne = false; if (k.current) k.current.timeScale = 1; } }
      else k.fy = g;
    }
    k.lift = k.fy - g;
    // deep water: swim with the head out of the water; B dives down, A swims back up
    swimStep(k, s, p, dt, bm);
    if (k.ringMesh) k.ringMesh.visible = !k.swim && !k.climb;
    // one-shot gestures
    if (!bm && !k.airborne && k.action <= 0) {
      if (s.xPressed && game && game.interact(k)) { k.speed = 0; }
      else if (s.xPressed) { k.action = 2.2; k.actionKey = 'wave'; play(k, 'wave', 0.2); }
      else if (s.yPressed) {
        // Y: each kid's own trick
        k.action = Math.min(3, clipLen(k, P.trick, 2.2) * 0.95); k.actionKey = P.trick; k.speed = 0; play(k, P.trick, 0.15); input.rumble(k.player, 0.2, 100);
        if (P.trick === 'happyjump') { k.vy = 3; k.airborne = true; }
      }
    }
    // pushing the stick ends a wave, cheer or trick right away, so the kid never feels stuck
    if (k.action > 0 && mag > 0.35 && !k.airborne && ['wave', 'cheer', P.trick, P.idleFlair, 'hammer'].includes(k.actionKey)) { k.action = 0; k.actionKey = null; }
    if (k.action > 0) k.action -= dt;
    p.y = k.fy;
    k.holder.rotation.y = k.heading;
    // pick the animation
    if (!k.airborne && k.action <= 0) {
      if (k.swim) { k.idleT = 0; play(k, k.speed > 0.3 ? 'swim' : 'swimidle', 0.3); }
      else if (k.crouch) { k.idleT = 0; const cr = (k.toddler || nearDuck(p)) && k.clips.crawl && k.speed > 0.2 ? 'crawl' : 'crouch'; play(k, cr, 0.2); k.current.timeScale = k.speed > 0.2 ? 1 : 0.0001; }
      else if (k.speed > 2.6) { k.idleT = 0; play(k, 'run', 0.25); k.current.timeScale = Math.max(0.8, k.speed / P.run); }
      else if (k.speed > 0.25) { k.idleT = 0; play(k, P.walkClip, 0.25); k.current.timeScale = Math.min(1.4, Math.max(0.7, k.speed / 1.4)); }
      else {
        // left alone for a while, each kid shows a bit of who they are
        k.idleT += dt;
        if (k.idleT > 7 && k.clips[P.idleFlair]) { k.idleT = -6; k.action = Math.min(5, clipLen(k, P.idleFlair, 3)); k.actionKey = P.idleFlair; play(k, P.idleFlair, 0.4); k.current.setLoop(THREE.LoopRepeat, Infinity); }
        else play(k, 'idle', 0.4);
      }
    }
    // splashing feet in the shallow water
    k.wet = heightAt(p.x, p.z) < 0.05;
  }
  for (const { k, dir } of swaps) {
    const order = ['kid-gal', 'kid-or', 'kid-shai'].map((n) => kids.find((kk) => kk.name === n)).filter(Boolean);
    let idx = order.indexOf(k);
    for (let step = 1; step < order.length; step++) {
      const cand = order[(idx + dir * step + order.length * 3) % order.length];
      {
        if (building && building.active(k.player)) building.exit(k.player);
        if (cand.player >= 0 && building && building.active(cand.player)) building.exit(cand.player);
        const prev = cand.player; cand.player = k.player; k.player = prev;
        k.mode = 'idle'; k.speed = 0; k.action = 0; k.airborne = false; k.lift = 0; k.fy = undefined; play(k, 'idle', 0.3);
        cand.mode = 'idle'; cand.heading = cand.holder.rotation.y; cand.speed = 0; cand.action = 1.0; play(cand, 'wave', 0.2);
        refreshRing(k); refreshRing(cand);
        game && game.swapped();
        break;
      }
    }
  }
  // camera orbit: each player turns their own camera (the shared one, or their half of a split screen)
  input.players.forEach((s, i) => {
    if (!s || !s.connected) return;
    const V = camOf(i);
    // View: tap to change the camera, hold to call your partner over
    if (s.viewHeld > 0.9 && !input.prev[i].regrouped && mode === 'play') { input.prev[i].regrouped = true; regroup(i); }
    if (!s.view) input.prev[i].regrouped = false;
    input.prev[i].viewWas = s.view;
    let manual = false;
    if (s.lookX) { V.yaw -= s.lookX * 0.0026 * MOUSE_SENS; manual = true; }
    if (s.lookY) V.tilt = Math.max(-0.8, Math.min(1, V.tilt + s.lookY * 0.0022 * MOUSE_SENS));
    if (s.wheel) V.zoom = Math.max(0.55, Math.min(2.2, V.zoom + s.wheel * 0.08));
    if (s.rx) { V.yaw -= s.rx * dt * 2.4; manual = true; }
    if (s.ry) V.tilt = Math.max(-0.8, Math.min(1, V.tilt - s.ry * dt * 1.4));
    if (s.source === 'pad') {
      if (s.up) V.zoom = Math.max(0.55, V.zoom - dt * 0.9); if (s.down) V.zoom = Math.min(2.2, V.zoom + dt * 0.9);
      if (s.left) { V.yaw += dt * 1.8; manual = true; } if (s.right) { V.yaw -= dt * 1.8; manual = true; }
    }
    // after the player turns the camera by hand, it waits a moment before swinging back behind the kid
    if (manual) V.manualT = 1.4;
  });
  { const V = camOf(0); if (keys.has('KeyJ')) { V.yaw += dt * 1.8; V.manualT = 1.4; } if (keys.has('KeyL')) { V.yaw -= dt * 1.8; V.manualT = 1.4; } }
  if (keys.has('KeyI')) G.zoom = Math.max(0.55, G.zoom - dt * 0.9); if (keys.has('KeyK')) G.zoom = Math.min(2.2, G.zoom + dt * 0.9);
  if (keys.has('KeyU')) G.tilt = Math.min(1, G.tilt + dt * 1.2); if (keys.has('KeyO')) G.tilt = Math.max(-0.8, G.tilt - dt * 1.2);
}
// a kid whose controller nobody is using tags along behind the active player
function groundAt(x, z, feet) {
  let g = Math.max(heightAt(x, z), -0.45);
  // stairs, verandas, platforms and rooftops of the buildings
  const f = floorAt(x, z, feet === undefined ? g : feet); if (f > g) g = f;
  for (const c of climbs) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.15 && feet !== undefined && feet > c.top - 0.5) g = Math.max(g, c.top);
  if (building) { const top = building.surfaceAt(x, z, feet); if (top !== null && top > g) g = top; }
  return g;
}
let clockT = 0;
function walkable(x0, z0, x1, z1, k) {
  for (const o of obstacles) {
    const inside = segDist(x1, z1, o) < o.w;
    if (!inside || segDist(x0, z0, o) < o.w) continue;
    if (o.kind === 'jump' && !(k && k.lift > 0.35)) return false;
    if (o.kind === 'duck' && !(k && (k.crouch || k.actionKey === 'roll' || k.actionKey === 'slide') && (k.crouch || k.action > 0))) return false;
  }
  const g0 = heightAt(x0, z0), g1 = heightAt(x1, z1);
  // walls of the buildings (a kid can still walk up their stairs, see groundAt)
  { const feet = k && k.fy !== undefined ? k.fy : Math.max(g0, floorAt(x0, z0, g0 + 0.2)); if (blockedAt(x1, z1, feet)) return false; }
  if (g1 < -0.55 && !(k && k.clips && k.clips.swim && ((z1 > -78 && Math.abs(x1) < 66) || riverAt(x1, z1).d < 10))) return false; // deep water, unless they can swim (the bay and the river)
  if (!inWorld(x1, z1)) return false;                              // edge of the playable island
  const step = Math.hypot(x1 - x0, z1 - z0) || 0.001;
  if ((g1 - g0) / step > 0.85 && g1 > 3) return false;            // too steep to climb (cliffs, jungle hills)
  for (const b of barriers) if (b.locked() && segDist(x1, z1, b) < b.w && segDist(x0, z0, b) >= b.w) return false;
  if (building && k && building.solidAt(x1, z1, k.fy ?? heightAt(x1, z1))) return false;
  return true;
}
window.__walk = (a, b, c, d, k) => walkable(a, b, c, d, k);
window.__walkWhy = (x1, z1, k) => ({ obst: obstacles.filter((o) => segDist(x1, z1, o) < o.w).map((o) => o.kind), inWorld: inWorld(x1, z1), bar: barriers.filter((b) => b.locked() && segDist(x1, z1, b) < b.w).length, build: !!(building && k && building.solidAt(x1, z1, k.fy ?? heightAt(x1, z1))), g: heightAt(x1, z1) });
function companion(k, dt) {
  // several kids may tag along: each one keeps its own distance so they walk in a little line, not a heap
  const leader = kids.find((o) => o.player >= 0 && joined[o.player] && o !== k);
  const p = k.holder.position;
  const rank = kids.filter((o) => o !== leader && (o.player < 0 || !joined[o.player])).indexOf(k);
  const keep = 3.2 + Math.max(0, rank) * 1.8;
  let target = 0;
  if (leader) {
    const lp = leader.holder.position, dx = lp.x - p.x, dz = lp.z - p.z, d = Math.hypot(dx, dz);
    if (d > keep) { target = d > 8 ? 4.0 : 1.7; k.dir = { x: dx / d, z: dz / d }; const want = Math.atan2(dx, dz); let a = want - k.heading; a = Math.atan2(Math.sin(a), Math.cos(a)); k.heading += a * Math.min(1, dt * 8); }
    // never get lost, but never follow into the sea either: a kid who stays behind waits on the beach
    if (d > 30 && !leader.swim && !leader.vehicle && heightAt(lp.x, lp.z) > -0.5) { p.x = lp.x - 2 - Math.max(0, rank) * 1.5; p.z = lp.z + 1 + Math.max(0, rank); }
    if (leader.swim && d > keep) { target = 0; }
  }
  k.speed += (target - k.speed) * Math.min(1, dt * 5);
  if (k.dir && k.speed > 0.05) {
    const nx = p.x + k.dir.x * k.speed * dt, nz = p.z + k.dir.z * k.speed * dt, gh = heightAt(nx, nz);
    if (walkable(p.x, p.z, nx, nz)) { p.x = nx; p.z = nz; }
  }
  pushOut(p, 0.35);
  p.y = Math.max(heightAt(p.x, p.z), -0.45);
  k.holder.rotation.y = k.heading;
  if (k.speed > 2.6) play(k, 'run', 0.25); else if (k.speed > 0.25) play(k, 'walk', 0.25); else play(k, 'idle', 0.4);
}
// ---------- the camera: one shared view, or a split screen when the two players wander apart ----------
// Player 1 (blue) gets the right half and player 2 (pink) the left, the same sides as their cards and question panels.
// The screen splits when they are more than SPLIT_AT metres apart and joins again when they come back together.
const SPLIT_AT = 22, JOIN_AT = 13;
let split = false, splitFade = 0;
const views = [0, 1].map(() => ({ cam: { x: 0, y: 3, z: 0, yaw: 0, pitch: 0 }, yaw: 0, tilt: 0, zoom: 1, mode: 0, manualT: 0 }));
G.manualT = 0;
const viewCam = [camera.clone(), camera.clone()];
const playing = () => kids.filter((k) => k.player >= 0 && k.player < 2 && joined[k.player]);
function yawFor(player) { return split && player < 2 ? views[player].yaw : G.yaw; }
function camOf(player) { return split && player < 2 ? views[player] : G; }
function updateSplit() {
  const ps = playing();
  const d = ps.length === 2 ? ps[0].holder.position.distanceTo(ps[1].holder.position) : 0;
  const want = mode === 'play' && ps.length === 2 && CAM_MODES[camMode].id !== 'high' && !document.body.classList.contains('quizzing') && d > (split ? JOIN_AT : SPLIT_AT);
  if (want === split) return;
  split = want;
  if (split) {
    // each half starts from the shared view, then settles behind its own kid
    for (const v of views) { v.yaw = G.yaw; v.tilt = G.tilt; v.zoom = G.zoom; Object.assign(v.cam, cam); v.mode = 0; v.manualT = 0; }
  } else {
    const lead = views[Math.min(1, Math.max(0, lastActive))] || views[0];
    G.yaw = lead.yaw; G.tilt = lead.tilt;
  }
  document.body.classList.toggle('split', split);
  resize();
}
function followCamera(dt) {
  // one camera, no modes to pick: behind the kid for one player, both kids in view for two
  // (the old "facing the kid" view turned the controls around and got kids stuck going in circles)
  { const n = kids.filter((k) => k.player >= 0 && k.player < 2 && joined[k.player]).length; camMode = n >= 2 ? 2 : 0; }
  updateSplit();
  G.manualT -= dt; views.forEach((v) => { v.manualT -= dt; });
  if (split) {
    for (const k of playing()) {
      const V = views[k.player];
      frameView(V.cam, V, CAM_MODES[V.mode], [k], k, dt);
    }
    return;
  }
  const M = CAM_MODES[camMode];
  let ps = kids.filter((k) => k.player >= 0 && joined[k.player]);
  if (!ps.length) ps = kids.filter((k) => k.player >= 0);
  if (!ps.length) return;
  const lead = ps.find((k) => k.player === lastActive) || ps[0];
  frameView(cam, G, M, ps, lead, dt);
}
function frameView(C, V, M, ps, lead, dt) {
  // single-kid modes frame the player who moved last; shared frames both unless they're far apart
  if (M.id !== 'shared' && M.id !== 'high') ps = [lead];
  else if (ps.length === 2 && ps[0].holder.position.distanceTo(ps[1].holder.position) > 16) ps = [lead];
  const c = new THREE.Vector3(); ps.forEach((k) => c.add(k.holder.position)); c.multiplyScalar(1 / ps.length);
  let spread = 0; ps.forEach((k) => { spread = Math.max(spread, k.holder.position.distanceTo(c)); });
  // behind / front: the camera swings around to follow the kid's heading (slowly, so it never feels jerky)
  // a kid at the wheel always gets the chase camera, whatever mode is picked
  const driving = !!(lead.vehicle && lead.seat === 'driver');
  if (M.id === 'behind' || M.id === 'front' || driving) {
    const want = lead.heading + (M.id === 'front' && !driving ? 0 : Math.PI);
    let d = want - V.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    const mouseCam = input.mode === 'kbm' && lead.player === 0 && !driving;
    if (!mouseCam && V.manualT <= 0 && (lead.speed > 0.3 || M.id === 'front')) V.yaw += d * Math.min(1, dt * (M.id === 'front' && !driving ? 3 : driving ? 2.2 : 1.6));
  }
  let dist = Math.min(M.id === 'high' ? 30 : 14, (M.dist + (M.id === 'shared' ? spread * 0.6 : 0)) * V.zoom);
  if (driving && M.id !== 'high') dist = Math.max(dist, 8.5 * V.zoom);
  if (ps.some((kk) => kk.swim && kk.dive > 0.6) && M.id !== 'high') dist = Math.min(dist, 5.5 * V.zoom);
  // don't let a palm trunk, lantern pole or statue stand between the camera and the kids: come in front of it
  if (M.id !== 'high') {
    const ux = Math.sin(V.yaw), uz = Math.cos(V.yaw);
    for (const o of [...solids, ...beachLanterns.map((l) => ({ x: l.x, z: l.z, r: 0.5 }))]) {
      if (o.top !== undefined || o.r > 2.2) continue;
      const t = (o.x - c.x) * ux + (o.z - c.z) * uz;
      if (t < 0.8 || t > dist) continue;
      const perp = Math.abs((o.x - c.x) * uz - (o.z - c.z) * ux);
      if (perp < o.r + 0.45) dist = Math.max(2.6, Math.min(dist, t - o.r - 0.7));
    }
  }
  const h = M.h * V.zoom + V.tilt * dist * 0.6 + (M.id === 'shared' ? dist * 0.3 - M.h * 0.0 : 0);
  const tx = c.x + Math.sin(V.yaw) * dist, tz = c.z + Math.cos(V.yaw) * dist;
  let ty = Math.max(c.y + h, heightAt(tx, tz) + 0.9, 0.6);
  // a diving kid: the camera dives too, staying under the surface and above the sand
  const diver = ps.find((kk) => kk.swim && kk.dive > 0.6);
  if (diver) ty = Math.min(-0.45, Math.max(c.y + 1.1 * V.zoom + V.tilt * 2, heightAt(tx, tz) + 0.6));
  const k = Math.min(1, dt * 4);
  C.x += (tx - C.x) * k; C.z += (tz - C.z) * k; C.y += (ty - C.y) * k;
  const look = new THREE.Vector3(c.x - C.x, c.y + M.look - C.y, c.z - C.z);
  C.yaw = Math.atan2(-look.x, -look.z);
  C.pitch = Math.atan2(look.y, Math.hypot(look.x, look.z));
}

// ---------------- gameplay ----------------
const game = initGameplay({
  scene, camera, kids, input, heightAt, shoreZ,
  lanterns: beachLanterns,
  jellies,
  isActive: (i) => joined[i],
  screenOf: (i, v) => {
    const half = split && i < 2;
    const c = half ? viewCam[i] : camera;
    const q = v.clone().project(c);
    const w = half ? innerWidth / 2 : innerWidth, x0 = half && i === 0 ? innerWidth / 2 : 0;
    return { x: x0 + (q.x * 0.5 + 0.5) * w, y: (-q.y * 0.5 + 0.5) * innerHeight };
  },
  turtleSpot: new THREE.Vector3(-20, 0, shoreZ(-20) + 1.5),
  elephantSpot: new THREE.Vector3(-8, 0, shoreZ(-8) + 6),
  onCheer: (k) => { if (k && k.player >= 0) { k.action = 2.4; play(k, 'cheer', 0.2); } },
  onParty: () => {
    // a wave of sky lanterns rises right over the bay
    skyLanterns.forEach((m, i) => { m.position.set(-40 + Math.random() * 80, 1 + Math.random() * 6, -8 - Math.random() * 50); m.userData.v = 1.6 + Math.random() * 1.6; });
  },
  quest: {
    gate: { x: GATE_X, z: GATE_Z },
    temple: { x: 0, z: TEMPLE.z - 4, r: 17 },
    templeDoor: TEMPLE_DOOR,
    castle: { x: 0, z: CASTLE.z - 2, r: 12 },
    buildSpot: { x: BUILD_ZONE.x, z: BUILD_ZONE.z, r: 9 },
    shrines: SHRINES,
    tabletArea: { x: 0, z: TEMPLE.z - 12, r0: 3, r1: 11 },
    extraPois: [{ x: -372, z: 60, icon: '🌳', size: 14 }, { x: -200, z: 8, icon: '🛶', size: 12 }, { x: MARKET.x, z: MARKET.z, icon: '🏮', size: 14 }, { x: HARBOR.x, z: HARBOR.z, icon: '🏙️', size: 14 }, { x: LHC.x, z: LHC.z, icon: '🗼', size: 13 }, { x: VALLEY.x, z: VALLEY.z + 20, icon: '💎', size: 13 }, { x: TERRACES.x, z: TERRACES.z, icon: '🌾', size: 13 }, { x: SPRINGS.x, z: SPRINGS.z, icon: '♨️', size: 12 }, { x: PEAK.x, z: PEAK.z, icon: '🌋', size: 14 }, { x: 0, z: -62, icon: '🐠', size: 14 }, { x: VILLAGE.x, z: VILLAGE.z, icon: '🏘️', size: 14 }, { x: 21, z: TEMPLE.z + 6, icon: '💦', size: 10 }, { x: -11, z: 129, icon: '💦', size: 10 }, { x: -17, z: TEMPLE.z + 2, icon: '🌳', size: 12 }],
    onStep: (n, silent) => questVisuals(n, silent),
    onShrine: (i) => { shrineGlow[i].intensity = 6; },
  },
});
// what each story step changes in the world
function questVisuals(n, silent) {
  if (n >= 1) gateCurtain.open = true;
  if (n >= 3) { upCurtain.open = true; templeAwake = true; }
  if (n >= 4 && !silent) skyLanterns.forEach((m) => { m.position.set(-20 + Math.random() * 40, CASTLE.h + Math.random() * 4, CASTLE.z - 10 + Math.random() * 20); m.userData.v = 1.4 + Math.random() * 1.4; });
}
let templeAwake = false;
questVisuals(game.step(), true);
SHRINES.forEach((sh, i) => { if (game.shrineDone(i)) shrineGlow[i].intensity = 6; });
vehicles = initVehicles({
  scene, gltf, kids, heightAt, shoreZ, walkable, pushOut, play, game, input, riverAt,
  isJoined: (i) => joined[i], refreshRing, ringColor: (i) => RING_COLORS[i] || '#fff',
});
window.__veh = vehicles;
// the village terrace: houses, the market, creatures, the banyan treehouse, the bamboo tower with its zipline, giant tic-tac-toe
{
  const rot = -Math.PI / 2 - 0.35, fw = { x: Math.sin(rot), z: Math.cos(rot) };
  const nx = 21 + fw.x * 5, nz = TEMPLE.z + 6 + fw.z * 5;
  village = initVillage({
    scene, model, gltf, heightAt, V: VILLAGE, ROAD, addSurface, addClimb, floorAt, blockedAt, game, kids, play, input, shoreZ, T,
    isJoined: (i) => joined[i], ringColor: (i) => RING_COLORS[i] || '#fff',
    cheer: (k) => { k.action = 2.2; k.actionKey = 'cheer'; play(k, 'cheer', 0.2); },
    spots: VILLAGE_SPOTS,
    nagaSpot: { x: nx, z: nz, y: heightAt(nx, nz) + 1.2, rot: rot + Math.PI },
  });
}
// the reef under the lagoon
sea = initSea({ scene, gltf, heightAt, game, kids, isJoined: (i) => joined[i], uTime: causticUniforms.uTime });
// the wider world: each region is built only when someone comes near
let savePosT = 4;
const regions = regionLoader({ scene, camera, kids, isJoined: (i) => joined[i] });
regions.add({ name: 'mangrove', x: -255, z: 28, r: 125, build: (group) => buildMangrove({ group, heightAt, river: RIVER.pts, game, kids, isJoined: (i) => joined[i], isLit: () => quest.flag('spark2') }) });
{
  const [ax, az] = ROAD2.pts[ROAD2.pts.length - 2], [bx, bz] = ROAD2.pts[ROAD2.pts.length - 1];
  const gate = { x: bx + 3, z: bz + (bz - az) / (bx - ax) * 3, rot: Math.atan2(bx - ax, bz - az) };
  regions.add({ name: 'market', x: MARKET.x, z: MARKET.z, r: 40, build: (group) => buildMarket({ group, heightAt, M: MARKET, gate, game, kids, isJoined: (i) => joined[i] }) });
}
window.__regions = regions;
// the quest engine: the family's bag, conversations and story flags (the story itself lives in quests.js)
const quest = initQuest({ game, input, kids, isJoined: (i) => joined[i], color: (i) => (i === 1 ? '#ff5fa2' : '#3d8bff') });
{ const busy0 = game.busy; game.busy = (k) => busy0(k) || quest.busy(k); }
addEventListener('keydown', (e) => { if (e.code === 'KeyJ' && mode === 'play') quest.journal(); });
window.__quest = quest;
// the story: prologue and chapter 1 in the bay
let goal1 = null;
const ch1 = initChapter1({ scene, quest, game, input, kids, joined, heightAt, shoreZ, gltf, creatures, play,
  canSwim: (x, z) => z > -76 && Math.abs(x) < 64 && !inSolid(x, z, 1.2) && Math.hypot(x + 22, z + 44) > 10 && !boats.some((b) => Math.hypot(x - b.position.x, z - b.position.z) < 6),
  castle: { x: CASTLE_AT.x, y: heightAt(CASTLE_AT.x, CASTLE_AT.z) + 19, z: CASTLE_AT.z }, rumble: (i, s, ms) => input.rumble(i, s, ms), setGoal: (f) => { goal1 = f; } });
{ const busy1 = game.busy; game.busy = (k) => busy1(k) || ch1.busy(); }
// chapter 2: the village, Grandpa up the river, and the firefly tree
const ch2 = initChapter2({ scene, quest, game, input, kids, joined, heightAt, gltf, play, rumble: (i, s, ms) => input.rumble(i, s, ms),
  V: VILLAGE, spots: VILLAGE_SPOTS, ROAD2: ROAD2.pts, RIVER: RIVER.pts, barriers, village, menu: () => menu, ch1 });
{ const busy2 = game.busy; game.busy = (k) => busy2(k) || ch2.busy(); }
// chapter 3: the night market, Mango Harbor and the lighthouse
const ch3 = initChapter3({ scene, quest, game, input, kids, joined, heightAt, gltf, play, rumble: (i, s, ms) => input.rumble(i, s, ms),
  HARBOR, LHC, ROAD3: ROAD3.pts, MARKET, barriers, ch1, castle: { x: CASTLE_AT.x, y: heightAt(CASTLE_AT.x, CASTLE_AT.z) + 19, z: CASTLE_AT.z } });
{ const busy3 = game.busy; game.busy = (k) => busy3(k) || ch3.busy(); }
window.__ch3 = ch3;
// chapter 4: the waterfall valley and the crystal cave
const ch4 = initChapter4({ scene, quest, game, input, kids, joined, heightAt, gltf, play, rumble: (i, s, ms) => input.rumble(i, s, ms),
  VALLEY, ROAD4: ROAD4.pts, EXIT4, barriers, ch1 });
{ const busy4 = game.busy; game.busy = (k) => busy4(k) || ch4.busy(); }
window.__ch4 = ch4;
// chapter 5: the rice terraces, Karni's taxi and the waking temple
const ch5 = initChapter5({ scene, quest, game, input, kids, joined, heightAt, gltf, play, rumble: (i, s, ms) => input.rumble(i, s, ms),
  TERRACES, TEMPLE, CASTLE, VILLAGE, MARKET, HARBOR, VALLEY, FTREE: { x: RIVER.pts[RIVER.pts.length - 1][0] + 6, z: RIVER.pts[RIVER.pts.length - 1][1] + 6 }, barriers, ch1,
  wakeTemple: () => { templeAwake = true; upCurtain.open = true; } });
{ const busy5 = game.busy; game.busy = (k) => busy5(k) || ch5.busy(); }
window.__ch5 = ch5;
// chapter 6: the cable car, the monkey spa, the anti-cold soup and Ananos on the peak
const ch6 = initChapter6({ scene, quest, game, input, kids, joined, heightAt, gltf, play, rumble: (i, s, ms) => input.rumble(i, s, ms),
  TERRACES, SPRINGS, PEAK, ROAD6: ROAD6.pts, RIVER_BANK: { x: -200, z: 16 }, CHEF_AT: { x: 207.1, z: 76.8 },
  CASTLE_YARD: { x: 0, z: CASTLE.z - 8, y: heightAt(0, CASTLE.z - 8) }, barriers, ch1 });
{ const busy6 = game.busy; game.busy = (k) => busy6(k) || ch6.busy(); }
window.__ch6 = ch6;
// the finale: invitations, the six lantern doors, everybody arrives, a thousand lanterns
const ch7 = initChapter7({ scene, quest, game, input, kids, joined, heightAt, gltf, play, rumble: (i, s, ms) => input.rumble(i, s, ms), CASTLE, ch1,
  YARD: { x: 0, z: CASTLE.z - 8 },
  launchLanterns: (n) => { for (let i = 0; i < n; i++) { const m = skyLanterns[Math.floor(Math.random() * skyLanterns.length)]; if (!m) return; m.position.set(-14 + Math.random() * 28, CASTLE.h + 1 + Math.random() * 3, CASTLE.z - 14 + Math.random() * 12); m.userData.v = 1.4 + Math.random() * 1.4; } } });
{ const busy7 = game.busy; game.busy = (k) => busy7(k) || ch7.busy(); }
window.__ch7 = ch7;
const storyChapters = [ch2, ch3, ch4, ch5, ch6, ch7];
const doneFlags = ['ch2_done', 'ch3_done', 'ch4_done', 'ch5_done', 'ch6_done', 'game_done'];
const curChapter = () => storyChapters[Math.max(0, doneFlags.findIndex((f) => !quest.flag(f)))] || storyChapters[storyChapters.length - 1];
ch1.setHintNext((k) => curChapter().hint(k));
// ---------- where to go next: the story's current step, shown as a column of light, an arrow and the map's star ----------
function storyTarget(from) {
  if (quest.flag('game_done')) return null;
  const t = (ch1.target && ch1.target(from)) || (curChapter().target && curChapter().target(from));
  return t && isFinite(t.x) && isFinite(t.z) ? t : null;
}
{ const obj0 = game.objective; game.objective = (from) => { const t = storyTarget(from); if (t) return { x: t.x, z: t.z, text: '' }; return quest.flag('intro') ? null : obj0(from); }; }
window.__storyTarget = (f) => storyTarget(f);
const beacon = new THREE.Group();
{
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.4, 70, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  col.position.y = 35; beacon.add(col);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.5, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.y = 0.08; beacon.add(ring); beacon.userData.ring = ring; beacon.userData.col = col;
  beacon.visible = false; scene.add(beacon);
}
const goalArrow = document.createElement('div'); goalArrow.className = 'goalarrow';
goalArrow.innerHTML = '<i>➤</i><b></b>';
document.body.appendChild(goalArrow);
{ const st = document.createElement('style'); st.textContent = `
.goalarrow{position:fixed;z-index:5;left:0;top:0;transform:translate(-50%,-50%);display:none;align-items:center;gap:.6vh;padding:.8vh 1.4vh;border-radius:3vh;background:rgba(40,24,60,.62);backdrop-filter:blur(6px);color:#ffe27a;font:700 2.4vh Fredoka,Rubik,Arial;pointer-events:none;box-shadow:0 0 2vh rgba(255,226,122,.35)}
.goalarrow.on{display:flex}
.goalarrow i{font-style:normal;display:inline-block;font-size:2.8vh;transform:rotate(var(--a,0rad))}
.goalarrow b{color:#fff;font-weight:700;direction:rtl}
`; document.head.appendChild(st); }
const tmpGoal = new THREE.Vector3();
function updateGuide(dt, t) {
  const lead = kids.find((k) => k.player === lastActive && joined[k.player]) || kids.find((k) => k.player >= 0);
  const tgt = mode === 'play' && lead && !document.body.classList.contains('talking') ? storyTarget(lead.holder.position) : null;
  if (!tgt) { beacon.visible = false; goalArrow.classList.remove('on'); return; }
  const p = lead.holder.position, d = Math.hypot(tgt.x - p.x, tgt.z - p.z);
  const gy = Math.max(heightAt(tgt.x, tgt.z), -0.5);
  beacon.visible = d > 5; beacon.position.set(tgt.x, gy, tgt.z);
  beacon.userData.ring.scale.setScalar(1 + (t % 1.6) * 0.5); beacon.userData.ring.material.opacity = 0.6 * (1 - (t % 1.6) / 1.6);
  beacon.userData.col.material.opacity = Math.min(0.24, 0.05 + d / 200);
  if (d < 5 || split) { goalArrow.classList.remove('on'); return; }
  // on screen: a tag floating over the spot; off screen: an arrow on the edge pointing the way
  tmpGoal.set(tgt.x, gy + 2.5, tgt.z).project(camera);
  const behind = tmpGoal.z > 1;
  let x = tmpGoal.x, y = tmpGoal.y; if (behind) { x = -x; y = -y; }
  const inside = !behind && Math.abs(x) < 0.85 && Math.abs(y) < 0.8;
  let ang;
  if (inside) ang = Math.PI / 2;
  else { const m = Math.max(Math.abs(x) / 0.88, Math.abs(y) / 0.78) || 1; x /= m; y /= m; ang = Math.atan2(-y, x); y = Math.max(-0.5, y); }
  goalArrow.style.left = ((x * 0.5 + 0.5) * innerWidth) + 'px'; goalArrow.style.top = ((-y * 0.5 + 0.5) * innerHeight) + 'px';
  goalArrow.style.setProperty('--a', ang + 'rad');
  const txt = `${Math.round(d)} מ׳`; const b = goalArrow.querySelector('b'); if (b.textContent !== txt) b.textContent = txt;
  goalArrow.classList.add('on');
}
// the goal line always says which chapter it belongs to, so the story stands apart from free wandering
game.setGoalOverride(() => {
  const g = (goal1 && goal1()) || storyChapters.map((c) => c.goal()).find(Boolean);
  if (g) return `פרק ${Math.max(1, Math.min(7, quest.chapter() || 1))} · ${g}`;
  return quest.flag('game_done') ? '🏆 האי שלכם! בונים בחצר הטירה, חוקרים ואוספים צדפים' : null;
});
quest.drawBag && quest.drawBag(); // items are registered by the chapters; redraw a saved bag now that they are known
window.__ch2 = ch2;
game.bubbles = (p) => bubbles(p, 3);
if (vehicles) vehicles.lockBoats = () => !quest.flag('boat_fixed');
game.setStoryQuiet(() => true); // the chapters' characters do the talking now; the old welcome lines stay off
window.__ch1 = ch1;
window.__sea = sea;
wardrobe = initWardrobe({ scene, kids, gltf: new GLTFLoader() });
menu = initMenu({
  kids, input, game, wardrobe, heightAt, shoreZ, play,
  leaveVehicle: (k) => vehicles && vehicles.leave(k),
  isMuted: () => localStorage.getItem('magic-bay-muted') === '1',
  toggleMute: () => toggleMute(),
  openFilms: () => media && media.gallery.show(),
  filmsOpen: () => !!(media && media.gallery.on),
  onOpen: () => { mode = 'menu'; cinematic = false; joined.fill(false); kids.forEach(refreshRing); },
  onStart: ({ count, pick, ctrl }) => {
    playerCount = count;
    // keyboard and mouse plays best from behind the kid, with the mouse captured
    if (input.mode !== 'kbm') { setCamMode(count === 1 ? 0 : 2); G.manualT = 0; }
    if (input.mode === 'kbm') { setCamMode(0); G.tilt = 0.15; lockMouse(); }
    // the picked kids belong to the players; with one player, another kid tags along as a companion
    kids.forEach((k) => { k.player = -1; });
    pick.forEach((id, i) => { const k = kids.find((kk) => kk.name === `kid-${id}`); if (k) k.player = i; });
    if (count === 1) { const tag = kids.find((k) => k.player < 0 && k.name !== 'kid-shai') || kids.find((k) => k.player < 0); if (tag) tag.player = 1; }
    joined.fill(false); for (let i = 0; i < count; i++) joined[i] = true;
    idleFor.fill(0); lastActive = 0; kids.forEach(refreshRing); game.swapped();
    // a brand-new family starts with the opening film
    if (media && !media.seen(0) && !localStorage.getItem('magic-bay-pos')) media.play(0);
    // pick up where the family stopped: every kid goes back to where they last stood
    try {
      const P = JSON.parse(localStorage.getItem('magic-bay-pos') || 'null');
      if (P && P.kids) for (const k of kids) {
        const v = P.kids[k.name]; if (!v) continue;
        const [x, y, z, hd] = v; if (!isFinite(x) || !isFinite(z)) continue;
        k.holder.position.set(x, Math.max(groundAt(x, z, y + 0.3), y), z); k.heading = hd || 0; k.fy = undefined;
      }
    } catch (e) {}
    mode = 'play'; cinematic = false; showHint(12);
  },
});
window.__menu = menu;
// the music follows the lead kid: the bay, the jungle paths, the towns, under the sea, the mountain, and the festival
function musicZone() {
  if (mode === 'menu') return 'theme';
  const k = kids.find((kk) => kk.player === lastActive) || kids[0]; if (!k) return 'bay';
  if (k.swim && (k.dive || 0) > 0.4) return 'sea';
  const { x, z } = k.holder.position, d = (P) => Math.hypot(x - P.x, z - P.z);
  if (quest.chapter() >= 7 && d(CASTLE) < 45) return 'theme';
  if (d(PEAK) < 45 || d(SPRINGS) < 35) return 'peak';
  if (d(VILLAGE) < 40 || d(MARKET) < 48 || d(HARBOR) < 48 || d(LHC) < 32) return 'town';
  if (x < -45 || d(TEMPLE) < 42 || d(VALLEY) < 60 || d(TERRACES) < 38 || (z > 18 && Math.abs(x) < 30)) return 'jungle';
  return 'bay';
}
media = initMedia({ input, quest, isMuted: () => localStorage.getItem('magic-bay-muted') === '1', zone: musicZone, onBusy: () => {} });
{ const setCh = quest.setChapter; quest.setChapter = (n) => { const old = quest.chapter(); setCh(n); if (n > old) media.chapterDone(n - 1); }; }
window.__media = media;
building = initBuilding({
  scene, tex: (u) => tex(u), zone: BUILD_ZONE, groundAt: (x, z) => heightAt(x, z), input,
  getShells: (i) => game.shells(i), spendShells: (i, n) => game.spend(i, n), toast: (h) => game.toast(h), sfx: game.sfx, kidsRef: () => kids,
});
game.setBuilding(building);
window.__build = building;
minimap = createMinimap({
  heightAt,
  onPath: (x, z) => (PATHS.some((S) => z > S.z0 - 3 && z < S.z1 + 2) && Math.abs(x - pathX(z)) < PATH.w * 0.9) || road2At(x, z).d < 3,
  karsts: karstQueue.map((k) => ({ x: k.x, z: k.z, r: k.r })),
  regions: [{ x: -250, z: 40, name: 'נהר המנגרובים' }, { x: 198, z: 92, name: 'שוק הלילה' }, { x: 0, z: -14, name: 'המפרץ הקסום' }, { x: 14, z: 45, name: "שביל הג'ונגל" }, { x: 0, z: 80, name: 'המקדש העתיק' }, { x: 0, z: 170, name: 'הטירה שלכם' }],
});
window.__map = minimap;
window.__game = game; window.__kids = kids;

// ---------------- loop ----------------
const clock = new THREE.Clock();
scene.background = new THREE.Color('#f2b98f');
const stats = document.getElementById('stats');
let frames = 0, acc = 0, dynScale = 1;
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  flyMat.uniforms.uScale.value = innerHeight * QUALITY.dpr;
}
addEventListener('resize', resize);

manager.onLoad = () => { setTimeout(() => document.getElementById('loading').classList.add('done'), 300); setTimeout(() => { if (menu && !menu.opened) { menu.opened = true; mode = 'menu'; cinematic = false; menu.open(); } }, 400); };
if (/[?&]debug/.test(location.search)) document.body.classList.add('debug');
// the controls legend: shows when someone joins, and again whenever nobody has touched anything for a while
const hintEl = document.getElementById('hint');
let hintT = 0, idleT = 0, hintKb = false;
function showHint(sec = 10) { hintT = sec; hintEl.classList.add('on'); }
// mute: the corner button, N on the keyboard, or clicking the right stick (R3)
const muteBtn = document.getElementById('mute');
function applyMute() {
  const m = localStorage.getItem('magic-bay-muted') === '1';
  muteBtn.textContent = m ? '🔇' : '🔊'; muteBtn.setAttribute('aria-label', m ? 'להחזיר את הקול' : 'השתקה');
  document.querySelectorAll('audio').forEach((a) => { a.muted = m || document.hidden; });
  if (m && 'speechSynthesis' in window) speechSynthesis.cancel();
  game && game.setMuted && game.setMuted(m);
}
function toggleMute() {
  localStorage.setItem('magic-bay-muted', localStorage.getItem('magic-bay-muted') === '1' ? '0' : '1'); applyMute();
  const m = localStorage.getItem('magic-bay-muted') === '1';
  game && game.toast && game.toast(m ? '🔇 הקול כבוי' : '🔊 הקול דולק', 1600);
}
// leaving the tab silences everything at once; coming back restores the player's own choice
document.addEventListener('visibilitychange', () => { applyMute(); if (document.hidden) { document.querySelectorAll('audio').forEach((a) => { a.muted = true; }); if ('speechSynthesis' in window) speechSynthesis.cancel(); } });
muteBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); muteBtn.blur(); });
applyMute();
const HINT_PAD = hintEl.innerHTML;
const HINT_KBM = '<span><b class="k">W A S D</b> הליכה</span><span><b class="k">🖱️</b> להסתכל</span><span><b class="k">רווח</b> קפיצה</span><span><b class="k">קליק</b> לדבר</span><span><b class="k">קליק ימני</b> טריק</span><span><b class="k">Shift</b> לאט</span><span><b class="k">C</b> להתכופף</span><span><b class="k">Tab</b> להחליף ילד</span><span><b class="k">גלגלת</b> זום</span><span><b class="k">M</b> מפה</span><span><b class="k">V</b> מצלמה</span><span><b class="k">N</b> שקט</span>';
let hintMode = 'pad';
const lockTip = document.createElement('div'); lockTip.className = 'locktip'; lockTip.innerHTML = '🖱️ קליק על המסך מפעיל את העכבר<small>Esc משחרר</small>'; document.body.appendChild(lockTip);
const BTN_C = { A: '#3fb950', B: '#e5534b', X: '#3d8bff', Y: '#f2c14e' };
function contextKeys(k, kb) {
  const b = (pad, key, label) => `<span><b ${kb ? 'class="k"' : `style="background:${BTN_C[pad] || '#6b6b7b'}"`}>${kb ? key : pad}</b> ${label}</span>`;
  const v = k.vehicle;
  if (v && k.seat !== 'driver') return b('B', 'C', 'לרדת');
  if (v && v.type === 'moto') return [b('A', 'רווח', 'קפיצה'), b('X', 'קליק', v.air ? 'סלטה' : 'ווילי'), b('Y', 'קליק ימני', v.air ? 'סיבוב' : 'צפירה'), b('B', 'C', 'לרדת')].join('');
  if (v) return [b('RT', 'Shift', 'מהר יותר'), b('A', 'רווח', 'צפירה'), b('B', 'C', 'לרדת')].join('');
  if (k.swim && k.dive > 0.3) return [b('A', 'רווח', 'למעלה'), b('B', 'C', 'למטה'), b('🕹️', 'WASD', 'לשחות')].join('');
  if (k.swim) return [b('B', 'C', 'לצלול'), b('🕹️', 'WASD', 'לשחות'), b('X', 'קליק', 'לדבר')].join('');
  if (k.climb) return [b('🕹️', 'WASD', 'לטפס'), b('A', 'רווח', 'לקפוץ למטה')].join('');
  return [b('A', 'רווח', 'קפיצה'), b('X', 'קליק', 'לדבר / לקחת'), b('Y', 'קליק ימני', 'טריק'), b('B', 'C', 'להתכופף'), b('LB RB', 'Tab', 'ילד אחר'), b('☰', 'M', 'מפה')].join('');
}
function updateHint(dt) {
  // keyboard and mouse: let go of the mouse whenever a panel needs the cursor, and invite a click to take it back
  if (input.mode === 'kbm') {
    const busy = mode !== 'play' || document.body.classList.contains('talking') || document.body.classList.contains('quizzing') || document.body.classList.contains('building') || document.body.classList.contains('in-home');
    if (mouse.locked && busy) document.exitPointerLock && document.exitPointerLock();
    lockTip.classList.toggle('on', !mouse.locked && !busy);
  } else lockTip.classList.remove('on');
  const wantHint = input.mode === 'kbm' ? 'kbm' : 'pad';
  if (wantHint !== hintMode) { hintMode = wantHint; hintEl.innerHTML = wantHint === 'kbm' ? HINT_KBM : HINT_PAD; hintKb = null; }
  if (input.players.some((s) => s && s.mutePressed)) toggleMute();
  // the legend follows what the kid is doing right now (walking, swimming, diving, driving, the motorbike)
  { const lead = kids.find((k) => k.player === lastActive && joined[k.player]) || kids.find((k) => k.player >= 0);
    const html = lead ? contextKeys(lead, input.mode === 'kbm') : null;
    if (html && html !== hintEl._ctx) { hintEl._ctx = html; hintEl.innerHTML = html; hintKb = null; }
    if (mode === 'play') hintEl.classList.add('on'); }
  const any = input.players.some((s) => s && s.connected && (Math.hypot(s.move.x, s.move.y) > 0.2 || s.a || s.b || s.x || s.y));
  idleT = any ? 0 : idleT + dt;
  if (mode === 'play' && idleT > 25) { idleT = -40; showHint(8); }
  // on a Mac with no controllers, add the keyboard keys
  const kb = input.padCount === 0 && input.mode !== 'kbm';
  if (kb !== hintKb) { hintKb = kb; const l = hintEl.querySelector('.kb-line'); if (kb && !l) hintEl.insertAdjacentHTML('beforeend', '<span class="kb-line">מקלדת: WASD · רווח · E · R · Q · Tab · M · N שקט</span>'); if (!kb && l) l.remove(); }
  // a character is talking: the subtitles own the bottom of the screen, and the legend waits
  const talking = !!document.querySelector('.say.on, .talk.on');
  hintEl.classList.toggle('hush', talking);
  if (hintT > 0 && !talking) { hintT -= dt; if (hintT <= 0) hintEl.classList.remove('on'); }
}

// split screen: each half is drawn straight to the canvas with its own camera (the glow and haze effects are skipped
// while split, which also keeps the frame rate up), and its own sun shadow around its kid
// ---------- underwater look ----------
const airFog = scene.fog, seaFog = new THREE.FogExp2('#1f8a98', 0.045), airBg = scene.background, seaBg = new THREE.Color('#1a7484');
const uwEls = [0, 1, 2].map((i) => { const d = document.createElement('div'); d.className = 'uw uw' + i; document.body.appendChild(d); return d; });
function setUnder(cam) {
  const under = cam.position.y < Math.sin(clockT * 1.6 + cam.position.x * 0.3) * 0.05 - 0.02;
  scene.fog = under ? seaFog : airFog; scene.background = under ? seaBg : airBg;
  if (window.__pano) window.__pano.visible = !under; if (window.__dome) window.__dome.visible = !under;
  return under;
}
function renderSplit() {
  const W = innerWidth, H = innerHeight, hw = Math.floor(W / 2);
  renderer.setScissorTest(true);
  for (const i of [0, 1]) {
    const V = views[i], c = viewCam[i];
    c.position.set(V.cam.x, V.cam.y, V.cam.z); c.rotation.set(V.cam.pitch, V.cam.yaw, 0, 'YXZ');
    c.aspect = hw / H; c.updateProjectionMatrix(); c.updateMatrixWorld();
    window.__pano.position.set(V.cam.x, 0, V.cam.z); window.__dome.position.set(V.cam.x, 0, V.cam.z);
    sun.position.copy(SUN_DIR).multiplyScalar(200).add(new THREE.Vector3(V.cam.x, 0, V.cam.z - 30)); sun.target.position.set(V.cam.x, 0, V.cam.z - 30); sun.target.updateMatrixWorld();
    const x = i === 0 ? W - hw : 0;
    renderer.setViewport(x, 0, hw, H); renderer.setScissor(x, 0, hw, H);
    uwEls[i].classList.toggle('on', setUnder(c));
    renderer.render(scene, c);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  uwEls[2].classList.remove('on');
}
// a small marker at the edge of each player's view points to their partner when the partner is out of sight
const buddyEls = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'buddy'; document.body.appendChild(d); return d; });
function updateBuddies() {
  const ps = playing();
  buddyEls.forEach((el, i) => {
    const me = ps.find((k) => k.player === i), other = ps.find((k) => k.player !== i);
    if (mode !== 'play' || !me || !other) { el.classList.remove('on'); return; }
    const half = split;
    const c = half ? viewCam[i] : camera;
    const v = other.holder.position.clone(); v.y += 1.2;
    const q = v.clone().project(c);
    const behind = q.z > 1;
    if (!half && !behind && Math.abs(q.x) < 0.92 && Math.abs(q.y) < 0.9) { el.classList.remove('on'); return; }
    if (half && !behind && Math.abs(q.x) < 0.85 && Math.abs(q.y) < 0.85) { el.classList.remove('on'); return; }
    let ax = behind ? -q.x : q.x, ay = behind ? -q.y : q.y;
    const m = Math.max(Math.abs(ax), Math.abs(ay)) || 1; ax /= m; ay /= m;
    const w = half ? innerWidth / 2 : innerWidth, x0 = half && i === 0 ? innerWidth / 2 : 0;
    const px = x0 + (ax * (half ? 0.34 : 0.42) + 0.5) * w, py = (-ay * 0.4 + 0.5) * innerHeight + (half ? (i === 0 ? -1 : 1) * innerHeight * 0.06 : 0);
    const d = Math.round(me.holder.position.distanceTo(other.holder.position));
    const ang = Math.atan2(-ay, ax);
    el.style.left = px + 'px'; el.style.top = py + 'px'; el.style.setProperty('--c', RING_COLORS[other.player]); el.style.setProperty('--a', ang + 'rad');
    const html = `<i></i><img src="assets/face-${other.name.slice(4)}.jpg" alt=""><span>${d} מ׳</span>`;
    if (el._h !== html) { el.innerHTML = html; el._h = html; }
    el.classList.add('on');
  });
}
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  input.update();
  if (media) media.update(dt);
  const filmOn = !!(media && media.active());
  const cmode = filmOn ? 'film' : mode;
  causticUniforms.uTime.value = t;
  waterMat.uniforms.uTime.value = t;

  if (!filmOn) updatePlayers(dt);
  if (vehicles) vehicles.update(dt, clockT);
  if (menu && !filmOn) menu.update(dt);
  if (wardrobe) wardrobe.update(dt, clockT);
  if (village) village.update(dt, clockT);
  if (sea) sea.update(dt, clockT);
  regions.update(dt, clockT);
  if (performance.now() > (tick.scanAt || 0)) { tick.scanAt = performance.now() + 2000; solidScan(); }
  // remember where everyone is, a few times a minute (the vehicles and quests keep their own saves)
  savePosT -= dt;
  if (mode === 'play' && savePosT <= 0) {
    savePosT = 4;
    const P = { t: Date.now(), kids: {} };
    for (const k of kids) { const p = k.holder.position; if (!k.vehicle) P.kids[k.name] = [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +(k.heading || 0).toFixed(2)]; }
    localStorage.setItem('magic-bay-pos', JSON.stringify(P));
  }
  updateHint(dt);
  updateGuide(dt, t);
  if (!filmOn) { game.update(dt, t); quest.update(dt); }
  ch1.update(dt, clockT, cmode);
  ch2.update(dt, clockT, cmode);
  ch3.update(dt, clockT, cmode);
  ch4.update(dt, clockT, cmode);
  ch5.update(dt, clockT, cmode);
  ch6.update(dt, clockT, cmode);
  ch7.update(dt, clockT, cmode);
  updateWater(dt, clockT);
  clockT = t;
  for (const c of curtains) { const u = c.m.material.uniforms.uFade; u.value += ((c.open ? 0 : 1) - u.value) * Math.min(1, dt * 1.5); c.m.visible = u.value > 0.01; }
  if (templeLight) { const want = templeAwake ? 9 + Math.sin(t * 2) * 1.5 : 0.6; templeLight.intensity += (want - templeLight.intensity) * Math.min(1, dt * 1.2); templeBeam.material.opacity += ((templeAwake ? 0.16 : 0) - templeBeam.material.opacity) * Math.min(1, dt); }
  shrineGlow.forEach((l, i) => { if (l.intensity > 0) l.intensity = 5 + Math.sin(t * 3 + i) * 1.2; });
  for (const f of falls) for (const m of f.mist) { m.ph += dt * 0.6; m.m.position.y = m.y + Math.sin(m.ph) * 0.35; m.m.material.opacity = 0.22 + 0.12 * Math.sin(m.ph * 1.3); }
  if (minimap && ((frameNo = (frameNo || 0) + 1) % 2 === 0)) {
    const vis = mode === 'play';
    if (vis) {
      const pl = kids.filter((k) => k.player >= 0 && joined[k.player]).map((k) => ({ x: k.holder.position.x, z: k.holder.position.z, heading: k.heading, color: RING_COLORS[k.player], face: `assets/face-${k.name.slice(4)}.jpg` }));
      const lead = kids.find((k) => k.player === lastActive);
      minimap.draw(pl, game.pois(), game.objective(lead && lead.holder.position), t);
    }
    document.querySelector('.mmap').style.display = vis ? '' : 'none';
  }
  if (mode === 'play') cinematic = false;
  if (mode === 'menu' && menu) menu.camera(cam, dt);
  else if (mode === 'play') followCamera(dt);
  else if (cinematic) {
    // slow glide along the beach, gently swinging the view across the bay
    cineT += dt * 0.035;
    const k = Math.sin(cineT * Math.PI * 2);
    cam.x = k * 30; cam.z = shoreZ(cam.x) + 14 + Math.cos(cineT * Math.PI * 2) * 2;
    cam.y = heightAt(cam.x, cam.z) + 2.8 + Math.sin(cineT * 4) * 0.6;
    cam.yaw = -k * 0.35 + 0.05; cam.pitch = 0.02;
  } else controls(dt);
  camera.position.set(cam.x, cam.y, cam.z);
  camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
  // the sky stays centered on the camera
  window.__pano.position.set(cam.x, 0, cam.z);
  window.__dome.position.set(cam.x, 0, cam.z);
  sun.position.copy(SUN_DIR).multiplyScalar(200).add(new THREE.Vector3(cam.x, 0, cam.z - 30));
  sun.target.position.set(cam.x, 0, cam.z - 30);

  for (const j of jellies) {
    const u = j.userData; const ph = t * 0.8 + u.phase;
    // during the jellyfish game the gameplay module steers them; otherwise they drift over the lagoon
    if (!u.inGame) {
      j.position.y = u.base.y + Math.sin(ph) * 1.2;
      j.position.x = u.base.x + Math.sin(ph * 0.3) * 2;
    }
    u.bell.scale.set(1 + Math.sin(ph * 2.2) * 0.08, 1 - Math.sin(ph * 2.2) * 0.1, 1 + Math.sin(ph * 2.2) * 0.08);
  }
  for (const b of boats) { b.rotation.z = Math.sin(t * 1.1 + b.position.x) * 0.03; b.position.y = -0.35 + Math.sin(t * 1.3 + b.position.z) * 0.06;  }
  updateKids(dt);
  for (const c of creatures) {
    if (c.kind === 'turtle') { c.h.position.y = c.y0 + Math.sin(t * 0.6) * 0.18; c.h.rotation.z = Math.sin(t * 0.5) * 0.015; }
    else if (!c.free) { c.h.scale.y = 1 + Math.sin(t * 2.2) * 0.012; c.h.rotation.y = -0.4 + Math.sin(t * 0.35) * 0.25; }
  }
  for (const l of lanterns) l.rotation.z = Math.sin(t * 1.4 + l.position.x) * 0.08;

  // sun shafts follow the sun on screen and fade when it's off screen
  {
    const sp = camera.position.clone().add(SUN_DIR.clone().multiplyScalar(500)).project(camera);
    const onScreen = sp.z < 1 && Math.abs(sp.x) < 1.6 && Math.abs(sp.y) < 1.6;
    rays.uniforms.uSun.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
    const target = onScreen ? 0.09 * (1 - Math.min(1, Math.hypot(sp.x, sp.y) / 1.6)) : 0;
    rays.uniforms.uStrength.value += (target - rays.uniforms.uStrength.value) * Math.min(1, dt * 3);
  }
  for (const k of skyLanterns) { k.position.y += k.userData.v * dt; k.position.x += Math.sin(t * 0.3 + k.userData.p) * dt * 0.4; if (k.position.y > 90) k.position.y = 4; k.rotation.y += dt * 0.3; }
  if (split) renderSplit(); else { uwEls[0].classList.remove('on'); uwEls[1].classList.remove('on'); uwEls[2].classList.toggle('on', setUnder(camera)); composer.render(); }
  updateBuddies();

  // adaptive resolution keeps it smooth on the console
  frames++; acc += dt;
  if (acc > 1) {
    const fps = frames / acc;
    if (params.has('fixed')) dynScale = 1; else if (fps < 45 && dynScale > 0.6) dynScale -= 0.1; else if (fps > 58 && dynScale < 1) dynScale += 0.05;
    renderer.setPixelRatio(QUALITY.dpr * dynScale); composer.setPixelRatio(QUALITY.dpr * dynScale);
    stats.textContent = `${fps.toFixed(0)} fps · ${Q} · ${Math.round(innerWidth * QUALITY.dpr * dynScale)}×${Math.round(innerHeight * QUALITY.dpr * dynScale)}`;
    frames = 0; acc = 0;
  }
  requestAnimationFrame(tick);
}
resize();
tick();
window.__cam = cam;
window.__setCinematic = (v) => { cinematic = v; };
function lockMouse() { try { const r = renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* needs a click: the on-screen tip asks for one */ } }
window.__setMode = (m) => { cinematic = false; mode = m; };
window.__dbg = { renderer, scene, camera, composer, THREE };
window.__h = heightAt; window.__ground = groundAt; window.__blocked = blockedAt; window.__walk = walkable; window.__dbg = () => ({ split, joined: [...joined], mode, camMode, playing: playing().map((k) => k.name), playerCount }); window.__solids = solids; window.__px = pathX; window.__shot = (z, back = 9, up = 3.2, look = 0) => { const x = pathX(z - back); Object.assign(window.__cam, { x, z: z - back, y: heightAt(x, z - back) + up, yaw: Math.PI + Math.atan2(pathX(z) - x, back) * -1 + look, pitch: -0.1 }); };
window.__climb = (k, i = 0) => { const c = climbs[i]; const a = c.face; k.holder.position.set(c.x + Math.sin(a) * (c.r + 0.5), c.base, c.z + Math.cos(a) * (c.r + 0.5)); k.fy = c.base; startClimb(k, { c, a }); return c; };
