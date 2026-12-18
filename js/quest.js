// The quest engine: the family's shared bag of items, conversations with the characters of the island, story flags and
// chapters, all saved. Quests themselves are data (see quests.js): a character says lines, offers choices, gives and
// takes items, opens puzzles, and sets flags that open the next part of the world.
const SAVE = 'magic-bay-quest';
const CSS = `
  .bag { position: fixed; left: 50%; top: 2.2vh; transform: translateX(-50%) translateY(-1vh); display: flex; gap: .8vh; padding: .7vh 1.4vh; border-radius: 3vh;
    background: rgba(30, 18, 40, .5); backdrop-filter: blur(8px); z-index: 6; opacity: 0; transition: opacity .3s, transform .3s; pointer-events: none; direction: rtl; margin-top: 7vh; }
  .bag.on { opacity: 1; transform: translateX(-50%); }
  .bag i { font-style: normal; font-size: 4vh; line-height: 1; filter: drop-shadow(0 .3vh .4vh rgba(0,0,0,.35)); }
  .bag i.new { animation: bagpop .7s; } @keyframes bagpop { 40% { transform: scale(1.6) rotate(-10deg); } }
  body.talking .mmap, body.talking #mute, body.talking .homebtn { opacity: 0; pointer-events: none; transition: opacity .25s; }
  .talk { position: fixed; left: 50%; bottom: 4vh; transform: translate(-50%, 3vh); width: min(92vw, 118vh); z-index: 9; opacity: 0; transition: opacity .25s, transform .25s; direction: rtl;
    display: grid; grid-template-columns: 15vh 1fr; gap: 2.4vh; align-items: center; padding: 2.4vh 3vh; border-radius: 3vh; background: #fffaf0; box-shadow: 0 2vh 6vh rgba(40, 20, 50, .45);
    border: .6vh solid var(--c, #5b8def); font-family: Rubik, Arial, sans-serif; }
  .talk.on { opacity: 1; transform: translate(-50%, 0); }
  .talk .face { width: 15vh; height: 15vh; border-radius: 50%; display: grid; place-items: center; font-size: 10vh; background: radial-gradient(#fff, #f3e3c3); overflow: hidden; }
  .talk .face img { width: 100%; height: 100%; object-fit: cover; }
  .talk b.n { display: block; font: 800 3vh Rubik, Arial; color: var(--c, #5b8def); margin-bottom: .6vh; }
  .talk .t { font: 500 3.4vh/1.35 Rubik, Arial; color: #2b2233; }
  .talk .ch { display: flex; flex-wrap: wrap; gap: 1.2vh; margin-top: 1.6vh; }
  .talk .ch div { display: flex; align-items: center; gap: 1vh; padding: 1vh 1.8vh 1vh 1.2vh; border-radius: 2vh; background: #fff; border: .3vh solid #e7dcc8; font: 600 2.8vh Rubik, Arial; cursor: pointer; }
  .talk .ch div b, .talk .next b { display: inline-grid; place-items: center; width: 4vh; height: 4vh; border-radius: 50%; color: #fff; font: 800 2.2vh Arial; }
  .talk .next { position: absolute; left: 2.4vh; bottom: 1.6vh; font: 600 2.2vh Rubik, Arial; color: #8a7a93; display: flex; align-items: center; gap: .8vh; }
  .journal { position: fixed; inset: 8vh 10vw; z-index: 10; border-radius: 3vh; background: #fffaf0; padding: 4vh 5vh; direction: rtl; font-family: Rubik, Arial; display: none; overflow: auto; box-shadow: 0 2vh 8vh rgba(0,0,0,.5); }
  .journal.on { display: block; }
  .journal h2 { margin: 0 0 2vh; font: 800 4.4vh Rubik; color: #6b3fa0; }
  .journal h3 { margin: 2.6vh 0 1vh; font: 700 2.8vh Rubik; color: #2a8797; }
  .journal li { font: 500 2.7vh/1.5 Rubik; color: #2b2233; } .journal li.done { color: #9a8fa3; text-decoration: line-through; }
  .journal .items { display: flex; flex-wrap: wrap; gap: 1.4vh; } .journal .items span { padding: .8vh 1.6vh; border-radius: 2vh; background: #fff; border: .3vh solid #e7dcc8; font: 600 2.6vh Rubik; }
`;
const BTN = { a: ['A', '#2fb24a'], b: ['B', '#e5534b'], x: ['X', '#4a8cf0'], y: ['Y', '#e8b52c'] };
const ORDER = ['a', 'x', 'b', 'y'];

