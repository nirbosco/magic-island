// Chapter 3, "The night market and Mango Harbor". At the market Chef Dubi, a weepy sun bear, lost his recipe book in
// the storm and Grandma is helping him cook; the kids gather the five pages and read him the recipe, and he gives them a
// shiny copper tray. A fallen tree blocks the road down to Mango Harbor (a lever and a jump rope move it). In town Dad
// waves from the top of the lighthouse: the door slammed shut and the key is with the mayor, a fat cat asleep on the
// town hall roof who only wakes for the smell of fish. Bonzo the hermit-crab mailman lives in a yogurt cup and tells
// the secret only once he has a proper shell (from Shmone the octopus, for a hat). They fish at the pier, crack the
// drawer code from the town clock, ride the weight lift up the lighthouse, bounce the last sunbeam into the lens with
// mirrors and the copper tray, and the third spark flies home. A road-sign test at the garage earns a motorbike licence.
import * as THREE from 'three';
import { storyKit } from './storykit.js';

const CSS = `
  .mg .lever svg, .mg .lift svg, .mg .mir svg, .mg .fish svg { background: #e8f4f8; }
`;

export function initChapter3(o) {
  const { scene, quest: Q, game, kids, heightAt, play, HARBOR: H, LHC, ROAD3, MARKET: M, barriers, castle, ch1 } = o;
  const K = storyKit(o);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const { F, kidOf, kb, btn, sw, bagKey } = K;
  const on = () => F('ch2_done');

  // ---------- items ----------
  [['page1', '📜', 'דף מתכונים'], ['page2', '📜', 'דף מתכונים'], ['page3', '📜', 'דף מתכונים'], ['page4', '📜', 'דף מתכונים'], ['page5', '📜', 'דף מתכונים'],
    ['tray', '🍽️', 'מגש נחושת מבריק'], ['rope', '🪢', 'חבל קפיצה'], ['bigshell', '🐚', 'קונכייה ענקית'], ['fish', '🐟', 'דג'],
    ['lhkey', '🗝️', 'מפתח המגדלור'], ['camera', '📷', 'מצלמה'], ['islandmap', '🗺️', 'מפת האי'], ['license', '🪪', 'רישיון אופנוע'], ['spark3', '✨', 'ניצוץ המגדלור']]
    .forEach(([id, ic, n]) => Q.item(id, ic, n));
  const PAGES = ['page1', 'page2', 'page3', 'page4', 'page5'];
  const pagesHeld = () => PAGES.filter((p) => Q.has(p)).length;

  // ---------- who speaks ----------
  const NARR = { who: 'island', name: 'קול האי', icon: '✨', color: '#c79a2e' };
  const CHEF = { who: 'chef', name: 'שף דובי', icon: '🐻', color: '#3b3b3b' };
  const GMA = { who: 'gma2', name: 'סבתא', icon: '👵', color: '#d4628a' };
  const BONZO = { who: 'bonzo', name: 'בונזו הדוור', icon: '🦀', color: '#e2552d' };
  const OCTO = { who: 'octo', name: 'שמונה התמנון', icon: '🐙', color: '#8e4ec6' };
  const MAYOR = { who: 'mayor', name: 'ראש העיר מיאו-טונג', icon: '🐱', color: '#e8912d' };
  const MECH = { who: 'mech', name: 'זיקית המכונאית', icon: '🦎', color: '#3a7bd5' };
  const DAD = { who: 'dad', name: 'אבא', icon: '📞', face: 'assets/face-dad.jpg', color: '#3d6fd8' };
  const hY = (x, z) => heightAt(x, z);

  // ---------- places ----------
  const P = (x, z) => ({ x, z, y: hY(x, z) });
  const CHEF_AT = P(207.1, 76.8), GMA_AT = P(205.2, 80.6), TOYS_AT = P(203.6, 81.6);
  const TREE_AT = (() => { const [a, b] = [ROAD3[0], ROAD3[1]]; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, dx: b[0] - a[0], dz: b[1] - a[1] }; })();
  { const L = Math.hypot(TREE_AT.dx, TREE_AT.dz); TREE_AT.dx /= L; TREE_AT.dz /= L; TREE_AT.y = hY(TREE_AT.x, TREE_AT.z); }
  const HALL = P(H.x, H.z + 15), HALL_FRONT = P(H.x, H.z + 9);
  const POST = P(H.x - 17, H.z + 3), BONZO_AT = P(H.x - 13, H.z + 2.5);
  const GARAGE = P(H.x + 18, H.z + 7), MECH_AT = P(H.x + 14, H.z + 5);
  const PIER = P(H.x + 6, H.z - 17);
  const toTown = { x: H.x - LHC.x, z: H.z - LHC.z }; { const L = Math.hypot(toTown.x, toTown.z); toTown.x /= L; toTown.z /= L; }
  const LH = P(LHC.x, LHC.z), DOOR = P(LHC.x + toTown.x * 3.6, LHC.z + toTown.z * 3.6);
  const OCTO_AT = { x: 25.5, z: -67.5 };

  // ---------- 3A: the night market ----------
  K.loadModel('npc-chef', 2.1).then((g) => { if (!g) return; g.position.set(CHEF_AT.x, CHEF_AT.y, CHEF_AT.z); g.rotation.y = Math.atan2(M.x - CHEF_AT.x, M.z - CHEF_AT.z); scene.add(g); chef.g = g; });
  const chef = { g: null };
  const tears = [0, 1].map(() => { const s = K.emojiSprite('💧', 0.28); scene.add(s); return s; });
  K.anims.push((dt, t) => {
    if (!chef.g) return; chef.g.visible = on();
    const sad = !F('tray_got'), talk = K.speaking(CHEF.name);
    chef.g.position.y = CHEF_AT.y + Math.abs(Math.sin(t * (talk ? 8 : 1.6))) * (talk ? 0.08 : 0.03);
    chef.g.rotation.z = sad ? Math.sin(t * 2.2) * 0.04 : 0;
    tears.forEach((s, i) => { s.visible = on() && sad; const u = (t * 0.8 + i * 0.5) % 1; s.position.set(CHEF_AT.x + (i ? 0.25 : -0.25), CHEF_AT.y + 1.75 - u * 1.2, CHEF_AT.z + 0.35); s.material.opacity = 1 - u; });
  });
  // Grandma: no model yet (photos still to come), so a warm figure and a name tag
  const gma = new THREE.Group(); gma.position.set(GMA_AT.x, GMA_AT.y, GMA_AT.z); scene.add(gma);
  { const f = K.emojiSprite('👵', 1.5); f.position.y = 0.85; const tag = K.nameTag('👵 סבתא', '#d4628a'); tag.position.y = 2.1; const sp = K.emojiSprite('🥄', 0.45); sp.position.set(0.5, 0.8, 0); gma.add(f, tag, sp); }
  K.anims.push((dt, t) => { gma.visible = on(); gma.children[0].position.y = 0.85 + Math.abs(Math.sin(t * 2.4)) * 0.05; gma.children[2].rotation && (gma.children[2].material.rotation = Math.sin(t * 5) * 0.6); });

  Q.addNPC({ ...GMA, pos: new THREE.Vector3(GMA_AT.x, 0, GMA_AT.z), r: 3.6, priority: true,
    ok: () => on() && !F('gma2_met'), label: '👵 סבתא!',
    talk: [
      { text: 'ילדים שלי! איזה מזל שאתם פה. אני עוזרת לשף, אבל הוא בלי הספר שלו. ראיתם את סבא?', voice: 'q3_gm1' },
      { choices: [{ text: '👴 הוא בבקתת הדייג, והוא בסדר!' }] },
      { text: 'הוא בסדר? הוא דג ושולח לי דרישת שלום? אוי, הלב שלי. עכשיו אני יכולה לבשל בשקט.', voice: 'q3_gm2' },
      { set: 'gma2_met' }, { shells: 3 },
    ] });

  // five recipe pages scattered round the market
  const PAGE_SPOTS = [[M.x - 7.2, M.z + 1.5], [M.x + 10.5, M.z - 9], [M.x - 11, M.z - 7.5], [M.x - 4, M.z + 12.5], [M.x + 13.5, M.z + 9.5]];
  PAGES.forEach((id, i) => K.pickup(id, PAGE_SPOTS[i][0], PAGE_SPOTS[i][1], { when: () => on() && F('chef_met') && !F('tray_got') && !Q.has(id) && !F(`got_${id}`), onTake: () => { Q.set(`got_${id}`); game.toast(`📜 דף מתכונים ${pagesHeld()} מתוך 5`, 1800); } }));

  const RECIPE = {
    gal: [
      { text: '"שופכים חצי כוס ___ קוקוס." איזו מילה חסרה?', options: ['חלב', 'אבן', 'חול', 'נייר'], answer: 'חלב' },
      { text: '"חותכים שני מנגו ___ לקוביות קטנות."', options: ['בשלים', 'כחולים', 'רועשים', 'מעופפים'], answer: 'בשלים' },
      { text: '"מבשלים על אש ___ במשך עשר דקות, ובוחשים."', options: ['קטנה', 'ירוקה', 'מצחיקה', 'רטובה'], answer: 'קטנה' },
    ],
    or: [
      { text: '"תביאי לי את הצנצנת של הסוכר!" על איזו צנצנת כתוב סוכר?', options: ['מלח', 'סוכר', 'קמח', 'אורז'], answer: 'סוכר' },
      { text: '"עכשיו ג\'ינג\'ר, רק קצת."', options: ['שום', 'בצל', 'ג\'ינג\'ר', 'פלפל'], answer: 'ג\'ינג\'ר' },
      { text: '"ולסיום קינמון, בשביל הריח."', options: ['קפה', 'קינמון', 'כורכום', 'תה'], answer: 'קינמון' },
    ],
    shai: [
      { text: 'שי, השף צריך משהו צהוב וחמוץ!', options: ['🍓', '🍋', '🥥', '🍇'], answer: '🍋', speak: true },
      { text: 'עכשיו משהו כתום ומתוק!', options: ['🥦', '🍆', '🥭', '🧅'], answer: '🥭', speak: true },
      { text: 'ובסוף, משהו עגול וחום, עם מים בפנים!', options: ['🥥', '🍌', '🍅', '🌶️'], answer: '🥥', speak: true },
    ],
  };
  Q.addNPC({ ...CHEF, pos: new THREE.Vector3(CHEF_AT.x, 0, CHEF_AT.z), r: 3.8, priority: true,
    ok: () => on() && !F('tray_got'),
    label: () => (pagesHeld() === 5 ? '📜 להקריא לשף את המתכון' : '🐻 לדבר עם השף'),
    talk: (c) => (pagesHeld() === 5 ? [
      { text: 'תקריאו לי, אני מבשל. ואל תגידו לי אם זה יוצא רע.', voice: 'q3_ch2' },
      ...K.quiz(RECIPE[c.kid].map((q) => ({ ...q, who: 'chef' })), { retry: 'אוי, זה לא נשמע נכון. עוד פעם?' }),
      { text: 'מרק המנגו של סבתא שלי! קחו את המגש הזה, תראו כמה הוא מבריק. אפשר לראות בו את השפם שלי. אה, אין לי שפם.', voice: 'q3_ch3' },
      ...PAGES.map((p) => ({ take: p })), { give: 'tray' }, { set: 'tray_got' }, { shells: 5 },
    ] : [{ text: 'הסערה העיפה את ספר המתכונים שלי. הדפים התפזרו בכל השוק. בלי ספר אני סתם דוב עם מחבת.', voice: 'q3_ch1' }, { set: 'chef_met' }]) });

  // the toy stall sells a jump rope for 5 shells
  Q.addNPC({ who: 'toys', name: 'דוכן הצעצועים', icon: '🪁', color: '#e07a2e', pos: new THREE.Vector3(TOYS_AT.x, 0, TOYS_AT.z), r: 3, priority: true,
    ok: () => on() && F('tree_seen') && !Q.has('rope') && !F('tree_moved'), label: '🪢 לקנות חבל קפיצה (5 צדפים)',
    talk: (c) => (game.shells(c.k.player) >= 5 ? [{ who: 'island', text: 'חבל קפיצה ארוך וחזק. בדיוק מה שצריך למנוף!', voice: null }, { run: (cx) => game.spend(cx.k.player, 5) }, { give: 'rope' }]
      : [{ who: 'island', text: 'חבל הקפיצה עולה 5 צדפים. אפשר למצוא צדפים בחוף, או לענות על שאלות בדוכנים.', voice: null }]) });

  // ---------- 3B: the fallen tree on the road down to the harbor ----------
  const NRM = { x: -TREE_AT.dz, z: TREE_AT.dx };
  barriers.push({ ax: TREE_AT.x - NRM.x * 12, az: TREE_AT.z - NRM.z * 12, bx: TREE_AT.x + NRM.x * 12, bz: TREE_AT.z + NRM.z * 12, w: 1.1, locked: () => !F('tree_moved') });
  const fallen = { g: null, roll: 0 };
  K.loadModel('log', 11, 'length').then((g) => { if (!g) return; fallen.g = g; g.position.set(TREE_AT.x, TREE_AT.y, TREE_AT.z); g.rotation.y = Math.atan2(NRM.x, NRM.z) + Math.PI / 2; g.scale.multiplyScalar(1.6); scene.add(g); });
  K.anims.push((dt) => {
    const g = fallen.g; if (!g) return;
    if (F('tree_moved') && fallen.roll < 1) fallen.roll = Math.min(1, fallen.roll + dt * 0.5);
    const off = F('tree_moved') ? (fallen.roll || 1) * 9 : 0;
    g.position.set(TREE_AT.x + NRM.x * off, TREE_AT.y - (F('tree_moved') ? fallen.roll * 0.5 : 0), TREE_AT.z + NRM.z * off);
  });
  Q.addNPC({ who: 'tree', name: 'העץ שנפל', icon: '🌳', pos: new THREE.Vector3(TREE_AT.x - TREE_AT.dx * 3, 0, TREE_AT.z - TREE_AT.dz * 3), r: 6, priority: true,
    ok: () => on() && !F('tree_moved'),
    label: () => (Q.has('rope') ? '🪵 להזיז את העץ במנוף' : '🌳 עץ ענק חוסם את הדרך'),
    talk: () => (Q.has('rope') ? [{ then: (c) => leverGame(c.k, () => Q.talk(c.k, NARR, [{ who: 'island', text: 'העץ זז! הדרך לנמל המנגו פתוחה.', voice: 'q3_n4' }, { take: 'rope' }, { set: 'tree_moved' }, { shells: 4 }])) }]
      : [{ who: 'island', text: 'הדרך לנמל המנגו חסומה. עץ ענק נפל עליה בסערה. אולי בעזרת מנוף? בול עץ, סלע, וחבל קפיצה מדוכן הצעצועים.', voice: 'q3_n2' }, { set: 'tree_seen' }]) });
  // P3.2 the lever: where does the rock (the pivot) go so the heavy trunk lifts?
  function leverGame(k, win) {
    const kid = kidOf(k), SL = [150, 230, 310, 390];
    const ok = (i) => (kid === 'gal' ? i === 0 : kid === 'or' ? i <= 1 : true);
    const el = K.overlay('#7a5a2e', `<div class="lever"><h3>🪵 המנוף</h3><p>${kid === 'gal' ? 'איפה לשים את הסלע כדי שהכי קל להרים את העץ?' : kid === 'or' ? 'שימי את הסלע, ואז קפצי על הקצה של הקרש!' : 'שי, לחצי וכולם דוחפים יחד!'}</p>
      <svg width="600" height="250" viewBox="0 0 600 250"><rect x="0" y="210" width="600" height="40" fill="#b9d98a"/>
      <g class="trunk"><rect x="30" y="150" width="110" height="60" rx="28" fill="#8a5a2b"/><circle cx="60" cy="180" r="18" fill="#b07a3a"/></g>
      <g class="plank"><rect x="60" y="138" width="500" height="14" rx="6" fill="#c9a26b"/></g>
      <g class="rock"><path d="M-34 210 L0 151 L34 210 Z" fill="#8f8a80"/></g>
      <text class="kid" x="545" y="128" font-size="40" text-anchor="middle">${kid === 'gal' ? '🧒' : '👧'}</text></svg>
      <p class="msg big"></p><div class="keys">${K.kb() ? 'חצים להזיז את הסלע' : 'מקל להזיז את הסלע'} · ${btn('a')} ${kid === 'or' ? 'לקפוץ' : 'לדחוף'}</div></div>`);
    const rock = el.querySelector('.rock'), plank = el.querySelector('.plank'), trunk = el.querySelector('.trunk'), msg = el.querySelector('.msg');
    let sel = 3, done = false; const step = K.stepper(k);
    const draw = (tilt = 0) => { rock.setAttribute('transform', `translate(${SL[sel]},0)`); plank.setAttribute('transform', `rotate(${tilt} ${SL[sel]} 145)`); trunk.setAttribute('transform', `translate(0,${tilt > 0 ? -tilt * 2.4 : 0})`); };
    draw();
    function push() {
      if (done) return;
      if (ok(sel)) { done = true; game.sfx.right(); let a = 0; const iv = setInterval(() => { a = Math.min(14, a + 1); draw(a); if (a >= 14) clearInterval(iv); }, 40); msg.textContent = kid === 'gal' ? 'נכון! כשהסלע קרוב לעץ, הצד הארוך של הקרש עושה את כל העבודה.' : 'הופ! העץ זז!'; setTimeout(() => { K.closeMG(el); win(); }, 1800); }
      else { game.sfx.boop(); draw(3); setTimeout(() => draw(0), 300); msg.textContent = 'כבד מדי! אולי להזיז את הסלע קרוב יותר לעץ?'; }
    }
    el.addEventListener('click', () => push());
    K.setMG({ k, tick(dt) { const d = step(dt); if (d && !done) { sel = Math.max(0, Math.min(3, sel - d)); draw(); msg.textContent = ''; } if (K.pressed(k, 'a') || K.pressed(k, 'x')) push(); } });
  }

  // ---------- Mango Harbor: buildings, signs and a lively square ----------
  const town = new THREE.Group(); scene.add(town);
  const place = (file, size, x, z, faceX, faceZ, by = 'height', tint = null, dim = 1) => K.loadModel(file, size, by, dim).then((g) => {
    if (!g) return null; g.position.set(x, hY(x, z), z); g.rotation.y = Math.atan2(faceX - x, faceZ - z);
    if (tint) g.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color(tint)); } });
    town.add(g); return g;
  });
  const hall = { g: null, top: 9 };
  place('h-townhall', 11, HALL.x, HALL.z, H.x, H.z - 10).then((g) => { if (!g) return; hall.g = g; g.traverse((m) => { if (m.isMesh && m.material.color) m.material.color.setScalar(0.6); }); hall.top = new THREE.Box3().setFromObject(g).max.y; });
  const lh = { g: null, top: 22 };
  place('h-lighthouse', 24, LH.x, LH.z, H.x, H.z).then((g) => { if (!g) return; lh.g = g; g.traverse((m) => { if (m.isMesh && m.material.color) m.material.color.setScalar(0.78); }); lh.top = new THREE.Box3().setFromObject(g).max.y; });
  const SHOPS = [
    ['w2-shophouse', 7, POST.x, POST.z, 'דואר', 'POST', '#e2552d'], ['w2-house', 6.5, H.x - 13, H.z - 9, 'גלידה', 'ICE CREAM', '#ff7eb6'],
    ['w2-shophouse', 7, GARAGE.x, GARAGE.z, 'מוסך', 'GARAGE', '#3a7bd5'], ['w2-house', 6.5, H.x + 15, H.z - 8, 'כבאות', 'FIRE STATION', '#d62828'],
    ['w2-shophouse', 7, H.x - 10, H.z + 14, 'מאפייה', 'BAKERY', '#c47f2c'],
  ];
  SHOPS.forEach(([f, s, x, z, he, en, col], i) => {
    place(f, s, x, z, H.x, H.z, 'height', i === 3 ? '#ffb0a0' : null);
    const d = { x: H.x - x, z: H.z - z }, L = Math.hypot(d.x, d.z); const sx = x + d.x / L * 4.2, sz = z + d.z / L * 4.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2), new THREE.MeshStandardMaterial({ color: '#555' })); post.position.set(sx, hY(sx, sz) + 1.1, sz); town.add(post);
    const sg = K.sign(he, en, col); sg.position.set(sx, hY(sx, sz) + 2.5, sz); sg.rotation.y = Math.atan2(d.x, d.z); town.add(sg);
  });
  place('tuktuk', 3, H.x - 4, H.z - 6, H.x + 10, H.z - 5, 'length'); place('tuktuk', 3, H.x + 7, H.z + 8, H.x, H.z + 20, 'length');
  // lamp posts round the square, and a pier into the sea
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = H.x + Math.cos(a) * 9, z = H.z + Math.sin(a) * 9;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2), new THREE.MeshStandardMaterial({ color: '#2f3b45', metalness: 0.4 })); pole.position.set(x, hY(x, z) + 1.6, z);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffc56b', emissiveIntensity: 1.6 })); lamp.position.set(x, hY(x, z) + 3.3, z);
    town.add(pole, lamp);
  }
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#8b6440', roughness: 0.85 }), pier = new THREE.Group();
    for (let i = 0; i < 22; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.85), wood); b.position.set(0, 0, -i * 0.9); b.receiveShadow = true; pier.add(b); if (i % 3 === 0) for (const sx of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4), wood); p.position.set(sx, -1.6, -i * 0.9); pier.add(p); } }
    pier.position.set(PIER.x, 1.35, PIER.z + 1); town.add(pier);
  }
  K.anims.push(() => { town.visible = true; });

  // Dad up on the lighthouse balcony, waving for help
  const dad = K.actor('npc-dad-anim', [['idle', 'idle'], ['walk', 'walk'], ['big_wave', 'wave'], ['hands_open', 'talk'], ['passion', 'talk2'], ['phone', 'phone'], ['help', 'help']]);
  K.anims.push((dt, t) => {
    const g = dad.g; if (!dad.ready) return;
    if (F('ch3_done')) { g.visible = true; g.position.set(castle.x + 4, castle.y - 19 + 0.05, castle.z - 6); K.faceTo(g, castle.x, castle.z - 30, dt); dad.play(K.speaking('אבא') ? 'talk' : 'idle'); return; }
    g.visible = on();
    if (!F('dad_found')) { // on the balcony, near the top
      const r = 1.9; g.position.set(LH.x + toTown.x * r, LH.y + lh.top * 0.0 + (lh.top - LH.y) * 0.74, LH.z + toTown.z * r); g.rotation.y = Math.atan2(toTown.x, toTown.z);
      const n = K.nearest(LH.x, LH.z); dad.play(n && n.d < 60 ? (K.speaking('אבא') ? 'phone' : 'help') : 'idle');
    } else {
      g.position.set(DOOR.x + toTown.x * 1.4, DOOR.y, DOOR.z + toTown.z * 1.4);
      const n = K.nearest(g.position.x, g.position.z); if (n) K.faceTo(g, n.k.holder.position.x, n.k.holder.position.z, dt);
      dad.play(K.speaking('אבא') ? 'talk' : 'idle');
    }
  });
  // reaching town: Dad calls through the shell
  K.anims.push(() => {
    if (!on() || !F('tree_moved') || F('c3_harbor') || Q.talking()) return;
    const k = K.active().find((kk) => Math.hypot(kk.holder.position.x - H.x, kk.holder.position.z - H.z) < H.r);
    if (k) Q.talk(k, DAD, [{ text: 'הנה אתם! אני רואה אתכם מלמעלה! הדלת של המגדלור נטרקה, והמפתח אצל ראש העיר. בהצלחה איתו.', voice: 'q3_d1' }, { set: 'c3_harbor' }]);
  });

  // ---------- Bonzo the hermit crab mailman, living in a yogurt cup ----------
  const bonzo = { cup: null, home: null };
  K.loadModel('w3-crab', 0.55, 'length').then((g) => { if (!g) return; bonzo.cup = new THREE.Group(); bonzo.cup.add(g);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.55, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#f7f7f2', side: THREE.DoubleSide, roughness: 0.4 })); cup.position.set(0, 0.35, -0.15); cup.rotation.x = 0.5; bonzo.cup.add(cup);
    const lbl = K.emojiSprite('🥛', 0.35); lbl.position.set(0, 0.65, 0.1); bonzo.cup.add(lbl);
    bonzo.cup.position.set(BONZO_AT.x, BONZO_AT.y, BONZO_AT.z); bonzo.cup.rotation.y = Math.atan2(H.x - BONZO_AT.x, H.z - BONZO_AT.z); scene.add(bonzo.cup); });
  K.loadModel('npc-bonzo', 1.0).then((g) => { if (!g) return; bonzo.home = g; g.position.set(BONZO_AT.x, BONZO_AT.y, BONZO_AT.z); g.rotation.y = Math.atan2(H.x - BONZO_AT.x, H.z - BONZO_AT.z); scene.add(g); });
  const bTag = K.nameTag('🦀 בונזו', '#e2552d', 1.8); bTag.position.set(BONZO_AT.x, BONZO_AT.y + 1.6, BONZO_AT.z); scene.add(bTag);
  K.anims.push((dt, t) => {
    const home = F('bonzo_home'); bTag.visible = on() && !F('lh_lit');
    if (bonzo.cup) { bonzo.cup.visible = on() && !home; bonzo.cup.rotation.z = Math.sin(t * 3) * 0.08; }
    if (bonzo.home) { bonzo.home.visible = on() && home; bonzo.home.rotation.y += home ? dt * 0.6 : 0; }
  });
  Q.addNPC({ ...BONZO, pos: new THREE.Vector3(BONZO_AT.x, 0, BONZO_AT.z), r: 3.4, priority: true,
    ok: () => on() && F('tree_moved') && !F('bonzo_home'),
    label: () => (Q.has('bigshell') ? '🐚 לתת לבונזו בית חדש' : '🦀 לדבר עם בונזו'),
    talk: () => (Q.has('bigshell') ? [
      { text: 'וואו. תראו אותי. מרווח, מבריק, מכובד! תודה. וסוד קטן בשבילכם: ראש העיר מתעורר רק מריח של דג.', voice: 'q3_bz2' },
      { take: 'bigshell' }, { set: 'bonzo_home' }, { shells: 4 },
    ] : [{ text: 'דוור בכוס יוגורט! מי יכבד אותי ככה? אני לא מחלק אף מכתב עד שיהיה לי בית אמיתי.', voice: 'q3_bz1' }, { set: 'bonzo_met' },
      { who: 'island', text: 'קונכייה ענקית וריקה... אולי אצל שמונה התמנון, באבדות ומציאות של הים, ליד הספינה הטבועה במפרץ?', voice: null }]) });
  // Shmone trades the giant shell for a hat
  const octoHat = K.emojiSprite('🎩', 0.9); octoHat.position.set(OCTO_AT.x, -1.2, OCTO_AT.z); octoHat.visible = false; scene.add(octoHat);
  K.anims.push(() => { octoHat.visible = F('octo_hat'); });
  Q.addNPC({ ...OCTO, pos: new THREE.Vector3(OCTO_AT.x, 0, OCTO_AT.z), r: 5, priority: true,
    ok: () => on() && F('bonzo_met') && !F('octo_hat'), label: '🐙 לבקש משמונה קונכייה',
    talk: [
      { text: 'קונכייה ענקית? יש לי! אבל יש לי שמונה ידיים וראש אחד, ואין לו כובע. זה לא הוגן.', voice: null },
      { choices: [{ text: '🎩 לתת לו את כובע הקוסם מהקופים' }] },
      { text: 'כובע של קוסם! עכשיו אני תמנון קוסם. אברה-קדברה, הנה הקונכייה.', voice: null },
      { set: 'octo_hat' }, { give: 'bigshell' }, { shells: 3 },
    ] });

  // ---------- 3C: fishing at the pier, the mayor, and the lighthouse ----------
  Q.addNPC({ who: 'pier', name: 'הרציף', icon: '🎣', color: '#2a6f97', pos: new THREE.Vector3(PIER.x, 0, PIER.z + 3), r: 4.5, priority: true,
    ok: () => on() && F('bonzo_home') && !Q.has('fish') && !F('mayor_awake'),
    label: () => (Q.has('rod') ? '🎣 לדוג עם החכה של סבא' : '🎣 צריך חכה'),
    talk: () => (Q.has('rod') ? [{ then: (c) => fishGame(c.k, () => { Q.give('fish'); game.sfx.catch(); game.toast('🐟 דג! ראש העיר יריח אותו מרחוק', 2600); }) }]
      : [{ who: 'island', text: 'בלי חכה אי אפשר לדוג. לסבא בנהר יש חכה.', voice: null }]) });
  function fishGame(k, win) {
    const kid = kidOf(k), windowS = kid === 'gal' ? 0.75 : kid === 'or' ? 1.0 : 1.8;
    const el = K.overlay('#2a6f97', `<div class="fish"><h3>🎣 דיג ברציף</h3><p>מחכים שהמצוף יקפוץ, ואז לוחצים ${btn('a')} מהר!</p>
      <svg width="560" height="220" viewBox="0 0 560 220"><rect width="560" height="220" fill="#7fc8d8"/><path d="M0 70 Q70 60 140 70 T280 70 T420 70 T560 70 V220 H0Z" fill="#2b8f9e"/>
      <line x1="40" y1="0" x2="280" y2="70" stroke="#eee" stroke-width="2"/><text class="bob" x="280" y="84" font-size="34" text-anchor="middle">🔴</text><text class="fishy" x="280" y="160" font-size="44" text-anchor="middle" opacity="0">🐟</text></svg>
      <p class="msg big"></p></div>`);
    const bob = el.querySelector('.bob'), fishy = el.querySelector('.fishy'), msg = el.querySelector('.msg');
    let tWait = 1.5 + Math.random() * 2.5, bite = 0, done = false, time = 0;
    function press() {
      if (done) return;
      if (bite > 0) { done = true; fishy.setAttribute('opacity', 1); fishy.setAttribute('y', 60); msg.textContent = 'תפסתם דג!'; game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); }, 1400); }
      else { msg.textContent = 'מוקדם מדי! הדג נבהל. מחכים שוב...'; game.sfx.boop(); tWait = 1.5 + Math.random() * 2.5; }
    }
    el.addEventListener('click', press);
    K.setMG({ k, tick(dt) {
      time += dt; if (done) return;
      if (bite > 0) { bite -= dt; bob.setAttribute('y', 96); fishy.setAttribute('opacity', 0.5); if (bite <= 0) { msg.textContent = 'הדג ברח! עוד פעם...'; tWait = 1.5 + Math.random() * 2.5; fishy.setAttribute('opacity', 0); } }
      else { bob.setAttribute('y', 84 + Math.sin(time * 3) * 2); tWait -= dt; if (tWait <= 0) { bite = windowS; msg.textContent = '!!!'; K.tone(880, 0.15); } }
      if (K.pressed(k, 'a') || K.pressed(k, 'x')) press();
    } });
  }
  // the mayor asleep on the town hall roof
  const mayor = { g: null };
  K.loadModel('npc-mayor', 1.4).then((g) => { if (!g) return; mayor.g = g; scene.add(g); });
  const zzz = K.emojiSprite('💤', 0.8); scene.add(zzz);
  K.anims.push((dt, t) => {
    const g = mayor.g; const roof = HALL.y + (hall.top - HALL.y) * 0.55; zzz.visible = on() && !F('mayor_awake') && !!g;
    if (!g) return; g.visible = on();
    g.position.set(HALL.x + 2.8, roof, HALL.z - 2.6); g.rotation.y = Math.atan2(0, -1);
    g.scale.y = (F('mayor_awake') ? 1 : 0.92 + Math.sin(t * 1.2) * 0.03) * (g.userData.sy ||= g.scale.y);
    zzz.position.set(HALL.x + 3.4, roof + 1.7 + Math.sin(t * 1.5) * 0.2, HALL.z - 2.6); zzz.material.opacity = 0.6 + Math.sin(t * 2) * 0.3;
  });
  const CODE = {
    gal: [{ text: 'השעון על בית העירייה עצר ב-4:15. הקוד הוא השעה, הדקות, ומה שיוצא כשמחברים אותן.', options: ['4, 15, 11', '4, 15, 19', '15, 4, 19', '4, 51, 55'], answer: '4, 15, 19' }],
    or: [{ text: 'על השעון יש 🐴🐴🐴 🐘🐘 🐦🐦🐦🐦. הקוד: כמה סוסים, כמה פילים, וכמה ציפורים.', options: ['2, 3, 4', '3, 2, 4', '3, 4, 2', '4, 2, 3'], answer: '3, 2, 4' }],
    shai: [
      { text: 'שי, בשעון יש שלושה צבעים: אדום, כחול וצהוב. איזה צבע ראשון?', options: ['🟢', '🔴', '🔵', '🟡'], answer: '🔴', speak: true },
      { text: 'ואחריו, כחול!', options: ['🔵', '🟡', '🔴', '🟢'], answer: '🔵', speak: true },
      { text: 'ובסוף, צהוב!', options: ['🔴', '🟢', '🟡', '🔵'], answer: '🟡', speak: true },
    ],
  };
  Q.addNPC({ ...MAYOR, pos: new THREE.Vector3(HALL_FRONT.x, 0, HALL_FRONT.z), r: 6, priority: true,
    ok: () => on() && F('bonzo_home') && !Q.has('lhkey') && !F('dad_found'),
    label: () => (Q.has('fish') ? '🐟 להעיר את ראש העיר עם הדג' : '🐱 ראש העיר ישן על הגג'),
    talk: (c) => (Q.has('fish') ? [
      { text: 'מיאו... זה דג? אני ראש עיר עסוק מאוד. המפתח במגירה. הקוד? אני זוכר רק שהוא קשור לשעון.', voice: 'q3_mc1' },
      { take: 'fish' }, { set: 'mayor_awake' },
      ...K.quiz(CODE[c.kid].map((q) => ({ ...q, who: 'mayor' })), { retry: 'מיאו? המגירה לא נפתחת. עוד פעם.' }),
      { text: 'נכון. קחו את המפתח. ועכשיו, תנו לראש העיר לישון.', voice: 'q3_mc2' }, { give: 'lhkey' }, { shells: 4 },
    ] : [{ who: 'island', text: 'ראש העיר ישן על הגג ונוחר. שום רעש לא מעיר אותו.', voice: null }]) });

  // the lighthouse door, the weight lift (P3.5), Dad, and the last sunbeam (P3.6)
  Q.addNPC({ who: 'lhdoor', name: 'דלת המגדלור', icon: '🗼', color: '#d62828', pos: new THREE.Vector3(DOOR.x, 0, DOOR.z), r: 4, priority: true,
    ok: () => on() && F('c3_harbor') && !F('lh_lit'),
    label: () => (F('dad_found') ? '🔆 לכוון את קרן השמש אל העדשה' : Q.has('lhkey') ? '🗝️ לפתוח את דלת המגדלור' : '🚪 הדלת נעולה'),
    talk: () => {
      if (F('dad_found')) return [{ then: (c) => mirrorGame(c.k, () => lightUp(c.k)) }];
      if (!Q.has('lhkey')) return [{ who: 'island', text: 'הדלת נעולה. אבא אמר שהמפתח אצל ראש העיר.', voice: null }];
      return [
        { who: 'island', text: 'המדרגות במגדלור קרסו. נשארה רק מעלית חבלים ישנה, עם סל לארגזים.', voice: 'q3_n5' },
        { then: (c) => liftGame(c.k, () => Q.talk(c.k, DAD, [
          { take: 'lhkey' }, { set: 'dad_found' },
          { text: 'ידעתי שתגיעו. רק לא ידעתי מתי. אכלתי את כל הבננות מהתיק.', voice: 'q3_d2' },
          { text: 'העדשה כבויה, והניצוץ תקוע בפנים. מהר, השמש שוקעת! צריך להחזיר את הקרן האחרונה אל העדשה.', voice: 'q3_d3' },
          { then: (cx) => mirrorGame(cx.k, () => lightUp(cx.k)) },
        ])) },
      ];
    } });
  function liftGame(k, win) {
    const kid = kidOf(k);
    if (kid === 'shai') {
      const el = K.overlay('#d62828', `<h3>🧺 מעלית המשקולות</h3><p>שי, איזה ארגז כבד יותר?</p><div class="row"><div class="card" data-i="0">🪶<small>קל</small></div><div class="card" data-i="1">📦<small>כבד</small></div></div>`);
      const cards = [...el.querySelectorAll('.card')]; let sel = 0; const step = K.stepper(k); const draw = () => cards.forEach((c, i) => c.classList.toggle('sel', i === sel)); draw();
      const pick = (i) => { if (i === 1) { game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); }, 800); } else { game.sfx.boop(); cards[0].classList.add('shake'); setTimeout(() => cards[0].classList.remove('shake'), 400); } };
      el.addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) pick(+c.dataset.i); });
      K.setMG({ k, tick(dt) { const d = step(dt); if (d) { sel = Math.max(0, Math.min(1, sel + d)); draw(); } if (K.pressed(k, 'a')) pick(sel); } });
      return;
    }
    const base = 55, max = kid === 'gal' ? 60 : 70, live = kid === 'or';
    const el = K.overlay('#d62828', `<div class="lift"><h3>🧺 מעלית המשקולות</h3><p>בסל: גל ואור, ${base} קילו ביחד. צריך שהצד של הארגזים יהיה קצת יותר כבד, כדי שהמעלית תעלה לאט ובבטחה.</p>
      <svg width="420" height="230" viewBox="0 0 420 230"><circle cx="210" cy="30" r="22" fill="#8a8a8a"/><line class="l1" x1="100" y1="30" x2="100" y2="140" stroke="#555" stroke-width="3"/><line class="l2" x1="320" y1="30" x2="320" y2="140" stroke="#555" stroke-width="3"/>
      <g class="b1"><rect x="60" y="140" width="80" height="50" rx="8" fill="#c9a26b"/><text x="100" y="176" font-size="30" text-anchor="middle">🧒👧</text></g>
      <g class="b2"><rect x="280" y="140" width="80" height="50" rx="8" fill="#9b7a4c"/><text class="w" x="320" y="174" font-size="22" text-anchor="middle" fill="#fff">0</text></g></svg>
      <p class="msg big"></p><div class="keys">${btn('a')} ארגז 5 · ${btn('x')} ארגז 10 · ${btn('y')} ארגז 20 · ${btn('b')} למשוך בחבל!</div></div>`);
    const b1 = el.querySelector('.b1'), b2 = el.querySelector('.b2'), wt = el.querySelector('.w'), msg = el.querySelector('.msg');
    const crates = []; let done = false;
    const total = () => crates.reduce((a, b) => a + b, 0);
    const draw = (show) => { wt.textContent = `${total()} ק״ג`; const d = show ? Math.max(-40, Math.min(40, (total() - base) * 2)) : 0; b1.setAttribute('transform', `translate(0,${-d})`); b2.setAttribute('transform', `translate(0,${d})`); };
    draw(live);
    function pull() {
      if (done) return; const w = total(); draw(true);
      if (w > base && w <= max) { done = true; msg.textContent = 'המעלית עולה לאט ובבטחה!'; game.sfx.right(); let y = 0; const iv = setInterval(() => { y = Math.min(80, y + 3); b1.setAttribute('transform', `translate(0,${-y})`); if (y >= 80) clearInterval(iv); }, 40); setTimeout(() => { K.closeMG(el); win(); }, 2000); }
      else if (w <= base) { msg.textContent = w === base ? 'שקול בדיוק! זה לא זז. צריך עוד קצת.' : 'כבד מדי בצד שלנו! צריך עוד ארגזים.'; game.sfx.boop(); }
      else { msg.textContent = 'וואו, מהר מדי! הארגזים נפלו. מתחילים שוב.'; game.sfx.boop(); crates.length = 0; setTimeout(() => draw(live), 600); }
    }
    K.setMG({ k, tick() {
      if (done) return;
      if (K.pressed(k, 'a')) { crates.push(5); draw(live); msg.textContent = ''; }
      if (K.pressed(k, 'x')) { crates.push(10); draw(live); msg.textContent = ''; }
      if (K.pressed(k, 'y')) { crates.push(20); draw(live); msg.textContent = ''; }
      if (K.pressed(k, 'b')) pull();
    } });
  }
  // the beam bounces off mirrors: '/' turns right-moving light upward; each press turns a mirror
  const LAYOUTS = {
    shai: { start: [0, 2], mirrors: [[2, 2, '\\']], lens: [2, 0] },
    or: { start: [0, 3], mirrors: [[1, 3, '\\'], [1, 1, '\\']], lens: [4, 1] },
    gal: { start: [0, 4], mirrors: [[1, 4, '\\'], [1, 1, '\\'], [3, 1, '/'], [3, 3, '/']], lens: [4, 3] },
  };
  function mirrorGame(k, win) {
    const kid = kidOf(k), L = JSON.parse(JSON.stringify(LAYOUTS[kid])), C = 76, N = 5;
    const el = K.overlay('#f2b705', `<div class="mir"><h3>🔆 קרן השמש האחרונה</h3><p>${kid === 'gal' ? 'הזווית שהקרן נכנסת בה שווה לזווית שהיא יוצאת. סובבו את המראות עד שהקרן מגיעה לעדשה 🔆' : 'סובבו את המראות עד שהקרן מגיעה לעדשה 🔆'}</p>
      <svg width="${C * N + 40}" height="${C * N}" viewBox="-40 0 ${C * N + 40} ${C * N}"><rect x="-40" y="0" width="${C * N + 40}" height="${C * N}" fill="#2b3a55"/>
      ${Array.from({ length: N * N }, (_, i) => `<rect x="${(i % N) * C + 2}" y="${Math.floor(i / N) * C + 2}" width="${C - 4}" height="${C - 4}" rx="8" fill="#344766"/>`).join('')}
      <text x="-22" y="${L.start[1] * C + C / 2 + 12}" font-size="34" text-anchor="middle">🌅</text>
      <text x="${L.lens[0] * C + C / 2}" y="${L.lens[1] * C + C / 2 + 14}" font-size="40" text-anchor="middle">🔆</text>
      <polyline class="beam" fill="none" stroke="#ffd23f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>
      <g class="mirrors"></g></svg><p class="msg big"></p>
      <div class="keys">${L.mirrors.length > 1 ? `${K.kb() ? 'חצים' : 'מקל'} לבחור מראה · ` : ''}${btn('a')} לסובב</div></div>`);
    const beam = el.querySelector('.beam'), mg = el.querySelector('.mirrors'), msg = el.querySelector('.msg');
    let sel = 0, done = false; const step = K.stepper(k);
    function trace() {
      let [x, y] = L.start, dx = 1, dy = 0; const pts = [[-20, y * C + C / 2]]; x = 0;
      for (let n = 0; n < 40; n++) {
        if (x < 0 || y < 0 || x >= N || y >= N) { pts.push([x * C + C / 2, y * C + C / 2]); return { pts, hit: false }; }
        if (x === L.lens[0] && y === L.lens[1]) { pts.push([x * C + C / 2, y * C + C / 2]); return { pts, hit: true }; }
        const m = L.mirrors.find((mm) => mm[0] === x && mm[1] === y);
        if (m) { pts.push([x * C + C / 2, y * C + C / 2]); [dx, dy] = m[2] === '/' ? [-dy, -dx] : [dy, dx]; }
        x += dx; y += dy;
      }
      return { pts, hit: false };
    }
    function draw() {
      mg.innerHTML = L.mirrors.map((m, i) => { const cx = m[0] * C + C / 2, cy = m[1] * C + C / 2, r = C * 0.36, s = m[2] === '/' ? 1 : -1;
        return `<g class="m" data-i="${i}" style="cursor:pointer"><circle cx="${cx}" cy="${cy}" r="${C * 0.45}" fill="${i === sel ? 'rgba(255,210,63,.25)' : 'transparent'}" stroke="${i === sel ? '#ffd23f' : 'none'}" stroke-width="3"/><line x1="${cx - r}" y1="${cy + r * s}" x2="${cx + r}" y2="${cy - r * s}" stroke="#e8f4ff" stroke-width="8" stroke-linecap="round"/></g>`; }).join('');
      const tr = trace(); beam.setAttribute('points', tr.pts.map((p) => p.join(',')).join(' '));
      if (tr.hit && !done) { done = true; msg.textContent = 'הקרן הגיעה לעדשה!'; game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); }, 1300); }
    }
    const rot = (i) => { if (done) return; const m = L.mirrors[i]; m[2] = m[2] === '/' ? '\\' : '/'; K.tone(660, 0.08); draw(); };
    el.addEventListener('click', (e) => { const g = e.target.closest('.m'); if (g) { sel = +g.dataset.i; rot(sel); } });
    draw();
    K.setMG({ k, tick(dt) { const d = step(dt); if (d && L.mirrors.length > 1) { sel = (sel - d + L.mirrors.length) % L.mirrors.length; draw(); } if (K.pressed(k, 'a') || K.pressed(k, 'x')) rot(sel); } });
  }
  // the lit lighthouse: a turning beam and a warm light at the top
  const beamG = new THREE.Group(); scene.add(beamG); beamG.visible = false;
  {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 60, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.rotation.z = Math.PI / 2; cone.position.x = 30; beamG.add(cone);
    const glow = K.halo('rgba(255,236,150,1)', 9); beamG.add(glow);
    const pl = new THREE.PointLight('#ffd27a', 30, 60, 1.6); beamG.add(pl);
  }
  K.anims.push((dt, t) => { beamG.visible = F('lh_lit'); if (!beamG.visible) return; beamG.position.set(LH.x, LH.y + (lh.top - LH.y) * 0.86, LH.z); beamG.rotation.y = t * 0.6; });
  function lightUp(k) {
    Q.set('lh_lit'); Q.set('spark3'); game.sfx.party && game.sfx.party();
    if (ch1 && ch1.flySpark) ch1.flySpark(new THREE.Vector3(LH.x, lh.top, LH.z));
    Q.talk(k, NARR, [
      { who: 'island', text: 'המגדלור נדלק! ניצוץ שלישי חוזר לפנס הגדול.', voice: 'q3_n6' }, { shells: 6 },
      { who: 'dad', text: 'קחו את המצלמה ואת המפה. אני הולך לטירה לבנות במה לחג. תצלמו לי הכול, אני רוצה אלבום.', voice: 'q3_d4' },
      { give: 'camera' }, { give: 'islandmap' },
    ]);
  }

  // ---------- the garage: a road-sign test for the motorbike licence (P3.7) ----------
  K.loadModel('npc-toka', 1.1).then((g) => { if (!g) return; g.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color('#9fc4ff')); } });
    g.position.set(MECH_AT.x, MECH_AT.y, MECH_AT.z); g.rotation.y = Math.atan2(H.x - MECH_AT.x, H.z - MECH_AT.z); scene.add(g); K.anims.push(() => { g.visible = on(); }); });
  const SIGNS = {
    gal: [
      { text: 'בתמרור כתוב: עצור. מה עושים?', options: ['מאיצים', 'עוצרים לגמרי', 'צופרים', 'נוסעים אחורה'], answer: 'עוצרים לגמרי' },
      { text: 'בתמרור כתוב: האט. מה עושים?', options: ['נוסעים לאט', 'עוצרים', 'מאיצים', 'פונים ימינה'], answer: 'נוסעים לאט' },
      { text: 'בתמרור כתוב: אין כניסה. מה עושים?', options: ['נכנסים מהר', 'חונים שם', 'לא נכנסים לרחוב הזה', 'צופרים'], answer: 'לא נכנסים לרחוב הזה' },
    ],
    or: [
      { text: 'תמרור אדום עם שמונה צלעות 🛑. מה הוא אומר?', options: ['סע מהר', 'עצור', 'חנייה', 'גלידה'], answer: 'עצור' },
      { text: 'משולש עם סימן קריאה ⚠️. מה הוא אומר?', options: ['זהירות', 'עצור', 'ים', 'שינה'], answer: 'זהירות' },
      { text: 'עיגול אדום עם פס לבן באמצע ⛔. מה הוא אומר?', options: ['חנייה', 'אין כניסה', 'לנסוע', 'מסעדה'], answer: 'אין כניסה' },
    ],
    shai: [{ text: 'שי, את עוד קטנה לרישיון, אבל אפשר להריע לאחים! איפה הדגל של המרוץ?', options: ['🍌', '🏁', '🐟', '🎈'], answer: '🏁', speak: true }],
  };
  Q.addNPC({ ...MECH, pos: new THREE.Vector3(MECH_AT.x, 0, MECH_AT.z), r: 3.8, priority: true,
    ok: () => on() && F('lh_lit') && !F('ch3_done'), label: '🪪 מבחן רישיון אופנוע',
    talk: (c) => [
      { text: 'רוצים לנהוג באופנוע? קודם מבחן תמרורים קטן. אצלי בלי רישיון לא עולים על הכביש.', voice: 'q3_mx1' },
      ...K.quiz(SIGNS[c.kid].map((q) => ({ ...q, who: 'mech' }))),
      { text: 'עברתם! הנה הרישיון, וכיסא ילדים לשי. היא תשב מקדימה.', voice: 'q3_mx2' }, { give: 'license' }, { shells: 4 },
      { who: 'dad', text: 'יש שני כיוונים מכאן. המפלים במערב, ומדרגות האורז בצפון. תבחרו.', voice: 'q3_d5' },
      { run: () => { Q.set('ch3_done'); Q.setChapter(4); } },
    ] });

  // ---------- the chapter opens when someone reaches the market ----------
  K.anims.push(() => {
    if (!on() || F('c3_intro') || Q.talking()) return;
    const k = K.active().find((kk) => Math.hypot(kk.holder.position.x - M.x, kk.holder.position.z - M.z) < M.r + 5);
    if (k) Q.talk(k, NARR, [{ who: 'island', text: 'שוק הלילה מריח מאוכל טוב. אבל מישהו בוכה ליד הסירים.', voice: 'q3_n1' }, { set: 'c3_intro' }]);
  });

  // ---------- goal line and Dad's hints ----------
  // the closest of a list of {x, z} places to the lead kid, or the fallback when the list is empty
  const nearest = (list, from, fb) => { let b = null, bd = Infinity; for (const p of list) { const d = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0; if (d < bd) { bd = d; b = p; } } return b ? { x: b.x, z: b.z } : { x: fb.x, z: fb.z }; };
  const STEPS = [
    { when: () => !F('c3_intro'), at: { x: M.x, z: M.z }, goal: '🏮 לכו לשוק הלילה, מעבר לגשר של בובה', hints: ['השוק במזרח, אחרי הכפר.', 'יוצאים מהכפר בדרך שעולה מזרחה ועוברים את הגשר.', 'ממשיכים בדרך עד שער הפנסים האדום.'] },
    { when: () => !F('chef_met'), at: { x: CHEF_AT.x, z: CHEF_AT.z }, goal: '🐻 מי בוכה ליד הסירים?', hints: ['ליד דוכני האוכל.', 'יש שם דוב גדול עם כובע שף.', 'ניגשים לשף ומדברים איתו.'] },
    { when: () => !F('tray_got') && pagesHeld() < 5, at: (from) => nearest(PAGE_SPOTS.filter((s, i) => !Q.has(PAGES[i]) && !F(`got_${PAGES[i]}`)).map(([x, z]) => ({ x, z })), from, M), goal: () => `📜 אספו את דפי המתכונים (${pagesHeld()} מתוך 5)`, hints: ['הדפים פזורים בשוק.', 'אחד ליד בריכת הלוטוס, אחרים ליד הדוכנים.', 'מסתובבים בכל השוק, ליד כל דוכן.'] },
    { when: () => !F('tray_got'), at: { x: CHEF_AT.x, z: CHEF_AT.z }, goal: '🍲 הקריאו לשף את המתכון', hints: ['השף ליד הסירים.', 'קוראים לאט כל שורה.', 'מחפשים את המילה שמתאימה למטבח.'] },
    { when: () => !F('tree_moved') && !Q.has('rope'), at: () => (F('tree_seen') ? { x: TOYS_AT.x, z: TOYS_AT.z } : { x: TREE_AT.x, z: TREE_AT.z }), goal: '🌳 הדרך לנמל המנגו חסומה. צריך חבל קפיצה', hints: ['הדרך לנמל יוצאת מהשוק דרומה.', 'בדוכן הצעצועים מוכרים חבל קפיצה.', 'החבל עולה 5 צדפים.'] },
    { when: () => !F('tree_moved'), at: { x: TREE_AT.x, z: TREE_AT.z }, goal: '🪵 הזיזו את העץ עם המנוף', hints: ['ניגשים לעץ עם החבל.', 'סלע הוא נקודת המשען.', 'כשהסלע קרוב לעץ, הכי קל להרים.'] },
    { when: () => !F('c3_harbor'), at: { x: H.x, z: H.z }, goal: '🏙️ רדו לנמל המנגו', hints: ['ממשיכים בדרך דרומה.', 'העיר על החוף.', 'המגדלור האדום-לבן מסמן את הדרך.'] },
    { when: () => !F('bonzo_met'), at: { x: BONZO_AT.x, z: BONZO_AT.z }, goal: '🦀 מי יודע איך להעיר את ראש העיר? אולי הדוור', hints: ['ראש העיר ישן על הגג של בית העירייה.', 'הדוור יודע הכול על כולם.', 'בונזו יושב ליד הדואר.'] },
    { when: () => !F('bonzo_home') && !Q.has('bigshell'), at: { x: OCTO_AT.x, z: OCTO_AT.z }, goal: '🐚 בונזו צריך בית. אולי אצל שמונה התמנון?', hints: ['שמונה גר ליד הספינה הטבועה, במפרץ.', 'צוללים בלגונה ליד הספינה.', 'שמונה רוצה כובע. כובע הקוסם מהקופים?'] },
    { when: () => !F('bonzo_home'), at: { x: BONZO_AT.x, z: BONZO_AT.z }, goal: '🦀 תנו לבונזו את הקונכייה', hints: ['בונזו ליד הדואר בנמל.', 'חוזרים לנמל המנגו.', 'ניגשים לבונזו ולוחצים.'] },
    { when: () => !Q.has('fish') && !F('mayor_awake'), at: { x: PIER.x, z: PIER.z + 3 }, goal: '🎣 ראש העיר מתעורר רק מריח של דג. דוגו ברציף', hints: ['הרציף יוצא מהעיר אל הים.', 'צריך את החכה של סבא.', 'מחכים שהמצוף יקפוץ, ואז לוחצים מהר.'] },
    { when: () => !Q.has('lhkey') && !F('dad_found'), at: { x: HALL_FRONT.x, z: HALL_FRONT.z }, goal: '🐱 הביאו לראש העיר את הדג', hints: ['ראש העיר על הגג של בית העירייה.', 'עומדים מול המדרגות של בית העירייה.', 'הקוד קשור לשעון.'] },
    { when: () => !F('dad_found'), at: { x: DOOR.x, z: DOOR.z }, goal: '🗼 פתחו את דלת המגדלור ועלו אל אבא', hints: ['המגדלור על הכף, ליד העיר.', 'המעלית צריכה צד קצת יותר כבד.', 'אם הארגזים כבדים מדי, המעלית עפה. קצת יותר כבד מ-55 זה בדיוק.'] },
    { when: () => !F('lh_lit'), at: { x: DOOR.x, z: DOOR.z }, goal: '🔆 החזירו את קרן השמש אל העדשה', hints: ['ניגשים לדלת המגדלור.', 'כל מראה מסובבת את הקרן.', 'מראה כזאת / מעלה קרן שזזה ימינה.'] },
    { when: () => !F('ch3_done'), at: { x: MECH_AT.x, z: MECH_AT.z }, goal: '🪪 במוסך אפשר לקבל רישיון לאופנוע', hints: ['המוסך בצד המזרחי של הכיכר.', 'הזיקית המכונאית עומדת מול המוסך.', 'קוראים את התמרור ובוחרים מה עושים.'] },
  ];
  const G = K.goals(on, STEPS, DAD);
  return { update: (dt, t, mode) => K.update(dt, t, mode), goal: G.goal, hint: G.hint, target: G.target, busy: () => !!K.mg(), debug: { K, CHEF_AT, GMA_AT, TOYS_AT, TREE_AT, HALL_FRONT, BONZO_AT, PIER, DOOR, MECH_AT, LH, OCTO_AT, PAGE_SPOTS, mg: K.mg, lh, hall, dad } };
}
