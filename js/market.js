// The night market over the east pass: a lantern gate, a ring of food and toy stalls under strings of lights, and a
// lotus pond in the middle where you set a krathong afloat. Every stall asks a shopping question in shells, sized
// for each kid (Shai counts, Or adds and takes away, Gal multiplies and works out change).
import * as THREE from 'three';
import { single } from './regions.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function choices(ans, spread) {
  const s = new Set([ans]); let g = 0;
  while (s.size < 4 && g++ < 80) { const v = ans + ri(1, spread) * (Math.random() < 0.5 ? -1 : 1); if (v >= 0) s.add(v); }
  while (s.size < 4) s.add(ans + s.size + 1);
  const c = [...s].sort(() => Math.random() - 0.5).map(String);
  return { choices: c, answer: c.indexOf(String(ans)) };
}
const GOODS = [['🥭', 'מנגו'], ['🍢', 'שיפוד'], ['🥥', 'קוקוס'], ['🍌', 'בננה'], ['🍡', 'כדורי אורז'], ['🧃', 'מיץ'], ['🪁', 'עפיפון'], ['🎈', 'בלון'], ['🏮', 'פנס']];
// a shopping question in shells for this kid
export function shopQuestion(learner) {
  const kid = learner.kid, L = Math.max(1, Math.min(6, (learner.levels && learner.levels.math) || 1));
  const [ic, name] = pick(GOODS);
  if (kid === 'shai') {
    const n = ri(1, Math.min(5, 2 + L));
    return { topic: 'math', prompt: 'כמה יש בדוכן?', visual: ic.repeat(n), ...choices(n, 2), speak: 'כמה יש בדוכן?' };
  }
  if (kid === 'or') {
    const r = Math.random();
    if (r < 0.45) { const a = ri(2, 6 + L * 2), b = ri(2, 6 + L * 2); const [ic2, name2] = pick(GOODS);
      return { topic: 'math', prompt: `${name} עולה ${a} צדפים ו${name2} עולה ${b}. כמה ביחד?`, visual: `${ic} ${ic2}`, ...choices(a + b, 4), speak: null }; }
    if (r < 0.8) { const have = ri(10, 20 + L * 5), cost = ri(2, Math.min(have - 1, 9 + L * 2));
      return { topic: 'math', prompt: `יש לך ${have} צדפים. קנית ${name} ב-${cost}. כמה נשאר?`, visual: ic, ...choices(have - cost, 4), speak: null }; }
    const n = pick([2, 5, 10]), price = ri(1, 5);
    return { topic: 'math', prompt: `${name} עולה ${price} צדפים. כמה עולים ${n}?`, visual: ic.repeat(Math.min(n, 5)), ...choices(n * price, 5), speak: null };
  }
  // gal
  const r = Math.random();
  if (r < 0.45) { const n = ri(2, Math.min(9, 3 + L)), price = ri(3, 9);
    return { topic: 'math', prompt: `${name} עולה ${price} צדפים. כמה עולים ${n}?`, visual: ic.repeat(Math.min(n, 6)), ...choices(n * price, 6), speak: null }; }
  if (r < 0.8) { const n = ri(2, 5), price = ri(3, 8 + L), have = n * price + ri(3, 25);
    return { topic: 'math', prompt: `יש לך ${have} צדפים. קנית ${n} ${name} ב-${price} כל אחד. כמה נשאר?`, visual: ic.repeat(n), ...choices(have - n * price, 5), speak: null }; }
  const each = ri(3, 9), n = ri(3, 8);
  return { topic: 'math', prompt: `${n} חברים קנו ${name} ושילמו ביחד ${each * n} צדפים. כמה עולה אחד?`, visual: ic, ...choices(each, 3), speak: null };
}

