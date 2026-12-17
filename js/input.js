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
window.addEventListener('blur', () => keys.clear());

const BTN = ['a', 'b', 'x', 'y', 'start', 'up', 'down', 'left', 'right', 'lt', 'rt', 'lb', 'rb', 'view', 'mute'];

function emptyState() {
  const s = { move: { x: 0, y: 0 }, gas: 0, brake: 0, connected: false, source: null };
  for (const b of BTN) { s[b] = false; s[b + 'Pressed'] = false; }
  return s;
}

export class Input {
  constructor() {
    this.players = [emptyState(), emptyState(), emptyState()];
    this.prev = [{}, {}, {}];
    this.any = emptyState();
  }

  // Map: player i -> gamepad index i if present, else keyboard layout.
  update() {
    const pads = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter(Boolean);
    let kbUsed = 0;
    for (let i = 0; i < 3; i++) {
      const s = emptyState();
      const pad = pads[i];
      if (pad) {
        s.connected = true; s.source = 'pad';
        const ax = pad.axes;
        const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
        s.move.x = dz(ax[0] || 0);
        s.move.y = -dz(ax[1] || 0);
        const b = (n) => !!(pad.buttons[n] && pad.buttons[n].pressed);
        const v = (n) => (pad.buttons[n] ? pad.buttons[n].value : 0);
        s.a = b(0); s.b = b(1); s.x = b(2); s.y = b(3); s.start = b(9); s.view = b(8); s.mute = b(11);
        s.up = b(12); s.down = b(13); s.left = b(14); s.right = b(15);
        s.lt = v(6) > 0.3; s.rt = v(7) > 0.3; s.lb = b(4); s.rb = b(5);
        s.gas = Math.max(v(7), s.a ? 1 : 0);
        s.brake = Math.max(v(6), s.b ? 1 : 0);
        // the d-pad is reserved for the camera (up/down zoom, left/right turn)
        s.rx = dz(ax[2] || 0); s.ry = dz(ax[3] || 0);
      } else if (kbUsed < KEY_LAYOUTS.length && i - pads.length >= 0) {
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
      }
      const p = this.prev[i];
      for (const bn of BTN) { s[bn + 'Pressed'] = s[bn] && !p[bn]; p[bn] = s[bn]; }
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
