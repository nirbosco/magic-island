import * as THREE from 'three';

// ---------- deterministic noise ----------
function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) {
  let f = 0, amp = 0.5, fr = 1;
  for (let i = 0; i < 4; i++) { f += amp * vnoise(x * fr, z * fr); fr *= 2.03; amp *= 0.5; }
  return f;
}
function smooth(e0, e1, x) { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

// ---------- layout ----------
export const SEA = 0;
export const MAIN = { x: 0, z: 0, r: 125 };
export const FOREST = { x: 0, z: -205, r: 58 };
export const BRIDGE = { x: 0, z1: -112, z2: -152, y: 2.2, w: 7 };
export const TRACK_R = 92;

// flat pads: stations and village
export const PADS = [
  { name: 'village', x: 0, z: 20, r: 30, h: 3.2 },
  { name: 'math', x: -34, z: -58, r: 10, h: 3.2 },
  { name: 'fruit', x: 40, z: 34, r: 10, h: 3.2 },
  { name: 'words', x: -48, z: 30, r: 10, h: 3.2 },
  { name: 'shop', x: 22, z: -18, r: 9, h: 3.2 },
  { name: 'race', x: 0, z: 70, r: 12, h: 3.2 },
  { name: 'lab', x: 0, z: -205, r: 14, h: 3.4 },
  { name: 'bridgeN', x: 0, z: -110, r: 9, h: 2.4 },
  { name: 'bridgeS', x: 0, z: -154, r: 9, h: 2.6 },
];

function islandMask(x, z, isl) {
  const dx = x - isl.x, dz = z - isl.z;
  const ang = Math.atan2(dz, dx);
  const wobble = 1 + 0.12 * Math.sin(ang * 3 + 1.3) + 0.07 * Math.sin(ang * 7 + 0.4);
  const d = Math.sqrt(dx * dx + dz * dz) / (isl.r * wobble);
  return 1 - smooth(0.62, 1.0, d);
}

export function heightAt(x, z) {
  const m = Math.max(islandMask(x, z, MAIN), islandMask(x, z, FOREST));
  let h = -6 + m * 9.5;
  const hills = fbm(x * 0.018 + 5, z * 0.018 - 3);
  h += m * m * (hills * 14 - 4);
  // a big hill in the north-east of the main island
  const hd = Math.hypot(x - 55, z + 45);
  h += m * 16 * Math.exp(-(hd * hd) / 900);
  // keep the race ring gentle: blend towards a flat ring
  const rr = Math.abs(Math.hypot(x, z) - TRACK_R);
  const ringW = 1 - smooth(6, 16, rr);
  if (m > 0.3) h = h * (1 - ringW) + 3.0 * ringW;
  for (const p of PADS) {
    const d = Math.hypot(x - p.x, z - p.z);
    const w = 1 - smooth(p.r * 0.7, p.r * 1.4, d);
    h = h * (1 - w) + p.h * w;
  }
  return h;
}

export function groundNormal(x, z) {
  const e = 0.6;
  const hx = heightAt(x + e, z) - heightAt(x - e, z);
  const hz = heightAt(x, z + e) - heightAt(x, z - e);
  return new THREE.Vector3(-hx, 2 * e, -hz).normalize();
}

// ---------- builder ----------
export function buildWorld(scene, quality) {
  const colliders = []; // {x,z,r}
  const updaters = [];

  // sky dome
  const skyGeo = new THREE.SphereGeometry(900, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#3f8fe8') }, mid: { value: new THREE.Color('#9fd3ff') }, bottom: { value: new THREE.Color('#e9f6ff') }, sun: { value: new THREE.Vector3(0.5, 0.6, 0.3).normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sun; varying vec3 vDir;
      void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : mix(mid, bottom, pow(-h, 0.4));
        float s = max(dot(normalize(vDir), sun), 0.0); c += vec3(1.0,0.93,0.75) * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.25);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // terrain
  const SIZE = 560, SEG = quality.terrainSeg;
  const tGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  tGeo.rotateX(-Math.PI / 2);
  tGeo.translate(0, 0, -80);
  const pos = tGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color('#f3dca2'), cGrass = new THREE.Color('#6cc24a'), cGrass2 = new THREE.Color('#3f9b3b'),
    cRock = new THREE.Color('#a79a8c'), cDeep = new THREE.Color('#d6c08a'), cPath = new THREE.Color('#e7c98f');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const n = fbm(x * 0.08, z * 0.08);
    if (h < 0.9) tmp.copy(cDeep).lerp(cSand, smooth(-3, 0.9, h));
    else if (h < 1.8) tmp.copy(cSand).lerp(cGrass, smooth(0.9, 1.8, h));
    else tmp.copy(cGrass).lerp(cGrass2, n * 0.9);
    if (h > 11) tmp.lerp(cRock, smooth(11, 16, h));
    // dirt path ring under the race road + village plaza
    const rr = Math.abs(Math.hypot(x, z) - TRACK_R);
    if (h > 1.5 && rr < 8) tmp.lerp(cPath, 0.35 * (1 - rr / 8));
    const vd = Math.hypot(x - PADS[0].x, z - PADS[0].z);
    if (vd < 20) tmp.lerp(cPath, 0.55 * (1 - vd / 20));
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // water
  const wGeo = new THREE.PlaneGeometry(1800, 1800, 1, 1);
  wGeo.rotateX(-Math.PI / 2);
  const wMat = new THREE.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, sun: { value: new THREE.Vector3(0.5, 0.6, 0.3).normalize() } }]),
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform vec3 sun; varying vec3 vW;
      #include <fog_pars_fragment>
      float h(vec2 p){ return sin(p.x*0.21+time*1.1)*0.5 + sin(p.y*0.17-time*0.9)*0.5 + sin((p.x+p.y)*0.37+time*1.7)*0.25 + sin((p.x-p.y)*0.53-time*2.1)*0.15; }
      void main(){ vec2 p = vW.xz; float e = 0.4; vec3 n = normalize(vec3(h(p-vec2(e,0.))-h(p+vec2(e,0.)), 4.0, h(p-vec2(0.,e))-h(p+vec2(0.,e))));
        vec3 v = normalize(cameraPosition - vW); float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        float dist = length(p); float shore = smoothstep(150.0, 118.0, dist) + smoothstep(70.0, 50.0, length(p - vec2(0.0,-205.0)));
        vec3 deep = vec3(0.02,0.36,0.62); vec3 shallow = vec3(0.18,0.78,0.82); vec3 c = mix(deep, shallow, clamp(shore,0.0,1.0));
        c = mix(c, vec3(0.75,0.9,1.0), fres*0.6);
        vec3 r = reflect(-sun, n); float sp = pow(max(dot(r, v), 0.0), 120.0); c += vec3(1.0,0.97,0.85)*sp*1.6;
        float foam = smoothstep(0.55, 1.0, shore) * (0.5 + 0.5*sin(dist*0.9 - time*2.0)) * 0.35; c = mix(c, vec3(1.0), foam);
        gl_FragColor = vec4(c, 0.88);
        #include <fog_fragment>
      }`,
  });
  const water = new THREE.Mesh(wGeo, wMat);
  water.position.y = SEA;
  scene.add(water);
  updaters.push((t) => { wMat.uniforms.time.value = t; });

  // ---------- props ----------
  const rand = (() => { let s = 12345; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const isFree = (x, z, minH = 2.2, maxH = 12) => {
    const h = heightAt(x, z);
    if (h < minH || h > maxH) return false;
    if (Math.abs(Math.hypot(x, z) - TRACK_R) < 10) return false;
    for (const p of PADS) if (Math.hypot(x - p.x, z - p.z) < p.r + 4) return false;
    if (Math.abs(x) < 8 && z < -95 && z > -165) return false;
    return true;
  };

  // trees: rounded canopy + trunk, instanced
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 3, 8); trunkGeo.translate(0, 1.5, 0);
  const crownGeo = new THREE.IcosahedronGeometry(2.4, 2); crownGeo.translate(0, 4.3, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#8a5a35', roughness: 0.8 });
  const crownMat = new THREE.MeshPhysicalMaterial({ color: '#4fb548', roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 });
  const palmTrunk = new THREE.CylinderGeometry(0.25, 0.4, 6, 8); palmTrunk.translate(0, 3, 0);
  const treeSpots = [];
  for (let i = 0; i < quality.trees * 6 && treeSpots.length < quality.trees; i++) {
    const forest = rand() < 0.4;
    const isl = forest ? FOREST : MAIN;
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * isl.r * 0.82;
    const x = isl.x + Math.cos(a) * r, z = isl.z + Math.sin(a) * r;
    if (!isFree(x, z)) continue;
    treeSpots.push({ x, z, s: 0.75 + rand() * 0.6, forest });
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeSpots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
  const crownColors = ['#4fb548', '#62c754', '#3fa043', '#7fcf4f', '#9bd44a'];
  treeSpots.forEach((t, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28);
    sc.set(t.s, t.s * (0.9 + rand() * 0.3), t.s);
    pv.set(t.x, heightAt(t.x, t.z) - 0.2, t.z);
    m4.compose(pv, q, sc);
    trunks.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4);
    crowns.setColorAt(i, new THREE.Color(t.forest ? (rand() < 0.5 ? '#2f8f46' : '#3aa257') : crownColors[Math.floor(rand() * crownColors.length)]));
    colliders.push({ x: t.x, z: t.z, r: 0.9 * t.s });
  });
  trunks.castShadow = crowns.castShadow = true;
  crowns.receiveShadow = true;
  scene.add(trunks, crowns);

  // palms on the beach
  const palmSpots = [];
  for (let i = 0; i < 400 && palmSpots.length < 26; i++) {
    const a = rand() * Math.PI * 2, r = MAIN.r * (0.78 + rand() * 0.15);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 0.8 || h > 2.4) continue;
    if (Math.abs(x) < 10 && z < -95) continue;
    palmSpots.push({ x, z, a: rand() * 6.28 });
  }
  const palmMat = new THREE.MeshStandardMaterial({ color: '#a07850', roughness: 0.85 });
  const leafGeo = new THREE.SphereGeometry(1, 10, 6); leafGeo.scale(2.6, 0.18, 0.7); leafGeo.translate(2.2, 0, 0);
  const leafMat = new THREE.MeshPhysicalMaterial({ color: '#3cb04a', roughness: 0.5, clearcoat: 0.5, side: THREE.DoubleSide });
  for (const p of palmSpots) {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(palmTrunk, palmMat); tr.rotation.z = 0.12; tr.castShadow = true; g.add(tr);
    for (let k = 0; k < 7; k++) {
      const l = new THREE.Mesh(leafGeo, leafMat); l.position.set(0.7, 6, 0); l.rotation.y = (k / 7) * Math.PI * 2; l.rotation.z = -0.35; l.castShadow = true; g.add(l);
    }
    g.position.set(p.x, heightAt(p.x, p.z) - 0.2, p.z); g.rotation.y = p.a;
    scene.add(g);
    colliders.push({ x: p.x, z: p.z, r: 0.6 });
  }

  // rocks + flowers
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#b9b2a8', roughness: 0.7, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 70);
  let rc = 0;
  for (let i = 0; i < 800 && rc < 70; i++) {
    const a = rand() * 6.28, r = Math.sqrt(rand()) * MAIN.r * 0.9;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, 1.2, 20)) continue;
    const s = 0.5 + rand() * 1.4;
    m4.compose(pv.set(x, heightAt(x, z), z), q.setFromEuler(new THREE.Euler(rand(), rand() * 6, rand())), sc.set(s, s * 0.7, s));
    rocks.setMatrixAt(rc++, m4);
    if (s > 1) colliders.push({ x, z, r: s * 0.8 });
  }
  rocks.count = rc; rocks.castShadow = true; rocks.receiveShadow = true;
  scene.add(rocks);

  const flowerGeo = new THREE.SphereGeometry(0.22, 8, 6);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, quality.flowers);
  const fcols = ['#ff5a8a', '#ffd23f', '#ffffff', '#b07cff', '#ff8a3d'];
  let fc = 0;
  for (let i = 0; i < quality.flowers * 4 && fc < quality.flowers; i++) {
    const isl = rand() < 0.75 ? MAIN : FOREST;
    const a = rand() * 6.28, r = Math.sqrt(rand()) * isl.r * 0.85;
    const x = isl.x + Math.cos(a) * r, z = isl.z + Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 2 || h > 10) continue;
    m4.compose(pv.set(x, h + 0.25, z), q.identity(), sc.set(1, 1, 1));
    flowers.setMatrixAt(fc, m4); flowers.setColorAt(fc, new THREE.Color(fcols[fc % fcols.length])); fc++;
  }
  flowers.count = fc;
  scene.add(flowers);

  // clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#dfefff', emissiveIntensity: 0.35 });
  const clouds = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + rand() * 5, 2), cloudMat);
      s.position.set(k * 6 - 12, rand() * 3, rand() * 5); s.scale.y = 0.6; c.add(s);
    }
    const a = rand() * 6.28, r = 120 + rand() * 260;
    c.position.set(Math.cos(a) * r, 70 + rand() * 40, Math.sin(a) * r - 60);
    c.userData.speed = 1 + rand() * 2;
    clouds.add(c);
  }
  scene.add(clouds);
  updaters.push((t, dt) => { for (const c of clouds.children) { c.position.x += c.userData.speed * dt; if (c.position.x > 420) c.position.x = -420; } });

  // ---------- village houses ----------
  const houseColors = [['#ffb3c7', '#e0475f'], ['#ffe08a', '#4f8be0'], ['#b6e3ff', '#f08a3d'], ['#c9f2b0', '#9b59d0'], ['#ffd1a6', '#2fa36b']];
  const houseSpots = [[-18, 8], [-20, 32], [18, 40], [-2, 44], [22, 12]];
  houseSpots.forEach(([hx, hz], i) => {
    const [wall, roof] = houseColors[i % houseColors.length];
    const g = makeHouse(wall, roof);
    g.position.set(hx, heightAt(hx, hz), hz);
    g.lookAt(0, g.position.y, 20);
    scene.add(g);
    colliders.push({ x: hx, z: hz, r: 4.2 });
  });
  // fountain in the plaza
  const fountain = makeFountain();
  fountain.position.set(0, heightAt(0, 22), 22);
  scene.add(fountain);
  colliders.push({ x: 0, z: 22, r: 3.2 });
  updaters.push((t) => { fountain.userData.water.scale.y = 1 + Math.sin(t * 4) * 0.08; });

  // ---------- race road ----------
  const road = makeRoad();
  scene.add(road);

  // ---------- bridge ----------
  const bridge = makeBridge();
  scene.add(bridge.group);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight('#cfe9ff', '#7fbf5a', 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  sun.position.set(80, 120, 50);
  sun.castShadow = quality.shadows;
  sun.shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
  const sc2 = 70;
  Object.assign(sun.shadow.camera, { left: -sc2, right: sc2, top: sc2, bottom: -sc2, near: 10, far: 400 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);

  scene.fog = new THREE.Fog('#bfe3ff', 160, 520);

  return {
    colliders, bridge, sun,
    update(t, dt, focus) {
      for (const u of updaters) u(t, dt);
      // shadow camera follows the action
      sun.position.set(focus.x + 80, focus.y + 120, focus.z + 50);
      sun.target.position.copy(focus);
    },
  };
}

function glossy(color, extra = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25, ...extra });
}

function makeHouse(wall, roof) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(6, 4.5, 6), glossy(wall, { roughness: 0.6, clearcoat: 0.3 }));
  body.position.y = 2.25; body.castShadow = body.receiveShadow = true; g.add(body);
  const r = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.6, 4), glossy(roof));
  r.position.y = 6.3; r.rotation.y = Math.PI / 4; r.castShadow = true; g.add(r);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.2), glossy('#8a5a35'));
  door.position.set(0, 1.2, 3.05); g.add(door);
  const winMat = glossy('#bfe8ff', { emissive: '#4fa3d8', emissiveIntensity: 0.25 });
  for (const sx of [-1.8, 1.8]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.2), winMat); w.position.set(sx, 2.8, 3.05); g.add(w); }
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2, 0.8), glossy('#c96a4a'));
  chim.position.set(1.6, 6.6, -1); chim.castShadow = true; g.add(chim);
  return g;
}

function makeFountain() {
  const g = new THREE.Group();
  const stone = glossy('#e9e2d6', { roughness: 0.6, clearcoat: 0.2 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.9, 32), stone); base.position.y = 0.45; base.receiveShadow = base.castShadow = true; g.add(base);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 32), glossy('#4cc3e6', { emissive: '#1a7fb0', emissiveIntensity: 0.3 })); pool.position.y = 0.85; g.add(pool);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 16), stone); col.position.y = 1.9; g.add(col);
  const water = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.7, roughness: 0.05, transmission: 0.3 }));
  water.position.y = 3.2; g.add(water);
  g.userData.water = water;
  return g;
}

function makeRoad() {
  const pts = [];
  const N = 256, W = 6;
  const positions = [], uvs = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const cx = Math.cos(a) * TRACK_R, cz = Math.sin(a) * TRACK_R;
    const nx = Math.cos(a), nz = Math.sin(a);
    for (const s of [-1, 1]) {
      const x = cx + nx * W * s, z = cz + nz * W * s;
      positions.push(x, heightAt(x, z) + 0.08, z);
      uvs.push(s < 0 ? 0 : 1, i * 0.25);
    }
    if (i < N) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  // procedural road texture: asphalt with dashed center and red/white curbs
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6b6f78'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.fillRect(Math.random() * 128, Math.random() * 256, 2, 2); }
  for (let y = 0; y < 256; y += 64) { g.fillStyle = '#e53b3b'; g.fillRect(0, y, 10, 32); g.fillRect(118, y, 10, 32); g.fillStyle = '#ffffff'; g.fillRect(0, y + 32, 10, 32); g.fillRect(118, y + 32, 10, 32); }
  g.fillStyle = '#ffe36b'; for (let y = 0; y < 256; y += 64) g.fillRect(61, y, 6, 36);
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.receiveShadow = true;
  return mesh;
}

function makeBridge() {
  const group = new THREE.Group();
  const planks = [];
  const n = 12;
  const len = BRIDGE.z1 - BRIDGE.z2;
  const wood = ['#b9824e', '#a8723f', '#c48f58'];
  for (let i = 0; i < n; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE.w, 0.5, len / n - 0.25), glossy(wood[i % 3], { roughness: 0.7, clearcoat: 0.3 }));
    p.position.set(0, BRIDGE.y, BRIDGE.z1 - (i + 0.5) * (len / n));
    p.castShadow = p.receiveShadow = true;
    p.visible = false;
    group.add(p); planks.push(p);
  }
  const postMat = glossy('#7a4f2a');
  for (let i = 0; i <= 6; i++) {
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 5, 8), postMat);
      post.position.set(sx * (BRIDGE.w / 2 + 0.3), BRIDGE.y - 0.5, BRIDGE.z1 - (i / 6) * len);
      post.castShadow = true; group.add(post);
    }
  }
  const ropeMat = glossy('#e8d3a0');
  for (const sx of [-1, 1]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 6), ropeMat);
    rope.rotation.x = Math.PI / 2; rope.position.set(sx * (BRIDGE.w / 2 + 0.3), BRIDGE.y + 1.6, (BRIDGE.z1 + BRIDGE.z2) / 2); group.add(rope);
  }
  let built = 0;
  return {
    group, planks,
    get built() { return built; },
    get complete() { return built >= n; },
    setBuilt(k) { built = Math.min(n, k); planks.forEach((p, i) => { p.visible = i < built; }); },
    // y of walkable bridge surface at (x,z) or null
    surfaceAt(x, z) {
      if (Math.abs(x) > BRIDGE.w / 2 || z > BRIDGE.z1 + 1 || z < BRIDGE.z2 - 1) return null;
      const t = (BRIDGE.z1 - z) / len; // 0..1
      if (t < 0 || t > 1) return null;
      return t * n < built ? BRIDGE.y + 0.25 : null;
    },
  };
}