export function buildMarket(o) {
  const { group, heightAt, M, gate, game, kids, isJoined } = o;
  const y0 = M.h, anims = [];
  const SAVE = 'magic-bay-market';
  const save = JSON.parse(localStorage.getItem(SAVE) || '{"krathongs":0}');

  // ---------- the lantern gate where the road arrives ----------
  single(group, 'w3-market-gate', 6.2).then((h) => { if (h) { h.position.set(gate.x, heightAt(gate.x, gate.z) - 0.05, gate.z); h.rotation.y = gate.rot; } });

  // ---------- a ring of stalls facing the pond ----------
  const N = 8, R = 14.5;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + 0.3;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.35) continue; // leave the side facing the gate open
    const x = M.x + Math.cos(a) * R, z = M.z + Math.sin(a) * R;
    const food = i % 2 === 0;
    single(group, food ? 'w3-stall-food' : 'w3-stall-toys', 4.4).then((h) => { if (h) { h.position.set(x, y0 - 0.02, z); h.rotation.y = Math.atan2(M.x - x, M.z - z); } });
    game.addStation({ pos: new THREE.Vector3(M.x + Math.cos(a) * (R - 4.6), 0, M.z + Math.sin(a) * (R - 4.6)), r: 3.2,
      label: food ? '🥭 לקנות בדוכן האוכל' : '🪁 לקנות בדוכן הצעצועים',
      act: (k) => game.quizFor(k, { topics: ['math', 'math', 'math'], gen: shopQuestion, thanks: food ? '🥭 טעים! המוכרת נותנת לך עודף: +3 צדפים' : '🪁 קיבלת צעצוע במתנה! +3 צדפים' }) });
  }

  // ---------- strings of lights between bamboo poles around the square ----------
  {
    const poles = 12, PR = 20.5, pts = [];
    const bamboo = new THREE.MeshStandardMaterial({ color: '#a8894c', roughness: 0.7 });
    for (let i = 0; i < poles; i++) {
      const a = (i / poles) * Math.PI * 2; const x = M.x + Math.cos(a) * PR, z = M.z + Math.sin(a) * PR;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.6, 6), bamboo); p.position.set(x, y0 + 2.3, z); group.add(p);
      pts.push(new THREE.Vector3(x, y0 + 4.5, z));
    }
    // each span sags toward the middle; bulbs are one instanced mesh in warm colours
    const bulbs = [], wire = [];
    pts.forEach((A, i) => {
      for (const B of [pts[(i + 1) % poles], i % 3 === 0 ? new THREE.Vector3(M.x, y0 + 6.2, M.z) : null]) {
        if (!B) continue;
        const n = Math.round(A.distanceTo(B) / 0.9);
        for (let j = 0; j <= n; j++) { const t = j / n, p = A.clone().lerp(B, t); p.y -= Math.sin(t * Math.PI) * (B.y > A.y ? 0.6 : 1.2); wire.push(p); if (j > 0 && j < n) bulbs.push(p); }
      }
    });
    const bg = new THREE.SphereGeometry(0.11, 8, 6);
    const bm = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffc46b', emissiveIntensity: 2.2 });
    const im = new THREE.InstancedMesh(bg, bm, bulbs.length);
    const cols = ['#ffd27a', '#ff9e7a', '#ffe9a8', '#ff7ab0', '#9fe3ff'].map((c) => new THREE.Color(c));
    const m4 = new THREE.Matrix4();
    bulbs.forEach((p, i) => { im.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); im.setColorAt(i, cols[i % cols.length]); });
    group.add(im);
    const lineG = new THREE.BufferGeometry().setFromPoints(wire);
    group.add(new THREE.LineSegments(lineG, new THREE.LineBasicMaterial({ color: '#3a2a1a' })));
    anims.push((dt, t) => { bm.emissiveIntensity = 2.0 + Math.sin(t * 3) * 0.25; });
  }

  // ---------- the lotus pond with krathongs ----------
  const pond = { x: M.x, z: M.z, r: 5.5 };
  {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(pond.r, 0.35, 8, 40), new THREE.MeshStandardMaterial({ color: '#b9ad92', roughness: 0.9 }));
    rim.rotation.x = Math.PI / 2; rim.position.set(pond.x, y0 + 0.12, pond.z); group.add(rim);
    const water = new THREE.Mesh(new THREE.CircleGeometry(pond.r, 40), new THREE.MeshStandardMaterial({ color: '#2b8f9e', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88 }));
    water.rotation.x = -Math.PI / 2; water.position.set(pond.x, y0 + 0.08, pond.z); group.add(water);
    // lily pads and pink lotus flowers
    const pad = new THREE.MeshStandardMaterial({ color: '#4f9a3e', roughness: 0.6 }), lotus = new THREE.MeshStandardMaterial({ color: '#ff9ec8', emissive: '#ff6fae', emissiveIntensity: 0.35 });
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.28, r = 1.2 + Math.random() * (pond.r - 1.8);
      const p = new THREE.Mesh(new THREE.CircleGeometry(0.45 + Math.random() * 0.25, 14, 0.4, 5.9), pad);
      p.rotation.x = -Math.PI / 2; p.rotation.z = Math.random() * 6; p.position.set(pond.x + Math.cos(a) * r, y0 + 0.1, pond.z + Math.sin(a) * r); group.add(p);
      if (i % 3 === 0) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 7, 1, true), lotus); f.rotation.x = Math.PI; f.position.copy(p.position).add(new THREE.Vector3(0, 0.15, 0)); group.add(f); }
    }
  }
  const floating = [];
  function launch(fromSaved) {
    return single(group, 'w3-krathong', 0.45).then((h) => {
      if (!h) return;
      const K = { h, a: Math.random() * 6.28, r: 1.4 + Math.random() * 3, sp: (0.08 + Math.random() * 0.06) * (Math.random() < 0.5 ? -1 : 1), ph: Math.random() * 6 };
      if (!fromSaved) K.r = pond.r - 0.6; // a new one starts at the edge and drifts inward
      floating.push(K);
    });
  }
  for (let i = 0; i < Math.min(save.krathongs, 10); i++) launch(true);
  anims.push((dt, t) => {
    for (const K of floating) {
      K.a += K.sp * dt; K.r += (2.6 - K.r) * dt * 0.05;
      K.h.position.set(pond.x + Math.cos(K.a) * K.r, y0 + 0.1 + Math.sin(t * 1.3 + K.ph) * 0.03, pond.z + Math.sin(K.a) * K.r);
      K.h.rotation.y = K.a * 0.5;
    }
  });
  game.addStation({ pos: new THREE.Vector3(pond.x - pond.r - 0.8, 0, pond.z), r: 3.4, label: '🪷 לשחרר קרטונג לבריכה',
    act: (k) => game.quizFor(k, { topics: ['english', 'reading', 'english'], thanks: '🪷 הקרטונג שט על המים עם משאלה! +3 צדפים',
      onDone: () => { save.krathongs++; localStorage.setItem(SAVE, JSON.stringify(save)); launch(false); } }) });

  return { update(dt, t) { anims.forEach((f) => f(dt, t)); } };
}
