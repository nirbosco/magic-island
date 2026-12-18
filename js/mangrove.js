// The mangrove river: from the bay a river winds west through the headland into a swamp of mangrove trees on stilt
// roots. Lizards sun on the banks, kingfishers watch the water, fiddler crabs wave from the mud, and fireflies hover over
// the river. Find all five and the great firefly tree at the river's end lights up. A fisherman's hut asks a riddle.
import * as THREE from 'three';
import { instanced, single, discoveryCard } from './regions.js';

const BOOK = [
  { id: 'mangrove', ic: '🌳', he: 'עץ מנגרוב', en: 'Mangrove tree', fact: 'עצי המנגרוב גדלים במים מלוחים. השורשים שלהם עומדים במים כמו רגליים ארוכות.' },
  { id: 'lizard', ic: '🦎', he: 'וַרָן מים', en: 'Water monitor', fact: 'הוורן הוא שחיין מעולה, והוא יכול להישאר מתחת למים יותר מחצי שעה.' },
  { id: 'kingfisher', ic: '🐦', he: 'שלדג', en: 'Kingfisher', fact: 'השלדג צולל ישר למים ותופס דג במקור, בתוך שבריר של שנייה.' },
  { id: 'crab', ic: '🦀', he: 'סרטן כַּנָּר', en: 'Fiddler crab', fact: 'לסרטן הכנר יש צבת אחת ענקית, והוא מנופף בה כדי שיראו אותו.' },
  { id: 'fireflies', ic: '✨', he: 'גחליליות', en: 'Fireflies', fact: 'גחליליות הן חיפושיות שמאירות מהבטן. בתאילנד יש עצים שכל הגחליליות עליהם מהבהבות יחד.' },
];

