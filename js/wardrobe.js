// Wardrobe: hats, glasses, things on the back and a little pet. Each item is a real 3D model (made with Meshy,
// in the same style as the kids), fitted to the kid's head size and attached to a bone so it moves with every
// animation. Some items are free; the special ones cost shells the kid earned.
import * as THREE from 'three';

export const SLOTS = [
  { id: 'hat', name: 'כובע', items: [
    { id: 'none', name: 'בלי', price: 0 },
    { id: 'straw', name: 'כובע קש', price: 0 },
    { id: 'flowers', name: 'זר פרחים', price: 10 },
    { id: 'crown', name: 'כתר זהב', price: 30 },
    { id: 'wizard', name: 'כובע קוסם', price: 40 },
  ] },
  { id: 'head', name: 'תחפושת', items: [
    { id: 'none', name: 'בלי', price: 0 },
    { id: 'unicorn', name: 'ראש חד־קרן', price: 25 },
  ] },
  { id: 'back', name: 'על הגב', items: [
    { id: 'none', name: 'בלי', price: 0 },
    { id: 'bag', name: 'תיק טיולים', price: 0 },
    { id: 'wings', name: 'כנפי פרפר', price: 40 },
  ] },
  { id: 'feet', name: 'ברגליים', items: [
    { id: 'none', name: 'נעליים', price: 0 },
    { id: 'skates', name: 'גלגלונים', price: 0 },
  ] },
  { id: 'pet', name: 'חבר קטן', items: [
    { id: 'none', name: 'בלי', price: 0 },
    { id: 'turtle', name: 'צב תינוק', price: 20 },
  ] },
];

// how each model is fitted: its width (or height) in head units, where it sits, and a turn if needed
const FIT = {
  'hat:straw': { file: 'acc-hat-straw', width: 2.5, at: 'top', sink: 0.5 },
  'hat:flowers': { file: 'acc-hat-flowers', width: 1.45, at: 'top', sink: 0.42 },
  'hat:crown': { file: 'acc-hat-crown', width: 1.15, at: 'top', sink: 0.3 },
  'hat:wizard': { file: 'acc-hat-wizard', width: 1.75, at: 'top', sink: 0.55 },
  'face:sun': { file: 'acc-face-sun', width: 1.3, at: 'eyes' },
  'face:hearts': { file: 'acc-face-hearts', width: 1.3, at: 'eyes' },
  'head:unicorn': { file: 'acc-head-unicorn', width: 1.85, at: 'hood', up: 0.6, back: 0.1 },
  'back:bag': { file: 'acc-back-bag', height: 1.55, at: 'back', out: 0.55, turn: Math.PI },
  'back:wings': { file: 'acc-back-wings', width: 2.7, at: 'back', out: 0.55, turn: Math.PI },
  'pet:turtle': { file: 'acc-pet-turtle', width: 1.5, at: 'pet' },
};

