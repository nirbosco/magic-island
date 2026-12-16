import * as THREE from 'three';

// Procedural "toy figure" characters, styled after the approved concept art.
// Built so that a rigged GLB (Meshy + Mixamo) can later replace the body while
// keeping the same accessory slots: head, face, back, hand.

export const KIDS = {
  gal: {
    name: 'גל', age: 9.5, skin: '#f2c4a2', hair: '#7a4a28', eyes: '#5a3a22', glasses: true, hairStyle: 'short',
    outfit: { shirt: '#7fb2ea', pants: '#d8c39a', shoes: '#d8343a', pantsLong: false },
    scale: 1.0, face: 'assets/face-gal.jpg', concept: 'assets/gal-4.png', vehicleColor: '#2f7de0',
  },
  or: {
    name: 'אור', age: 8, skin: '#f6d2b8', hair: '#c8914e', eyes: '#6a8aa6', glasses: false, hairStyle: 'longCurly',
    outfit: { shirt: '#f2a7c3', pants: '#cdb894', shoes: '#b98a5a', pantsLong: true },
    scale: 0.95, face: 'assets/face-or.jpg', concept: 'assets/or-3.png', vehicleColor: '#e8508a',
  },
  shai: {
    name: 'שי', age: 3, skin: '#f7d3bd', hair: '#6e4426', eyes: '#6f8796', glasses: false, hairStyle: 'puffy',
    outfit: { shirt: '#f0646c', pants: '#f3b8d0', shoes: '#f7c4d4', pantsLong: true },
    scale: 0.68, face: 'assets/face-shai.jpg', concept: 'assets/shai-3.png', vehicleColor: '#ff9a3c', toddler: true,
  },
};

const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, ...o });
const skinMat = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffb3a0'), clearcoat: 0.15 });

function capsule(r, len, m) {
  const g = new THREE.CapsuleGeometry(r, len, 6, 14);
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; return mesh;
}
// limb whose pivot sits at its top end
function limb(r, len, m) {
  const pivot = new THREE.Group();
  const c = capsule(r, len, m); c.position.y = -len / 2 - r * 0.5; pivot.add(c);
  pivot.userData.mesh = c;
  return pivot;
}

export class Character {
  constructor(kidId, wardrobe = {}) {
    this.id = kidId;
    this.def = KIDS[kidId];
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.t = Math.random() * 10;
    this.anim = 'idle';
    this.speed = 0;
    this.build();
    this.applyWardrobe(wardrobe);
  }