export function buildMangrove(o) {
  const { group, heightAt, river, game, kids, isJoined } = o;
  const SAVE = 'magic-bay-river';
  const save = JSON.parse(localStorage.getItem(SAVE) || '{"seen":[],"lit":false}');
  const persist = () => localStorage.setItem(SAVE, JSON.stringify(save));
  // the great tree lights up in the story (chapter 2), not from the river book
  const isLit = o.isLit || (() => save.lit);
  const card = discoveryCard();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const anims = [];

  // points along the river with its direction, so the banks can be lined
  const along = [];
  for (let i = 0; i < river.length - 1; i++) {
    const [ax, az] = river[i], [bx, bz] = river[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 5);
    for (let j = 0; j < n; j++) { const t = j / n; along.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / L, dz: (bz - az) / L }); }
  }
  const west = along.filter((p) => p.x < -118); // past the headland
  const end = { x: river[river.length - 1][0] + 6, z: river[river.length - 1][1] + 6 };

  // ---------- mangroves lining both banks, some standing in the shallows ----------
  const big = [], small = [];
  for (const p of west) for (const side of [-1, 1]) {
    if (Math.random() < 0.18) continue;
    const off = rnd(7.5, 16), x = p.x - p.dz * side * off + rnd(-2, 2), z = p.z + p.dx * side * off + rnd(-2, 2);
    const y = Math.max(heightAt(x, z), -1.2) - 0.25;
    if (Math.random() < 0.45) big.push({ x, y, z, h: rnd(6.5, 10.5), rot: rnd(0, 6.28), tilt: rnd(-0.05, 0.05) });
    else small.push({ x, y, z, h: rnd(4, 6.5), rot: rnd(0, 6.28), tilt: rnd(-0.08, 0.08) });
  }
  // a second, looser row further back so the swamp feels deep
  for (const p of west) for (const side of [-1, 1]) {
    if (Math.random() < 0.5) continue;
    const off = rnd(18, 34), x = p.x - p.dz * side * off, z = p.z + p.dx * side * off, y = heightAt(x, z) - 0.25;
    if (y > 4) continue;
    big.push({ x, y, z, h: rnd(7, 12), rot: rnd(0, 6.28) });
  }
  instanced(group, 'w3-mangrove-a', big);
  instanced(group, 'w3-mangrove-b', small);

  // ---------- fireflies drifting over the river ----------
  {
    const N = 420, pos = new Float32Array(N * 3), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const p = west[Math.floor(Math.random() * west.length)];
      pos[i * 3] = p.x + rnd(-14, 14); pos[i * 3 + 1] = rnd(0.6, 4.5); pos[i * 3 + 2] = p.z + rnd(-14, 14); ph[i] = Math.random() * 6.28;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 } },
      vertexShader: `attribute float ph; uniform float uT; varying float vA;
        void main(){ vec3 p = position; p.x += sin(uT*0.4+ph)*1.2; p.y += sin(uT*0.7+ph*1.3)*0.5; p.z += cos(uT*0.35+ph)*1.2;
          vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv;
          vA = 0.35 + 0.65 * pow(max(0.0, sin(uT*2.2 + ph*3.0)), 3.0);
          gl_PointSize = clamp(90.0 / -mv.z, 1.5, 9.0) * (0.6 + vA); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d)*vA; gl_FragColor = vec4(vec3(1.0,0.92,0.45)*a*1.6, a); }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; group.add(pts);
    anims.push((dt, t) => { m.uniforms.uT.value = t; });
  }

  // ---------- creatures ----------
  const critters = [];
  const bankSpot = (t, side, off) => { const p = west[Math.floor(t * (west.length - 1))]; const x = p.x - p.dz * side * off, z = p.z + p.dx * side * off; return { x, z, y: heightAt(x, z), dx: p.dx, dz: p.dz }; };
  // lizards stroll back and forth along the bank
  [[0.15, 1], [0.45, -1], [0.78, 1]].forEach(([t, side]) => {
    const s = bankSpot(t, side, 10.5);
    single(group, 'w3-lizard', 0.55).then((h) => {
      if (!h) return; const C = { id: 'lizard', h, base: s, ph: Math.random() * 6 };
      critters.push(C);
      anims.push((dt, tt) => {
        const u = Math.sin(tt * 0.12 + C.ph) * 6; const x = s.x + s.dx * u, z = s.z + s.dz * u;
        h.position.set(x, Math.max(heightAt(x, z), -0.3), z);
        h.rotation.y = Math.atan2(s.dx, s.dz) + (Math.cos(tt * 0.12 + C.ph) > 0 ? -Math.PI / 2 : Math.PI / 2);
      });
    });
  });
  // kingfishers perched on stumps by the water, now and then bobbing
  [[0.3, -1], [0.62, 1], [0.9, -1]].forEach(([t, side]) => {
    const s = bankSpot(t, side, 8);
    single(group, 'w3-kingfisher', 0.9).then((h) => {
      if (!h) return; h.position.set(s.x, s.y - 0.1, s.z); h.rotation.y = Math.atan2(-s.dz * side, s.dx * side);
      const C = { id: 'kingfisher', h, ph: Math.random() * 6 }; critters.push(C);
      anims.push((dt, tt) => { h.position.y = s.y - 0.1 + Math.max(0, Math.sin(tt * 1.7 + C.ph)) * 0.08; });
    });
  });
  // fiddler crabs scuttle sideways on the mud flats
  for (let i = 0; i < 9; i++) {
    const s = bankSpot(0.08 + i * 0.1, i % 2 ? 1 : -1, 8.5 + Math.random() * 2);
    single(group, 'w3-crab', 0.32).then((h) => {
      if (!h) return; const C = { id: 'crab', h, ph: Math.random() * 6 }; critters.push(C);
      anims.push((dt, tt) => {
        const u = Math.sin(tt * 0.8 + C.ph) * 1.4, x = s.x + s.dx * u, z = s.z + s.dz * u;
        h.position.set(x, Math.max(heightAt(x, z), -0.4) + Math.abs(Math.sin(tt * 9 + C.ph)) * 0.02, z);
        h.rotation.y = Math.atan2(-s.dz, s.dx);
      });
    });
  }

  // ---------- the fisherman's hut with a riddle ----------
  {
    const s = bankSpot(0.55, 1, 15);
    single(group, 'hut', 5.5).then((h) => { if (h) { h.position.set(s.x, s.y - 0.2, s.z); h.rotation.y = Math.atan2(s.dz, -s.dx); } });
    game.addStation({ pos: new THREE.Vector3(s.x, 0, s.z), r: 5, label: '🎣 חידה מהדייג',
      act: (k) => game.quizFor(k, { topics: ['science', 'math', 'science'], thanks: '🎣 הדייג מחייך: חידה טובה! +3 צדפים' }) });
  }

  // ---------- the great firefly tree at the river's end ----------
  const tree = { pos: new THREE.Vector3(end.x, heightAt(end.x, end.z), end.z), glow: null, lights: null };
  instanced(group, 'w3-mangrove-a', [{ x: end.x, y: tree.pos.y - 0.3, z: end.z, h: 17, rot: 0.6 }]);
  {
    // a cloud of glowing motes in the crown; dim until the river book is complete
    const N = 260, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 8; pos[i * 3] = end.x + Math.cos(a) * r; pos[i * 3 + 1] = tree.pos.y + 9 + rnd(-2.5, 4); pos[i * 3 + 2] = end.z + Math.sin(a) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g2 = c.getContext('2d'); const gr = g2.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
    const m = new THREE.PointsMaterial({ map: dot, color: '#ffe27a', size: 0.55, transparent: true, opacity: isLit() ? 1 : 0.12, blending: THREE.AdditiveBlending, depthWrite: false });
    tree.lights = new THREE.Points(g, m); group.add(tree.lights);
    anims.push((dt, t) => { m.opacity = isLit() ? 0.75 + Math.sin(t * 2.2) * 0.25 : 0.12; });
  }

  // ---------- the river book: walk or swim close to discover ----------
  function discover(k, id) {
    if (save.seen.includes(id)) return;
    save.seen.push(id); persist(); game.spend(k.player, -2); game.sfx.catch && game.sfx.catch();
    card.show(BOOK.find((b) => b.id === id), `📖 ספר הנהר: ${save.seen.length} מתוך ${BOOK.length} · +2 צדפים`);
    if (save.seen.length === BOOK.length && !save.lit) {
      save.lit = true; persist();
      setTimeout(() => {
        game.toast('📖 ספר הנהר מלא!<small>מצאתם את כל יצורי הנהר · +8 צדפים</small>', 4500); game.sfx.party();
        kids.filter((kk) => kk.player >= 0 && isJoined(kk.player)).forEach((kk) => game.spend(kk.player, -8));
      }, 7200);
    }
  }
  let scanT = 0;
  function scan() {
    for (const k of kids) {
      if (k.player < 0 || !isJoined(k.player)) continue;
      const p = k.holder.position;
      if (p.x < -125) discover(k, 'mangrove');
      for (const C of critters) if (C.h.position.distanceTo(p) < (C.id === 'crab' ? 4 : 6)) discover(k, C.id);
      if (Math.hypot(p.x - end.x, p.z - end.z) < 24) discover(k, 'fireflies');
    }
  }

  return {
    update(dt, t, active) {
      anims.forEach((f) => f(dt, t));
      card.update(dt);
      if (active) { scanT -= dt; if (scanT <= 0) { scanT = 0.35; scan(); } }
    },
    tree: end,
    book: () => ({ seen: save.seen.length, total: BOOK.length, lit: save.lit }),
  };
}
