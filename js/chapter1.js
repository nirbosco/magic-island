// Prologue and chapter 1, "Mom and the sea". A giant sneeze from the mountain scatters the family and puts out the great
// lantern of the castle. On the beach the kids find their backpack and a shell that rings with Dad's voice, then Mom in
// the lagoon teaches them to dive. Grandma Turtle's garden, Pilpilon hiding, a giggling giant clam and Shmone the octopus
// lead to the first spark and a propeller, and the repaired boat ends the chapter.
import * as THREE from 'three';

const CSS = `
  .mg { position: fixed; inset: 0; z-index: 11; display: grid; place-items: center; background: rgba(20, 30, 60, .55); backdrop-filter: blur(4px); font-family: Rubik, Arial; direction: rtl; }
  .mg .box { background: #fffaf0; border-radius: 3vh; padding: 3vh 4vh; min-width: 60vh; text-align: center; box-shadow: 0 2vh 6vh rgba(0,0,0,.4); border: .6vh solid var(--c, #3d8bff); }
  .mg h3 { margin: 0 0 1vh; font: 800 3.6vh Rubik; color: #2b2233; } .mg p { margin: 0 0 2vh; font: 500 2.8vh Rubik; color: #5a4d63; }
  .mg .shells { position: relative; height: 18vh; width: var(--w); margin: 0 auto 2vh; }
  .mg .sh { position: absolute; bottom: 0; width: 14vh; height: 14vh; font-size: 11vh; line-height: 14vh; transition: left .32s ease-in-out, transform .25s; cursor: pointer; }
  .mg .sh.lift { transform: translateY(-6vh) rotate(-12deg); } .mg .sh.sel { filter: drop-shadow(0 0 1.4vh #ffcc33); }
  .mg .pearl { position: absolute; bottom: 0; width: 14vh; font-size: 6vh; transition: left .32s ease-in-out; }
  .mg .level { position: relative; width: 70vh; height: 7vh; border-radius: 4vh; background: linear-gradient(90deg, #f6c9c4, #d6f5d0 40%, #d6f5d0 60%, #f6c9c4); margin: 2vh auto; }
  .mg .level i { position: absolute; top: .8vh; width: 5.4vh; height: 5.4vh; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff, #8fd3ff); box-shadow: 0 0 1vh #5cb8ff; }
  .mg .bar { height: 2.4vh; border-radius: 2vh; background: #eee3d0; overflow: hidden; margin: 1vh auto 0; width: 70vh; } .mg .bar b { display: block; height: 100%; background: #2fb24a; width: 0; }
  .mg .keys { margin-top: 1.6vh; font: 600 2.2vh Rubik; color: #8a7a93; }
`;

