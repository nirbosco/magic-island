// Chapter 4, "The waterfall and the crystals". A path climbs north from the firefly tree into a valley of waterfalls.
// The rope bridge over the gorge is torn; Professor Hopla, a forgetful gibbon inventor, shouts from the other side.
// The kids braid a rope from three lianas, count the planks and build the bridge, help the professor put his
// flying-lantern machine back in order, and get his crystal hammer. They divert the great waterfall with the rocks in
// its channels, and behind it a dark cave opens. Pango, a pangolin miner who is scared of the dark, curls up in the
// tunnel and only Shai can calm him. His mine cart rides the junctions to the crystal hall, where the bat choir only
// opens the crystal door for the right tune. The fourth spark flies home, and a secret tunnel comes out by the castle.
import * as THREE from 'three';
import { storyKit } from './storykit.js';

const CSS = `
  .mg .braid svg, .mg .falls svg, .mg .cart svg { background: #eaf4ee; }
  .mg .seq { display: flex; gap: 1vh; justify-content: center; margin: 1vh 0; }
  .mg .seq b { width: 7vh; height: 7vh; border-radius: 1.6vh; display: grid; place-items: center; font: 800 4vh Rubik; background: #f3efe6; color: #3a2e44; border: .4vh solid #e2dccd; }
  .mg .seq b.now { border-color: #ffb020; transform: scale(1.12); } .mg .seq b.done { background: #c9f0c0; border-color: #7cc46e; }
  .mg .xtal { display: flex; gap: 1.4vh; justify-content: center; margin: 2vh 0; }
  .mg .xtal i { width: 9vh; height: 14vh; clip-path: polygon(50% 0, 100% 22%, 100% 100%, 0 100%, 0 22%); opacity: .55; transition: opacity .15s, transform .15s; position: relative; }
  .mg .xtal i.on { opacity: 1; transform: translateY(-1vh) scale(1.06); filter: drop-shadow(0 0 2vh #fff); }
  .mg .xtal i.hint { opacity: .8; } .mg .xtal i em { position: absolute; bottom: .6vh; left: 0; right: 0; text-align: center; font: 800 2.6vh Rubik; color: #fff; font-style: normal; }
`;

