// Home screen: how many play, which kid each player takes, what they wear, and sound. Then "let's play".
// Each player drives their own panel with their own controller (stick or d-pad up/down picks a row,
// left/right changes it, A confirms). Everything also works with the mouse.
import * as THREE from 'three';
import { SLOTS, loadWardrobe, saveWardrobe, itemOf } from './wardrobe.js';

const KIDS = [
  { id: 'gal', name: 'גל', face: 'assets/face-gal.jpg' },
  { id: 'or', name: 'אור', face: 'assets/face-or.jpg' },
  { id: 'shai', name: 'שי', face: 'assets/face-shai.jpg' },
];
const COLORS = ['#3d8bff', '#ff5fa2'];
const SPARKS = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-duration:${7 + (i % 5) * 1.7}s;animation-delay:${-(i * 0.9)}s"></i>`).join('');
const CSS = `
  #home { position: fixed; inset: 0; z-index: 30; display: none; direction: rtl; font-family: Rubik, "Segoe UI", Arial, sans-serif; color: #fff; }
  #home.on { display: block; }
  #home .veil { position: absolute; inset: 0; pointer-events: none;
    background: radial-gradient(ellipse 60% 55% at 50% 58%, rgba(0,0,0,0) 40%, rgba(24,8,44,.55) 100%), linear-gradient(180deg, rgba(24,8,44,.7) 0%, rgba(24,8,44,0) 30%, rgba(24,8,44,0) 72%, rgba(24,8,44,.75) 100%); }
  #home .sparks { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  #home .sparks i { position: absolute; bottom: -2vh; width: .9vh; height: .9vh; border-radius: 50%; background: #fff3b0; box-shadow: 0 0 1.4vh .4vh rgba(255,214,120,.9); animation: hrise linear infinite; opacity: 0; }
  @keyframes hrise { 0% { transform: translateY(0) scale(.6); opacity: 0; } 15% { opacity: 1; } 100% { transform: translateY(-105vh) scale(1.1); opacity: 0; } }
  #home .logo { position: absolute; top: 2.2vh; left: 0; right: 0; text-align: center; pointer-events: none; animation: hfloat 4s ease-in-out infinite; }
  #home .logo b { display: inline-block; font: 700 11vh/1 Fredoka, Rubik, Arial; letter-spacing: .01em; color: #ffe066;
    background: linear-gradient(180deg, #fffbe0 0%, #ffd23f 45%, #ff9f1c 75%, #ff6b3d 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 .5vh 0 #7a2e8e) drop-shadow(0 .9vh 0 #4a1563) drop-shadow(0 1.6vh 2.2vh rgba(30,0,40,.6)); }
  #home .logo small { display: block; margin-top: .6vh; font: 600 2.6vh Fredoka, Rubik, Arial; color: #fff; letter-spacing: .04em; text-shadow: 0 .3vh 1vh rgba(40,0,60,.8); }
  #home .logo .star { position: absolute; font-size: 4vh; animation: htwinkle 1.8s ease-in-out infinite; }
  @keyframes hfloat { 50% { transform: translateY(-.8vh); } }
  @keyframes htwinkle { 50% { transform: scale(1.35) rotate(20deg); opacity: .6; } }
  #home .count { position: absolute; top: 19vh; left: 50%; transform: translateX(-50%); display: flex; gap: 1.4vh; padding: .8vh; border-radius: 5vh; background: rgba(30,10,55,.55); backdrop-filter: blur(10px); box-shadow: inset 0 0 0 .3vh rgba(255,255,255,.14); }
  #home .btn { font: 700 2.7vh Fredoka, Rubik, Arial; padding: 1.1vh 2.8vh; border-radius: 4vh; border: 0; background: transparent; color: rgba(255,255,255,.75); cursor: pointer; transition: transform .15s, background .2s; }
  #home .btn.sel { background: linear-gradient(180deg, #fff 0%, #ffe9a8 100%); color: #4a1563; box-shadow: 0 .5vh 0 #c98a1a, 0 .8vh 2vh rgba(255,180,60,.5); }
  #home .btn.focus { outline: .5vh solid var(--fc, #3d8bff); outline-offset: .3vh; }
  #home .panel { position: absolute; top: 27vh; bottom: 15vh; width: 25vw; display: flex; flex-direction: column; justify-content: space-evenly; padding: 1.6vh 2vh 1.6vh;
    border-radius: 3.4vh; background: linear-gradient(180deg, rgba(48,18,84,.82) 0%, rgba(28,10,56,.88) 100%); backdrop-filter: blur(14px);
    box-shadow: 0 0 0 .35vh var(--pc), 0 0 4vh -0.5vh var(--pc), 0 2vh 5vh rgba(10,0,25,.55); animation: hin .45s cubic-bezier(.2,1.4,.4,1) both; }
  #home .panel.p0 { right: 3vw; } #home .panel.p1 { left: 3vw; animation-delay: .06s; }
  @keyframes hin { from { transform: translateY(4vh) scale(.94); opacity: 0; } }
  #home .panel h2 { position: absolute; top: -2.4vh; right: 50%; transform: translateX(50%); margin: 0; white-space: nowrap; padding: .7vh 2.4vh; border-radius: 3vh; font: 700 2.3vh Fredoka, Rubik, Arial; color: #fff; background: var(--pc); box-shadow: 0 .45vh 0 rgba(0,0,0,.25); }
  #home .row { display: grid; grid-template-columns: 5.4vh 1fr 5.4vh; align-items: center; gap: .8vh; padding: .5vh .6vh; border-radius: 2.4vh; border: .4vh solid transparent; transition: background .2s, transform .15s; }
  #home .row.focus { border-color: var(--pc); background: rgba(255,255,255,.08); transform: scale(1.03); }
  #home .row .arrow { width: 5.4vh; height: 5.4vh; border-radius: 50%; border: 0; cursor: pointer; font: 700 3vh Fredoka, Arial; color: #4a1563; background: linear-gradient(180deg, #fff 0%, #e6dcf5 100%); box-shadow: 0 .45vh 0 #9b86c4; }
  #home .row .arrow:active { transform: translateY(.3vh); box-shadow: 0 .15vh 0 #9b86c4; }
  #home .row .mid { text-align: center; }
  #home .row .mid small { display: block; font: 600 1.8vh Rubik, Arial; color: rgba(255,255,255,.6); }
  #home .row .mid b { display: block; font: 700 2.7vh Fredoka, Rubik, Arial; color: #fff; }
  #home .row .mid b.lock { color: #ffcf4d; }
  #home .kidrow .mid img { width: 10vh; height: 10vh; border-radius: 50%; object-fit: cover; display: block; margin: 0 auto .4vh; box-shadow: 0 0 0 .5vh var(--pc), 0 0 0 1vh rgba(255,255,255,.15); animation: hpop .35s cubic-bezier(.2,1.6,.4,1); }
  @keyframes hpop { from { transform: scale(.7); } }
  #home .kidrow .mid b { font-size: 3.6vh; }
  #home .shells { text-align: center; font: 700 2.3vh Fredoka, Rubik, Arial; color: #ffe08a; }
  #home .msg { min-height: 2.6vh; text-align: center; font: 600 2vh Rubik, Arial; color: #ffd0a8; }
  #home .bottom { position: absolute; bottom: 4vh; left: 0; right: 0; display: flex; justify-content: center; align-items: center; gap: 2vh; }
  #home .go { position: relative; font: 700 4.4vh Fredoka, Rubik, Arial; padding: 1.6vh 6vh 1.6vh 4.4vh; color: #3a1050; border-radius: 5vh;
    background: linear-gradient(180deg, #fff6c2 0%, #ffd23f 50%, #ffae1c 100%); box-shadow: 0 .8vh 0 #b8640b, 0 1.4vh 3vh rgba(255,170,40,.55), inset 0 .3vh 0 rgba(255,255,255,.8); animation: hpulse 1.6s ease-in-out infinite; }
  #home .go .a { display: inline-grid; place-items: center; width: 5vh; height: 5vh; margin-left: 1.4vh; border-radius: 50%; background: #2fb24a; color: #fff; font: 700 2.8vh Arial; vertical-align: middle; box-shadow: 0 .35vh 0 #1b7a2f; }
  @keyframes hpulse { 50% { transform: scale(1.05); } }
  #home .go.focus { outline: .6vh solid #fff; outline-offset: .5vh; }
  #home .snd { font-size: 2.4vh; padding: 1.3vh 2.4vh; background: rgba(30,10,55,.6); color: #fff; backdrop-filter: blur(8px); box-shadow: inset 0 0 0 .3vh rgba(255,255,255,.18); }
  #home .help { position: absolute; bottom: .8vh; left: 0; right: 0; text-align: center; font: 500 1.8vh Rubik, Arial; color: rgba(255,255,255,.7); }
  #home .help i.g { display: inline-grid; place-items: center; min-width: 2.6vh; height: 2.6vh; padding: 0 .6vh; margin: 0 .3vh; border-radius: 1.3vh; background: rgba(255,255,255,.2); color: #fff; font: 700 1.6vh Arial; font-style: normal; vertical-align: middle; }
  #home .btn.warn { background: #e5534b; color: #fff; }
  #home .shake { animation: hshake .35s; } @keyframes hshake { 25% { transform: translateX(-1vh); } 75% { transform: translateX(1vh); } }
  .homebtn { position: fixed; bottom: 3vh; right: 9vh; z-index: 6; width: 6vh; height: 6vh; border-radius: 50%; border: 0; cursor: pointer; background: rgba(30, 18, 40, .55); backdrop-filter: blur(8px); color: #fff; font-size: 3vh; }
`;

