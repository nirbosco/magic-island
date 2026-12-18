// Shared tools for the story chapters (3 onward): sprites and name tags, models scaled to size, animated characters,
// pickups that float until a kid walks over them, mini-game overlays driven by controller or keyboard, multiple-choice
// question steps for the quest engine, and the goal line with Dad's three-level hints.
import * as THREE from 'three';

const CSS = `
  .mg .row { display: flex; gap: 1.6vh; justify-content: center; margin: 1vh 0 2vh; flex-wrap: wrap; }
  .mg .card { width: 13vh; height: 15vh; border-radius: 2vh; background: #fff; border: .5vh solid #ddd; display: grid; place-items: center; font-size: 7vh; position: relative; cursor: pointer; transition: transform .2s, opacity .3s; }
  .mg .card small { position: absolute; bottom: .4vh; left: 0; right: 0; font: 700 2.4vh Rubik; color: #3a2e44; }
  .mg .card.sel { border-color: #ffb020; transform: translateY(-1.4vh); box-shadow: 0 1vh 2vh rgba(0,0,0,.2); }
  .mg .card.gone { opacity: .25; pointer-events: none; } .mg .shake { animation: shk .35s; }
  @keyframes shk { 25% { transform: translateX(-1.2vh); } 75% { transform: translateX(1.2vh); } }
  .mg .big { font: 800 4.4vh Rubik; color: #3a2e44; margin: 1vh 0; } .mg .msg { min-height: 3.6vh; }
  .mg svg { display: block; margin: 0 auto 1vh; border-radius: 2vh; max-width: 80vw; height: auto; }
  .mg .bar { height: 2.4vh; border-radius: 2vh; background: #eee; overflow: hidden; margin: 1.4vh auto; width: 60vh; } .mg .bar i { display: block; height: 100%; background: var(--c); transition: width .2s; }
`;

