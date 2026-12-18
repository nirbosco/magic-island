// Bay gameplay: golden shells to collect, learning stations (lanterns, turtle, elephant),
// a question panel per player answered with A/B/X/Y, and a celebration when every lantern is lit.
import * as THREE from 'three';
import { Learner, raceQuestion, letterWord } from './learning.js';

// controllers (who is holding the gamepad) vs kids (who is on screen): any controller can play any kid
const PLAYER_INFO = [
  { color: '#3d8bff', side: 'right' },
  { color: '#ff5fa2', side: 'left' },
];
const KID_INFO = {
  'kid-gal': { kid: 'gal', name: 'גל', face: 'assets/face-gal.jpg', she: false },
  'kid-or': { kid: 'or', name: 'אור', face: 'assets/face-or.jpg', she: true },
  'kid-shai': { kid: 'shai', name: 'שי', face: 'assets/face-shai.jpg', she: true },
};
const BTN = [
  { key: 'a', label: 'A', color: '#3fb950' },
  { key: 'b', label: 'B', color: '#e5534b' },
  { key: 'x', label: 'X', color: '#3d8bff' },
  { key: 'y', label: 'Y', color: '#f2c14e' },
];
const SAVE_KEY = 'magic-bay-save-v1';
// the island's voices (recorded lines in assets/voice/<key>.mp3), shown with subtitles
const SPEAKERS = {
  turtle: { name: 'סבתא צבה', icon: '🐢' },
  elephant: { name: 'פילפילון', icon: '🐘' },
  lion: { name: 'אריה המקדש', icon: '🦁' },
  island: { name: 'קול האי', icon: '✨' },
};
const LINES = {
  n_start: ['island', 'ברוכים הבאים לאי הקסום! הטירה שלכם מחכה בראש ההר. אבל קודם, הדליקו את פנסי המפרץ.'],
  t_hello: ['turtle', 'שלום, ילדים! אני סבתא צבה. בואו נקרא יחד למדוזות הזוהרות!'],
  t_jelly: ['turtle', 'מדוזות, מדוזות, רדו אלינו! חפשו את המדוזה עם התשובה שלכם.'],
  t_bravo: ['turtle', 'כל הכבוד! המדוזות חוזרות לשמיים, ואני כל כך גאה בכם.'],
  e_hello: ['elephant', 'היי! אני פילפילון. רוצים לשחק איתי במילים?'],
  e_lanterns: ['elephant', "אם תדליקו שלושה פנסים, השער בג'ונגל ייפתח. אני כבר מחכה לראות!"],
  e_gate: ['elephant', 'השער נפתח! לכו בשביל אל המקדש העתיק. קפצו מעל הגזעים, והתכופפו מתחת לשורשים!'],
  e_party: ['elephant', 'כל הפנסים דולקים! איזה יופי, המפרץ חוגג!'],
  g_hello: ['lion', 'מי בא? אה, אתם הילדים מהמפרץ! המקדש נרדם לפני אלף שנה.'],
  g_letters: ['lion', 'כדי להעיר אותו, אספו את אבני האותיות לפי הסדר הנכון. אני סומך עליכם.'],
  g_wait: ['lion', 'עוד כמה מילים, והמקדש יתעורר.'],
  g_awake: ['lion', 'המקדש התעורר! עכשיו הדרך לטירה שלכם פתוחה. עלו למעלה!'],
  c_hello: ['island', 'ברוכים הבאים לטירה שלכם! כאן אפשר לבנות כל מה שתרצו.'],
  c_build: ['island', 'לחצו על X ליד החצר, ובנו בית משלכם. כל לבנה עולה צדף אחד.'],
  n_shrine: ['island', 'בית רוחות קטן. השאירו לו פרח, והוא ישמור עליכם בדרך.'],
};

// ---------------- sound (tiny synth, no files) ----------------
let actx = null;
// one switch silences everything: effects, character voices and read-aloud prompts. It's remembered between visits.
export const isMuted = () => localStorage.getItem('magic-bay-muted') === '1';
// a tab in the background never makes a sound (a game left open must not play during a call)
const silent = () => isMuted() || document.hidden;
function tone(freq, dur = 0.15, type = 'sine', gain = 0.12, when = 0) {
  if (silent()) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) { /* audio not available */ }
}
const sfx = {
  shell: () => { tone(1320, 0.09, 'triangle', 0.08); tone(1760, 0.12, 'triangle', 0.07, 0.06); },
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.07)),
  wrong: () => { tone(220, 0.25, 'sine', 0.1); tone(196, 0.3, 'sine', 0.08, 0.12); },
  open: () => { tone(660, 0.1, 'sine', 0.06); tone(880, 0.12, 'sine', 0.06, 0.05); },
  light: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.35, 'sine', 0.06, i * 0.05)),
  party: () => [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'triangle', 0.08, i * 0.09)),
  boop: () => { tone(330, 0.12, 'sine', 0.12); tone(250, 0.16, 'sine', 0.1, 0.08); },
  call: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.5, 'sine', 0.05, i * 0.12)),
  catch: () => [880, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.05)),
  honk: () => { tone(440, 0.18, 'square', 0.05); tone(554, 0.18, 'square', 0.05); tone(440, 0.2, 'square', 0.05, 0.22); tone(554, 0.2, 'square', 0.05, 0.22); },
};

