// Chapter 6, "The dragon with a cold". At the top of the rice terraces an old cable car is stuck: it needs the right
// gear (Grandpa's spare one) and someone to turn the winch. Above the clouds Madam Makoka, an old macaque with a towel
// on her head, runs a monkey spa whose pools have gone mad, one boiling and one frozen. Once the kids mix them right
// she tells the secret: the sneezer is Ananos, a lonely cloud dragon on the peak, and every sneeze is a storm. Her
// grandmother's anti-cold soup needs ginger (and Grandma's finished scarf) from the farm, lemongrass from the mangrove
// banks, coconut milk (a coconut cracked with a stone) from the bay and Chef Dubi's pot. Past the steam vents, the
// kids give Ananos the soup and the scarf, Shai sings him a lullaby with the singing crystal, and with one last tiny
// sneeze the fire spark pops out of his nose. He has never been invited anywhere; Shai holds out her hand.
import * as THREE from 'three';
import { storyKit } from './storykit.js';

export function initChapter6(o) {
  const { scene, quest: Q, game, kids, heightAt, TERRACES: T, SPRINGS: S, PEAK, ROAD6, RIVER_BANK, CHEF_AT, CASTLE_YARD, barriers, ch1 } = o;
  const K = storyKit(o);
  const { F, kidOf, kb, btn, sw, bagKey } = K;
  const on = () => F('ch5_done');

  [['ginger', '🫚', 'ג\'ינג\'ר'], ['scarf', '🧣', 'צעיף סרוג'], ['lemongrass', '🌿', 'למון גראס'], ['coconut', '🥥', 'קוקוס'], ['rock6', '🪨', 'אבן'],
    ['cmilk', '🥛', 'חלב קוקוס'], ['pot', '🍲', 'סיר'], ['soup', '🥣', 'מרק ענקי'], ['spark6', '✨', 'ניצוץ האש']].forEach(([id, ic, n]) => Q.item(id, ic, n));
  Q.combo.push({ a: 'coconut', b: 'rock6', out: 'cmilk', say: '🥥 + 🪨 = 🥛 חלב קוקוס!' });
  const ING = ['ginger', 'lemongrass', 'cmilk', 'pot'];
  const ingHeld = () => ING.filter((i) => Q.has(i)).length;

  const NARR = { who: 'island', name: 'קול האי', icon: '✨', color: '#c79a2e' };
  const MAK = { who: 'makoka', name: 'מאדאם מקוקה', icon: '🐒', color: '#c0587a' };
  const ANA = { who: 'ananos', name: 'עננוס', icon: '☁️', color: '#7d94b5' };
  const GMA = { who: 'gma1', name: 'סבתא מהחווה', icon: '👵', color: '#c2577a' };
  const CHEF = { who: 'chef', name: 'שף דובי', icon: '🐻', color: '#3b3b3b' };
  const DAD = { who: 'dad', name: 'אבא', icon: '📞', face: 'assets/face-dad.jpg', color: '#3d6fd8' };
  [ANA].forEach((sp) => Q.addNPC({ ...sp, pos: new THREE.Vector3(0, 0, -9999), r: 0, ok: () => false, talk: () => [] }));
  const hY = (x, z) => heightAt(x, z);
  const P = (x, z) => ({ x, z, y: hY(x, z) });

  const CABLE = P(T.x + 12, T.z + 10), CABLE_TOP = P(S.x - 8, S.z - 4), MAK_AT = P(S.x + 2, S.z - 5);
  const HOT = P(S.x - 4, S.z + 3), COLD = P(S.x + 5, S.z + 4);
  const [v0, v1] = ROAD6; const VENTS = P(v0[0] + 2, v0[1]);
  const ANA_AT = P(PEAK.x + 2, PEAK.z + 3);
  const GINGER_AT = P(T.x - 7, T.z + 3), LEMON = P(RIVER_BANK.x, RIVER_BANK.z), COCO = P(-16, 22), ROCK = P(-12, 19);

  // ---------- the cable car (P6.1) ----------
  const cable = new THREE.Group(); scene.add(cable);
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: 0.9 });
    const tower = (p, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, h, 0.5), wood); m.position.set(p.x, p.y + h / 2, p.z); cable.add(m); return new THREE.Vector3(p.x, p.y + h, p.z); };
    const a = tower(CABLE, 6), b = tower(CABLE_TOP, 5);
    const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len), new THREE.MeshStandardMaterial({ color: '#333' }));
    line.position.copy(mid); line.lookAt(b); line.rotateX(Math.PI / 2); cable.add(line);
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.8), new THREE.MeshStandardMaterial({ color: '#d6453a', roughness: 0.6 })); cable.add(car);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 4), new THREE.MeshStandardMaterial({ color: '#f2c14e' })); cable.add(roof);
    K.anims.push((dt, t) => { const u = F('cable_ride') ? (Math.sin(t * 0.15) * 0.5 + 0.5) : 0; const p = a.clone().lerp(b, u); car.position.set(p.x, p.y - 1.2, p.z); roof.position.set(p.x, p.y - 0.2, p.z); roof.rotation.y = Math.PI / 4; });
  }
  const GEARS = {
    gal: [{ text: 'בכננת יש גלגל עם 12 שיניים. איזה גלגל מתאים לשלב בו, ויסובב את הרכבל הכי מהר?', options: ['⚙️ גדול, 24 שיניים', '⚙️ בינוני, 12 שיניים', '⚙️ קטן, 6 שיניים (הגלגל של סבא)'], answer: '⚙️ קטן, 6 שיניים (הגלגל של סבא)' },
      { text: 'אם הגלגל הגדול מסתובב פעם אחת, כמה פעמים יסתובב הגלגל עם 6 שיניים?', options: ['1', '2', '6', '12'], answer: '2' }],
    or: [{ text: 'החור בכננת קטן ועגול. איזה גלגל נכנס בדיוק?', options: ['⚙️ עם חור גדול', '⚙️ עם חור קטן (של סבא)', '⚙️ עם חור מרובע'], answer: '⚙️ עם חור קטן (של סבא)' }],
    shai: [{ text: 'שי, את רוכבת על בובה סביב הכננת! לאיזה כיוון מסתובבים? כמו השעון!', options: ['🔃', '🔄'], answer: '🔃', speak: true }],
  };
  const ride = (up) => [{ who: 'island', text: up ? 'הרכבל עולה מעל העננים. מכאן רואים את כל האי.' : 'הרכבל יורד לאט אל מדרגות האורז.', voice: up ? 'q6_n2' : null },
    { run: () => { const p = up ? MAK_AT : P(CABLE.x - 2, CABLE.z - 2); kids.forEach((kk, i) => { kk.holder.position.set(p.x + i * 1.3 - 1.3, hY(p.x + i * 1.3 - 1.3, p.z - 2), p.z - 2); kk.fy = undefined; }); game.sfx.light && game.sfx.light(); } }];
  Q.addNPC({ who: 'cable', name: 'הרכבל', icon: '🚡', color: '#d6453a', pos: new THREE.Vector3(CABLE.x, 0, CABLE.z), r: 4.5, priority: true,
    ok: () => on(), label: () => (F('cable_ok') ? '🚡 לעלות ברכבל' : '🚡 הרכבל התקוע'),
    talk: (c) => {
      if (F('cable_ok')) return ride(true);
      const intro = [{ who: 'island', text: 'בראש הטרסות עומד רכבל ישן. הוא תקוע: חסר גלגל שיניים, ואין חשמל.', voice: 'q6_n1' }];
      if (!Q.has('gear')) return [...intro, { who: 'island', text: 'אולי לסבא בחווה יש גלגל שיניים מיותר?', voice: null }];
      return [...intro, ...K.quiz(GEARS[c.kid].map((q) => ({ ...q, who: 'island' }))), { take: 'gear' }, { set: 'gear_used' }, { set: 'cable_ok' }, { set: 'cable_ride' },
        { who: 'island', text: K.active().length > 1 ? 'אחד מרכיב את הגלגל, ושי רוכבת על בובה סביב הכננת. הרכבל זז!' : 'שי רוכבת על בובה סביב הכננת, והרכבל זז!', voice: null }, ...ride(true)];
    } });
  Q.addNPC({ who: 'cable2', name: 'הרכבל', icon: '🚡', color: '#d6453a', pos: new THREE.Vector3(CABLE_TOP.x, 0, CABLE_TOP.z), r: 4, priority: false,
    ok: () => on() && F('cable_ok'), label: '🚡 לרדת ברכבל', talk: () => ride(false) });

  // ---------- the spa: a boiling pool, a frozen pool and Madam Makoka ----------
  const pools = [[HOT, '#e0715a'], [COLD, '#8fd3f0']].map(([p, col]) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, transparent: true, opacity: 0.85 }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + 0.06, p.z); scene.add(m);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.35, 8, 32), new THREE.MeshStandardMaterial({ color: '#8a8378', roughness: 1 })); rim.rotation.x = Math.PI / 2; rim.position.set(p.x, p.y + 0.15, p.z); scene.add(rim);
    return m;
  });
  const steam = Array.from({ length: 6 }, (_, i) => { const s = K.halo('rgba(255,255,255,.9)', 3); scene.add(s); s.userData.i = i; return s; });
  K.anims.push((dt, t) => {
    const calm = F('pools6');
    pools[0].material.color.lerp(new THREE.Color(calm ? '#6fc2c9' : '#e0715a'), Math.min(1, dt)); pools[1].material.color.lerp(new THREE.Color(calm ? '#6fc2c9' : '#8fd3f0'), Math.min(1, dt));
    steam.forEach((s, i) => { const u = (t * 0.3 + i / 6) % 1, p = i < 4 ? HOT : COLD; s.visible = on() && (calm || i < 4); s.position.set(p.x + Math.sin(i * 2.1) * 1.2, p.y + 0.5 + u * 3, p.z + Math.cos(i * 1.7) * 1.2); s.material.opacity = 0.3 * (1 - u); });
  });
  const mak = { g: null };
  K.loadModel('w2-monkey', 1.2).then((g) => { if (!g) return; g.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color('#d9c1b0')); } });
    g.position.set(MAK_AT.x, MAK_AT.y, MAK_AT.z); scene.add(g); mak.g = g; });
  const towel = K.emojiSprite('🧖', 0.8); scene.add(towel);
  K.anims.push((dt) => { if (!mak.g) return; mak.g.visible = towel.visible = on(); towel.position.set(MAK_AT.x, MAK_AT.y + 1.6, MAK_AT.z); const n = K.nearest(MAK_AT.x, MAK_AT.z); if (n) K.faceTo(mak.g, n.k.holder.position.x, n.k.holder.position.z, dt); });

  // P6.2: mix hot (80°) and cold (10°) buckets until the pool is pleasant
  function poolsGame(k, win) {
    const kid = kidOf(k);
    const el = K.overlay('#c0587a', `<div class="braid"><h3>♨️ הבריכות של מקוקה</h3><p>${kid === 'gal' ? 'דלי חם הוא 80 מעלות, דלי קר 10. ערבוב של דליים נותן את הממוצע. צריך בריכה נעימה, בין 40 ל-50.' : 'מוסיפים דליים חמים וקרים, ובודקים במדחום. ירוק זה נעים!'}</p>
      <p class="big temp">🌡️ --</p><div class="bar"><i style="width:0%"></i></div><p class="msg big"></p>
      <div class="keys">${btn('x')} דלי חם 🔥 · ${btn('b')} דלי קר 🧊 · ${btn('y')} לרוקן · ${btn('a')} מוכן!</div></div>`);
    const temp = el.querySelector('.temp'), bar = el.querySelector('.bar i'), msg = el.querySelector('.msg');
    let hot = 0, cold = 0, done = false;
    const T0 = () => (hot + cold ? Math.round((hot * 80 + cold * 10) / (hot + cold)) : null);
    const draw = () => { const v = T0(); temp.textContent = v === null ? '🌡️ --' : `🌡️ ${v}°  (${hot} 🔥 · ${cold} 🧊)`; const c = v === null ? '#ccc' : v > 50 ? '#e0715a' : v < 40 ? '#5aa3d9' : '#5cc46a'; bar.style.background = 'transparent'; bar.style.width = '60vh'; bar.parentNode && (bar.style.cssText = `width:${v === null ? 0 : Math.min(100, v)}%;background:${c}`); };
    draw();
    const add = (h) => { if (done) return; if (h) hot++; else cold++; K.tone(h ? 300 : 600, 0.12); msg.textContent = ''; draw(); };
    const ready = () => { if (done) return; const v = T0(); if (v !== null && v >= 40 && v <= 50 && hot + cold >= 2) { done = true; msg.textContent = 'נעים! הקופים קופצים פנימה.'; game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); }, 1200); } else { game.sfx.boop(); msg.textContent = v === null ? 'הבריכה ריקה!' : v > 50 ? 'עדיין חם מדי. אוי חם!' : 'קר מדי! הקופים רועדים.'; } };
    el.addEventListener('click', (e) => { if (e.target.closest('.keys')) ready(); else add(hot <= cold * 2); });
    K.setMG({ k, tick() { if (K.pressed(k, 'x')) add(true); if (K.pressed(k, 'b')) add(false); if (K.pressed(k, 'y')) { hot = cold = 0; draw(); } if (K.pressed(k, 'a')) ready(); } });
  }
  const RECIPE = {
    gal: [{ text: 'במתכון: "לכל ענן גדול: 3 שורשי ג\'ינג\'ר, 2 גבעולי למון גראס, וחצי קוקוס". עננוס גדול כמו ארבעה עננים. כמה ג\'ינג\'ר?', options: ['3', '7', '12', '4'], answer: '12' },
      { text: 'וכמה קוקוסים?', options: ['חצי', '1', '2', '4'], answer: '2' }],
    or: [{ text: 'במתכון כתוב: ג\'ינג\'ר, למון גראס, חלב קוקוס. מה עוד צריך כדי לבשל?', options: ['סיר', 'כדור', 'מטרייה', 'חכה'], answer: 'סיר' }],
    shai: [{ text: 'שי, מה שמים במרק?', options: ['🫚', '🧸', '👟'], answer: '🫚', speak: true }],
  };
  Q.addNPC({ ...MAK, pos: new THREE.Vector3(MAK_AT.x, 0, MAK_AT.z), r: 4, priority: true,
    ok: () => on() && F('cable_ok') && !Q.has('soup') && !F('soup_given'),
    label: () => (!F('pools6') ? '♨️ הבריכות השתגעו' : ingHeld() === 4 ? '🍲 לבשל את המרק' : `🍲 המתכון (${ingHeld()} מתוך 4)`),
    talk: (c) => {
      if (!F('pools6')) {
        const intro = { text: 'אורחים! הבריכות שלי השתגעו. אחת רותחת ואחת קפואה. הקופים שלי צורחים.', voice: 'q6_mk1' };
        if (c.kid === 'shai') return [intro, ...K.quiz([{ who: 'makoka', text: 'שי, שמי יד בבריכה. הבריכה האדומה, חמה או קרה?', options: ['🔥 חמה', '🧊 קרה'], answer: '🔥 חמה', speak: true }]), { run: () => calm(c.k) }];
        return [intro, { run: () => poolsGame(c.k, () => calm(c.k)) }];
      }
      if (ingHeld() < 4) return [{ text: `עוד חסרים: ${ING.filter((i) => !Q.has(i)).map((i) => Q.ITEMS[i].icon + ' ' + Q.ITEMS[i].name).join(', ')}.`, voice: null },
        ...(Q.has('coconut') && Q.has('rock6') ? [{ text: `קוקוס ואבן? חברו אותם בתרמיל (${bagKey()}) ויהיה חלב קוקוס.`, voice: null }] : [])];
      return [...K.quiz(RECIPE[c.kid].map((q) => ({ ...q, who: 'makoka' }))), ...ING.map((i) => ({ take: i })), { give: 'soup' },
        { text: 'מרק ענקי! עכשיו לפסגה. בזהירות מהקיטור.', voice: 'q6_mk4' }, { shells: 5 }];
    } });
  function calm(k) {
    Q.set('pools6');
    Q.talk(k, MAK, [{ text: 'אה, נעים. סוף סוף. אתם רוצים לדעת מי מתעטש? זה עננוס, דרקון הענן. הוא גר לבד על הפסגה. קר שם, והוא תמיד מצונן. כל אפצ\'י שלו זו סערה.', voice: 'q6_mk2' },
      { text: 'יש לי מתכון של סבתא שלי למרק נגד צינון. תביאו לי ג\'ינג\'ר, למון גראס, חלב קוקוס וסיר, ונבשל כאן, במעיין החם.', voice: 'q6_mk3' },
      { who: 'island', text: 'קרני המונית תעזור: יש קן ליד כל מקום באי.', voice: null }, { shells: 3 }]);
  }

  // ---------- the ingredients around the island ----------
  Q.addNPC({ ...GMA, pos: new THREE.Vector3(GINGER_AT.x, 0, GINGER_AT.z), r: 3.6, priority: true,
    ok: () => on() && F('pools6') && !Q.has('ginger') && !F('soup_given') && !Q.has('soup'), label: '🫚 ג\'ינג\'ר מהגינה של סבתא',
    talk: () => [{ text: 'ג\'ינג\'ר? מהגינה, בבקשה. ותראו, הצעיף מוכן! בצבעים שבחרתם.', voice: null }, { give: 'ginger' }, { give: 'scarf' }] });
  K.pickup('lemongrass', LEMON.x, LEMON.z, { when: () => on() && F('pools6') && !Q.has('lemongrass') && !Q.has('soup') && !F('soup_given') });
  K.pickup('coconut', COCO.x, COCO.z, { y: hY(COCO.x, COCO.z) + 1.2, when: () => on() && F('pools6') && !Q.has('coconut') && !Q.has('cmilk') && !Q.has('soup') && !F('soup_given') });
  K.pickup('rock6', ROCK.x, ROCK.z, { when: () => on() && F('pools6') && !Q.has('rock6') && !Q.has('cmilk') && !Q.has('soup') && !F('soup_given') });
  Q.addNPC({ ...CHEF, pos: new THREE.Vector3(CHEF_AT.x, 0, CHEF_AT.z), r: 3.8, priority: true,
    ok: () => on() && F('pools6') && !Q.has('pot') && !Q.has('soup') && !F('soup_given'), label: '🍲 לבקש סיר',
    talk: () => [{ text: 'סיר? למרק נגד צינון? בשביל דרקון? קחו את הגדול שלי. ותגידו לו שהשף שולח ד"ש.', voice: null }, { give: 'pot' }] });

  // ---------- the steam vents (P6.4) ----------
  const vents = Array.from({ length: 3 }, (_, i) => { const p = P(v0[0] + (v1[0] - v0[0]) * (0.3 + i * 0.25), v0[1] + (v1[1] - v0[1]) * (0.3 + i * 0.25)); const h = K.halo('rgba(255,255,255,1)', 4); h.position.set(p.x, p.y + 1.5, p.z); scene.add(h); return { h, p }; });
  K.anims.push((dt, t) => vents.forEach((v, i) => { const ph = (t * 1.2) % 4, on_ = ph < 3 && Math.floor(ph) === i; v.h.material.opacity = on_ ? 0.7 : 0.08; v.h.scale.setScalar(on_ ? 5 : 2); }));
  barriers.push({ ax: VENTS.x + 1 - 0.1, az: VENTS.z - 6, bx: VENTS.x + 1 + 0.1, bz: VENTS.z + 6, w: 1.4, locked: () => !F('vents6') });
  function ventsGame(k, win) {
    const kid = kidOf(k);
    const el = K.overlay('#5a5049', `<div class="braid"><h3>💨 פתחי הקיטור</h3><p>${kid === 'shai' ? 'שי מחזיקה חזק ביד. לוחצים כשכל הפתחים שקטים!' : 'הקיטור פורץ בקצב: אחת, שתיים, שלוש, הפסקה. עוברים רק בהפסקה!'}</p>
      <div class="seq"><b>💨</b><b>💨</b><b>💨</b><b>✅</b></div><p class="big step">0 / 3</p><p class="msg big"></p><div class="keys">${btn('a')} לרוץ</div></div>`);
    const cells = [...el.querySelectorAll('.seq b')], stepEl = el.querySelector('.step'), msg = el.querySelector('.msg');
    let t = 0, n = 0, done = false; const per = kid === 'shai' ? 1.1 : kid === 'or' ? 0.7 : 0.6;
    const phase = () => Math.floor((t / per) % 4);
    const go_ = () => { if (done) return; if (phase() === 3) { n++; K.tone(500 + n * 80, 0.15); msg.textContent = 'עברנו!'; stepEl.textContent = `${n} / 3`; if (n >= 3) { done = true; game.sfx.right(); setTimeout(() => { K.closeMG(el); win(); }, 900); } }
      else { game.sfx.boop(); msg.textContent = kid === 'shai' ? 'פוף! השיער של שי מתולתל לרגע 😄 מנסים שוב.' : 'אוף, קיטור! מחכים להפסקה.'; } };
    el.addEventListener('click', go_);
    K.setMG({ k, tick(dt) { t += dt; const p = phase(); cells.forEach((c, i) => { c.className = i === p ? 'now' : ''; }); if (K.pressed(k, 'a')) go_(); } });
  }
  Q.addNPC({ who: 'vents', name: 'פתחי הקיטור', icon: '💨', color: '#5a5049', pos: new THREE.Vector3(VENTS.x - 1.5, 0, VENTS.z), r: 4, priority: true,
    ok: () => on() && Q.has('soup') && !F('vents6'), label: '💨 לעבור בין פתחי הקיטור',
    talk: (c) => [{ who: 'island', text: 'בין הסלעים פורצים פתחי קיטור בקצב. אחת, שתיים, שלוש, הפסקה.', voice: 'q6_n3' }, { run: () => ventsGame(c.k, () => Q.set('vents6')) }] });

  // ---------- the peak: Ananos ----------
  const ana = { g: null };
  K.loadModel('npc-ananos', 6.5, 'height', 0.4).then((g) => { if (!g) return; ana.g = g; scene.add(g); });
  const drizzle = Array.from({ length: 8 }, (_, i) => { const s = K.emojiSprite('💧', 0.4); scene.add(s); return s; });
  const greyCloud = [0, 1, 2].map((i) => { const h = K.halo('rgba(120,125,140,1)', 22); h.material.blending = THREE.NormalBlending; h.material.opacity = 0.35; scene.add(h); return h; });
  K.anims.push((dt, t) => {
    const atCastle = F('ch6_done');
    const at = atCastle ? CASTLE_YARD : ANA_AT;
    greyCloud.forEach((h, i) => { h.visible = on() && !F('spark6'); h.position.set(PEAK.x + (i - 1) * 9, PEAK.h + 16 + Math.sin(t * 0.3 + i) * 1.5, PEAK.z); });
    if (!ana.g) return; ana.g.visible = on() || F('ch6_done');
    ana.g.position.set(at.x + (atCastle ? 9 : 0), at.y + (atCastle ? 0 : 0.2) + Math.sin(t * 1.2) * 0.25, at.z + (atCastle ? 4 : 0));
    const n = K.nearest(ana.g.position.x, ana.g.position.z); if (n) K.faceTo(ana.g, n.k.holder.position.x, n.k.holder.position.z, dt, 1.5);
    drizzle.forEach((d, i) => { d.visible = ana.g.visible && !F('spark6'); const u = (t * 0.8 + i / 8) % 1; d.position.set(ana.g.position.x + Math.sin(i * 2.3) * 2.5, ana.g.position.y + 3 - u * 3, ana.g.position.z + Math.cos(i * 1.9) * 2.5); });
  });
  // P6.5: Shai's lullaby with the singing crystal; mistakes simply blend in
  function lullaby(k, win) {
    const el = K.overlay('#7d94b5', `<div class="braid"><h3>🎵 שיר ערש לעננוס</h3><p>שי שרה "לה-לה-לה". לוחצים כשהקריסטל מהבהב</p>
      <p class="big" style="font-size:10vh;margin:1vh">🔮</p><div class="bar"><i style="width:0%"></i></div><div class="keys">${btn('a')}</div></div>`);
    const gem = el.querySelector('.big'), bar = el.querySelector('.bar i'); let t = 0, n = 0, done = false; const notes = [523, 659, 587, 523, 440, 523, 392, 523];
    const sing = () => { if (done) return; K.tone(notes[n % notes.length], 0.5, 'sine'); n++; bar.style.width = `${Math.min(100, (n / 8) * 100)}%`; if (n >= 8) { done = true; setTimeout(() => { K.closeMG(el); win(); }, 900); } };
    el.addEventListener('click', sing);
    K.setMG({ k, tick(dt) { t += dt; gem.style.filter = Math.sin(t * 4) > 0.3 ? 'drop-shadow(0 0 3vh #fff) brightness(1.4)' : 'none'; if (K.pressed(k, 'a') || K.pressed(k, 'x')) sing(); } });
  }
  Q.addNPC({ ...ANA, pos: new THREE.Vector3(ANA_AT.x, 0, ANA_AT.z - 4), r: 6, priority: true,
    ok: () => on() && F('vents6') && !F('ch6_done'),
    label: () => (!F('soup_given') ? '☁️ לגשת לעננוס' : '🎵 לשיר לעננוס שיר ערש'),
    talk: (c) => {
      if (!F('soup_given')) return [{ text: 'אל תתקרבו, אני... אַ... אַפְּצִ\'י! סליחה. סליחה. זה תמיד קורה.', voice: 'q6_an1' },
        { run: () => kids.forEach((kk) => { const dx = kk.holder.position.x - ANA_AT.x, dz = kk.holder.position.z - ANA_AT.z, L = Math.hypot(dx, dz) || 1; kk.holder.position.x += (dx / L) * 2; kk.holder.position.z += (dz / L) * 2; kk.fy = undefined; }) },
        { take: 'soup' }, { take: 'scarf' }, { set: 'soup_given' },
        { text: 'חם! זה... זה טוב. ואת הצעיף הזה סרגו בשבילי? אף אחד אף פעם לא סרג לי כלום.', voice: 'q6_an2' },
        { who: 'island', text: 'עננוס כורך את הצעיף שלוש פעמים, ואף אחד לא מבין איפה הצוואר שלו. עכשיו הוא צריך רק להירדם קצת.', voice: null }];
      if (c.kid !== 'shai' || !Q.has('xsong')) return [{ who: 'island', text: Q.has('xsong') ? `זה הרגע של שי! (${sw()} מחליף לשי, והיא שרה עם הקריסטל המזמר)` : 'צריך את הקריסטל המזמר מהמערה של פנגו.', voice: null }];
      return [{ run: () => lullaby(c.k, () => finish(c.k)) }];
    } });
  function finish(k) {
    Q.set('spark6'); Q.give('spark6', { quiet: true }); game.sfx.party && game.sfx.party();
    if (ch1 && ch1.flySpark) ch1.flySpark(new THREE.Vector3(ANA_AT.x, ANA_AT.y + 5, ANA_AT.z));
    Q.talk(k, NARR, [{ who: 'island', text: 'עננוס נרגע, ואז בא העיטוש האחרון. מהאף שלו יוצא ניצוץ האש! הניצוץ השישי חוזר לפנס הגדול.', voice: 'q6_n4' },
      { who: 'ananos', text: 'אוי. זה היה תקוע שם מהבוקר.', voice: 'q6_an3' },
      { who: 'ananos', text: 'כולם מתכוננים לחג. ראיתי מלמעלה. אני רק... אף פעם לא הזמינו אותי.', voice: 'q6_an4' },
      { who: 'kid', text: 'בוא.', voice: null }, { shells: 10 },
      { who: 'island', text: 'עננוס מרים את שלושתם על הגב, ועף אל הטירה.', voice: 'q6_n5' },
      { run: () => { Q.set('ch6_done'); Q.setChapter(7); kids.forEach((kk, i) => { const x = CASTLE_YARD.x - 2 + i * 1.6, z = CASTLE_YARD.z - 3; kk.holder.position.set(x, hY(x, z), z); kk.fy = undefined; }); } }]);
  }

  K.anims.push(() => {
    if (!on() || F('c6_intro') || Q.talking()) return;
    const kk = K.active().find((x) => Math.hypot(x.holder.position.x - CABLE.x, x.holder.position.z - CABLE.z) < 9);
    if (kk) Q.set('c6_intro');
  });
  // nearest {x, z} in a list to the lead kid, or the fallback when the list is empty
  const nearAt = (from, list, fb) => { let best = fb, d = Infinity; for (const p of list) { const dd = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0; if (dd < d) { d = dd; best = p; } } return { x: best.x, z: best.z }; };
  const STEPS = [
    { when: () => !F('cable_ok'), at: { x: CABLE.x, z: CABLE.z }, goal: '🚡 בראש הטרסות יש רכבל ישן', hints: ['הרכבל מעל החווה, בצד המזרחי.', 'חסר בו גלגל שיניים.', 'סבא נתן לכם גלגל שיניים!'] },
    { when: () => !F('pools6'), at: { x: MAK_AT.x, z: MAK_AT.z }, goal: '♨️ עזרו למאדאם מקוקה עם הבריכות', hints: ['מקוקה ליד המעיינות החמים.', 'דלי חם ודלי קר נותנים משהו באמצע.', 'שני דליים חמים ושני קרים יוצאים 45 מעלות.'] },
    { when: () => !Q.has('soup') && !F('soup_given'), at: (from) => { const m = []; if (!Q.has('ginger')) m.push(GINGER_AT); if (!Q.has('lemongrass')) m.push(LEMON); if (!Q.has('cmilk')) { if (!Q.has('coconut')) m.push(COCO); if (!Q.has('rock6')) m.push(ROCK); } if (!Q.has('pot') && CHEF_AT && Number.isFinite(CHEF_AT.x) && Number.isFinite(CHEF_AT.z)) m.push(CHEF_AT); return nearAt(from, m, MAK_AT); }, goal: () => `🍲 אספו את מרכיבי המרק (${ingHeld()} מתוך 4)`, hints: ['ג\'ינג\'ר אצל סבתא בחווה, למון גראס על גדות הנהר במנגרובים.', 'קוקוס ואבן על החוף במפרץ, וסיר אצל השף בשוק.', 'מונית קרני מטיסה לכל מקום. מחפשים את הקנים 🪺.'] },
    { when: () => !F('vents6'), at: { x: VENTS.x - 1.5, z: VENTS.z }, goal: '💨 עלו לפסגה, בין פתחי הקיטור', hints: ['השביל לפסגה יוצא מהמעיינות.', 'הקיטור פורץ בקצב.', 'רצים רק בהפסקה, אחרי השלישי.'] },
    { when: () => !F('soup_given'), at: { x: ANA_AT.x, z: ANA_AT.z - 4 }, goal: '☁️ מי מתעטש בפסגה?', hints: ['עננוס על הפסגה.', 'ניגשים אליו, גם אם הוא מתעטש.', 'נותנים לו את המרק.'] },
    { when: () => !F('ch6_done'), at: { x: ANA_AT.x, z: ANA_AT.z - 4 }, goal: '🎵 שי שרה לעננוס שיר ערש', hints: [`מחליפים לשי (${sw()}).`, 'צריך את הקריסטל המזמר.', 'לוחצים כשהקריסטל מהבהב.'] },
  ];
  const G = K.goals(on, STEPS, DAD);
  return { update: (dt, t, mode) => K.update(dt, t, mode), goal: G.goal, hint: G.hint, target: G.target, busy: () => !!K.mg(),
    debug: { K, CABLE, MAK_AT, VENTS, ANA_AT, GINGER_AT, LEMON, COCO, ROCK, CHEF_AT, mg: K.mg, ana } };
}
