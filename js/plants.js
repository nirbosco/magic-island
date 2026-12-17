// Real 3D tropical plants built from individual textured leaves.
// Each species gets several randomized variants; each variant is merged into one geometry
// per material and drawn with instancing, so hundreds of plants cost only a few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const rnd = (a, b) => a + Math.random() * (b - a);

// A leaf lying along +Y (stem at origin, tip at y = len), x across. Bent with droop and a midrib fold.
function leafGeo(width, len, droop, fold, segX = 2, segY = 7) {
  const g = new THREE.PlaneGeometry(width, len, segX, segY);
  g.translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const t = y / len;
    p.setZ(i, droop * t * t * len + Math.abs(x) * fold);
  }
  return g;
}
// Orient a leaf: tilt from vertical by `tilt` (towards +Z), spin around Y by `yaw`, move to `at`.
function place(g, tilt, yaw, at, roll = 0) {
  const m = new THREE.Matrix4();
  m.makeRotationZ(roll);
  g.applyMatrix4(m);
  g.applyMatrix4(new THREE.Matrix4().makeRotationX(tilt));
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw));
  g.applyMatrix4(new THREE.Matrix4().makeTranslation(at.x, at.y, at.z));
  return g;
}
function stem(from, to, r0, r1 = r0 * 0.7) {
  const d = new THREE.Vector3().subVectors(to, from);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), 5, 1);
  g.translate(0, d.length() / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
  g.applyMatrix4(new THREE.Matrix4().makeTranslation(from.x, from.y, from.z));
  return g;
}
const strip = (g) => { g.deleteAttribute('normal'); return g; };
function finish(list) {
  if (!list.length) return null;
  const g = mergeGeometries(list.map(strip));
  g.computeVertexNormals();
  return g;
}

// ---------------- species ----------------
// Each returns { leaves: BufferGeometry, stems: BufferGeometry|null, flowers?: BufferGeometry }
function monstera() {
  const leaves = [], stems = [];
  const n = Math.round(rnd(6, 10));
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3);
    const h = rnd(0.6, 1.5), out = rnd(0.3, 0.7);
    const base = new THREE.Vector3(0, 0, 0);
    const mid = new THREE.Vector3(Math.sin(yaw) * out * 0.35, h * 0.7, Math.cos(yaw) * out * 0.35);
    const tip = new THREE.Vector3(Math.sin(yaw) * out, h, Math.cos(yaw) * out);
    stems.push(stem(base, mid, 0.022, 0.018), stem(mid, tip, 0.018, 0.014));
    const s = rnd(0.9, 1.4);
    leaves.push(place(leafGeo(1.05 * s, 1.15 * s, rnd(0.25, 0.5), 0.14), rnd(0.55, 1.05), yaw, tip, rnd(-0.25, 0.25)));
  }
  return { leaves: finish(leaves), stems: finish(stems) };
}
function banana() {
  const leaves = [], stems = [];
  const h = rnd(1.6, 3.0);
  stems.push(stem(new THREE.Vector3(0, 0, 0), new THREE.Vector3(rnd(-0.1, 0.1), h, rnd(-0.1, 0.1)), 0.13, 0.07));
  const n = Math.round(rnd(6, 9));
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2 + rnd(-0.25, 0.25);
    const s = rnd(0.85, 1.3);
    const tilt = rnd(0.35, 1.05);
    leaves.push(place(leafGeo(0.8 * s, 2.6 * s, rnd(0.25, 0.55), 0.05, 2, 9), tilt, yaw, new THREE.Vector3(0, h - rnd(0, 0.3), 0), rnd(-0.15, 0.15)));
  }
  return { leaves: finish(leaves), stems: finish(stems) };
}
function fern() {
  const leaves = [];
  const n = Math.round(rnd(10, 16));
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2);
    const s = rnd(0.8, 1.25);
    leaves.push(place(leafGeo(0.55 * s, 1.7 * s, rnd(0.35, 0.7), 0.04, 2, 8), rnd(0.55, 1.15), yaw, new THREE.Vector3(0, 0.05, 0)));
  }
  return { leaves: finish(leaves), stems: null };
}
// shrubs: leaves scattered over an ellipsoid, each pointing outwards from the center
function shrub(leafW, leafL, count, rx, ry, droop = 0.2) {
  // a woody multi-branched base, then leaves filling the upper volume of an ellipsoid,
  // denser toward the outside, each leaf facing outwards and a bit up
  const leaves = [], stems = [];
  const nb = Math.round(rnd(5, 8));
  for (let b = 0; b < nb; b++) {
    const a = (b / nb) * Math.PI * 2 + rnd(-0.3, 0.3);
    const top = new THREE.Vector3(Math.sin(a) * rx * rnd(0.3, 0.6), ry * rnd(0.55, 0.9), Math.cos(a) * rx * rnd(0.3, 0.6));
    stems.push(stem(new THREE.Vector3(Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05), top, 0.035, 0.015));
  }
  for (let i = 0; i < count; i++) {
    const th = Math.random() * Math.PI * 2;
    const up = Math.pow(Math.random(), 0.6);          // bias toward the top
    const shell = Math.pow(Math.random(), 0.35);       // bias toward the outside
    const dir = new THREE.Vector3(Math.sin(th) * Math.sqrt(1 - up * up), up, Math.cos(th) * Math.sqrt(1 - up * up));
    const at = new THREE.Vector3(dir.x * rx * shell, ry * (0.3 + dir.y * 0.75 * shell), dir.z * rx * shell);
    const tilt = Math.acos(Math.min(1, dir.y * 0.8 + 0.2)) + rnd(-0.25, 0.25);
    const s = rnd(0.7, 1.15);
    leaves.push(place(leafGeo(leafW * s, leafL * s, droop, 0.08, 1, 3), tilt, th + rnd(-0.3, 0.3), at, rnd(-0.7, 0.7)));
  }
  return { leaves: finish(leaves), stems: finish(stems) };
}
const croton = () => shrub(0.4, 0.8, Math.round(rnd(60, 90)), rnd(0.6, 0.9), rnd(0.9, 1.4), 0.15);
const bougain = () => shrub(0.62, 0.62, Math.round(rnd(110, 150)), rnd(0.9, 1.4), rnd(1.0, 1.6), 0.08);

