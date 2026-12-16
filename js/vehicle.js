import * as THREE from 'three';
import { heightAt, groundNormal } from './world.js';

const glossy = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, ...o });

export class Kart {
  constructor(color, label) {
    this.root = new THREE.Group();
    this.chassis = new THREE.Group();
    this.root.add(this.chassis);
    this.heading = 0;
    this.speed = 0;
    this.steer = 0;
    this.driver = null;
    this.boost = 0;
    this.slow = 0;
    this.build(color, label);
  }

  build(color, label) {
    const C = this.chassis;
    const paint = glossy(color);
    const dark = glossy('#20232b', { metalness: 0.3 });
    const chrome = glossy('#e9eef5', { metalness: 1, roughness: 0.15 });
    // rounded body made from a stretched capsule + hood
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 1.6, 8, 20), paint);
    body.rotation.x = Math.PI / 2; body.scale.set(1.25, 1, 0.55); body.position.y = 0.75; body.castShadow = true; C.add(body);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), paint); nose.scale.set(1.2, 0.5, 0.9); nose.position.set(0, 0.85, 1.3); nose.castShadow = true; C.add(nose);
    // seat
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.3, 6, 12), glossy('#2b2f3a', { roughness: 0.6, clearcoat: 0.3 }));
    seat.position.set(0, 1.15, -0.55); seat.rotation.x = -0.25; C.add(seat);
    this.seat = new THREE.Object3D(); this.seat.position.set(0, 0.55, -0.35); C.add(this.seat);
    // steering wheel
    const wheelS = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), dark); wheelS.position.set(0, 1.45, 0.35); wheelS.rotation.x = -0.9; C.add(wheelS);
    this.steeringWheel = wheelS;
    // spoiler
    const sp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.45), paint); sp.position.set(0, 1.55, -1.45); sp.castShadow = true; C.add(sp);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.15), dark); st.position.set(0.6 * s, 1.3, -1.4); C.add(st); }
    // headlights + exhaust
    for (const s of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), glossy('#fffbe0', { emissive: '#fff2b0', emissiveIntensity: 0.9 }));
      hl.position.set(0.45 * s, 0.95, 1.85); C.add(hl);
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.4, 12), chrome); ex.rotation.x = Math.PI / 2; ex.position.set(0.35 * s, 0.6, -1.75); C.add(ex);
    }
    // number plate with the kid's name
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(4, 4, 248, 88, 20); g.fill();
    g.fillStyle = color; g.font = 'bold 64px "Varela Round", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 52);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
    plate.position.set(0, 0.75, -1.83); plate.rotation.y = Math.PI; C.add(plate);
    // wheels
    this.wheels = [];
    const tire = new THREE.MeshPhysicalMaterial({ color: '#1b1c20', roughness: 0.85 });
    for (const [x, z, front] of [[-0.95, 1.05, 1], [0.95, 1.05, 1], [-1.0, -1.05, 0], [1.0, -1.05, 0]]) {
      const pivot = new THREE.Group(); pivot.position.set(x, 0.48, z);
      const w = new THREE.Group();
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.17, 12, 24), tire); t.rotation.y = Math.PI / 2; t.castShadow = true; w.add(t);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 16), chrome); hub.rotation.z = Math.PI / 2; w.add(hub);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 10), paint); cap.rotation.z = Math.PI / 2; w.add(cap);
      pivot.add(w); C.add(pivot);
      this.wheels.push({ pivot, w, front: !!front });
    }
    // dust puffs
    this.dust = [];
    const dm = new THREE.MeshStandardMaterial({ color: '#f1e4c8', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
    for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), dm.clone()); p.visible = false; this.root.parent; this.dust.push({ m: p, life: 0 }); }
    this.dustGroup = new THREE.Group();
    this.dust.forEach((d) => this.dustGroup.add(d.m));
  }

  place(x, z, heading) {
    this.root.position.set(x, heightAt(x, z), z);
    this.heading = heading;
    this.root.rotation.y = heading;
  }

  // input: {steer -1..1, gas 0..1, brake 0..1}; resolveCollision(pos, r) pushes out of obstacles
  update(dt, input, resolveCollision, t) {
    const maxSpeed = 24 * (this.boost > 0 ? 1.45 : 1) * (this.slow > 0 ? 0.55 : 1);
    this.boost = Math.max(0, this.boost - dt);
    this.slow = Math.max(0, this.slow - dt);
    const accel = input.gas * 18 - input.brake * (this.speed > 0 ? 30 : 10);
    this.speed += accel * dt;
    this.speed -= this.speed * (input.gas > 0 ? 0.6 : 1.6) * dt;
    this.speed = THREE.MathUtils.clamp(this.speed, -8, maxSpeed);
    this.steer = THREE.MathUtils.lerp(this.steer, input.steer, Math.min(1, dt * 8));
    const turnRate = 2.4 * Math.min(1, Math.abs(this.speed) / 6) * Math.sign(this.speed || 1);
    this.heading -= this.steer * turnRate * dt;

    const p = this.root.position;
    p.x += Math.sin(this.heading) * this.speed * dt;
    p.z += Math.cos(this.heading) * this.speed * dt;
    const hit = resolveCollision(p, 1.4);
    if (hit) this.speed *= 0.5;
    // stay on land (shallow water is fine)
    const gh = heightAt(p.x, p.z);
    if (gh < -0.8) { p.x -= Math.sin(this.heading) * this.speed * dt * 1.5; p.z -= Math.cos(this.heading) * this.speed * dt * 1.5; this.speed *= -0.3; }
    p.y = THREE.MathUtils.lerp(p.y, Math.max(heightAt(p.x, p.z), -0.3), Math.min(1, dt * 12));

    // align to ground
    const n = groundNormal(p.x, p.z);
    const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    const right = new THREE.Vector3().crossVectors(n, fwd).normalize();
    const f2 = new THREE.Vector3().crossVectors(right, n).normalize();
    const m = new THREE.Matrix4().makeBasis(right, n, f2);
    const target = new THREE.Quaternion().setFromRotationMatrix(m);
    this.root.quaternion.slerp(target, Math.min(1, dt * 10));

    // juicy body motion
    this.chassis.rotation.z = THREE.MathUtils.lerp(this.chassis.rotation.z, this.steer * Math.min(1, this.speed / 15) * 0.12, dt * 6);
    this.chassis.rotation.x = THREE.MathUtils.lerp(this.chassis.rotation.x, -accel * 0.002, dt * 4);
    this.chassis.position.y = Math.sin(t * 30) * 0.015 * Math.min(1, Math.abs(this.speed) / 10);
    for (const wh of this.wheels) {
      wh.w.rotation.x += this.speed * dt / 0.5;
      if (wh.front) wh.pivot.rotation.y = -this.steer * 0.45;
    }
    this.steeringWheel.rotation.z = this.steer * 1.2;

    // dust
    if (Math.abs(this.speed) > 6 && Math.random() < dt * 30) {
      const d = this.dust.find((d) => d.life <= 0);
      if (d) {
        d.life = 0.7; d.m.visible = true;
        d.m.position.set(p.x - Math.sin(this.heading) * 1.8 + (Math.random() - 0.5), p.y + 0.3, p.z - Math.cos(this.heading) * 1.8 + (Math.random() - 0.5));
        d.m.scale.setScalar(0.5);
      }
    }
    for (const d of this.dust) {
      if (d.life <= 0) continue;
      d.life -= dt; d.m.position.y += dt * 0.8; d.m.scale.multiplyScalar(1 + dt * 1.8);
      d.m.material.opacity = Math.max(0, d.life) * 0.8;
      if (d.life <= 0) d.m.visible = false;
    }
  }
}
