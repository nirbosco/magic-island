// Story films between chapters, the films gallery on the home screen, and background music by area.
const FILMS = [
  { n: 0, title: 'פתיחה' }, { n: 1, title: 'אמא והלגונה' }, { n: 2, title: 'סבא והנהר' }, { n: 3, title: 'נמל המנגו' },
  { n: 4, title: 'עמק המפלים' }, { n: 5, title: 'מדרגות האורז והמקדש' }, { n: 6, title: 'הדרקון המצונן' }, { n: 7, title: 'ליל אלף הפנסים' },
];
const TRACKS = { bay: 'bay', jungle: 'jungle', town: 'town', sea: 'sea', peak: 'peak', theme: 'theme' };
const SEEN_KEY = 'magic-bay-films';

const css = `
.film{position:fixed;inset:0;z-index:80;background:#000;display:none;align-items:center;justify-content:center}
.film.on{display:flex}
.film video{width:100%;height:100%;object-fit:contain;background:#000}
.film .skip{position:absolute;bottom:3.5vh;left:3vw;font:600 max(16px,2.2vh)/1 Rubik,system-ui;color:#fff;background:rgba(0,0,0,.45);padding:1.1vh 1.6vw;border-radius:99px;opacity:.85;direction:rtl}
.film .skip i{display:inline-grid;place-items:center;width:3vh;height:3vh;border-radius:50%;background:#5cb85c;color:#fff;font-style:normal;margin-inline-end:.6vw;font-weight:700}
.film .tap{position:absolute;inset:auto 0 45% 0;text-align:center;color:#fff;font:600 3vh Rubik,system-ui;display:none}
.film.needtap .tap{display:block}
.films{position:fixed;inset:0;z-index:79;background:radial-gradient(circle at 50% 30%,#1d3b55,#0b1622);display:none;flex-direction:column;align-items:center;justify-content:center;direction:rtl;color:#fff;font-family:Rubik,system-ui}
.films.on{display:flex}
.films h2{font:700 6vh Fredoka,Rubik,system-ui;margin:0 0 4vh;color:#ffd36b;text-shadow:0 .4vh 0 #8a5a12}
.films .grid{display:grid;grid-template-columns:repeat(4,22vw);gap:2.4vh 1.6vw}
.films .card{position:relative;height:15vh;border-radius:2vh;background:linear-gradient(160deg,#2c5e7d,#163247);border:.4vh solid transparent;display:flex;flex-direction:column;justify-content:flex-end;padding:1.6vh;box-sizing:border-box;cursor:pointer}
.films .card b{font-size:2.6vh}
.films .card small{font-size:1.9vh;opacity:.75}
.films .card.focus{border-color:#ffd36b;transform:scale(1.05);box-shadow:0 0 3vh rgba(255,211,107,.45)}
.films .card.lock{opacity:.4;cursor:default}
.films .card .num{position:absolute;top:1.2vh;right:1.6vh;font:700 4vh Fredoka,system-ui;opacity:.35}
.films .help{margin-top:4vh;font-size:2.4vh;opacity:.85}
.films .help i{display:inline-grid;place-items:center;width:3.2vh;height:3.2vh;border-radius:50%;font-style:normal;font-weight:700;margin:0 .4vw}
`;