export function storyKit(o) {
  const { scene, quest: Q, game, input, kids, joined, heightAt, gltf, play, rumble } = o;
  if (!document.getElementById('storykit-css')) { const st = document.createElement('style'); st.id = 'storykit-css'; st.textContent = CSS; document.head.appendChild(st); }
  const F = (f) => Q.flag(f);
  const active = () => kids.filter((k) => k.player >= 0 && joined[k.player]);
  const kidOf = (k) => k.name.slice(4);
  const kidName = (k) => ({ gal: 'גל', or: 'אור', shai: 'שי' })[kidOf(k)];
  const kb = () => input.mode === 'kbm';
  const btn = (b) => (kb() ? { a: 'רווח', b: 'Q', x: 'E', y: 'R' }[b] : b.toUpperCase());
  const sw = () => (kb() ? 'Tab' : 'LB או RB'), bagKey = () => (kb() ? 'I' : 'LT');
  const anims = [];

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
  function nameTag(text, color, w = 2.2) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.font = '700 84px Rubik, Arial, "Apple Color Emoji"'; const tw = Math.min(500, g.measureText(text).width + 90);
    g.fillStyle = 'rgba(255,250,240,.95)'; g.beginPath(); g.roundRect((512 - tw) / 2, 18, tw, 124, 62); g.fill();
    g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#2b2233'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(text, 256, 84);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
    sp.material.opacity = 0.92; sp.scale.set(w, w * 0.31, 1); sp.renderOrder = 5; return sp;
  }
  // a street sign: Hebrew on top, English below
  function sign(he, en, color = '#2a6f97') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 220; const g = c.getContext('2d');
    g.fillStyle = color; g.beginPath(); g.roundRect(6, 6, 500, 208, 30); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '800 78px Rubik, Arial, "Apple Color Emoji"'; g.fillText(he, 256, 82);
    g.direction = 'ltr'; g.font = '700 46px Rubik, Arial'; g.fillText(en, 256, 165);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.03), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.6, side: THREE.DoubleSide }));
    return m;
  }
  const cache = {};
  // Meshy models come with shiny, glowing materials that blow out under the bloom: calm them down
  const tame = (h, dim = 1) => h.traverse((m) => { if (!m.isMesh || !m.material) return; const M = m.material = m.material.clone(); if (M.emissive) M.emissive.setScalar(0); M.envMapIntensity = 0.45; M.metalness = 0; M.roughness = Math.max(M.roughness ?? 0.8, 0.78); if (dim !== 1 && M.color) M.color.multiplyScalar(dim); });
  function loadModel(file, size, by = 'height', dim = 1) {
    cache[file] = cache[file] || new Promise((res) => gltf.load(`assets/models/${file}.glb`, (g) => res(g), undefined, () => res(null)));
    return cache[file].then((g) => {
      if (!g) return null;
      const m = g.scene.clone(true); m.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } }); tame(m, dim);
      const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3());
      const k = size / (by === 'height' ? s.y : Math.max(s.x, s.z)); m.scale.setScalar(k);
      const c = b.getCenter(new THREE.Vector3()); m.position.set(-c.x * k, -b.min.y * k, -c.z * k);
      const grp = new THREE.Group(); grp.add(m); grp.userData.file = file; return grp;
    });
  }
  // a rigged character with named clips: { idle, walk, wave, talk, ... } picked by name fragments
  function actor(file, keys, { size = null } = {}) {
    const A = { root: null, mixer: null, clips: {}, cur: null, g: new THREE.Group(), ready: false };
    scene.add(A.g);
    gltf.load(`assets/models/${file}.glb`, (g) => {
      const root = g.scene; root.traverse((x) => { if (x.isMesh || x.isSkinnedMesh) { x.castShadow = true; x.frustumCulled = false; } }); tame(root);
      if (size) { const b = new THREE.Box3().setFromObject(root); root.scale.setScalar(size / b.getSize(new THREE.Vector3()).y); }
      A.g.add(root); A.root = root; A.mixer = new THREE.AnimationMixer(root);
      g.animations.forEach((c) => {
        const n = c.name.toLowerCase(); const hit = keys.find(([k]) => n.includes(k)); if (!hit) return;
        if (!hit[2]) for (const tr of c.tracks) if (tr.name.endsWith('.position')) { const v = tr.values; for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } }
        A.clips[hit[1]] = A.mixer.clipAction(c);
      });
      A.ready = true; A.play('idle');
    });
    A.play = (k) => { const a = A.clips[k]; if (!a || A.cur === a) return; a.reset().fadeIn(0.3).play(); if (A.cur) A.cur.fadeOut(0.3); A.cur = a; };
    anims.push((dt) => { if (A.mixer) A.mixer.update(dt); });
    return A;
  }
  const faceTo = (obj, x, z, dt, rate = 3) => { const want = Math.atan2(x - obj.position.x, z - obj.position.z); let d = want - obj.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); obj.rotation.y += d * Math.min(1, dt * rate); };
  const nearest = (x, z) => active().map((k) => ({ k, d: Math.hypot(k.holder.position.x - x, k.holder.position.z - z) })).sort((a, b) => a.d - b.d)[0];
  const speaking = (name) => document.querySelector('.talk.on .n')?.textContent === name;

  const pickups = [];
  function pickup(id, x, z, { y = null, when = () => true, size = 0.9, onTake } = {}) {
    const g = new THREE.Group(); const sp = emojiSprite(Q.ITEMS[id].icon, size * 1.25); const h = halo('rgba(255,230,140,.9)', size * 1.8);
    h.material.opacity = 0.35; sp.renderOrder = 6; g.add(h, sp);
    g.position.set(x, (y ?? heightAt(x, z)) + 0.7, z); g.visible = false; scene.add(g);
    const P = { id, g, sp, when, onTake, y0: g.position.y }; pickups.push(P); return P;
  }

  let MG = null;
  function overlay(color, html) {
    const el = document.createElement('div'); el.className = 'mg'; el.style.setProperty('--c', color); el.innerHTML = `<div class="box">${html}</div>`;
    document.body.appendChild(el); document.body.classList.add('talking'); return el;
  }
  const closeMG = (el) => { el.remove(); document.body.classList.remove('talking'); MG = null; };
  const setMG = (m) => { MG = m; };
  function stepper(k, axis = 'x') {
    let held = 0;
    return (dt) => {
      const s = input.players[k.player]; if (!s) return 0;
      const v = axis === 'x' ? (s.left || s.move.x < -0.5 ? 1 : 0) - (s.right || s.move.x > 0.5 ? 1 : 0) : (s.up || s.move.y > 0.5 ? 1 : 0) - (s.down || s.move.y < -0.5 ? 1 : 0);
      if (!v) { held = 0; return 0; } held -= dt; if (held > 0) return 0; held = 0.22; return v;
    };
  }
  const pressed = (k, b) => { const s = input.players[k.player]; return !!(s && s[b + 'Pressed']); };
  let actx = null;
  function tone(f, d = 0.35, type = 'triangle') {
    if (localStorage.getItem('magic-bay-muted') === '1') return;
    try { actx = actx || new AudioContext(); const t = actx.currentTime, os = actx.createOscillator(), g = actx.createGain();
      os.type = type; os.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      os.connect(g).connect(actx.destination); os.start(t); os.stop(t + d + 0.05); } catch (e) { /* no audio */ }
  }
  // read a line aloud in Hebrew with the browser's voice (for Shai, who can't read yet)
  function speakHe(text) {
    if (localStorage.getItem('magic-bay-muted') === '1' || !('speechSynthesis' in window)) return;
    try { const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')); u.lang = 'he-IL'; u.rate = 0.95;
      const v = speechSynthesis.getVoices().find((vv) => vv.lang && vv.lang.startsWith('he')); if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* no voice */ }
  }
  // a run of multiple-choice questions inside a conversation; a wrong answer gets a gentle line and the same question again
  let qid = 0;
  function quiz(questions, { retry = 'כמעט! נסו שוב.' } = {}) {
    const id = `qz${qid++}`, out = [];
    questions.forEach((q, i) => {
      const L = `${id}_${i}`;
      out.push({ label: `${L}q` }, ...(q.speak ? [{ run: () => speakHe(q.text) }] : []), { who: q.who, text: q.text, voice: q.voice || null, choices: q.options.map((x) => ({ text: x, go: x === q.answer ? `${L}ok` : `${L}no` })) },
        { label: `${L}no` }, { who: q.who, text: q.retry || retry, voice: null }, { goto: `${L}q` }, { label: `${L}ok` });
      if (q.after) out.push(...q.after);
    });
    return out;
  }
  // the chapter's goal line and Dad's hints: steps = [{ when, goal, hints: [3] }]
  function goals(on, steps, DAD) {
    const now = () => steps.find((s) => s.when());
    const goal = () => { if (!on()) return null; const s = now(); return s ? (typeof s.goal === 'function' ? s.goal() : s.goal) : null; };
    const level = {};
    const hint = (k) => {
      if (!on() || Q.talking()) return false; const s = now(); if (!s) return false;
      const i = steps.indexOf(s); const l = level[i] = Math.min(2, (level[i] ?? -1) + 1);
      Q.talk(k, DAD, [{ who: 'dad', text: `📞 ${s.hints[l]}`, voice: null }]); return true;
    };
    // where the current step happens (steps may carry at: {x, z} or at(from) => {x, z})
    const target = (from) => { if (!on()) return null; const s = now(); if (!s || !s.at) return null; try { return typeof s.at === 'function' ? s.at(from) : s.at; } catch (e) { return null; } };
    return { goal, hint, now, target };
  }
  // flags that count up (how many pages found, etc.)
  const count = (f) => Q.S.flags[f] || 0;
  const bump = (f) => Q.set(f, count(f) + 1);

  function update(dt, t, mode) {
    anims.forEach((f) => f(dt, t));
    if (mode !== 'play') return;
    if (MG) { MG.tick(dt); return; }
    for (const P of pickups) {
      const vis = P.when(); P.g.visible = vis; if (!vis) continue;
      P.g.position.y = P.y0 + Math.sin(t * 2 + P.g.position.x) * 0.15; P.sp.material.rotation = Math.sin(t * 1.5) * 0.15;
      for (const k of active()) if (Math.hypot(k.holder.position.x - P.g.position.x, k.holder.position.z - P.g.position.z) < 1.6) {
        P.when = () => false; P.g.visible = false; Q.give(P.id); P.onTake && P.onTake(k); rumble(k.player, 0.2, 60); play(k, 'pickup', 0.15); break;
      }
    }
  }
  return { F, active, kidOf, kidName, kb, btn, sw, bagKey, anims, emojiSprite, halo, nameTag, sign, loadModel, actor, faceTo, nearest, speaking,
    pickup, pickups, speakHe, overlay, closeMG, setMG, mg: () => MG, stepper, pressed, tone, quiz, goals, count, bump, update };
}