export function initMenu(o) {
  const { kids, input, game, wardrobe, onStart, isMuted, toggleMute } = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'home'; document.body.appendChild(root);
  const homeBtn = document.createElement('button'); homeBtn.className = 'homebtn'; homeBtn.textContent = '🏠'; homeBtn.setAttribute('aria-label', 'מסך הבית'); document.body.appendChild(homeBtn);
  homeBtn.addEventListener('click', (e) => { e.stopPropagation(); homeBtn.blur(); open(); });

  const W = loadWardrobe();
  const saved = (() => { try { return JSON.parse(localStorage.getItem('magic-bay-setup') || '{}'); } catch (e) { return {}; } })();
  const hasPad = () => (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).some(Boolean);
  const isXbox = /Xbox/i.test(navigator.userAgent);
  const S = { on: false, ctrl: isXbox ? 'pad' : saved.ctrl || (hasPad() ? 'pad' : 'kbm'), count: saved.count || 1, pick: saved.pick || ['gal', 'or'], focus: [1, 0], preview: [{}, {}], msg: ['', ''], rep: [0, 0] };
  const ROWS = [['count', 'kid', 'head', 'hat', 'back', 'pet', 'ctrl', 'sound', 'films', 'fresh', 'go'], ['kid', 'head', 'hat', 'back', 'pet', 'go']];
  const kidObj = (id) => kids.find((k) => k.name === `kid-${id}`);
  const shellsOf = (id) => (game.kidShells ? game.kidShells(id) : 0);

  // what a kid really wears, plus an item the player is only trying on
  function outfit(i) { const id = S.pick[i]; return { ...W[id], ...(S.preview[i] || {}) }; }
  function redress(i) { const k = kidObj(S.pick[i]); if (k) wardrobe.dress(k, outfit(i)); }
  function redressAll() { KIDS.forEach((kk) => { const k = kidObj(kk.id); if (k) wardrobe.dress(k, W[kk.id]); }); for (let i = 0; i < S.count; i++) redress(i); }

  function render() {
    const players = S.count;
    let h = `<div class="veil"></div><div class="sparks">${SPARKS}</div><div class="logo"><span class="star" style="top:1vh;right:calc(50% - 30vh)">✨</span><b>האי הקסום</b><span class="star" style="top:6vh;left:calc(50% - 29vh);animation-delay:.8s">⭐</span><small>ההרפתקה של גל, אור ושי</small></div>
      <div class="count">${[1, 2].map((n) => `<button class="btn ${S.count === n ? 'sel' : ''} ${S.focus[0] === 0 && n === S.count ? 'focus' : ''}" data-count="${n}" style="--fc:${COLORS[0]}">${n === 1 ? '👤 שחקן אחד' : '👥 שני שחקנים'}</button>`).join('')}</div>`;
    for (let i = 0; i < players; i++) {
      const id = S.pick[i], kd = KIDS.find((x) => x.id === id), fr = ROWS[i][S.focus[i]];
      const of = outfit(i);
      h += `<div class="panel p${i}" style="--pc:${COLORS[i]}"><h2>שחקן ${i + 1} · ${who(i)}</h2>
        <div class="row kidrow ${fr === 'kid' ? 'focus' : ''}"><button class="arrow" data-p="${i}" data-row="kid" data-d="-1">›</button><div class="mid"><img src="${kd.face}" alt=""><b>${kd.name}</b></div><button class="arrow" data-p="${i}" data-row="kid" data-d="1">‹</button></div>
        <div class="shells">🐚 ${shellsOf(id)} צדפים</div>`;
      for (const slot of SLOTS) {
        const it = itemOf(slot.id, of[slot.id]); const owned = it.price === 0 || W[id].owned.includes(`${slot.id}:${it.id}`);
        h += `<div class="row ${fr === slot.id ? 'focus' : ''}"><button class="arrow" data-p="${i}" data-row="${slot.id}" data-d="-1">›</button><div class="mid"><small>${slot.name}</small><b class="${owned ? '' : 'lock'}">${owned ? it.name : `🔒 ${it.name} · 🐚 ${it.price}`}</b></div><button class="arrow" data-p="${i}" data-row="${slot.id}" data-d="1">‹</button></div>`;
      }
      h += `<div class="msg">${S.msg[i] || ''}</div></div>`;
    }
    const f0 = ROWS[0][S.focus[0]];
    h += `<div class="help">${S.ctrl === 'kbm' ? 'לוחצים על החיצים בעכבר · Enter להתחיל' : '<i class="g">⬆⬇</i> לבחור שורה · <i class="g">⬅➡</i> להחליף · <i class="g" style="background:#2fb24a">A</i> להתחיל · <i class="g" style="background:#e5534b">B</i> לבטל · <i class="g">LB RB</i> ילד אחר'}</div>
      <div class="bottom"><button class="btn snd ${f0 === 'ctrl' ? 'focus' : ''}" data-act="ctrl" style="--fc:${COLORS[0]}">${S.ctrl === 'kbm' ? '⌨️🖱️ מקלדת ועכבר' : '🎮 שלטים'}</button><button class="btn snd ${f0 === 'sound' ? 'focus' : ''}" data-act="sound" style="--fc:${COLORS[0]}">${isMuted() ? '🔇 קול כבוי' : '🔊 קול דולק'}</button>
      <button class="btn snd ${f0 === 'films' ? 'focus' : ''}" data-act="films" style="--fc:${COLORS[0]}">🎬 הסרטים</button>
      <button class="btn snd ${f0 === 'fresh' ? 'focus' : ''} ${S.fresh ? 'warn' : ''}" data-act="fresh" style="--fc:${COLORS[0]}">${S.fresh ? '⚠️ לחצו שוב: הכול יימחק' : '✨ משחק חדש'}</button>
      <button class="btn go ${f0 === 'go' ? 'focus' : ''}" data-act="go" style="--fc:${COLORS[0]}"><span class="a">A</span>${hasSave() ? 'ממשיכים מאיפה שעצרנו' : 'יאללה לשחק!'}</button></div>`;
    root.innerHTML = h;
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.count) { setCount(+b.dataset.count); }
    else if (b.dataset.row) { const i = +b.dataset.p; S.focus[i] = ROWS[i].indexOf(b.dataset.row); change(i, +b.dataset.d); }
    else if (b.dataset.act === 'sound') { toggleMute(); render(); }
    else if (b.dataset.act === 'ctrl') setCtrl(S.ctrl === 'kbm' ? 'pad' : 'kbm');
    else if (b.dataset.act === 'go') start();
    else if (b.dataset.act === 'fresh') fresh();
    else if (b.dataset.act === 'films') { o.openFilms && o.openFilms(); }
    b.blur();
  });

  // a saved game exists once anything has been played
  function hasSave() { return ['magic-bay-pos', 'magic-bay-save-v1', 'magic-bay-quest'].some((k) => localStorage.getItem(k)); }
  // a new game wipes all progress (sound and the controller choice stay); the first press only asks to be sure
  function fresh() {
    if (!S.fresh) { S.fresh = true; game.sfx && game.sfx.boop && game.sfx.boop(); render(); clearTimeout(S.freshT); S.freshT = setTimeout(() => { S.fresh = false; render(); }, 4000); return; }
    Object.keys(localStorage).filter((k) => k.startsWith('magic-bay') && k !== 'magic-bay-muted' && k !== 'magic-bay-setup').forEach((k) => localStorage.removeItem(k));
    location.reload();
  }
  // who each player plays with, shown on their panel
  function who(i) {
    if (S.ctrl === 'kbm') return i === 0 ? 'מקלדת ועכבר' : hasPad() ? 'שלט' : 'חצים ו-Enter';
    return hasPad() ? `שלט ${i + 1}` : i === 0 ? 'WASD ורווח' : 'חצים ו-Enter';
  }
  function setCtrl(c) { S.ctrl = c; input.mode = c; game.sfx && game.sfx.open(); render(); }
  function setCount(n) { S.count = n; if (n === 2 && S.pick[1] === S.pick[0]) S.pick[1] = KIDS.find((k) => k.id !== S.pick[0]).id; stage(); redressAll(); render(); }
  function change(i, d) {
    const row = ROWS[i][S.focus[i]];
    S.msg[i] = '';
    if (row === 'count') { setCount(S.count === 1 ? 2 : 1); return; }
    if (row === 'kid') {
      clearPreview(i);
      let idx = KIDS.findIndex((k) => k.id === S.pick[i]);
      for (let n = 0; n < 3; n++) { idx = (idx + d + 3) % 3; if (S.count === 1 || KIDS[idx].id !== S.pick[1 - i]) break; }
      S.pick[i] = KIDS[idx].id; stage(); redressAll(); render(); return;
    }
    const slot = SLOTS.find((s) => s.id === row); if (!slot) return;
    const id = S.pick[i], cur = outfit(i)[row];
    let idx = slot.items.findIndex((it) => it.id === cur); idx = (idx + d + slot.items.length) % slot.items.length;
    const it = slot.items[idx], owned = it.price === 0 || W[id].owned.includes(`${row}:${it.id}`);
    if (owned) { W[id][row] = it.id; delete S.preview[i][row]; saveWardrobe(W); }
    else { S.preview[i][row] = it.id; S.msg[i] = shellsOf(id) >= it.price ? `לחצו A כדי לקנות ב-${it.price} צדפים` : `צריך עוד ${it.price - shellsOf(id)} צדפים. אוספים אותם במשחק!`; }
    redress(i); render(); const kk = kidObj(S.pick[i]); if (kk) { o.play(kk, 'cheer', 0.15); kk.action = 1.4; }
  }
  function buy(i) {
    const row = ROWS[i][S.focus[i]], id = S.pick[i];
    const want = S.preview[i][row]; if (!want) return false;
    const it = itemOf(row, want);
    if (shellsOf(id) < it.price) { const p = root.querySelector(`.panel.p${i}`); p && p.classList.add('shake'); game.sfx && game.sfx.boop(); return true; }
    game.kidSpend(id, it.price); W[id].owned.push(`${row}:${it.id}`); W[id][row] = it.id; delete S.preview[i][row]; saveWardrobe(W);
    S.msg[i] = `✨ ${it.name} שלך!`; game.sfx && game.sfx.right(); redress(i); render(); return true;
  }
  function clearPreview(i) { S.preview[i] = {}; }

  // ---------- the stage: the chosen kids stand on the beach facing the camera ----------
  const STAGE = { x: 4, z: 0 };
  function stage() {
    STAGE.z = o.shoreZ(STAGE.x) + 7;
    const spots = S.count === 1 ? [0] : [0.55, -0.55];
    kids.forEach((k) => { if (k.vehicle && o.leaveVehicle) o.leaveVehicle(k); k.holder.visible = false; });
    for (let i = 0; i < S.count; i++) {
      const k = kidObj(S.pick[i]); if (!k) continue;
      k.holder.visible = true; const x = STAGE.x + spots[i] * (S.count === 1 ? 0 : 1), z = STAGE.z;
      k.holder.position.set(x, o.heightAt(x, z), z); k.heading = 0; k.holder.rotation.y = 0; k.speed = 0; k.mode = 'idle'; k.fy = undefined;
      o.play(k, 'wave', 0.2); k.action = 1.6;
    }
  }
  // anything small standing between the camera and the kids (a lantern, a shell, a firefly) steps aside while the home screen is up
  const hidden = [];
  function clearView() {
    hidden.forEach((o) => { o.visible = true; }); hidden.length = 0;
    const cx = STAGE.x, cz = STAGE.z + 4.4, box = new THREE.Box3(), sz = new THREE.Vector3();
    const scene = kids[0].holder.parent; if (!scene) return;
    for (const o of scene.children) {
      if (!o.visible || kids.some((k) => k.holder === o) || o.name === 'pet') continue;
      const p = o.position; if (p.z < STAGE.z - 0.3 || p.z > cz + 1 || Math.abs(p.x - cx) > 3.2) continue;
      box.setFromObject(o); if (box.isEmpty()) continue; box.getSize(sz); if (Math.max(sz.x, sz.z) > 6) continue;
      o.visible = false; hidden.push(o);
    }
  }
  function camera(cam, dt) {
    if (window.__camLock) return;
    S.t = (S.t || 0) + dt; const sw = Math.sin(S.t * 0.25) * 0.55;
    const tx = STAGE.x + sw, tz = STAGE.z + (S.count === 1 ? 3.6 : 4.5), ty = o.heightAt(STAGE.x, STAGE.z) + 0.95;
    const k = Math.min(1, dt * 3);
    cam.x += (tx - cam.x) * k; cam.z += (tz - cam.z) * k; cam.y += (ty - cam.y) * k; cam.yaw += (Math.atan2(sw, 4) * 0.9 - cam.yaw) * k; cam.pitch += (-0.06 - cam.pitch) * k;
  }

  // ---------- controller navigation ----------
  // each player drives their own panel. The stick or d-pad moves between rows and changes the value;
  // holding it scrolls (a short wait, then quick steps). A starts the game from any row (or buys a locked item,
  // or flips a switch row); B cancels a try-on, and on the second panel B with nothing to cancel lets player 2 leave.
  const HOLD = [0, 0], HOLDX = [0, 0];
  function stepAxis(i, v, neg, pos, held, dt) {
    const dir = neg || v < -0.55 ? -1 : pos || v > 0.55 ? 1 : 0;
    if (!dir) { held[i] = 0; return 0; }
    held[i] += dt;
    if (held[i] === dt) return dir;                          // the moment it is pushed
    if (held[i] > 0.38) { held[i] -= 0.13; return dir; }     // then repeat while held
    return 0;
  }
  function update(dt) {
    if (!S.on) return;
    // whichever device is really being used wins: a controller press on a keyboard setup (or the other way round) switches it
    const IC = input.constructor, now = performance.now();
    if (S.ctrl === 'kbm' && IC.lastPad && now - IC.lastPad < 60 && !(IC.lastKey && now - IC.lastKey < 2500) && S.count === 1) setCtrl('pad');
    else if (S.ctrl === 'pad' && !hasPad() && IC.lastKey && now - IC.lastKey < 60) setCtrl('kbm');
    for (let i = 0; i < 2; i++) {
      const s = input.players[i]; if (!s || !s.connected) continue;
      if (i >= S.count) { if (i === 1 && (s.aPressed || s.startPressed) && S.count === 1) { setCount(2); game.sfx && game.sfx.right(); } continue; }
      const ud = stepAxis(i, -s.move.y, s.up, s.down, HOLD, dt);
      const lr = -stepAxis(i, s.move.x, s.left, s.right, HOLDX, dt); // right-to-left screen: pushing right goes to the item on the right (the previous one)
      if (ud) { const row = ROWS[i][S.focus[i]]; if (S.preview[i][row]) { delete S.preview[i][row]; S.msg[i] = ''; redress(i); } const nf = Math.max(0, Math.min(ROWS[i].length - 1, S.focus[i] + ud)); if (nf !== S.focus[i]) { S.focus[i] = nf; game.sfx && game.sfx.open(); render(); } }
      else if (lr) change(i, lr);
      if (s.lbPressed || s.rbPressed) { S.focus[i] = ROWS[i].indexOf('kid'); change(i, s.lbPressed ? 1 : -1); }
      if (s.bPressed) {
        const row = ROWS[i][S.focus[i]];
        if (S.preview[i][row]) { delete S.preview[i][row]; S.msg[i] = ''; redress(i); render(); }
        else if (i === 1) { setCount(1); }
        else { S.focus[i] = ROWS[i].indexOf('kid'); render(); }
      }
      if (s.aPressed) {
        const row = ROWS[i][S.focus[i]];
        if (buy(i)) continue;
        if (row === 'sound') { toggleMute(); render(); }
        else if (row === 'ctrl') setCtrl(S.ctrl === 'kbm' ? 'pad' : 'kbm');
        else if (row === 'count') setCount(S.count === 1 ? 2 : 1);
        else if (row === 'fresh') fresh();
        else if (row === 'films') { o.openFilms && o.openFilms(); }
        else { start(); return; }
      }
      if (s.startPressed) { start(); return; }
    }
  }

  function open() {
    input.mode = S.ctrl;
    S.on = true; root.classList.add('on'); document.body.classList.add('in-home'); homeBtn.style.display = 'none';
    S.focus = [ROWS[0].indexOf('kid'), 0]; S.preview = [{}, {}]; S.msg = ['', '']; HOLD.fill(0); HOLDX.fill(0);
    // swallow the press that opened the menu, so it doesn't start the game right away
    input.players.forEach((p) => { if (p) { p.aPressed = false; p.startPressed = false; } });
    stage(); clearView(); redressAll(); render(); o.onOpen && o.onOpen();
  }
  function start() {
    S.preview = [{}, {}]; redressAll();
    localStorage.setItem('magic-bay-setup', JSON.stringify({ count: S.count, pick: S.pick, ctrl: S.ctrl }));
    S.on = false; root.classList.remove('on'); document.body.classList.remove('in-home'); homeBtn.style.display = '';
    kids.forEach((k) => { k.holder.visible = true; }); hidden.forEach((h) => { h.visible = true; }); hidden.length = 0;
    onStart({ count: S.count, pick: S.pick.slice(0, S.count), ctrl: S.ctrl });
  }
  // a story reward: something in the wardrobe becomes free for all three kids
  function grant(key) { for (const id of ['gal', 'or', 'shai']) if (!W[id].owned.includes(key)) W[id].owned.push(key); saveWardrobe(W); }
  return { open, update, camera, active: () => S.on, dressAll: redressAll, grant };
}
