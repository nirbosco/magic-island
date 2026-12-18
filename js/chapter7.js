// The finale, "The Night of a Thousand Lanterns". Ananos lands the kids in the castle yard. The stage is ready, but
// nobody knows the party is on: the kids send Karni out with invitations (who goes where), then answer the six lantern
// doors (each asks about the spark found behind it). The great lantern lights up, the whole family and every friend
// from the journey arrive in the yard, Dad finds out the dragon does not eat children, and the kids release their
// lanterns into the sky. Credits roll; in the morning Ananos is waiting with a question for the next adventure.
import * as THREE from 'three';
import { storyKit } from './storykit.js';

const CSS = `.credits{position:fixed;inset:0;z-index:60;background:radial-gradient(ellipse at 50% 30%,#1d2a52,#0a0f22);color:#fbe7b5;
  display:flex;flex-direction:column;align-items:center;overflow:hidden;font-family:inherit;direction:rtl}
.credits .roll{position:absolute;top:100%;width:100%;text-align:center;animation:roll 46s linear forwards}
.credits h1{font-size:9vh;margin:0 0 4vh;color:#ffd36a;text-shadow:0 0 3vh rgba(255,200,90,.6)}
.credits h2{font-size:4.2vh;margin:6vh 0 1.5vh;color:#ffd36a}.credits p{font-size:3.4vh;margin:.8vh 0}
.credits .skip{position:absolute;bottom:3vh;left:3vh;font-size:2.6vh;opacity:.7}
@keyframes roll{to{transform:translateY(calc(-100% - 100vh))}}`;

