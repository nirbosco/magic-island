// Building: Minecraft-style blocks on the castle hill. Each block costs one shell; taking it back refunds it.
import * as THREE from 'three';

const SAVE = 'magic-bay-build-v1';
const MAX_PER_TYPE = 1500;

function stripes(c1, c2, n = 6, vertical = true) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c1 : c2; if (vertical) g.fillRect(i * 128 / n, 0, 128 / n + 1, 128); else g.fillRect(0, i * 128 / n, 128, 128 / n + 1); }
  // bamboo nodes / plank seams
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 3; i++) g.fillRect(0, 20 + i * 44, 128, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function flowerBox() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#4f8f3a'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 140; i++) { g.fillStyle = `hsl(${100 + Math.random() * 40},55%,${28 + Math.random() * 25}%)`; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 5, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { g.fillStyle = ['#ff5fa2', '#ffd23f', '#ffffff', '#ff8a3d', '#c77dff'][i % 5]; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 4, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function initBuilding({ scene, tex, zone, groundAt, input, getShells, spendShells, toast, sfx, kidsRef }) {
  const L = (src) => { const t = tex(src); return t; };
  const TYPES = [
    { id: 'wood', name: 'עץ', icon: '🪵', mat: new THREE.MeshStandardMaterial({ map: L('assets/tex-wood.jpg'), roughness: 0.8 }) },
    { id: 'bamboo', name: 'במבוק', icon: '🎋', mat: new THREE.MeshStandardMaterial({ map: stripes('#8fbf4a', '#a9d45c', 8), roughness: 0.6 }) },
    { id: 'stone', name: 'אבן', icon: '🪨', mat: new THREE.MeshStandardMaterial({ map: L('assets/tex-rock.jpg'), roughness: 0.95 }) },
    { id: 'thatch', name: 'קש', icon: '🌾', mat: new THREE.MeshStandardMaterial({ map: L('assets/tex-thatch.jpg'), roughness: 1 }) },
    { id: 'white', name: 'קיר לבן', icon: '⬜', mat: new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.85 }) },
    { id: 'red', name: 'גג אדום', icon: '🟥', mat: new THREE.MeshStandardMaterial({ color: '#c8463d', roughness: 0.6 }) },
    { id: 'gold', name: 'זהב', icon: '🟨', mat: new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.75, roughness: 0.3 }) },
    { id: 'flowers', name: 'פרחים', icon: '🌺', mat: new THREE.MeshStandardMaterial({ map: flowerBox(), roughness: 0.9 }) },
    { id: 'lantern', name: 'פנס', icon: '🏮', mat: new THREE.MeshStandardMaterial({ color: '#ff9a3c', emissive: '#ff7a1a', emissiveIntensity: 2.2, roughness: 0.5 }) },
    { id: 'glass', name: 'זכוכית', icon: '💠', mat: new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0 }) },
  ];
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const meshes = TYPES.map((T) => {
    const m = new THREE.InstancedMesh(geo, T.mat, MAX_PER_TYPE); m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    scene.add(m); return m;
  });
  // blocks: key "ix,iy,iz" -> type index. Cells are 1m; iy counts up from the column's ground.
  const blocks = new Map();
  const key = (ix, iy, iz) => `${ix},${iy},${iz}`;
  const base = new Map(); // column ground height, fixed per column so towers stay straight on slopes
  const colBase = (ix, iz) => { const k = ix + ',' + iz; if (!base.has(k)) base.set(k, Math.round(groundAt(ix + 0.5, iz + 0.5) * 4) / 4); return base.get(k); };
  function rebuild() {
    const counts = TYPES.map(() => 0); const M = new THREE.Matrix4();
    for (const [k, t] of blocks) {
      const [ix, iy, iz] = k.split(',').map(Number);
      if (counts[t] >= MAX_PER_TYPE) continue;
      M.makeTranslation(ix + 0.5, colBase(ix, iz) + iy + 0.5, iz + 0.5);
      meshes[t].setMatrixAt(counts[t]++, M);
    }
    meshes.forEach((m, i) => { m.count = counts[i]; m.instanceMatrix.needsUpdate = true; });
  }
  function save() { localStorage.setItem(SAVE, JSON.stringify([...blocks.entries()])); }
  try { for (const [k, t] of JSON.parse(localStorage.getItem(SAVE) || '[]')) blocks.set(k, t); } catch (e) { /* fresh */ }
  rebuild();

  function columnTop(ix, iz) { let n = 0; while (blocks.has(key(ix, n, iz))) n++; return n; }
  // highest solid surface under a point that is at or below feet height (so kids can stand on their builds)
  function surfaceAt(x, z, feetY) {
    const ix = Math.floor(x), iz = Math.floor(z); const b = colBase(ix, iz);
    let top = null;
    for (let iy = 0; iy < 16; iy++) {
      if (!blocks.has(key(ix, iy, iz))) continue;
      const y = b + iy + 1;
      if (y <= feetY + 0.4) top = y;
    }
    return top;
  }
  // a block face in the way at this height?
  function solidAt(x, z, feetY, height = 1.1) {
    const ix = Math.floor(x), iz = Math.floor(z); const b = colBase(ix, iz);
    for (let iy = 0; iy < 16; iy++) {
      if (!blocks.has(key(ix, iy, iz))) continue;
      const y0 = b + iy, y1 = y0 + 1;
      if (y1 > feetY + 0.4 && y0 < feetY + height) return true;
    }
    return false;
  }

  // ---------- per-player build mode ----------
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false });
  const ghostEdge = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 });
  const states = [0, 1].map(() => {
    const g = new THREE.Mesh(geo, ghostMat.clone()); g.visible = false; g.renderOrder = 5;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), ghostEdge.clone()); g.add(e); g.scale.setScalar(1.02);
    scene.add(g);
    const bar = document.createElement('div'); bar.className = 'buildbar'; bar.style.display = 'none'; document.body.appendChild(bar);
    return { on: false, type: 0, lift: 0, ghost: g, bar, cell: null };
  });
  function renderBar(i, side, color) {
    const S = states[i];
    S.bar.style.cssText = `display:flex;${side}:2.4vw;--c:${color}`;
    S.bar.innerHTML = `<div class="bb-title">🧱 מצב בנייה <span>🐚 ${getShells(i)}</span></div><div class="bb-row">${TYPES.map((T, ti) => `<div class="bb-slot ${ti === S.type ? 'sel' : ''}"><i>${T.icon}</i><small>${T.name}</small></div>`).join('')}</div>
      <div class="bb-help"><span><b class="ka">A</b> לבנות</span><span><b class="kx">X</b> לפרק</span><span><b class="kl">LB RB</b> סוג</span><span><b class="kl">LT RT</b> גובה</span><span><b class="kb">B</b> יציאה</span></div>`;
  }
  return {
    inZone(p) { return Math.hypot(p.x - zone.x, p.z - zone.z) < zone.r; },
    active(i) { return !!(states[i] && states[i].on); },
    enter(i, side, color) { const S = states[i]; S.on = true; document.body.classList.add('building'); S.lift = 0; renderBar(i, side, color); sfx && sfx.open(); },
    exit(i) { const S = states[i]; if (!S) return; S.on = false; S.ghost.visible = false; S.bar.style.display = 'none'; if (!states.some((q) => q.on)) document.body.classList.remove('building'); },
    surfaceAt, solidAt, columnTop,
    // called each frame for a player in build mode; returns true when it consumed the buttons
    update(i, k, s, side, color, t) {
      const S = states[i]; if (!S.on) return false;
      if (s.bPressed || s.startPressed) { this.exit(i); return true; }
      if (s.lbPressed) { S.type = (S.type + TYPES.length - 1) % TYPES.length; renderBar(i, side, color); }
      if (s.rbPressed) { S.type = (S.type + 1) % TYPES.length; renderBar(i, side, color); }
      if (s.rtPressed || s.upPressed && s.source === 'pad') S.lift = Math.min(4, S.lift + 1);
      if (s.ltPressed || s.downPressed && s.source === 'pad') S.lift = Math.max(-3, S.lift - 1);
      // target column: one step in front of the kid
      const p = k.holder.position;
      const fx = p.x + Math.sin(k.heading) * 1.4, fz = p.z + Math.cos(k.heading) * 1.4;
      const ix = Math.floor(fx), iz = Math.floor(fz);
      const inside = Math.hypot(ix + 0.5 - zone.x, iz + 0.5 - zone.z) < zone.r && !(zone.blocked && zone.blocked(ix + 0.5, iz + 0.5));
      const top = columnTop(ix, iz);
      const iy = Math.max(0, top + S.lift);
      S.cell = inside ? [ix, iy, iz] : null;
      S.ghost.visible = inside;
      if (inside) {
        S.ghost.position.set(ix + 0.5, colBase(ix, iz) + iy + 0.5, iz + 0.5);
        S.ghost.material.color.set(TYPES[S.type].mat.color || '#fff');
        S.ghost.material.opacity = 0.25 + 0.12 * Math.sin(t * 6);
      }
      if (s.aPressed && S.cell) {
        const [a, b, c] = S.cell;
        // never wall a kid in: no block on top of anyone's feet
        const onKid = kidsRef().some((kk) => Math.floor(kk.holder.position.x) === a && Math.floor(kk.holder.position.z) === c);
        if (blocks.has(key(a, b, c)) || onKid) { sfx && sfx.boop(); }
        else if (getShells(i) <= 0) { toast('🐚 אין עוד צדפים. אספו צדפים או פתרו אתגר כדי לבנות עוד'); sfx && sfx.boop(); }
        else { spendShells(i, 1); blocks.set(key(a, b, c), S.type); rebuild(); save(); sfx && sfx.shell(); input.rumble(i, 0.15, 50); renderBar(i, side, color); k.buildHit = 0.5; }
      }
      if (s.xPressed) {
        const n = columnTop(ix, iz);
        if (inside && n > 0) { const kk = key(ix, n - 1, iz); blocks.delete(kk); rebuild(); save(); spendShells(i, -1); sfx && sfx.boop(); renderBar(i, side, color); k.buildHit = 0.5; }
      }
      return true;
    },
    count: () => blocks.size,
    clear() { blocks.clear(); rebuild(); save(); },
  };
}
