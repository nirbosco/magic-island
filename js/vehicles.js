// Vehicles: longtail boats in the lagoon, a tuk-tuk on land, and a boat race through answer gates.
// Steering is camera-relative, like walking: push the stick where you want to go, the vehicle turns
// there and speeds up. RT gives a little extra speed, A honks, X or B gets out.
import * as THREE from 'three';
import { raceQuestion } from './learning.js';

const RACE_LAPS = 2;
const CSS = `
  .race-hud { position: fixed; top: 9vh; left: 50%; transform: translateX(-50%); display: flex; gap: 2vh; z-index: 8; pointer-events: none; direction: rtl; }
  .race-hud .rc { background: rgba(255,255,255,.94); border-radius: 2.4vh; padding: 1vh 2.4vh; box-shadow: 0 .6vh 2vh rgba(40,10,40,.25); text-align: center; border-bottom: .6vh solid var(--c); min-width: 18vw; }
  .race-hud .rc b { display: block; font: 800 4.6vh Rubik, Arial; color: #2a1d3a; direction: ltr; }
  .race-hud .rc small { display: block; font: 600 2.4vh Rubik, Arial; color: #6a5a6a; }
  .race-hud .rc.ok { animation: rcok .5s; } .race-hud .rc.no { animation: rcno .4s; }
  @keyframes rcok { 40% { transform: scale(1.12); background: #d9f7e1; } }
  @keyframes rcno { 25% { transform: translateX(-1vh); } 75% { transform: translateX(1vh); } }
  .race-count { position: fixed; inset: 0; display: grid; place-items: center; font: 900 22vh Rubik, Arial; color: #fff; text-shadow: 0 1vh 4vh rgba(60,10,40,.6); z-index: 9; pointer-events: none; }
`;

