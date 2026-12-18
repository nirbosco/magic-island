// The village on the terrace east of the jungle path: houses and shophouses around a fountain square,
// a fruit stall and a noodle cart (math and English challenges), a friendly buffalo, hornbills overhead,
// a banyan treehouse and a bamboo tower to climb, a zipline from the tower down to the beach,
// and giant tic-tac-toe in the square: against each other, or against the cheeky monkey.
// The water dragon lives by the waterfall at the temple.
import * as THREE from 'three';

const CSS = `
  .ttt { position: fixed; top: 9vh; left: 50%; transform: translateX(-50%) scale(.9); opacity: 0; transition: opacity .3s, transform .3s; z-index: 8; pointer-events: none;
    display: flex; align-items: center; gap: 1.4vh; padding: 1vh 2.6vh; border-radius: 3vh; background: rgba(255,255,255,.95); box-shadow: 0 .8vh 2.4vh rgba(40,10,40,.25);
    font: 700 3vh Rubik, Arial, sans-serif; color: #2b2030; direction: rtl; }
  .ttt.on { opacity: 1; transform: translateX(-50%) scale(1); }
  .ttt b { display: inline-grid; place-items: center; width: 4.4vh; height: 4.4vh; border-radius: 50%; color: #fff; font: 800 2.6vh Arial; }
`;