  build() {
    const d = this.def;
    const B = this.body;
    const toddler = !!d.toddler;
    const headR = toddler ? 0.62 : 0.56;
    const torsoLen = toddler ? 0.35 : 0.55;
    const legLen = toddler ? 0.32 : 0.62;
    const armLen = toddler ? 0.36 : 0.5;
    this.dims = { headR, torsoLen, legLen };

    this.mShirt = mat(d.outfit.shirt);
    this.mPants = mat(d.outfit.pants, { clearcoat: 0.2, roughness: 0.7 });
    this.mShoes = mat(d.outfit.shoes);
    this.mSkin = skinMat(d.skin);
    this.mHair = new THREE.MeshPhysicalMaterial({ color: d.hair, roughness: 0.5, clearcoat: 0.35, sheen: 0.8, sheenColor: new THREE.Color('#ffd9a0') });

    const hipY = legLen + 0.32;
    // legs
    this.legs = [];
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(0.17 * s, hipY, 0);
      const thigh = capsule(0.15, legLen * 0.35, this.mPants); thigh.position.y = -legLen * 0.25; leg.add(thigh);
      const shin = capsule(0.12, legLen * 0.45, d.outfit.pantsLong ? this.mPants : this.mSkin); shin.position.y = -legLen * 0.62; leg.add(shin);
      this.shins = this.shins || []; this.shins.push(shin);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10), this.mShoes);
      shoe.scale.set(1, 0.7, 1.55); shoe.position.set(0, -legLen - 0.12, 0.07); shoe.castShadow = true; leg.add(shoe);
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16), mat('#ffffff'));
      sole.scale.z = 1.5; sole.position.set(0, -legLen - 0.21, 0.07); leg.add(sole);
      B.add(leg); this.legs.push(leg);
    }
    // hips/shorts
    const hips = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 12), this.mPants);
    hips.scale.set(1.05, 0.6, 0.85); hips.position.y = hipY; hips.castShadow = true; B.add(hips);

    // torso
    this.torso = new THREE.Group();
    this.torso.position.y = hipY + 0.05;
    B.add(this.torso);
    const chest = capsule(toddler ? 0.34 : 0.3, torsoLen, this.mShirt);
    chest.scale.set(1.08, 1, 0.82); chest.position.y = torsoLen / 2 + 0.12; this.torso.add(chest);
    this.chest = chest;
    const shoulderY = torsoLen + 0.25;

    // arms
    this.arms = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set((toddler ? 0.4 : 0.38) * s, shoulderY, 0);
      const upper = capsule(0.11, armLen * 0.4, this.mShirt); upper.position.y = -armLen * 0.22; arm.add(upper);
      const fore = capsule(0.095, armLen * 0.42, this.mSkin); fore.position.y = -armLen * 0.62; arm.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), this.mSkin); hand.position.y = -armLen - 0.05; hand.castShadow = true; arm.add(hand);
      arm.rotation.z = 0.12 * s;
      this.torso.add(arm); this.arms.push(arm);
      arm.userData.hand = hand;
    }

    // head
    this.head = new THREE.Group();
    this.head.position.y = shoulderY + headR + 0.08;
    this.torso.add(this.head);
    const neck = capsule(0.1, 0.12, this.mSkin); neck.position.y = shoulderY + 0.06; this.torso.add(neck);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(headR, 32, 24), this.mSkin);
    skull.scale.set(1, 1.02, 0.96); skull.castShadow = true; this.head.add(skull);
    // ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.2, 12, 8), this.mSkin);
      ear.scale.set(0.6, 1, 0.8); ear.position.set(headR * 0.98 * s, -0.02, 0); this.head.add(ear);
    }
    // eyes: big, glossy, with highlights
    const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, clearcoat: 1 });
    const iris = new THREE.MeshPhysicalMaterial({ color: d.eyes, roughness: 0.15, clearcoat: 1 });
    const pupil = new THREE.MeshBasicMaterial({ color: '#111111' });
    const glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.eyes = [];
    const eyeR = headR * (toddler ? 0.25 : 0.22);
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(headR * 0.36 * s, headR * 0.08, headR * 0.82);
      const w = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 20, 16), white); w.scale.z = 0.55; e.add(w);
      const ir = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.66, 18, 14), iris); ir.position.z = eyeR * 0.3; ir.scale.z = 0.5; e.add(ir);
      const p = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.36, 14, 10), pupil); p.position.z = eyeR * 0.5; p.scale.z = 0.4; e.add(p);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.14, 8, 6), glint); gl.position.set(eyeR * 0.22 * s * -1 + eyeR * 0.15, eyeR * 0.25, eyeR * 0.62); e.add(gl);
      this.head.add(e); this.eyes.push(e);
      // eyebrow
      const brow = capsule(0.025, eyeR * 1.1, new THREE.MeshStandardMaterial({ color: d.hair, roughness: 0.8 }));
      brow.rotation.z = Math.PI / 2 + 0.12 * s; brow.position.set(headR * 0.36 * s, headR * 0.42, headR * 0.84); this.head.add(brow);
    }
    // nose, smile, cheeks
    const nose = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.09, 12, 8), this.mSkin); nose.position.set(0, -headR * 0.1, headR * 0.98); this.head.add(nose);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(headR * 0.22, headR * 0.035, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#b5434f', roughness: 0.5 }));
    smile.rotation.z = Math.PI; smile.position.set(0, -headR * 0.26, headR * 0.9); smile.scale.y = 0.75; this.head.add(smile);
    this.smile = smile;
    const blush = new THREE.MeshStandardMaterial({ color: '#ff8f8f', transparent: true, opacity: 0.35, roughness: 1 });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.14, 12, 8), blush); c.scale.z = 0.3; c.position.set(headR * 0.56 * s, -headR * 0.18, headR * 0.78); this.head.add(c); }

    this.buildHair();
    if (d.glasses) this.buildGlasses('#1d1d24', 'baseGlasses');

    // accessory slots
    this.slots = {
      head: new THREE.Group(), face: new THREE.Group(), back: new THREE.Group(), hand: new THREE.Group(),
    };
    this.slots.head.position.y = headR * 0.85; this.head.add(this.slots.head);
    this.slots.face.position.set(0, headR * 0.08, headR * 0.9); this.head.add(this.slots.face);
    this.slots.back.position.set(0, torsoLen * 0.6 + 0.1, -0.32); this.torso.add(this.slots.back);
    this.arms[1].userData.hand.add(this.slots.hand);

    // ground shadow blob (soft, helps readability on Xbox)
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; this.root.add(blob);

    this.body.scale.setScalar(d.scale);
  }

  buildHair() {
    const d = this.def, r = this.dims.headR;
    const hair = new THREE.Group();
    const curl = new THREE.IcosahedronGeometry(1, 2);
    const add = (x, y, z, s) => { const m = new THREE.Mesh(curl, this.mHair); m.position.set(x, y, z); m.scale.setScalar(s); m.castShadow = true; hair.add(m); };
    // cap of curls over the top and back of the head
    const cap = d.hairStyle === 'short' ? 42 : 56;
    for (let i = 0; i < cap; i++) {
      const phi = Math.acos(1 - (i + 0.5) / cap * 1.25);
      const th = i * 2.39996;
      const x = Math.sin(phi) * Math.cos(th), y = Math.cos(phi), z = Math.sin(phi) * Math.sin(th);
      if (z > 0.55 && y < 0.55) continue; // keep the face clear
      const k = d.hairStyle === 'short' ? 1.02 : 1.06;
      add(x * r * k, y * r * k + 0.04, z * r * k - 0.02, r * (d.hairStyle === 'short' ? 0.26 : 0.3));
    }
    if (d.hairStyle === 'short') {
      // tousled fringe
      for (let i = 0; i < 6; i++) add((i - 2.5) * r * 0.18, r * 0.72 + Math.sin(i) * 0.03, r * 0.62, r * 0.22);
      add(r * 0.1, r * 1.05, r * 0.2, r * 0.25);
    }
    if (d.hairStyle === 'longCurly') {
      // cascading curls down the back and over the shoulders
      for (let row = 0; row < 7; row++) {
        const y = r * 0.3 - row * r * 0.33;
        const n = 7 + row;
        for (let i = 0; i < n; i++) {
          const a = Math.PI * 0.15 + (i / (n - 1)) * Math.PI * 0.7 + Math.PI;
          const rad = r * (1.0 + row * 0.04);
          add(Math.cos(a) * rad * -1, y, Math.sin(a) * rad * 0.9 - (row > 2 ? 0.05 : 0), r * (0.27 - row * 0.008));
        }
      }
      // side curls framing the face
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) add(s * r * (0.95 + k * 0.02), r * 0.25 - k * r * 0.3, r * 0.3 - k * 0.02, r * 0.24);
      // fringe
      for (let i = 0; i < 5; i++) add((i - 2) * r * 0.22, r * 0.78, r * 0.55, r * 0.22);
      this.hairSwing = true;
    }
    if (d.hairStyle === 'puffy') {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        add(Math.cos(a) * r * 1.12, r * 0.05 + Math.sin(i * 1.7) * r * 0.25, Math.sin(a) * r * 0.95 - r * 0.15, r * 0.3);
      }
      for (let i = 0; i < 5; i++) add((i - 2) * r * 0.22, r * 0.8, r * 0.5, r * 0.22);
    }
    this.head.add(hair);
    this.hair = hair;
  }

  buildGlasses(color, key, shaded = false) {
    const r = this.dims.headR;
    const g = new THREE.Group();
    const frame = mat(color, { roughness: 0.25, clearcoat: 1 });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: shaded ? '#222' : '#cfe8ff', transparent: true, opacity: shaded ? 0.85 : 0.12, roughness: 0.05, clearcoat: 1 });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.26, r * 0.035, 10, 28), frame);
      ring.position.set(r * 0.37 * s, r * 0.08, r * 1.0); g.add(ring);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.25, 24), lensMat); lens.position.copy(ring.position); lens.position.z += 0.005; g.add(lens);
      const arm = capsule(0.018, r * 0.8, frame); arm.rotation.x = Math.PI / 2; arm.position.set(r * 0.64 * s, r * 0.1, r * 0.55); g.add(arm);
    }
    const bridge = capsule(0.02, r * 0.15, frame); bridge.rotation.z = Math.PI / 2; bridge.position.set(0, r * 0.12, r * 1.02); g.add(bridge);
    this.head.add(g);
    this[key] = g;
    return g;
  }

  applyWardrobe(w) {
    const d = this.def;
    this.mShirt.color.set(w.shirt || d.outfit.shirt);
    this.mPants.color.set(w.pants || d.outfit.pants);
    this.mShoes.color.set(w.shoes || d.outfit.shoes);
    for (const k of Object.keys(this.slots)) this.slots[k].clear();
    if (w.hat) this.slots.head.add(makeAccessory(w.hat, this.dims.headR));
    if (w.glasses) { if (this.baseGlasses) this.baseGlasses.visible = false; this.slots.face.add(makeAccessory(w.glasses, this.dims.headR)); }
    else if (this.baseGlasses) this.baseGlasses.visible = true;
    if (w.back) this.slots.back.add(makeAccessory(w.back, this.dims.headR));
    if (w.hand) this.slots.hand.add(makeAccessory(w.hand, this.dims.headR));
    this.wardrobe = { ...w };
  }

  // state: {moving, speed (0..1), airborne, driving, cheer}
  update(dt, state) {
    this.t += dt;
    const t = this.t;
    const B = this.body;
    let swing = 0, bob = 0;
    if (state.driving) {
      this.legs.forEach((l) => { l.rotation.x = -1.35; });
      this.arms.forEach((a, i) => { a.rotation.x = -1.1; a.rotation.z = 0.15 * (i ? 1 : -1); });
      B.position.y = 0;
      this.torso.rotation.x = 0.05;
      this.head.rotation.y = Math.sin(t * 0.7) * 0.1;
      return;
    }
    if (state.airborne) {
      this.legs[0].rotation.x = -0.7; this.legs[1].rotation.x = 0.3;
      this.arms[0].rotation.x = -2.4; this.arms[1].rotation.x = -2.6;
      this.arms[0].rotation.z = -0.4; this.arms[1].rotation.z = 0.4;
      this.torso.rotation.x = 0.06;
    } else if (state.moving) {
      const f = 5 + state.speed * 6;
      swing = Math.sin(t * f) * (0.35 + state.speed * 0.45);
      bob = Math.abs(Math.cos(t * f)) * 0.08 * (0.5 + state.speed);
      this.legs[0].rotation.x = swing; this.legs[1].rotation.x = -swing;
      this.arms[0].rotation.x = -swing * 0.9; this.arms[1].rotation.x = swing * 0.9;
      this.arms[0].rotation.z = -0.12; this.arms[1].rotation.z = 0.12;
      this.torso.rotation.x = 0.08 * state.speed;
    } else if (state.cheer) {
      const c = Math.sin(t * 10);
      this.arms[0].rotation.x = -2.8; this.arms[1].rotation.x = -2.8;
      this.arms[0].rotation.z = -0.5 + c * 0.2; this.arms[1].rotation.z = 0.5 - c * 0.2;
      bob = Math.abs(Math.sin(t * 8)) * 0.35;
      this.legs.forEach((l) => { l.rotation.x *= 0.8; });
    } else {
      // idle: breathing + small weight shift
      const br = Math.sin(t * 2);
      this.legs.forEach((l) => { l.rotation.x *= 0.85; });
      this.arms[0].rotation.x = br * 0.04; this.arms[1].rotation.x = -br * 0.04;
      this.arms[0].rotation.z = -0.12 - br * 0.03; this.arms[1].rotation.z = 0.12 + br * 0.03;
      this.chest.scale.y = 1 + br * 0.015;
      this.torso.rotation.x *= 0.9;
      this.head.rotation.y = Math.sin(t * 0.6) * 0.25;
      this.head.rotation.x = Math.sin(t * 0.9) * 0.05;
    }
    if (state.moving) this.head.rotation.y *= 0.9;
    B.position.y = bob;
    if (this.hairSwing) this.hair.rotation.x = -swing * 0.06 + (state.airborne ? 0.15 : 0);
    // blink
    const blink = (t % 3.7) < 0.12 ? 0.1 : 1;
    this.eyes.forEach((e) => { e.scale.y = blink; });
  }
}

