// Chapter 2, "Grandpa and the river". In the village Chiko's monkey gang has stolen every hat and climbed the tower,
// and Buba the water buffalo sits on the bridge to the market and won't budge without his. Naggi the water dragon hints
// in rhyme that monkeys love bananas; Toka the gecko trades bananas only for a mango, weighed on her scale; the mango
// hangs high in the banyan and only Or can climb for it. The hats rain down, each goes back to its owner, Buba gets up
// and the road to the market opens. Up the river Grandpa sits in the fisherman's hut without his glasses: they are under
// Sir Varan, a lazy monitor lizard who only moves for better shade (a leaf umbrella). Grandpa gives a fishing rod and a
// jar; at the dark firefly tree only Shai can see the hiding fireflies, and the queen's song lights the tree again.
import * as THREE from 'three';

const CSS = `
  .mg .scale { position: relative; width: 70vh; height: 30vh; margin: 1vh auto; }
  .mg .scale .post { position: absolute; left: 50%; bottom: 0; width: 2vh; height: 20vh; margin-left: -1vh; background: #8a5a2b; border-radius: 1vh; }
  .mg .scale .beam { position: absolute; left: 5vh; right: 5vh; top: 8vh; height: 1.6vh; background: #b07a3a; border-radius: 1vh; transition: transform .45s cubic-bezier(.3,1.4,.6,1); transform-origin: 50% 50%; }
  .mg .scale .pan { position: absolute; top: 1vh; width: 22vh; height: 10vh; display: flex; flex-wrap: wrap-reverse; justify-content: center; align-content: flex-start; font-size: 4.2vh; line-height: 4.4vh; }
  .mg .scale .pan.l { right: -6vh; } .mg .scale .pan.r { left: -6vh; }
  .mg .scale .pan::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1vh; height: 1.2vh; border-radius: 0 0 2vh 2vh; background: #d9a35c; }
  .mg .row { display: flex; gap: 1.6vh; justify-content: center; margin: 1vh 0 2vh; }
  .mg .card { width: 13vh; height: 15vh; border-radius: 2vh; background: #fff; border: .5vh solid #ddd; display: grid; place-items: center; font-size: 7vh; position: relative; cursor: pointer; transition: transform .2s, opacity .3s; }
  .mg .card small { position: absolute; bottom: .4vh; left: .4vh; font-size: 4.6vh; } .mg .card.sel { border-color: #ffb020; transform: translateY(-1.4vh); box-shadow: 0 1vh 2vh rgba(0,0,0,.2); }
  .mg .card.gone { opacity: 0; pointer-events: none; } .mg .shake { animation: shk .35s; }
  @keyframes shk { 25% { transform: translateX(-1.2vh); } 75% { transform: translateX(1.2vh); } }
  .mg .who { display: flex; align-items: center; justify-content: center; gap: 1.6vh; font: 600 3vh Rubik; color: #3a2e44; margin-bottom: 1vh; }
  .mg .who b { font-size: 7vh; } .mg .who i { font-style: normal; font-size: 6vh; }
  .mg svg { display: block; margin: 0 auto 1vh; border-radius: 2vh; }
  .mg .tree { display: grid; grid-template-columns: repeat(2, 14vh); gap: 2vh; justify-content: center; margin: 2vh auto; }
  .mg .br { height: 11vh; border-radius: 3vh 3vh 6vh 6vh; display: grid; place-items: center; font: 800 4.4vh Arial; color: #fff; text-shadow: 0 .3vh .6vh rgba(0,0,0,.35); opacity: .45; transition: opacity .15s, transform .15s; cursor: pointer; position: relative; }
  .mg .br::after { content: '🌿'; position: absolute; top: -1.6vh; right: -1vh; font-size: 3.6vh; }
  .mg .br.on { opacity: 1; transform: scale(1.12); box-shadow: 0 0 5vh var(--g), 0 0 1.4vh #fff8c0 inset; }
  .mg .br.on::before { content: '✨'; position: absolute; top: -3vh; left: 50%; transform: translateX(-50%); font-size: 4vh; }
`;

