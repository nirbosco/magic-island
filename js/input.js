// Input: up to 3 gamepads plus two keyboard layouts.
// Every player gets a normalized state: move {x,y}, buttons a/b/x/y/start, with edge detection.

const KEY_LAYOUTS = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', a: 'Space', b: 'KeyQ', x: 'KeyE', y: 'KeyR', start: 'Escape', start2: 'KeyM', lb: 'Tab', rb: 'KeyT', lt: 'KeyZ', rt: 'KeyX', view: 'KeyV',
    ans: ['Digit1', 'Digit2', 'Digit3', 'Digit4'] },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'Enter', b: 'ShiftRight', x: 'Slash', y: 'Period', start: 'Backquote', lb: 'Backspace', view: 'Backslash',
    ans: ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4'] },
];

const keys = new Set();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('keydown', () => { Input.lastKey = performance.now(); });
window.addEventListener('mousedown', () => { Input.lastKey = performance.now(); });
window.addEventListener('blur', () => keys.clear());

// mouse: movement is collected between frames (pointer lock gives raw deltas), plus wheel and buttons
const mouse = { dx: 0, dy: 0, wheel: 0, left: false, right: false, locked: false };
window.addEventListener('mousemove', (e) => { if (mouse.locked) { mouse.dx += e.movementX || 0; mouse.dy += e.movementY || 0; } });
window.addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
window.addEventListener('mousedown', (e) => { if (!mouse.locked) return; if (e.button === 0) mouse.left = true; if (e.button === 2) mouse.right = true; });
window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.left = false; if (e.button === 2) mouse.right = false; });
window.addEventListener('contextmenu', (e) => { if (mouse.locked) e.preventDefault(); });
document.addEventListener('pointerlockchange', () => { mouse.locked = !!document.pointerLockElement; if (!mouse.locked) { mouse.left = mouse.right = false; } });
export { mouse };

const BTN = ['a', 'b', 'x', 'y', 'start', 'up', 'down', 'left', 'right', 'lt', 'rt', 'lb', 'rb', 'view', 'mute'];

function emptyState() {
  const s = { move: { x: 0, y: 0 }, gas: 0, brake: 0, connected: false, source: null, lookX: 0, lookY: 0, wheel: 0 };
  for (const b of BTN) { s[b] = false; s[b + 'Pressed'] = false; }
  return s;
}

export class Input {
  constructor() {
    this.players = [emptyState(), emptyState(), emptyState()];
    this.prev = [{}, {}, {}];
    this.any = emptyState();
    this.mode = 'pad'; // 'pad': controllers first, keyboards after them; 'kbm': player 1 on keyboard and mouse
  }