export function initChapter1(o) {
  const { scene, quest, game, input, kids, joined, heightAt, shoreZ, gltf, creatures, castle, play, rumble, setGoal } = o;
  const canSwim = o.canSwim || (() => true);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const Q = quest, F = (f) => Q.flag(f);
  const active = () => kids.filter((k) => k.player >= 0 && joined[k.player]);
  const lead = () => active()[0];
  const kidName = (k) => (k.name === 'kid-gal' ? 'גל' : k.name === 'kid-or' ? 'אור' : 'שי');
  const kb = () => input.mode === 'kbm';

  // ---------- items of this chapter ----------
  [['shell', '🐚', 'קונכיית הקשר'], ['bag', '🎒', 'התרמיל'], ['mask', '🤿', 'מסכת הצלילה של אמא'], ['lotus', '🪷', 'זרעי לוטוס'],
    ['feather', '🪶', 'נוצת שחף'], ['stick', '🪵', 'מקל סחף'], ['tickle', '🪄', 'מקל דגדוג'], ['pearl', '⚪', 'פנינה'], ['prop', '⚙️', 'מדחף'], ['spark1', '✨', 'ניצוץ הים']]
    .forEach(([id, ic, n]) => Q.item(id, ic, n));
  Q.combo = Q.combo || [];
  Q.combo.push({ a: 'feather', b: 'stick', out: 'tickle', say: '🪶 + 🪵 = 🪄 מקל דגדוג!' });

  // ---------- the people and creatures (portraits until the family photos arrive) ----------
  const NARR = { who: 'island', name: 'קול האי', icon: '✨', color: '#c79a2e' };
  const DAD = { who: 'dad', name: 'אבא', icon: '📞', face: 'assets/face-dad.jpg', color: '#3d6fd8' };
  const MOM = { who: 'mom', name: 'אמא', icon: '🏊‍♀️', face: 'assets/face-mom.jpg', color: '#1aa3a3' };
  const TURTLE = { who: 'turtle', name: 'סבתא צבה', icon: '🐢', color: '#3e9a54' };
  const PILPI = { who: 'pilpi', name: 'פילפילון', icon: '🐘', color: '#8b7fb8' };
  const OCTO = { who: 'octo', name: 'שמונה התמנון', icon: '🐙', color: '#8e4ec6' };
  [NARR, DAD].forEach((n) => Q.NPCS.push(n));

  // ---------- little helpers: floating emoji, sparkles ----------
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
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    sp.material.toneMapped = true; sp.material.opacity = 0.92; sp.scale.set(2.2, 0.69, 1); return sp;
  }
  const anims = [];
  // something lying in the world that a kid picks up by walking into it
  const pickups = [];
  function pickup(id, x, z, { y = null, when = () => true, emoji, size = 0.9, onTake } = {}) {
    const g = new THREE.Group(); const sp = emojiSprite(emoji || Q.ITEMS[id].icon, size * 1.25); const h = halo('rgba(255,230,140,.9)', size * 1.8);
    h.material.opacity = 0.35; sp.renderOrder = 6;
    g.add(h, sp); g.position.set(x, (y ?? heightAt(x, z)) + 0.7, z); g.visible = false; scene.add(g);
    const P = { id, g, sp, when, onTake, y0: g.position.y }; pickups.push(P); return P;
  }

  // ---------- the great lantern on top of the castle, with one light per spark ----------
  const lantern = new THREE.Group(); lantern.position.set(castle.x, castle.y, castle.z); scene.add(lantern);
  const core = halo('rgba(255,200,90,1)', 6); lantern.add(core);
  const dots = Array.from({ length: 6 }, (_, i) => { const d = halo('rgba(255,240,170,1)', 1.6); const a = (i / 6) * Math.PI * 2; d.position.set(Math.cos(a) * 3, Math.sin(a) * 0.6, Math.sin(a) * 3); lantern.add(d); return d; });
  const sparks = () => ['spark1', 'spark2', 'spark3', 'spark4', 'spark5', 'spark6'].filter((s) => F(s)).length;
  anims.push((dt, t) => {
    const n = sparks(); core.material.opacity = 0.15 + n * 0.13 + Math.sin(t * 2) * 0.03;
    dots.forEach((d, i) => { d.material.opacity = i < n ? 0.9 + Math.sin(t * 3 + i) * 0.1 : 0.12; });
    lantern.rotation.y = t * 0.2;
  });
  // a spark flying from where it was found up to the lantern
  function flySpark(from) {
    const s = halo('rgba(255,235,150,1)', 2.2); s.position.copy(from); scene.add(s);
    const a = from.clone(), b = lantern.position.clone(); let u = 0;
    anims.push(function f(dt) { if (u >= 1) return; u = Math.min(1, u + dt * 0.25); s.position.lerpVectors(a, b, u); s.position.y += Math.sin(u * Math.PI) * 25; if (u >= 1) { scene.remove(s); game.sfx.light(); } });
  }

  // ---------- story positions ----------
  const BAG = { x: 7, z: shoreZ(7) + 5 }, SHELL = { x: -3, z: shoreZ(-3) + 1.2 };
  const RAFT = { x: 23, z: -28 }; // open water, clear of the moored longtail boats
  const SAND = { x: -36, z: shoreZ(-36) + 3.5 };
  const CLAM = { x: -16, z: -62 };
  const OCTO_AT = new THREE.Vector3(25.5, 0, -67.5);
  const BOAT = { x: -30, z: shoreZ(-30) - 6 };

  // ---------- prologue ----------
  pickup('bag', BAG.x, BAG.z, { when: () => F('intro') && !F('bag'), size: 1.2, onTake: () => { Q.set('bag'); } });
  pickup('shell', SHELL.x, SHELL.z, { when: () => F('bag') && !F('shell'), onTake: (k) => { Q.set('shell'); setTimeout(() => Q.talk(k, DAD, [
    { who: 'dad', text: 'הלו? שומעים אותי? זה אבא! אני תקוע במקום גבוה מאוד. רואה מכאן ים ובתים קטנים.', voice: 'q_dad1' },
    { who: 'dad', text: kb() ? 'אל תדאגו, יש פה נוף מעולה. אם תצטרכו עזרה, תלחצו G ותתקשרו אליי.' : 'אל תדאגו, יש פה נוף מעולה. אם תצטרכו עזרה, תחזיקו את הכפתור הצהוב ותתקשרו אליי.', voice: kb() ? null : 'q_dad2' },
    { who: 'island', text: 'שמעתם שריקה? היא באה מהלגונה. מישהו שם מחכה לכם.', voice: 'q_n5' },
  ]), 700); } });
  function intro() {
    const k = lead(); if (!k || F('intro')) return;
    if (window.__media && window.__media.active && window.__media.active()) { setTimeout(intro, 800); return; } // wait for the film to end
    // after the opening film the story is already told: the island only points the kids to their backpack
    const film = !!(window.__media && window.__media.seen && window.__media.seen(0));
    Q.talk(k, NARR, film ? [
      { who: 'island', text: 'קודם כול, התרמיל שלכם נפל ליד הסלעים בחוף. לכו להביא אותו.', voice: 'q_n4' },
      { set: 'intro' },
    ] : [
      { who: 'island', text: 'רגע לפני שהסירה הגיעה לחוף, מההר נשמע אַ... אַ... אַפְּצִ\'ייי ענקי!', voice: 'q_n1' },
      { who: 'island', text: 'הרוח העיפה את כל המשפחה לכל עבר, והפנס הגדול של הטירה נכבה. שישה ניצוצות נפלו בפינות האי.', voice: 'q_n2' },
      { who: 'island', text: 'בלי הפנס הגדול אף אחד לא ימצא את הדרך לטירה. מצאו את המשפחה, אספו את הניצוצות והדליקו אותו לפני ליל הפנסים.', voice: 'q_n3' },
      { who: 'island', text: 'קודם כול, התרמיל שלכם נפל ליד הסלעים בחוף. לכו להביא אותו.', voice: 'q_n4' },
      { set: 'intro' },
    ]);
  }

  // ---------- Mom on her raft in the lagoon ----------
  const raft = new THREE.Group(); raft.position.set(RAFT.x, 0.08, RAFT.z); scene.add(raft);
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 0.8 });
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 3.6), wood); p.position.set(-1.5 + i * 0.6, 0, 0); raft.add(p); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6), new THREE.MeshStandardMaterial({ color: '#eee' })); pole.position.set(0.6, 1.3, 0.6); raft.add(pole);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.6, 10), new THREE.MeshStandardMaterial({ color: '#ff7a59', roughness: 0.6 })); umb.position.set(0.6, 2.7, 0.6); raft.add(umb);
    const towel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 2), new THREE.MeshStandardMaterial({ color: '#4fc3d9' })); towel.position.set(-0.6, 0.14, -0.4); raft.add(towel);
    const badge = nameTag('🤿 אמא', '#1aa3a3'); badge.position.set(0.6, 3.35, 0.6); badge.renderOrder = 5; raft.add(badge);
    { const h = halo('rgba(120,220,255,.8)', 3.5); h.position.set(-0.4, 1.6, -0.2); raft.add(h); }
    anims.push((dt, t) => { raft.position.y = 0.08 + Math.sin(t * 1.3) * 0.06; raft.rotation.z = Math.sin(t * 0.9) * 0.03; badge.position.y = 3.35 + Math.sin(t * 2) * 0.06; });
  }
  // Mom herself, standing on the raft: waves when the kids come near, talks with her hands, cheers when they dive well
  const momFx = { mixer: null, clips: {}, cur: null, cheerT: 0, waveT: 3, root: null };
  gltf.load('assets/models/npc-mom-anim.glb', (g) => {
    const root = g.scene; root.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; } });
    root.position.set(-0.3, 0.11, -0.5); raft.add(root); momFx.root = root;
    momFx.mixer = new THREE.AnimationMixer(root);
    const keys = [['idle', 'idle'], ['wave', 'wave'], ['hands_open', 'talk'], ['hip', 'talk2'], ['cheer', 'cheer']];
    g.animations.forEach((c) => {
      const n = c.name.toLowerCase(); const hit = keys.find(([k]) => n.includes(k)); if (!hit || n.includes('swim')) return;
      for (const tr of c.tracks) if (tr.name.endsWith('.position')) { const v = tr.values; for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } }
      momFx.clips[hit[1]] = momFx.mixer.clipAction(c);
    });
    momPlay('idle');
  });
  function momPlay(k) {
    const a = momFx.clips[k]; if (!a || momFx.cur === a) return;
    a.reset().fadeIn(0.3).play(); if (momFx.cur) momFx.cur.fadeOut(0.3); momFx.cur = a;
  }
  anims.push((dt) => {
    if (!momFx.mixer) return; momFx.mixer.update(dt);
    const near = active().map((k) => ({ k, d: Math.hypot(k.holder.position.x - RAFT.x, k.holder.position.z - RAFT.z) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 30) { // turn to face the closest kid
      const want = Math.atan2(near.k.holder.position.x - RAFT.x, near.k.holder.position.z - RAFT.z) - raft.rotation.y;
      let dA = want - momFx.root.rotation.y; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); momFx.root.rotation.y += dA * Math.min(1, dt * 3);
    }
    const speaking = document.querySelector('.talk.on .n')?.textContent === 'אמא';
    momFx.cheerT -= dt; momFx.waveT -= dt;
    if (momFx.cheerT > 0) momPlay('cheer');
    else if (speaking) momPlay(momFx.clips.talk2 && Math.floor(performance.now() / 4000) % 2 ? 'talk2' : 'talk');
    else if (near && near.d < 28 && !F('mom') && momFx.waveT < 0) { momPlay('wave'); if (momFx.waveT < -3) momFx.waveT = 5; }
    else momPlay('idle');
  });
  MOM.pos = new THREE.Vector3(RAFT.x, 0, RAFT.z); MOM.r = 6.5;
  MOM.ok = () => F('shell');
  MOM.label = () => (F('lesson') ? '💬 לדבר עם אמא' : rings.length ? '🤿 הטבעות של אמא' : '🏊‍♀️ לשחות אל אמא');
  MOM.talk = (c) => {
    if (!F('mom')) return [
      { text: 'ילדים! איזה מזל שאתם בסדר! אני קצת רטובה, אבל הכול טוב.', voice: 'q_mom1' },
      { text: 'לפני שאתם יוצאים לחפש את כולם, אני רוצה לראות אתכם צוללים. ככה אני רגועה.', voice: 'q_mom2' },
      { text: kb() ? 'אני זורקת טבעות למים, ואתם מביאים לי אותן. מחזיקים C כדי לצלול, ורווח כדי לעלות.' : 'אני זורקת טבעות למים, ואתם מביאים לי אותן. מחזיקים את הכפתור האדום כדי לצלול, ואת הירוק כדי לעלות.', voice: kb() ? null : 'q_mom3' },
      { set: 'mom' }, { run: (cx) => throwRings(cx.k) },
    ];
    // asking Mom again always helps: the rings that are left land close to the raft (and after a reload she throws a new set)
    if (!F('lesson')) {
      const left = rings.filter((r) => !r.got).length;
      if (!left) return [{ text: 'בואו ננסה שוב! אני זורקת טבעות, הפעם קרוב אליי.', voice: null }, { run: (cx) => throwRings(cx.k, true) }];
      return [{ text: `עוד ${left} טבעות! אני זורקת אותן קרוב יותר, תראו איך הן זוהרות.`, voice: null }, { run: () => throwRings(null, true, true) }];
    }
    return [{ text: 'אני מחכה פה לכל מי שיגיע לחוף. ואם מישהו רוצה תחרות שחייה, אני פה!', voice: 'q_mom7' }];
  };
  Q.addNPC(MOM);

  // P1.1 the diving lesson: rings at different depths around the raft, more and deeper for the older kids
  const rings = [];
  let ringsAt = 0, ringKid = 'gal';
  function throwRings(k, near = false, keepCount = false) {
    const left = rings.filter((r) => !r.got).length;
    rings.forEach((r) => scene.remove(r.m)); rings.length = 0; ringsAt = performance.now();
    if (k) ringKid = k.name.slice(4);
    const kid = ringKid, n = keepCount ? Math.max(1, left) : kid === 'gal' ? 5 : kid === 'or' ? 3 : 1;
    const cols = ['#ff5f6d', '#ffc23d', '#3dd68c', '#3d8bff', '#b45cff'];
    for (let i = 0; i < n; i++) {
      let x, z, fl, tries = 0;
      // spread out around the raft, never on top of another ring
      // only where a kid can really swim (inside the bay, away from huts, boats and the big turtle)
      do { const a = Math.random() * 6.28, d = (near ? 3 : 4) + Math.random() * (kid === 'shai' || near ? 3.5 : 10); x = RAFT.x + Math.cos(a) * d; z = RAFT.z + Math.sin(a) * d; fl = heightAt(x, z); tries++; }
      while (((fl > (kid === 'shai' ? -0.9 : -1.8)) || !canSwim(x, z) || rings.some((r) => Math.hypot(r.m.position.x - x, r.m.position.z - z) < 3)) && tries < 160);
      if (tries >= 160) { const a = i / n * 6.28; x = RAFT.x + Math.cos(a) * 3.5; z = RAFT.z + Math.sin(a) * 3.5; fl = heightAt(x, z); }
      // before the mask you can dive about a metre and a half; the older kids get the deepest of those
      const depth = kid === 'shai' ? Math.max(fl + 0.5, -0.7) : Math.max(fl + 0.6, kid === 'gal' ? -1.6 : -1.3);
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 24), new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.9 }));
      m.position.set(x, depth, z); m.rotation.x = Math.PI / 2; scene.add(m);
      rings.push({ m, got: false });
    }
    game.sfx.open && game.sfx.open();
  }
  function ringsUpdate(dt, t) {
    if (!rings.length || F('lesson')) return;
    for (const r of rings) {
      if (r.got) continue;
      r.m.rotation.z = t; r.m.position.y += Math.sin(t * 2 + r.m.position.x) * 0.002;
      // a ring nobody reached for a minute floats up to just under the surface, so it can always be caught
      if (performance.now() - ringsAt > 60000 && r.m.position.y < -0.5) r.m.position.y += dt * 0.3;
      for (const k of active()) {
        const p = k.holder.position; const dy = r.m.position.y - (p.y + 0.7);
        if (Math.hypot(p.x - r.m.position.x, p.z - r.m.position.z) < 1.6 && Math.abs(dy) < 1.8) {
          r.got = true; scene.remove(r.m); game.sfx.catch(); rumble(k.player, 0.3, 90);
          const left = rings.filter((x) => !x.got).length;
          game.toast(left ? `🤿 ${kidName(k)} הביא${k.name === 'kid-gal' ? '' : 'ה'} טבעת! עוד ${left}` : '🤿 כל הטבעות אצלכם!', 1800);
          if (!left) momFx.cheerT = 3;
          if (!left) setTimeout(() => Q.talk(k, MOM, [
            { text: 'וואו! אתם צוללים מעולה!', voice: 'q_mom4' },
            { text: 'ידעתם שבועות תמיד עולות למעלה? אוויר קל יותר ממים. בגלל זה גם אנחנו צריכים לעלות לנשום.', voice: 'q_mom5' },
            { text: 'קחו את מסכת הצלילה שלי, מהתחרות הראשונה שלי. איתה אפשר לצלול עמוק, עד השונית.', voice: 'q_mom6' },
            { give: 'mask' }, { set: 'lesson' }, { shells: 3 },
            { text: 'עכשיו לכו להגיד שלום לסבתא צבה. היא שוחה ליד החוף.', voice: 'q_mom8' },
          ]), 900);
        }
      }
    }
  }

  // ---------- P1.2 Grandma Turtle's garden ----------
  const FLOWER = { red: ['🌹', 'אדום', 'אדומים'], yellow: ['🌼', 'צהוב', 'צהובים'], pink: ['🌸', 'ורוד', 'ורודים'] };
  const carried = Q.S.flags.flowers || { red: 0, yellow: 0, pink: 0 };
  const flowersTotal = () => carried.red + carried.yellow + carried.pink;
  for (let i = 0; i < 21; i++) {
    const c = ['red', 'yellow', 'pink'][i % 3]; const x = -48 + (i * 4.6) % 92 + Math.random() * 2, z = shoreZ(x) + 2.5 + Math.random() * 6;
    pickup(`fl-${i}`, x, z, { emoji: FLOWER[c][0], size: 0.7, when: () => F('garden_task') && !F('garden'), onTake: () => { carried[c]++; Q.set('flowers', carried); game.toast(`${FLOWER[c][0]} ${flowersTotal()} פרחים בסל`, 1100); } });
  }
  const TASK = {
    shai: { text: 'שי, את רואה פרחים אדומים על החוף? תביאי לי שלושה פרחים אדומים.', voice: 'q_tur_shai', done: () => carried.red >= 3 },
    or: { text: 'אור, אני צריכה ארבעה פרחים צהובים ושניים ורודים. תספרי טוב!', voice: 'q_tur_or', done: () => carried.yellow >= 4 && carried.pink >= 2 },
    gal: { text: 'הביאו לי שבעה פרחים, באיזה צבע שתרצו.', voice: 'q_tur_gal3', done: () => flowersTotal() >= 7 },
  };
  TURTLE.pos = new THREE.Vector3(-20, 0, shoreZ(-20) + 1.5); TURTLE.r = 6; TURTLE.priority = true;
  TURTLE.ok = () => F('lesson') && !F('garden');
  TURTLE.label = () => (F('garden_task') ? '🌺 לתת לסבתא צבה את הפרחים' : '🐢 לדבר עם סבתא צבה');
  TURTLE.talk = (c) => {
    if (!F('garden_task')) {
      const intro = [{ text: 'אוי, ילדים. הסערה הפכה לי את הגינה על השריון. צריך לשתול אותה מחדש.', voice: 'q_tur1' }];
      if (c.kid === 'gal') return [...intro,
        { label: 'q' }, { text: 'גל, בגינה שלי שלוש שורות, ובכל שורה ארבעה פרחים. חמישה עוד שתולים. כמה פרחים חסרים?', voice: 'q_tur_gal1',
          choices: [{ text: '12', go: 'no' }, { text: '7', go: 'yes' }, { text: '5', go: 'no' }, { text: '9', go: 'no' }] },
        { label: 'no' }, { text: 'הממ, בוא נספור יחד. שלוש שורות של ארבעה, זה שתים-עשרה. כמה חסר, אם חמישה כבר שתולים?', voice: 'q_tur_gal2' }, { goto: 'q' },
        { label: 'yes' }, { text: `נכון מאוד! ${TASK.gal.text}`, voice: 'q_tur_gal3' }, { set: 'garden_task' }, { run: () => Q.set('garden_kid', 'gal') }];
      return [...intro, { text: TASK[c.kid].text, voice: TASK[c.kid].voice }, { set: 'garden_task' }, { run: () => Q.set('garden_kid', c.kid) }];
    }
    const T = TASK[Q.S.flags.garden_kid || c.kid];
    if (!T.done()) return [{ text: `עוד לא, יקירים. ${T.text}`, voice: null }];
    return [
      { text: 'תודה, יקרים. הגינה שלי שוב פורחת.', voice: 'q_tur2' },
      { text: 'כל מה שנופל לים מגיע בסוף לשמונה התמנון, בספינה הטבועה. ואתם, קחו זרעי לוטוס לשוק, כשתגיעו לשם.', voice: 'q_tur3' },
      { give: 'lotus' }, { set: 'garden' }, { shells: 3 },
    ];
  };
  Q.addNPC(TURTLE);
  // flowers appear on the shell once the garden is planted
  const garden = new THREE.Group(); scene.add(garden);
  anims.push(() => {
    if (!F('garden') || garden.children.length) return;
    const t = creatures.find((c) => c.kind === 'turtle'); if (!t) return;
    for (let i = 0; i < 12; i++) { const f = emojiSprite(['🌹', '🌼', '🌸'][i % 3], 1.1); f.position.set(-22 + (i % 4 - 1.5) * 1.6, 3.6, -44 + (Math.floor(i / 4) - 1) * 1.6); garden.add(f); }
  });

  // ---------- P1.3 where is Pilpilon? only a small kid can come close ----------
  const HIDE = [{ x: -44, z: shoreZ(-44) + 12 }, { x: -58, z: shoreZ(-58) + 9 }, { x: -30, z: shoreZ(-30) + 14 }];
  const P = { spot: 0, cool: 0, beep: 0, home: null, el: null };
  function pilpiUpdate(dt, t) {
    if (!P.el) { P.el = creatures.find((c) => c.kind === 'elephant'); if (!P.el) return; P.home = P.el.h.position.clone(); }
    const E = P.el;
    const hiding = F('garden') && !F('pilpi');
    E.free = hiding;
    if (!hiding) { if (F('pilpi') && E.h.position.distanceTo(P.home) > 0.5) E.h.position.copy(P.home); return; }
    const s = HIDE[P.spot]; E.h.position.set(s.x, heightAt(s.x, s.z), s.z); E.h.rotation.y = t * 0.3; E.h.position.y += Math.abs(Math.sin(t * 6)) * 0.05;
    P.cool -= dt; P.beep -= dt;
    for (const k of active()) {
      const d = Math.hypot(k.holder.position.x - s.x, k.holder.position.z - s.z);
      if (P.beep <= 0 && d < 30) { P.beep = 2.5; game.sfx.boop && game.sfx.boop(); rumble(k.player, Math.max(0.1, 0.6 - d / 50), 120); }
      if (k.name !== 'kid-shai' && d < 7 && P.cool <= 0) {
        P.cool = 4; P.spot = (P.spot + 1) % HIDE.length; game.sfx.boop && game.sfx.boop();
        game.toast(`🐘 פילפילון נבהל וברח!<small>הוא מפחד מגדולים. אולי מישהו קטן? ${kb() ? 'Tab' : 'LB / RB'} מחליף לשי</small>`, 3600);
      }
    }
  }
  Q.addNPC({ ...PILPI, pos: new THREE.Vector3(), r: 3.2, priority: true,
    ok: (c) => F('garden') && !F('pilpi') && c.kid === 'shai' && Math.hypot(c.k.holder.position.x - HIDE[P.spot].x, c.k.holder.position.z - HIDE[P.spot].z) < 3.2,
    label: '🤗 לחבק את פילפילון',
    talk: [
      { who: 'kid', text: 'חיבוק!', voice: null }, { run: (c) => { play(c.k, 'cheer', 0.2); } },
      { text: 'שי! מצאת אותי! היה רעם? זה היה רעם?! אה. זה הבטן שלי.', voice: 'q_pil1' },
      { text: 'אני בא איתכם. ואני יודע להתיז מים מהחדק!', voice: 'q_pil2' },
      { set: 'pilpi' }, { shells: 3 },
    ] });
  // the station follows wherever Pilpilon hides
  anims.push(() => { const n = Q.NPCS.find((x) => x.who === 'pilpi'); if (n) n.pos.set(HIDE[P.spot].x, 0, HIDE[P.spot].z); });

  // the sand pile: Pilpilon washes it away and finds a seagull feather; driftwood lies further along the beach
  const pile = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8d4a8', roughness: 1 }));
  pile.scale.y = 0.55; pile.position.set(SAND.x, heightAt(SAND.x, SAND.z) - 0.05, SAND.z); scene.add(pile);
  Q.addNPC({ who: 'pile', name: 'ערימת חול', icon: '⛱️', pos: new THREE.Vector3(SAND.x, 0, SAND.z), r: 3,
    ok: () => F('pilpi') && !F('washed'), label: '🐘 לבקש מפילפילון להתיז על החול',
    talk: [{ who: 'pilpi', text: 'פששששש!', voice: 'q_pil3' }, { set: 'washed' }, { run: () => { pile.visible = false; game.sfx.light(); } }] });
  pickup('feather', SAND.x, SAND.z, { when: () => F('washed') && !Q.has('feather') && !F('tickle_made') });
  pickup('stick', 34, shoreZ(34) + 4, { when: () => F('pilpi') && !Q.has('stick') && !F('tickle_made'), onTake: () => {} });

  // ---------- P1.4 the giggling giant clam ----------
  const clam = new THREE.Group(); clam.position.set(CLAM.x, heightAt(CLAM.x, CLAM.z), CLAM.z); scene.add(clam);
  gltf.load('assets/models/sea-clam.glb', (g) => { const m = g.scene; const b = new THREE.Box3().setFromObject(m); const s = 2.6 / (b.max.x - b.min.x); m.scale.setScalar(s); m.position.y = -b.min.y * s; clam.add(m); });
  const clamGlow = halo('rgba(255,230,250,1)', 3); clamGlow.position.y = 1.2; clam.add(clamGlow);
  const pearlSp = emojiSprite('⚪', 0.8); pearlSp.position.y = 1; pearlSp.visible = false; clam.add(pearlSp);
  const C = { open: 0 };
  anims.push((dt, t) => {
    C.open = Math.max(0, C.open - dt);
    const o = C.open > 0 ? 1 : 0;
    clam.scale.y = 1 + o * 0.35 + Math.sin(t * (o ? 14 : 2)) * (o ? 0.05 : 0.02);
    clamGlow.material.opacity = 0.35 + o * 0.5; pearlSp.visible = o && !Q.has('pearl') && !F('pearl_given');
    if (o && Math.random() < dt * 6) game.bubbles && game.bubbles(clam.position.clone().setY(clam.position.y + 1.4));
  });
  Q.addNPC({ who: 'clam', name: 'הצדפה הענקית', icon: '🦪', pos: new THREE.Vector3(CLAM.x, 0, CLAM.z), r: 3.4, priority: true,
    ok: (c) => F('lesson') && !Q.has('pearl') && !F('pearl_given') && c.k.swim,
    label: (c) => (C.open > 0 ? '⚪ לתפוס את הפנינה!' : Q.has('tickle') ? '🪄 לדגדג את הצדפה' : '🦪 הצדפה הענקית'),
    talk: (c) => {
      if (C.open > 0) return [{ give: 'pearl' }, { take: 'tickle' }, { run: () => { C.open = 0; game.sfx.party && game.sfx.party(); } }];
      if (!Q.has('tickle')) return [{ who: 'island', text: c.kid === 'shai' ? 'שי שמה אוזן על הצדפה ושומעת אותה מצחקקת בבועות. היא מתגעגעת לדגדוגים!' : 'הצדפה סגורה חזק. אולי מישהו קטן ישמע מה היא רוצה?', voice: c.kid === 'shai' ? 'q_clam1' : 'q_clam0' }];
      return [{ run: (cx) => { C.open = cx.kid === 'shai' ? 9 : 6; game.sfx.right(); game.toast('😂 הצדפה צוחקת ונפתחת! מהר, לתפוס את הפנינה!', 2400); } }];
    } });

  // ---------- P1.5 Shmone the octopus and his shell game ----------
  Q.addNPC({ ...OCTO, pos: OCTO_AT, r: 4.5, priority: true,
    ok: () => F('lesson') && !F('spark1'),
    label: () => (Q.has('pearl') ? '⚪ לתת לשמונה את הפנינה' : '🐙 לדבר עם שמונה'),
    talk: (c) => {
      if (!Q.has('pearl')) return [
        { text: 'ברוכים הבאים לאבדות ומציאות של הים. הכול כאן מתויק. לפי צבע. ולפי טעם.', voice: 'q_oct1' },
        { text: 'יש לי ניצוץ זוהר ומדחף של סירה. אבל אני לא מקבל צדפים. אני רוצה משהו עגול שזוהר.', voice: 'q_oct2' }];
      return [
        { text: 'פנינה! עגולה! זוהרת! אבל קודם משחק. אני מחביא אותה מתחת לקונכייה, ואתם מוצאים.', voice: 'q_oct3' },
        { then: (cx) => shellGame(cx.k, () => Q.talk(cx.k, OCTO, [
          { text: 'מצאתם! טוב, עסקה זו עסקה. הנה הניצוץ, והנה המדחף.', voice: 'q_oct4' },
          { take: 'pearl' }, { set: 'pearl_given' }, { give: 'prop' }, { set: 'spark1' }, { shells: 5 }, { run: () => flySpark(OCTO_AT.clone().setY(-2)) },
          { who: 'island', text: 'ניצוץ אחד חזר לפנס הגדול! נשארו עוד חמישה. ולסירה על החוף חסר בדיוק מדחף.', voice: 'q_n6' },
        ])) },
      ];
    } });
  function overlay(color, html) { const el = document.createElement('div'); el.className = 'mg'; el.style.setProperty('--c', color); el.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(el); document.body.classList.add('talking'); return el; }
  function shellGame(k, win) {
    const kid = k.name.slice(4), n = kid === 'gal' ? 5 : kid === 'or' ? 4 : 3, swaps = kid === 'gal' ? 9 : kid === 'or' ? 6 : 3, speed = kid === 'gal' ? 330 : kid === 'or' ? 450 : 700;
    const W = n * 16;
    const el = overlay('#8e4ec6', `<h3>🐙 איפה הפנינה?</h3><p>תעקבו אחרי הקונכייה שהפנינה מתחתיה</p><div class="shells" style="--w:${W}vh"></div><div class="keys">${kb() ? 'A / D לבחור · רווח לפתוח · או ללחוץ בעכבר' : 'מקל או חצים לבחור · A לפתוח'}</div>`);
    const box = el.querySelector('.shells'); const pos = Array.from({ length: n }, (_, i) => i);
    const pearl = document.createElement('div'); pearl.className = 'pearl'; pearl.textContent = '⚪'; box.appendChild(pearl);
    const sh = pos.map((i) => { const d = document.createElement('div'); d.className = 'sh'; d.textContent = '🐚'; d.dataset.i = i; box.appendChild(d); return d; });
    let under = Math.floor(Math.random() * n), sel = 0, phase = 'show', step = 0;
    const place = () => { sh.forEach((d, i) => { d.style.left = `${pos[i] * 16}vh`; }); pearl.style.left = `${pos[under] * 16}vh`; sh.forEach((d, i) => d.classList.toggle('sel', phase === 'pick' && pos[i] === sel)); };
    sh[under].classList.add('lift'); place();
    setTimeout(() => { sh[under].classList.remove('lift'); setTimeout(() => { pearl.style.opacity = 0; mix(); }, 400); }, 1400);
    function mix() {
      if (step++ >= swaps) { phase = 'pick'; place(); return; }
      const a = Math.floor(Math.random() * n); let b = Math.floor(Math.random() * (n - 1)); if (b >= a) b++;
      const ia = pos.indexOf(a), ib = pos.indexOf(b); pos[ia] = b; pos[ib] = a; place(); setTimeout(mix, speed);
    }
    function pick(slot) {
      if (phase !== 'pick') return; phase = 'done';
      const i = pos.indexOf(slot); pearl.style.opacity = 1; place(); sh[under].classList.add('lift');
      const ok = i === under || kid === 'shai';
      if (i !== under && kid === 'shai') game.toast('🐙 שמונה "מתבלבל" ומרים בעצמו את הקונכייה הנכונה', 2000);
      if (i !== under) sh[i].classList.add('lift');
      if (ok) { game.sfx.right(); setTimeout(() => { done(); win(); }, 1300); }
      else { game.sfx.boop && game.sfx.boop(); setTimeout(() => { sh.forEach((d) => d.classList.remove('lift')); step = 0; under = Math.floor(Math.random() * n); pos.forEach((_, j) => { pos[j] = j; }); phase = 'show'; place(); sh[under].classList.add('lift'); pearl.style.opacity = 1; el.querySelector('p').textContent = 'כמעט! עוד סיבוב'; setTimeout(() => { sh[under].classList.remove('lift'); setTimeout(() => { pearl.style.opacity = 0; mix(); }, 400); }, 1400); }, 1600); }
    }
    box.addEventListener('click', (e) => { const d = e.target.closest('.sh'); if (d) pick(pos[+d.dataset.i]); });
    let held = 0;
    const tick = (dt) => {
      const s = input.players[k.player]; if (!s || phase !== 'pick') return;
      const lr = (s.left || s.move.x < -0.5 ? 1 : 0) - (s.right || s.move.x > 0.5 ? 1 : 0); // right-to-left screen
      if (lr) { held -= dt; if (held <= 0) { sel = Math.max(0, Math.min(n - 1, sel - lr)); held = 0.22; place(); } } else held = 0;
      if (s.aPressed || s.xPressed) pick(sel);
    };
    MG = { tick, k };
    function done() { el.remove(); document.body.classList.remove('talking'); MG = null; }
  }
  let MG = null;

  // ---------- P1.6 fixing the boat: keep the bubble level while the propeller goes on ----------
  Q.addNPC({ who: 'boat', name: 'הסירה', icon: '🛶', pos: new THREE.Vector3(BOAT.x, 0, BOAT.z), r: 5, priority: true,
    ok: () => F('lesson') && !F('boat_fixed'),
    label: () => (Q.has('prop') ? '🔧 לתקן את הסירה' : '🛶 הסירה שבורה'),
    talk: (c) => (Q.has('prop') ? [{ then: (cx) => balance(cx.k) }] : [{ who: 'island', text: 'לסירה חסר מדחף. אולי מישהו בים מצא אותו?', voice: 'q_n7' }]) });
  function balance(k) {
    const two = active().length > 1;
    const el = overlay('#e8b52c', `<h3>🔧 מתקנים את הסירה</h3><p>${two ? 'שחקן אחד מאזן את הסירה, השני מבריג' : 'פילפילון מחזיק את הסירה. שמרו על הבועה באמצע!'}</p><div class="level"><i></i></div><div class="bar"><b></b></div><div class="keys">${kb() ? 'A / D לאזן' : 'מקל שמאלי לאזן'}</div>`);
    const bub = el.querySelector('.level i'), bar = el.querySelector('.bar b');
    let x = 0.6, v = 0, prog = 0, t = 0;
    const kid = k.name.slice(4), drift = kid === 'shai' ? 0.25 : kid === 'or' ? 0.55 : 0.8;
    MG = { k, tick(dt) {
      t += dt; v += (Math.sin(t * 1.7) + Math.sin(t * 0.63 + 1)) * drift * dt;
      for (const kk of active()) { const s = input.players[kk.player]; if (!s) continue; const lr = (s.right || s.move.x > 0.4 ? 1 : 0) - (s.left || s.move.x < -0.4 ? 1 : 0); v -= lr * 2.4 * dt; }
      v *= 0.96; x = Math.max(-1, Math.min(1, x + v * dt * 1.6));
      const ok = Math.abs(x) < 0.22; prog = Math.min(1, prog + (ok ? dt / 5 : -dt / 12)); prog = Math.max(0, prog);
      bub.style.left = `calc(${(x + 1) * 50}% - 2.7vh)`; bar.style.width = `${prog * 100}%`;
      if (prog >= 1) { el.remove(); document.body.classList.remove('talking'); MG = null; finish(k); }
    } };
  }
  function finish(k) {
    Q.take('prop'); Q.set('boat_fixed'); game.sfx.party && game.sfx.party();
    Q.talk(k, MOM, [
      { who: 'island', text: 'המדחף מסתובב! עכשיו יש לכם סירה משלכם.', voice: 'q_n8' },
      { who: 'mom', text: 'כל הכבוד, אלופים! עכשיו לכו למצוא את סבא. אני חושבת שהרוח העיפה אותו לכיוון הכפר.', voice: 'q_mom9' },
      { shells: 5 }, { run: () => Q.setChapter(2) },
    ]);
  }

  // ---------- the goal line at the top, and Dad's three-step hints ----------
  // the closest of a list of {x, z} places to the lead kid, or the fallback when the list is empty
  const nearest = (list, from, fb) => { let b = null, bd = Infinity; for (const p of list) { const d = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0; if (d < bd) { bd = d; b = p; } } return b ? { x: b.x, z: b.z } : { x: fb.x, z: fb.z }; };
  const STEPS = [
    { when: () => !F('bag'), at: { x: BAG.x, z: BAG.z }, goal: '🎒 מצאו את התרמיל ליד הסלעים בחוף', hints: ['אני רואה מכאן משהו כתום ליד הסלעים בחוף.', 'לכו לאורך החוף, ליד הסלעים במרכז.', 'התרמיל ממש קרוב לים, באמצע החוף. פשוט הולכים אליו.'] },
    { when: () => !F('shell'), at: { x: SHELL.x, z: SHELL.z }, goal: '🐚 משהו מצלצל בשלולית!', hints: ['שומעים צלצול? זה בא מהחוף.', 'קרוב לתרמיל, ליד המים.', 'הקונכייה בשלולית ממש ליד קו המים, קצת שמאלה מהתרמיל.'] },
    { when: () => !F('mom'), at: { x: RAFT.x, z: RAFT.z }, goal: '🏊‍♀️ שחו אל אמא בלגונה', hints: ['השריקה באה מהמים!', 'יש רפסודה עם שמשייה כתומה בלגונה.', 'שוחים ישר לרפסודה עם השמשייה הכתומה, ולוחצים לדבר.'] },
    { when: () => !F('lesson'), at: (from) => nearest(rings.filter((r) => !r.got).map((r) => r.m.position), from, RAFT), goal: '🤿 הביאו לאמא את הטבעות מהמים', hints: ['הטבעות זוהרות מתחת למים, סביב הרפסודה.', kb() ? 'מחזיקים C כדי לצלול ושוחים אל הטבעת.' : 'מחזיקים את הכפתור האדום כדי לצלול, ושוחים אל הטבעת.', 'צריך לשחות ממש דרך הטבעת. אם היא עמוקה, ממשיכים להחזיק לצלול.'] },
    { when: () => !F('garden_task'), at: { x: TURTLE.pos.x, z: TURTLE.pos.z }, goal: '🐢 דברו עם סבתא צבה', hints: ['סבתא צבה שוחה ליד החוף.', 'היא הצבה הענקית עם הגינה על הגב, משמאל לחוף.', 'עומדים על החוף מול הצבה ולוחצים לדבר.'] },
    { when: () => !F('garden'), at: (from) => { const T = TASK[Q.S.flags.garden_kid]; if (T && T.done()) return { x: TURTLE.pos.x, z: TURTLE.pos.z }; return nearest(pickups.filter((p) => p.id.startsWith('fl-') && p.when()).map((p) => p.g.position), from, TURTLE.pos); }, goal: () => `🌺 אספו פרחים לגינה של סבתא צבה (${flowersTotal()} בסל)`, hints: ['הפרחים פזורים על החוף.', 'הולכים על הפרח והוא נכנס לסל.', 'כשיש מספיק פרחים, חוזרים לסבתא צבה.'] },
    { when: () => !F('pilpi'), at: () => { const s = HIDE[P.spot] || HIDE[0]; return { x: s.x, z: s.z }; }, goal: '🐘 פילפילון התחבא! מצאו אותו', hints: ['שומעים את הצפצופים? השלט רועד יותר כשמתקרבים.', 'הוא מפחד מגדולים. מי הכי קטנה במשפחה?', `מחליפים לשי עם ${kb() ? 'Tab' : 'LB או RB'}, והולכים איתה לפילפילון.`] },
    { when: () => !F('tickle_made') && !Q.has('tickle'), at: () => (Q.has('feather') && Q.has('stick') ? null : !Q.has('feather') ? { x: SAND.x, z: SAND.z } : { x: 34, z: shoreZ(34) + 4 }), goal: () => (Q.has('feather') && Q.has('stick') ? `🎒 חברו את הנוצה והמקל (${kb() ? 'I' : 'LT'} פותח את התיק)` : '🦪 הצדפה הענקית בשונית מחכה למשהו'), hints: ['הצדפה בשונית אוהבת דגדוגים. במה מדגדגים?', 'נוצה! יש ערימת חול שפילפילון יכול להתיז עליה, ומקל סחף על החוף.', `כשיש נוצה ומקל, פותחים את התיק (${kb() ? 'I' : 'LT'}) ומחברים אותם.`] },
    { when: () => !Q.has('pearl') && !F('pearl_given'), at: { x: CLAM.x, z: CLAM.z }, goal: '🦪 דגדגו את הצדפה הענקית בשונית', hints: ['הצדפה בשונית, מתחת למים.', 'צוללים אליה עם מקל הדגדוג.', 'כשהיא צוחקת היא נפתחת לכמה שניות. מהר לתפוס את הפנינה!'] },
    { when: () => !F('spark1'), at: { x: OCTO_AT.x, z: OCTO_AT.z }, goal: '🐙 הביאו את הפנינה לשמונה התמנון', hints: ['שמונה גר בספינה הטבועה.', 'הספינה בשונית, בצד ימין, עמוק.', 'עוקבים אחרי הקונכייה עם הפנינה ולא מורידים ממנה את העיניים.'] },
    { when: () => !F('boat_fixed'), at: { x: BOAT.x, z: BOAT.z }, goal: '🛶 תקנו את הסירה עם המדחף', hints: ['הסירה על החוף, בצד שמאל.', 'עם המדחף בתיק, ניגשים לסירה.', 'שומרים על הבועה באמצע עד שהפס מתמלא.'] },
    { when: () => true, goal: '🗺️ פרק 2 בדרך! בינתיים, האי כולו שלכם', hints: ['כל הכבוד! פרק 2 עוד נבנה.', 'בינתיים אפשר לשוט, לצלול, ולבקר בשוק.', 'נתראה בכפר, אצל סבא!'] },
  ];
  const stepNow = () => STEPS.find((s) => s.when());
  // once the chapter is done the bay's own goals (lanterns, jungle gate) take the line back
  setGoal(() => { if (F('boat_fixed')) return null; if (!F('intro')) return '✨ האי מספר לכם משהו...'; const s = stepNow(); return typeof s.goal === 'function' ? s.goal() : s.goal; });
  const hintLevel = {};
  let hintNext = null;
  function hint(k) {
    if (F('boat_fixed') && hintNext) { hintNext(k); return; }
    if (!F('shell') || Q.talking()) return;
    const s = stepNow(), i = STEPS.indexOf(s); const lvl = hintLevel[i] = Math.min(2, (hintLevel[i] ?? -1) + 1);
    Q.talk(k, DAD, [{ who: 'dad', text: `📞 ${s.hints[lvl]}`, voice: null }]);
  }

  // ---------- the bag panel: combine two things ----------
  function combineOpen(k) {
    const c = Q.combo.find((r) => Q.has(r.a) && Q.has(r.b));
    if (!c) { Q.journal(); return; }
    Q.take(c.a); Q.take(c.b); Q.give(c.out); if (c.out === 'tickle') Q.set('tickle_made');
    game.toast(c.say, 2600); game.sfx.right();
  }

  // ---------- each frame ----------
  let started = false, yHold = [0, 0];
  addEventListener('keydown', (e) => { if (e.code === 'KeyI') { const k = lead(); if (k) combineOpen(k); } if (e.code === 'KeyG') { const k = lead(); if (k) hint(k); } });
  function update(dt, t, mode) {
    anims.forEach((f) => f(dt, t));
    if (mode !== 'play') { started = false; return; }
    if (!started) { started = true; setTimeout(intro, 900); }
    if (MG) { MG.tick(dt); return; }
    ringsUpdate(dt, t); pilpiUpdate(dt, t);
    for (const P of pickups) {
      const on = P.when(); P.g.visible = on; if (!on) continue;
      P.g.position.y = P.y0 + Math.sin(t * 2 + P.g.position.x) * 0.15; P.sp.material.rotation = Math.sin(t * 1.5) * 0.15;
      for (const k of active()) if (Math.hypot(k.holder.position.x - P.g.position.x, k.holder.position.z - P.g.position.z) < 1.5) {
        P.when = () => false; P.g.visible = false; if (Q.ITEMS[P.id]) Q.give(P.id); else game.sfx.catch(); P.onTake && P.onTake(k); rumble(k.player, 0.2, 60); play(k, 'pickup', 0.15); break;
      }
    }
    for (const k of active()) {
      const s = input.players[k.player]; if (!s) continue;
      if (s.ltPressed) combineOpen(k);
      yHold[k.player] = s.y ? yHold[k.player] + dt : 0;
      if (yHold[k.player] > 0.8) { yHold[k.player] = -99; hint(k); }
    }
    // a gentle nudge to combine, once
    if (Q.has('feather') && Q.has('stick') && !F('combine_tip')) { Q.set('combine_tip'); game.toast(`🎒 יש לכם נוצה ומקל! ${kb() ? 'I' : 'LT'} פותח את התיק ומחבר אותם`, 4200); }
  }
  // without Mom's mask you cannot go deep (the reef waits until the diving lesson)
  const canDeep = () => Q.has('mask') || F('lesson');
  const target = (from) => { if (F('boat_fixed')) return null; const s = stepNow(); if (!s || !s.at) return null; try { return typeof s.at === 'function' ? s.at(from) : s.at; } catch (e) { return null; } };
  return { update, canDeep, flySpark, target, setHintNext: (f) => { hintNext = f; }, busy: () => !!MG, debug: { raft, pickups, STEPS, stepNow, hint, rings, P, C, mg: () => MG } };
}