export function initVehicles(o) {
  const { scene, gltf, kids, heightAt, shoreZ, walkable, pushOut, play, game, input, isJoined, refreshRing, ringColor, riverAt } = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const vehicles = [];
  const WATER = -0.32;

  // ---------- loading: normalize size, and turn the model so its nose points along +Z ----------
  function load(name, length, yawFix, cb) {
    gltf.load(`assets/models/${name}.glb`, (g) => {
      const root = g.scene;
      root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) m.material.envMapIntensity = 0.8; } });
      const pivot = new THREE.Group(); pivot.add(root); pivot.rotation.y = yawFix;
      const b0 = new THREE.Box3().setFromObject(pivot), d0 = b0.getSize(new THREE.Vector3());
      root.scale.setScalar(length / Math.max(d0.x, d0.z));
      const b1 = new THREE.Box3().setFromObject(pivot), c = b1.getCenter(new THREE.Vector3());
      pivot.position.set(-c.x, -b1.min.y, -c.z);
      const holder = new THREE.Group(); holder.add(pivot); scene.add(holder);
      const size = new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
      cb(holder, size);
    }, undefined, () => console.warn('vehicle model missing', name));
  }

  function spot(v, local) { return v.holder.localToWorld(new THREE.Vector3(local.x, local.y, local.z)); }

  function add(type, name, length, yawFix, x, z, heading, seats) {
    const v = { type, holder: null, heading, speed: 0, driver: null, passenger: null, seats, boost: 0, home: { x, z, heading }, pos: new THREE.Vector3(x, 0, z), honk: 0 };
    vehicles.push(v);
    load(name, length, yawFix, (holder, size) => {
      v.holder = holder; v.size = size;
      holder.position.set(x, type === 'boat' ? WATER : heightAt(x, z), z); holder.rotation.y = heading;
      v.pos = holder.position;
      game.addStation({
        pos: v.pos, r: type === 'boat' ? 3.6 : 3.2,
        label: type === 'boat' ? '🛶 לנהוג בסירה' : type === 'moto' ? '🏍️ לרכוב על האופנוע' : '🛺 לנהוג בטוק-טוק',
        ok: (k) => !k.vehicle && !k.zip && (!v.driver || (v.type === 'tuk' && !v.passenger)) && !(v.type === 'boat' && api.lockBoats && api.lockBoats()),
        act: (k) => (!v.driver ? enter(k, v, 'driver') : enter(k, v, 'passenger')),
      });
    });
    return v;
  }

  // both models were built with their long side along X: turn them so the nose points along +Z
  const BOAT_FIX = Math.PI / 2, TUK_FIX = Math.PI / 2;
  // a deep-enough spot just off the beach for each boat
  function offshore(x) { let z = shoreZ(x) - 2; for (let i = 0; i < 30 && heightAt(x, z) > -0.7; i++) z -= 0.5; return z; }
  add('boat', 'boat', 6.2, BOAT_FIX, -30, offshore(-30), Math.PI, { driver: { x: 0, y: 0.45, z: -1.7 }, passenger: { x: 0, y: 0.45, z: 0.2 } });
  add('boat', 'boat', 6.2, BOAT_FIX, -37, offshore(-37), Math.PI, { driver: { x: 0, y: 0.45, z: -1.7 }, passenger: { x: 0, y: 0.45, z: 0.2 } });
  add('tuk', 'tuktuk', 3.6, TUK_FIX, 12, shoreZ(12) + 9, 0.3, { driver: { x: 0, y: 0.3, z: 0.45 }, passenger: { x: 0, y: 0.35, z: -0.8 } });
  // Gal's motorbike: fast, leans into the turns, and pops a little wheelie when it takes off
  add('moto', 'w2-motorbike', 2.1, Math.PI / 2, 19, shoreZ(19) + 11, 0.6, { driver: { x: 0, y: 0.95, z: -0.5 } });

  // ---------- getting in and out ----------
  function enter(k, v, seat) {
    k.vehicle = v; k.seat = seat; v[seat] = k;
    k.mode = 'idle'; k.speed = 0; k.action = 0; k.airborne = false; k.swim = false; k.climb = null; k.crouch = false; k.fy = undefined;
    if (k.ringMesh) k.ringMesh.visible = false;
    // on the motorbike the kid sits astride the seat (the old riding clip looked like standing on the pegs)
    play(k, k.clips.sit && v.type !== 'boat' ? 'sit' : 'idle', 0.2);
    if (v.type === 'moto') { v.wheelie = 0.5; v.air = false; v.vy = 0; v.flip = 0; v.spin = 0; game.sfx && game.sfx.honk(); }
    game.sfx && game.sfx.open();
    // the kid who is just tagging along hops into the back of the tuk-tuk too
    if (seat === 'driver' && v.type === 'tuk' && !v.passenger) {
      const tag = kids.find((kk) => kk !== k && !kk.vehicle && (kk.player < 0 || !isJoined(kk.player)) && kk.holder.position.distanceTo(v.pos) < 12);
      if (tag) enter(tag, v, 'passenger');
    }
  }
  function leave(k) {
    const v = k.vehicle; if (!v) return;
    v[k.seat] = null; k.vehicle = null; k.seat = null;
    const side = new THREE.Vector3(Math.cos(v.heading), 0, -Math.sin(v.heading));
    const tries = [side.clone().multiplyScalar(2.2), side.clone().multiplyScalar(-2.2), new THREE.Vector3(-Math.sin(v.heading) * 3, 0, -Math.cos(v.heading) * 3)];
    let at = null;
    for (const t of tries) { const p = v.pos.clone().add(t); if (v.type === 'boat' || walkable(v.pos.x, v.pos.z, p.x, p.z)) { at = p; break; } }
    at = at || v.pos.clone().add(tries[0]);
    k.holder.position.set(at.x, heightAt(at.x, at.z), at.z); k.fy = undefined; k.heading = v.heading; k.holder.rotation.set(0, v.heading, 0);
    k.mode = 'idle'; k.speed = 0; play(k, 'idle', 0.2); refreshRing(k);
    // a tag-along passenger climbs out with the driver
    if (k === v.driver || !v.driver) { const p = v.passenger; if (p && (p.player < 0 || !isJoined(p.player))) leave(p); }
  }

  // ---------- driving ----------
  // called from the player loop for a kid who sits in a vehicle; returns true when it handled the kid
  function control(k, s, fwd, right, dt) {
    const v = k.vehicle; if (!v) return false;
    // B gets off; X too, except on the motorbike where X is a trick
    if (s.bPressed || (s.xPressed && v.type !== 'moto')) { if (!(race.active && race.racers.some((r) => r.k === k)) && !v.air) { leave(k); return true; } }
    if (k.seat !== 'driver') return true;
    const mx = s.move.x, my = s.move.y, mag = Math.min(1, Math.hypot(mx, my));
    const max = (v.type === 'boat' ? 10 : v.type === 'moto' ? 12.5 : 8.5) * (s.rt ? 1.25 : 1) * (v.boost > 0 ? 1.6 : 1);
    if (mag > 0.15) {
      const want = fwd.clone().multiplyScalar(my).add(right.clone().multiplyScalar(mx));
      const target = Math.atan2(want.x, want.z);
      let a = target - v.heading; a = Math.atan2(Math.sin(a), Math.cos(a));
      // sharp turns slow you down a little, like a real boat
      const turn = dt * (v.type === 'boat' ? 1.9 : v.type === 'moto' ? 2.8 : 2.4);
      v.heading += Math.sign(a) * Math.min(Math.abs(a), turn);
      v.lean = (v.lean || 0) + (Math.max(-1, Math.min(1, a * 1.5)) * Math.min(1, v.speed / 8) - (v.lean || 0)) * Math.min(1, dt * 5);
      v.speed += (max * mag * (1 - Math.min(0.5, Math.abs(a) / 3)) - v.speed) * Math.min(1, dt * 1.6);
    } else { v.speed += (0 - v.speed) * Math.min(1, dt * (v.type === 'boat' ? 0.8 : 2.5)); v.lean = (v.lean || 0) * Math.max(0, 1 - dt * 4); }
    if (v.type === 'moto') {
      // A: jump. In the air, X does a backflip and Y a full spin; land it for a shell. On the ground X pops a wheelie, Y honks
      if (s.aPressed && !v.air) { v.air = true; v.vy = 6.2 + Math.min(3, v.speed * 0.18); v.flip = 0; v.spin = 0; v.trick = 0; input.rumble(k.player, 0.35, 100); game.sfx && game.sfx.jump && game.sfx.jump(); }
      else if (s.xPressed && v.air && !v.flipT) { v.flipT = 0.75; v.trick++; }
      else if (s.yPressed && v.air && !v.spinT) { v.spinT = 0.7; v.trick++; }
      else if (s.xPressed && !v.air) { v.wheelie = 1.3; }
      else if (s.yPressed && !v.air && v.honk <= 0) { v.honk = 0.6; game.sfx && game.sfx.honk(); input.rumble(k.player, 0.3, 120); }
    } else if (s.aPressed && v.honk <= 0) { v.honk = 0.6; game.sfx && game.sfx.honk(); input.rumble(k.player, 0.3, 120); }
    k.speed = v.speed; k.heading = v.heading; // the follow camera swings in behind
    return true;
  }

  function canGo(v, x0, z0, x1, z1) {
    if (v.type === 'boat') return heightAt(x1, z1) < -0.45 && ((Math.abs(x1) < 70 && z1 > -80) || (riverAt && riverAt(x1, z1).d < 8));
    return heightAt(x1, z1) > -0.15 && walkable(x0, z0, x1, z1);
  }

  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function update(dt, t) {
    for (const v of vehicles) {
      if (!v.holder) continue;
      v.honk -= dt; v.boost -= dt;
      if (!v.driver && Math.abs(v.speed) > 0.01) v.speed *= Math.max(0, 1 - dt * 1.2);
      if (Math.abs(v.speed) > 0.01) {
        const nx = v.pos.x + Math.sin(v.heading) * v.speed * dt, nz = v.pos.z + Math.cos(v.heading) * v.speed * dt;
        if (canGo(v, v.pos.x, v.pos.z, nx, nz)) { v.pos.x = nx; v.pos.z = nz; } else { v.speed *= -0.25; if (v.driver && v.driver.player >= 0) input.rumble(v.driver.player, 0.5, 140); }
        if (v.type !== 'boat') pushOut(v.pos, v.type === 'moto' ? 0.7 : 1.1);
      }
      if (v.type === 'boat') {
        v.pos.y = WATER + Math.sin(t * 1.4 + v.pos.x) * 0.06;
        v.holder.rotation.set(Math.sin(t * 1.1 + v.pos.z) * 0.02 - Math.min(0.12, v.speed * 0.012), v.heading, Math.sin(t * 1.3 + v.pos.x) * 0.03);
      } else {
        v.pos.y = heightAt(v.pos.x, v.pos.z);
        // lean into the slope and bounce a little on bumps
        const ahead = heightAt(v.pos.x + Math.sin(v.heading) * 1.2, v.pos.z + Math.cos(v.heading) * 1.2);
        const pitch = Math.atan2(v.pos.y - ahead, 1.2);
        if (v.type === 'moto') {
          v.wheelie = Math.max(0, (v.wheelie || 0) - dt);
          const pop = v.driver && v.speed > 2.5 ? Math.sin(Math.min(1, v.wheelie / 1.3) * Math.PI) * (v.wheelie > 0.5 ? 0.5 : 0.35) : 0;
          // flying: rise and fall, the tricks turn the whole bike, and a clean landing earns a shell
          const g = v.pos.y;
          if (v.air) {
            v.airY = (v.airY ?? g) + v.vy * dt; v.vy -= 15 * dt;
            if (v.flipT > 0) { v.flipT = Math.max(0, v.flipT - dt); v.flip = (1 - v.flipT / 0.75) * Math.PI * 2; }
            if (v.spinT > 0) { v.spinT = Math.max(0, v.spinT - dt); v.spin = (1 - v.spinT / 0.7) * Math.PI * 2; }
            if (v.airY <= g && v.vy < 0) {
              v.air = false; v.airY = null; v.vy = 0;
              const clean = !v.flipT && !v.spinT;
              const k = v.driver;
              if (k && k.player >= 0) {
                input.rumble(k.player, clean ? 0.45 : 0.8, 160);
                if (v.trick && clean) { game.toast && game.toast(v.trick > 1 ? '🤩 קומבו! שני פעלולים' : '🤸 פעלול!', 1300); game.addShells && game.addShells(k.player, v.trick); game.sfx && game.sfx.right && game.sfx.right(); }
                else if (v.trick) { game.toast && game.toast('😅 כמעט! צריך לסיים את הפעלול לפני הנחיתה', 1500); v.speed *= 0.4; }
              }
              v.flip = 0; v.spin = 0; v.flipT = 0; v.spinT = 0; v.trick = 0; v.wheelie = 0.4;
            } else v.pos.y = v.airY;
          }
          v.holder.rotation.set(0, 0, 0); v.holder.rotateY(v.heading + (v.spin || 0)); v.holder.rotateX((v.air ? -0.12 : pitch) - pop - (v.flip || 0)); v.holder.rotateZ(-(v.lean || 0) * 0.45);
        } else v.holder.rotation.set(pitch, v.heading, Math.sin(t * 18) * Math.min(0.015, Math.abs(v.speed) * 0.002));
      }
      v.holder.updateMatrixWorld(true);
      for (const seat of ['driver', 'passenger']) {
        const k = v[seat]; if (!k) continue;
        tmp.copy(spot(v, v.seats[seat]));
        k.holder.position.copy(tmp); k.holder.quaternion.copy(v.holder.quaternion); k.heading = v.heading; k.fy = tmp.y;
        // the seated clip faces the other way: on the motorbike turn the rider round to face the handlebars
        if (v.type === 'moto' && k.clips.sit && k.current === k.clips.sit) k.holder.rotateY(Math.PI);
        if ((k.clips.sit && k.current === k.clips.sit) || (k.clips.bike && k.current === k.clips.bike)) {
          k.hips = k.hips || k.holder.getObjectByName('Hips');
          if (k.hips) { k.holder.updateMatrixWorld(true); const hy = k.hips.getWorldPosition(tmp2).y - k.holder.position.y; k.holder.position.y = tmp.y - hy + 0.1; }
        }
        if (k.ringMesh) k.ringMesh.visible = false;
      }
      // the wake: a few foam puffs behind a moving boat
      if (v.type === 'boat' && Math.abs(v.speed) > 3) wake(v, dt);
    }
    updateWake(dt);
    updateRace(dt, t);
  }

  // ---------- wake ----------
  const foam = [];
  const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false });
  const foamGeo = new THREE.CircleGeometry(0.5, 12); foamGeo.rotateX(-Math.PI / 2);
  let wakeT = 0;
  function wake(v, dt) {
    wakeT -= dt; if (wakeT > 0) return; wakeT = 0.06;
    const m = new THREE.Mesh(foamGeo, foamMat.clone());
    m.position.set(v.pos.x - Math.sin(v.heading) * 2.8 + (Math.random() - 0.5) * 0.6, WATER + 0.36, v.pos.z - Math.cos(v.heading) * 2.8 + (Math.random() - 0.5) * 0.6);
    scene.add(m); foam.push({ m, t: 0 });
  }
  function updateWake(dt) {
    for (let i = foam.length - 1; i >= 0; i--) {
      const f = foam[i]; f.t += dt; const s = 1 + f.t * 2.2; f.m.scale.set(s, 1, s); f.m.material.opacity = Math.max(0, 0.7 - f.t * 0.5);
      if (f.t > 1.4) { scene.remove(f.m); f.m.material.dispose(); foam.splice(i, 1); }
    }
  }

  // ---------- the boat race ----------
  // A loop of gates over the lagoon. Every gate has three floating number signs; each racer has their own
  // question and steers through the sign with their answer. Right: a burst of speed and a shell.
  function label(text, color, w = 256, h = 160) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 34); g.fill();
    g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#2a1d3a'; g.font = `900 ${Math.round(h * 0.55)}px Rubik, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false })); sp.scale.set(2.2, 1.4, 1); sp.userData.draw = (t2, col) => {
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 34); g.fill(); g.strokeStyle = col || color; g.lineWidth = 10; g.stroke();
      g.fillStyle = '#2a1d3a'; g.fillText(t2, w / 2, h / 2 + 6); tex.needsUpdate = true; };
    return sp;
  }
  const gates = [];
  const center = { x: 6, z: -36 };
  const postMat = new THREE.MeshStandardMaterial({ color: '#c9a36a', roughness: 0.8 });
  const flagMats = ['#ff7aa8', '#ffd36b', '#5ad1c8', '#a98bff'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide }));
  for (let i = 0; i < 16 && gates.length < 6; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = center.x + Math.cos(a) * 26, z = center.z + Math.sin(a) * 13;
    // the gate faces along the loop; skip spots that are too shallow or touch a cliff
    const ta = Math.atan2(-Math.sin(a) * 26, Math.cos(a) * 13); // heading along the ellipse, counter-clockwise
    const across = new THREE.Vector3(Math.cos(ta), 0, -Math.sin(ta));
    let ok = true; for (let l = -1; l <= 1; l++) if (heightAt(x + across.x * l * 4, z + across.z * l * 4) > -0.9) ok = false;
    // keep clear of the giant garden turtle so it never hides a gate
    if (Math.hypot(x - -22, z - -44) < 15) ok = false;
    if (!ok || gates.some((g) => Math.hypot(g.x - x, g.z - z) < 10)) continue;
    const grp = new THREE.Group(); grp.position.set(x, WATER, z); grp.rotation.y = ta; grp.visible = false; scene.add(grp);
    for (const sx of [-6, 6]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.2, 8), postMat); post.position.set(sx, 1.8, 0); grp.add(post); }
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.7), flagMats[gates.length % 4]); banner.position.y = 3.7; grp.add(banner);
    const signs = [-4, 0, 4].map((lx) => { const s = label('?', '#a98bff'); s.position.set(lx, 1.7, 0); grp.add(s); return s; });
    gates.push({ x, z, heading: ta, grp, signs, values: [0, 0, 0] });
  }
  // the start/finish arch sits at the first gate; it's always visible so kids find it
  const startSign = label('🏁 מרוץ', '#ff7aa8', 360, 150); startSign.scale.set(4, 1.7, 1);
  if (gates[0]) { startSign.position.set(0, 5, 0); gates[0].grp.add(startSign); gates[0].grp.visible = true; }

  const race = { active: false, racers: [], t: 0, count: 0, hud: null };
  function laneOf(g, x, z) { const lx = (x - g.x) * Math.cos(g.heading) - (z - g.z) * Math.sin(g.heading); return Math.abs(lx) > 6.4 ? -1 : lx < -2 ? 0 : lx > 2 ? 2 : 1; }
  function sideOf(g, x, z) { return (x - g.x) * Math.sin(g.heading) + (z - g.z) * Math.cos(g.heading); }
  function dealGate(gi) {
    const g = gates[gi % gates.length]; const needs = race.racers.filter((r) => !r.done && r.next % gates.length === gi % gates.length).map((r) => r.q.answer);
    const vals = [...new Set(needs)];
    while (vals.length < 3) { const base = vals[0] ?? 5; const d = base + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 4)); if (d > 0 && !vals.includes(d)) vals.push(d); }
    vals.sort(() => Math.random() - 0.5); g.values = vals; g.signs.forEach((s, i) => s.userData.draw(String(vals[i])));
  }
  function newQ(r) { r.q = raceQuestion(r.kid, (game.kidLevel && game.kidLevel(r.k.player, 'math')) || 2); }
  function startRace() {
    const drivers = vehicles.filter((v) => v.type === 'boat' && v.driver && v.driver.player >= 0 && isJoined(v.driver.player));
    if (!drivers.length || gates.length < 3) return;
    race.active = true; race.t = 0; race.count = 3.2;
    race.racers = drivers.map((v) => ({ k: v.driver, v, kid: v.driver.name.slice(4), next: 1, done: false, time: 0, q: null, el: null, shells: 0 }));
    race.racers.forEach(newQ);
    gates.forEach((g) => { g.grp.visible = true; });
    race.hud = document.createElement('div'); race.hud.className = 'race-hud'; document.body.appendChild(race.hud);
    race.racers.forEach((r) => { r.el = document.createElement('div'); r.el.className = 'rc'; r.el.style.setProperty('--c', ringColor(r.k.player)); race.hud.appendChild(r.el); });
    race.countEl = document.createElement('div'); race.countEl.className = 'race-count'; document.body.appendChild(race.countEl);
    for (let i = 1; i < gates.length; i++) dealGate(i);
    renderHud();
    game.toast && game.toast('🏁 מרוץ סירות! עברו בשער עם התשובה שלכם', 3200);
  }
  function renderHud() {
    const total = RACE_LAPS * gates.length;
    race.racers.forEach((r) => {
      const name = { gal: 'גל', or: 'אור', shai: 'שי' }[r.kid] || '';
      r.el.innerHTML = r.done ? `<small>${name}</small><b>🏁 ${r.time.toFixed(1)}</b><small>שניות</small>` : `<small>${name} · שער ${Math.min(r.next, total)} מתוך ${total}</small><b>${r.q.prompt}</b>`;
    });
  }
  function endRace() {
    const done = race.racers.filter((r) => r.done).sort((a, b) => a.time - b.time);
    race.racers.forEach((r) => { if (r.done) game.spend(r.k.player, -(5 + (done[0] === r && race.racers.length > 1 ? 3 : 0))); });
    const line = done.map((r, i) => `${i === 0 && done.length > 1 ? '🥇 ' : ''}${{ gal: 'גל', or: 'אור', shai: 'שי' }[r.kid]} ${r.time.toFixed(1)}`).join(' · ');
    game.toast && game.toast(`🏁 סוף המרוץ!<small>${line || 'נסו שוב'} · +5 צדפים לכל מי שסיים</small>`, 4200);
    race.hud && race.hud.remove(); race.countEl && race.countEl.remove();
    gates.forEach((g, i) => { g.grp.visible = i === 0; g.signs.forEach((s) => s.userData.draw('?')); });
    race.active = false; race.racers = [];
  }
  let startCool = 0;
  function updateRace(dt, t) {
    startCool -= dt;
    gates.forEach((g) => { if (g.grp.visible) g.grp.position.y = WATER + Math.sin(t * 1.2 + g.x) * 0.05; });
    if (!race.active) {
      // drive a boat through the start arch to begin
      const g = gates[0]; if (!g || startCool > 0) return;
      for (const v of vehicles) {
        if (v.type !== 'boat' || !v.driver || v.speed < 1.5) continue;
        const prev = v.prevSide ?? sideOf(g, v.pos.x, v.pos.z), now = sideOf(g, v.pos.x, v.pos.z); v.prevSide = now;
        if (prev < 0 && now >= 0 && laneOf(g, v.pos.x, v.pos.z) >= 0) { startCool = 6; startRace(); return; }
      }
      return;
    }
    if (race.count > 0) {
      race.count -= dt; race.countEl.textContent = race.count > 0.2 ? String(Math.ceil(race.count - 0.2)) : 'יאללה!';
      if (race.count <= 0) { race.countEl.remove(); race.countEl = null; }
      race.racers.forEach((r) => { r.v.speed = Math.min(r.v.speed, 0.5); });
      return;
    }
    race.t += dt;
    const total = RACE_LAPS * gates.length;
    for (const r of race.racers) {
      if (r.done) continue;
      const g = gates[r.next % gates.length], v = r.v;
      const prev = r.prevSide ?? sideOf(g, v.pos.x, v.pos.z), now = sideOf(g, v.pos.x, v.pos.z); r.prevSide = now;
      if (!(prev < 0 && now >= 0)) continue;
      const lane = laneOf(g, v.pos.x, v.pos.z); if (lane < 0) continue; // went around the gate: try again
      r.prevSide = undefined;
      const isFinish = r.next >= total;
      if (!isFinish) {
        const right = g.values[lane] === r.q.answer;
        if (right) { v.boost = 2.2; r.shells++; game.spend(r.k.player, -1); game.sfx && game.sfx.right(); input.rumble(r.k.player, 0.4, 160); r.el.classList.remove('ok'); void r.el.offsetWidth; r.el.classList.add('ok'); g.signs[lane].userData.draw(String(g.values[lane]), '#30a46c'); }
        else { v.speed *= 0.4; game.sfx && game.sfx.boop(); r.el.classList.remove('no'); void r.el.offsetWidth; r.el.classList.add('no'); g.signs[lane].userData.draw(String(g.values[lane]), '#e5484d'); }
        game.kidRecord && game.kidRecord(r.k.player, 'math', right);
        newQ(r);
      }
      r.next++;
      if (r.next > total) { r.done = true; r.time = race.t; game.sfx && game.sfx.party(); }
      else setTimeout(() => dealGate(r.next), 600);
      renderHud();
    }
    if (race.racers.every((r) => r.done) || race.t > 240) endRace();
    // a racer who gets out of the boat drops out
    race.racers.forEach((r) => { if (!r.done && r.k.vehicle !== r.v) { r.done = true; r.time = 999; } });
  }

  const api = {
    control, update, leave,
    // the race pins kids in their boat until they finish
    driving: (k) => !!k.vehicle,
    vehicles,
    debug: { race, gates, enter: (k, i, seat = 'driver') => enter(k, vehicles[i], seat), startRace },
  };
  return api;
}
