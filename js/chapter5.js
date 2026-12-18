// Chapter 5, "The rice terraces and the temple". A steep road climbs from the village to a stilt farm on the rice
// terraces, where Grandma knits on the porch and Grandpa stands in a ditch in his boots: the storm broke the water
// wheel and the rice is thirsty. The kids share the water between the terraces, the rice sprouts and a flock of birds
// lands on it, and the scarecrow hides behind himself. Only Karni the great hornbill can send the birds away, and she
// is busy looking for her fallen chick: Shai finds it by its peeping, another kid climbs it back to the nest, and
// Karni becomes the family's flying taxi between her nests all over the island. The rice turns gold; Grandma knits a
// scarf for whoever is sneezing up on the mountain (the kids pick the colours) and Grandpa gives them a spare gear.
// At the old temple two stone lions, Pu and Pi, guard two doors (one tells the truth, one always says the opposite),
// the fallen letter stones go back into the word wall, and the shadow of the sun disc points at the lion: the temple
// wakes and the fifth spark flies home.
import * as THREE from 'three';
import { storyKit } from './storykit.js';

const CSS = `.mg .disc svg { background: #f6ecd8; }`;

export function initChapter5(o) {
  const { scene, quest: Q, game, kids, heightAt, TERRACES: T, TEMPLE, CASTLE, VILLAGE, MARKET, HARBOR, VALLEY, FTREE, barriers, ch1, wakeTemple } = o;
  const K = storyKit(o);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const { F, kidOf, kb, btn, sw } = K;
  const on = () => F('ch4_done');

  [['ricesack', '🌾', 'שק אורז זהוב'], ['gear', '⚙️', 'גלגל שיניים'], ['chick', '🐣', 'גוזל'],
    ['lst1', '🪨', 'אבן אות'], ['lst2', '🪨', 'אבן אות'], ['lst3', '🪨', 'אבן אות'], ['lst4', '🪨', 'אבן אות'], ['spark5', '✨', 'ניצוץ השמש']]
    .forEach(([id, ic, n]) => Q.item(id, ic, n));
  const STONES = ['lst1', 'lst2', 'lst3', 'lst4'];
  const stones = () => STONES.filter((s) => Q.has(s)).length;

  const NARR = { who: 'island', name: 'קול האי', icon: '✨', color: '#c79a2e' };
  const GMA = { who: 'gma1', name: 'סבתא מהחווה', icon: '👵', color: '#c2577a' };
  const GPA = { who: 'gpa1', name: 'סבא מהחווה', icon: '👴', color: '#5a7d2e' };
  const SCARE = { who: 'scare', name: 'דחלילון', icon: '🧑‍🌾', color: '#b7862e' };
  const KARNI = { who: 'karni', name: 'קרני הקלאו', icon: '🐦', color: '#e0582a' };
  const PU = { who: 'pu', name: 'פו', icon: '🦁', color: '#8a7f6e' };
  const PI = { who: 'pi', name: 'פי', icon: '🦁', color: '#a0835a' };
  const DAD = { who: 'dad', name: 'אבא', icon: '📞', face: 'assets/face-dad.jpg', color: '#3d6fd8' };
  [PI].forEach((sp) => Q.addNPC({ ...sp, pos: new THREE.Vector3(0, 0, -9999), r: 0, ok: () => false, talk: () => [] }));
  const hY = (x, z) => heightAt(x, z);
  const P = (x, z) => ({ x, z, y: hY(x, z) });

  // ---------- places ----------
  const HUT = P(T.x - 10, T.z + 6), GMA_AT = P(T.x - 7, T.z + 3), GPA_AT = P(T.x + 3, T.z - 2);
  const SCARE_AT = P(T.x + 8, T.z + 5), KTREE = P(T.x + 24, T.z - 12), BUSH = P(T.x + 19, T.z - 17);
  const GATE = P(0, TEMPLE.z - 8), DISC = P(9, TEMPLE.z - 12);
  const STONE_SPOTS = [P(-14, TEMPLE.z - 8), P(15, TEMPLE.z - 3), P(-9, TEMPLE.z - 18), P(13, TEMPLE.z - 19)];

  // ---------- the farm: stilt hut, three paddies, rice that grows and ripens ----------
  K.loadModel('hut', 5.2).then((g) => { if (!g) return; g.position.set(HUT.x, HUT.y, HUT.z); g.rotation.y = Math.atan2(T.x - HUT.x, T.z - HUT.z); scene.add(g); });
  const paddies = [];
  {
    const water = new THREE.MeshStandardMaterial({ color: '#5aa3b5', roughness: 0.12, transparent: true, opacity: 0.7 });
    const bund = new THREE.MeshStandardMaterial({ color: '#7d6a4a', roughness: 1 });
    const rice = new THREE.MeshStandardMaterial({ color: '#7ecb45', roughness: 0.8 });
    const tuft = new THREE.ConeGeometry(0.12, 0.7, 5);
    for (let i = 0; i < 3; i++) {
      const cx = T.x - 2 + i * 7.2, cz = T.z + 9, y = hY(cx, cz) + 0.08;
      const g = new THREE.Group(); g.position.set(cx, y, cz); scene.add(g);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 7), water); w.rotation.x = -Math.PI / 2; w.position.y = 0.04; w.scale.set(1, 1, 1); g.add(w);
      [[0, 3.6, 6.8, 0.3], [0, -3.6, 6.8, 0.3], [3.3, 0, 0.3, 7.4], [-3.3, 0, 0.3, 7.4]].forEach(([x, z, sx, sz]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.35, sz), bund); b.position.set(x, 0.12, z); g.add(b); });
      const n = 60, im = new THREE.InstancedMesh(tuft, rice, n); const m4 = new THREE.Matrix4();
      for (let j = 0; j < n; j++) { m4.makeTranslation(-2.7 + (j % 10) * 0.6, 0.35, -3 + Math.floor(j / 10) * 1.15); im.setMatrixAt(j, m4); }
      g.add(im); paddies.push({ g, w, im });
    }
  }
  K.anims.push((dt, t) => {
    const grow = F('water5') ? 1 : 0.05, gold = F('ripe5');
    paddies.forEach((p, i) => {
      p.im.scale.y += (grow - p.im.scale.y) * Math.min(1, dt * 0.8); p.im.visible = p.im.scale.y > 0.06;
      p.im.material.color.lerp(new THREE.Color(gold ? '#e8c34a' : '#7ecb45'), Math.min(1, dt));
      p.w.material.opacity = F('water5') ? 0.7 + Math.sin(t * 2 + i) * 0.05 : 0.15;
    });
  });
  // birds on the rice until Karni calls them away
  const birds = Array.from({ length: 9 }, (_, i) => { const s = K.emojiSprite('🐦', 0.6); s.userData.p = i; scene.add(s); return s; });
  K.anims.push((dt, t) => birds.forEach((b, i) => {
    b.visible = on() && F('water5') && !F('karni_home');
    const p = paddies[i % 3]; if (!p) return;
    b.position.set(p.g.position.x - 2 + (i % 3) * 2 + Math.sin(t * 3 + i) * 0.4, p.g.position.y + 0.9 + Math.abs(Math.sin(t * 6 + i)) * 0.4, p.g.position.z - 2 + Math.floor(i / 3) * 2);
  }));

  // ---------- grandma, grandpa and the scarecrow ----------
  const tagAt = (who, at, c, e) => { const tg = K.nameTag(who, c, 2.3); const em = K.emojiSprite(e, 1.4); scene.add(tg, em); K.anims.push((dt, t) => { tg.visible = em.visible = on(); em.position.set(at.x, at.y + 0.9 + Math.sin(t * 2) * 0.05, at.z); tg.position.set(at.x, at.y + 2.1, at.z); }); };
  tagAt('סבתא', GMA_AT, '#c2577a', '👵'); tagAt('סבא', GPA_AT, '#5a7d2e', '👴');
  const scare = { g: null };
  K.loadModel('npc-scarecrow', 2.6).then((g) => { if (!g) return; g.position.set(SCARE_AT.x, SCARE_AT.y, SCARE_AT.z); g.rotation.y = Math.atan2(T.x - SCARE_AT.x, T.z - SCARE_AT.z); scene.add(g); scare.g = g; });
  K.anims.push((dt, t) => { if (scare.g) scare.g.rotation.z = F('water5') && !F('karni_home') ? Math.sin(t * 18) * 0.06 : 0; });

  // P5.1: share the water between the terraces
  const WATER = {
    gal: [{ text: 'יש 8 דליי מים. הטרסה העליונה צריכה חצי מהמים. כמה דליים היא מקבלת?', options: ['2', '4', '6', '8'], answer: '4' },
      { text: 'ושתי הטרסות האחרות צריכות רבע כל אחת. כמה דליים לכל אחת?', options: ['1', '2', '3', '4'], answer: '2' }],
    or: [{ text: 'יש 6 דליי מים ושלוש טרסות. כל טרסה צריכה אותו דבר. כמה דליים לכל טרסה?', options: ['1', '2', '3', '6'], answer: '2' },
      { text: 'ואם היו 9 דליים?', options: ['2', '3', '4', '9'], answer: '3' }],
    shai: [{ text: 'שי, הכוס הכחולה הולכת לטרסה הכחולה. איפה הטרסה הכחולה?', options: ['🟥', '🟦', '🟨'], answer: '🟦', speak: true }],
  };
  Q.addNPC({ ...GMA, pos: new THREE.Vector3(GMA_AT.x, 0, GMA_AT.z), r: 3.6, priority: true,
    ok: () => on() && (!F('farm_met') || (F('ripe5') && !Q.has('ricesack') && !F('scarf5'))),
    label: () => (F('ripe5') ? '🧶 לבחור צבעים לצעיף' : '👵 לדבר עם סבתא'),
    talk: (c) => (!F('farm_met')
      ? [{ text: 'ילדים! איזו הפתעה! סבא שם בתעלה, עם המגפיים. הסערה שברה את גלגל המים, והאורז צמא.', voice: 'q5_gm1' }, { set: 'farm_met' }]
      : [{ text: 'קחו, שק אורז זהוב, לחג. ושמעתי מישהו מתעטש למעלה בהר כל הלילה. מסכן. אני סורגת לו צעיף. תעזרו לי לבחור צבעים?', voice: 'q5_gm2' }, { give: 'ricesack' },
        ...K.quiz(SCARF[c.kid].map((q) => ({ ...q, who: 'gma1' }))),
        { text: 'איזה צעיף יפה יוצא! הוא יהיה מוכן עד שתחזרו.', voice: 'q5_gm3' }, { set: 'scarf5' }, { shells: 4 }]) });
  // P5.3: the scarf's colour pattern (Shai two colours, Or three, Gal a growing pattern)
  const SCARF = {
    shai: [{ text: 'שי, את בוחרת! אדום, צהוב, אדום, צהוב... מה בא אחר כך?', options: ['🟥', '🟦', '🟩'], answer: '🟥', speak: true }],
    or: [{ text: 'אדום, צהוב, כחול, אדום, צהוב, כחול, אדום... מה בא אחר כך?', options: ['🟥', '🟨', '🟦', '🟩'], answer: '🟨' }],
    gal: [{ text: 'אדום, צהוב, אדום, צהוב, צהוב, אדום, צהוב, צהוב, צהוב, אדום... ואחר כך כמה צהובים ברצף?', options: ['3', '4', '5', '2'], answer: '4' }],
  };
  Q.addNPC({ ...GPA, pos: new THREE.Vector3(GPA_AT.x, 0, GPA_AT.z), r: 3.6, priority: true,
    ok: () => on() && F('farm_met') && (!F('water5') || (F('ripe5') && !Q.has('gear') && !F('gear_used'))),
    label: () => (!F('water5') ? '💧 לחלק את המים' : '⚙️ לדבר עם סבא'),
    talk: (c) => (!F('water5')
      ? [{ text: 'צריך לחלק את המים בין הטרסות, כל אחת כמה שהיא צריכה. תעזרו לי לפתוח את השערים?', voice: 'q5_gp1' }, ...K.quiz(WATER[c.kid].map((q) => ({ ...q, who: 'gpa1' }))),
        { set: 'water5' }, { who: 'island', text: 'האורז מתחיל לצמוח. אבל מה זה? להקת ציפורים נוחתת עליו!', voice: 'q5_n2' },
        { who: 'scare', text: 'אני מפחד מציפורים! זה הכי מביך במקצוע שלי!', voice: 'q5_sc1' },
        { who: 'gpa1', text: 'הציפורים שומעות רק בקולה של אחת. קרני, הקלאו הגדולה. היא בעמק מאחורי הגבעה, ונראית מודאגת.', voice: 'q5_gp2' }]
      : [{ text: 'את גלגל השיניים הזה לא הצלחתי להחזיר לגלגל. אולי לכם יהיה שימוש.', voice: 'q5_gp3' }, { give: 'gear' }]) });
  Q.addNPC({ ...SCARE, pos: new THREE.Vector3(SCARE_AT.x, 0, SCARE_AT.z), r: 3, priority: false,
    ok: () => on() && F('water5'), label: '🧑‍🌾 לדבר עם דחלילון',
    talk: () => [{ text: F('karni_home') ? 'הציפורים הלכו! עכשיו אני דחליל אמיץ מאוד. מאחורי עצמי.' : 'אני מפחד מציפורים! זה הכי מביך במקצוע שלי!', voice: F('karni_home') ? null : 'q5_sc1' }] });

  // ---------- Karni and her fallen chick (P5.2) ----------
  K.loadModel('bigtree', 16).then((g) => { if (!g) return; g.position.set(KTREE.x, KTREE.y, KTREE.z); scene.add(g); });
  const karni = { g: null };
  K.loadModel('w2-hornbill', 1.6).then((g) => { if (!g) return; karni.g = g; scene.add(g); });
  const nest = K.emojiSprite('🪺', 1.6); scene.add(nest);
  K.anims.push((dt, t) => {
    nest.position.set(KTREE.x + 1.5, KTREE.y + 9.5, KTREE.z); nest.visible = on();
    if (!karni.g) return; karni.g.visible = on();
    if (!F('karni_home')) { const a = t * 0.8; karni.g.position.set(KTREE.x + Math.cos(a) * 6, KTREE.y + 8 + Math.sin(t * 2) * 0.6, KTREE.z + Math.sin(a) * 6); karni.g.rotation.y = -a; }
    else { karni.g.position.set(KTREE.x + 1.8, KTREE.y + 10.2, KTREE.z); karni.g.rotation.y = Math.sin(t * 0.7) * 0.6; }
  });
  const peep = K.emojiSprite('🎶', 0.7); scene.add(peep);
  K.anims.push((dt, t) => { peep.visible = on() && F('karni_met') && !Q.has('chick') && !F('karni_home'); peep.position.set(BUSH.x, BUSH.y + 1.2 + Math.abs(Math.sin(t * 5)) * 0.3, BUSH.z); });
  Q.addNPC({ ...KARNI, pos: new THREE.Vector3(KTREE.x - 3, 0, KTREE.z + 3), r: 5, priority: true,
    ok: () => on() && F('water5') && !F('karni_home'),
    label: () => (Q.has('chick') ? '🐣 להחזיר את הגוזל לקן' : '🐦 קרני הקלאו'),
    talk: (c) => {
      if (!Q.has('chick')) return [{ text: 'הגוזל שלי! הוא נפל מהקן ואני לא מוצאת אותו בין השיחים. אתם שומעים אותו?', voice: 'q5_kr1' }, { set: 'karni_met' }];
      if (c.kid === 'shai') return [{ who: 'island', text: `הקן גבוה מאוד. מי שמטפס טוב יעלה עם הגוזל. (${sw()} מחליף ילד)`, voice: null }];
      return [{ who: 'island', text: c.kid === 'or' ? 'אור מטפסת על הגזע כמו קוף, והגוזל בתרמיל.' : 'גל מטפס ענף אחרי ענף, והגוזל בתרמיל.', voice: null }, { take: 'chick' },
        { text: 'תודה, תודה! מעכשיו אני המונית שלכם. יש לי קנים בכל האי, ואני עפה לכולם. ועכשיו, ציפורים, עופו מהאורז!', voice: 'q5_kr2' },
        { set: 'karni_home' }, { set: 'taxi' }, { set: 'ripe5' }, { who: 'island', text: 'האורז מבשיל לזהב. כל הטרסות זוהרות.', voice: 'q5_n3' }, { shells: 5 }];
    } });
  Q.addNPC({ who: 'bush', name: 'השיחים הגבוהים', icon: '🌿', color: '#3f7a2c', pos: new THREE.Vector3(BUSH.x, 0, BUSH.z), r: 3.2, priority: true,
    ok: () => on() && F('karni_met') && !Q.has('chick') && !F('karni_home'), label: '🎶 ציוץ מתוך השיחים',
    talk: (c) => (c.kid === 'shai'
      ? [{ who: 'island', text: 'שי זוחלת בין השיחים, לאט לאט, אחרי הציוץ... ומוצאת גוזל קטן ורך!', voice: null }, { give: 'chick' }]
      : [{ who: 'island', text: `השיחים צפופים מדי. רק מישהי קטנה תצליח לזחול פנימה. (${sw()} מחליף לשי)`, voice: null }]) });

  // ---------- Karni's taxi: a nest at each place, fly anywhere ----------
  const DEST = [
    ['🏖️ המפרץ', 0, 14], ['🏘️ הכפר', VILLAGE.x, VILLAGE.z], ['🏮 השוק', MARKET.x, MARKET.z - 6], ['🏙️ נמל המנגו', HARBOR.x, HARBOR.z],
    ['🌳 עץ הגחליליות', FTREE.x + 4, FTREE.z + 6], ['💦 עמק המפלים', VALLEY.x, VALLEY.z - 8], ['🌾 החווה', T.x, T.z - 4], ['🏰 הטירה', 0, CASTLE.z - 8],
  ];
  function flyTo(x, z) {
    game.sfx.light && game.sfx.light();
    kids.forEach((kk, i) => { const ox = (i - 1) * 1.4; kk.holder.position.set(x + ox, hY(x + ox, z), z); kk.fy = undefined; });
  }
  function taxiSteps(here) {
    const list = DEST.filter((d) => Math.hypot(d[1] - here.x, d[2] - here.z) > 20), pages = [];
    for (let i = 0; i < list.length; i += 3) pages.push(list.slice(i, i + 3));
    const out = [{ text: 'לאן טסים?', voice: null }];
    pages.forEach((pg, pi) => {
      out.push({ label: `pg${pi}` }, { text: pi === 0 ? 'בחרו יעד:' : 'עוד יעדים:', voice: null,
        choices: [...pg.map((d, j) => ({ text: d[0], go: `d${pi}_${j}` })), { text: pi < pages.length - 1 ? '➡️ עוד' : '✖️ נשארים כאן', go: pi < pages.length - 1 ? `pg${pi + 1}` : 'stay' }] });
    });
    pages.forEach((pg, pi) => pg.forEach((d, j) => out.push({ label: `d${pi}_${j}` }, { run: () => flyTo(d[1], d[2]) }, { end: true })));
    out.push({ label: 'stay' });
    return out;
  }
  DEST.forEach((d) => {
    const at = P(d[1] + 3, d[2] + 2); const ns = K.emojiSprite('🪺', 1.1); scene.add(ns);
    K.anims.push((dt, t) => { ns.visible = F('taxi'); ns.position.set(at.x, at.y + 0.8 + Math.sin(t * 2 + d[1]) * 0.08, at.z); });
    Q.addNPC({ ...KARNI, pos: new THREE.Vector3(at.x, 0, at.z), r: 2.6, priority: false, ok: () => F('taxi'), label: '🐦 מונית קרני', talk: () => taxiSteps(at) });
  });

  // ---------- the temple: Pu and Pi (P5.4) ----------
  const LOGIC = {
    shai: [{ who: 'pu', text: 'פו מצביע על הדלת עם הפרחים 🌸, ופי צועק "לא!". פו תמיד צודק. לאיזו דלת הולכים?', options: ['🌸', '🧹'], answer: '🌸', speak: true }],
    or: [{ who: 'pu', text: 'את יודעת שפי תמיד אומר הפוך. פי אומר: "החצר משמאל". לאן הולכים?', options: ['⬅️ שמאלה', '➡️ ימינה'], answer: '➡️ ימינה' }],
    gal: [{ who: 'pu', text: 'לא יודעים מי משקר. מותר לשאול אחד מהם שאלה אחת. איזו שאלה תמיד עובדת?',
      options: ['"איזו דלת לחצר?"', '"מה אחיך היה אומר: איזו דלת לחצר?" ואז הולכים לדלת השנייה', '"אתה משקר?"'], answer: '"מה אחיך היה אומר: איזו דלת לחצר?" ואז הולכים לדלת השנייה' }],
  };
  Q.addNPC({ ...PU, pos: new THREE.Vector3(GATE.x, 0, GATE.z), r: 5, priority: true,
    ok: () => on() && F('ripe5') && !F('doors5'), label: '🦁 פו ופי בשער המקדש',
    talk: (c) => [{ who: 'island', text: 'פו ופי, אריות האבן, שומרים על שער המקדש. אחד תמיד אומר אמת, והשני תמיד אומר הפוך.', voice: 'q5_n4' },
      { text: 'שתי דלתות. אחת לחצר, ואחת למחסן מטאטאים.', voice: 'q5_pu1' }, { who: 'pi', text: 'הוא משקר!', voice: 'q5_pi1' }, { who: 'pu', text: 'אני? אתה משקר!', voice: 'q5_pu2' },
      ...K.quiz(LOGIC[c.kid], { retry: 'אופס, מחסן המטאטאים! מטאטא נופל, ויוצאים. נסו שוב.' }),
      { who: 'pi', text: 'זה לא שקר, זה כיף!', voice: 'q5_pi2' }, { set: 'doors5' }, { shells: 3 }] });

  // ---------- the word wall (P5.5): four letter stones fell between the terraces ----------
  STONE_SPOTS.forEach((p, i) => K.pickup(STONES[i], p.x, p.z, { when: () => on() && F('doors5') && !Q.has(STONES[i]) && !F('wall5') }));
  const WORDS = {
    gal: [{ text: '☀️ איך כותבים שמש באנגלית?', options: ['SUN', 'SON', 'SAND', 'SUM'], answer: 'SUN' }, { text: '🌙 וירח?', options: ['MOON', 'MOM', 'MOOD', 'NOON'], answer: 'MOON' },
      { text: '⭐ וכוכב?', options: ['STAR', 'STAIR', 'SCAR', 'START'], answer: 'STAR' }, { text: '🦁 ואריה?', options: ['LION', 'LINE', 'LEMON', 'LOAN'], answer: 'LION' }],
    or: [{ text: '☀️ איזו מילה מתאימה לציור?', options: ['שמש', 'שמן', 'שלג', 'משש'], answer: 'שמש' }, { text: '🌙 ולציור הזה?', options: ['ירק', 'ירח', 'רחי', 'יער'], answer: 'ירח' },
      { text: '🦁 ולזה?', options: ['אריה', 'ארנב', 'ארון', 'הריא'], answer: 'אריה' }],
    shai: [{ text: 'שי, שששש... שמש! באיזו אות מתחילה שמש?', options: ['ש', 'מ', 'ב'], answer: 'ש', speak: true }],
  };
  Q.addNPC({ who: 'wall', name: 'קיר המילים', icon: '🧱', color: '#8a7f6e', pos: new THREE.Vector3(0, 0, TEMPLE.z - 4), r: 4, priority: true,
    ok: () => on() && F('doors5') && !F('wall5'), label: () => (stones() < 4 ? `🧱 קיר המילים (${stones()}/4 אבנים)` : '🧱 לסדר את האבנים בקיר'),
    talk: (c) => (stones() < 4 ? [{ who: 'island', text: `בקיר יש חורים לאבני אותיות. ${stones() === 0 ? 'האבנים נשמטו ונפלו בין הטרסות של המקדש.' : `נמצאו ${stones()} מתוך 4.`} הן מנצנצות.`, voice: null }]
      : [...K.quiz(WORDS[c.kid].map((q) => ({ ...q, who: 'island' }))), { run: () => STONES.forEach((s) => Q.take(s)) }, { set: 'wall5' }, { who: 'island', text: 'האותיות נכנסות למקומן ונדלקות אחת אחרי השנייה.', voice: null }]) });

  // ---------- the sun disc (P5.6) ----------
  const disc = new THREE.Group(); scene.add(disc);
  {
    const stone = new THREE.MeshStandardMaterial({ color: '#b9ad92', roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.5, 32), stone); base.position.y = 0.25; disc.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 32), new THREE.MeshStandardMaterial({ color: '#d9c48f', roughness: 0.7 })); top.position.y = 0.55; disc.add(top);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4), new THREE.MeshStandardMaterial({ color: '#5a4a30' })); pole.position.y = 1.2; disc.add(pole);
    disc.position.set(DISC.x, DISC.y, DISC.z);
  }
  barriers.push({ ax: DISC.x - 0.1, az: DISC.z, bx: DISC.x + 0.1, bz: DISC.z, w: 2.9, locked: () => true });
  function discGame(k, win) {
    const kid = kidOf(k), PICS = ['🐘', '🦁', '🐢', '🐟', '🐒', '🐍'], target = 1;
    const el = K.overlay('#c79a2e', `<div class="disc"><h3>☀️ דיסקת השמש</h3><p>${kid === 'gal' ? 'השמש זזה ממזרח למערב, והצל זז לצד השני. מסובבים את הדיסקה עד שהצל נופל על האריה.' : kid === 'or' ? 'מסובבים את הדיסקה עד שהצל של המוט נופל על האריה 🦁.' : 'שי עומדת על הלוח, וכולם מסובבים! איפה האריה?'}</p>
      <svg width="420" height="320" viewBox="-160 -150 320 300"></svg><p class="msg big"></p>
      <div class="keys">${kb() ? 'חצים לסובב' : 'מקל לסובב'} · ${btn('a')} לנעול</div></div>`);
    const svg = el.querySelector('svg'), msg = el.querySelector('.msg'); let rot = 3, done = false; const step = K.stepper(k);
    function draw() {
      let h = '<circle r="140" fill="#d9c48f" stroke="#8a7f6e" stroke-width="8"/>';
      PICS.forEach((p, i) => { const a = ((i + rot) / PICS.length) * Math.PI * 2 - Math.PI / 2; h += `<text x="${Math.cos(a) * 105}" y="${Math.sin(a) * 105 + 14}" font-size="40" text-anchor="middle">${p}</text>`; });
      h += '<path d="M0 0 L0 -110" stroke="#3a2e2a" stroke-width="16" opacity=".35" stroke-linecap="round"/><circle r="10" fill="#5a4a30"/><text x="120" y="-120" font-size="34">☀️</text>';
      svg.innerHTML = h;
    }
    draw();
    const lock = () => {
      if (done) return; const top = ((PICS.length - (rot % PICS.length)) % PICS.length);
      if (top === target) { done = true; msg.textContent = 'הצל נופל על האריה!'; game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); }, 1100); }
      else { game.sfx.boop(); msg.textContent = `הצל על ה${PICS[top]}. עוד קצת!`; }
    };
    el.addEventListener('click', () => { rot = (rot + 1) % PICS.length; draw(); });
    K.setMG({ k, tick(dt) { const d = step(dt); if (d && !done) { rot = (rot + PICS.length + d) % PICS.length; K.tone(300 + rot * 40, 0.1); msg.textContent = ''; draw(); } if (K.pressed(k, 'a')) lock(); } });
  }
  Q.addNPC({ who: 'disc', name: 'דיסקת השמש', icon: '☀️', color: '#c79a2e', pos: new THREE.Vector3(DISC.x, 0, DISC.z), r: 4.2, priority: true,
    ok: () => on() && F('wall5') && !F('ch5_done'), label: '☀️ לסובב את דיסקת השמש',
    talk: (c) => [{ who: 'island', text: K.active().length > 1 ? 'אחד עומד על הלוח, והשני מסובב.' : 'בובה התאו נעמד על הלוח השני, כדי שהדיסקה תסתובב.', voice: null }, { run: () => discGame(c.k, () => finish(c.k)) }] });
  function finish(k) {
    Q.set('spark5'); Q.give('spark5', { quiet: true }); wakeTemple && wakeTemple(); game.sfx.party && game.sfx.party();
    if (ch1 && ch1.flySpark) ch1.flySpark(new THREE.Vector3(0, TEMPLE.h + 8, TEMPLE.z + 7));
    Q.talk(k, NARR, [{ who: 'island', text: 'המקדש מתעורר! האדמה רועדת, האזוב נושר והפעמונים מצלצלים. ניצוץ חמישי חוזר לפנס הגדול.', voice: 'q5_n5' }, { shells: 8 },
      { who: 'island', text: 'מרחוק, מעל הר הגעש, ענן אפור. ושומעים: "אפצ\'י!"', voice: null },
      { who: 'karni', text: 'אף אחד לא עולה לשם, להר הגעש. חם שם, ומתעטשים שם.', voice: 'q5_kr3' },
      { run: () => { Q.set('ch5_done'); Q.setChapter(6); } }]);
  }

  // ---------- the chapter opens on the way up to the farm ----------
  K.anims.push(() => {
    if (!on() || F('c5_intro') || Q.talking()) return;
    const kk = K.active().find((x) => Math.hypot(x.holder.position.x - T.x, x.holder.position.z - T.z) < T.r + 12);
    if (kk) Q.talk(kk, NARR, [{ who: 'island', text: 'הכפר נשאר מאחור. דרך תלולה עולה אל מדרגות האורז, ושם, בחווה על כלונסאות, מישהו מנופף.', voice: 'q5_n1' }, { set: 'c5_intro' }]);
  });

  // nearest {x, z} in a list to the lead kid, or the fallback when the list is empty
  const nearAt = (from, list, fb) => { let best = fb, d = Infinity; for (const p of list) { const dd = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0; if (dd < d) { d = dd; best = p; } } return { x: best.x, z: best.z }; };
  const STEPS = [
    { when: () => !F('c5_intro'), at: { x: T.x, z: T.z }, goal: '🌾 עלו למדרגות האורז, מעל הכפר', hints: ['מדרגות האורז בצפון-מזרח, מעל הכפר.', 'מהכפר יוצאת דרך תלולה צפונה.', 'אפשר לעלות באופנוע!'] },
    { when: () => !F('farm_met'), at: { x: GMA_AT.x, z: GMA_AT.z }, goal: '👵 מי מנופף מהחווה?', hints: ['החווה על כלונסאות.', 'סבתא סורגת על המרפסת.', 'ניגשים לסבתא.'] },
    { when: () => !F('water5'), at: { x: GPA_AT.x, z: GPA_AT.z }, goal: '💧 עזרו לסבא לחלק את המים', hints: ['סבא בתעלה, עם המגפיים.', 'כל טרסה צריכה כמות אחרת.', 'חצי מ-8 זה 4.'] },
    { when: () => !F('karni_met'), at: { x: KTREE.x - 3, z: KTREE.z + 3 }, goal: '🐦 מצאו את קרני הקלאו', hints: ['קרני בעמק מאחורי הגבעה.', 'עץ גבוה מזרחה מהחווה.', 'היא מסתובבת סביב העץ.'] },
    { when: () => !Q.has('chick') && !F('karni_home'), at: { x: BUSH.x, z: BUSH.z }, goal: () => `🎶 מצאו את הגוזל לפי הציוץ`, hints: ['מקשיבים לציוץ ליד העץ.', 'השיחים צפופים. רק מישהי קטנה תיכנס.', `מחליפים לשי (${sw()}).`] },
    { when: () => !F('karni_home'), at: { x: KTREE.x - 3, z: KTREE.z + 3 }, goal: '🪺 החזירו את הגוזל לקן', hints: ['הקן גבוה על העץ.', 'צריך מישהו שמטפס טוב.', 'אור הכי טובה בטיפוס.'] },
    { when: () => !F('scarf5') || !Q.has('gear') && !F('gear_used'), at: () => (!F('scarf5') ? { x: GMA_AT.x, z: GMA_AT.z } : { x: GPA_AT.x, z: GPA_AT.z }), goal: '🧶 סבא וסבתא רוצים להגיד תודה', hints: ['חוזרים לחווה.', 'סבתא סורגת צעיף, וסבא מחזיק משהו מהגלגל.', 'מדברים עם שניהם.'] },
    { when: () => !F('doors5'), at: { x: GATE.x, z: GATE.z }, goal: '🦁 לכו למקדש. מי שומר על השער?', hints: ['מהחווה יוצא שביל מערבה למקדש.', 'פו ופי עומדים מול השער.', 'אחד תמיד אומר הפוך.'] },
    { when: () => !F('wall5'), at: (from) => nearAt(from, STONE_SPOTS.filter((p, i) => !Q.has(STONES[i])), { x: 0, z: TEMPLE.z - 4 }), goal: () => `🧱 החזירו את אבני האותיות לקיר (${stones()} מתוך 4)`, hints: ['האבנים מנצנצות סביב המקדש.', 'שתיים מימין, שתיים משמאל.', 'כשיש ארבע, ניגשים לקיר.'] },
    { when: () => !F('ch5_done'), at: { x: DISC.x, z: DISC.z }, goal: '☀️ סובבו את דיסקת השמש', hints: ['הדיסקה בחצר המקדש.', 'הצל של המוט צריך ליפול על האריה.', 'מסובבים עד שהאריה מתחת לצל.'] },
  ];
  const G = K.goals(on, STEPS, DAD);
  return { update: (dt, t, mode) => K.update(dt, t, mode), goal: G.goal, hint: G.hint, target: G.target, busy: () => !!K.mg(),
    debug: { K, GMA_AT, GPA_AT, KTREE, BUSH, GATE, DISC, STONE_SPOTS, mg: K.mg } };
}