export function initChapter2(o) {
  const { scene, quest, game, input, kids, joined, heightAt, gltf, play, rumble, V, spots, ROAD2, RIVER, barriers, village, menu, ch1 } = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const Q = quest, F = (f) => Q.flag(f);
  const on = () => F('boat_fixed');
  const active = () => kids.filter((k) => k.player >= 0 && joined[k.player]);
  const lead = () => active()[0];
  const kidOf = (k) => k.name.slice(4);
  const kidName = (k) => ({ gal: 'גל', or: 'אור', shai: 'שי' })[kidOf(k)];
  const kb = () => input.mode === 'kbm';
  const btn = (b) => (kb() ? { a: 'רווח', b: 'Q', x: 'E', y: 'R' }[b] : b.toUpperCase());

  // ---------- items ----------
  [['mango', '🥭', 'מנגו'], ['bananas', '🍌', 'בננות'], ['bubahat', '👒', 'הכובע של בובה'], ['leafbig', '🍃', 'עלה בננה ענק'], ['bamboo', '🎋', 'מקל במבוק'],
    ['umbrella', '☂️', 'מטריית עלה'], ['glasses', '👓', 'המשקפיים של סבא'], ['rod', '🎣', 'חכה'], ['jar', '🫙', 'צנצנת ריקה'], ['holeleaf', '🌿', 'עלה מנוקב'],
    ['ffjar', '🏮', 'צנצנת גחליליות'], ['spark2', '✨', 'ניצוץ הגחליליות']].forEach(([id, ic, n]) => Q.item(id, ic, n));
  Q.combo = Q.combo || [];
  Q.combo.push({ a: 'leafbig', b: 'bamboo', out: 'umbrella', say: '🍃 + 🎋 = ☂️ מטריית עלה!' });
  Q.combo.push({ a: 'jar', b: 'holeleaf', out: 'ffjar', say: '🫙 + 🌿 = 🏮 צנצנת לגחליליות, עם חורי אוויר!' });

  // ---------- who speaks ----------
  const NARR = { who: 'island', name: 'קול האי', icon: '✨', color: '#c79a2e' };
  const CHIKO = { who: 'chiko', name: "צ'יקו והקופים", icon: '🐒', color: '#c0702c' };
  const BUBA = { who: 'buba', name: 'בובה התאו', icon: '🐃', color: '#6b5a4a' };
  const NAGGI = { who: 'naggi', name: 'נגי, דרקון המים', icon: '🐉', color: '#2aa6a0' };
  const TOKA = { who: 'toka', name: 'טוקה השממית', icon: '🦎', color: '#6cbf2a' };
  const GRANDPA = { who: 'grandpa', name: 'סבא', icon: '👴', color: '#7a5a2e' };
  const VARAN = { who: 'varan', name: 'סר ורן', icon: '🦎', color: '#4f7a3a' };
  const QUEEN = { who: 'queen', name: 'המלכה ניצוצה', icon: '👑', color: '#e0b020' };
  const DAD = { who: 'dad', name: 'אבא', icon: '📞', face: 'assets/face-dad.jpg', color: '#3d6fd8' };

  // ---------- small helpers ----------
  function emojiSprite(e, size = 1) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.font = '100px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 72);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    sp.scale.setScalar(size); return sp;
  }
  function halo(color, size) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.setScalar(size); return sp;
  }
  function nameTag(text, color) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.font = '700 84px Rubik, Arial, "Apple Color Emoji"'; const w = Math.min(500, g.measureText(text).width + 90);
    g.fillStyle = 'rgba(255,250,240,.95)'; g.beginPath(); g.roundRect((512 - w) / 2, 18, w, 124, 62); g.fill();
    g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#2b2233'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(text, 256, 84);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
    sp.material.opacity = 0.92; sp.scale.set(2.2, 0.69, 1); sp.renderOrder = 5; return sp;
  }
  // a model scaled to a size (height, or length along its longest side) with its feet on y = 0
  const cache = {};
  function loadModel(file, size, by = 'height') {
    cache[file] = cache[file] || new Promise((res) => gltf.load(`assets/models/${file}.glb`, (g) => res(g.scene), undefined, () => res(null)));
    return cache[file].then((src) => {
      if (!src) return null;
      const m = src.clone(true); m.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
      const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3());
      const k = size / (by === 'height' ? s.y : Math.max(s.x, s.z)); m.scale.setScalar(k);
      const c = b.getCenter(new THREE.Vector3()); m.position.set(-c.x * k, -b.min.y * k, -c.z * k);
      const g = new THREE.Group(); g.add(m); return g;
    });
  }
  const anims = [];
  const pickups = [];
  function pickup(id, x, z, { y = null, when = () => true, size = 0.9, onTake } = {}) {
    const g = new THREE.Group(); const sp = emojiSprite(Q.ITEMS[id].icon, size * 1.25); const h = halo('rgba(255,230,140,.9)', size * 1.8);
    h.material.opacity = 0.35; sp.renderOrder = 6; g.add(h, sp);
    g.position.set(x, (y ?? heightAt(x, z)) + 0.7, z); g.visible = false; scene.add(g);
    const P = { id, g, sp, when, onTake, y0: g.position.y }; pickups.push(P); return P;
  }
  function overlay(color, html) {
    const el = document.createElement('div'); el.className = 'mg'; el.style.setProperty('--c', color); el.innerHTML = `<div class="box">${html}</div>`;
    document.body.appendChild(el); document.body.classList.add('talking'); return el;
  }
  let MG = null;
  const closeMG = (el) => { el.remove(); document.body.classList.remove('talking'); MG = null; };
  // left/right on a row of choices: stick, d-pad or arrows, with a little repeat delay
  function stepper(k) {
    let held = 0;
    return (dt) => {
      const s = input.players[k.player]; if (!s) return 0;
      const lr = (s.left || s.move.x < -0.5 ? 1 : 0) - (s.right || s.move.x > 0.5 ? 1 : 0); // RTL: left on screen is "next"
      if (!lr) { held = 0; return 0; }
      held -= dt; if (held > 0) return 0; held = 0.22; return lr;
    };
  }
  // a tiny synth for the tree's song
  let actx = null;
  function tone(f, d = 0.35) {
    if (localStorage.getItem('magic-bay-muted') === '1') return;
    try { actx = actx || new AudioContext(); const t = actx.currentTime, os = actx.createOscillator(), g = actx.createGain();
      os.type = 'triangle'; os.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      os.connect(g).connect(actx.destination); os.start(t); os.stop(t + d + 0.05); } catch (e) { /* no audio */ }
  }

  // ---------- places ----------
  const at = (ang, r) => ({ x: V.x + Math.sin(ang) * r, z: V.z + Math.cos(ang) * r });
  const STALL = at(-1.0, 8.4), SQUARE = at(0.3, 4.5), TOWER = spots.tower, TREE = spots.tree;
  // the bridge on the road to the market, where Buba sits
  const [r0, r1] = [ROAD2[1], ROAD2[2]];
  const RD = { x: r1[0] - r0[0], z: r1[1] - r0[1] }; { const L = Math.hypot(RD.x, RD.z); RD.x /= L; RD.z /= L; }
  const BRIDGE = { x: r0[0] + RD.x * 9, z: r0[1] + RD.z * 9 };
  const NRM = { x: -RD.z, z: RD.x };
  barriers.push({ ax: BRIDGE.x - NRM.x * 80, az: BRIDGE.z - NRM.z * 80, bx: BRIDGE.x + NRM.x * 80, bz: BRIDGE.z + NRM.z * 80, w: 0.8, locked: () => !F('buba_up') });
  // spots along the river past the headland, the same way the mangrove region lays them out
  const west = [];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 5);
    for (let j = 0; j < n; j++) { const t = j / n, x = ax + (bx - ax) * t; if (x < -118) west.push({ x, z: az + (bz - az) * t, dx: (bx - ax) / L, dz: (bz - az) / L }); }
  }
  const bank = (t, side, off) => { const p = west[Math.floor(t * (west.length - 1))]; const x = p.x - p.dz * side * off, z = p.z + p.dx * side * off; return { x, z, y: heightAt(x, z), dx: p.dx, dz: p.dz }; };
  const HUT = bank(0.55, 1, 15), ROCK = bank(0.47, 1, 9.5), LEAF = bank(0.57, 1, 11), BAMBOO = bank(0.52, 1, 11.5);
  const last = RIVER[RIVER.length - 1], FTREE = { x: last[0] + 6, z: last[1] + 6 };
  FTREE.y = heightAt(FTREE.x, FTREE.z);
  const QUEEN_AT = { x: FTREE.x + 4, z: FTREE.z - 4 }, THORN = { x: FTREE.x + 9, z: FTREE.z + 2 };

  // ---------- 2A: the monkeys on the tower ----------
  const towerBase = heightAt(TOWER.x, TOWER.z);
  const monkeys = [];
  const HAT_ICONS = ['👒', '🎩', '🧢', '👒', '🎩'];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4, M = { a, h: null, hat: emojiSprite(HAT_ICONS[i], 0.8), nana: emojiSprite('🍌', 0.6), x: TOWER.x + Math.sin(a) * 1.3, z: TOWER.z + Math.cos(a) * 1.3 };
    M.y = towerBase + 7.4;
    loadModel('w2-monkey', 1.0).then((g) => { if (!g) return; M.h = g; g.position.set(M.x, M.y, M.z); g.rotation.y = a; scene.add(g); g.add(M.hat); M.hat.position.set(0, 1.15, 0); g.add(M.nana); M.nana.position.set(0.35, 0.7, 0.2); M.nana.visible = false; g.visible = false; });
    monkeys.push(M);
  }
  anims.push((dt, t) => monkeys.forEach((M, i) => {
    if (!M.h) return; M.h.visible = on();
    M.h.position.y = M.y + Math.abs(Math.sin(t * (F('bananas_given') ? 3 : 5) + i)) * 0.25; M.h.rotation.y = M.a + Math.sin(t * 1.3 + i) * 0.5;
    M.hat.visible = !F('bananas_given'); M.nana.visible = F('bananas_given');
  }));
  Q.addNPC({ ...CHIKO, pos: new THREE.Vector3(TOWER.x, 0, TOWER.z), r: 7, priority: true,
    ok: () => on() && !F('bananas_given'),
    label: () => (Q.has('bananas') ? '🍌 לזרוק לקופים בננות' : "🐒 לדבר עם צ'יקו והקופים"),
    talk: () => (Q.has('bananas') ? [
      { text: 'בננות! איזה ריח! קחו, קחו את הכובעים! כולם!', voice: 'q2_ch2' },
      { take: 'bananas' }, { set: 'bananas_given' }, { shells: 3 }, { run: () => rainHats() },
    ] : [{ text: 'כובעים! יש לנו כובעים! הם שלנו עכשיו! רוצים אותם? אנחנו רוצים בננות! הרבה בננות!', voice: 'q2_ch1' }, { set: 'chiko' }]) });

  // the hats fly from the tower down to a pile in the square
  const pile = new THREE.Group(); pile.position.set(SQUARE.x, V.h, SQUARE.z); scene.add(pile);
  const pileHats = HAT_ICONS.map((e, i) => { const s = emojiSprite(e, 0.9); s.position.set(Math.cos(i * 1.3) * 0.7, 0.45 + (i % 2) * 0.35, Math.sin(i * 1.3) * 0.7); pile.add(s); return s; });
  anims.push(() => { pile.visible = F('bananas_given') && !F('hats_done'); });
  function rainHats() {
    game.sfx.party && game.sfx.party();
    HAT_ICONS.forEach((e, i) => {
      const s = emojiSprite(e, 0.9), a = new THREE.Vector3(TOWER.x, towerBase + 8, TOWER.z), b = new THREE.Vector3(SQUARE.x, V.h + 0.6, SQUARE.z); s.position.copy(a); scene.add(s);
      let u = -i * 0.15; anims.push(function f(dt) { if (u >= 1) return; u = Math.min(1, u + dt * 0.7); if (u < 0) return; s.position.lerpVectors(a, b, u); s.position.y += Math.sin(u * Math.PI) * 6; s.material.rotation = u * 8; if (u >= 1) scene.remove(s); });
    });
  }

  // ---------- Naggi, the water dragon in the fountain, speaks in rhymes ----------
  loadModel('w2-naga', 1.6, 'length').then((g) => { if (!g) return; g.position.set(V.x, V.h + 2.2, V.z); scene.add(g); anims.push((dt, t) => { g.visible = on(); g.rotation.y = t * 0.4; g.position.y = V.h + 2.2 + Math.sin(t * 1.4) * 0.15; }); });
  Q.addNPC({ ...NAGGI, pos: new THREE.Vector3(V.x, 0, V.z), r: 5, priority: true,
    ok: () => on() && F('chiko') && !F('bananas_given'), label: '🐉 לשאול את נגי, דרקון המים',
    talk: [{ text: 'קוף אוהב מה שצהוב ומתעקם. בשבילו יחזיר כל כובע, בלי להתנגד ובלי להתחכם.', voice: 'q2_ng1' }, { set: 'naggi' }] });

  // ---------- Toka the gecko at the fruit stall, and her scale (P2.1) ----------
  const tokaFx = { g: null };
  loadModel('npc-toka', 1.15).then((g) => { if (!g) return; tokaFx.g = g; g.position.set(STALL.x, V.h, STALL.z); g.rotation.y = Math.atan2(V.x - STALL.x, V.z - STALL.z); scene.add(g); });
  anims.push((dt, t) => {
    const g = tokaFx.g; if (!g) return;
    const talking = document.querySelector('.talk.on .n')?.textContent === TOKA.name;
    g.position.y = V.h + Math.abs(Math.sin(t * (talking ? 9 : 2.2))) * (talking ? 0.12 : 0.04);
    g.rotation.z = Math.sin(t * 1.7) * 0.05;
  });
  Q.addNPC({ ...TOKA, pos: new THREE.Vector3(STALL.x, 0, STALL.z), r: 3.8, priority: true,
    ok: () => on() && F('chiko') && !F('bananas_given') && !Q.has('bananas'),
    label: () => (Q.has('mango') ? '⚖️ לשקול את המנגו אצל טוקה' : '🦎 לדבר עם טוקה'),
    talk: () => (Q.has('mango') ? [
      { text: 'טוקה! אני נותנת רק כמה ששוקל. שימו בננות על המאזניים עד שהן מתאזנות.', voice: 'q2_tk2' },
      { then: (c) => scaleGame(c.k, () => Q.talk(c.k, TOKA, [{ text: 'מושלם! עסקה זו עסקה. טוקה!', voice: 'q2_tk3' }, { take: 'mango' }, { give: 'bananas' }, { shells: 3 }])) },
    ] : [{ text: 'טוקה! בננות? בשמחה. אבל רק תמורת מנגו. טוקה!', voice: 'q2_tk1' }, { set: 'toka' }]) });
  function scaleGame(k, win) {
    const kid = kidOf(k);
    if (kid === 'shai') {
      // which is heavier? point at the big one
      const opts = Math.random() < 0.5 ? [['🥭', 'מנגו', 3], ['🍒', 'דובדבן', 1]] : [['🍒', 'דובדבן', 1], ['🥭', 'מנגו', 3]];
      const el = overlay('#6cbf2a', `<h3>⚖️ מה יותר כבד?</h3><p>שי, תצביעי על מה שיותר כבד</p><div class="row">${opts.map((o2, i) => `<div class="card" data-i="${i}">${o2[0]}<small></small></div>`).join('')}</div><div class="keys">${kb() ? 'חצים לבחור · רווח לבחור' : 'מקל לבחור · A לבחור'}</div>`);
      const cards = [...el.querySelectorAll('.card')]; let sel = 0; const step = stepper(k);
      const draw = () => cards.forEach((c, i) => c.classList.toggle('sel', i === sel)); draw();
      const pick = (i) => { if (opts[i][2] === 3) { game.sfx.right(); setTimeout(() => { closeMG(el); win(); }, 700); } else { game.sfx.boop(); cards[i].classList.add('shake'); setTimeout(() => cards[i].classList.remove('shake'), 400); } };
      el.addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) pick(+c.dataset.i); });
      MG = { k, tick(dt) { const d = step(dt); if (d) { sel = Math.max(0, Math.min(1, sel + d)); draw(); } const s = input.players[k.player]; if (s && (s.aPressed || s.xPressed)) pick(sel); } };
      return;
    }
    // Or: two mangoes on the left pan, add bananas until it balances (a mango weighs as much as 3 bananas).
    // Gal: two and a half mangoes, half bananas allowed, and the scale only shows its answer when he weighs.
    const mangos = kid === 'gal' ? 2.5 : 2, need = mangos * 3, live = kid !== 'gal';
    const el = overlay('#6cbf2a', `<h3>⚖️ המאזניים של טוקה</h3><p>מנגו אחד שוקל כמו 3 בננות. ${kid === 'gal' ? 'על הכף שני מנגו וחצי. כמה בננות צריך?' : 'על הכף שני מנגו. כמה בננות צריך?'}</p>
      <div class="scale"><div class="post"></div><div class="beam"><div class="pan l"></div><div class="pan r"></div></div></div>
      <p class="cnt" style="font:700 3.4vh Rubik;color:#3a2e44">0 בננות</p>
      <div class="keys">${btn('a')} עוד בננה · ${btn('b')} להוריד${kid === 'gal' ? ` · ${btn('x')} חצי בננה · ${btn('y')} לשקול!` : ''}</div>`);
    const beam = el.querySelector('.beam'), L = el.querySelector('.pan.l'), R = el.querySelector('.pan.r'), cnt = el.querySelector('.cnt');
    L.innerHTML = '🥭🥭' + (mangos % 1 ? '<span style="clip-path:inset(0 50% 0 0);display:inline-block">🥭</span>' : '');
    const bn = []; let done = false;
    const total = () => bn.reduce((a, b) => a + b, 0);
    function draw(show) {
      R.innerHTML = bn.map((b) => (b === 1 ? '🍌' : '<span style="clip-path:inset(0 50% 0 0);display:inline-block">🍌</span>')).join('');
      const n = total(); cnt.textContent = `${n % 1 ? `${Math.floor(n)} וחצי` : n} בננות`;
      const tilt = show ? Math.max(-14, Math.min(14, (need - n) * 4)) : 0; beam.style.transform = `rotate(${tilt}deg)`;
    }
    function check(show) {
      draw(show); if (!show || done) return;
      if (Math.abs(total() - need) < 1e-6) { done = true; game.sfx.right(); setTimeout(() => { closeMG(el); win(); }, 1200); }
      else if (!live) { game.sfx.boop(); cnt.textContent += total() < need ? ' · עוד חסר!' : ' · יותר מדי!'; }
    }
    draw(live);
    MG = { k, tick() {
      const s = input.players[k.player]; if (!s || done) return;
      if (s.aPressed) { bn.push(1); check(live); }
      if (s.bPressed && bn.length) { bn.pop(); check(live); }
      if (kid === 'gal' && s.xPressed) { bn.push(0.5); check(false); }
      if (kid === 'gal' && s.yPressed) check(true);
    } };
  }

  // ---------- the mango high in the banyan: only Or climbs well enough ----------
  const MANGO_HANG = { x: TREE.x + 1.5, z: TREE.z + 1.5 };
  const hanging = emojiSprite('🥭', 1); hanging.position.set(MANGO_HANG.x, heightAt(MANGO_HANG.x, MANGO_HANG.z) + 6, MANGO_HANG.z); scene.add(hanging);
  anims.push((dt, t) => { hanging.visible = on() && F('toka') && !F('mango_down'); hanging.position.x = MANGO_HANG.x + Math.sin(t * 1.2) * 0.1; });
  const mangoDrop = pickup('mango', MANGO_HANG.x + 1.2, MANGO_HANG.z + 1.2, { when: () => F('mango_down') && !F('mango_taken'), onTake: () => Q.set('mango_taken') });
  Q.addNPC({ who: 'mangotree', name: 'העץ הגדול', icon: '🌳', pos: new THREE.Vector3(MANGO_HANG.x, 0, MANGO_HANG.z), r: 5, priority: true,
    ok: () => on() && F('toka') && !F('mango_down'),
    label: (c) => (c.kid === 'or' ? '🧗 לטפס ולקטוף את המנגו' : '🥭 המנגו גבוה מדי'),
    talk: (c) => (c.kid === 'or' ? [
      { who: 'island', text: 'אור מטפסת כמו קוף, והמנגו נופל לחול!', voice: 'q2_n3' },
      { run: (cx) => { play(cx.k, 'cheer', 0.2); Q.set('mango_down'); game.sfx.catch(); } },
    ] : [
      { who: 'island', text: 'המנגו תלוי גבוה בעץ. מי במשפחה הכי טובה בטיפוס?', voice: 'q2_n2' },
      { run: () => game.toast(`🧗 אור מטפסת הכי טוב!<small>${kb() ? 'Tab' : 'LB / RB'} מחליף לאור</small>`, 3600) },
    ]) });

  // ---------- P2.2 whose hat is it? ----------
  const HATS = {
    buba: { e: '👒', b: '🕳️', c: '#e9c46a' }, gma: { e: '👒', b: '🌸', c: '#ff8fb1' }, fish: { e: '🧢', b: '🐟', c: '#5aa9e6' },
    red: { e: '🎩', b: '🪶', c: '#e63946' }, blue: { e: '🎩', b: '🪶', c: '#3a6ff0' },
  };
  const OWNERS = {
    buba: { icon: '🐃', name: 'בובה התאו', clue: 'בכובע שלי יש חורים לקרניים', pic: '🕳️' },
    gma: { icon: '👵', name: 'הסבתא בחלון', clue: 'הכובע שלי פרחוני וקטן', pic: '🌸' },
    fish: { icon: '🎣', name: 'הדייג מהרציף', clue: 'הכובע שלי מריח מדגים', pic: '🐟' },
    red: { icon: '👩‍🏫', name: 'המורה של הכפר', clue: 'הכובע שלי אדום, עם נוצה', galClue: 'הכובע שלי לא כחול, ויש לו נוצה', pic: '🟥' },
    blue: { icon: '📮', name: 'הדוור הזמני', clue: 'הכובע שלי כחול, עם נוצה', galClue: 'גם לכובע שלי יש נוצה, אבל הוא לא אדום', pic: '🟦' },
  };
  Q.addNPC({ who: 'hats', name: 'ערימת הכובעים', icon: '🎩', pos: new THREE.Vector3(SQUARE.x, 0, SQUARE.z), r: 4, priority: true,
    ok: () => F('bananas_given') && !F('hats_done'), label: '🎩 להחזיר כל כובע לבעליו',
    talk: [{ then: (c) => hatGame(c.k, () => Q.talk(c.k, NARR, [
      { who: 'island', text: 'כל כובע חזר לבעליו. כובע הקוסם וזר הפרחים נשארו אצלכם, והם מחכים בארון הבגדים.', voice: 'q2_n4' },
      { set: 'hats_done' }, { give: 'bubahat' }, { shells: 4 },
      { run: () => { const m = menu && menu(); if (m && m.grant) { m.grant('hat:wizard'); m.grant('hat:flowers'); } } },
    ])) }] });
  function hatGame(k, win) {
    const kid = kidOf(k);
    const ids = kid === 'gal' ? ['buba', 'gma', 'fish', 'red', 'blue'] : kid === 'or' ? ['buba', 'gma', 'fish', 'red'] : ['buba', 'gma', 'fish'];
    const order = ids.slice().sort(() => Math.random() - 0.5), cardsOrder = ids.slice().sort(() => Math.random() - 0.5);
    const el = overlay('#c0702c', `<h3>🎩 של מי הכובע?</h3><div class="who"></div><div class="row">${cardsOrder.map((h, i) => `<div class="card" data-i="${i}" style="border-color:${HATS[h].c}">${HATS[h].e}<small>${HATS[h].b}</small></div>`).join('')}</div><div class="keys">${kb() ? 'חצים לבחור · רווח לתת' : 'מקל לבחור · A לתת'}</div>`);
    const who = el.querySelector('.who'), cards = [...el.querySelectorAll('.card')];
    let cur = 0, sel = 0; const step = stepper(k); const gone = new Set();
    function show() {
      const O = OWNERS[order[cur]]; const clue = kid === 'gal' && O.galClue ? O.galClue : O.clue;
      who.innerHTML = `<b>${O.icon}</b><div><div style="font-weight:800">${O.name}</div><div>"${clue}"</div></div>${kid === 'shai' ? `<i>${O.pic}</i>` : ''}`;
      draw();
    }
    const draw = () => cards.forEach((c, i) => c.classList.toggle('sel', i === sel));
    function give(i) {
      if (gone.has(i)) return;
      if (cardsOrder[i] === order[cur]) {
        game.sfx.right(); gone.add(i); cards[i].classList.add('gone'); cur++;
        if (cur >= order.length) { setTimeout(() => { closeMG(el); win(); }, 700); return; }
        while (gone.has(sel)) sel = (sel + 1) % cards.length; show();
      } else { game.sfx.boop(); cards[i].classList.add('shake'); setTimeout(() => cards[i].classList.remove('shake'), 400); }
    }
    el.addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) give(+c.dataset.i); });
    show();
    MG = { k, tick(dt) {
      const d = step(dt); if (d) { let n = sel; do { n = (n + d + cards.length) % cards.length; } while (gone.has(n) && n !== sel); sel = n; draw(); }
      const s = input.players[k.player]; if (s && (s.aPressed || s.xPressed)) give(sel);
    } };
  }

  // ---------- Buba the water buffalo on the bridge ----------
  const buba = { g: null, leave: 0 };
  const bubaY = heightAt(BRIDGE.x, BRIDGE.z);
  // a little plank bridge with rails, so the spot reads as a crossing
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#9a6b3c', roughness: 0.85 }), grp = new THREE.Group();
    for (let i = -4; i <= 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 0.8), wood); p.position.set(0, 0.08, i * 0.85); p.receiveShadow = true; grp.add(p); }
    for (const s of [-2.6, 2.6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 7.8), wood); r.position.set(s, 0.95, 0); grp.add(r); for (let i = -3; i <= 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), wood); p.position.set(s, 0.5, i * 1.25); grp.add(p); } }
    grp.position.set(BRIDGE.x, bubaY, BRIDGE.z); grp.rotation.y = Math.atan2(RD.x, RD.z); scene.add(grp);
  }
  loadModel('w2-buffalo', 3, 'length').then((g) => { if (!g) return; buba.g = g; g.position.set(BRIDGE.x, bubaY + 0.15, BRIDGE.z); g.rotation.y = Math.atan2(NRM.x, NRM.z); scene.add(g); });
  const bubaTag = nameTag('🐃 בובה', '#6b5a4a'); bubaTag.position.set(BRIDGE.x, bubaY + 3, BRIDGE.z); scene.add(bubaTag);
  anims.push((dt, t) => {
    const g = buba.g; const vb = village && village.buffalo && village.buffalo();
    if (vb) vb.visible = F('buba_up');
    bubaTag.visible = on() && !F('buba_up');
    if (!g) return;
    if (F('buba_up') && buba.leave <= 0) { g.visible = false; return; }
    g.visible = true;
    if (buba.leave > 0) { // up, and off along the road back to the village
      buba.leave -= dt; const u = 1 - buba.leave / 5;
      g.position.set(BRIDGE.x - RD.x * u * 14, bubaY + 0.15 + Math.abs(Math.sin(t * 4)) * 0.06, BRIDGE.z - RD.z * u * 14); g.rotation.y = Math.atan2(-RD.x, -RD.z);
      g.scale.y = 1; if (buba.leave <= 0) g.visible = false; return;
    }
    g.scale.y = 0.82 + Math.sin(t * 0.8) * 0.02; // lying down, breathing slowly
  });
  Q.addNPC({ ...BUBA, pos: new THREE.Vector3(BRIDGE.x, 0, BRIDGE.z), r: 6, priority: true,
    ok: () => on() && !F('buba_up'),
    label: () => (Q.has('bubahat') ? '👒 להחזיר לבובה את הכובע' : '🐃 לדבר עם בובה'),
    talk: () => (Q.has('bubahat') ? [
      { text: 'אה, זה הרבה יותר טוב. מוווו. כלומר, תודה. ילדה קטנה, רוצה לרכוב עליי? בואי, הגשר לשוק פתוח.', voice: 'q2_bu2' },
      { take: 'bubahat' }, { set: 'buba_up' }, { shells: 3 }, { run: () => { buba.leave = 5; game.sfx.light(); game.toast('🌉 הגשר לשוק הלילה פתוח!', 3200); } },
    ] : [{ text: 'מוווו. בלי הכובע שלי השמש שורפת לי בין הקרניים. אני לא קם עד שהוא חוזר.', voice: 'q2_bu1' }, { set: 'buba_met' }]) });

  // ---------- 2B: Grandpa at the fisherman's hut ----------
  {
    const tag = nameTag('🎣 סבא', '#7a5a2e'); tag.position.set(HUT.x, HUT.y + 6.4, HUT.z); scene.add(tag);
    // his fishing line from the deck down into the river, with a bobbing float
    const from = new THREE.Vector3(HUT.x + HUT.dz * 5.5, HUT.y + 2.6, HUT.z - HUT.dx * 5.5), to = new THREE.Vector3(HUT.x + HUT.dz * 10, 0.05, HUT.z - HUT.dx * 10);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 3.4), new THREE.MeshStandardMaterial({ color: '#5b3a1e' }));
    rod.position.copy(from).add(new THREE.Vector3(HUT.dz, 0.8, -HUT.dx)); rod.lookAt(to); rod.rotateX(Math.PI / 2); scene.add(rod);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from.clone().add(new THREE.Vector3(HUT.dz * 1.6, 1.5, -HUT.dx * 1.6)), to]), new THREE.LineBasicMaterial({ color: '#eeeeee' })); scene.add(line);
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff4d4d', emissive: '#661111' })); bob.position.copy(to); scene.add(bob);
    anims.push((dt, t) => { const v = on(); tag.visible = v; rod.visible = line.visible = bob.visible = v; bob.position.y = 0.05 + Math.sin(t * 2.4) * 0.05; tag.position.y = HUT.y + 6.4 + Math.sin(t * 2) * 0.06; });
  }
  GRANDPA.pos = new THREE.Vector3(HUT.x, 0, HUT.z); GRANDPA.r = 9; GRANDPA.priority = true;
  GRANDPA.ok = () => on() && !F('gp_done');
  GRANDPA.label = () => (Q.has('glasses') ? '👓 להחזיר לסבא את המשקפיים' : '👴 לדבר עם סבא');
  GRANDPA.talk = () => (Q.has('glasses') ? [
    { text: 'אה! אתם גבוהים יותר ממה שזכרתי. חה חה. בואו לפה, חיבוק!', voice: 'q2_gp3' },
    { take: 'glasses' }, { set: 'gp_glasses' },
    { text: 'קחו את החכה הזאת, ואת הצנצנת. העץ הגדול בסוף הנהר כבה בסערה, והגחליליות ברחו. בלי האור שלהן אי אפשר לשוט בלילה.', voice: 'q2_gp4' },
    { give: 'rod' }, { give: 'jar' }, { shells: 4 },
    { text: 'אני נשאר לדוג ארוחה לחג. ואם תראו את סבתא, תגידו לה שאני בסדר. ושאני מתגעגע.', voice: 'q2_gp5' }, { set: 'gp_done' },
  ] : [
    { text: 'ילדים! אני שומע שאתם פה, אבל המשקפיים שלי נפלו, ומאז אני מדבר עם עמוד. חה חה.', voice: 'q2_gp1' },
    { text: 'ראיתי אותם בפעם האחרונה על הסלע בשמש, קצת במורד הנהר. משהו גדול וירוק שוכב שם.', voice: 'q2_gp2' }, { set: 'gp_met' },
  ]);
  Q.addNPC(GRANDPA);
  pickup('leafbig', LEAF.x, LEAF.z, { when: () => F('varan_met') && !Q.has('leafbig') && !F('umbrella_made') });
  pickup('bamboo', BAMBOO.x, BAMBOO.z, { when: () => F('varan_met') && !Q.has('bamboo') && !F('umbrella_made') });

  // ---------- Sir Varan on his sunny rock (P2.3) ----------
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 1), new THREE.MeshStandardMaterial({ color: '#9b9185', roughness: 0.95, flatShading: true }));
  rock.scale.set(1.4, 0.55, 1.1); rock.position.set(ROCK.x, ROCK.y + 0.3, ROCK.z); rock.castShadow = rock.receiveShadow = true; scene.add(rock);
  const varan = { g: null, bow: emojiSprite('🎀', 0.55), specs: emojiSprite('👓', 0.6), umb: null };
  loadModel('w3-lizard', 2.8, 'length').then((g) => {
    if (!g) return; varan.g = g; g.position.set(ROCK.x, ROCK.y + 1.1, ROCK.z); g.rotation.y = Math.atan2(ROCK.dx, ROCK.dz); scene.add(g);
    g.add(varan.bow); varan.bow.position.set(0, 0.55, 0.9);
  });
  varan.specs.position.set(ROCK.x + 0.6, ROCK.y + 1.05, ROCK.z + 0.3); scene.add(varan.specs);
  const vTag = nameTag('🦎 סר ורן', '#4f7a3a'); vTag.position.set(ROCK.x, ROCK.y + 3.3, ROCK.z); scene.add(vTag);
  anims.push((dt, t) => {
    const v = on(); vTag.visible = v && !F('glasses_got'); varan.specs.visible = v && !F('glasses_got'); rock.visible = true;
    if (varan.g) { varan.g.visible = v; varan.g.scale.y = 1 + Math.sin(t * 0.7) * 0.03; }
    if (F('glasses_got') && !varan.umb) { // the leaf umbrella planted beside the rock, its shade over Sir Varan
      const u = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3), new THREE.MeshStandardMaterial({ color: '#c9b37a' })); pole.position.y = 1.5;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 6, 0, Math.PI * 2, 0, 1.1), new THREE.MeshStandardMaterial({ color: '#3f9a3a', roughness: 0.7, side: THREE.DoubleSide })); leaf.position.y = 2.1;
      u.add(pole, leaf); u.position.set(ROCK.x - 0.8, ROCK.y, ROCK.z); u.rotation.z = 0.25; scene.add(u); varan.umb = u;
    }
  });
  Q.addNPC({ ...VARAN, pos: new THREE.Vector3(ROCK.x, 0, ROCK.z), r: 5.5, priority: true,
    ok: () => on() && !F('glasses_got'),
    label: () => (Q.has('umbrella') ? '☂️ לתת לסר ורן צל' : '🦎 לדבר עם סר ורן'),
    talk: () => (Q.has('umbrella') ? [{ then: (c) => shadeGame(c.k, () => Q.talk(c.k, VARAN, [
      { text: 'איזה צל נפלא. נדמה לי שמשהו מנצנץ מתחתיי. קחו, קחו, אני לא צריך אותו.', voice: 'q2_vr3' },
      { take: 'umbrella' }, { give: 'glasses' }, { set: 'glasses_got' }, { shells: 3 },
    ])) }] : [
      { text: 'סלחו לי, אני באמצע להשתזף. זה לוקח שעות.', voice: 'q2_vr1' },
      { text: 'משקפיים? אה, אני שוכב עליהם? זה המקום היחיד עם צל טוב באזור. תציעו לי צל טוב יותר, ואזוז בשמחה.', voice: 'q2_vr2' },
      { set: 'varan_met' },
      { who: 'island', text: 'עלה בננה ענק ומקל במבוק. אם מחברים אותם, יוצאת מטרייה.', voice: 'q2_n5' },
    ]) });
  // where does the umbrella go so its shadow falls on the rock? (shade falls on the side away from the sun)
  function shadeGame(k, win) {
    const kid = kidOf(k), N = 8, R = 105, C = { x: 300, y: 190 };
    const sunI = kid === 'gal' ? 6 : Math.floor(Math.random() * N); // gal: the sun is in the west, late afternoon
    const ang = (i) => (i / N) * Math.PI * 2; const P = (i, r) => ({ x: C.x + Math.cos(ang(i)) * r, y: C.y + Math.sin(ang(i)) * r });
    const sun = P(sunI, 168);
    const el = overlay('#4f7a3a', `<h3>☂️ צל לסר ורן</h3><p>${kid === 'gal' ? 'השמש במערב, אחר הצהריים. איפה לנעוץ את המטרייה כדי שהצל ייפול על הסלע?' : kid === 'or' ? 'הזיזי את המטרייה ותראי לאן הצל זז. מתי הוא נופל על הסלע?' : 'איפה הצל? תזיזי את המטרייה עד שהכתם הכהה על סר ורן'}</p>
      <svg width="600" height="380" viewBox="0 0 600 380" style="background:#e9d8a6"><rect x="0" y="320" width="600" height="60" fill="#7fc8d8"/>
      ${kid === 'gal' ? '<text x="40" y="40" font-size="26" font-family="Rubik" fill="#7a5a2e">מערב</text><text x="520" y="40" font-size="26" font-family="Rubik" fill="#7a5a2e">מזרח</text>' : ''}
      <text x="${sun.x}" y="${sun.y + 14}" font-size="46" text-anchor="middle">☀️</text>
      <ellipse class="sh" rx="62" ry="38" fill="rgba(40,40,60,.38)"/><ellipse cx="${C.x}" cy="${C.y}" rx="58" ry="34" fill="#9b9185"/><text x="${C.x}" y="${C.y + 14}" font-size="44" text-anchor="middle">🦎</text>
      ${Array.from({ length: N }, (_, i) => { const p = P(i, R); return `<circle class="slot" data-i="${i}" cx="${p.x}" cy="${p.y}" r="22" fill="rgba(255,255,255,.35)" stroke="#c9b37a" stroke-width="3" style="cursor:pointer"/>`; }).join('')}
      <text class="umb" font-size="54" text-anchor="middle">☂️</text></svg>
      <div class="keys">${kb() ? 'חצים להזיז' : 'מקל להזיז'} · ${btn('a')} ${kid === 'gal' ? 'לנעוץ' : 'לבחור'}</div>`);
    const sh = el.querySelector('.sh'), um = el.querySelector('.umb');
    let sel = (sunI + 4) % N, done = false; const step = stepper(k);
    function draw(showShade) {
      const p = P(sel, R); um.setAttribute('x', p.x); um.setAttribute('y', p.y + 18);
      const dx = p.x - sun.x, dy = p.y - sun.y, L = Math.hypot(dx, dy); const s = { x: p.x + dx / L * 105, y: p.y + dy / L * 105 };
      sh.setAttribute('cx', s.x); sh.setAttribute('cy', s.y); sh.style.opacity = showShade ? 1 : 0;
      return Math.hypot(s.x - C.x, s.y - C.y) < 45;
    }
    const live = kid !== 'gal';
    draw(live);
    function plant() {
      if (done) return; const ok = draw(true);
      if (ok) { done = true; game.sfx.right(); setTimeout(() => { closeMG(el); win(); }, 1100); }
      else { game.sfx.boop(); if (!live) setTimeout(() => draw(false), 1100); }
    }
    el.addEventListener('click', (e) => { const c = e.target.closest('.slot'); if (c) { sel = +c.dataset.i; draw(live); if (kid === 'shai' && draw(true)) plant(); } });
    MG = { k, tick(dt) {
      const d = step(dt); if (d) { sel = (sel + d + N) % N; const ok = draw(live); if (kid === 'shai' && ok) plant(); }
      const s = input.players[k.player]; if (s && (s.aPressed || s.xPressed)) plant();
    } };
  }

  // ---------- 2C: the dark firefly tree, its queen, and the hiding fireflies ----------
  const queenG = new THREE.Group(); queenG.position.set(QUEEN_AT.x, heightAt(QUEEN_AT.x, QUEEN_AT.z) + 2.2, QUEEN_AT.z); scene.add(queenG);
  const qHalo = halo('rgba(255,225,120,1)', 2.2), qBug = emojiSprite('✨', 0.7), qCrown = emojiSprite('👑', 0.42); qCrown.position.y = 0.38; queenG.add(qHalo, qBug, qCrown);
  const qTag = nameTag('👑 המלכה ניצוצה', '#e0b020'); qTag.position.y = 1.4; queenG.add(qTag);
  anims.push((dt, t) => { queenG.visible = on(); qHalo.material.opacity = (F('spark2') ? 0.9 : 0.35) + Math.sin(t * 3) * 0.1; queenG.position.y = heightAt(QUEEN_AT.x, QUEEN_AT.z) + 2.2 + Math.sin(t * 1.6) * 0.25; });
  // a thorny bush: Shai pricks small air holes in a leaf
  const thorn = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), new THREE.MeshStandardMaterial({ color: '#3d6b35', roughness: 0.9, flatShading: true }));
  thorn.position.set(THORN.x, heightAt(THORN.x, THORN.z) + 0.6, THORN.z); scene.add(thorn);
  const thornIc = emojiSprite('🌵', 0.8); thornIc.position.set(THORN.x, heightAt(THORN.x, THORN.z) + 1.9, THORN.z); scene.add(thornIc);
  anims.push(() => { thornIc.visible = on() && F('queen') && !Q.has('holeleaf') && !F('ffjar_made'); });
  Q.addNPC({ who: 'thorn', name: 'שיח קוצני', icon: '🌵', pos: new THREE.Vector3(THORN.x, 0, THORN.z), r: 3.5, priority: true,
    ok: () => on() && F('queen') && !Q.has('holeleaf') && !F('ffjar_made'),
    label: (c) => (c.kid === 'shai' ? '🌿 לנקב חורים בעלה' : '🌵 שיח קוצני'),
    talk: (c) => (c.kid === 'shai' ? [{ who: 'island', text: 'שי מנקבת חורים קטנים בעלה בעזרת קוץ. עכשיו לגחליליות יהיה אוויר בצנצנת.', voice: 'q2_n6' }, { give: 'holeleaf' }]
      : [{ who: 'island', text: 'הקוצים עדינים מאוד. צריך אצבעות קטנות במיוחד כדי לנקב בהם עלה בלי לקרוע.', voice: null }, { run: () => game.toast(`🌿 זה תפקיד של שי<small>${kb() ? 'Tab' : 'LB / RB'} מחליף לשי</small>`, 3200) }]) });
  // six hiding places around the tree, each with five fireflies; they only glow when Shai is close
  const HIDES = Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + 0.3, r = 7 + (i % 3) * 2.5, x = FTREE.x + Math.cos(a) * r, z = FTREE.z + Math.sin(a) * r; return { x, z, y: heightAt(x, z) + 0.6 + (i % 2) * 1.4, got: false }; });
  const caught = () => (Q.S.flags.ff_caught || 0);
  HIDES.forEach((H, i) => { H.got = i < caught(); H.g = new THREE.Group(); H.g.position.set(H.x, H.y, H.z); H.halo = halo('rgba(255,236,120,1)', 1.8); H.g.add(H.halo);
    for (let j = 0; j < 5; j++) { const d = halo('rgba(255,250,190,1)', 0.35); d.position.set(Math.cos(j * 1.3) * 0.45, Math.sin(j * 2.1) * 0.3, Math.sin(j * 1.3) * 0.45); H.g.add(d); }
    H.g.visible = false; scene.add(H.g); });
  const shai = () => kids.find((k) => k.name === 'kid-shai');
  function firefliesUpdate(dt, t) {
    const hunting = on() && F('queen') && !F('ff_all');
    const S = shai();
    for (const H of HIDES) {
      if (!hunting || H.got) { H.g.visible = false; continue; }
      const near = S && Math.hypot(S.holder.position.x - H.x, S.holder.position.z - H.z) < 9;
      H.g.visible = near; H.g.children.forEach((c, j) => { c.material.opacity = 0.5 + Math.sin(t * 5 + j) * 0.4; });
      if (!near || !Q.has('ffjar')) continue;
      for (const k of active()) if (Math.hypot(k.holder.position.x - H.x, k.holder.position.z - H.z) < 2) {
        H.got = true; Q.set('ff_caught', caught() + 1); game.sfx.catch(); rumble(k.player, 0.25, 80);
        game.toast(`✨ ${kidName(k)} ${k.name === 'kid-gal' ? 'תפס' : 'תפסה'} חמש גחליליות! (${caught() * 5} בצנצנת)`, 1800);
        if (caught() >= HIDES.length) { Q.set('ff_all'); setTimeout(() => countTalk(k), 1200); }
        break;
      }
    }
  }
  function countTalk(k) {
    const kid = kidOf(k);
    const q = kid === 'gal' ? { text: 'הן עפות בקבוצות של חמש. בצנצנת יש שלושים. כמה קבוצות תפסתם?', a: '6', o: ['5', '6', '7', '25'] }
      : kid === 'or' ? { text: 'בכל מחבוא היו חמש גחליליות, ותפסתם בשישה מחבואים. כמה גחליליות יש בצנצנת?', a: '30', o: ['11', '25', '30', '35'] }
        : { text: 'שי, כמה גחליליות את רואה פה? ✨ ✨ ✨', a: '3', o: ['2', '3', '4', '5'] };
    Q.talk(k, QUEEN, [
      { label: 'q' }, { text: q.text, voice: null, choices: q.o.map((x) => ({ text: x, go: x === q.a ? 'yes' : 'no' })) },
      { label: 'no' }, { text: 'כמעט. בואו נספור שוב יחד, לאט.', voice: null }, { goto: 'q' },
      { label: 'yes' }, { text: 'נכון! איזו חבורה חכמה.', voice: null }, { shells: 3 },
      { text: 'עכשיו תחזירו אותן לענפים, לפי השיר שלי. תקשיבו טוב לסדר.', voice: 'q2_q2' },
      { then: (c) => song(c.k, () => lightTree(c.k)) },
    ]);
  }
  Q.addNPC({ ...QUEEN, pos: new THREE.Vector3(QUEEN_AT.x, 0, QUEEN_AT.z), r: 7, priority: true,
    ok: () => on() && F('gp_done') && !F('spark2'),
    label: () => (F('ff_all') ? '🎶 לשיר עם המלכה את שיר העץ' : '👑 לדבר עם המלכה ניצוצה'),
    talk: () => (F('ff_all') ? [{ text: 'עכשיו תחזירו אותן לענפים, לפי השיר שלי. תקשיבו טוב לסדר.', voice: 'q2_q2' }, { then: (c) => song(c.k, () => lightTree(c.k)) }]
      : [{ text: 'האור שלי קטן, אבל ביחד אנחנו עץ. הילדים שלי התחבאו בסערה. רק מי שקטן מאוד יכול לראות אותם, וצריך משהו לאסוף אותם בו.', voice: 'q2_q1' }, { set: 'queen' }]) });
  // P2.6 the tree's song: repeat the order in which the branches light up
  function song(k, win) {
    const kid = kidOf(k), n = kid === 'gal' ? 6 : kid === 'or' ? 4 : 2;
    const B = [['a', '#2fb24a', 523], ['b', '#e63946', 659], ['x', '#3a6ff0', 784], ['y', '#f2b705', 1047]];
    const pool = kid === 'shai' ? [0, 3] : [0, 1, 2, 3];
    const seq = Array.from({ length: n }, () => pool[Math.floor(Math.random() * pool.length)]);
    const el = overlay('#e0b020', `<h3>🎶 השיר של העץ</h3><p class="msg">תקשיבו לסדר שבו הענפים נדלקים</p><div class="tree">${[2, 3, 0, 1].map((i) => `<div class="br" data-i="${i}" style="background:${B[i][1]};--g:${B[i][1]}">${btn(B[i][0])}</div>`).join('')}</div><div class="keys">${kb() ? 'רווח · Q · E · R, או ללחוץ על הענף' : 'A · B · X · Y, או ללחוץ על הענף'}</div>`);
    el.dataset.seq = seq.join('');
    const brs = {}; el.querySelectorAll('.br').forEach((d) => { brs[d.dataset.i] = d; }); const msg = el.querySelector('.msg');
    let phase = 'show', want = seq.slice(), pos = 0, reversed = false, timer = null;
    const flash = (i) => { brs[i].classList.add('on'); tone(B[i][2]); setTimeout(() => brs[i].classList.remove('on'), 380); };
    function playSeq() { phase = 'show'; let j = 0; msg.textContent = reversed ? 'עכשיו מהסוף להתחלה! תקשיבו שוב' : 'תקשיבו לסדר שבו הענפים נדלקים'; clearInterval(timer);
      timer = setInterval(() => { if (j >= seq.length) { clearInterval(timer); phase = 'play'; pos = 0; msg.textContent = reversed ? 'עכשיו אתם, מהסוף להתחלה' : 'עכשיו אתם!'; return; } flash(seq[j++]); }, 650); }
    function press(i) {
      if (phase !== 'play') return; flash(i);
      if (i !== want[pos]) { phase = 'show'; game.sfx.boop(); msg.textContent = 'אוי, זה לא הענף. עוד פעם, מההתחלה'; setTimeout(playSeq, 1300); return; }
      pos++; if (pos < want.length) return;
      if (kid === 'gal' && !reversed) { reversed = true; want = seq.slice().reverse(); phase = 'show'; game.sfx.right(); setTimeout(playSeq, 1100); return; }
      phase = 'done'; game.sfx.right(); setTimeout(() => { clearInterval(timer); closeMG(el); win(); }, 900);
    }
    el.addEventListener('click', (e) => { const d = e.target.closest('.br'); if (d) press(+d.dataset.i); });
    setTimeout(playSeq, 700);
    MG = { k, tick() { const s = input.players[k.player]; if (!s) return; B.forEach(([b], i) => { if (s[b + 'Pressed']) press(i); }); } };
  }
  // the lit tree: a crown full of twinkling fireflies and a warm glow around it
  const glowTree = new THREE.Group(); glowTree.visible = false; scene.add(glowTree);
  {
    const motes = [];
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 9, m = halo(i % 3 ? 'rgba(255,236,130,1)' : 'rgba(190,255,150,1)', 0.5 + Math.random() * 0.6);
      m.position.set(FTREE.x + Math.cos(a) * r, FTREE.y + 5 + Math.random() * 10, FTREE.z + Math.sin(a) * r); m.userData.ph = Math.random() * 6.28; glowTree.add(m); motes.push(m);
    }
    const big = halo('rgba(255,210,110,1)', 26); big.position.set(FTREE.x, FTREE.y + 10, FTREE.z); big.material.opacity = 0.35; glowTree.add(big);
    const light = new THREE.PointLight('#ffd27a', 0, 40, 1.6); light.position.set(FTREE.x, FTREE.y + 8, FTREE.z); scene.add(light);
    anims.push((dt, t) => {
      const lit = F('spark2'); glowTree.visible = lit; light.intensity = lit ? 14 + Math.sin(t * 2) * 3 : 0;
      if (!lit) return; for (const m of motes) { m.material.opacity = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * 2.3 + m.userData.ph)), 2); m.position.y += Math.sin(t + m.userData.ph) * 0.004; }
    });
  }
  function lightTree(k) {
    Q.set('spark2'); game.sfx.party && game.sfx.party();
    if (ch1 && ch1.flySpark) ch1.flySpark(new THREE.Vector3(FTREE.x, FTREE.y + 10, FTREE.z));
    Q.talk(k, QUEEN, [
      { text: 'העץ שלי שוב מאיר! קחו את הניצוץ. וגם כמה גחליליות בצנצנת. יום אחד תצטרכו אור במקום חשוך.', voice: 'q2_q3' }, { shells: 6 },
      { who: 'island', text: 'ניצוץ שני חזר לפנס הגדול! המנגרובים מוארים, ואפשר לשוט הביתה בשיירה של גחליליות.', voice: 'q2_n7' },
      { who: 'island', text: 'ובשוק הלילה, מישהי מחכה לשמוע חדשות על סבא.', voice: 'q2_n8' },
      { run: () => { Q.setChapter(3); Q.set('ch2_done'); } },
    ]);
  }

  // ---------- the goal line and Dad's hints ----------
  const sw = () => (kb() ? 'Tab' : 'LB או RB'), bagKey = () => (kb() ? 'I' : 'LT');
  // the closest of a list of {x, z} places to the lead kid, or the fallback when the list is empty
  const nearest = (list, from, fb) => { let b = null, bd = Infinity; for (const p of list) { const d = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0; if (d < bd) { bd = d; b = p; } } return b ? { x: b.x, z: b.z } : { x: fb.x, z: fb.z }; };
  const STEPS = [
    { when: () => !F('c2_intro'), at: { x: V.x, z: V.z }, goal: '🏘️ לכו לכפר על הגבעה', hints: ['הכפר על הגבעה, ממול לחוף.', 'יש שביל מהחוף לג\'ונגל, ובאמצעו דרך ימינה לכפר.', 'עולים בדרך עד הכיכר עם המזרקה.'] },
    { when: () => !F('chiko'), at: { x: TOWER.x, z: TOWER.z }, goal: '🐒 מי לקח את כל הכובעים?', hints: ['שומעים צרחות? זה בא מלמעלה.', 'יש מגדל במבוק בקצה הכיכר.', 'ניגשים למגדל ומדברים עם הקופים.'] },
    { when: () => !Q.has('bananas') && !F('bananas_given') && !F('toka'), at: () => (F('naggi') ? { x: STALL.x, z: STALL.z } : { x: V.x, z: V.z }), goal: () => (F('naggi') ? '🍌 מי בכפר מוכר בננות?' : '🐉 אולי נגי, הדרקון במזרקה, יודע מה קופים אוהבים'), hints: ['דרקון המים במזרקה מדבר בחרוזים.', 'קופים אוהבים משהו צהוב ומתעקם. בננות!', 'בדוכן הפירות עומדת טוקה השממית.'] },
    { when: () => !F('mango_taken') && !Q.has('bananas') && !F('bananas_given'), at: () => (F('mango_down') && !F('mango_taken') && mangoDrop ? { x: mangoDrop.g.position.x, z: mangoDrop.g.position.z } : { x: MANGO_HANG.x, z: MANGO_HANG.z }), goal: '🥭 טוקה רוצה מנגו. הוא תלוי על העץ הגדול', hints: ['העץ הכי גדול בכפר, עם בית העץ.', 'המנגו גבוה. מי מטפסת הכי טוב במשפחה?', `מחליפים לאור עם ${sw()}, ניגשים לעץ ולוחצים.`] },
    { when: () => !Q.has('bananas') && !F('bananas_given'), at: { x: STALL.x, z: STALL.z }, goal: '⚖️ הביאו את המנגו לטוקה', hints: ['טוקה בדוכן הפירות.', 'מנגו אחד שוקל כמו שלוש בננות.', 'שמים בננות על הכף עד שהמאזניים ישרים.'] },
    { when: () => !F('bananas_given'), at: { x: TOWER.x, z: TOWER.z }, goal: '🍌 תנו לקופים את הבננות', hints: ['הקופים על המגדל.', 'ניגשים למגדל עם הבננות.', 'לוחצים ליד המגדל, והקופים כבר יבינו.'] },
    { when: () => !F('hats_done'), at: { x: SQUARE.x, z: SQUARE.z }, goal: '🎩 החזירו כל כובע לבעליו', hints: ['הכובעים נחתו בכיכר.', 'כל אחד אומר משהו על הכובע שלו.', 'קוראים את הרמז ומחפשים את הסימן הקטן על הכובע.'] },
    { when: () => !F('buba_up'), at: { x: BRIDGE.x, z: BRIDGE.z }, goal: '🐃 החזירו לבובה את הכובע, על הגשר בדרך לשוק', hints: ['בובה יושב על הגשר בדרך מזרחה.', 'יוצאים מהכפר בדרך שעולה מזרחה.', 'הכובע עם החורים לקרניים כבר בתיק.'] },
    { when: () => !F('gp_met'), at: { x: HUT.x, z: HUT.z }, goal: '🛶 שוטו במעלה הנהר אל בקתת הדייג. סבא שם!', hints: ['הסירה שתיקנתם מחכה בחוף.', 'הנהר יוצא מהמפרץ מערבה, בין הצוקים.', 'שטים לאורך הנהר עד הבקתה על הגדה.'] },
    { when: () => !F('varan_met') && !F('glasses_got'), at: { x: ROCK.x, z: ROCK.z }, goal: '🔎 חפשו את המשקפיים של סבא על סלע בשמש', hints: ['סבא אמר: על סלע, קצת במורד הנהר.', 'משהו גדול וירוק שוכב שם.', 'סר ורן הוורן שוכב על הסלע. דברו איתו.'] },
    { when: () => !Q.has('umbrella') && !F('glasses_got'), at: (from) => (Q.has('leafbig') && Q.has('bamboo') ? { x: ROCK.x, z: ROCK.z } : nearest([!Q.has('leafbig') && LEAF, !Q.has('bamboo') && BAMBOO].filter(Boolean), from, HUT)), goal: () => (Q.has('leafbig') && Q.has('bamboo') ? `🎒 חברו את העלה והמקל (${bagKey()} פותח את התיק)` : '🍃 סר ורן צריך צל. חפשו עלה ענק ומקל ליד הבקתה'), hints: ['עלה בננה ענק ומקל במבוק, על הגדה ליד הבקתה.', 'הולכים עליהם והם נכנסים לתיק.', `פותחים את התיק (${bagKey()}) ומחברים אותם.`] },
    { when: () => !F('glasses_got'), at: { x: ROCK.x, z: ROCK.z }, goal: '☂️ תנו לסר ורן צל', hints: ['ניגשים לסר ורן עם המטרייה.', 'הצל נופל בצד הרחוק מהשמש.', 'המטרייה צריכה להיות בין השמש לסלע.'] },
    { when: () => !F('gp_done'), at: { x: HUT.x, z: HUT.z }, goal: '👓 החזירו לסבא את המשקפיים', hints: ['סבא בבקתת הדייג.', 'שטים או הולכים חזרה לבקתה.', 'ניגשים לבקתה ולוחצים.'] },
    { when: () => !F('queen'), at: { x: QUEEN_AT.x, z: QUEEN_AT.z }, goal: '✨ שוטו לעץ הגחליליות בסוף הנהר', hints: ['העץ הכי גדול, בסוף הנהר במערב.', 'ממשיכים לשוט מערבה מהבקתה.', 'ליד העץ מרחפת המלכה הקטנה עם הכתר.'] },
    { when: () => !Q.has('ffjar') && !F('ff_all'), at: () => (Q.has('holeleaf') ? { x: FTREE.x, z: FTREE.z } : { x: THORN.x, z: THORN.z }), goal: () => (Q.has('jar') && Q.has('holeleaf') ? `🎒 חברו את הצנצנת והעלה (${bagKey()})` : '🌿 צריך צנצנת עם חורי אוויר'), hints: ['יש שיח קוצני ליד העץ.', `רק שי יכולה לנקב עלה בקוצים. ${sw()} מחליף לשי.`, `פותחים את התיק (${bagKey()}) ומחברים את הצנצנת והעלה.`] },
    { when: () => !F('ff_all'), at: (from) => nearest(HIDES.filter((h) => !h.got), from, FTREE), goal: () => `🏮 תפסו את הגחליליות המתחבאות (${caught() * 5} מתוך 30)`, hints: ['הגחליליות מתחבאות סביב העץ.', 'הן מנצנצות רק כששי קרובה אליהן.', 'הולכים עם שי, וכשמשהו מנצנץ, רצים אליו עם הצנצנת.'] },
    { when: () => !F('spark2'), at: { x: QUEEN_AT.x, z: QUEEN_AT.z }, goal: '🎶 שירו עם המלכה את שיר העץ', hints: ['המלכה ליד העץ.', 'מקשיבים לסדר של הענפים.', 'לוחצים על הענפים באותו סדר.'] },
    { when: () => true, goal: '🏮 פרק 3 בדרך! בינתיים האי כולו שלכם', hints: ['כל הכבוד! פרק 3 עוד נבנה.', 'הגשר לשוק פתוח. אולי מישהי מחכה שם?', 'נתראה בשוק הלילה!'] },
  ];
  const stepNow = () => STEPS.find((s) => s.when());
  const goal = () => { if (!on() || F('ch2_done')) return null; const s = stepNow(); return typeof s.goal === 'function' ? s.goal() : s.goal; };
  const hintLevel = {};
  function hint(k) {
    if (!on() || Q.talking()) return;
    const s = stepNow(), i = STEPS.indexOf(s); const lvl = hintLevel[i] = Math.min(2, (hintLevel[i] ?? -1) + 1);
    Q.talk(k, DAD, [{ who: 'dad', text: `📞 ${s.hints[lvl]}`, voice: null }]);
  }

  // ---------- each frame ----------
  function update(dt, t, mode) {
    anims.forEach((f) => f(dt, t));
    if (mode !== 'play' || !on()) return;
    if (MG) { MG.tick(dt); return; }
    // the chapter begins when someone reaches the village
    if (!F('c2_intro') && !Q.talking()) {
      const k = active().find((kk) => Math.hypot(kk.holder.position.x - V.x, kk.holder.position.z - V.z) < V.r + 12);
      if (k) Q.talk(k, NARR, [{ who: 'island', text: 'הכפר מתעורר מהסערה. אבל משהו לא בסדר שם: כל הכובעים נעלמו!', voice: 'q2_n1' }, { set: 'c2_intro' }]);
    }
    firefliesUpdate(dt, t);
    for (const P of pickups) {
      const vis = P.when(); P.g.visible = vis; if (!vis) continue;
      P.g.position.y = P.y0 + Math.sin(t * 2 + P.g.position.x) * 0.15; P.sp.material.rotation = Math.sin(t * 1.5) * 0.15;
      for (const k of active()) if (Math.hypot(k.holder.position.x - P.g.position.x, k.holder.position.z - P.g.position.z) < 1.6) {
        P.when = () => false; P.g.visible = false; Q.give(P.id); P.onTake && P.onTake(k); rumble(k.player, 0.2, 60); play(k, 'pickup', 0.15); break;
      }
    }
    if (Q.has('leafbig') && Q.has('bamboo') && !F('c2_tip1')) { Q.set('c2_tip1'); game.toast(`🎒 יש עלה ומקל! ${bagKey()} פותח את התיק ומחבר אותם`, 4200); }
    if (Q.has('jar') && Q.has('holeleaf') && !F('c2_tip2')) { Q.set('c2_tip2'); game.toast(`🎒 יש צנצנת ועלה מנוקב! ${bagKey()} מחבר אותם`, 4200); }
    if (Q.has('umbrella')) Q.set('umbrella_made');
    if (Q.has('ffjar')) Q.set('ffjar_made');
  }
  const target = (from) => { const s = goal() && stepNow(); if (!s || !s.at) return null; try { return typeof s.at === 'function' ? s.at(from) : s.at; } catch (e) { return null; } };
  return { update, goal, hint, target, busy: () => !!MG, debug: { STEPS, stepNow, HUT, ROCK, FTREE, QUEEN_AT, THORN, BRIDGE, HIDES, SQUARE, STALL, TOWER, MANGO_HANG, LEAF, BAMBOO, mg: () => MG } };
}