export function initChapter4(o) {
  const { scene, quest: Q, game, kids, heightAt, VALLEY: V, ROAD4, EXIT4, barriers, ch1, castle } = o;
  const K = storyKit(o);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const { F, kidOf, kb, btn, sw } = K;
  const on = () => F('ch3_done');

  [['liana1', '🌿', 'ליאנה'], ['liana2', '🌿', 'ליאנה'], ['liana3', '🌿', 'ליאנה'], ['rope4', '🪢', 'חבל קלוע'],
    ['xhammer', '🔨', 'פטיש קריסטלים'], ['xsong', '🔮', 'קריסטל מזמר'], ['spark4', '✨', 'ניצוץ הקריסטל']].forEach(([id, ic, n]) => Q.item(id, ic, n));
  const LIANAS = ['liana1', 'liana2', 'liana3'];
  const lianas = () => LIANAS.filter((l) => Q.has(l)).length;

  const NARR = { who: 'island', name: 'קול האי', icon: '✨', color: '#c79a2e' };
  const HOPLA = { who: 'hopla', name: 'פרופסור הופלה', icon: '🐒', color: '#b0702e' };
  const PANGO = { who: 'pango', name: 'פנגו הפנגולין', icon: '⛑️', color: '#c9902a' };
  const BATS = { who: 'bats', name: 'מנצח העטלפים', icon: '🦇', color: '#5b3e8f' };
  const COUSIN = { who: 'cousin2', name: 'בן הדוד', icon: '🧒', color: '#2f9e6b' };
  const DAD = { who: 'dad', name: 'אבא', icon: '📞', face: 'assets/face-dad.jpg', color: '#3d6fd8' };
  // speakers who only talk inside other conversations still need a name card
  [PANGO, BATS, COUSIN].forEach((sp) => Q.addNPC({ ...sp, pos: new THREE.Vector3(0, 0, -9999), r: 0, ok: () => false, talk: () => [] }));
  const hY = (x, z) => heightAt(x, z);
  const P = (x, z) => ({ x, z, y: hY(x, z) });

  // ---------- places ----------
  const [a, b, c] = ROAD4;
  const GORGE = P((b[0] + c[0]) / 2, (b[1] + c[1]) / 2);
  const dir = { x: c[0] - b[0], z: c[1] - b[1] }; { const L = Math.hypot(dir.x, dir.z); dir.x /= L; dir.z /= L; }
  const nrm = { x: -dir.z, z: dir.x };
  const NEAR = P(GORGE.x - dir.x * 4, GORGE.z - dir.z * 4), FAR_SIDE = P(GORGE.x + dir.x * 5, GORGE.z + dir.z * 5);
  const HOUSE = P(V.x + 11, V.z - 6), HOPLA_AT = P(V.x + 7, V.z - 9);
  const FALLS = P(V.x - 2, V.z + 19), FALLS_TOP = FALLS.y + 15, CAVE = P(V.x - 2, V.z + 15);
  const LIANA_SPOTS = [P(a[0] - 7, a[1] + 3), P(a[0] + 8, a[1] + 8), P(b[0] - 8, b[1] - 1)];
  const EXIT = P(EXIT4.x, EXIT4.z);

  // ---------- the gorge and the bridge ----------
  const gorge = new THREE.Group(); scene.add(gorge);
  {
    // a dark crack across the path, with mist rising out of it
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(20,14,10,0)'); gr.addColorStop(0.25, 'rgba(20,14,10,1)'); gr.addColorStop(0.75, 'rgba(20,14,10,1)'); gr.addColorStop(1, 'rgba(20,14,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(5, 26), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    crack.rotation.x = -Math.PI / 2; crack.rotation.z = Math.atan2(nrm.x, nrm.z) + Math.PI / 2; crack.position.set(GORGE.x, GORGE.y + 0.06, GORGE.z); gorge.add(crack);
    for (let i = 0; i < 5; i++) { const m = K.halo('rgba(235,245,255,.8)', 6); m.material.opacity = 0.25; m.position.set(GORGE.x + nrm.x * (i - 2) * 4, GORGE.y + 0.8, GORGE.z + nrm.z * (i - 2) * 4); gorge.add(m); }
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5532', roughness: 0.9 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const px = GORGE.x + dir.x * s * 3.2 + nrm.x * e * 1.4, pz = GORGE.z + dir.z * s * 3.2 + nrm.z * e * 1.4;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.6), wood); post.position.set(px, hY(px, pz) + 0.8, pz); gorge.add(post);
    }
  }
  const bridge = new THREE.Group(); bridge.visible = false; scene.add(bridge);
  {
    const plank = new THREE.MeshStandardMaterial({ color: '#a77a4a', roughness: 0.85 }), rope = new THREE.MeshStandardMaterial({ color: '#d8c08a' });
    for (let i = 0; i < 6; i++) {
      const u = -2.75 + i * 1.1, px = GORGE.x + dir.x * u, pz = GORGE.z + dir.z * u;
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.9), plank); m.position.set(px, GORGE.y + 0.12 - Math.cos(u / 3) * 0.0, pz);
      m.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI / 2; m.userData.i = i; bridge.add(m);
    }
    for (const e of [-1, 1]) {
      const len = 6.6, m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len), rope);
      m.position.set(GORGE.x + nrm.x * e * 1.4, GORGE.y + 1.1, GORGE.z + nrm.z * e * 1.4); m.rotation.x = Math.PI / 2; m.rotation.y = Math.atan2(dir.x, dir.z);
      m.rotation.order = 'YXZ'; bridge.add(m);
    }
  }
  let building = false;
  K.anims.push(() => { bridge.visible = F('bridge4') || building; });
  barriers.push({ ax: GORGE.x - nrm.x * 14, az: GORGE.z - nrm.z * 14, bx: GORGE.x + nrm.x * 14, bz: GORGE.z + nrm.z * 14, w: 1.6, locked: () => !F('bridge4') });

  // ---------- Professor Hopla and his smoking tree house ----------
  K.loadModel('hut', 5).then((g) => { if (!g) return; g.position.set(HOUSE.x, HOUSE.y, HOUSE.z); g.rotation.y = Math.atan2(V.x - HOUSE.x, V.z - HOUSE.z); scene.add(g); });
  const puffs = ['rgba(255,120,170,.9)', 'rgba(120,200,255,.9)', 'rgba(255,220,90,.9)', 'rgba(150,240,150,.9)'].map((col) => { const s = K.halo(col, 2.4); scene.add(s); return s; });
  K.anims.push((dt, t) => puffs.forEach((s, i) => { const u = (t * 0.25 + i / 4) % 1; s.position.set(HOUSE.x + 1.2 + Math.sin(t + i) * 0.6, HOUSE.y + 5.5 + u * 6, HOUSE.z - 0.5); s.material.opacity = 0.5 * (1 - u); s.scale.setScalar(1.5 + u * 3); }));
  const hopla = { g: null };
  K.loadModel('npc-hopla', 1.7).then((g) => { if (!g) return; hopla.g = g; scene.add(g); });
  K.anims.push((dt, t) => {
    if (!hopla.g) return; hopla.g.visible = on();
    // before the bridge he jumps up and down on the far side of the gorge, after it he stands by his house
    const at = F('bridge4') ? HOPLA_AT : P(GORGE.x + dir.x * 6, GORGE.z + dir.z * 6);
    hopla.g.position.set(at.x, at.y + (F('bridge4') ? 0 : Math.abs(Math.sin(t * 4)) * 0.4), at.z);
    const n = K.nearest(at.x, at.z); if (n) K.faceTo(hopla.g, n.k.holder.position.x, n.k.holder.position.z, dt);
  });

  // ---------- lianas: three of them hang along the path ----------
  LIANA_SPOTS.forEach((p, i) => K.pickup(LIANAS[i], p.x, p.z, { when: () => on() && F('hopla_met') && !Q.has(LIANAS[i]) && !Q.has('rope4') && !F('bridge4') }));
  const vines = new THREE.Group(); scene.add(vines);
  LIANA_SPOTS.forEach((p) => { for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5), new THREE.MeshStandardMaterial({ color: '#3f7a2c' })); m.position.set(p.x + (j - 1) * 0.4, p.y + 2.6, p.z); m.rotation.z = (j - 1) * 0.08; vines.add(m); } });

  // ---------- the gorge: the first talk, the braid (P4.1) and the bridge (P4.2) ----------
  Q.addNPC({ ...HOPLA, pos: new THREE.Vector3(NEAR.x, 0, NEAR.z), r: 5, priority: true,
    ok: () => on() && !F('bridge4'),
    label: () => (Q.has('rope4') ? '🌉 לבנות את הגשר' : lianas() === 3 ? '🪢 לקלוע חבל' : '🐒 הפרופסור צועק משהו'),
    talk: (c) => {
      if (!F('hopla_met')) return [
        { text: 'אה! אורחים! אני יודע בדיוק איך לתקן את הגשר! כתבתי את ההוראות על בננה. ואז... אכלתי אותה.', voice: 'q4_hp1' },
        { text: 'צריך חבל וקרשים. חבל אפשר לקלוע משלוש ליאנות. קרשים יש פה ערימה, רק תספרו כמה צריך.', voice: 'q4_hp2' }, { set: 'hopla_met' }];
      if (lianas() === 3 && !Q.has('rope4')) return [{ run: () => braidGame(c.k, () => { LIANAS.forEach((l) => Q.take(l)); Q.give('rope4'); }) }];
      if (Q.has('rope4')) return [...K.quiz(BRIDGE[c.kid].map((q) => ({ ...q, who: 'hopla' }))), { run: () => buildBridge() }];
      return [{ text: `${3 - lianas() === 1 ? 'חסרה עוד ליאנה אחת' : `חסרות עוד ${3 - lianas()} ליאנות`}! הן תלויות מהעצים לאורך השביל. ירוקות, ארוכות, אי אפשר לפספס. אני פספסתי.`, voice: null }];
    } });
  const BRIDGE = {
    gal: [
      { text: 'התהום רחבה 12 מטר, וכל קרש באורך 2 מטר. כמה קרשים צריך?', options: ['4', '6', '10', '24'], answer: '6' },
      { text: 'ולמעקה: חבל לכל צד, באורך כל הגשר. כמה מטר חבל בסך הכול?', options: ['12', '14', '24', '6'], answer: '24' },
    ],
    or: [{ text: 'סופרים בקפיצות של 2 עד 12: 2, 4, 6, 8, ... מה בא אחרי 8?', options: ['9', '10', '12', '16'], answer: '10' },
      { text: 'כל קרש 2 מטר, והתהום 12 מטר. כמה קרשים?', options: ['6', '5', '12', '2'], answer: '6' }],
    shai: [{ text: 'שי, תביאי קרש אחד! כמה קרשים יש פה? 🪵🪵🪵', options: ['1', '2', '3', '5'], answer: '3', speak: true }],
  };
  function buildBridge() {
    Q.take('rope4'); game.sfx.right(); building = true;
    let i = 0; bridge.visible = true; bridge.children.forEach((m) => { if (m.userData.i !== undefined) m.visible = false; });
    const iv = setInterval(() => { const m = bridge.children.find((x) => x.userData.i === i); if (m) { m.visible = true; K.tone(330 + i * 60, 0.18); } i++; if (i > 6) { clearInterval(iv); Q.set('bridge4'); game.sfx.party && game.sfx.party(); } }, 380);
  }
  // P4.1: braid three lianas, left over middle, right over middle, faster and faster
  function braidGame(k, win) {
    const kid = kidOf(k);
    const pat = kid === 'gal' ? ['L', 'R', 'L', 'L', 'R', 'L', 'R', 'R'] : kid === 'or' ? ['L', 'R', 'L', 'R', 'L', 'R'] : ['A', 'A', 'A', 'A'];
    const lab = (s) => (s === 'L' ? '⬅️' : s === 'R' ? '➡️' : btn('a'));
    const el = K.overlay('#3f7a2c', `<div class="braid"><h3>🪢 קולעים חבל</h3><p>${kid === 'shai' ? 'שי מחזיקה חזק את הקצה! לוחצים כדי למתוח.' : 'שמאל על האמצע, ימין על האמצע. לוחצים לפי הסדר, והקצב עולה!'}</p>
      <div class="seq">${pat.map((s) => `<b>${lab(s)}</b>`).join('')}</div><div class="bar"><i style="width:0%"></i></div><p class="msg big"></p>
      <div class="keys">${kid === 'shai' ? btn('a') : (kb() ? 'חץ שמאלה / ימינה' : 'מקל שמאלה / ימינה')}</div></div>`);
    const cells = [...el.querySelectorAll('.seq b')], bar = el.querySelector('.bar i'), msg = el.querySelector('.msg');
    let i = 0, timer = 3.2, done = false; const step = K.stepper(k);
    const mark = () => cells.forEach((cc, j) => { cc.className = j < i ? 'done' : j === i ? 'now' : ''; });
    mark();
    const hit = (s) => {
      if (done) return;
      if (s === pat[i]) { i++; K.tone(392 + i * 40, 0.15); timer = Math.max(1.1, 3.2 - i * 0.3); mark(); bar.style.width = `${(i / pat.length) * 100}%`;
        if (i >= pat.length) { done = true; msg.textContent = 'יש חבל! חזק וארוך.'; game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); Q.talk(k, NARR, [{ who: 'island', text: '🌿 + 🌿 + 🌿 = 🪢 חבל קלוע. עכשיו לגשר!', voice: null }]); }, 1100); } }
      else { game.sfx.boop(); msg.textContent = 'אופס, הצמה התפרקה קצת. עוד פעם מהתחלה!'; i = 0; mark(); bar.style.width = '0%'; }
    };
    el.addEventListener('click', () => hit(pat[i]));
    K.setMG({ k, tick(dt) {
      if (done) return;
      if (kid !== 'shai') { timer -= dt; if (timer <= 0 && i > 0) { msg.textContent = 'לאט מדי! מתחילים שוב, הפעם מהר יותר.'; i = 0; mark(); bar.style.width = '0%'; timer = 3.2; } }
      const d = step(dt); if (d === 1) hit('L'); if (d === -1) hit('R');
      if (K.pressed(k, 'a')) hit(kid === 'shai' ? 'A' : pat[i] === 'A' ? 'A' : null);
    } });
  }

  // ---------- P4.3: the professor's flying-lantern machine, in the right order ----------
  const ORDER = {
    gal: { steps: ['📄 מקפלים נייר', '🧵 קושרים חוט', '🔥 מדליקים', '💨 ממלאים אוויר חם', '🎈 משחררים'] },
    or: { steps: ['📄 מקפלים נייר', '🔥 מדליקים', '💨 ממלאים אוויר חם', '🎈 משחררים'] },
  };
  function orderSteps(kid) {
    if (kid === 'shai') return K.quiz([{ who: 'hopla', text: 'שי, מה קודם? נייר או אש?', options: ['📄 נייר', '🔥 אש'], answer: '📄 נייר', speak: true }]);
    const S = ORDER[kid].steps, out = [];
    S.forEach((s, i) => {
      const rest = S.slice(i), opts = [...rest].sort(() => Math.random() - 0.5);
      out.push(...K.quiz([{ who: 'hopla', text: i === 0 ? 'מה עושים ראשון?' : `ואחרי "${S[i - 1]}", מה עכשיו?`, options: opts.length > 1 ? opts : [s, '🍌 אוכלים בננה'], answer: s, retry: 'רגע, רגע! זה לא הסדר. נסו שוב.' }]));
    });
    if (kid === 'gal') out.push(...K.quiz([{ who: 'hopla', text: 'שאלת בונוס: מה יקרה אם נדליק לפני שקיפלנו?', options: ['הנייר יישרף', 'הפנס יעוף מהר יותר', 'כלום', 'יתחיל לרדת שלג'], answer: 'הנייר יישרף' }]));
    return out;
  }
  Q.addNPC({ ...HOPLA, pos: new THREE.Vector3(HOPLA_AT.x, 0, HOPLA_AT.z), r: 4, priority: true,
    ok: () => on() && F('bridge4') && !Q.has('xhammer') && !F('c4_cave'), label: '🏮 המכונה של הפרופסור',
    talk: (c) => [
      { text: 'גשר! אתם גאונים. בואו, בואו. אני בונה מכונת פנסים מעופפים לחג, ושכחתי את הסדר. אני זוכר הכול! רגע, מה שאלתם?', voice: 'q4_hp3' },
      ...orderSteps(c.kid),
      { text: 'בדיוק ככה! קחו את פטיש הקריסטלים. מאחורי המפל הגדול יש מערה שמזמרת. פעם שמעתי ממנה מישהו צועק הלו. בטח הד.', voice: 'q4_hp4' },
      { give: 'xhammer' }, { shells: 4 },
    ] });

  // ---------- the great waterfall ----------
  const fallsG = new THREE.Group(); scene.add(fallsG);
  const fallTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#cfefff'; g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`; g.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 4, 20 + Math.random() * 60); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
  })();
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(7, 15, 1, 1), new THREE.MeshStandardMaterial({ map: fallTex, color: '#8fb9cc', transparent: true, opacity: 0.82, roughness: 0.55, envMapIntensity: 0.3 }));
  fall.position.set(FALLS.x, FALLS.y + 7.5, FALLS.z - 0.6); fall.rotation.y = Math.PI; fallsG.add(fall);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshStandardMaterial({ color: '#2f8f9a', roughness: 0.15, transparent: true, opacity: 0.85 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(FALLS.x, FALLS.y + 0.08, FALLS.z - 3.5); fallsG.add(pool);
  const mist = [0, 1, 2].map((i) => { const m = K.halo('rgba(240,250,255,.9)', 7); m.position.set(FALLS.x + (i - 1) * 2.5, FALLS.y + 1.4, FALLS.z - 2.5); fallsG.add(m); return m; });
  // the cliff the water pours over, and the dark mouth of the cave behind it
  K.loadModel('karst-2', 26).then((g) => { if (!g) return; g.position.set(FALLS.x, FALLS.y - 2, FALLS.z + 8); g.scale.multiplyScalar(1); g.rotation.y = Math.PI; scene.add(g); });
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#0d0a12' }));
  mouth.position.set(FALLS.x, FALLS.y + 0.05, FALLS.z - 0.75); mouth.rotation.y = Math.PI; fallsG.add(mouth);
  const sideStream = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 15), fall.material.clone()); sideStream.position.set(FALLS.x + 7, FALLS.y + 7.5, FALLS.z - 0.2); sideStream.rotation.y = Math.PI; sideStream.visible = false; fallsG.add(sideStream);
  [-5.5, 5.5, -8, 8].forEach((dx, i) => K.loadModel('w4-crystal', 1.6 + (i % 2) * 0.8, 'height', 0.55).then((g) => { if (!g) return; g.position.set(FALLS.x + dx, hY(FALLS.x + dx, FALLS.z - 2) , FALLS.z - 2 + (i > 1 ? 2 : 0)); g.rotation.y = i * 1.3; scene.add(g); }));
  K.anims.push((dt, t) => {
    fallTex.offset.y = (t * 1.6) % 1; const open = F('falls_moved');
    fall.scale.x += ((open ? 0.12 : 1) - fall.scale.x) * Math.min(1, dt * 1.5); fall.material.opacity = open ? 0.3 : 0.82;
    sideStream.visible = open; mist.forEach((m, i) => { m.material.opacity = (open ? 0.04 : 0.1) + Math.sin(t * 2 + i) * 0.03; });
  });

  // ---------- P4.4: divert the waterfall ----------
  function fallsGame(k, win) {
    const kid = kidOf(k);
    // three channels at the top; the water runs down into the lowest open one. Channel 1 pours over the cave,
    // channel 2 floods the professor's garden, channel 3 runs off the side of the cliff.
    const CH = kid === 'shai' ? [{ h: 2, n: 'מעל המערה' }, { h: 4, n: 'הצידה, אל הסלעים' }] : [{ h: 2, n: 'מעל המערה' }, { h: 4, n: 'אל הגינה של הפרופסור' }, { h: 3, n: 'הצידה, אל הסלעים' }];
    const open = CH.map((_, i) => i === 0);
    const el = K.overlay('#2f8f9a', `<div class="falls"><h3>💦 להסיט את המפל</h3><p>${kid === 'gal' ? 'המים תמיד זורמים אל התעלה הפתוחה הנמוכה ביותר. איזה סלעים להזיז כדי שהמים יעזבו את הכניסה, בלי להציף את הגינה?' : kid === 'or' ? 'המים זורמים למטה. פותחים וסוגרים תעלות עם הסלעים, ושולחים את המים הצידה.' : 'שי, שולחים סירת נייר! לאן היא תשוט?'}</p>
      <svg width="600" height="260" viewBox="0 0 600 260"><rect width="600" height="260" fill="#d8eef2"/></svg>
      <p class="msg big"></p><div class="keys">${CH.map((cc, i) => `${btn(['x', 'y', 'b'][i])} תעלה ${i + 1}`).join(' · ')} · ${btn('a')} לשחרר את המים</div></div>`);
    const svg = el.querySelector('svg'), msg = el.querySelector('.msg'); let done = false, flowing = 0;
    const W = 600 / CH.length;
    function draw(flowTo = -1) {
      let h = '<rect width="600" height="260" fill="#d8eef2"/>';
      CH.forEach((cc, i) => {
        const x = i * W + W / 2, y = 40 + cc.h * 22;
        h += `<rect x="${x - 50}" y="${y}" width="100" height="26" rx="8" fill="${flowTo === i ? '#4fb3d9' : '#b8a98f'}"/>`;
        h += `<text x="${x}" y="${y - 10}" font-size="20" text-anchor="middle" fill="#3a2e44">תעלה ${i + 1} · גובה ${cc.h}</text>`;
        h += `<text x="${x}" y="${y + 70}" font-size="18" text-anchor="middle" fill="#3a2e44">${cc.n}</text>`;
        h += open[i] ? `<text x="${x}" y="${y + 20}" font-size="20" text-anchor="middle">⬇️</text>` : `<text x="${x}" y="${y + 22}" font-size="26" text-anchor="middle">🪨</text>`;
        if (flowTo === i) h += `<rect x="${x - 14}" y="${y + 26}" width="28" height="${200 - y}" fill="#4fb3d9" opacity=".7"/>`;
      });
      if (kid === 'shai' && flowTo >= 0) h += `<text x="${flowTo * W + W / 2}" y="250" font-size="34" text-anchor="middle">⛵</text>`;
      svg.innerHTML = h;
    }
    draw();
    const toggle = (i) => { if (done || i >= CH.length) return; open[i] = !open[i]; K.tone(open[i] ? 520 : 300, 0.12); msg.textContent = ''; draw(); };
    const release = () => {
      if (done) return;
      const choices = CH.map((cc, i) => ({ ...cc, i })).filter((cc) => open[cc.i]).sort((p, q) => p.h - q.h);
      if (!choices.length) { msg.textContent = 'כל התעלות סגורות! המים נערמים... צריך לפתוח לפחות אחת.'; game.sfx.boop(); return; }
      const to = choices[0].i; draw(to);
      if (to === 0) { msg.textContent = 'המים עדיין נופלים על הכניסה. התעלה הזאת הכי נמוכה.'; game.sfx.boop(); }
      else if (CH[to].n.includes('גינה')) { msg.textContent = 'אוי, הגינה של הפרופסור הוצפה! הוא דווקא שמח, אבל המערה עדיין לא נפתחה... ננסה תעלה אחרת.'; game.sfx.boop(); }
      else { done = true; msg.textContent = 'המים זורמים הצידה!'; game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); }, 1300); }
    };
    el.addEventListener('click', (e) => { const r = svg.getBoundingClientRect(); if (e.clientY < r.bottom && e.clientY > r.top) toggle(Math.floor(((e.clientX - r.left) / r.width) * CH.length)); else release(); });
    K.setMG({ k, tick() { if (K.pressed(k, 'x')) toggle(0); if (K.pressed(k, 'y')) toggle(1); if (K.pressed(k, 'b')) toggle(2); if (K.pressed(k, 'a')) release(); } });
  }
  Q.addNPC({ who: 'falls', name: 'המפל הגדול', icon: '💦', color: '#2f8f9a', pos: new THREE.Vector3(FALLS.x, 0, FALLS.z - 6), r: 6, priority: true,
    ok: () => on() && F('bridge4') && !F('falls_moved'), label: () => (Q.has('xhammer') ? '💦 להסיט את המים' : '💦 המפל הגדול'),
    talk: (c) => (Q.has('xhammer') ? [{ run: () => fallsGame(c.k, () => { Q.set('falls_moved'); Q.talk(c.k, NARR, [{ who: 'island', text: 'המים זורמים הצידה, ומאחורי המפל נפתחת מערה חשוכה.', voice: 'q4_n3' }]); }) }]
      : [{ who: 'island', text: 'המפל הגדול מכסה את הכניסה למערה. אולי אפשר להסיט את המים?', voice: 'q4_n2' }, { who: 'island', text: 'אולי לפרופסור יש רעיון. הוא גר בבית העץ שמעשן בצבעים.', voice: null }]) });

  // ---------- inside the cave: Pango, the mine cart and the bat choir ----------
  Q.addNPC({ who: 'cave', name: 'המערה', icon: '🕳️', color: '#3b2a52', pos: new THREE.Vector3(CAVE.x, 0, CAVE.z), r: 4, priority: true,
    ok: () => on() && F('falls_moved') && !F('ch4_done'),
    label: () => (!F('pango_ok') ? '🕳️ להיכנס למערה' : !F('cart_done') ? '🛤️ לנסוע בעגלה' : '🦇 אולם הקריסטלים'),
    talk: (c) => {
      if (!F('pango_ok')) {
        const intro = [{ who: 'island', text: Q.has('ffjar') ? 'בפנים חושך מוחלט. צנצנת הגחליליות מאירה קצת את הדרך.' : 'בפנים חושך מוחלט. רואים רק שני מטרים קדימה.', voice: null },
          { who: 'pango', text: 'מי שם? אל תדליקו אור! כלומר, כן תדליקו. אני כורה שמפחד מהחושך. זה כמו דג שמפחד ממים.', voice: 'q4_pg1' }];
        if (c.kid !== 'shai') return [...intro, { who: 'island', text: `פנגו התגלגל לכדור ולא זז. אולי מישהי קטנה ואמיצה תשב לידו ותשיר לו? (${sw()} מחליף לשי)`, voice: null }];
        return [...intro, { run: () => songGame(c.k) }];
      }
      if (!F('cart_done')) return [{ run: () => cartGame(c.k) }];
      return [{ run: () => batGame(c.k) }];
    } });
  // Shai sings to the curled-up pangolin: press A on the beat of the glowing notes
  function songGame(k) {
    const el = K.overlay('#c9902a', `<div class="braid"><h3>🎵 שי שרה לפנגו</h3><p>לוחצים בכל פעם שהתו נדלק</p><div class="seq">${[0, 1, 2, 3, 4].map(() => '<b>🎵</b>').join('')}</div>
      <p class="big" style="font-size:12vh;margin:1vh">🟤</p><p class="msg big"></p><div class="keys">${btn('a')}</div></div>`);
    const cells = [...el.querySelectorAll('.seq b')], ball = el.querySelectorAll('.big')[0], msg = el.querySelector('.msg');
    let i = 0, t = 0, done = false; const notes = [523, 587, 659, 587, 523];
    const sing = () => { if (done) return; K.tone(notes[i], 0.4, 'sine'); cells[i].className = 'done'; i++; if (i >= cells.length) { done = true; ball.textContent = '🦔'; msg.textContent = 'פנגו נפתח!'; game.sfx.right();
      setTimeout(() => { K.closeMG(el); Q.set('pango_ok'); Q.talk(k, PANGO, [{ text: 'את... את לא מפחדת? טוב. אז גם אני לא. בואו, העגלה שלי מחכה. יש לי מפה. קצת מקומטת.', voice: 'q4_pg2' }]); }, 1200); } };
    el.addEventListener('click', sing);
    K.setMG({ k, tick(dt) { t += dt; if (!done && i < cells.length) cells[i].className = Math.sin(t * 5) > 0 ? 'now' : ''; if (K.pressed(k, 'a') || K.pressed(k, 'x')) sing(); } });
  }
  // P4.5: the mine cart; at each junction the map says left or right (and shows a color for Shai)
  function cartGame(k) {
    const kid = kidOf(k), MAP = kid === 'gal' ? ['R', 'L', 'L', 'R'] : kid === 'or' ? ['L', 'R', 'L'] : ['R', 'L'];
    const COL = { L: '#e24a4a', R: '#3a7bd5' };
    const el = K.overlay('#5b4a3a', `<div class="cart"><h3>🛤️ עגלת המכרה של פנגו</h3>
      <p>${kid === 'gal' ? 'קוראים את המפה ובוחרים בכל צומת: שמאלה או ימינה.' : kid === 'or' ? 'העגלה לא עוצרת! מושכים בידית בזמן, לפי המפה.' : 'שי, בוחרים את הצבע שבמפה!'}</p>
      <p class="big">🗺️ ${MAP.map((s) => (kid === 'shai' ? `<span style="color:${COL[s]}">⬤</span>` : s === 'L' ? '⬅️' : '➡️')).join(' ')}</p>
      <svg width="600" height="180" viewBox="0 0 600 180"></svg><p class="msg big"></p>
      <div class="keys">${kb() ? 'חץ שמאלה / ימינה' : 'מקל שמאלה / ימינה'}</div></div>`);
    const svg = el.querySelector('svg'), msg = el.querySelector('.msg');
    let j = 0, t = 0, done = false, wait = 0; const window_ = kid === 'or' ? 2.6 : 99; const step = K.stepper(k);
    function draw() {
      let h = '<rect width="600" height="180" fill="#2b2230"/>';
      h += '<path d="M300 180 L300 110 L170 40 M300 110 L430 40" stroke="#8a7a66" stroke-width="10" fill="none"/>';
      h += `<circle cx="170" cy="40" r="22" fill="${kid === 'shai' ? COL.L : '#5b4a3a'}"/><text x="170" y="48" font-size="22" text-anchor="middle" fill="#fff">⬅</text>`;
      h += `<circle cx="430" cy="40" r="22" fill="${kid === 'shai' ? COL.R : '#5b4a3a'}"/><text x="430" y="48" font-size="22" text-anchor="middle" fill="#fff">➡</text>`;
      h += `<text x="300" y="${150 - Math.min(1, t / window_) * 30}" font-size="40" text-anchor="middle">🛒</text>`;
      h += `<text x="40" y="40" font-size="22" fill="#fff">צומת ${j + 1}/${MAP.length}</text>`;
      svg.innerHTML = h;
    }
    draw();
    const choose = (s) => {
      if (done || wait > 0) return;
      if (s === MAP[j]) { j++; t = 0; K.tone(440 + j * 50, 0.15); msg.textContent = j < MAP.length ? 'נכון! הלאה...' : '';
        if (j >= MAP.length) { done = true; msg.textContent = 'הגענו לאולם הקריסטלים!'; game.sfx.right(); setTimeout(() => { K.closeMG(el); arriveHall(k); }, 1200); } }
      else { game.sfx.boop(); msg.textContent = 'ששש! חדר מלא עטלפים ישנים 🦇💤. חוזרים לצומת...'; wait = 1.6; t = 0; }
      draw();
    };
    el.addEventListener('click', (e) => { const r = svg.getBoundingClientRect(); choose(e.clientX < r.left + r.width / 2 ? 'L' : 'R'); });
    K.setMG({ k, tick(dt) {
      if (done) return; if (wait > 0) { wait -= dt; if (wait <= 0) msg.textContent = ''; return; }
      t += dt; if (t > window_) { msg.textContent = 'פספסנו את הצומת! העגלה חוזרת אחורה.'; game.sfx.boop(); wait = 1.4; t = 0; }
      draw(); const d = step(dt); if (d === 1) choose('L'); if (d === -1) choose('R');
    } });
  }
  function arriveHall(k) {
    Q.set('cart_done');
    Q.talk(k, COUSIN, [{ text: 'לקח לכם המון זמן! אבל הנה, ניצחתי במחבואים. ישבתי פה עם פנס כבוי ושמעתי את העטלפים שרים.', voice: null },
      { who: 'bats', text: 'שקט! חזרה! עוד פעם מההתחלה, והפעם לא הפוך. כלומר, כן הפוך. הדלת נפתחת רק למנגינה הנכונה.', voice: 'q4_bat1' },
      { run: () => batGame(k) }]);
  }
  // P4.6: the bats' tune on the crystals (Simon-style), played back with the crystal hammer
  function batGame(k) {
    const kid = kidOf(k), N = kid === 'gal' ? 6 : kid === 'or' ? 4 : 2;
    const X = [['#e24a4a', 262], ['#f2a93b', 330], ['#5cc46a', 392], ['#3a7bd5', 494], ['#a35fd6', 587]];
    const keysOf = ['x', 'y', 'b', 'a'];
    const tune = Array.from({ length: N }, (_, i) => (kid === 'gal' && (i === 2 || i === 4) ? null : Math.floor(Math.random() * 5)));
    for (let i = 0; i < N; i++) if (tune[i] === null) tune[i] = tune[i - 1];
    const el = K.overlay('#5b3e8f', `<div class="braid"><h3>🦇 מנגינת העטלפים</h3><p>מקשיבים למנגינה, ואז מנגנים אותה בפטיש הקריסטלים</p>
      <div class="xtal">${X.map(([col], i) => `<i style="background:${col}"><em>${i + 1}</em></i>`).join('')}</div><p class="msg big"></p>
      <div class="keys">${kb() ? 'חצים לבחור קריסטל · רווח לנגן' : 'מקל לבחור קריסטל · A לנגן'}</div></div>`);
    const xs = [...el.querySelectorAll('.xtal i')], msg = el.querySelector('.msg');
    let sel = 2, pos = 0, playing = true, done = false; const step = K.stepper(k);
    const flash = (i) => { xs[i].classList.add('on'); K.tone(X[i][1], 0.4, 'sine'); setTimeout(() => xs[i].classList.remove('on'), 300); };
    const markSel = () => xs.forEach((x, i) => { x.style.outline = i === sel ? '.5vh solid #fff' : 'none'; x.classList.toggle('hint', kid === 'shai' && !playing && i === tune[pos]); });
    const demo = () => { playing = true; msg.textContent = '🎵 מקשיבים...'; tune.forEach((n, i) => setTimeout(() => flash(n), 700 + i * 650)); setTimeout(() => { playing = false; msg.textContent = 'עכשיו אתם!'; markSel(); }, 900 + N * 650); };
    demo(); markSel();
    const strike = (i) => {
      if (playing || done) return; flash(i);
      if (i === tune[pos]) { pos++; if (pos >= N) { done = true; msg.textContent = 'בראבו!'; game.sfx.right(); setTimeout(() => { K.closeMG(el); finish(k); }, 1100); } }
      else { game.sfx.boop(); msg.textContent = 'עוד פעם מההתחלה!'; pos = 0; setTimeout(demo, 800); }
      markSel();
    };
    xs.forEach((x, i) => x.addEventListener('click', (e) => { e.stopPropagation(); sel = i; strike(i); }));
    K.setMG({ k, tick(dt) { const d = step(dt); if (d) { sel = Math.max(0, Math.min(4, sel - d)); markSel(); } if (K.pressed(k, 'a')) strike(sel); } });
  }
  function finish(k) {
    Q.set('spark4'); Q.give('spark4', { quiet: true }); game.sfx.party && game.sfx.party();
    if (ch1 && ch1.flySpark) ch1.flySpark(new THREE.Vector3(FALLS.x, FALLS.y + 6, FALLS.z));
    Q.talk(k, BATS, [
      { text: 'בראבו! סוף סוף מישהו ששר נכון!', voice: 'q4_bat2' },
      { who: 'pango', text: 'הקריסטל הזה מרדים כל מי ששומע אותו. כמעט נרדמתי פעמיים רק מלהחזיק אותו. קחו, אולי יעזור לכם.', voice: 'q4_pg3' }, { give: 'xsong' },
      { who: 'island', text: 'ניצוץ רביעי חוזר לפנס הגדול! ומנהרה סודית מובילה ישר אל צלע ההר, ליד הטירה.', voice: 'q4_n4' }, { shells: 8 },
      { who: 'cousin2', text: 'אני רץ לטירה לעזור לאבא! נתראה שם.', voice: null },
      { run: () => { Q.set('ch4_done'); Q.setChapter(5); K.active().forEach((kk, i) => { kk.holder.position.set(EXIT.x + i * 1.2, hY(EXIT.x + i * 1.2, EXIT.z), EXIT.z); kk.fy = undefined; }); } },
    ]);
  }

  // ---------- the secret tunnel by the castle: a crystal arch ----------
  const exitG = new THREE.Group(); scene.add(exitG);
  [[-2.2, 0, 2.2], [2.2, 0.6, 1.8], [0, 1.2, 2.6]].forEach(([dx, rot, s]) => K.loadModel('w4-crystal', s, 'height', 0.55).then((g) => { if (!g) return; g.position.set(EXIT.x + dx, hY(EXIT.x + dx, EXIT.z + 1.5), EXIT.z + 1.5); g.rotation.y = rot; exitG.add(g); }));
  { const m = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#160f1f' })); m.position.set(EXIT.x, EXIT.y + 0.02, EXIT.z + 1.4); m.rotation.y = Math.PI; exitG.add(m);
    const gl = K.halo('rgba(190,150,255,1)', 5); gl.position.set(EXIT.x, EXIT.y + 1.5, EXIT.z + 1); gl.material.opacity = 0.4; exitG.add(gl); }
  K.anims.push(() => { exitG.visible = F('ch4_done'); });

  // ---------- the chapter opens when someone walks up the path from the firefly tree ----------
  K.anims.push(() => {
    if (!on() || F('c4_intro') || Q.talking()) return;
    const kk = K.active().find((x) => Math.hypot(x.holder.position.x - a[0], x.holder.position.z - a[1]) < 10);
    if (kk) Q.talk(kk, NARR, [{ who: 'island', text: 'שביל צר עולה מהמנגרובים צפונה, אל עמק של מפלים. אבל הגשר בדרך קרוע.', voice: 'q4_n1' }, { set: 'c4_intro' }]);
  });

  // nearest {x, z} in a list to the lead kid, or the fallback when the list is empty
  const nearAt = (from, list, fb) => { let best = fb, d = Infinity; for (const p of list) { const dd = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0; if (dd < d) { d = dd; best = p; } } return { x: best.x, z: best.z }; };
  const STEPS = [
    { when: () => !F('c4_intro'), at: { x: a[0], z: a[1] }, goal: '💦 עלו לעמק המפלים, צפונה מעץ הגחליליות', hints: ['המפלים במערב, מעבר למנגרובים.', 'שטים או הולכים לאורך הנהר עד עץ הגחליליות.', 'מעץ הגחליליות יוצא שביל צפונה.'] },
    { when: () => !F('hopla_met'), at: { x: NEAR.x, z: NEAR.z }, goal: '🐒 מי צועק מהצד השני של התהום?', hints: ['הולכים בשביל עד הגשר הקרוע.', 'עומדים על שפת התהום.', 'ניגשים לגשר ולוחצים.'] },
    { when: () => lianas() < 3 && !Q.has('rope4') && !F('bridge4'), at: (from) => nearAt(from, LIANA_SPOTS.filter((p, i) => !Q.has(LIANAS[i])), NEAR), goal: () => `🌿 אספו ליאנות לחבל (${lianas()} מתוך 3)`, hints: ['הליאנות תלויות מהעצים לאורך השביל.', 'שתיים ליד תחילת השביל, אחת קרוב לגשר.', 'מחפשים את החבלים הירוקים הארוכים.'] },
    { when: () => lianas() === 3 && !Q.has('rope4') && !F('bridge4'), at: { x: NEAR.x, z: NEAR.z }, goal: '🪢 קלעו חבל ליד הגשר', hints: ['חוזרים לגשר הקרוע.', 'שמאל על האמצע, ימין על האמצע.', 'לוחצים לפי הסדר, לא מהר מדי ולא לאט מדי.'] },
    { when: () => !F('bridge4'), at: { x: NEAR.x, z: NEAR.z }, goal: '🌉 בנו את הגשר', hints: ['ניגשים לגשר עם החבל.', 'סופרים בקפיצות של 2.', '12 מטר, כל קרש 2 מטר.'] },
    { when: () => !Q.has('xhammer') && !F('falls_moved'), at: { x: HOPLA_AT.x, z: HOPLA_AT.z }, goal: '🏮 עזרו לפרופסור עם המכונה', hints: ['הפרופסור ליד בית העץ שמעשן בצבעים.', 'מה צריך לקרות קודם?', 'קודם מקפלים, ורק בסוף משחררים.'] },
    { when: () => !F('falls_moved'), at: { x: FALLS.x, z: FALLS.z - 6 }, goal: '💦 הסיטו את המפל הגדול', hints: ['המפל בצפון העמק.', 'המים הולכים לתעלה הפתוחה הנמוכה ביותר.', 'סוגרים את תעלה 1 ופותחים את התעלה שהולכת הצידה.'] },
    { when: () => !F('pango_ok'), at: { x: CAVE.x, z: CAVE.z }, goal: () => '🕳️ היכנסו למערה. מישהו שם מפחד', hints: ['הכניסה מאחורי המפל.', 'פנגו מפחד. מי הכי אמיצה במשפחה?', `מחליפים לשי (${sw()}) והיא שרה לו.`] },
    { when: () => !F('cart_done'), at: { x: CAVE.x, z: CAVE.z }, goal: '🛤️ סעו בעגלת המכרה', hints: ['ניגשים לכניסה למערה.', 'מסתכלים במפה של פנגו.', 'בכל צומת בוחרים לפי החץ הבא במפה.'] },
    { when: () => !F('ch4_done'), at: { x: CAVE.x, z: CAVE.z }, goal: '🦇 נגנו את מנגינת העטלפים', hints: ['ניגשים לכניסה למערה.', 'מקשיבים טוב לסדר.', 'אפשר לשיר את המנגינה בשקט לפני שמנגנים.'] },
  ];
  const G = K.goals(on, STEPS, DAD);
  return { update: (dt, t, mode) => K.update(dt, t, mode), goal: G.goal, hint: G.hint, target: G.target, busy: () => !!K.mg(),
    debug: { K, GORGE, NEAR, HOPLA_AT, FALLS, CAVE, LIANA_SPOTS, EXIT, mg: K.mg, bridge } };
}