  // Map: player i -> gamepad index i if present, else keyboard layout.
  update() {
    const pads = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter(Boolean);
    // nobody chooses between controller and keyboard: with a controller connected it leads, unless the keyboard
    // or mouse was clearly the last thing used; with no controller it is the keyboard and mouse
    if (this.auto !== false) {
      const lk = Input.lastKey || 0, lp = Input.lastPad || 0;
      const want = !pads.length ? 'kbm' : lk > lp + 1500 ? 'kbm' : 'pad';
      if (want !== this.mode) { if (want === 'pad' || !lp || lk > lp + 1500) this.mode = want; }
    }
    let kbUsed = 0;
    const kbm = this.mode === 'kbm';
    for (let i = 0; i < 3; i++) {
      const s = emptyState();
      // keyboard-and-mouse: player 1 is the keyboard, player 2 the first controller (or the arrow keys), player 3 the second controller
      const pad = kbm ? (i === 0 ? null : pads[i - 1]) : pads[i];
      if (pad) {
        s.connected = true; s.source = 'pad';
        const ax = pad.axes;
        const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
        // round deadzone, then a soft curve: small tilts walk gently, a full push runs, and there is no sticky square corner
        const stick = (x, y) => { const m = Math.hypot(x, y); if (m < 0.2) return [0, 0]; const n = Math.min(1, (m - 0.2) / 0.72); const c = n * n * (3 - 2 * n) * 0.35 + n * 0.65; return [x / m * c, y / m * c]; };
        [s.move.x, s.move.y] = stick(ax[0] || 0, -(ax[1] || 0));
        const b = (n) => !!(pad.buttons[n] && pad.buttons[n].pressed);
        const v = (n) => (pad.buttons[n] ? pad.buttons[n].value : 0);
        s.a = b(0); s.b = b(1); s.x = b(2); s.y = b(3); s.start = b(9); s.view = b(8); s.mute = b(11);
        s.up = b(12); s.down = b(13); s.left = b(14); s.right = b(15);
        s.lt = v(6) > 0.3; s.rt = v(7) > 0.3; s.lb = b(4); s.rb = b(5);
        s.gas = Math.max(v(7), s.a ? 1 : 0);
        s.brake = Math.max(v(6), s.b ? 1 : 0);
        // the d-pad is reserved for the camera (up/down zoom, left/right turn)
        [s.rx, s.ry] = stick(ax[2] || 0, ax[3] || 0);
        if (pad.buttons.some((b) => b && b.pressed) || Math.hypot(ax[0] || 0, ax[1] || 0) > 0.5) Input.lastPad = performance.now();
      } else if (kbUsed < KEY_LAYOUTS.length && (kbm ? (i === 0 || i - 1 - pads.length >= 0) : i - pads.length >= 0)) {
        const L = KEY_LAYOUTS[kbUsed++];
        s.connected = true; s.source = 'kb';
        const k = (c) => keys.has(c);
        s.up = k(L.up); s.down = k(L.down); s.left = k(L.left); s.right = k(L.right);
        s.move.x = (s.right ? 1 : 0) - (s.left ? 1 : 0);
        s.move.y = (s.up ? 1 : 0) - (s.down ? 1 : 0);
        s.a = k(L.a); s.b = k(L.b); s.x = k(L.x); s.y = k(L.y); s.start = k(L.start) || (L.start2 && k(L.start2)); s.lb = k(L.lb); s.mute = k('KeyN'); s.rb = !!(L.rb && k(L.rb)); s.lt = !!(L.lt && k(L.lt)); s.rt = !!(L.rt && k(L.rt)); s.view = k(L.view);
        // number keys act as answer buttons a/b/x/y
        if (k(L.ans[0])) s.a = true; if (k(L.ans[1])) s.b = true; if (k(L.ans[2])) s.x = true; if (k(L.ans[3])) s.y = true;
        s.gas = s.up ? 1 : 0; s.brake = s.down ? 1 : 0;
        if (kbm && kbUsed === 1) {
          // the mouse turns the camera, the left button talks / acts, the right button cheers, the wheel zooms; Shift walks
          s.source = 'kbm';
          s.lookX = mouse.dx; s.lookY = mouse.dy; s.wheel = mouse.wheel; mouse.dx = mouse.dy = mouse.wheel = 0;
          if (mouse.left) s.x = true; if (mouse.right) s.y = true;
          if (k('ShiftLeft')) { s.move.x *= 0.45; s.move.y *= 0.45; } // Shift: walk instead of run
          if (k('KeyC') || k('ControlLeft')) s.b = true; // C / Ctrl: crouch, or slide while running
          s.start = k('KeyM'); // Escape belongs to the browser here: it releases the mouse
        }
      }
      const p = this.prev[i];
      for (const bn of BTN) { s[bn + 'Pressed'] = s[bn] && !p[bn]; p[bn] = s[bn]; }
      // how long View has been held (hold it to call your partner over)
      const now = performance.now();
      if (s.view) { p.viewSince = p.viewSince || now; s.viewHeld = (now - p.viewSince) / 1000; } else { p.viewSince = 0; s.viewHeld = 0; }
      this.players[i] = s;
    }
    // "any" aggregates everything for menus
    const a = emptyState();
    for (const s of this.players) {
      for (const bn of BTN) { a[bn] = a[bn] || s[bn]; a[bn + 'Pressed'] = a[bn + 'Pressed'] || s[bn + 'Pressed']; }
      if (Math.abs(s.move.x) > Math.abs(a.move.x)) a.move.x = s.move.x;
      if (Math.abs(s.move.y) > Math.abs(a.move.y)) a.move.y = s.move.y;
    }
    this.any = a;
    this.padCount = pads.length;
  }

  rumble(i, strength = 0.5, ms = 120) {
    const pads = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter(Boolean);
    const pad = pads[i];
    if (pad && pad.vibrationActuator && pad.vibrationActuator.playEffect) {
      pad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {});
    }
  }
}