// ---------- accessories ----------
export const SHOP = [
  { id: 'cap', slot: 'hat', name: 'כובע מצחייה', price: 10, icon: '🧢' },
  { id: 'crown', slot: 'hat', name: 'כתר', price: 40, icon: '👑' },
  { id: 'cowboy', slot: 'hat', name: 'כובע בוקרים', price: 25, icon: '🤠' },
  { id: 'flower', slot: 'hat', name: 'זר פרחים', price: 15, icon: '🌸' },
  { id: 'beanie', slot: 'hat', name: 'כובע גרב', price: 12, icon: '🧶' },
  { id: 'sunglasses', slot: 'glasses', name: 'משקפי שמש', price: 15, icon: '🕶️' },
  { id: 'starglasses', slot: 'glasses', name: 'משקפי כוכב', price: 30, icon: '⭐' },
  { id: 'backpack', slot: 'back', name: 'תיק טיולים', price: 10, icon: '🎒' },
  { id: 'wings', slot: 'back', name: 'כנפיים', price: 50, icon: '🦋' },
  { id: 'cape', slot: 'back', name: 'גלימת גיבור', price: 35, icon: '🦸' },
  { id: 'wand', slot: 'hand', name: 'שרביט קסמים', price: 30, icon: '🪄' },
  { id: 'balloon', slot: 'hand', name: 'בלון', price: 8, icon: '🎈' },
];
export const COLORS = {
  shirt: ['#7fb2ea', '#f2a7c3', '#f0646c', '#ffd23f', '#6cd17a', '#b07cff', '#ffffff', '#ff8a3d'],
  pants: ['#d8c39a', '#3d5a99', '#f3b8d0', '#555c66', '#9bd4ff', '#c0392b'],
  shoes: ['#d8343a', '#ffffff', '#f7c4d4', '#2b2b2b', '#2f7de0', '#ffd23f'],
};

