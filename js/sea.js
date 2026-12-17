// The reef under the lagoon: coral gardens, swaying seaweed, schools of fish, a sea turtle, a manta, an octopus by the
// sunken boat and a dugong grazing the sea grass. Giant clams hide pearls (a question opens each one), and every creature
// you swim up to is written into the "sea notebook" with a true fact about it, in Hebrew and in English.
import * as THREE from 'three';

const CSS = `
  .seacard { position: fixed; top: 11vh; left: 50%; transform: translate(-50%, -2vh); opacity: 0; transition: opacity .4s, transform .4s; z-index: 9; pointer-events: none;
    display: flex; gap: 2vh; align-items: center; direction: rtl; max-width: 70vw; padding: 1.6vh 3vh 1.6vh 2.4vh; border-radius: 3vh;
    background: linear-gradient(135deg, rgba(235,255,252,.97), rgba(205,244,250,.97)); box-shadow: 0 1vh 3vh rgba(0,40,60,.35); border-bottom: .6vh solid #2bb5c7; }
  .seacard.on { opacity: 1; transform: translate(-50%, 0); }
  .seacard .ic { font-size: 7vh; line-height: 1; }
  .seacard b { display: block; font: 800 3.4vh Rubik, Arial, sans-serif; color: #0d4b5a; }
  .seacard b i { font-style: normal; font-weight: 600; color: #2a8797; direction: ltr; unicode-bidi: isolate; margin-inline-start: 1.2vh; }
  .seacard p { margin: .4vh 0 0; font: 500 2.8vh Rubik, Arial, sans-serif; color: #17414b; }
  .seacard small { display: block; margin-top: .6vh; font: 700 2.2vh Rubik, Arial, sans-serif; color: #2a8797; }
`;

// what the kids learn when they meet each creature (all true)
const BOOK = [
  { id: 'turtle', ic: '🐢', he: 'צב ים ירוק', en: 'Green sea turtle', fact: 'כשצב ים ישן, הוא יכול להישאר מתחת למים כמה שעות בלי לנשום.' },
  { id: 'manta', ic: '🦈', he: 'מנטה', en: 'Manta ray', fact: 'למנטה יש מוח גדול מאוד ביחס לגוף, מהגדולים בעולם הדגים.' },
  { id: 'octopus', ic: '🐙', he: 'תמנון', en: 'Octopus', fact: 'לתמנון יש שלושה לבבות, והדם שלו כחול!' },
  { id: 'dugong', ic: '🌿', he: 'דוגונג, פרת ים', en: 'Dugong', fact: 'הדוגונג אוכל עשב ים, ויש דוגונגים שחיים ליד החופים של תאילנד.' },
  { id: 'clown', ic: '🐠', he: 'דג ליצן', en: 'Clownfish', fact: 'דג הליצן גר בתוך שושנת ים. ריר מיוחד על העור מגן עליו מהעוקץ שלה.' },
  { id: 'tang', ic: '🐟', he: 'דג מנתח כחול', en: 'Blue tang', fact: 'ליד הזנב יש לו קוץ חד כמו סכין קטנה, כדי להגן על עצמו.' },
  { id: 'clam', ic: '🦪', he: 'צדפה ענקית', en: 'Giant clam', fact: 'צדפה ענקית יכולה לחיות יותר ממאה שנה!' },
  { id: 'coral', ic: '🪸', he: 'אלמוג', en: 'Coral', fact: 'אלמוגים הם בעלי חיים, לא צמחים! הם בונים את השונית לאט לאט.' },
];

