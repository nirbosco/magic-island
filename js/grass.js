// Instanced grass tufts with wind. Each tuft = several curved blades; color from dark root to sunlit tip.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function blade(h, w, lean, yaw) {
  const g = new THREE.PlaneGeometry(w, h, 1, 4);
  g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = Math.min(1, Math.max(0, y / h)); // clamp: a tiny negative y made pow() return NaN (white roots)
    p.setX(i, p.getX(i) * (1 - t * 0.85));          // taper to a point
    p.setZ(i, lean * t * t * h);                       // gentle curve
    const c = new THREE.Color('#2f5e1f').lerp(new THREE.Color('#a9d46a'), Math.pow(t, 1.3));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.rotateY(yaw);
  return g;
}
function tuft() {
  const parts = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const g = blade(0.28 + Math.random() * 0.32, 0.05 + Math.random() * 0.03, 0.25 + Math.random() * 0.35, Math.random() * Math.PI * 2);
    g.translate((Math.random() - 0.5) * 0.18, 0, (Math.random() - 0.5) * 0.18);
    parts.push(g);
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  // normals point up so the grass is lit like a soft lawn, not like flat cards
  const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
  return g;
}

export function grassField(scene, { count, accept, uTime }) {
  const geo = tuft();
  // matte (no specular): with every blade normal pointing up, a glossy material would mirror the low sun as white haze
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = instanceMatrix[3].xyz;
        float gust = sin(uTime * 1.3 + ip.x * 0.12 + ip.z * 0.08) * 0.5 + 0.5;
        float sway = (sin(uTime * 2.6 + ip.x * 0.9 + ip.z * 0.7) * 0.6 + gust) * 0.09 * position.y * position.y * 6.0;
        transformed.x += sway; transformed.z += sway * 0.5;
        // tufts right in front of the lens sink into the ground so they never block the view
        float camD = distance(ip.xz, cameraPosition.xz);
        transformed *= smoothstep(1.2, 3.2, camD);`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  let n = 0, guard = 0;
  while (n < count && guard++ < count * 8) {
    const r = accept();
    if (!r) continue;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28);
    const k = 0.7 + Math.random() * 0.9;
    m4.compose(p.set(r.x, r.y, r.z), q, sc.set(k, k * (0.8 + Math.random() * 0.5), k));
    mesh.setMatrixAt(n, m4);
    const tint = 0.85 + Math.random() * 0.3;
    mesh.setColorAt(n, new THREE.Color(tint * (0.95 + Math.random() * 0.1), tint, tint * 0.9));
    n++;
  }
  mesh.count = n;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