function makeAccessory(id, r) {
  const g = new THREE.Group();
  const m = (c, o) => mat(c, o);
  switch (id) {
    case 'cap': {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m('#e0383e'));
      dome.position.y = -r * 0.2; g.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.04, 24, 1, false, -Math.PI / 2, Math.PI), m('#e0383e'));
      brim.position.set(0, -r * 0.18, r * 0.75); brim.scale.z = 1.2; g.add(brim);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(r * 0.08, 10, 8), m('#ffffff')); btn.position.y = r * 0.74; g.add(btn);
      break;
    }
    case 'crown': {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.62, r * 0.35, 24, 1, true), m('#ffcf33', { metalness: 0.8, roughness: 0.2 }));
      band.position.y = r * 0.1; band.material.side = THREE.DoubleSide; g.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.12, r * 0.3, 8), band.material); sp.position.set(Math.cos(a) * r * 0.6, r * 0.42, Math.sin(a) * r * 0.6); g.add(sp);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.07), m(['#ff3b6b', '#3bc6ff', '#7cff6b'][i % 3], { emissive: '#330000', emissiveIntensity: 0.4 }));
        gem.position.set(Math.cos(a) * r * 0.63, r * 0.12, Math.sin(a) * r * 0.63); g.add(gem);
      }
      break;
    }
    case 'cowboy': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.05, 32), m('#b8783e')); brim.scale.x = 1.15; brim.position.y = -r * 0.05; g.add(brim);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.68, r * 0.7, 24), m('#b8783e')); top.position.y = r * 0.3; g.add(top);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.69, r * 0.69, r * 0.12, 24), m('#5a3218')); band.position.y = r * 0.04; g.add(band);
      break;
    }
    case 'flower': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.7, r * 0.05, 8, 32), m('#3fa043')); ring.rotation.x = Math.PI / 2; ring.position.y = -r * 0.05; g.add(ring);
      const cols = ['#ff5a8a', '#ffd23f', '#ffffff', '#b07cff'];
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.13, 1), m(cols[i % 4])); f.position.set(Math.cos(a) * r * 0.7, -r * 0.02, Math.sin(a) * r * 0.7); g.add(f); }
      break;
    }
    case 'beanie': {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r * 1.0, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), m('#3bb3a6', { roughness: 0.9, clearcoat: 0 })); b.position.y = -r * 0.25; g.add(b);
      const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.22, 2), m('#ffffff', { roughness: 1, clearcoat: 0 })); pom.position.y = r * 0.8; g.add(pom);
      break;
    }
    case 'sunglasses':
    case 'starglasses': {
      const star = id === 'starglasses';
      const fm = m(star ? '#ff4fa3' : '#111111', { roughness: 0.2, clearcoat: 1 });
      const lm = new THREE.MeshPhysicalMaterial({ color: star ? '#ffd23f' : '#1a1a1a', transparent: true, opacity: 0.85, roughness: 0.05, clearcoat: 1 });
      for (const s of [-1, 1]) {
        let shape;
        if (star) {
          shape = new THREE.Shape();
          for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const rr = (i % 2 ? 0.45 : 1) * r * 0.3; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
        }
        const lens = new THREE.Mesh(star ? new THREE.ShapeGeometry(shape) : new THREE.CircleGeometry(r * 0.27, 24), lm);
        lens.position.set(r * 0.37 * s, 0, r * 0.12); g.add(lens);
        if (!star) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.27, r * 0.04, 8, 24), fm); ring.position.copy(lens.position); g.add(ring); }
      }
      const br = capsule(0.02, r * 0.15, fm); br.rotation.z = Math.PI / 2; br.position.set(0, r * 0.04, r * 0.12); g.add(br);
      break;
    }
    case 'backpack': {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(r * 0.95, r * 1.1, r * 0.5), m('#6b7a3a', { roughness: 0.8, clearcoat: 0.1 }));
      g.add(bag); const pocket = new THREE.Mesh(new THREE.BoxGeometry(r * 0.6, r * 0.4, r * 0.15), bag.material); pocket.position.set(0, -r * 0.25, -r * 0.3); g.add(pocket);
      break;
    }
    case 'wings': {
      const wm = new THREE.MeshPhysicalMaterial({ color: '#b48cff', transparent: true, opacity: 0.75, roughness: 0.1, iridescence: 1, side: THREE.DoubleSide, emissive: '#5a2fd0', emissiveIntensity: 0.25 });
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 24), wm); w.scale.set(1, 1.4, 1); w.position.set(r * 0.75 * s, r * 0.3, -r * 0.1); w.rotation.y = 0.5 * s; g.add(w);
        const w2 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.55, 24), wm); w2.position.set(r * 0.6 * s, -r * 0.7, -r * 0.1); w2.rotation.y = 0.5 * s; g.add(w2);
      }
      g.userData.flap = true;
      break;
    }
    case 'cape': {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.4, r * 2.2, 1, 6), m('#d6263c', { side: THREE.DoubleSide, roughness: 0.6, clearcoat: 0.2 }));
      c.position.set(0, -r * 0.9, -r * 0.05); c.rotation.x = 0.15; g.add(c);
      break;
    }
    case 'wand': {
      const stick = capsule(0.03, r * 0.9, m('#2b2b2b')); stick.position.set(0, 0, r * 0.4); stick.rotation.x = Math.PI / 2; g.add(stick);
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.18), m('#ffd23f', { emissive: '#ffb300', emissiveIntensity: 0.8 })); st.position.set(0, 0, r * 0.9); g.add(st);
      break;
    }
    case 'balloon': {
      const s = capsule(0.008, r * 2.2, m('#ffffff')); s.position.y = r * 1.1; g.add(s);
      const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 20, 16), m('#ff3b6b', { clearcoat: 1, roughness: 0.1 })); b.scale.y = 1.2; b.position.y = r * 2.5; g.add(b);
      break;
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- pet that follows its owner (Gal has a curly brown puppy) ----------
export function makePuppy() {
  const g = new THREE.Group();
  const fur = new THREE.MeshPhysicalMaterial({ color: '#a8673a', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#ffcc99') });
  const curl = new THREE.IcosahedronGeometry(1, 1);
  const blob = (x, y, z, s) => { const m = new THREE.Mesh(curl, fur); m.position.set(x, y, z); m.scale.setScalar(s); m.castShadow = true; g.add(m); return m; };
  for (let i = 0; i < 9; i++) blob((i % 3 - 1) * 0.16, 0.5 + Math.floor(i / 3) * 0.06, (Math.floor(i / 3) - 1) * 0.2, 0.2);
  const head = new THREE.Group(); head.position.set(0, 0.78, 0.36); g.add(head);
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(curl, fur); const a = i * 0.9; m.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0); m.scale.setScalar(0.16); head.add(m); }
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), fur); snout.position.set(0, -0.04, 0.17); head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#111', clearcoat: 1 })); nose.position.set(0, -0.02, 0.26); head.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#111', clearcoat: 1 })); eye.position.set(0.07 * s, 0.05, 0.15); head.add(eye);
    const ear = new THREE.Mesh(curl, fur); ear.scale.set(0.08, 0.15, 0.08); ear.position.set(0.17 * s, -0.04, 0); head.add(ear);
  }
  const legs = [];
  for (const [x, z] of [[-0.14, 0.2], [0.14, 0.2], [-0.14, -0.22], [0.14, -0.22]]) { const l = capsule(0.055, 0.22, fur); l.position.set(x, 0.2, z); g.add(l); legs.push(l); }
  const tail = blob(0, 0.7, -0.38, 0.1);
  g.userData = { legs, tail, head, t: 0 };
  return g;
}