// ---------------- DOM ----------------
function css() {
  const s = document.createElement('style');
  s.textContent = `
  .hud-card { position: fixed; top: 2.4vh; display: flex; align-items: center; gap: 1.2vh; padding: .9vh 1.8vh .9vh .9vh; border-radius: 5vh;
    background: rgba(255,255,255,.82); box-shadow: 0 .6vh 2.4vh rgba(60,20,40,.25); font: 700 2.6vh "Rubik","Segoe UI",Arial,sans-serif; color: #3a2a3a; z-index: 6;
    transition: transform .25s; direction: rtl; }
  .say { position: fixed; left: 50%; bottom: 12vh; transform: translate(-50%, 2vh); display: flex; align-items: center; gap: 1.6vh; max-width: 64vw;
    padding: 1.4vh 2.6vh 1.4vh 1.6vh; border-radius: 3vh; background: rgba(255,250,240,.94); box-shadow: 0 1vh 4vh rgba(40,20,10,.35);
    font: 600 2.5vh/1.45 "Rubik",Arial,sans-serif; color: #3a2a2a; direction: rtl; z-index: 12; opacity: 0; transition: opacity .3s, transform .3s; pointer-events: none; }
  .say.on { opacity: 1; transform: translate(-50%, 0); }
  .say i { font-style: normal; font-size: 5.2vh; line-height: 1; }
  .say b { display: block; font-size: 1.8vh; color: #a05a1a; }
  .lhbanner { position: fixed; top: 10vh; padding: 1.2vh 2vh; border-radius: 2.4vh; background: rgba(255,255,255,.92); border: .5vh solid var(--c);
    box-shadow: 0 1vh 3vh rgba(0,0,0,.25); font: 800 3.4vh "Rubik",Arial,sans-serif; color: #3a2a3a; z-index: 7; text-align: center; transition: transform .2s; }
  .lhbanner .w { display: flex; gap: .8vh; justify-content: center; margin-top: .6vh; }
  .lhbanner .w span { width: 5vh; height: 6vh; display: grid; place-items: center; border-radius: 1vh; background: #efe6d6; color: #b9a98c; font-size: 3.8vh; }
  .lhbanner .w span.got { background: var(--c); color: #fff; }
  .lhbanner .w span.next { outline: .4vh dashed var(--c); color: #3a2a3a; }
  .lhbanner .e { font-size: 6vh; line-height: 1; }
  .lhbanner small { display: block; font: 600 2.6vh Rubik,Arial; color: #7a6a6a; margin-top: .4vh; }
  .lhbanner.pop { transform: scale(1.08); }
  .buildbar { position: fixed; top: 21vh; max-width: 21vw; flex-direction: column; gap: .8vh; padding: 1.2vh 1.6vh; border-radius: 2.4vh; background: rgba(255,255,255,.92);
    border: .5vh solid var(--c); font: 700 2vh Rubik,Arial; color: #3a2a3a; z-index: 9; direction: rtl; }
  .buildbar .bb-title { display: flex; justify-content: space-between; gap: 2vh; }
  .buildbar .bb-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: .8vh; }
  .buildbar .bb-slot { width: auto; text-align: center; padding: .4vh; border-radius: 1.2vh; background: #f1eadc; }
  .buildbar .bb-slot i { font-style: normal; font-size: 4.4vh; display: block; }
  .buildbar .bb-slot small { font-size: 2vh; }
  .buildbar .bb-slot.sel { background: var(--c); color: #fff; transform: translateY(-.6vh); }
  .buildbar .bb-help { font: 600 2.4vh Rubik,Arial; color: #4a3a3a; display: grid; gap: .6vh; }
  .buildbar .bb-help b { font-size: 2.2vh; padding: .2vh .8vh !important; margin-left: .6vh; }
  body.building .mmap { display: none !important; }
  body.building .say { max-width: 50vw; }
  .buildbar .bb-help b { display: inline-block; min-width: 2.4vh; padding: 0 .4vh; border-radius: 1.2vh; color: #fff; text-align: center; }
  .buildbar .ka { background: #3fb950; } .buildbar .kb { background: #e5534b; } .buildbar .kx { background: #3d8bff; } .buildbar .kl { background: #6b6b7b; }
  .hud-card img { width: 6vh; height: 6vh; border-radius: 50%; object-fit: cover; border: .45vh solid var(--c); }
  .hud-card .shells { display: flex; align-items: center; gap: .6vh; font-size: 3vh; }
  .hud-card.bump { transform: scale(1.12); }
  .hud-goal { position: fixed; top: 2.6vh; left: 50%; transform: translateX(-50%); padding: .8vh 2.2vh; border-radius: 4vh; background: rgba(40,20,50,.45);
    color: #fff; font: 600 3vh "Rubik",Arial,sans-serif; z-index: 6; backdrop-filter: blur(6px); direction: rtl; white-space: nowrap; }
  .prompt { position: fixed; transform: translate(-50%, -100%); padding: .6vh 1.4vh; border-radius: 3vh; background: rgba(255,255,255,.9);
    font: 700 3vh "Rubik",Arial,sans-serif; color: #3a2a3a; z-index: 5; pointer-events: none; white-space: nowrap; direction: rtl; box-shadow: 0 .4vh 1.4vh rgba(0,0,0,.2); }
  .prompt b { display: inline-grid; place-items: center; width: 4.4vh; height: 4.4vh; border-radius: 50%; background: #3d8bff; color: #fff; font-size: 2.8vh; margin-left: 1vh; animation: pbtn 1.2s ease-in-out infinite; }
  @keyframes pbtn { 50% { transform: scale(1.12); } }
  .quiz { position: fixed; top: 12vh; width: 38vw; max-width: 64vh; padding: 2.6vh; border-radius: 3vh; z-index: 7; direction: rtl;
    background: rgba(255,250,244,.95); box-shadow: 0 1.5vh 5vh rgba(60,20,40,.35); border: .5vh solid var(--c); font-family: "Rubik","Segoe UI",Arial,sans-serif;
    transition: transform .3s cubic-bezier(.2,1.4,.4,1), opacity .25s; transform: scale(.85); opacity: 0; }
  .quiz.show { transform: scale(1); opacity: 1; }
  .quiz.shake { animation: shake .4s; }
  @keyframes shake { 20% { translate: -1.2vh 0 } 40% { translate: 1.2vh 0 } 60% { translate: -.8vh 0 } 80% { translate: .8vh 0 } }
  .quiz .who { display: flex; align-items: center; gap: 1vh; font: 700 2.2vh inherit; color: var(--c); margin-bottom: 1.2vh; }
  .quiz .who img { width: 4.4vh; height: 4.4vh; border-radius: 50%; object-fit: cover; }
  .quiz .who .dots { margin-right: auto; display: flex; gap: .6vh; }
  .quiz .who .dots i { width: 2.2vh; height: 2.2vh; border-radius: 50%; background: #e7dccf; }
  .quiz .who .dots i.ok { background: #3fb950; } .quiz .who .dots i.no { background: #e5534b; }
  .quiz .q { font: 700 4.6vh inherit; color: #2b2030; text-align: center; margin: .6vh 0 1vh; }
  .quiz .vis { font-size: 6vh; text-align: center; min-height: 1vh; line-height: 1.3; word-break: break-word; }
  .quiz .vis.small { font-size: 3.4vh; font-weight: 700; color: #2b2030; }
  .quiz .opts { direction: ltr; display: grid; grid-template-columns: 1fr 1fr 1fr; grid-template-rows: auto auto auto; gap: .9vh; margin-top: 1.4vh;
    grid-template-areas: ". y ." "x . b" ". a ."; }
  .quiz .opt { cursor: pointer; } .quiz .opt:hover { filter: brightness(1.04); transform: translateY(-.2vh); }
  .quiz .opt[data-k="a"] { grid-area: a; } .quiz .opt[data-k="b"] { grid-area: b; } .quiz .opt[data-k="x"] { grid-area: x; } .quiz .opt[data-k="y"] { grid-area: y; }
  .quiz .opts .hub { grid-area: 2 / 2; display: grid; place-items: center; font-size: 3.2vh; opacity: .35; }
  .quiz .opt { direction: rtl; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: .7vh; padding: 1.1vh .8vh; border-radius: 2vh; background: #fff; border: .35vh solid #eadfd2;
    font: 700 3vh inherit; color: #2b2030; transition: background .2s, border-color .2s, transform .15s; min-height: 4vh; }
  .quiz .opt.ltr span { direction: ltr; }
  .quiz .opt.emoji span { font-size: 4.4vh; }
  .quiz .opt b { flex: none; display: grid; place-items: center; width: 4.6vh; height: 4.6vh; border-radius: 50%; color: #fff; font-size: 2.4vh; box-shadow: 0 .3vh .8vh rgba(0,0,0,.25); }
  .quiz .opt.right { background: #dcf7e0; border-color: #3fb950; transform: scale(1.04); }
  .quiz .opt.wrong { background: #fde2e0; border-color: #e5534b; }
  .quiz .msg { text-align: center; font: 700 2.6vh inherit; height: 3.4vh; margin-top: 1.2vh; color: #3fb950; }
  .jbanner { position: fixed; top: 11vh; padding: 1.2vh 2.4vh; border-radius: 3vh; background: rgba(255,255,255,.92); border: .45vh solid var(--c);
    font: 800 4.4vh "Rubik",Arial,sans-serif; color: #2b2030; z-index: 6; box-shadow: 0 1vh 3vh rgba(40,10,60,.3); text-align: center; transition: transform .25s; }
  .jbanner .p { display: inline-block; direction: ltr; unicode-bidi: bidi-override; }
  .jbanner small { display: block; font-size: 1.9vh; font-weight: 600; color: #7a6a7a; margin-top: .4vh; direction: rtl; }
  .jbanner .dots { display: flex; gap: .7vh; justify-content: center; margin-top: .8vh; }
  .jbanner .dots i { width: 1.6vh; height: 1.6vh; border-radius: 50%; background: #e7dccf; } .jbanner .dots i.ok { background: var(--c); }
  .jbanner.pop { transform: scale(1.15); }
  .jtimer { position: fixed; top: 7.2vh; left: 50%; transform: translateX(-50%); width: 24vw; height: 1vh; border-radius: 1vh; background: rgba(255,255,255,.35); overflow: hidden; z-index: 6; }
  .jtimer i { display: block; height: 100%; background: linear-gradient(90deg, #7fd8ff, #ff8ad8); }
  .toast { position: fixed; left: 50%; top: 40%; transform: translate(-50%, -50%) scale(.6); opacity: 0; z-index: 8; text-align: center; direction: rtl;
    font: 800 6vh "Rubik",Arial,sans-serif; color: #fff; text-shadow: 0 .6vh 2.4vh rgba(120,40,80,.6); transition: transform .5s cubic-bezier(.2,1.5,.4,1), opacity .4s; pointer-events: none; }
  .toast.show { transform: translate(-50%, -50%) scale(1); opacity: 1; }
  .toast small { display: block; font-size: 2.8vh; font-weight: 600; margin-top: 1vh; }
  `;
  document.head.appendChild(s);
}