export function initQuest(o) {
  const { game, input, kids, isJoined, color } = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const S = Object.assign({ chapter: 0, flags: {}, items: [], used: [], log: [] }, JSON.parse(localStorage.getItem(SAVE) || '{}'));
  const persist = () => localStorage.setItem(SAVE, JSON.stringify(S));
  const ITEMS = {}, NPCS = [], QUESTS = [];

  // ---------- the bag ----------
  const bagEl = document.createElement('div'); bagEl.className = 'bag'; document.body.appendChild(bagEl);
  function drawBag(fresh) {
    bagEl.innerHTML = S.items.map((id) => `<i class="${id === fresh ? 'new' : ''}" title="${ITEMS[id] ? ITEMS[id].name : id}">${ITEMS[id] ? ITEMS[id].icon : '❔'}</i>`).join('');
    bagEl.classList.toggle('on', S.items.length > 0);
  }
  const has = (id) => S.items.includes(id);
  function give(id, { quiet } = {}) {
    if (has(id)) return; S.items.push(id); persist(); drawBag(id);
    const it = ITEMS[id] || { icon: '❔', name: id };
    if (!quiet) { game.toast(`${it.icon} קיבלתם: <b>${it.name}</b>`, 2800); game.sfx.catch && game.sfx.catch(); }
  }
  function take(id) { const i = S.items.indexOf(id); if (i < 0) return false; S.items.splice(i, 1); S.used.push(id); persist(); drawBag(); return true; }
  const flag = (f) => !!S.flags[f];
  function set(f, v = true) { S.flags[f] = v; persist(); QUESTS.forEach((q) => q.onFlag && q.onFlag(f)); }

  // ---------- conversations ----------
  // a script is a list of steps: { who, text, voice } | { choices: [{ text, go }] } | { give } | { take } | { set } |
  // { quiz: {...} } | { run: (ctx) => {} } | { goto: label } | { label } | { end: true }
  const talkEl = document.createElement('div'); talkEl.className = 'talk'; document.body.appendChild(talkEl);
  const T = { on: false, k: null, steps: null, i: 0, lock: 0, voice: null, npc: null };
  const silent = () => localStorage.getItem('magic-bay-muted') === '1' || document.hidden;
  function speaker(who) {
    if (who === 'kid') { const k = T.k; return { name: k.name === 'kid-gal' ? 'גל' : k.name === 'kid-or' ? 'אור' : 'שי', face: `assets/face-${k.name.slice(4)}.jpg` }; }
    return (T.npc && T.npc.who === who) ? T.npc : NPCS.find((n) => n.who === who) || { name: who, icon: '💬' };
  }
  function show() {
    const s = T.steps[T.i]; const sp = speaker(s.who || (T.npc && T.npc.who));
    const face = sp.face ? `<img src="${sp.face}" alt="">` : sp.icon || '💬';
    const text = typeof s.text === 'function' ? s.text(ctx()) : s.text;
    let foot = '';
    if (s.choices) foot = `<div class="ch">${s.choices.filter((c) => !c.if || c.if(ctx())).map((c, j) => `<div data-j="${j}"><b style="background:${BTN[ORDER[j]][1]}">${BTN[ORDER[j]][0]}</b>${c.text}</div>`).join('')}</div>`;
    talkEl.style.setProperty('--c', sp.color || color(T.k.player));
    talkEl.innerHTML = `<div class="face">${face}</div><div><b class="n">${sp.name}</b><div class="t">${text || ''}</div>${foot}</div>${s.choices ? '' : `<div class="next"><b style="background:${BTN.a[1]}">A</b>המשך</div>`}`;
    talkEl.classList.add('on'); T.lockUntil = performance.now() + 350;
    if (T.voice) { T.voice.pause(); T.voice = null; }
    if (s.voice && !silent()) { try { T.voice = new Audio(`assets/voice/${s.voice}.mp3`); T.voice.play().catch(() => {}); } catch (e) {} }
  }
  const ctx = () => ({ k: T.k, kid: T.k.name.slice(4), has, give, take, flag, set, game, quest: api, npc: T.npc });
  function run() {
    // carry out action steps until a line or a choice needs the players
    while (T.on && T.i < T.steps.length) {
      const s = T.steps[T.i];
      if (s.text || s.choices) { show(); return; }
      T.i++;
      if (s.give) give(s.give);
      if (s.take) take(s.take);
      if (s.set) set(s.set);
      if (s.shells) game.spend(T.k.player, -s.shells);
      if (s.goto) { T.i = T.steps.findIndex((x) => x.label === s.goto) + 1; }
      if (s.run) s.run(ctx());
      if (s.end) break;
      // a puzzle panel; its onDone runs only when the kid solves it
      if (s.quiz) { const q = s.quiz, k = T.k, npc = T.npc; close(); game.quizFor(k, { ...q, onDone: (kk) => q.onDone && q.onDone(ctx0(kk || k, npc)) }); return; }
      if (s.then) { const f = s.then; close(); f(ctx()); return; }
    }
    close();
  }
  function close() { T.on = false; talkEl.classList.remove('on'); if (T.voice) { T.voice.pause(); T.voice = null; } document.body.classList.remove('talking'); }
  function talk(k, npc, steps) {
    if (T.on) return false;
    Object.assign(T, { on: true, k, npc, steps: typeof steps === 'function' ? steps(ctx0(k, npc)) : steps, i: 0 });
    document.body.classList.add('talking');
    run(); return true;
  }
  const ctx0 = (k, npc) => ({ k, kid: k.name.slice(4), has, give, take, flag, set, game, quest: api, npc });
  function choose(j) {
    const s = T.steps[T.i]; const opts = s.choices.filter((c) => !c.if || c.if(ctx())); const c = opts[j]; if (!c) return;
    if (c.go) T.i = T.steps.findIndex((x) => x.label === c.go) + 1; else T.i++;
    if (c.run) c.run(ctx());
    run();
  }
  talkEl.addEventListener('click', (e) => {
    if (!T.on || performance.now() < (T.lockUntil || 0)) return; e.stopPropagation();
    const c = e.target.closest('[data-j]'); const s = T.steps[T.i];
    if (s.choices) { if (c) choose(+c.dataset.j); } else { T.i++; run(); }
  });

  // ---------- characters in the world ----------
  // npc = { who, name, icon|face, color, pos (Vector3 or {x,z}), r, talk(ctx) -> steps, label(ctx), ok(ctx), model }
  function addNPC(npc) {
    NPCS.push(npc);
    game.addStation({
      pos: npc.pos, r: npc.r || 3.2, priority: !!npc.priority,
      ok: (k) => !T.on && (!npc.ok || npc.ok(ctx0(k, npc))),
      label: (k) => (typeof npc.label === 'function' ? npc.label(ctx0(k, npc)) : npc.label) || `💬 לדבר עם ${npc.name}`,
      act: (k) => talk(k, npc, npc.talk),
    });
    return npc;
  }

  // ---------- the journal (what we are looking for, and what we carry) ----------
  const jEl = document.createElement('div'); jEl.className = 'journal'; document.body.appendChild(jEl);
  function journal(on = !jEl.classList.contains('on')) {
    if (on) {
      const open = QUESTS.filter((q) => q.visible ? q.visible(api) : true);
      jEl.innerHTML = `<h2>📖 יומן ההרפתקה</h2>${open.map((q) => `<h3>${q.title}</h3><ul>${q.goals(api).map((g) => `<li class="${g.done ? 'done' : ''}">${g.text}</li>`).join('')}</ul>`).join('')}
        <h3>🎒 בתיק</h3><div class="items">${S.items.map((id) => `<span>${ITEMS[id].icon} ${ITEMS[id].name}</span>`).join('') || '<span>עדיין ריק</span>'}</div>`;
    }
    jEl.classList.toggle('on', on);
  }

  // ---------- each frame: the conversation listens to the player who opened it ----------
  function update(dt) {
    if (!T.on) return;
    if (performance.now() < (T.lockUntil || 0)) return;
    const s = T.steps[T.i]; const pl = input.players[T.k.player]; if (!pl) return;
    if (s.choices) { ORDER.forEach((b, j) => { if (pl[b + 'Pressed']) choose(j); }); }
    else if (pl.aPressed || pl.xPressed) { T.i++; run(); }
    if (pl.bPressed && !s.choices) close();
  }

  const api = {
    S, ITEMS, NPCS, QUESTS, has, give, take, flag, set, talk, addNPC, journal, update, drawBag,
    item(id, icon, name) { ITEMS[id] = { icon, name }; },
    quest(q) { QUESTS.push(q); return q; },
    busy: (k) => T.on && T.k === k,
    talking: () => T.on,
    chapter: () => S.chapter,
    setChapter(n) { S.chapter = n; persist(); },
  };
  drawBag();
  return api;
}