export function initChapter7(o) {
  const { scene, quest: Q, game, kids, heightAt, CASTLE, YARD, launchLanterns, ch1 } = o;
  const K = storyKit(o);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const { F, kidOf, btn } = K;
  const on = () => F('ch6_done');

  const NARR = { who: 'island', name: 'קול האי', icon: '✨', color: '#c79a2e' };
  const ANA = { who: 'ananos', name: 'עננוס', icon: '☁️', color: '#7d94b5' };
  const MOM = { who: 'mom', name: 'אמא', icon: '👩', face: 'assets/face-mom.jpg', color: '#e0567f' };
  const DAD = { who: 'dad', name: 'אבא', icon: '👨', face: 'assets/face-dad.jpg', color: '#3d6fd8' };
  const KARNI = { who: 'karni', name: 'קרני הקלאו', icon: '🐦', color: '#e0582a' };
  [MOM, DAD, ANA].forEach((sp) => Q.addNPC({ ...sp, pos: new THREE.Vector3(0, 0, -9999), r: 0, ok: () => false, talk: () => [] }));
  const hY = (x, z) => heightAt(x, z);

  // ---------- the yard: a stage with bunting, and later the guests ----------
  const stage = new THREE.Group(); stage.position.set(YARD.x, hY(YARD.x, YARD.z + 5), YARD.z + 5); scene.add(stage);
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.85 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.5, 3.5), wood); deck.position.y = 0.25; stage.add(deck);
    const cols = ['#e0567f', '#ffd36a', '#5aa3d9', '#5cc46a', '#c0587a', '#e0582a'];
    for (let i = 0; i < 14; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 3), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7, side: THREE.DoubleSide }));
      f.rotation.x = Math.PI; f.position.set(-4.2 + i * 0.65, 3.2 - Math.sin((i / 13) * Math.PI) * 0.6, 1.5); stage.add(f);
    }
    [-4.5, 4.5].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.6), wood); p.position.set(x, 1.8, 1.5); stage.add(p); });
  }
  K.anims.push(() => { stage.visible = on(); });

  // guests appear once the great lantern is lit
  const GUESTS = [
    ['npc-mom-anim', 1.75, -2.2, 0.5, 'אמא'], ['npc-dad-anim', 1.85, 2.2, 0.5, 'אבא'], ['npc-chef', 2.1, 7, 2, 'שף דובי'], ['npc-hopla', 1.6, 9.5, 4.5, 'הופלה'],
    ['npc-mayor', 1.7, -7, 2, 'ראש העיר'], ['npc-toka', 1.3, 5, 7.5, 'טוקה'], ['npc-bonzo', 2.2, -12, 9, 'בובה'], ['npc-pango', 1.2, -4.5, 7.5, 'פנגו'],
  ];
  const guests = [];
  GUESTS.forEach(([file, size, dx, dz, name]) => {
    K.loadModel(file, size).then((g) => {
      if (!g) return; const x = YARD.x + dx, z = YARD.z + dz; g.position.set(x, hY(x, z), z); g.rotation.y = Math.atan2(YARD.x - x, YARD.z + 5 - z); g.visible = false; scene.add(g);
      const tag = K.nameTag(name, '#c79a2e', 1.6); tag.position.set(x, hY(x, z) + size + 0.5, z); tag.visible = false; scene.add(tag); guests.push({ g, tag, ph: Math.random() * 6 });
    });
  });
  K.anims.push((dt, t) => guests.forEach((gu) => { gu.g.visible = gu.tag.visible = F('guests7'); gu.g.position.y += Math.sin(t * 6 + gu.ph) * 0.004 * (F('party7') ? 4 : 1); }));

  // ---------- P7.1: invitations (who goes where) ----------
  const INVITE = {
    gal: [{ text: 'סבא שמצאנו בבקתת הדייג, לאן קרני צריכה לטוס עם ההזמנה שלו?', options: ['🌳 נהר המנגרובים', '🌾 מדרגות האורז', '🏙️ נמל המנגו', '💦 עמק המפלים'], answer: '🌳 נהר המנגרובים' },
      { text: 'ומי גר במגדלור?', options: ['שף דובי', 'אבא', 'ראש העיר', 'פנגו'], answer: 'אבא' },
      { text: 'יש 6 הזמנות, וקרני לוקחת 2 בכל טיסה. כמה טיסות?', options: ['2', '3', '4', '6'], answer: '3' }],
    or: [{ text: 'סבתא שסרגה את הצעיף, איפה היא גרה?', options: ['🌾 בחווה, במדרגות האורז', '🏮 בשוק הלילה', '🏖️ במפרץ'], answer: '🌾 בחווה, במדרגות האורז' },
      { text: 'יש 3 הזמנות לנמל ו-2 לעמק. כמה הזמנות בסך הכול?', options: ['4', '5', '6'], answer: '5' }],
    shai: [{ text: 'שי, איזה צבע מעטפה לאמא? אמא אוהבת ורוד!', options: ['💗', '💙', '💚'], answer: '💗', speak: true }],
  };
  // ---------- P7.2: the six lantern doors, one question per spark ----------
  const DOORS = {
    gal: [{ text: '🚪 דלת 1: מי נתן לנו את הניצוץ הראשון?', options: ['שמונה התמנון', 'פנגו', 'קרני', 'בובה'], answer: 'שמונה התמנון' },
      { text: '🚪 דלת 2: איפה נדלק הניצוץ השני?', options: ['בעץ הגחליליות', 'במגדלור', 'במקדש', 'בפסגה'], answer: 'בעץ הגחליליות' },
      { text: '🚪 דלת 3: מה בנינו כדי לחלץ את אבא?', options: ['מעלית', 'גשר', 'רפסודה', 'סולם חבלים'], answer: 'מעלית' },
      { text: '🚪 דלת 4: מי שר לעטלפים במערה?', options: ['גל', 'אור', 'שי', 'כולנו ביחד'], answer: 'כולנו ביחד' },
      { text: '🚪 דלת 5: מה העיר את המקדש?', options: ['דיסקת השמש', 'מטרייה', 'פעמון', 'צעיף'], answer: 'דיסקת השמש' },
      { text: '🚪 דלת 6: מאיפה יצא הניצוץ האחרון?', options: ['מהאף של עננוס', 'מהבריכה החמה', 'מהקן של קרני', 'מהסיר'], answer: 'מהאף של עננוס' }],
    or: [{ text: '🚪 ניצוץ 1: מי היה בצדפה?', options: ['פנינה', 'דג', 'מפתח'], answer: 'פנינה' },
      { text: '🚪 ניצוץ 3: איפה היה אבא תקוע?', options: ['במגדלור', 'בעץ', 'במערה'], answer: 'במגדלור' },
      { text: '🚪 ניצוץ 5: מי שמר על שער המקדש?', options: ['פו ופי', 'קרני', 'טוקה'], answer: 'פו ופי' },
      { text: '🚪 ניצוץ 6: מה בישלנו לעננוס?', options: ['מרק', 'עוגה', 'אורז'], answer: 'מרק' }],
    shai: [{ text: 'שי, כמה ניצוצות יש בפנס? בואי נספור: אחת, שתיים...', options: ['3', '6', '10'], answer: '6', speak: true }],
  };

  // ---------- the lantern release (P7.3): everybody presses A, lanterns rise ----------
  function releaseGame(k, win) {
    const el = K.overlay('#ffd36a', `<div class="braid"><h3>🏮 משחררים את הפנסים</h3><p>כל לחיצה משחררת פנס לשמיים. משחררים עשרים!</p>
      <p class="big n" style="font-size:8vh">🏮 0 / 20</p><div class="bar"><i style="width:0%"></i></div><div class="keys">${btn('a')} לשחרר</div></div>`);
    const nEl = el.querySelector('.n'), bar = el.querySelector('.bar i'); let n = 0, done = false;
    const go_ = () => { if (done) return; n++; K.tone(400 + (n % 8) * 60, 0.18, 'sine'); launchLanterns && launchLanterns(1); nEl.textContent = `🏮 ${n} / 20`; bar.style.width = `${n * 5}%`;
      if (n >= 20) { done = true; launchLanterns && launchLanterns(60); game.sfx.party && game.sfx.party(); setTimeout(() => { K.closeMG(el); win(); }, 1400); } };
    el.addEventListener('click', go_);
    K.setMG({ k, tick() { for (const kk of K.active()) if (K.pressed(kk, 'a')) go_(); if (K.pressed(k, 'x')) go_(); } });
  }
  // fireworks: bursts of coloured halos over the castle while the party runs
  const bursts = [];
  K.anims.push((dt, t) => {
    if (F('party7') && Math.random() < dt * 1.6) {
      const c = ['rgba(255,120,150,1)', 'rgba(255,220,120,1)', 'rgba(120,200,255,1)', 'rgba(150,255,170,1)'][Math.floor(Math.random() * 4)];
      const h = K.halo(c, 1); h.position.set(CASTLE.x + (Math.random() - 0.5) * 40, CASTLE.h + 32 + Math.random() * 14, CASTLE.z + (Math.random() - 0.5) * 20); scene.add(h); bursts.push({ h, u: 0 });
    }
    for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; b.u += dt * 0.7; b.h.scale.setScalar(1 + b.u * 6); b.h.material.opacity = Math.max(0, 0.55 * (1 - b.u)); if (b.u >= 1) { scene.remove(b.h); bursts.splice(i, 1); } }
  });

  function credits(done) {
    const el = document.createElement('div'); el.className = 'credits';
    el.innerHTML = `<div class="roll"><h1>✨ האי הקסום ✨</h1><p>ליל אלף הפנסים</p>
      <h2>בתפקידים הראשיים</h2><p>גל</p><p>אור</p><p>שי</p>
      <h2>ההורים</h2><p>אמא, מדריכת הצלילה</p><p>אבא, שומר המגדלור (בעל כורחו)</p>
      <h2>חברים מהדרך</h2><p>סבתא צבה · פילפילון · שמונה התמנון · טוקה השממית · בובה התאו</p><p>שף דובי · ראש העיר · הופלה · פנגו · קרני הקלאו</p><p>פו ופי · דחלילון · מאדאם מקוקה</p>
      <h2>ובתפקיד הדרקון</h2><p>עננוס, שכבר לא מצונן</p>
      <h2>תודה מיוחדת</h2><p>לסבים ולסבתות, לבני הדודים, ולכל מי שבא לחג</p>
      <h1 style="margin-top:14vh">סוף</h1><p>...או אולי רק ההתחלה</p></div><div class="skip">${btn('a')} לדלג</div>`;
    document.body.appendChild(el); let closed = false;
    const close = () => { if (closed) return; closed = true; el.remove(); done(); };
    el.addEventListener('click', close); setTimeout(close, 47000);
    K.setMG({ k: K.active()[0], tick() { for (const kk of K.active()) if (K.pressed(kk, 'a') || K.pressed(kk, 'b')) close(); } });
  }

  const finale = (k) => [
    { who: 'island', text: 'שש דלתות נסגרות, והפנס הגדול נדלק באור זהב.', voice: 'q7_n2' },
    { who: 'mom', text: 'אני רואה את האור מהלגונה! אנחנו באים!', voice: 'q7_m1' },
    { set: 'guests7' }, { who: 'island', text: 'כולם מגיעים.', voice: 'q7_n3' },
    { who: 'dad', text: 'הוא... אוכל ילדים?', voice: 'q7_d1' }, { who: 'kid', text: 'אבא! הוא אוכל מרק.', voice: null },
    { who: 'island', text: 'ליל אלף הפנסים מתחיל. שחררו את הפנסים שלכם!', voice: 'q7_n4' },
    { run: () => { Q.set('party7'); releaseGame(k, () => after(k)); } }];
  function after(k) {
    Q.talk(k, DAD, [{ who: 'dad', text: 'ידעתי שתצליחו. איזה לילה.', voice: 'q7_d2' }, { shells: 20 },
      { run: () => credits(() => Q.talk(k, NARR, [{ who: 'island', text: 'בוקר. השמש עולה על האי, ועננוס מחכה ליד הטירה.', voice: 'q7_n5' },
        { who: 'ananos', text: 'רוצים לראות איפה אני גר באמת? למעלה, מעל העננים, יש איים שאף אחד עוד לא ראה.', voice: 'q7_an1' },
        { run: () => { Q.set('game_done'); Q.setChapter(8); game.toast('🏆 סיימתם את האי הקסום! אפשר להמשיך לשחק, לבנות ולחקור.', 6000); } }])) }]);
  }

  Q.addNPC({ who: 'stage', name: 'במת החג', icon: '🎪', color: '#c79a2e', pos: new THREE.Vector3(YARD.x, 0, YARD.z + 5), r: 6, priority: true,
    ok: () => on() && !F('party7'),
    label: () => (!F('invites7') ? '💌 לשלוח הזמנות לחג' : '🚪 שש דלתות הפנס'),
    talk: (c) => (!F('invites7')
      ? [{ who: 'karni', text: 'אני לוקחת את ההזמנות! רק תגידו לי לאן לטוס.', voice: null }, ...K.quiz(INVITE[c.kid].map((q) => ({ ...q, who: 'karni' }))), { set: 'invites7' },
        { who: 'island', text: 'קרני ממריאה עם ערימה של מעטפות צבעוניות. עכשיו נשאר להדליק את הפנס הגדול: לכל ניצוץ יש דלת, ובכל דלת שאלה.', voice: null }]
      : [...K.quiz(DOORS[c.kid].map((q) => ({ ...q, who: 'island' })), { retry: 'הדלת נשארת פתוחה. נסו להיזכר שוב.' }), ...finale(c.k)]) });
  Q.addNPC({ ...ANA, pos: new THREE.Vector3(YARD.x + 9, 0, YARD.z + 4), r: 5, priority: false, ok: () => F('game_done'), label: '☁️ עננוס',
    talk: () => [{ text: 'עוד לא אמרתם לי אם אתם רוצים לבוא. אני מחכה. בלי אפצ\'י, מבטיח.', voice: null }] });

  // the finale opens when Ananos lands the kids in the yard
  K.anims.push(() => {
    if (!on() || F('c7_intro') || Q.talking()) return;
    const kk = K.active().find((x) => Math.hypot(x.holder.position.x - YARD.x, x.holder.position.z - YARD.z) < 20);
    if (kk) Q.talk(kk, NARR, [{ who: 'island', text: 'חצר הטירה. הבמה מוכנה, הקישוטים תלויים. רק דבר אחד חסר: אף אחד לא יודע שיש חג! צריך להזמין את כולם.', voice: 'q7_n1' }, { set: 'c7_intro' }]);
  });

  const STEPS = [
    { when: () => !F('invites7'), at: { x: YARD.x, z: YARD.z + 5 }, goal: '💌 שלחו הזמנות לכל מי שפגשתם', hints: ['ניגשים לבמה בחצר הטירה.', 'קרני לוקחת את ההזמנות.', 'כל אחד מקבל הזמנה למקום שבו מצאנו אותו.'] },
    { when: () => !F('party7'), at: { x: YARD.x, z: YARD.z + 5 }, goal: '🚪 ענו על שש דלתות הפנס', hints: ['שוב לבמה.', 'כל דלת שואלת על ניצוץ אחד מהמסע.', 'נזכרים מה קרה בכל פרק.'] },
    { when: () => !F('game_done'), at: { x: YARD.x, z: YARD.z + 5 }, goal: '🏮 משחררים את הפנסים!', hints: ['לוחצים A שוב ושוב.', 'עשרים פנסים לשמיים.', 'כולם יכולים ללחוץ ביחד.'] },
  ];
  const G = K.goals(on, STEPS, DAD);
  return { update: (dt, t, mode) => K.update(dt, t, mode), goal: G.goal, hint: G.hint, target: G.target, busy: () => !!K.mg(), debug: { K, YARD, mg: K.mg, guests, launch: launchLanterns } };
}