export function initGameplay({ scene, camera, kids, input, heightAt, shoreZ, lanterns, jellies = [], isActive = () => true, screenOf = null, turtleSpot, elephantSpot, onCheer, onParty, quest = null }) {
  css();
  const save = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  // per-kid progress: shells and an adaptive learner (Shai gets toddler challenges)
  const kidState = {};
  for (const [model, ki] of Object.entries(KID_INFO)) {
    const s = save[ki.kid] || {};
    kidState[model] = { ...ki, shells: s.shells || 0, learner: new Learner(ki.kid, s.learner || {}) };
  }
  const kidOf = (i) => kids.find((kk) => kk.player === i);
  const players = PLAYER_INFO.map((ctrl, i) => {
    const card = document.createElement('div');
    card.className = 'hud-card'; card.style.setProperty('--c', ctrl.color); card.style[ctrl.side] = '2.4vw';
    document.body.appendChild(card);
    const p = { i, ctrl, card, quiz: null };
    // the kid this controller plays right now
    Object.defineProperty(p, 'ks', { get: () => { const k = kidOf(i); return k ? kidState[k.name] : null; } });
    Object.defineProperty(p, 'info', { get: () => ({ ...(p.ks || {}), color: ctrl.color, side: ctrl.side }) });
    return p;
  });
  const goal = document.createElement('div'); goal.className = 'hud-goal'; document.body.appendChild(goal);
  const toast = document.createElement('div'); toast.className = 'toast'; document.body.appendChild(toast);
  function showToast(html, ms = 2600) { toast.innerHTML = html; toast.classList.add('show'); clearTimeout(showToast.t); showToast.t = setTimeout(() => toast.classList.remove('show'), ms); }
  // ---------- the adventure: lanterns -> jungle gate -> temple -> castle -> build ----------
  const Q = { step: (save.quest && save.quest.step) || 0, shrines: (save.quest && save.quest.shrines) || [], heard: {} };
  let building = null;
  const LH = { active: false, racers: [], tabs: [], t: 0, need: { gal: 3, or: 3, shai: 2 } };
  // ---------- voices with subtitles (one at a time, queued) ----------
  const sayEl = document.createElement('div'); sayEl.className = 'say'; document.body.appendChild(sayEl);
  const sayQueue = []; let sayBusy = false; let sayAudio = null;
  function say(key, { once = false } = {}) {
    if (once && Q.heard[key]) return; Q.heard[key] = true;
    if (sayQueue.includes(key)) return;
    sayQueue.push(key); if (!sayBusy) nextSay();
  }
  function nextSay() {
    const key = sayQueue.shift(); if (!key) { sayBusy = false; sayEl.classList.remove('on'); return; }
    sayBusy = true;
    const [who, text] = LINES[key]; const sp = SPEAKERS[who];
    sayEl.innerHTML = `<i>${sp.icon}</i><div><b>${sp.name}</b>${text}</div>`; sayEl.classList.add('on');
    let done = false; const finish = () => { if (done) return; done = true; setTimeout(nextSay, 350); };
    try {
      sayAudio = new Audio(`assets/voice/${key}.mp3`); sayAudio.volume = 0.95; sayAudio.muted = silent();
      sayAudio.onended = finish; sayAudio.onerror = () => setTimeout(finish, 2600 + text.length * 45);
      const pr = sayAudio.play(); if (pr && pr.catch) pr.catch(() => setTimeout(finish, 2600 + text.length * 45));
    } catch (e) { setTimeout(finish, 2600 + text.length * 45); }
    setTimeout(finish, 9000 + text.length * 60); // never get stuck
  }
  function setStep(n, silent = false) {
    if (n <= Q.step) return;
    Q.step = n; persist(); updateGoal();
    quest && quest.onStep && quest.onStep(n, silent);
  }
  function persist() {
    const data = {};
    data.quest = { step: Q.step, shrines: Q.shrines };
    Object.values(kidState).forEach((ks) => { data[ks.kid] = { shells: ks.shells, learner: ks.learner.toJSON() }; });
    data.lit = lanterns.map((l) => l.lit);
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }
  function updateCards() {
    players.forEach((p) => {
      const ks = p.ks; if (!ks || !isActive(p.i)) { p.card.style.display = 'none'; p.card.dataset.kid = ''; return; }
      p.card.style.display = 'flex';
      if (p.card.dataset.kid !== ks.kid) {
        p.card.dataset.kid = ks.kid;
        p.card.innerHTML = `<img src="${ks.face}" alt=""><div><div>${ks.name}</div><div class="shells">🐚 <span>0</span></div></div>`;
      }
      p.card.querySelector('.shells span').textContent = ks.shells;
    });
  }
  function bump(p) { p.card.classList.add('bump'); setTimeout(() => p.card.classList.remove('bump'), 220); }

  // ---------- golden shells ----------
  const shellGeo = new THREE.ConeGeometry(0.22, 0.16, 10, 1, true);
  shellGeo.rotateX(Math.PI / 2);
  const shellMat = new THREE.MeshStandardMaterial({ color: '#ffd36b', emissive: '#ffae2a', emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.25, side: THREE.DoubleSide });
  const shells = [];
  function placeShell(sh) {
    const x = -42 + Math.random() * 84; const z = shoreZ(x) + 1.5 + Math.random() * 8.5;
    sh.home.set(x, Math.max(heightAt(x, z), 0) + 0.45, z); sh.mesh.position.copy(sh.home); sh.mesh.visible = true; sh.taken = false;
  }
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(shellGeo, shellMat); m.scale.setScalar(1.4);
    const sh = { mesh: m, home: new THREE.Vector3(), taken: false, respawn: 0, phase: Math.random() * 6 };
    scene.add(m); placeShell(sh); shells.push(sh);
  }

  // ---------- stations ----------
  // lanterns start dark (or as saved); the turtle and elephant hand out challenges
  lanterns.forEach((l, i) => { l.lit = !!(save.lit && save.lit[i]); setLantern(l, l.lit ? 1 : 0); });
  function setLantern(l, k) {
    l.body.material.emissiveIntensity = 0.15 + 3.4 * k;
    if (l.light) l.light.intensity = 8 * k;
  }
  const stations = [
    ...lanterns.map((l, i) => ({ kind: 'lantern', lantern: l, idx: i, pos: new THREE.Vector3(l.x, 0, l.z), r: 2.6, label: 'להדליק את הפנס', topics: ['puzzle', 'science', 'english'] })),
    { kind: 'turtle', pos: turtleSpot, r: 5.5, label: '🪼 לקרוא למדוזות עם הצב', topics: [] },
    { kind: 'elephant', pos: elephantSpot, r: 2.8, label: 'אתגר מילים עם הפיל', topics: ['reading', 'english', 'reading'] },
  ];
  if (quest) {
    (quest.shrines || []).forEach((sh, i) => stations.push({ kind: 'shrine', idx: i, pos: new THREE.Vector3(sh.x, 0, sh.z), r: 2.4, label: '🌺 להשאיר פרח לבית הרוחות' }));
    stations.push({ kind: 'temple', pos: new THREE.Vector3(quest.templeDoor.x, 0, quest.templeDoor.z), r: 7, label: '🔤 להעיר את המקדש' });
    stations.push({ kind: 'build', pos: new THREE.Vector3(quest.buildSpot.x, 0, quest.buildSpot.z), r: quest.buildSpot.r, label: '🧱 לבנות בחצר הטירה' });
  }
  const promptEls = players.map(() => { const e = document.createElement('div'); e.className = 'prompt'; e.style.display = 'none'; document.body.appendChild(e); return e; });
  function nearestStation(k) {
    const p = k.holder.position; let best = null, bd = Infinity;
    const sq = storyQuiet();
    for (const st of stations) {
      // in the story the chapters' own characters run the bay; the first prototype's lantern, shrine, temple and
      // turtle/elephant quizzes stay quiet so nothing competes with the story's goal
      if (sq && (st.kind === 'lantern' || st.kind === 'shrine' || st.kind === 'temple' || st.kind === 'turtle' || st.kind === 'elephant')) continue;
      if (st.kind === 'lantern' && st.lantern.lit) continue;
      if (st.kind === 'turtle' && JG.active) continue;
      if (st.kind === 'shrine' && Q.shrines.includes(st.idx)) continue;
      if (st.kind === 'temple' && (Q.step !== 2 || LH.active)) continue;
      if (st.kind === 'build' && ((!sq && Q.step < 4) || (building && building.active(k.player)))) continue;
      if ((st.kind === 'lantern' || st.kind === 'elephant' || st.kind === 'turtle') && LH.active) continue;
      if (st.kind === 'custom' && st.ok && !st.ok(k)) continue;
      if (st.priority && Math.hypot(p.x - st.pos.x, p.z - st.pos.z) < st.r) return st;
      const d = Math.hypot(p.x - st.pos.x, p.z - st.pos.z);
      if (d < st.r && d < bd) { best = st; bd = d; }
    }
    return best;
  }
  const GATE_NEED = 3;
  function goalText() {
    const lit = lanterns.filter((l) => l.lit).length;
    if (!quest) return lit < lanterns.length ? `🏮 להדליק את פנסי המפרץ: ${lit} מתוך ${lanterns.length}` : '✨ כל הפנסים דולקים! המפרץ חוגג ✨';
    switch (Q.step) {
      case 0: return `🏮 הדליקו ${GATE_NEED} פנסים כדי לפתוח את שער הג'ונגל: ${Math.min(lit, GATE_NEED)} מתוך ${GATE_NEED}`;
      case 1: return '🌴 לכו בשביל הג\'ונגל אל המקדש העתיק';
      case 2: return LH.active ? '🔤 אספו את אבני האותיות לפי הסדר' : '🔤 העירו את המקדש: לכו לדלת המקדש ולחצו X';
      case 3: return '🏰 עלו אל הטירה שלכם בראש ההר';
      default: return lit < lanterns.length ? `🧱 בנו בחצר הטירה · 🏮 פנסים במפרץ: ${lit}/${lanterns.length}` : '🧱 בנו בחצר הטירה שלכם';
    }
  }
  let goalOverride = null;
  function updateGoal() { goal.textContent = (goalOverride && goalOverride()) || goalText(); }

  // ---------- quiz panel ----------
  function openQuiz(p, st) {
    document.body.classList.add('quizzing');
    const el = document.createElement('div');
    el.className = 'quiz'; el.style.setProperty('--c', p.info.color); el.style[p.info.side] = '2.4vw';
    document.body.appendChild(el);
    p.quiz = { el, st, ks: p.ks, n: 0, total: st.topics.length, results: [], q: null, lock: 0 };
    // with keyboard and mouse an answer can simply be clicked
    el.addEventListener('click', (e) => { const o = e.target.closest('.opt'); if (o && p.quiz && p.quiz.el === el) answer(p, +o.dataset.i); });
    sfx.open();
    nextQuestion(p);
    requestAnimationFrame(() => el.classList.add('show'));
  }
  function render(p) {
    const z = p.quiz, q = z.q;
    const dots = Array.from({ length: z.total }, (_, i) => `<i class="${z.results[i] === true ? 'ok' : z.results[i] === false ? 'no' : ''}"></i>`).join('');
    const optCls = q.ltr ? 'ltr' : q.emojiChoices ? 'emoji' : '';
    z.el.innerHTML = `
      <div class="who"><img src="${p.info.face}" alt=""><span>${p.info.name}</span><span class="dots">${dots}</span></div>
      <div class="q" ${q.ltr && !q.visual ? 'dir="ltr"' : ''}>${q.prompt}</div>
      ${q.visual ? `<div class="vis ${q.bigText ? 'small' : ''}" ${q.ltr ? 'dir="ltr"' : ''}>${q.visual}</div>` : ''}
      <div class="opts">${q.choices.map((c, i) => `<div class="opt ${optCls}" data-i="${i}" data-k="${BTN[i].key}"><b style="background:${BTN[i].color}">${BTN[i].label}</b><span>${c}</span></div>`).join('')}<div class="hub">🎮</div></div>
      <div class="msg"></div>`;
  }
  function nextQuestion(p) {
    const z = p.quiz;
    const topic = z.st.topics[z.n % z.st.topics.length];
    // a place can bring its own questions (the market's prices); they still count toward the kid's math level
    z.topic = z.st.gen ? 'math' : topic; z.q = z.st.gen ? z.st.gen(z.ks.learner) : z.ks.learner.next(topic); z.lock = 0.35;
    render(p);
    // read the question aloud for the little one (and for anything marked speakable)
    if (z.q.speak && 'speechSynthesis' in window && !silent()) {
      try {
        const u = new SpeechSynthesisUtterance(z.q.speak); u.lang = 'he-IL'; u.rate = 0.9; u.pitch = 1.15;
        const v = speechSynthesis.getVoices().find((vv) => vv.lang && vv.lang.startsWith('he')); if (v) u.voice = v;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      } catch (e) { /* no speech */ }
    }
  }
  function answer(p, i) {
    const z = p.quiz; if (!z || z.lock > 0) return;
    const ok = i === z.q.answer;
    z.ks.learner.record(z.topic, ok);
    z.results[z.n] = ok;
    const opts = z.el.querySelectorAll('.opt');
    opts[z.q.answer].classList.add('right');
    const msg = z.el.querySelector('.msg');
    if (ok) {
      sfx.right(); msg.style.color = '#3fb950'; msg.textContent = ['כל הכבוד!', 'מעולה!', 'נכון!', 'יופי!'][Math.floor(Math.random() * 4)];
      z.ks.shells += 2; updateCards(); bump(p);
      input.rumble(p.i, 0.3, 90);
    } else {
      sfx.wrong(); opts[i].classList.add('wrong'); msg.style.color = '#e5534b'; msg.textContent = 'כמעט! זאת התשובה הנכונה';
      z.el.classList.remove('shake'); void z.el.offsetWidth; z.el.classList.add('shake');
    }
    // dots refresh
    z.el.querySelectorAll('.who .dots i').forEach((d, k) => { d.className = z.results[k] === true ? 'ok' : z.results[k] === false ? 'no' : ''; });
    z.lock = ok ? 1.0 : 1.8;
    z.after = () => {
      z.n++;
      if (z.n < z.total) nextQuestion(p);
      else finishQuiz(p);
    };
  }
  function finishQuiz(p) {
    setTimeout(() => { if (!document.querySelector('.quiz.show, .quiz.open')) document.body.classList.remove('quizzing'); }, 1500);
    const z = p.quiz;
    const good = z.results.filter(Boolean).length;
    z.el.classList.remove('show');
    setTimeout(() => z.el.remove(), 300);
    p.quiz = null;
    const k = kids.find((kk) => kk.player === p.i);
    if (good >= 2) {
      if (z.st.kind === 'lantern') {
        z.st.lantern.lit = true; z.st.lantern.glow = 0; sfx.light();
        showToast(`🏮 ${z.ks.name} הדליק${z.ks.she ? 'ה' : ''} פנס!`);
        if (lanterns.every((l) => l.lit)) setTimeout(celebrate, 1200);
        if (quest && Q.step === 0 && lanterns.filter((l) => l.lit).length >= GATE_NEED) setTimeout(() => { setStep(1); say('e_gate'); sfx.light(); showToast("🌴 שער הג'ונגל נפתח!<small>לכו בשביל אל המקדש</small>", 3600); }, 900);
      } else {
        z.ks.shells += 3; updateCards(); bump(p);
        showToast(z.st.thanks || (z.st.kind === 'turtle' ? '🐢 הצב מודה לך! +3 צדפים' : '🐘 הפיל שמח! +3 צדפים'));
        z.st.onDone && z.st.onDone(k);
      }
      onCheer && onCheer(k);
    } else {
      showToast(`נסו שוב! 💪<small>${good} מתוך ${z.total} נכונות</small>`, 2000);
    }
    updateGoal(); persist();
  }
  function celebrate() {
    sfx.party();
    showToast('✨ כל הפנסים דולקים! ✨<small>המפרץ הקסום חוגג אתכם</small>', 4200);
    kids.filter((k) => k.player >= 0).forEach((k) => onCheer && onCheer(k));
    onParty && onParty();
    say('e_party');
  }

  updateCards(); updateGoal();

  // ---------- jellyfish game: the turtle calls the jellyfish down, kids catch the one carrying their answer ----------
  const JG = { active: false, t: 0, limit: 150, racers: [], jels: [], sparks: [], timer: null };
  const GOAL = 5;
  function labelTex(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const g = c.getContext('2d');
    g.font = '900 112px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 16; g.strokeStyle = 'rgba(40,10,60,.85)'; g.strokeText(text, 128, 86);
    g.fillStyle = '#ffffff'; g.fillText(text, 128, 86);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function setNum(J, n) {
    J.num = n;
    if (J.label.material.map) J.label.material.map.dispose();
    J.label.material.map = labelTex(String(n)); J.label.material.needsUpdate = true;
  }
  function newQuestion(R) {
    const lvl = R.ks.learner.levels.math || 2;
    R.q = raceQuestion(R.ks.kid, lvl); R.missed = false;
    const prompt = R.ks.kid === 'shai' ? `${R.q.prompt}` : `${R.q.prompt} = ?`;
    R.el.innerHTML = `<span class="p">${prompt}</span><small>${R.ks.kid === 'shai' ? 'כמה כוכבים? תפסי את המדוזה!' : 'תפסו את המדוזה עם התשובה'}</small><div class="dots">${Array.from({ length: GOAL }, (_, i) => `<i class="${i < R.score ? 'ok' : ''}"></i>`).join('')}</div>`;
    if (R.ks.kid === 'shai' && 'speechSynthesis' in window && !silent()) { try { const u = new SpeechSynthesisUtterance('כמה כוכבים?'); u.lang = 'he-IL'; speechSynthesis.speak(u); } catch (e) { /* no speech */ } }
  }
  function answersInPlay() { return JG.racers.filter((r) => r.score < GOAL).map((r) => r.q.answer); }
  function distractor(ans) {
    const near = ans.length ? ans[Math.floor(Math.random() * ans.length)] : 5;
    let n, guard = 0;
    do { n = Math.max(1, near + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * Math.max(3, near * 0.25)))); }
    while ((ans.includes(n) || JG.jels.some((J) => J.num === n)) && guard++ < 40);
    return n;
  }
  // every racer's answer rides on at least one jellyfish; the rest carry close-but-wrong numbers
  function dealNumbers(onlyMissing = false) {
    const ans = answersInPlay();
    for (const a of ans) {
      if (JG.jels.some((J) => J.num === a && J.cool <= 0)) continue;
      const free = JG.jels.filter((J) => !ans.includes(J.num) && J.cool <= 0);
      const J = free[Math.floor(Math.random() * free.length)];
      if (J) setNum(J, a);
    }
    if (!onlyMissing) JG.jels.forEach((J) => { if (!ans.includes(J.num)) setNum(J, distractor(ans)); });
  }
  function zoneCenter() {
    let ps = kids.filter((k) => k.player >= 0 && isActive(k.player));
    if (!ps.length) ps = kids;
    const c = new THREE.Vector3(); ps.forEach((k) => c.add(k.holder.position)); c.multiplyScalar(1 / Math.max(1, ps.length));
    return c;
  }
  function pickTarget(J, c) {
    const x = c.x + (Math.random() - 0.5) * 16;
    const z = shoreZ(x) + (Math.random() - 0.35) * 8;
    const ground = Math.max(heightAt(x, z), 0);
    J.target.set(x, ground + 0.9 + Math.random() * 1.3, z);
    J.retarget = 3 + Math.random() * 3;
  }
  function startJellyGame() {
    if (JG.active || !jellies.length) return;
    JG.active = true; JG.t = 0;
    sfx.call(); showToast('🐢 הצב קורא למדוזות!<small>תפסו את המדוזה עם התשובה שלכם</small>', 2600); say('t_jelly');
    JG.racers = players.filter((p) => p.ks && isActive(p.i)).map((p) => {
      const el = document.createElement('div'); el.className = 'jbanner'; el.style.setProperty('--c', p.ctrl.color); el.style[p.ctrl.side] = '2.4vw';
      document.body.appendChild(el);
      const R = { p, ks: p.ks, el, score: 0, q: null, missed: false }; newQuestion(R); return R;
    });
    const c = zoneCenter();
    JG.jels = jellies.map((j) => {
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false }));
      label.scale.set(2.6, 1.6, 1); label.position.y = 2.3; label.renderOrder = 10; j.add(label);
      j.userData.inGame = true;
      const J = { j, label, num: 0, cool: 0, target: new THREE.Vector3(), retarget: 0, scale0: j.scale.x };
      pickTarget(J, c); return J;
    });
    dealNumbers();
    JG.timer = document.createElement('div'); JG.timer.className = 'jtimer'; JG.timer.innerHTML = '<i></i>'; document.body.appendChild(JG.timer);
    goal.style.display = 'none';
  }
  function burst(pos, color) {
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.position.copy(pos);
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(3 + Math.random() * 4);
      scene.add(m); JG.sparks.push({ m, v, life: 0.9 + Math.random() * 0.5 });
    }
  }
  function endJellyGame() {
    JG.active = false;
    const summary = JG.racers.map((r) => `${r.ks.name}: ${r.score}`).join(' · ');
    sfx.party(); showToast(`🪼 המדוזות מודות לכם!<small>${summary}</small>`, 3600); say('t_bravo');
    JG.racers.forEach((r) => { r.el.remove(); const k = kids.find((kk) => kk.player === r.p.i); onCheer && onCheer(k); });
    const going = JG.jels; JG.jels = [];
    going.forEach((J) => { J.j.remove(J.label); if (J.label.material.map) J.label.material.map.dispose(); });
    // glide back up to their place over the lagoon, then let them drift as before
    let tt = 0;
    const back = () => {
      tt += 1 / 60;
      going.forEach((J) => { J.j.position.lerp(J.j.userData.base, 0.03); J.j.scale.setScalar(THREE.MathUtils.lerp(J.j.scale.x, J.scale0, 0.03)); });
      if (tt < 3) requestAnimationFrame(back); else going.forEach((J) => { J.j.userData.inGame = false; J.j.scale.setScalar(J.scale0); });
    };
    back();
    if (JG.timer) JG.timer.remove();
    goal.style.display = '';
    persist(); updateCards();
  }
  function updateJellyGame(dt, t) {
    JG.t += dt;
    JG.timer.firstChild.style.width = `${Math.max(0, 100 - (JG.t / JG.limit) * 100)}%`;
    const c = zoneCenter();
    for (const J of JG.jels) {
      J.retarget -= dt; if (J.retarget <= 0) pickTarget(J, c);
      J.cool -= dt;
      const tgt = J.cool > 0 ? J.target.clone().setY(J.target.y + 6) : J.target;
      J.j.position.lerp(tgt, Math.min(1, dt * (J.cool > 0 ? 2.5 : 0.9)));
      J.j.position.y += Math.sin(t * 2 + J.scale0 * 5) * 0.004;
      J.j.scale.setScalar(THREE.MathUtils.lerp(J.j.scale.x, 0.55, Math.min(1, dt * 2)));
      J.label.material.opacity = J.cool > 0 ? 0 : 1;
    }
    // catching: walk into the jellyfish, jump for the high ones
    for (const R of JG.racers) {
      if (R.score >= GOAL) continue;
      const k = kids.find((kk) => kk.player === R.p.i); if (!k) continue;
      const p = k.holder.position; const top = p.y + (k.toddler ? 1.05 : 1.45);
      for (const J of JG.jels) {
        if (J.cool > 0) continue;
        const jp = J.j.position;
        if (Math.hypot(p.x - jp.x, p.z - jp.z) > 1.05 || jp.y - 0.3 > top || jp.y < p.y - 0.4) continue;
        if (J.num === R.q.answer) {
          sfx.catch(); burst(jp.clone(), R.p.ctrl.color); input.rumble(R.p.i, 0.45, 140);
          R.score++; R.ks.shells += 3; R.ks.learner.record('math', !R.missed); updateCards(); bump(R.p);
          R.el.classList.add('pop'); setTimeout(() => R.el.classList.remove('pop'), 220);
          J.cool = 1.3;
          if (R.score >= GOAL) { R.el.innerHTML = `⭐ ${R.ks.name} ${R.ks.she ? 'סיימה' : 'סיים'}! ⭐<small>מחכים לחברים</small>`; onCheer && onCheer(k); }
          else newQuestion(R);
          // the caught jellyfish comes back down later with a new, harmless number
          setTimeout(() => { if (JG.active) { setNum(J, distractor(answersInPlay())); dealNumbers(true); } }, 1300);
          dealNumbers(true);
        } else {
          sfx.boop(); input.rumble(R.p.i, 0.2, 60);
          if (!R.missed) { R.missed = true; R.ks.learner.record('math', false); }
          // the jellyfish gently bumps the kid back
          const dx = p.x - jp.x, dz = p.z - jp.z, d = Math.hypot(dx, dz) || 1; p.x += dx / d * 0.9; p.z += dz / d * 0.9;
          J.cool = 0.6; J.target.x += (Math.random() - 0.5) * 4;
        }
        break;
      }
    }
    for (let i = JG.sparks.length - 1; i >= 0; i--) {
      const sp = JG.sparks[i]; sp.life -= dt; sp.v.y -= 6 * dt; sp.m.position.addScaledVector(sp.v, dt); sp.m.material.opacity = Math.max(0, sp.life);
      if (sp.life <= 0) { scene.remove(sp.m); sp.m.geometry.dispose(); JG.sparks.splice(i, 1); }
    }
    if (JG.racers.every((r) => r.score >= GOAL) || JG.t > JG.limit) endJellyGame();
  }

  // ---------- temple letter hunt: glowing stone tablets, collect your word's letters in order ----------
  const tabletImg = new Image(); tabletImg.src = 'assets/tablet.png';
  function tabletTex(glyph, isColor) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 300; const g = c.getContext('2d');
    if (tabletImg.complete && tabletImg.naturalWidth) g.drawImage(tabletImg, 0, 0, 256, 300);
    else { g.fillStyle = '#e8dcc2'; g.beginPath(); g.roundRect(14, 14, 228, 272, 30); g.fill(); }
    if (isColor) { g.fillStyle = glyph; g.beginPath(); g.arc(128, 150, 70, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.25)'; g.stroke(); }
    else {
      g.font = '900 150px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(90,60,20,.35)'; g.fillText(glyph, 131, 158); g.fillStyle = '#5b3a12'; g.fillText(glyph, 128, 154);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function setTab(T, glyph, isColor) {
    T.glyph = glyph; T.isColor = isColor;
    if (T.s.material.map) T.s.material.map.dispose();
    T.s.material.map = tabletTex(glyph, isColor); T.s.material.needsUpdate = true;
  }
  function lhNeeds() { return LH.racers.filter((R) => !R.done).map((R) => ({ g: R.w.letters[R.idx], c: R.w.mode === 'color', R })); }
  function placeTab(T) {
    const A = quest.tabletArea;
    for (let tries = 0; tries < 20; tries++) {
      const a = Math.random() * Math.PI * 2, r = A.r0 + Math.random() * (A.r1 - A.r0);
      const x = A.x + Math.cos(a) * r, z = A.z + Math.sin(a) * r * 0.8;
      if (LH.tabs.some((o) => o !== T && Math.hypot(o.home.x - x, o.home.z - z) < 2.2)) continue;
      T.home.set(x, heightAt(x, z) + 1.0, z); break;
    }
    T.s.position.copy(T.home); T.cool = 0; T.s.visible = true;
  }
  function randomGlyph(R) {
    if (R.w.mode === 'color') return R.w.colors[Math.floor(Math.random() * R.w.colors.length)];
    return R.w.alphabet[Math.floor(Math.random() * R.w.alphabet.length)];
  }
  // every racer's next letter is always on at least two tablets; the rest are other letters from their alphabets
  function dealTabs(all = false) {
    const needs = lhNeeds(); if (!needs.length) return;
    // never turn a tablet into a needed letter right where a kid is standing: they have to go and find it
    const racerKids = LH.racers.map((R) => kids.find((kk) => kk.player === R.p.i)).filter(Boolean);
    const nearKid = (T) => racerKids.some((k) => Math.hypot(k.holder.position.x - T.home.x, k.holder.position.z - T.home.z) < 3.2);
    const free = () => LH.tabs.filter((T) => T.cool <= 0 && !needs.some((n) => n.g === T.glyph) && !nearKid(T));
    for (const n of needs) {
      let have = LH.tabs.filter((T) => T.cool <= 0 && T.glyph === n.g).length;
      while (have < 2) { const f = free(); if (!f.length) break; setTab(f[Math.floor(Math.random() * f.length)], n.g, n.c); have++; }
    }
    if (all) for (const T of free()) { const n = needs[Math.floor(Math.random() * needs.length)]; let gl = randomGlyph(n.R), guard = 0; while (needs.some((q) => q.g === gl) && guard++ < 20) gl = randomGlyph(n.R); setTab(T, gl, n.c); }
  }
  function lhRender(R) {
    const w = R.w;
    if (R.done) { R.el.innerHTML = `⭐ ${R.ks.name} ${R.ks.she ? 'סיימה' : 'סיים'}! ⭐<small>מחכים לחברים</small>`; return; }
    const slots = w.letters.map((L, i) => {
      const cls = i < R.idx ? 'got' : i === R.idx ? 'next' : '';
      const inner = w.mode === 'color' ? `<i style="width:3vh;height:3vh;border-radius:50%;background:${i < R.idx ? '#fff' : L}"></i>` : (i < R.idx ? L : '');
      return `<span class="${cls}">${inner}</span>`;
    }).join('');
    const hint = w.mode === 'color' ? `מצאי 3 אבנים בצבע ${w.word}` : w.rtl ? 'אספו את האותיות של המילה' : 'אספו את האותיות לפי הסדר · Collect the letters';
    R.el.innerHTML = `<span class="e">${w.emoji}</span><div class="w" dir="${w.rtl ? 'rtl' : 'ltr'}">${slots}</div><small>${hint} · ${R.words}/${R.need}</small>`;
  }
  function lhNewWord(R) {
    const lvl = R.ks.learner.levels[R.ks.kid === 'gal' ? 'english' : 'reading'] || 2;
    R.w = letterWord(R.ks.kid, lvl, R.used); R.used.push(R.w.word); R.idx = 0; lhRender(R);
    if (R.w.speak && 'speechSynthesis' in window && !silent()) { try { const u = new SpeechSynthesisUtterance(R.w.speak); u.lang = 'he-IL'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) { /* no speech */ } }
  }
  function startLetters() {
    if (LH.active || !quest) return;
    LH.active = true; LH.t = 0; sfx.call(); updateGoal();
    say('g_letters');
    LH.racers = players.filter((p) => p.ks && isActive(p.i)).map((p) => {
      const el = document.createElement('div'); el.className = 'lhbanner'; el.style.setProperty('--c', p.ctrl.color); el.style[p.ctrl.side] = '2.4vw';
      document.body.appendChild(el);
      const R = { p, ks: p.ks, el, idx: 0, words: 0, need: LH.need[p.ks.kid] || 3, used: [], done: false }; lhNewWord(R); return R;
    });
    if (!LH.tabs.length) {
      for (let i = 0; i < 12; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, color: '#b9ae9a' }));
        sp.scale.set(1.05, 1.23, 1); scene.add(sp);
        const T = { s: sp, home: new THREE.Vector3(), glyph: '', isColor: false, cool: 0, ph: Math.random() * 6 };
        LH.tabs.push(T); placeTab(T);
      }
    }
    LH.tabs.forEach((T) => { T.s.visible = true; T.cool = 0; });
    dealTabs(true);
  }
  function endLetters() {
    LH.active = false;
    LH.racers.forEach((R) => R.el.remove()); LH.racers = [];
    LH.tabs.forEach((T) => { T.s.visible = false; });
    sfx.party(); showToast('🛕 המקדש התעורר!<small>הדרך לטירה פתוחה</small>', 4200);
    kids.filter((k) => k.player >= 0 && isActive(k.player)).forEach((k) => onCheer && onCheer(k));
    say('g_awake'); setStep(3); persist(); updateCards();
  }
  function updateLetters(dt, t) {
    LH.t += dt;
    for (const T of LH.tabs) {
      if (T.cool > 0) {
        T.cool -= dt; T.s.position.y += dt * 3; T.s.material.opacity = Math.max(0, T.cool / 1.2);
        if (T.cool <= 0) { placeTab(T); T.s.material.opacity = 1; dealTabs(); if (!lhNeeds().some((n) => n.g === T.glyph)) { const n = lhNeeds()[0]; if (n) setTab(T, randomGlyph(n.R), n.c); } }
        continue;
      }
      T.s.position.y = T.home.y + Math.sin(t * 1.8 + T.ph) * 0.15;
    }
    for (const R of LH.racers) {
      if (R.done) continue;
      const k = kids.find((kk) => kk.player === R.p.i); if (!k) continue;
      const p = k.holder.position;
      for (const T of LH.tabs) {
        if (T.cool > 0 || !T.s.visible) continue;
        if (Math.hypot(p.x - T.home.x, p.z - T.home.z) > 0.95) continue;
        if (T.glyph === R.w.letters[R.idx]) {
          sfx.catch(); burst(T.s.position.clone(), R.p.ctrl.color); input.rumble(R.p.i, 0.35, 100);
          T.cool = 1.2; R.idx++;
          R.el.classList.add('pop'); setTimeout(() => R.el.classList.remove('pop'), 220);
          if (R.idx >= R.w.letters.length) {
            R.words++; R.ks.shells += 3; updateCards(); bump(R.p); sfx.right();
            R.ks.learner.record(R.ks.kid === 'gal' ? 'english' : 'reading', true);
            if (R.words >= R.need) { R.done = true; lhRender(R); const kk = kids.find((q) => q.player === R.p.i); onCheer && onCheer(kk); if (LH.racers.some((o) => !o.done)) say('g_wait'); }
            else setTimeout(() => { if (LH.active) { lhNewWord(R); dealTabs(); } }, 900);
          } else lhRender(R);
          dealTabs();
        } else if (!T.bumped || T.bumped < t) {
          T.bumped = t + 1.0; sfx.boop(); input.rumble(R.p.i, 0.15, 50);
        }
        break;
      }
    }
    if (LH.racers.length && LH.racers.every((R) => R.done)) endLetters();
  }

  // ---------- quest triggers by place ----------
  const near = (k, P, r) => Math.hypot(k.holder.position.x - P.x, k.holder.position.z - P.z) < r;
  const cool = {};
  let storyQuiet = () => false;
  function questTriggers(dt) {
    const act = kids.filter((k) => k.player >= 0 && isActive(k.player));
    if (!act.length) return;
    // while the chapter story runs, its own characters do the talking on the beach
    const quiet = storyQuiet();
    if (!Q.heard.n_start && !quiet) say('n_start', { once: true });
    for (const k of act) {
      if (!quiet && near(k, turtleSpot, 9)) say('t_hello', { once: true });
      if (!quiet && near(k, elephantSpot, 4.5)) {
        say('e_hello', { once: true });
        if (Q.step === 0 && !(cool.el > 0)) { say('e_lanterns'); cool.el = 45; }
      }
      if (quest) {
        if (Q.step === 1 && near(k, quest.temple, quest.temple.r)) { setStep(2); say('g_hello'); showToast('🛕 הגעתם למקדש העתיק!<small>העירו אותו עם אבני האותיות</small>', 3600); setTimeout(startLetters, 6500); }
        if (Q.step === 3 && near(k, quest.castle, quest.castle.r)) { setStep(4); sfx.party(); say('c_hello'); say('c_build'); showToast('🏰 ברוכים הבאים לטירה שלכם!', 4200); act.forEach((kk) => onCheer && onCheer(kk)); }
      }
    }
    for (const c in cool) cool[c] -= dt;
  }

  // ---------- per-frame ----------
  const v = new THREE.Vector3();
  return {
    toast: (h, ms) => showToast(h, ms),
    busy: (k) => { const p = players[k.player]; return !!(p && p.quiz); },
    // returns true if the X press was used to open a station
    interact(k) {
      const p = players[k.player]; if (!p || p.quiz) return false;
      const st = nearestStation(k); if (!st) return false;
      if (st.kind === 'custom') { st.act(k); return true; }
      if (st.kind === 'turtle') { startJellyGame(); return true; }
      if (st.kind === 'temple') { startLetters(); return true; }
      if (st.kind === 'shrine') {
        Q.shrines.push(st.idx); p.ks.shells += 2; updateCards(); bump(p); sfx.light(); burst(new THREE.Vector3(st.pos.x, heightAt(st.pos.x, st.pos.z) + 1.6, st.pos.z), '#ffd36b');
        showToast('🌺 השארתם פרח לבית הרוחות<small>+2 צדפים</small>', 2600); say('n_shrine', { once: true }); persist();
        quest.onShrine && quest.onShrine(st.idx); return true;
      }
      if (st.kind === 'build') { if (building) building.enter(p.i, p.ctrl.side, p.ctrl.color); return true; }
      openQuiz(p, st); return true;
    },
    reset() { localStorage.removeItem(SAVE_KEY); location.reload(); },
    swapped() { updateCards(); },
    // other systems (vehicles, races) add their own X-prompts: pos may be a live Vector3 that moves
    addStation(st) { stations.push({ kind: 'custom', ...st }); },
    // open a question panel for a place in the world (the market, the monkey...): st = { topics, thanks, onDone }
    quizFor(k, st) { const p = players[k.player]; if (!p || p.quiz) return false; openQuiz(p, { kind: 'place', r: 3, ...st }); return true; },
    sayLine(html, ms) { showToast(html, ms); },
    kidShells: (id) => (kidState[`kid-${id}`] ? kidState[`kid-${id}`].shells : 0),
    kidSpend: (id, n) => { const ks = kidState[`kid-${id}`]; if (!ks) return; ks.shells = Math.max(0, ks.shells - n); updateCards(); persist(); },
    kidLevel: (i, topic) => { const p = players[i]; return p && p.ks ? (p.ks.learner.levels[topic] || 2) : 2; },
    kidRecord: (i, topic, ok) => { const p = players[i]; if (p && p.ks) { p.ks.learner.record(topic, ok); persist(); } },
    step: () => Q.step,
    debugStep(n) { setStep(n, true); },
    debugLetters() { startLetters(); },
    debugNextTablet(i = 0) { const R = LH.racers[i]; if (!R || R.done) return null; const T = LH.tabs.find((q) => q.cool <= 0 && q.glyph === R.w.letters[R.idx]); return T ? { x: T.home.x, z: T.home.z, g: T.glyph } : null; },
    shrineDone: (i) => Q.shrines.includes(i),
    setBuilding(b) { building = b; },
    setStoryQuiet(f) { storyQuiet = f; },
    setGoalOverride(f) { goalOverride = f; updateGoal(); setInterval(updateGoal, 1000); },
    setMuted(m) { if (sayAudio) sayAudio.muted = m || document.hidden; if (actx) (m || document.hidden ? actx.suspend() : actx.resume()).catch(() => {}); },
    shells: (i) => { const p = players[i]; return p && p.ks ? p.ks.shells : 0; },
    spend(i, n) { const p = players[i]; if (!p || !p.ks) return; p.ks.shells = Math.max(0, p.ks.shells - n); updateCards(); persist(); },
    addShells(i, n) { const p = players[i]; if (!p || !p.ks) return; p.ks.shells += n; updateCards(); bump(p); persist(); },
    toast: (h, ms) => showToast(h, ms),
    sfx,
    say,
    // where to go next, for the map
    objective(from) {
      if (!quest) return null;
      const text = goalText();
      if (Q.step === 0) {
        const un = lanterns.filter((l) => !l.lit);
        if (!un.length || lanterns.filter((l) => l.lit).length >= GATE_NEED) return { ...quest.gate, text };
        let best = un[0], bd = Infinity; for (const l of un) { const d = from ? Math.hypot(l.x - from.x, l.z - from.z) : 0; if (d < bd) { bd = d; best = l; } }
        return { x: best.x, z: best.z, text };
      }
      if (Q.step === 1 || Q.step === 2) return { x: quest.templeDoor.x, z: quest.templeDoor.z, text };
      if (Q.step === 3) return { x: quest.castle.x, z: quest.castle.z, text };
      return { x: quest.buildSpot.x, z: quest.buildSpot.z, text };
    },
    pois() {
      const out = lanterns.map((l) => ({ x: l.x, z: l.z, icon: '🏮', dim: !l.lit, size: 8 }));
      out.push({ x: turtleSpot.x, z: turtleSpot.z - 4, icon: '🐢', size: 12 }, { x: elephantSpot.x, z: elephantSpot.z, icon: '🐘', size: 11 });
      if (quest) {
        out.push({ ...quest.gate, icon: '⛩️', dim: Q.step < 1, size: 12 });
        (quest.shrines || []).forEach((sh, i) => out.push({ x: sh.x, z: sh.z, icon: '🌺', dim: !Q.shrines.includes(i), size: 8 }));
        out.push({ x: quest.templeDoor.x, z: quest.templeDoor.z + 8, icon: '🛕', dim: Q.step < 3, size: 15 });
        out.push({ x: quest.castle.x, z: quest.castle.z + 6, icon: '🏰', size: 17 });
        (quest.extraPois || []).forEach((e) => out.push(e));
      }
      return out;
    },
    update(dt, t) {
      if (LH.active) updateLetters(dt, t);
      questTriggers(dt);
      if (JG.active) updateJellyGame(dt, t);
      else for (let i = JG.sparks.length - 1; i >= 0; i--) { const sp = JG.sparks[i]; sp.life -= dt; sp.m.position.addScaledVector(sp.v, dt); sp.m.material.opacity = Math.max(0, sp.life); if (sp.life <= 0) { scene.remove(sp.m); JG.sparks.splice(i, 1); } }
      // cards follow whichever kid each controller plays (kids load asynchronously)
      if (players.some((pl) => ((pl.ks && isActive(pl.i)) ? pl.ks.kid : '') !== (pl.card.dataset.kid || ''))) updateCards();
      // shells spin, bob and get collected by touch
      for (const sh of shells) {
        if (sh.taken) { sh.respawn -= dt; if (sh.respawn <= 0) placeShell(sh); continue; }
        sh.mesh.rotation.y += dt * 2.2; sh.mesh.position.y = sh.home.y + Math.sin(t * 2.5 + sh.phase) * 0.12;
        for (const k of kids) {
          if (k.player < 0) continue;
          const p = k.holder.position;
          if (Math.hypot(p.x - sh.home.x, p.z - sh.home.z) < 0.9) {
            sh.taken = true; sh.mesh.visible = false; sh.respawn = 35 + Math.random() * 20;
            const pl = players[k.player]; kidState[k.name].shells++; updateCards(); bump(pl); sfx.shell(); persist();
            break;
          }
        }
      }
      // lanterns fade in when lit, and the unlit ones breathe softly to invite the kids
      for (const l of lanterns) {
        if (l.lit) { l.glow = Math.min(1, (l.glow ?? 1) + dt * 0.8); setLantern(l, l.glow); }
        else setLantern(l, 0.05 + 0.05 * (0.5 + 0.5 * Math.sin(t * 2 + l.x)));
      }
      // quiz input and prompts
      players.forEach((p, i) => {
        const s = input.players[i];
        const k = kids.find((kk) => kk.player === i);
        if (p.quiz) {
          const z = p.quiz;
          if (z.lock > 0) { z.lock -= dt; if (z.lock <= 0 && z.after) { const f = z.after; z.after = null; f(); } }
          else if (s) { BTN.forEach((b, bi) => { if (s[b.key + 'Pressed']) answer(p, bi); }); if (s.startPressed) { z.el.remove(); p.quiz = null; } }
          promptEls[i].style.display = 'none';
          return;
        }
        const st = k && !k.vehicle && isActive(i) && nearestStation(k);
        const el = promptEls[i];
        if (st) {
          v.copy(k.holder.position); v.y += 1.9;
          // with a split screen each player's prompt sits on their own half
          const sp = screenOf ? screenOf(i, v) : (v.project(camera), { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight });
          el.style.display = 'block';
          el.style.left = `${sp.x}px`; el.style.top = `${sp.y}px`;
          el.innerHTML = `<b>X</b>${typeof st.label === "function" ? st.label(k) : st.label}`;
        } else el.style.display = 'none';
      });
    },
  };
}