export function initSea(o) {
  const { scene, gltf, heightAt, game, kids, isJoined, uTime } = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const card = document.createElement('div'); card.className = 'seacard'; document.body.appendChild(card);
  const R = { x0: -48, x1: 48, z0: -76, z1: -44 }; // the reef
  const rnd = (a, b) => a + Math.random() * (b - a);
  const floor = (x, z) => heightAt(x, z);
  const anims = [];

  // ---------- loading: fitted copies of a model ----------
  const cache = new Map();
  function load(name) {
    if (!cache.has(name)) cache.set(name, new Promise((res) => gltf.load(`assets/models/${name}.glb`, (g) => {
      g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; if (m.material) m.material.envMapIntensity = 0.6; } });
      res(g.scene);
    }, undefined, () => res(null))));
    return cache.get(name);
  }
  // size: the longest side; base: sit on the floor (true) or centred (false); turn: rotate so the front looks along +Z
  async function place(name, { size, x, z, y, rot = 0, base = true, turn = 0 }) {
    const src = await load(name); if (!src) return null;
    const inner = src.clone(true); const pivot = new THREE.Group(); pivot.add(inner); inner.rotation.y = turn;
    const b = new THREE.Box3().setFromObject(pivot), d = b.getSize(new THREE.Vector3());
    inner.scale.setScalar(size / Math.max(d.x, d.y, d.z));
    const b2 = new THREE.Box3().setFromObject(pivot), c = b2.getCenter(new THREE.Vector3());
    inner.position.set(-c.x, base ? -b2.min.y : -c.y, -c.z);
    const h = new THREE.Group(); h.add(pivot); h.position.set(x, y ?? floor(x, z), z); h.rotation.y = rot; scene.add(h);
    return h;
  }
  const deepSpot = (minDepth) => { for (let i = 0; i < 60; i++) { const x = rnd(R.x0, R.x1), z = rnd(R.z0, R.z1); if (floor(x, z) < -minDepth) return { x, z }; } return { x: 0, z: -62 }; };

  // ---------- coral gardens ----------
  const coralSpots = [];
  for (let i = 0; i < 26; i++) {
    const p = deepSpot(3); if (coralSpots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 4)) continue;
    coralSpots.push(p);
    place(i % 2 ? 'sea-coral-b' : 'sea-coral-a', { size: rnd(1.8, 3.6), x: p.x, z: p.z, y: floor(p.x, p.z) - 0.15, rot: rnd(0, 6.28) });
  }

  // ---------- seaweed: tall ribbons that sway with the current ----------
  {
    const N = 420, g = new THREE.PlaneGeometry(0.22, 1, 1, 8); g.translate(0, 0.5, 0);
    const m = new THREE.MeshStandardMaterial({ color: '#2f9a5a', roughness: 0.7, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = uTime;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = instanceMatrix[3].xyz; float k = position.y * position.y;
        transformed.x += sin(uTime * 1.3 + ip.x * 0.7 + position.y * 2.2) * 0.35 * k;
        transformed.z += cos(uTime * 1.1 + ip.z * 0.6 + position.y * 1.7) * 0.25 * k;`);
    };
    const mesh = new THREE.InstancedMesh(g, m, N); const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    let n = 0;
    for (let i = 0; i < N * 3 && n < N; i++) {
      const base = coralSpots.length && Math.random() < 0.55 ? coralSpots[Math.floor(Math.random() * coralSpots.length)] : deepSpot(1.4);
      const x = base.x + rnd(-3, 3), z = base.z + rnd(-3, 3), f = floor(x, z); if (f > -1.3) continue;
      const hgt = Math.min(-f - 0.4, rnd(1.2, 3.4));
      q.setFromEuler(new THREE.Euler(0, rnd(0, 6.28), 0)); M4.compose(p.set(x, f - 0.05, z), q, sc.set(rnd(0.7, 1.3), hgt, 1));
      mesh.setMatrixAt(n, M4); mesh.setColorAt(n, col.setHSL(rnd(0.27, 0.42), rnd(0.45, 0.7), rnd(0.25, 0.4))); n++;
    }
    mesh.count = n; scene.add(mesh);
  }

  // ---------- schools of fish ----------
  function school(name, n, center, radius, depth, speed) {
    const S = { id: name.includes('clown') ? 'clown' : 'tang', fish: [], a: Math.random() * 6, center, radius, depth, speed, pos: new THREE.Vector3() };
    load(name).then(async () => {
      for (let i = 0; i < n; i++) {
        const h = await place(name, { size: rnd(0.28, 0.42), x: center.x, z: center.z, y: depth, base: false, turn: -Math.PI / 2 });
        if (h) S.fish.push({ h, off: new THREE.Vector3(rnd(-1.6, 1.6), rnd(-0.7, 0.7), rnd(-1.6, 1.6)), ph: rnd(0, 6.28), flee: new THREE.Vector3() });
      }
    });
    anims.push((dt, t) => {
      S.a += dt * S.speed / S.radius;
      const cx = S.center.x + Math.cos(S.a) * S.radius, cz = S.center.z + Math.sin(S.a) * S.radius * 0.6;
      S.pos.set(cx, S.depth + Math.sin(t * 0.4 + S.center.x) * 0.6, cz);
      const head = Math.atan2(-Math.sin(S.a) * S.radius, Math.cos(S.a) * S.radius * 0.6);
      for (const F of S.fish) {
        const w = new THREE.Vector3(S.pos.x + F.off.x + Math.sin(t * 1.3 + F.ph) * 0.3, S.pos.y + F.off.y + Math.sin(t * 2 + F.ph) * 0.15, S.pos.z + F.off.z);
        // dart away from a kid who swims right into the school
        for (const k of kids) { const d = k.holder.position.distanceTo(w); if (d < 2.2) F.flee.add(w.clone().sub(k.holder.position).setLength((2.2 - d) * 0.9)); }
        F.flee.multiplyScalar(Math.max(0, 1 - dt * 1.5)); w.add(F.flee);
        const fl = floor(w.x, w.z); w.y = Math.min(-0.5, Math.max(fl + 0.35, w.y));
        F.h.position.lerp(w, Math.min(1, dt * 4));
        F.h.rotation.y = head + Math.sin(t * 3 + F.ph) * 0.15; F.h.rotation.z = Math.sin(t * 8 + F.ph) * 0.06;
      }
    });
    return S;
  }
  const schools = [
    school('sea-clownfish', 10, { x: -18, z: -60 }, 7, -3.4, 1.4),
    school('sea-clownfish', 8, { x: 22, z: -56 }, 6, -3.0, 1.2),
    school('sea-tang', 10, { x: 4, z: -66 }, 9, -4.6, 1.6),
    school('sea-tang', 8, { x: -32, z: -68 }, 6, -5.2, 1.3),
  ];

  // ---------- the bigger creatures ----------
  const critters = [];
  function critter(id, name, size, fn, opts = {}) {
    const C = { id, h: null, pos: new THREE.Vector3(), ...opts };
    place(name, { size, x: 0, z: -60, y: -4, base: false, turn: opts.turn || 0 }).then((h) => { C.h = h; });
    anims.push((dt, t) => { if (C.h) fn(C, dt, t); });
    critters.push(C); return C;
  }
  // the turtle glides in a long loop over the coral
  critter('turtle', 'sea-turtle', 1.6, (C, dt, t) => {
    const a = t * 0.07, x = -8 + Math.cos(a) * 14, z = -62 + Math.sin(a) * 8;
    C.h.position.set(x, Math.max(floor(x, z) + 1.4, -3.6) + Math.sin(t * 0.8) * 0.3, z);
    C.h.rotation.set(Math.sin(t * 1.2) * 0.06, Math.atan2(-Math.sin(a) * 14, Math.cos(a) * 8), Math.sin(t * 1.6) * 0.12);
  });
  // the manta flies slow, wide circles out in the deep blue
  critter('manta', 'sea-manta', 3.4, (C, dt, t) => {
    const a = -t * 0.05, x = 16 + Math.cos(a) * 16, z = -66 + Math.sin(a) * 7;
    C.h.position.set(x, Math.max(floor(x, z) + 2, -5) + Math.sin(t * 0.5) * 0.5, z);
    C.h.rotation.set(0, Math.atan2(Math.sin(a) * 16, -Math.cos(a) * 7), Math.sin(t * 1.4) * 0.22);
  });
  // the dugong grazes the sea grass, nose down, drifting back and forth
  critter('dugong', 'sea-dugong', 2.2, (C, dt, t) => {
    const u = Math.sin(t * 0.08), x = -30 + u * 7, z = -52 + Math.cos(t * 0.05) * 2;
    C.h.position.set(x, floor(x, z) + 0.7 + Math.sin(t * 0.9) * 0.08, z);
    C.h.rotation.set(0.15, Math.cos(t * 0.08) > 0 ? Math.PI / 2 : -Math.PI / 2, Math.sin(t * 0.7) * 0.05);
  }, { turn: Math.PI / 2 });

  // ---------- the sunken boat, its treasure and the octopus that guards it ----------
  const wreck = { x: 30, z: -70 };
  const SAVE = 'magic-bay-sea';
  const save = JSON.parse(localStorage.getItem(SAVE) || '{"seen":[],"pearls":[],"chest":false}');
  const persist = () => localStorage.setItem(SAVE, JSON.stringify(save));
  place('sea-wreck', { size: 9, x: wreck.x, z: wreck.z, y: floor(wreck.x, wreck.z) - 0.3, rot: -0.6 });
  critter('octopus', 'sea-octopus', 1.1, (C, dt, t) => {
    const x = wreck.x - 4.5, z = wreck.z + 2.5;
    C.h.position.set(x, floor(x, z) + 0.55 + Math.abs(Math.sin(t * 1.1)) * 0.25, z);
    C.h.rotation.set(0, Math.sin(t * 0.3) * 0.6 + 0.5, 0); C.h.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
  });
  const chestAt = new THREE.Vector3(wreck.x - 1.5, 0, wreck.z + 1.8);
  game.addStation({ pos: chestAt, r: 3.2, label: '💰 לפתוח את תיבת האוצר',
    ok: (k) => k.swim && k.dive > 0.8 && !save.chest,
    act: (k) => { save.chest = true; persist(); game.spend(k.player, -6); game.toast('💰 מצאת את האוצר של הספינה הטבועה!<small>+6 צדפים</small>', 3200); game.sfx.party(); return true; } });

  // ---------- giant clams: answer a question and the clam gives you its pearl ----------
  const clams = [];
  const clamSpots = [{ x: -22, z: -62 }, { x: -6, z: -70 }, { x: 10, z: -58 }, { x: 24, z: -64 }, { x: -38, z: -58 }, { x: 38, z: -60 }, { x: 2, z: -52 }];
  clamSpots.forEach((p, i) => {
    const f = floor(p.x, p.z);
    const C = { i, p, h: null, glow: new THREE.PointLight('#bff7ff', save.pearls.includes(i) ? 0 : 2.2, 5, 2) };
    C.glow.position.set(p.x, f + 0.8, p.z); scene.add(C.glow);
    place('sea-clam', { size: 1.5, x: p.x, z: p.z, y: f - 0.05, rot: rnd(0, 6.28) }).then((h) => { C.h = h; if (save.pearls.includes(i)) closeClam(C); });
    clams.push(C);
    game.addStation({ pos: new THREE.Vector3(p.x, 0, p.z), r: 2.6, label: '🦪 לבקש את הפנינה',
      ok: (k) => k.swim && k.dive > 0.8 && !save.pearls.includes(i),
      act: (k) => game.quizFor(k, { topics: ['science', 'math', 'english'], thanks: `🦪 הצדפה נותנת לך פנינה! (${save.pearls.length + 1} מתוך ${clamSpots.length}) +3 צדפים`,
        onDone: () => {
          if (save.pearls.includes(i)) return;
          save.pearls.push(i); persist(); closeClam(C); C.glow.intensity = 0;
          if (save.pearls.length === clamSpots.length) setTimeout(() => { game.toast('🌟 אספתם את כל פניני השונית!<small>+10 צדפים</small>', 4200); game.sfx.party(); kids.filter((kk) => kk.player >= 0).forEach((kk) => game.spend(kk.player, -5)); }, 2600);
        } }) });
  });
  // a clam that gave its pearl closes a little, and its pearl is gone
  function closeClam(C) { if (!C.h) return; C.h.scale.y = 0.55; C.h.traverse((m) => { if (m.isMesh && m.material && m.material.emissive) m.material.emissive.setScalar(0); }); }
  anims.push((dt, t) => { for (const C of clams) if (!save.pearls.includes(C.i)) C.glow.intensity = 1.8 + Math.sin(t * 2 + C.i) * 0.6; });

  // ---------- the sea notebook: swim close to something new and learn about it ----------
  let cardT = 0;
  function show(e) {
    const n = save.seen.length;
    card.innerHTML = `<div class="ic">${e.ic}</div><div><b>${e.he}<i>${e.en}</i></b><p>${e.fact}</p><small>📖 ספר הים: ${n} מתוך ${BOOK.length} · +2 צדפים</small></div>`;
    card.classList.add('on'); cardT = 7;
  }
  function discover(k, id) {
    if (save.seen.includes(id)) return;
    save.seen.push(id); persist(); game.spend(k.player, -2); game.sfx.catch && game.sfx.catch();
    show(BOOK.find((b) => b.id === id));
  }
  let scanT = 0;
  function scan() {
    for (const k of kids) {
      if (k.player < 0 || !isJoined(k.player) || !k.swim || !(k.dive > 0.6)) continue;
      const p = k.holder.position;
      for (const C of critters) if (C.h && C.h.position.distanceTo(p) < 5) discover(k, C.id);
      for (const S of schools) if (S.fish.length && S.pos.distanceTo(p) < 4.5) discover(k, S.id);
      for (const C of clams) if (Math.hypot(C.p.x - p.x, C.p.z - p.z) < 3.5) discover(k, 'clam');
      for (const q of coralSpots) if (Math.hypot(q.x - p.x, q.z - p.z) < 3.2) { discover(k, 'coral'); break; }
    }
  }

  function update(dt, t) {
    anims.forEach((f) => f(dt, t));
    scanT -= dt; if (scanT <= 0) { scanT = 0.3; scan(); }
    if (cardT > 0) { cardT -= dt; if (cardT <= 0) card.classList.remove('on'); }
  }
  return { update, reef: { x: 0, z: -62 }, book: () => ({ seen: save.seen.length, total: BOOK.length, pearls: save.pearls.length, clams: clamSpots.length }) };
}
