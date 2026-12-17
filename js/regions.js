// The wider world is built region by region: a region is only built (models fetched, creatures made) when a kid or the
// camera comes near, and it is hidden again once everyone is far away. That keeps the first load and every frame light.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = new Map();

// load a model once and describe it as meshes normalised to height 1, base on y = 0, centred on x/z
export function loadFit(name) {
  if (!cache.has(name)) cache.set(name, new Promise((res) => loader.load(`assets/models/${name}.glb`, (g) => {
    const root = g.scene; root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = 1 / size.y;
    const norm = new THREE.Matrix4().makeScale(k, k, k).premultiply(new THREE.Matrix4().makeTranslation(-c.x * k, -box.min.y * k, -c.z * k));
    const meshes = [];
    root.traverse((m) => {
      if (!m.isMesh) return;
      if (m.material) { m.material.envMapIntensity = 0.7; }
      meshes.push({ geo: m.geometry, mat: m.material, local: norm.clone().multiply(m.matrixWorld) });
    });
    res({ meshes, aspect: { x: size.x * k, z: size.z * k }, scene: root, norm });
  }, undefined, () => res(null))));
  return cache.get(name);
}

// many copies of one model in a single draw call per mesh: items = [{ x, y, z, h, rot, tilt }]
export async function instanced(group, name, items, { shadows = true } = {}) {
  const F = await loadFit(name); if (!F || !items.length) return null;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  const out = [];
  for (const mesh of F.meshes) {
    const im = new THREE.InstancedMesh(mesh.geo, mesh.mat, items.length);
    items.forEach((it, i) => {
      Q.setFromEuler(E.set(it.tilt || 0, it.rot || 0, (it.tilt || 0) * 0.6));
      M.compose(P.set(it.x, it.y, it.z), Q, S.setScalar(it.h)).multiply(mesh.local);
      im.setMatrixAt(i, M);
    });
    im.castShadow = shadows; im.receiveShadow = true;
    group.add(im); out.push(im);
  }
  return out;
}

// one free-standing copy (for things that move): returned group sits at its base, faces +z, height h
export async function single(group, name, h) {
  const F = await loadFit(name); if (!F) return null;
  const inner = F.scene.clone(true);
  inner.applyMatrix4(F.norm);
  inner.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const g = new THREE.Group(); g.add(inner); g.scale.setScalar(h); group.add(g);
  return g;
}

// a little card that tells the kids about something they found (styled by the reef's .seacard)
export function discoveryCard() {
  let el = document.querySelector('.regioncard');
  if (!el) {
    el = document.createElement('div'); el.className = 'seacard regioncard'; document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = '.regioncard b i{display:block;margin:0}'; document.head.appendChild(st);
  }
  let t = 0;
  return {
    show(e, footer) {
      el.innerHTML = `<div class="ic">${e.ic}</div><div><b>${e.he}<i>${e.en}</i></b><p>${e.fact}</p><small>${footer}</small></div>`;
      el.classList.add('on'); t = 7;
    },
    update(dt) { if (t > 0) { t -= dt; if (t <= 0) el.classList.remove('on'); } },
  };
}

export function regionLoader({ scene, camera, kids, isJoined }) {
  const list = [];
  const near = (R) => {
    let d = Math.hypot(camera.position.x - R.x, camera.position.z - R.z);
    for (const k of kids) if (k.player >= 0 && isJoined(k.player)) d = Math.min(d, Math.hypot(k.holder.position.x - R.x, k.holder.position.z - R.z));
    return d - R.r;
  };
  return {
    // R = { name, x, z, r, build(group) -> { update(dt, t, active) } }
    add(R) { R.group = new THREE.Group(); R.group.name = `region-${R.name}`; R.built = false; list.push(R); return R; },
    update(dt, t) {
      for (const R of list) {
        const d = near(R);
        if (!R.built && d < 160) { R.built = true; scene.add(R.group); Promise.resolve(R.build(R.group)).then((h) => { R.handle = h; }); }
        if (!R.built) continue;
        R.group.visible = d < 300;
        if (R.group.visible && R.handle && R.handle.update) R.handle.update(dt, t, d < 60);
      }
    },
    list,
  };
}
