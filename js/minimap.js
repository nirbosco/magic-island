// Island map: a painted top-down map drawn once from the terrain, with live kid markers,
// landmarks and a pulsing star on the next goal. Small in the corner; big on Start / M.

const X0 = -400, X1 = 285, Z0 = -66, Z1 = 176;   // world area the map covers (1 map pixel = 1 metre)
const W = X1 - X0, H = Z1 - Z0;
const VW = 184, VH = H;                          // the corner map shows a window this big that follows the players

function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export function createMinimap({ heightAt, onPath, karsts = [], regions = [] }) {
  // sea at the bottom, the castle hill at the top (+z up); screen-right is world -x when facing inland
  const toMap = (x, z) => [((X1 - x) / (X1 - X0)) * W, ((Z1 - z) / (Z1 - Z0)) * H];

  // ---- paint the base once ----
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const g = base.getContext('2d');
  const img = g.createImageData(W, H);
  const C = { deep: hex('#2a86a6'), lagoon: hex('#4cc3c0'), sand: hex('#efdcaa'), path: hex('#c79b5d'), low: hex('#86c45f'), high: hex('#2f6b36'), rock: hex('#9a8f7c'), paper: hex('#f3e4c1') };
  // heights once per pixel; slopes come from the neighbours
  const HG = new Float32Array(W * H);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) HG[py * W + px] = heightAt(X1 - px, Z1 - py);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const x = X1 - px, z = Z1 - py;
      const h = HG[py * W + px];
      let c;
      if (h < -2.6) c = C.deep;
      else if (h < -0.45) c = mix(C.deep, C.lagoon, (h + 2.6) / 2.15);
      else if (h < 0.7) c = C.sand;
      else {
        c = mix(C.low, C.high, Math.min(1, (h - 0.7) / 18));
        // steep ground reads as rock
        const sl = Math.abs(HG[py * W + Math.max(0, px - 1)] - h) + Math.abs(HG[Math.max(0, py - 1) * W + px] - h);
        if (sl > 1.3) c = mix(c, C.rock, Math.min(1, (sl - 1.3) / 1.5));
        if (onPath(x, z)) c = C.path;
      }
      // a soft parchment wash and paper grain
      c = mix(c, C.paper, 0.16);
      const n = (Math.random() - 0.5) * 10;
      const i = (py * W + px) * 4;
      img.data[i] = c[0] + n; img.data[i + 1] = c[1] + n; img.data[i + 2] = c[2] + n; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // limestone islands in the sea
  for (const k of karsts) {
    const [mx, my] = toMap(k.x, k.z); const r = Math.max(2.5, k.r * W / (X1 - X0));
    g.fillStyle = '#8d8471'; g.beginPath(); g.ellipse(mx, my, r, r * 0.8, 0, 0, 7); g.fill();
    g.fillStyle = '#4e8a43'; g.beginPath(); g.ellipse(mx - r * 0.15, my - r * 0.2, r * 0.7, r * 0.5, 0, 0, 7); g.fill();
  }
  // burnt paper edge
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.62);
  vg.addColorStop(0, 'rgba(90,60,20,0)'); vg.addColorStop(1, 'rgba(90,60,20,.45)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);

  // ---- DOM ----
  const css = document.createElement('style');
  css.textContent = `
  .mmap{position:fixed;left:1.6vw;bottom:2vh;width:13.5vw;min-width:150px;aspect-ratio:${VW}/${VH};border-radius:18px;overflow:hidden;
    box-shadow:0 8px 28px rgba(0,0,0,.35),inset 0 0 0 3px rgba(255,236,190,.9);z-index:20;pointer-events:none;transition:all .35s cubic-bezier(.2,.8,.2,1)}
  .mmap canvas{width:100%;height:100%;display:block}
  .mmap.big{left:50%;bottom:50%;transform:translate(-50%,50%);width:94vw;height:auto;aspect-ratio:${W}/${H};border-radius:26px;box-shadow:0 20px 80px rgba(0,0,0,.6),inset 0 0 0 5px rgba(255,236,190,.95)}
  .mmap-shade{position:fixed;inset:0;background:rgba(10,20,30,.45);opacity:0;transition:opacity .3s;z-index:19;pointer-events:none}
  .mmap-shade.on{opacity:1}
  .mmap-goal{position:fixed;left:50%;bottom:4vh;transform:translateX(-50%);z-index:21;color:#fff;font:800 2.2vh Rubik,Arial;text-shadow:0 2px 8px #000;opacity:0;transition:opacity .3s;direction:rtl;pointer-events:none}
  .mmap-goal.on{opacity:1}`;
  document.head.appendChild(css);
  const wrap = document.createElement('div'); wrap.className = 'mmap';
  const cv = document.createElement('canvas'); cv.width = VW * 2; cv.height = VH * 2; wrap.appendChild(cv);
  const shade = document.createElement('div'); shade.className = 'mmap-shade';
  const goalEl = document.createElement('div'); goalEl.className = 'mmap-goal';
  document.body.append(shade, wrap, goalEl);
  const ctx = cv.getContext('2d');
  const faces = {};
  const face = (src) => { if (!faces[src]) { const im = new Image(); im.src = src; faces[src] = im; } return faces[src]; };

  let big = false;
  function emoji(e, x, y, size) { ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); }
  return {
    toggle(on = !big) {
      big = on; wrap.classList.toggle('big', big); shade.classList.toggle('on', big); goalEl.classList.toggle('on', big);
      cv.width = (big ? W : VW) * (big ? 2.4 : 2); cv.height = (big ? H : VH) * (big ? 2.4 : 2);
    },
    get big() { return big; },
    // players: [{x,z,heading,color,face}], pois: [{x,z,icon,dim,size}], goal: {x,z,text}
    draw(players, pois, goal, t) {
      // the corner map follows the players; the big one shows the whole island
      const S = big ? 2.4 : 2; let sx = 0;
      if (!big && players.length) {
        const cx = players.reduce((a, pl) => a + toMap(pl.x, pl.z)[0], 0) / players.length;
        sx = Math.max(0, Math.min(W - VW, cx - VW / 2));
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(S, 0, 0, S, -sx * S, 0);
      ctx.drawImage(base, 0, 0);
      if (big) {
        ctx.font = '800 7px Rubik,Arial'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(60,35,10,.85)';
        for (const r of regions) { const [mx, my] = toMap(r.x, r.z); ctx.fillText(r.name, mx, my); }
      }
      for (const p of pois) {
        const [mx, my] = toMap(p.x, p.z);
        ctx.globalAlpha = p.dim ? 0.45 : 1;
        emoji(p.icon, mx, my, (p.size || 11) * (big ? 1.15 : 1));
      }
      ctx.globalAlpha = 1;
      if (goal) {
        const [gx, gy] = toMap(goal.x, goal.z); const pulse = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.strokeStyle = `rgba(255,215,80,${0.6 + 0.4 * pulse})`; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(gx, gy, 9 + pulse * 4, 0, 7); ctx.stroke();
        emoji('⭐', gx, gy - 12, 10);
        goalEl.textContent = goal.text || '';
      }
      for (const pl of players) {
        const [mx, my] = toMap(pl.x, pl.z);
        // heading arrow (world -x is map right, +z is map up)
        const ax = -Math.sin(pl.heading), ay = -Math.cos(pl.heading);
        ctx.fillStyle = pl.color; ctx.beginPath();
        ctx.moveTo(mx + ax * 11, my + ay * 11); ctx.lineTo(mx - ay * 5, my + ax * 5); ctx.lineTo(mx + ay * 5, my - ax * 5); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(mx, my, 6.5, 0, 7); ctx.fillStyle = pl.color; ctx.fill();
        const im = face(pl.face);
        if (im.complete && im.naturalWidth) { ctx.beginPath(); ctx.arc(mx, my, 5.3, 0, 7); ctx.clip(); ctx.drawImage(im, mx - 5.3, my - 5.3, 10.6, 10.6); }
        ctx.restore();
      }
    },
  };
}