export function initVillage(o) {
  const { scene, model, gltf, heightAt, V, ROAD, addSurface, addClimb, game, kids, play, input, isJoined, shoreZ, ringColor, T } = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const at = (ang, r) => ({ x: V.x + Math.sin(ang) * r, z: V.z + Math.cos(ang) * r });
  const face = (p) => Math.atan2(V.x - p.x, V.z - p.z); // turn a building to look at the square
  // bright white plaster catches so much sun it blooms out: tone it down to warm, matte stone, then make it walkable
  const tame = (h) => h.traverse((m) => { if (!m.isMesh || !m.material) return; const M = m.material; if (M.emissive) M.emissive.setScalar(0); M.envMapIntensity = 0.45; M.metalness = 0; M.roughness = Math.max(M.roughness ?? 0.8, 0.8);
    if (M.color) { const l = M.color.r * 0.3 + M.color.g * 0.55 + M.color.b * 0.15; if (l > 0.7) M.color.multiplyScalar(0.7 / l); } });
  const walk = (h) => { tame(h); addSurface(h, 0.25); };
  const anim = [];

  // ---------- buildings around the square ----------
  const ring = [
    ['w2-shophouse', 0.35, 14.5, 7.6], ['w2-house', 1.15, 15, 7.2], ['w2-shophouse', 2.75, 15, 7.6],
    ['w2-house', -0.55, 15, 7.2], ['w2-shophouse', -2.95, 14.5, 7.6], ['w2-house', 3.6, 15.5, 7],
  ];
  for (const [name, ang, r, size] of ring) { const p = at(ang, r); model(name, { size, x: p.x, z: p.z, y: V.h, rot: face(p), onLoad: walk }); }
  model('w2-fountain', { size: 6.4, by: 'length', x: V.x, z: V.z, y: V.h, rot: 0.4, onLoad: walk });
  // the village gate where the road arrives
  const ga = Math.atan2(ROAD.bx - ROAD.ax, ROAD.bz - ROAD.az);
  model('w2-villagegate', { size: 6, x: ROAD.bx + Math.sin(ga) * 1.5, z: ROAD.bz + Math.cos(ga) * 1.5, rot: ga, onLoad: walk });

  // ---------- the market: learning challenges ----------
  const stall = at(-1.15, 10), cart = at(-2.6, 10.5);
  model('w2-fruitstall', { size: 3.6, x: stall.x, z: stall.z, y: V.h, rot: face(stall), onLoad: walk });
  model('w2-foodcart', { size: 3, x: cart.x, z: cart.z, y: V.h, rot: face(cart) + 0.5, onLoad: walk });
  const quizAt = (p, r, label, topics, thanks) => game.addStation({ pos: new THREE.Vector3(p.x, 0, p.z), r, label, act: (k) => game.quizFor(k, { topics, thanks }) });
  quizAt(stall, 3.4, '🍍 לעזור בדוכן הפירות', ['math', 'english', 'math'], '🍍 דוכן הפירות מודה לך! +3 צדפים');
  quizAt(cart, 3.2, '🍜 לעזור בעגלת האטריות', ['math', 'puzzle', 'math'], '🍜 איזה עוזרים טובים! +3 צדפים');

  // ---------- creatures ----------
  // the buffalo strolls slowly around one corner of the square
  const buf = { x: 0, z: 0, a: 0, h: null };
  model('w2-buffalo', { size: 2.8, by: 'length', x: V.x + 6, z: V.z + 6, y: V.h, onLoad: (h) => { buf.h = h; } });
  const bufStation = { pos: new THREE.Vector3(V.x + 6, 0, V.z + 6) };
  game.addStation({ pos: bufStation.pos, r: 3.4, label: '🐃 חידה מהתאו', act: (k) => game.quizFor(k, { topics: ['science', 'science', 'puzzle'], thanks: '🐃 התאו מהנהן בשמחה! +3 צדפים' }) });
  anim.push((dt, t) => {
    if (!buf.h) return;
    buf.a += dt * 0.09;
    const c = at(0.85, 8.5), x = c.x + Math.sin(buf.a) * 2.6, z = c.z + Math.cos(buf.a) * 2.6;
    buf.h.position.set(x, V.h + Math.abs(Math.sin(t * 2.4)) * 0.03, z); buf.h.rotation.y = buf.a + Math.PI / 2;
    buf.h.rotation.z = Math.sin(t * 2.4) * 0.02;
    if (bufStation.pos) bufStation.pos.set(x, 0, z);
  });
  // hornbills circling over the rooftops
  for (let i = 0; i < 2; i++) {
    const hb = { h: null, ph: i * Math.PI, r: 16 + i * 5, y: 17 + i * 3 };
    model('w2-hornbill', { size: 2.4, by: 'length', x: V.x, z: V.z, y: hb.y, onLoad: (h) => { hb.h = h; } });
    anim.push((dt, t) => {
      if (!hb.h) return;
      const a = hb.ph + t * (0.16 + i * 0.03) * (i ? -1 : 1);
      hb.h.position.set(V.x + Math.sin(a) * hb.r, hb.y + Math.sin(t * 0.9 + i) * 1.2, V.z + Math.cos(a) * hb.r);
      hb.h.rotation.set(Math.sin(t * 3 + i) * 0.06, a + (i ? -1 : 1) * Math.PI / 2, (i ? 1 : -1) * 0.35);
    });
  }
  // the water dragon floats by the waterfall at the temple and asks science questions
  const naga = o.nagaSpot;
  if (naga) {
    const nd = { h: null };
    model('w2-naga', { size: 3.4, by: 'length', x: naga.x, z: naga.z, y: naga.y, rot: naga.rot || 0, onLoad: (h) => { nd.h = h; h.traverse((m) => { if (m.isMesh && m.material) { m.material.emissive = new THREE.Color('#1aa3a3'); m.material.emissiveIntensity = 0.15; } }); } });
    const glow = new THREE.PointLight('#6ff3e6', 3, 9, 2); glow.position.set(naga.x, naga.y + 1.5, naga.z); scene.add(glow);
    anim.push((dt, t) => { if (!nd.h) return; nd.h.position.y = naga.y + Math.sin(t * 1.1) * 0.35; nd.h.rotation.y = (naga.rot || 0) + Math.sin(t * 0.4) * 0.35; glow.intensity = 2.5 + Math.sin(t * 2) * 0.8; });
    game.addStation({ pos: new THREE.Vector3(naga.x, 0, naga.z), r: 4.5, label: '🐉 שאלה מדרקון המים', act: (k) => game.quizFor(k, { topics: ['science', 'english', 'science'], thanks: '🐉 דרקון המים מחייך! +3 צדפים' }) });
  }

  // ---------- climbing: the banyan treehouse and the bamboo tower ----------
  // Read the climbing spot from the model itself: the deck is the height with the most solid floor,
  // the trunk is what blocks you at chest height, and the kid tops out onto the nearest bit of deck.
  function measure(x0, z0, base, H) {
    const cells = []; for (let dz = -4.5; dz <= 4.5; dz += 0.35) for (let dx = -4.5; dx <= 4.5; dx += 0.35) cells.push([x0 + dx, z0 + dz]);
    let top = base + H * 0.55, bestN = 0;
    for (let y = base + H * 0.3; y < base + H * 0.9; y += 0.15) {
      let n = 0; for (const [x, z] of cells) { const f = o.floorAt(x, z, y + 0.3); if (Math.abs(f - y) < 0.2) n++; }
      if (n > bestN) { bestN = n; top = y; }
    }
    let sx = 0, sz = 0, sy = 0, n = 0;
    for (const [x, z] of cells) { const f = o.floorAt(x, z, top + 0.3); if (Math.abs(f - top) < 0.3) { sx += x; sz += z; sy += f; n++; } }
    if (!n) return null;
    const cx = sx / n, cz = sz / n, R = Math.sqrt((n * 0.35 * 0.35) / Math.PI);
    let tr = 0; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; let rr = 0.15; while (rr < R + 1.5 && o.blockedAt(cx + Math.sin(a) * rr, cz + Math.cos(a) * rr, base + 0.8)) rr += 0.1; tr += rr; }
    tr /= 16;
    const deckTop = sy / n;
    const deckAt = (a, rFrom) => { let best = null; for (let rr = 0.1; rr < rFrom + 3; rr += 0.1) { const f = o.floorAt(cx + Math.sin(a) * rr, cz + Math.cos(a) * rr, deckTop + 0.3); if (Math.abs(f - deckTop) < 0.3 && (best === null || Math.abs(rr - (rFrom - 0.6)) < Math.abs(best - (rFrom - 0.6)))) best = rr; } return best ?? rFrom - 0.5; };
    return { cx, cz, top: deckTop, r: tr > 0.45 ? tr : Math.max(0.6, R - 0.15), deckAt };
  }
  const treeP = o.spots.tree, towerP = o.spots.tower;
  const climbSave = JSON.parse(localStorage.getItem('magic-bay-vclimbs') || '[]');
  const reward = (id, html) => (k) => {
    if (climbSave.includes(id)) return;
    climbSave.push(id); localStorage.setItem('magic-bay-vclimbs', JSON.stringify(climbSave));
    game.spend(k.player, -3); game.toast(html, 2800); game.sfx.party();
  };
  model('w2-banyan', { size: 13, x: treeP.x, z: treeP.z, rot: face(treeP) + Math.PI, onLoad: (h) => {
    walk(h);
    const base = heightAt(treeP.x, treeP.z), M = measure(treeP.x, treeP.z, base, 13); if (!M) return;
    addClimb({ x: M.cx, z: M.cz, r: M.r, top: M.top, base, deckAt: M.deckAt, onTop: reward('tree', '🌳 טיפסת לבית העץ!<small>+3 צדפים</small>') });
  } });
  const zip = { from: null, to: null, ready: false, cable: null, wheel: null, len: 0 };
  model('w2-tower', { size: 8.8, x: towerP.x, z: towerP.z, rot: face(towerP), onLoad: (h) => {
    walk(h);
    const base = heightAt(towerP.x, towerP.z), M = measure(towerP.x, towerP.z, base, 8.8); if (!M) return;
    const top = M.top;
    addClimb({ x: M.cx, z: M.cz, r: M.r, top, base, deckAt: M.deckAt, onTop: reward('tower', '🗼 טיפסת למגדל!<small>+3 צדפים · לחצו X כדי לגלוש באומגה</small>') });
    // the zipline: from the tower platform all the way down to the beach
    const toX = V.x + 4, toZ = shoreZ(V.x + 4) + 5;
    zip.from = new THREE.Vector3(M.cx, top + 2.6, M.cz);
    zip.to = new THREE.Vector3(toX, heightAt(toX, toZ) + 2.4, toZ);
    zip.len = zip.from.distanceTo(zip.to); zip.deck = top;
    const pts = []; for (let i = 0; i <= 40; i++) pts.push(cablePoint(i / 40));
    zip.cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.035, 6), new THREE.MeshStandardMaterial({ color: '#3b3a40', roughness: 0.5, metalness: 0.6 }));
    scene.add(zip.cable);
    // a post at the bottom end
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3, 8), new THREE.MeshStandardMaterial({ color: '#9b7a4c', roughness: 0.8 }));
    post.position.set(toX, heightAt(toX, toZ) + 1.3, toZ); scene.add(post);
    zip.wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 8, 16), new THREE.MeshStandardMaterial({ color: '#ffd23f', metalness: 0.6, roughness: 0.3 }));
    zip.wheel.visible = false; scene.add(zip.wheel);
    zip.ready = true;
    game.addStation({ pos: new THREE.Vector3(M.cx, 0, M.cz), r: Math.max(2.2, M.r + 1.2), label: '🪂 לגלוש באומגה לחוף',
      ok: (k) => zip.ready && k.holder.position.y > zip.deck - 0.8 && !k.zip, act: (k) => startZip(k) });
  } });
  function cablePoint(t) {
    const p = zip.from.clone().lerp(zip.to, t);
    p.y -= Math.sin(Math.PI * t) * zip.len * 0.035; // the cable sags in the middle
    return p;
  }
  function startZip(k) {
    k.zip = { t: 0, v: 1.5 }; k.speed = 0; k.action = 0; k.airborne = false; k.crouch = false;
    play(k, k.clips.ropehang ? 'ropehang' : 'climbup', 0.15); if (k.current && !k.clips.ropehang) k.current.timeScale = 0.0001;
    zip.wheel.visible = true; input.rumble(k.player, 0.4, 200); game.sfx.open();
  }
  // called from the player loop while a kid rides the zipline; B lets go early
  function zipUpdate(k, s, dt) {
    const Z = k.zip;
    Z.v = Math.min(11, Z.v + dt * 4.5); Z.t += (Z.v * dt) / zip.len;
    const done = Z.t >= 1 || (s.bPressed && Z.t > 0.06);
    const p = cablePoint(Math.min(1, Z.t)), q = cablePoint(Math.min(1, Z.t + 0.01));
    const hang = k.name === 'kid-shai' ? 1.25 : 1.75;
    k.holder.position.set(p.x, p.y - hang, p.z); k.fy = p.y - hang;
    k.heading = Math.atan2(q.x - p.x, q.z - p.z); k.holder.rotation.y = k.heading;
    zip.wheel.position.copy(p); zip.wheel.rotation.y = k.heading + Math.PI / 2; zip.wheel.rotation.x += dt * 20;
    if (Z.v > 5 && Math.random() < dt * 6) input.rumble(k.player, 0.12, 40);
    if (done) {
      k.zip = null; zip.wheel.visible = false;
      k.airborne = true; k.vy = 1.5; k.dir = { x: Math.sin(k.heading), z: Math.cos(k.heading) }; k.speed = Math.min(5, Z.v * 0.5);
      play(k, 'jump', 0.1);
      if (Z.t >= 1) { game.toast('🪂 וואו! איזו גלישה!', 1800); game.sfx.right(); }
    }
  }

  // ---------- giant tic-tac-toe in the square ----------
  // Stand on a tile and press X to put your piece there. Two players: blue plays ✖, pink plays ◯.
  // One player: the monkey sitting by the board plays ◯ (and it isn't always perfect).
  const B = at(2.35, 7.6), TILE = 2.1;
  const board = new THREE.Group(); board.position.set(B.x, V.h, B.z); scene.add(board);
  const tileMats = [new THREE.MeshStandardMaterial({ color: '#f3e3c2', roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: '#8fd3c8', roughness: 0.85 })];
  const tiles = [];
  const rim = new THREE.Mesh(new THREE.BoxGeometry(TILE * 3 + 0.5, 0.12, TILE * 3 + 0.5), new THREE.MeshStandardMaterial({ color: '#9b7a4c', roughness: 0.8 }));
  rim.position.y = 0.04; rim.receiveShadow = true; board.add(rim);
  for (let i = 0; i < 9; i++) {
    const cx = ((i % 3) - 1) * TILE, cz = (Math.floor(i / 3) - 1) * TILE;
    const m = new THREE.Mesh(new THREE.BoxGeometry(TILE - 0.12, 0.16, TILE - 0.12), tileMats[(i % 2)].clone()); m.position.set(cx, 0.08, cz); m.receiveShadow = true; board.add(m);
    tiles.push({ m, x: B.x + cx, z: B.z + cz, piece: null });
  }
  const pieces = { x: null, o: null };
  const fitPiece = (g) => { const r = g.scene; const b = new THREE.Box3().setFromObject(r), d = b.getSize(new THREE.Vector3()); r.scale.setScalar(1.05 / d.y); const b2 = new THREE.Box3().setFromObject(r), c = b2.getCenter(new THREE.Vector3()); r.position.set(-c.x, -b2.min.y, -c.z); r.traverse((m) => { if (m.isMesh) m.castShadow = true; }); const h = new THREE.Group(); h.add(r); return h; };
  gltf.load('assets/models/w2-piece-x.glb', (g) => { pieces.x = fitPiece(g); });
  gltf.load('assets/models/w2-piece-o.glb', (g) => { pieces.o = fitPiece(g); });
  // the monkey: sits by the board and plays against you
  const mk = { h: null, hop: 0 };
  const mkP = { x: B.x + Math.sin(2.35) * 5.2, z: B.z + Math.cos(2.35) * 5.2 };
  model('w2-monkey', { size: 1.1, x: mkP.x, z: mkP.z, y: V.h, rot: Math.atan2(B.x - mkP.x, B.z - mkP.z), onLoad: (h) => { mk.h = h; } });
  anim.push((dt, t) => { if (!mk.h) return; mk.hop = Math.max(0, mk.hop - dt); mk.h.position.y = V.h + Math.abs(Math.sin(mk.hop * 9)) * mk.hop * 1.4 + Math.sin(t * 2) * 0.02; mk.h.rotation.z = Math.sin(t * 1.6) * 0.05; });
  const hud = document.createElement('div'); hud.className = 'ttt'; document.body.appendChild(hud);
  const G = { cells: Array(9).fill(null), turn: 0, vsMonkey: true, over: false, busy: 0, startedBy: null, hudT: 0 };
  const WINS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const kidName = (k) => ({ 'kid-gal': 'גל', 'kid-or': 'אור', 'kid-shai': 'שי' }[k.name] || '');
  const SIDE_COL = ['#3d8bff', '#ff5fa2'];
  function players() { return kids.filter((k) => k.player >= 0 && k.player < 2 && isJoined(k.player)); }
  function showHud() {
    const ps = players();
    if (G.over) return;
    if (G.vsMonkey) hud.innerHTML = G.turn === 0 ? `<b style="background:${SIDE_COL[0]}">✖</b> התור שלך · עמדו על משבצת ולחצו X` : `<b style="background:#c98a1a">🐒</b> הקוף חושב...`;
    else { const k = ps.find((kk) => kk.player === G.turn); hud.innerHTML = `<b style="background:${SIDE_COL[G.turn]}">${G.turn === 0 ? '✖' : '◯'}</b> התור של ${k ? kidName(k) : ''}`; }
    hud.classList.add('on'); G.hudT = 6;
  }
  function place(i, side) {
    const T0 = tiles[i]; if (G.cells[i] !== null || G.over) return false;
    G.cells[i] = side;
    const src = side === 0 ? pieces.x : pieces.o;
    if (src) { const p = src.clone(); p.position.set(T0.x - B.x, 0.16, T0.z - B.z); p.scale.setScalar(0.01); p.userData.grow = 0; board.add(p); T0.piece = p; }
    T0.m.material.emissive = new THREE.Color(SIDE_COL[side]); T0.m.material.emissiveIntensity = 0.25;
    game.sfx.light();
    const line = WINS.find((w) => w.every((j) => G.cells[j] === side));
    if (line) { finish(side, line); return true; }
    if (G.cells.every((c) => c !== null)) { finish(null, null); return true; }
    G.turn = 1 - side; showHud();
    if (G.vsMonkey && G.turn === 1) G.busy = 1.1;
    return true;
  }
  function finish(side, line) {
    G.over = true;
    if (line) line.forEach((j) => { tiles[j].m.material.emissive = new THREE.Color('#ffd23f'); tiles[j].m.material.emissiveIntensity = 0.8; });
    const ps = players();
    if (side === null) { hud.innerHTML = '🤝 תיקו! עוד משחק?'; game.toast('🤝 תיקו!', 1800); }
    else if (G.vsMonkey && side === 1) { hud.innerHTML = '🐒 הקוף ניצח הפעם! נסו שוב'; mk.hop = 1.2; game.sfx.boop && game.sfx.boop(); }
    else {
      const k = G.vsMonkey ? ps.find((kk) => kk.player === G.startedBy) || ps[0] : ps.find((kk) => kk.player === side);
      hud.innerHTML = `🏆 ${k ? kidName(k) : ''} ${k && k.name === 'kid-gal' ? 'ניצח' : 'ניצחה'}! +3 צדפים`;
      if (k) { game.spend(k.player, -3); o.cheer && o.cheer(k); }
      game.sfx.party();
    }
    hud.classList.add('on'); G.hudT = 4;
    setTimeout(reset, 3600);
  }
  function reset() {
    G.cells.fill(null); G.over = false; G.turn = 0;
    tiles.forEach((T0) => { if (T0.piece) { board.remove(T0.piece); T0.piece = null; } T0.m.material.emissiveIntensity = 0; });
    hud.classList.remove('on');
  }
  // the monkey's move: win if it can, block you if it must, otherwise the middle, a corner, anything (and now and then a silly move)
  function monkeyMove() {
    const free = G.cells.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
    const find = (side) => { for (const w of WINS) { const v = w.map((j) => G.cells[j]); if (v.filter((x) => x === side).length === 2 && v.includes(null)) return w[v.indexOf(null)]; } return -1; };
    let m = find(1);
    if (m < 0) m = find(0);
    if (m < 0 || Math.random() < 0.18) m = G.cells[4] === null && Math.random() < 0.7 ? 4 : free[Math.floor(Math.random() * free.length)];
    mk.hop = 0.6; place(m, 1);
  }
  tiles.forEach((T0, i) => game.addStation({
    pos: new THREE.Vector3(T0.x, 0, T0.z), r: TILE * 0.55, label: G.cells[i] === null ? 'לשים כאן' : '',
    ok: (k) => {
      if (G.over || G.cells[i] !== null || G.busy > 0 || k.player < 0) return false;
      const two = players().length >= 2;
      if (two) return k.player === G.turn;
      return G.turn === 0;
    },
    act: (k) => {
      const two = players().length >= 2;
      if (G.cells.every((c) => c === null)) { G.vsMonkey = !two; G.startedBy = k.player; }
      place(i, two ? k.player : 0);
    },
  }));
  let wasNear = false;

  function update(dt, t) {
    anim.forEach((f) => f(dt, t));
    for (const T0 of tiles) if (T0.piece && T0.piece.userData.grow < 1) { T0.piece.userData.grow = Math.min(1, T0.piece.userData.grow + dt * 4); const g = T0.piece.userData.grow; T0.piece.scale.setScalar(Math.max(0.01, g * (1 + Math.sin(g * Math.PI) * 0.25))); }
    if (G.busy > 0) { G.busy -= dt; if (G.busy <= 0 && G.vsMonkey && G.turn === 1 && !G.over) monkeyMove(); }
    const near = players().some((k) => Math.hypot(k.holder.position.x - B.x, k.holder.position.z - B.z) < 6);
    if (near && !wasNear && !G.over) showHud();
    if (!near && !G.over && G.hudT <= 0) hud.classList.remove('on');
    G.hudT -= dt;
    wasNear = near;
  }
  return { update, zipUpdate, center: V, buffalo: () => buf.h };
}