export const SPECIES = {
  monstera: { build: monstera, tex: 'leaf-monstera', variants: 5 },
  banana: { build: banana, tex: 'leaf-banana', variants: 4 },
  fern: { build: fern, tex: 'leaf-fern', variants: 4 },
  croton: { build: croton, tex: 'leaf-croton', variants: 4 },
  bougain: { build: bougain, tex: 'leaf-bougain', variants: 4 },
};

// ---------------- materials ----------------
export function makeLeafMaterial(map, uTime) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vCamW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vCamW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vCamW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
        #else
          vec3 ip = vec3(0.);
        #endif
        float sway = sin(uTime * 1.6 + ip.x * 0.37 + ip.z * 0.29 + position.y * 1.3) * 0.045 * position.y;
        transformed.x += sway; transformed.z += sway * 0.6;`);
    // light passing through leaves: brighten backlit leaves a touch (cheap translucency)
    // leaves right in front of the camera dissolve away (a soft dither), so a bush never hides the kids
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCamW;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float camD = distance(vCamW, cameraPosition);
        if (camD < 3.4) { float dith = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453); if (dith > (camD - 1.0) / 2.4) discard; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * 0.08;`);
  };
  return m;
}

// Scatter plants: spots = [{x,y,z,s,rot,species}]. Returns the list of meshes added.
export function plantField(scene, spots, textures, uTime, { shadows = true } = {}) {
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5f7d36', roughness: 0.65 });
  const woodStem = new THREE.MeshStandardMaterial({ color: '#6b4f33', roughness: 0.8 });
  const meshes = [];
  const bySpecies = {};
  for (const s of spots) (bySpecies[s.species] = bySpecies[s.species] || []).push(s);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (const [name, list] of Object.entries(bySpecies)) {
    const sp = SPECIES[name];
    const mat = makeLeafMaterial(textures[sp.tex], uTime);
    const variants = Array.from({ length: sp.variants }, () => sp.build());
    variants.forEach((v, vi) => {
      const mine = list.filter((_, i) => i % sp.variants === vi);
      if (!mine.length) return;
      const leafMesh = new THREE.InstancedMesh(v.leaves, mat, mine.length);
      const stemMesh = v.stems ? new THREE.InstancedMesh(v.stems, (name === 'croton' || name === 'bougain') ? woodStem : stemMat, mine.length) : null;
      mine.forEach((s, i) => {
        q.setFromEuler(new THREE.Euler(rnd(-0.06, 0.06), s.rot, rnd(-0.06, 0.06)));
        m4.compose(p.set(s.x, s.y, s.z), q, sc.setScalar(s.s));
        leafMesh.setMatrixAt(i, m4);
        // gentle per-plant hue/brightness variation
        const k = rnd(0.82, 1.12);
        leafMesh.setColorAt(i, new THREE.Color(k * rnd(0.95, 1.05), k, k * rnd(0.9, 1.0)));
        if (stemMesh) stemMesh.setMatrixAt(i, m4);
      });
      leafMesh.castShadow = shadows; leafMesh.receiveShadow = true;
      scene.add(leafMesh); meshes.push(leafMesh);
      if (stemMesh) { stemMesh.castShadow = shadows; scene.add(stemMesh); meshes.push(stemMesh); }
    });
  }
  return meshes;
}

// Frangipani blossoms: small flowers sprinkled over a set of points (e.g. on shrubs or a tree)
export function flowerField(scene, points, map) {
  const g = new THREE.PlaneGeometry(0.32, 0.32);
  g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, emissive: '#fff2dc', emissiveIntensity: 0.12 });
  const mesh = new THREE.InstancedMesh(g, mat, points.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  points.forEach((pt, i) => {
    q.setFromEuler(new THREE.Euler(rnd(-0.5, 0.5), rnd(0, 6.28), rnd(-0.5, 0.5)));
    m4.compose(p.set(pt.x, pt.y, pt.z), q, sc.setScalar(rnd(0.8, 1.3)));
    mesh.setMatrixAt(i, m4);
  });
  scene.add(mesh);
  return mesh;
}
