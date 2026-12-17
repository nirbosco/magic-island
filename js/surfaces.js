// Walkable models: a building is scanned once, when it loads, into a grid of solid height intervals.
// Every triangle is laid flat onto the grid; for each cell the heights where a vertical line enters and
// leaves the model pair up into solid spans (the models are closed shells). From that:
//   floorAt  - the highest solid top a kid can step onto from their current height (stairs, verandas, platforms)
//   blocked  - true when something solid stands between knee and head height (a wall, a pillar)
// So stairs climb themselves, walls stop you, and you can walk under an awning or through an archway.
import * as THREE from 'three';

export const STEP = 0.55;   // the tallest step a kid walks up without jumping
const HEAD = 1.25;          // anything solid below this (above the step) is a wall

const grids = [];

export function addSurface(obj, cell = 0.25) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return null;
  const x0 = box.min.x - cell, z0 = box.min.z - cell;
  const nx = Math.ceil((box.max.x - x0) / cell) + 2, nz = Math.ceil((box.max.z - z0) / cell) + 2;
  const hits = Array.from({ length: nx * nz }, () => []);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const g = m.geometry, pos = g.attributes.position, idx = g.index, mw = m.matrixWorld;
    const n = idx ? idx.count : pos.count;
    for (let t = 0; t < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(mw); b.fromBufferAttribute(pos, i1).applyMatrix4(mw); c.fromBufferAttribute(pos, i2).applyMatrix4(mw);
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-9) continue; // a vertical triangle: a vertical line never crosses it
      const gx0 = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) - x0) / cell)), gx1 = Math.min(nx - 1, Math.ceil((Math.max(a.x, b.x, c.x) - x0) / cell));
      const gz0 = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) - z0) / cell)), gz1 = Math.min(nz - 1, Math.ceil((Math.max(a.z, b.z, c.z) - z0) / cell));
      for (let gz = gz0; gz <= gz1; gz++) {
        const pz = z0 + (gz + 0.5) * cell;
        for (let gx = gx0; gx <= gx1; gx++) {
          const px = x0 + (gx + 0.5) * cell;
          const l1 = ((b.z - c.z) * (px - c.x) + (c.x - b.x) * (pz - c.z)) / d;
          const l2 = ((c.z - a.z) * (px - c.x) + (a.x - c.x) * (pz - c.z)) / d;
          const l3 = 1 - l1 - l2;
          if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
          hits[gz * nx + gx].push(l1 * a.y + l2 * b.y + l3 * c.y);
        }
      }
    }
  });
  // pair the crossings, top down, into solid spans [bottom, top]
  const spans = hits.map((h) => {
    if (!h.length) return null;
    h.sort((p, q) => q - p);
    const out = [];
    for (let i = 0; i < h.length; i += 2) {
      const top = h[i], bot = i + 1 < h.length ? h[i + 1] : box.min.y;
      if (top - bot > 0.02 || i + 1 >= h.length) out.push(top, bot);
    }
    return out.length ? out : null;
  });
  const G = { x0, z0, cell, nx, nz, spans, minY: box.min.y, maxY: box.max.y };
  grids.push(G);
  return G;
}
export function removeSurface(G) { const i = grids.indexOf(G); if (i >= 0) grids.splice(i, 1); }

function cellSpans(G, x, z) {
  const gx = Math.floor((x - G.x0) / G.cell), gz = Math.floor((z - G.z0) / G.cell);
  if (gx < 0 || gz < 0 || gx >= G.nx || gz >= G.nz) return null;
  return G.spans[gz * G.nx + gx];
}

// the highest solid top at (x, z) a kid whose feet are at `feet` can stand on; -Infinity when there is none
export function floorAt(x, z, feet) {
  let best = -Infinity;
  for (const G of grids) {
    const s = cellSpans(G, x, z); if (!s) continue;
    for (let i = 0; i < s.length; i += 2) { const top = s[i]; if (top <= feet + STEP && top > best) best = top; }
  }
  return best;
}
// is there a wall at (x, z) for a kid whose feet are at `feet`?
export function blockedAt(x, z, feet) {
  for (const G of grids) {
    const s = cellSpans(G, x, z); if (!s) continue;
    for (let i = 0; i < s.length; i += 2) { const top = s[i], bot = s[i + 1]; if (top > feet + STEP && bot < feet + HEAD) return true; }
  }
  return false;
}
// the very top of anything at (x, z) (for dropping things onto roofs, or the camera)
export function topAt(x, z) {
  let best = -Infinity;
  for (const G of grids) { const s = cellSpans(G, x, z); if (s && s[0] > best) best = s[0]; }
  return best;
}