// each kid's head is shaped differently, so every slot gets a per-kid nudge: size, height (head units) and depth
export const KID_FIT = {
  gal: { head: { s: 1, y: 0, z: 0 }, hat: { s: 1, y: 0, z: 0 }, face: { s: 1, y: 0, z: 0 }, back: { s: 1, y: 0, z: 0 } },
  or: { head: { s: 1, y: 0, z: 0 }, hat: { s: 1, y: 0, z: 0 }, face: { s: 1, y: 0, z: 0 }, back: { s: 1, y: 0, z: 0 } },
  shai: { head: { s: 1, y: 0, z: 0 }, hat: { s: 1, y: 0, z: 0 }, face: { s: 1, y: 0, z: 0 }, back: { s: 1, y: 0, z: 0 } },
};
const KEY = 'magic-bay-wardrobe';
export function loadWardrobe() {
  let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { d = {}; }
  for (const k of ['gal', 'or', 'shai']) {
    d[k] = { head: 'none', hat: 'none', face: 'none', back: 'none', feet: k === 'or' ? 'skates' : 'none', pet: 'none', owned: [], ...(d[k] || {}) };
    // an item that no longer exists falls back to nothing
    for (const s of SLOTS) if (!s.items.some((i) => i.id === d[k][s.id])) d[k][s.id] = 'none';
  }
  return d;
}
export function saveWardrobe(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
export function itemOf(slot, id) { const s = SLOTS.find((x) => x.id === slot); return s.items.find((i) => i.id === id) || s.items[0]; }

export function initWardrobe({ scene, kids, gltf }) {
  const cache = new Map();
  function model(file) {
    if (!cache.has(file)) cache.set(file, new Promise((res) => gltf.load(`assets/models/${file}.glb`, (g) => {
      g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; if (m.material) m.material.envMapIntensity = 0.8; } });
      res(g.scene);
    }, undefined, () => res(null))));
    return cache.get(file);
  }
  // a fitted copy: scaled to size, centered, with its base (hats) or middle (everything else) at the origin
  function fitted(src, fit, u) {
    const inner = src.clone(true);
    const pivot = new THREE.Group(); pivot.add(inner); if (fit.turn) inner.rotation.y = fit.turn;
    const b = new THREE.Box3().setFromObject(pivot), d = b.getSize(new THREE.Vector3());
    const s = fit.height ? (fit.height * u) / d.y : (fit.width * u) / Math.max(d.x, d.z);
    inner.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(pivot), c = b2.getCenter(new THREE.Vector3());
    inner.position.set(-c.x, fit.at === 'top' ? -b2.min.y : -c.y, -c.z);
    return pivot;
  }

  const worn = new Map(); // kid -> { parts, pet, u }
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  function bones(k) {
    const root = k.holder.children.find((c) => c !== k.ringMesh) || k.holder;
    const get = (n) => root.getObjectByName(n);
    return { head: get('Head'), top: get('head_end'), front: get('headfront'), neck: get('neck'), spine: get('Spine02') || get('Spine01') };
  }
  // everything is placed in the bone's own frame (its up = toward the top of the head, its forward = toward the face),
  // so the result is the same whatever pose the animation happens to be in at the moment of dressing
  const m4 = new THREE.Matrix4(), ws = new THREE.Vector3();
  function frame(bone, upW, fwdW) {
    const o = bone.getWorldPosition(new THREE.Vector3());
    const up = bone.worldToLocal(upW.clone()).sub(bone.worldToLocal(o.clone()));
    const len = up.length(); up.normalize();
    const f = bone.worldToLocal(fwdW.clone()).sub(bone.worldToLocal(o.clone()));
    const fwd = f.clone().sub(up.clone().multiplyScalar(f.dot(up))).normalize();
    const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
    return { up, fwd, right, len, q: new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(right, up, fwd)), inv: 1 / bone.getWorldScale(ws).x };
  }
  function mount(bone, obj, F, pos) { obj.position.copy(pos); obj.quaternion.copy(F.q); obj.scale.multiplyScalar(F.inv); bone.add(obj); }
  let token = 0;
  async function dress(k, outfit) {
    const my = ++token; k.dressToken = my;
    const prev = worn.get(k); if (prev) { prev.parts.forEach((p) => p.parent && p.parent.remove(p)); if (prev.pet) scene.remove(prev.pet); worn.delete(k); }
    const B = bones(k); if (!B.head || !B.top) return;
    setSkates(k, outfit.feet === 'skates');
    const want = SLOTS.map((s) => [s.id, outfit[s.id]]).filter(([sl, id]) => id && id !== 'none' && !(sl === 'hat' && outfit.head && outfit.head !== 'none')).map(([s, id]) => [s, FIT[`${s}:${id}`]]).filter(([, f]) => f);
    const srcs = await Promise.all(want.map(([, f]) => model(f.file)));
    if (k.dressToken !== my) return; // a newer outfit was picked while this one was loading
    k.holder.updateMatrixWorld(true);
    const topW = B.top.getWorldPosition(new THREE.Vector3()), headW = B.head.getWorldPosition(new THREE.Vector3());
    const u = Math.max(0.12, topW.distanceTo(headW)) * 0.9; // a head-sized unit (world), so items fit every kid
    const fwdBody = new THREE.Vector3(Math.sin(k.heading), 0, Math.cos(k.heading));
    const faceW = B.front ? B.front.getWorldPosition(new THREE.Vector3()) : headW.clone().add(fwdBody.clone().multiplyScalar(u));
    const H = frame(B.head, topW, faceW);
    const uL = H.len * 0.9; // the same unit in the head's own frame
    const faceL = B.head.worldToLocal(faceW.clone()).sub(B.head.worldToLocal(headW.clone()));
    const w = { parts: [], u, pet: null, h: topW.y - k.holder.position.y };
    want.forEach(([slot, fit], i) => {
      const src = srcs[i]; if (!src) return;
      const kf = (KID_FIT[k.name.slice(4)] || {})[slot] || { s: 1, y: 0, z: 0 };
      const obj = fitted(src, fit, u * kf.s);
      if (fit.at === 'top') {
        mount(B.head, obj, H, H.up.clone().multiplyScalar(H.len - uL * fit.sink + uL * kf.y).add(H.fwd.clone().multiplyScalar(uL * kf.z)));
      } else if (fit.at === 'hood') {
        mount(B.head, obj, H, H.up.clone().multiplyScalar(H.len * fit.up + uL * kf.y).add(H.fwd.clone().multiplyScalar(-uL * fit.back + uL * kf.z)));
      } else if (fit.at === 'eyes') {
        const depth = Math.max(faceL.dot(H.fwd), uL * 0.5);
        mount(B.head, obj, H, H.up.clone().multiplyScalar(H.len * 0.5 + uL * kf.y).add(H.fwd.clone().multiplyScalar(depth + uL * (0.1 + kf.z))));
      } else if (fit.at === 'back' && B.spine) {
        const sp = B.spine.getWorldPosition(new THREE.Vector3());
        const S = frame(B.spine, (B.neck ? B.neck.getWorldPosition(new THREE.Vector3()) : headW), sp.clone().add(fwdBody));
        const uS = u * (S.len / Math.max(1e-4, sp.distanceTo(B.neck ? B.neck.getWorldPosition(new THREE.Vector3()) : headW))) ;
        mount(B.spine, obj, S, S.fwd.clone().multiplyScalar(-uS * fit.out + uS * kf.z).add(S.up.clone().multiplyScalar(uS * kf.y)));
      } else if (fit.at === 'pet') { obj.name = 'pet'; obj.position.copy(topW).add(new THREE.Vector3(0.8, 0.1, 0)); scene.add(obj); w.pet = obj; return; }
      else return;
      w.parts.push(obj);
    });
    worn.set(k, w);
  }
  // ---------- roller skates: one on each foot, following the foot bones every frame ----------
  const skates = new Map(); // kid -> { L, R, feet, toes, len, lift }
  const up = new THREE.Vector3(0, 1, 0), fw = new THREE.Vector3(), rt = new THREE.Vector3(), m3 = new THREE.Matrix4();
  async function setSkates(k, on) {
    const prev = skates.get(k);
    if (prev) { scene.remove(prev.L, prev.R); skates.delete(k); }
    k.skates = false; const root0 = k.holder.children.find((c) => c !== k.ringMesh); if (root0) root0.position.y = 0;
    if (!on) return;
    const src = await model('w2-skate'); if (!src || !k.holder.parent) return;
    if (skates.has(k)) return;
    const root = k.holder.children.find((c) => c !== k.ringMesh) || k.holder;
    const get = (n) => root.getObjectByName(n);
    const feet = [get('LeftFoot'), get('RightFoot')], toes = [get('LeftToeBase'), get('RightToeBase')];
    if (!feet[0] || !toes[0]) return;
    k.holder.updateMatrixWorld(true);
    const f = feet[1].getWorldPosition(new THREE.Vector3()), t0 = toes[1].getWorldPosition(new THREE.Vector3());
    const footLen = Math.max(0.08, f.distanceTo(t0) * 2.1);
    const make = () => {
      const inner = src.clone(true); const pivot = new THREE.Group(); pivot.add(inner);
      // the model is built long along X with the toe toward -X: turn it so the toe points along +Z
      inner.rotation.y = Math.PI / 2;
      const b = new THREE.Box3().setFromObject(pivot), d = b.getSize(new THREE.Vector3());
      inner.scale.setScalar((footLen * 1.45) / Math.max(d.x, d.z));
      const b2 = new THREE.Box3().setFromObject(pivot), c = b2.getCenter(new THREE.Vector3());
      inner.position.set(-c.x, -b2.min.y, -c.z);
      pivot.userData.h = b2.max.y - b2.min.y;
      pivot.name = 'skate'; scene.add(pivot); return pivot;
    };
    const S = { L: make(), R: make(), feet, toes, lift: 0 };
    S.lift = S.L.userData.h * 0.22; // the wheels raise the kid a little
    skates.set(k, S); k.skates = true;
    if (root !== k.holder) root.position.y = S.lift;
  }
  function placeSkates() {
    for (const [k, S] of skates) {
      if (!k.holder.parent) continue;
      const vis = k.holder.visible !== false && !k.swim && !k.vehicle;
      [S.L, S.R].forEach((sk, i) => {
        sk.visible = vis; if (!vis) return;
        const f = S.feet[i].getWorldPosition(new THREE.Vector3()), t = S.toes[i].getWorldPosition(new THREE.Vector3());
        fw.subVectors(t, f); fw.y *= 0.6; if (fw.lengthSq() < 1e-6) fw.set(Math.sin(k.heading), 0, Math.cos(k.heading)); fw.normalize();
        rt.crossVectors(up, fw).normalize(); const u2 = new THREE.Vector3().crossVectors(fw, rt).normalize();
        m3.makeBasis(rt, u2, fw); sk.quaternion.setFromRotationMatrix(m3);
        // the boot sits under the foot: from the ankle down to just below the toes
        sk.position.set((f.x + t.x) / 2 + fw.x * 0.035, Math.min(f.y, t.y) - S.lift * 1.15, (f.z + t.z) / 2 + fw.z * 0.035);
      });
    }
  }
  function update(dt, t) {
    placeSkates();
    for (const [k, w] of worn) {
      if (!w.pet) continue;
      // the pet floats beside the kid's head and drifts after them, always turned the way it's going
      const p = k.holder.position, a = t * 0.9;
      v.set(p.x + Math.cos(a) * 0.85, p.y + w.h + 0.15 + Math.sin(t * 2.3) * 0.12, p.z + Math.sin(a) * 0.85);
      const before = w.pet.position.clone();
      w.pet.position.lerp(v, Math.min(1, dt * 3.5));
      const mv = w.pet.position.clone().sub(before);
      if (mv.lengthSq() > 1e-6) w.pet.rotation.y = Math.atan2(mv.x, mv.z);
      w.pet.rotation.z = Math.sin(t * 3) * 0.15;
      w.pet.visible = k.holder.visible !== false;
    }
  }
  window.__KID_FIT = KID_FIT; window.__dress = dress;
  return { dress, update };
}