export function initMedia({ input, quest, isMuted, zone, onBusy }) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const silent = () => isMuted() || document.hidden;
  const seen = new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'));
  const markSeen = (n) => { seen.add(n); localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); };

  // ---------------- the film player ----------------
  const box = document.createElement('div'); box.className = 'film';
  box.innerHTML = '<video playsinline preload="auto"></video><div class="tap">לחצו על המסך כדי להתחיל את הסרט</div><div class="skip"><i>A</i>לדלג</div>';
  document.body.appendChild(box);
  const video = box.querySelector('video');
  let playing = null, queue = [], galleryAfter = false, startedAt = 0;

  function play(n, { fromGallery = false } = {}) {
    if (playing !== null) { queue.push(n); return; }
    playing = n; galleryAfter = fromGallery; startedAt = performance.now();
    box.classList.add('on'); box.classList.remove('needtap'); onBusy(true);
    music.duck(true);
    video.src = `assets/video/ch${n}.mp4?v=3`; video.currentTime = 0; video.muted = silent();
    const p = video.play();
    // without a click on the page the browser may refuse sound; then the film plays silently (it has subtitles)
    if (p) p.catch(() => { video.muted = true; video.play().catch(() => box.classList.add('needtap')); });
  }
  function end() {
    if (playing === null) return;
    markSeen(playing); playing = null; video.pause(); video.removeAttribute('src'); video.load();
    box.classList.remove('on'); input.players.forEach((p) => { if (p) { p.aPressed = p.bPressed = p.xPressed = p.startPressed = false; } });
    if (queue.length) { play(queue.shift()); return; }
    music.duck(false);
    if (galleryAfter) gallery.show(); else onBusy(false);
  }
  video.addEventListener('ended', end);
  box.addEventListener('click', () => { if (box.classList.contains('needtap')) { box.classList.remove('needtap'); video.muted = silent(); video.play().catch(() => {}); } });

  // the story asks for a film when a chapter ends; it waits until nobody is talking
  let wanted = [];
  function chapterDone(n) { if (n >= 1 && n <= 7 && !seen.has(n)) wanted.push(n); }

  // ---------------- the gallery on the home screen ----------------
  const gal = document.createElement('div'); gal.className = 'films'; document.body.appendChild(gal);
  const unlocked = (n) => seen.has(n) || n === 0 || quest.chapter() > n || (n === 7 && quest.flag && quest.flag('game_done'));
  const gallery = {
    on: false, focus: 0, onClose: null,
    show() {
      this.on = true; gal.classList.add('on'); onBusy(true); this.render();
      input.players.forEach((p) => { if (p) { p.aPressed = p.bPressed = false; } });
    },
    hide() { this.on = false; gal.classList.remove('on'); onBusy(false); input.players.forEach((p) => { if (p) { p.aPressed = p.bPressed = false; } }); this.onClose && this.onClose(); },
    render() {
      gal.innerHTML = `<h2>🎬 הסרטים של האי</h2><div class="grid">${FILMS.map((f, i) => `<div class="card ${i === this.focus ? 'focus' : ''} ${unlocked(f.n) ? '' : 'lock'}" data-i="${i}"><span class="num">${f.n || '★'}</span><b>${unlocked(f.n) ? f.title : '🔒 עוד לא'}</b><small>${f.n ? 'פרק ' + f.n : 'הסרט הראשון'}</small></div>`).join('')}</div>
      <div class="help"><i style="background:#5cb85c">A</i> לצפות · <i style="background:#d9534f">B</i> חזרה · ⬅➡⬆⬇ לבחור</div>`;
    },
    update(dt) {
      for (const s of input.players) {
        if (!s || !s.connected) continue;
        const lr = (s.leftPressed ? 1 : 0) - (s.rightPressed ? 1 : 0) + (s.move.x < -0.6 && !this.lx ? 1 : 0) - (s.move.x > 0.6 && !this.lx ? 1 : 0);
        const ud = (s.downPressed ? 4 : 0) - (s.upPressed ? 4 : 0) + (s.move.y < -0.6 && !this.ly ? 4 : 0) - (s.move.y > 0.6 && !this.ly ? 4 : 0);
        this.lx = Math.abs(s.move.x) > 0.6; this.ly = Math.abs(s.move.y) > 0.6;
        const d = lr + ud;
        if (d) { this.focus = (this.focus + d + FILMS.length) % FILMS.length; this.render(); }
        if (s.aPressed && unlocked(FILMS[this.focus].n)) { this.on = false; gal.classList.remove('on'); play(FILMS[this.focus].n, { fromGallery: true }); return; }
        if (s.bPressed) { this.hide(); return; }
      }
    },
  };
  gal.addEventListener('click', (e) => {
    const c = e.target.closest('.card');
    if (!c) { gallery.hide(); return; }
    const i = +c.dataset.i; gallery.focus = i;
    if (unlocked(FILMS[i].n)) { gallery.on = false; gal.classList.remove('on'); play(FILMS[i].n, { fromGallery: true }); }
  });
  addEventListener('keydown', (e) => {
    if (playing !== null && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) { e.preventDefault(); end(); }
    else if (gallery.on && e.code === 'Escape') gallery.hide();
  });

  // ---------------- background music ----------------
  const music = (() => {
    const a = [new Audio(), new Audio()]; a.forEach((x) => { x.loop = true; x.volume = 0; x.preload = 'auto'; });
    let cur = 0, track = null, want = null, holdT = 0, duck = false, level = 0;
    const BASE = 0.3;
    function target() { if (silent()) return 0; if (duck) return 0; return document.body.classList.contains('talking') ? BASE * 0.35 : BASE; }
    function swap(name) {
      track = name; cur = 1 - cur;
      const x = a[cur]; x.src = `assets/music/${TRACKS[name]}.mp3`; x.volume = 0; x.currentTime = 0;
      // a track that is missing falls back to the bay's music rather than silence
      x.onerror = () => { if (TRACKS[name] !== 'bay') { x.onerror = null; x.src = 'assets/music/bay.mp3'; x.play().catch(() => {}); } };
      x.play().catch(() => {});
    }
    // the browser lets music start only after the first click or key press; try again then
    const kick = () => { a.forEach((x) => { if (x.src && x.paused && !silent()) x.play().catch(() => {}); }); };
    addEventListener('pointerdown', kick); addEventListener('keydown', kick);
    return {
      duck(on) { duck = on; },
      state: () => ({ track, want, vol: +a[cur].volume.toFixed(2), paused: a[cur].paused }),
      update(dt) {
        const z = zone();
        if (z !== want) { want = z; holdT = performance.now(); }
        // a new area takes over after a couple of seconds, so walking along a border does not flip tracks
        if (want && want !== track && (performance.now() - holdT > 2500 || track === null)) swap(want);
        const tv = target();
        level += (tv - level) * Math.min(1, dt * 1.5);
        const inc = a[cur], out = a[1 - cur];
        inc.volume = Math.max(0, Math.min(1, inc.volume + (level - inc.volume) * Math.min(1, dt * 0.8)));
        if (out.src) { out.volume = Math.max(0, out.volume - dt * 0.25); if (out.volume <= 0.001 && !out.paused) out.pause(); }
        if (silent()) a.forEach((x) => { x.volume = 0; });
        if (!silent() && inc.paused && inc.src && Math.random() < dt) inc.play().catch(() => {});
      },
    };
  })();

  function update(dt) {
    if (playing !== null) {
      video.muted = silent() || video.muted && box.classList.contains('needtap');
      // skip after a second, so the press that ended the chapter does not skip the film
      if (performance.now() - startedAt > 1000 && input.players.some((s) => s && (s.aPressed || s.bPressed || s.startPressed))) end();
    } else if (gallery.on) gallery.update(dt);
    else if (wanted.length && !quest.talking() && !document.body.classList.contains('quizzing')) play(wanted.shift());
    music.update(dt);
  }

  return { play, chapterDone, update, gallery, active: () => playing !== null || gallery.on, seen: (n) => seen.has(n), music };
}
