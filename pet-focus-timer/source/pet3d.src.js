// 3D pets for the focus timer. Built into project/pet3d.js by build.sh.
// window.Pet3D.mount(canvas, options) draws a pet (or one food) into a plain 2D canvas.
// All canvases on a page share one WebGL renderer, which is released when nothing is moving.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PETS = {
  dragon: { body: '#17a290', dark: '#0f8275', belly: '#ffedb8', snout: '#45c4b0', accent: '#f4572f', horn: '#fff0c4', blush: '#ff7f86' },
  fox: { body: '#f06a22', dark: '#c94f14', belly: '#fff6ea', accent: '#4a2418', blush: '#ff9a8c' },
  cat: { body: '#6a559a', dark: '#46366f', belly: '#efe6fa', accent: '#ff9fb4', blush: '#e07fa8' },
  bunny: { body: '#fffafa', dark: '#e9e0f0', belly: '#ffdfe5', accent: '#ff9db0', blush: '#ffb0bb' },
};
const INK = '#1d1330';

// ---- materials
function mat(color, o = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, clearcoat: 0.18, clearcoatRoughness: 0.45, ...o }); }
// second colour painted where the GLSL expression is positive (p = position in the unmodified shape)
function painted(color, other, expr) {
  const m = mat(color), c = new THREE.Color(other);
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = 'varying vec3 vP;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 p = vP; float d = ${expr}; float w = max(fwidth(d), .004); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)}), smoothstep(-w, w, d)); }`);
  };
  m.customProgramCacheKey = () => expr + other;
  return m;
}

// ---- shapes
const add = (parent, geo, m, pos, scale, rot) => {
  const o = new THREE.Mesh(geo, m);
  if (pos) o.position.set(...pos);
  if (scale) o.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
  if (rot) o.rotation.set(...rot);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
};
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const ball = (n = 48) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7));
const lathe = (pts, n = 56) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), n);
const spike = (r, h) => lathe([[r, 0], [r * 0.86, h * 0.3], [r * 0.5, h * 0.72], [r * 0.2, h * 0.95], [0, h]], 32);
function plate(draw, depth = 0.05, bevel = 0.05) {
  const s = new THREE.Shape(); draw(s);
  return new THREE.ExtrudeGeometry(s, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 14 });
}
// tube with a changing radius along a curve
function limb(points, radius, a = 0, b = 1, rings = 44, sides = 24) {
  const curve = new THREE.CatmullRomCurve3(points), fr = curve.computeFrenetFrames(rings), pos = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const t = a + ((b - a) * i) / rings, c = curve.getPoint(t), k = Math.round(t * rings), r = Math.max(0.0001, radius(t));
    for (let j = 0; j <= sides; j++) {
      const q = (j / sides) * Math.PI * 2, n = fr.normals[k].clone().multiplyScalar(Math.cos(q) * r).addScaledVector(fr.binormals[k], Math.sin(q) * r).add(c);
      pos.push(n.x, n.y, n.z);
      if (i < rings && j < sides) { const u = i * (sides + 1) + j, v = u + sides + 1; idx.push(u, u + 1, v, v, u + 1, v + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// front surface of a set of ellipsoids [cx,cy,cz,rx,ry,rz]: point and normal at x,y
function front(ells, x, y) {
  let z = -9, n = V(0, 0, 1);
  for (const [cx, cy, cz, rx, ry, rz] of ells) {
    const u = (x - cx) / rx, v = (y - cy) / ry, k = 1 - u * u - v * v;
    if (k <= 0) continue;
    const zz = cz + rz * Math.sqrt(k);
    if (zz > z) { z = zz; n = V(u / rx, v / ry, Math.sqrt(k) / rz).normalize(); }
  }
  return { p: V(x, y, z), n };
}
const stick = (o, at, lift = 0) => { o.position.copy(at.p).addScaledVector(at.n, lift); o.quaternion.setFromUnitVectors(V(0, 0, 1), at.n); return o; };
const line = (parent, ells, pts, r, m) => {
  const c = new THREE.CatmullRomCurve3(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(24).map((p) => { const f = front(ells, p.x, p.y); return f.p.addScaledVector(f.n, r * 0.35); }));
  const o = add(parent, new THREE.TubeGeometry(c, 40, r, 10), m);
  for (const e of [c.getPoint(0), c.getPoint(1)]) add(parent, ball(12), m, e.toArray(), r);
  return o;
};

// ---- the pet
function buildPet(kind, stage, mood) {
  const C = PETS[kind], i = stage - 1, S = {};
  const b = [0.55, 0.7, 0.85, 1, 1.12][i], h = [1, 1, 1, 0.95, 0.9][i], g = [0.45, 0.7, 0.9, 1.05, 1.15][i];
  const root = new THREE.Group(), body = group(root), sm = mat(C.body), dk = mat(C.dark), ac = mat(C.accent), be = mat(C.belly);
  body.scale.setScalar(b); S.body = body; S.b = b;
  add(body, lathe([[0, 0], [0.62, 0.01], [0.93, 0.17], [1.02, 0.5], [0.94, 0.95], [0.76, 1.4], [0.56, 1.78], [0.3, 2.0], [0, 2.05]]), painted(C.body, C.belly, 'min(p.z, 1. - length(vec2(p.x / .66, (p.y - .74) / .74)))'), null, [1, 1, 0.9]);
  const arm = (s) => { const a = group(body, s * 0.66, 1.42, 0.2); add(a, new THREE.CapsuleGeometry(0.2, 0.46, 10, 24), sm, [0, -0.36, 0]); return a; };
  S.armL = arm(-1); S.armR = arm(1);
  for (const s of [-1, 1]) add(body, ball(), sm, [s * 0.52, 0.17, 0.62], [0.36, 0.2, 0.46], [0, s * 0.2, 0]);

  // tail
  const tail = group(body, 0.35, 0.3, -0.5); tail.scale.setScalar(Math.max(0.72, g) / b * 0.92); S.tail = tail;
  if (kind === 'fox') {
    const p = [V(0, 0, 0), V(0.85, -0.08, -0.05), V(1.42, 0.55, 0), V(1.32, 1.5, 0.05)], r = (t) => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.75) * (0.55 + 0.55 * t);
    add(tail, limb(p, r, 0, 0.72), sm); add(tail, limb(p, r, 0.72, 1), be);
  } else if (kind === 'cat') {
    const p = [V(0, 0, 0), V(0.75, -0.1, 0), V(1.22, 0.4, 0), V(1.1, 0.98, 0), V(1.42, 1.36, 0.05)];
    add(tail, limb(p, (t) => 0.17 * Math.min(1, Math.sqrt((1 - t) * 14))), sm);
  } else if (kind === 'dragon') {
    const p = [V(-0.1, 0, 0), V(0.75, -0.16, 0.1), V(1.35, -0.02, 0.3), V(1.52, 0.6, 0.4)];
    add(tail, limb(p, (t) => 0.4 * (1 - t) + 0.08), sm);
    add(tail, plate((s) => { s.moveTo(0, -0.05); s.quadraticCurveTo(0.42, -0.02, 0.34, 0.2); s.quadraticCurveTo(0.12, 0.3, 0, 0.62); s.quadraticCurveTo(-0.12, 0.3, -0.34, 0.2); s.quadraticCurveTo(-0.42, -0.02, 0, -0.05); }), ac, [1.52, 0.6, 0.37], null, [0, 0, -0.12]);
  } else add(tail, ball(), be, [0.22, 0.2, -0.38], 0.4);

  if (kind === 'dragon') {
    S.wings = [-1, 1].map((s) => {
      const w = group(body, s * 0.42, 1.12, -0.6); w.scale.set(s * g / b, g / b, g / b);
      add(w, plate((q) => { q.moveTo(0, 0); q.quadraticCurveTo(0.6, 0.95, 1.75, 0.95); q.quadraticCurveTo(1.42, 0.62, 1.52, 0.22); q.quadraticCurveTo(1.14, 0.34, 0.98, -0.1); q.quadraticCurveTo(0.6, 0.06, 0.12, -0.34); }), new THREE.MeshPhysicalMaterial({ color: C.accent, roughness: 0.62, side: THREE.DoubleSide }));
      return w;
    });
  }

  // head: origin at the neck, skull centre 0.8 above it
  const neck = 1.8 - 1.96 * (1 - b), head = group(root, 0, neck, 0.02); head.scale.setScalar(h); S.head = head; S.neck = neck;
  const f = group(head, 0, 0.8, 0), skull = [0, 0, 0, 1.24, 1.04, 1.1];
  const muz = { dragon: [[0, -0.46, 0.66, 0.78, 0.42, 0.62]], fox: [[0, -0.36, 0.78, 0.46, 0.33, 0.6]], cat: [[-0.19, -0.4, 0.84, 0.31, 0.26, 0.34], [0.19, -0.4, 0.84, 0.31, 0.26, 0.34]], bunny: [[-0.17, -0.4, 0.86, 0.28, 0.23, 0.3], [0.17, -0.4, 0.86, 0.28, 0.23, 0.3]] }[kind];
  const face = [skull, ...muz];
  const paint = { dragon: null, bunny: null, fox: 'min(p.z + .15, -.36 + .34 * smoothstep(.02, .55, abs(p.x)) - p.y)', cat: 'min(min(p.y - .58 - abs(p.x) * .25, p.z + .2), max(.05 - abs(p.x), .045 - abs(abs(p.x) - .24)))' }[kind];
  add(f, ball(96), paint ? painted(C.body, kind === 'fox' ? C.belly : C.dark, paint) : sm, null, skull.slice(3));
  const mm = kind === 'dragon' ? mat(C.snout) : be;
  for (const e of muz) add(f, ball(), mm, e.slice(0, 3), e.slice(3));

  // eyes
  const eye = mat(INK, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  S.eyes = [];
  for (const s of [-1, 1]) {
    if (mood === 'happy') { line(f, face, [[s * 0.56 - 0.2, -0.05], [s * 0.56 - 0.1, 0.1], [s * 0.56, 0.15], [s * 0.56 + 0.1, 0.1], [s * 0.56 + 0.2, -0.05]], 0.052, eye); continue; }
    const e = group(f); stick(e, front([skull], s * 0.54, 0.0));
    add(e, ball(), eye, [0, 0, 0], [0.19, 0.245, 0.09]);
    add(e, ball(16), white, [-0.06, 0.09, 0.075], [0.062, 0.07, 0.03]).castShadow = false;
    add(e, ball(12), white, [0.06, -0.08, 0.075], 0.026).castShadow = false;
    S.eyes.push(e);
    if (mood === 'sad') line(f, face, [[s * 0.76, 0.32], [s * 0.6, 0.41], [s * 0.42, 0.46]], 0.045, eye);
  }
  for (const s of [-1, 1]) stick(add(f, ball(24), mat(C.blush, { roughness: 0.9, clearcoat: 0 }), null, [0.2, 0.125, 0.025]), front([skull], s * 0.9, -0.31)).castShadow = false;

  // nose and mouth
  const tip = { fox: [0, -0.2], cat: [0, -0.27], bunny: [0, -0.27] }[kind];
  if (tip) { const at = front(face, ...tip); add(f, ball(24), mat(kind === 'fox' ? INK : kind === 'cat' ? '#ff8fa6' : '#f2738c', { roughness: 0.3 }), [0, tip[1], (kind === 'fox' ? at.p.z : 1.12)], kind === 'fox' ? [0.15, 0.11, 0.1] : [0.11, 0.08, 0.08]); }
  else for (const s of [-1, 1]) stick(add(f, ball(16), dk, null, [0.055, 0.045, 0.03]), front(face, s * 0.2, -0.24));
  const my = kind === 'dragon' ? -0.52 : -0.47;
  if (mood === 'happy') {
    const at = front(face, muz.length > 1 ? 0.1 : 0, my - 0.03); at.p.x = 0; at.n = V(0, -0.25, 1).normalize(); const o = group(f); stick(o, at, 0.01);
    add(o, new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#7c1836', { side: THREE.DoubleSide, roughness: 0.8 }), [0, 0.02, 0], [0.24, 0.26, 0.09]);
    add(o, ball(24), mat('#ff7d8f'), [0, -0.15, 0.035], [0.13, 0.075, 0.06]);
  } else if (mood === 'sad') line(f, face, [[-0.17, my - 0.12], [0, my - 0.02], [0.17, my - 0.12]], 0.034, eye);
  else for (const s of [-1, 1]) line(f, face, [0, 0.045, 0.115, 0.185, 0.23].map((x, k) => [s * x, my - [0, 0.07, 0.1, 0.07, 0][k]]), 0.032, eye);

  // ears, horns
  S.ears = [];
  if (kind === 'fox' || kind === 'cat') for (const s of [-1, 1]) {
    const e = group(f, s * 0.72, 0.56, -0.05), H = kind === 'fox' ? 1.08 : 0.82, R = kind === 'fox' ? 0.46 : 0.47;
    e.rotation.set(-0.05, 0, -s * 0.36); e.userData.z = e.rotation.z;
    add(e, spike(R, H), sm, null, [1, 1, 0.5]); add(e, spike(R * 0.64, H * 0.72), ac, [0, 0.12, 0.13], [1, 1, 0.42]); S.ears.push(e);
  }
  if (kind === 'bunny') for (const s of [-1, 1]) {
    const e = group(f, s * 0.44, 0.78, -0.08); e.rotation.z = -s * 0.14; e.userData.z = e.rotation.z; e.scale.setScalar(0.72 + g * 0.28);
    add(e, ball(), sm, [0, 0.78, 0], [0.29, 0.95, 0.17]); add(e, ball(), ac, [0, 0.78, 0.1], [0.165, 0.72, 0.09]); S.ears.push(e);
  }
  if (kind === 'dragon') {
    const k = 0.55 + g * 0.45, horn = mat(C.horn);
    for (const s of [-1, 1]) {
      const o = group(f, s * 0.52, 0.8, -0.05); o.scale.setScalar(k);
      add(o, limb([V(0, -0.1, 0), V(s * 0.2, 0.32, -0.02), V(s * 0.16, 0.85, 0)], (t) => 0.23 * (1 - t) + 0.02), horn);
      const e = group(f, s * 1.1, 0.02, -0.05); e.scale.x = s; e.userData.z = 0;
      add(e, plate((q) => { q.moveTo(0, 0.2); q.lineTo(0.5, 0.42); q.quadraticCurveTo(0.3, 0.06, 0.5, -0.28); q.lineTo(-0.02, -0.2); }, 0.05, 0.06), ac, [0, 0, 0], null, [0, 0.35, 0]); S.ears.push(e);
    }
    [[0.96, 0.42, 1], [1.04, -0.05, 1.1], [0.9, -0.5, 0.95]].forEach(([y, z, q]) => add(f, spike(0.2 * q, 0.46 * q), ac, [0, y - 0.1, z], [0.55, 1, 1], [z > 0.3 ? 0.35 : z < -0.3 ? -0.45 : 0, 0, 0]));
  }

  // scarf from "Big" onwards
  if (stage >= 4) {
    const s = group(root, 0, neck - 0.17, 0.04), red = mat('#e0344f', { roughness: 0.85, clearcoat: 0 });
    add(s, new THREE.TorusGeometry(0.68, 0.2, 20, 60), red, null, [1, 0.95, 0.9], [Math.PI / 2, 0, 0]).scale.z = 0.85;
    add(s, new THREE.CapsuleGeometry(0.17, 0.5, 8, 20), red, [0.42, -0.36, 0.72], [1, 1, 0.45], [-0.12, 0, 0.16]);
  }
  root.userData = S;
  return root;
}

// ---- food and bowl
function buildFood(kind) {
  const g = new THREE.Group();
  if (kind === 'berries') {
    [['#4a5be0', -0.26, 0.24, 0], ['#3946bd', 0.26, 0.26, 0.02], ['#6574f2', 0.02, 0.28, 0.3], ['#4a5be0', 0, 0.58, 0.05]].forEach(([c, x, y, z]) => add(g, ball(28), mat(c, { roughness: 0.4 }), [x, y, z], 0.29));
    add(g, plate((s) => { s.moveTo(0, 0); s.quadraticCurveTo(0.05, 0.3, 0.42, 0.3); s.quadraticCurveTo(0.36, 0, 0, 0); }, 0.02, 0.02), mat('#2e9e62'), [0.03, 0.82, 0.05]);
  } else if (kind === 'fish') {
    const f = group(g, -0.1, 0.34, 0); f.rotation.z = 0.12; f.scale.setScalar(0.92);
    add(f, ball(), painted('#f26a5e', '#ffd9c9', 'min(.0 - p.y - .25, 1.)'), [-0.08, 0, 0], [0.62, 0.32, 0.2]);
    add(f, plate((s) => { s.moveTo(0, 0); s.lineTo(0.34, 0.27); s.quadraticCurveTo(0.24, 0, 0.34, -0.27); s.lineTo(0, 0); }, 0.03, 0.05), mat('#cc4338'), [0.46, 0, -0.02]);
    for (const s of [-1, 1]) add(f, ball(12), mat(INK, { roughness: 0.2 }), [-0.45, 0.07, s * 0.13], 0.05);
    for (const x of [-0.12, 0.08, 0.26]) add(f, new THREE.TorusGeometry(0.2, 0.022, 8, 24, 1.5), mat('#c23d33'), [x, 0.02, 0.05], [0.6, 1, 1], [0, 0.2, 0.9]);
  } else if (kind === 'cake') {
    const tri = (a) => (s) => { s.moveTo(-0.5 * a, -0.36 * a); s.lineTo(0.5 * a, 0); s.lineTo(-0.5 * a, 0.36 * a); };
    const lay = (y, hgt, c, a = 1) => add(g, plate(tri(a), hgt, 0.03), mat(c), [0, y, 0], null, [-Math.PI / 2, 0, 0.5]);
    lay(0.04, 0.16, '#ffe2a0'); lay(0.25, 0.05, '#ff7d98', 1.03); lay(0.34, 0.16, '#ffe2a0'); lay(0.55, 0.08, '#ff9db2', 1.05);
    add(g, ball(28), mat('#d92f4b', { roughness: 0.2 }), [-0.18, 0.78, 0.08], 0.14);
  } else {
    add(g, plate((s) => { s.moveTo(-0.34, 0.1); s.lineTo(0.34, 0.1); s.quadraticCurveTo(0.46, 0.12, 0.4, 0.26); s.lineTo(0.09, 0.72); s.quadraticCurveTo(0, 0.82, -0.09, 0.72); s.lineTo(-0.4, 0.26); s.quadraticCurveTo(-0.46, 0.12, -0.34, 0.1); }, 0.24, 0.1), mat('#ffffff', { roughness: 0.9, clearcoat: 0 }), [0, 0, -0.12]);
    add(g, plate((s) => { s.moveTo(-0.14, 0); s.lineTo(0.14, 0); s.lineTo(0.14, 0.4); s.lineTo(-0.14, 0.4); }, 0.46, 0.012), mat('#1c2b26', { roughness: 0.75 }), [0, -0.012, -0.23]);
  }
  return g;
}
const PILE = [[-0.66, 0.6, 0.1], [0.66, 0.6, 0.1], [0, 0.56, 0.62], [0, 0.6, -0.5], [-0.36, 0.82, -0.12], [0.38, 0.82, -0.14], [0.62, 0.72, 0.46], [-0.6, 0.72, 0.46], [0.02, 0.98, 0.2]];
const bowlGeo = () => lathe([[0, 0.02], [0.55, 0.0], [0.7, 0.05], [1.05, 0.34], [1.26, 0.8], [1.3, 0.87], [1.24, 0.88], [1.16, 0.78], [0.9, 0.38], [0.5, 0.2], [0, 0.18]], 72);

// ---- shared renderer
let R = null, idle = 0, raf = 0, next = 0, cost = 0; // cost: recent drawing time per frame, in ms
const live = new Set(), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
function renderer() {
  clearTimeout(idle);
  if (R) return R;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  const p = new THREE.PMREMGenerator(r);
  R = { r, env: p.fromScene(new RoomEnvironment(), 0.04).texture };
  p.dispose();
  return R;
}
function release() {
  clearTimeout(idle);
  idle = setTimeout(() => { if (R && ![...live].some((x) => x.moving())) { R.r.dispose(); R.r.forceContextLoss(); R = null; } }, 1200);
}
function tick(now) {
  raf = 0;
  // still pictures first, one per frame
  const still = [...live].find((x) => x.dirty && !x.moving());
  if (still) still.draw(now / 1000);
  // slow graphics: draw moving pets smaller and less often, so the page itself stays quick
  if (now >= next) {
    const t0 = performance.now();
    for (const x of live) if (x.moving()) x.draw(now / 1000);
    cost += (performance.now() - t0 - cost) * 0.3; next = cost > 24 ? performance.now() + Math.min(900, cost * 4) : 0;
  }
  if ([...live].some((x) => x.dirty || x.moving())) wake(); else release();
}
function wake() { if (!raf) raf = requestAnimationFrame(tick); }
calm.addEventListener('change', () => { for (const x of live) x.dirty = true; wake(); });

// small resting movements: [yaw, pitch, roll, right arm, left arm, seconds]
const MOVES = [
  [0.5, 0.02, 0.05, 0, 0, 1.9], [-0.5, 0.02, -0.05, 0, 0, 1.9], [0, 0, 0, 0, 0, 1.6], [0.1, -0.05, 0.24, 0, 0.25, 1.8], [-0.1, -0.05, -0.24, 0.25, 0, 1.8],
  [-0.12, -0.08, 0.12, 1, 0, 2.3], [0.25, -0.2, 0.06, 0, 0, 1.6], [0, 0.16, 0, 0.35, 0.35, 1.5], [-0.32, 0.12, -0.08, 0, 0.3, 1.7],
];
const WATCH = [[0, 0.24, 0, 0, 0, 2.2], [0.14, 0.2, 0.14, 0.3, 0.3, 1.8], [0, 0.02, 0, 0, 0, 1.6], [-0.36, 0.04, -0.08, 0, 0, 1.7], [0.36, 0.04, 0.08, 0, 0, 1.7], [-0.1, 0.2, -0.16, 0.4, 0, 1.8]];

class View {
  constructor(canvas, o) { this.canvas = canvas; this.o = {}; this.foods = []; this.sp = { yaw: [0, 0], pitch: [0, 0], roll: [0, 0], armR: [0, 0], armL: [0, 0] }; this.move = MOVES[2]; this.until = 0; this.blinkAt = 1.5; live.add(this); this.set(o); }
  moving() { return !!this.o.animate && !calm.matches; }
  set(o) {
    const key = [o.food, o.pet, o.stage, o.mood, o.fit, o.set, o.silhouette, o.bowl].join();
    this.o = { ...o };
    if (key !== this.key) { this.key = key; this.build(); }
    this.pile(!this.fresh); this.fresh = false; this.dirty = true; wake();
  }
  clear() { if (this.scene) this.scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); if (m.shadow) m.shadow.dispose(); }); }
  build() {
    this.clear();
    const o = this.o, s = (this.scene = new THREE.Scene()); this.foods = []; this.fresh = true; this.pet = null; this.bowl = null;
    s.environmentIntensity = 0.55;
    const key = new THREE.DirectionalLight('#fff4e2', 2.5); key.position.set(-2.4, 9, 6.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 1, far: 24 }); s.add(key);
    const rim = new THREE.DirectionalLight('#cfd8ff', 1.3); rim.position.set(5, 4, -5); s.add(rim);
    if (o.food) { const g = buildFood(o.food); s.add(g); g.rotation.y = -0.3; this.cam(1.62, 0.43); return; }
    const stage = Math.min(5, Math.max(1, Number(o.stage) || 2)), pet = (this.pet = buildPet(o.pet in PETS ? o.pet : 'dragon', stage, o.mood || 'calm'));
    pet.scale.setScalar((o.fit === false ? [0.5, 0.66, 0.82, 0.97, 1.15] : [0.88, 0.95, 1, 1.05, 1.1])[stage - 1]);
    s.add(pet);
    if (o.silhouette) { const m = new THREE.MeshBasicMaterial({ color: o.silhouette, toneMapped: false }); pet.traverse((x) => { if (x.isMesh) { x.material = m; x.castShadow = false; } }); }
    else {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: '#1a0f33', opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    }
    if (o.set === 'bowl') { this.bowl = group(s, 0, 0, 1.95); this.bowl.scale.setScalar(0.88); add(this.bowl, bowlGeo(), new THREE.MeshPhysicalMaterial({ color: '#f0532f', roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15, side: THREE.DoubleSide })); }
    if (o.set === 'spill') {
      add(s, bowlGeo(), new THREE.MeshPhysicalMaterial({ color: '#f0532f', roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide }), [2.25, 0.92, -0.2], 0.8, [1.32, 0, 0.3]);
      [[0.95, 0.12, 2.2, 1.35, 0.3], [1.75, 0.12, 2.6, -1.5, 1.2], [2.75, 0.12, 2.1, 1.4, 2.3]].forEach(([x, y, z, rx, ry]) => { const f = buildFood(o.bowl || 'rice'); f.position.set(x, y, z); f.rotation.set(o.bowl === 'berries' ? 0 : rx, ry, 0); f.scale.setScalar(0.62); s.add(f); });
    }
    this.cam(8.12, 2.66);
  }
  // `tall` world units fit the canvas height, centred on height `mid`
  cam(tall, mid) {
    const c = (this.camera = new THREE.PerspectiveCamera(16, 1, 0.1, 80)), d = tall / 2 / Math.tan((8 * Math.PI) / 180);
    c.position.set(0, mid + d * Math.sin(0.13), d * Math.cos(0.13)); c.lookAt(0, mid, 0);
  }
  pile(drop) {
    if (!this.bowl) return;
    const n = Math.max(0, Math.min(9, this.o.count || 0));
    while (this.foods.length > n) this.bowl.remove(this.foods.pop());
    while (this.foods.length < n) {
      const i = this.foods.length, f = buildFood(this.o.bowl || 'rice'); f.scale.setScalar(0.72); f.position.set(...PILE[i]); f.rotation.set(0, [0.35, -0.35, 0.05, 0.2, 0.25, -0.3, 0.1, 0, 0.15][i], [0.12, -0.12, 0, 0, 0.06, -0.08, 0, 0, 0.05][i]);
      f.userData = { y: PILE[i][1], v: 0, up: drop && this.moving() ? 2.6 : 0 };
      this.bowl.add(f); this.foods.push(f);
    }
  }
  animate(t) {
    const P = this.pet && this.pet.userData; if (!P) return;
    const gap = Math.max(0, t - (this.last ?? t)), dt = Math.min(0.05, gap); this.last = t;
    const list = this.o.set === 'bowl' ? WATCH : MOVES;
    if (t > this.until) { let m; do m = list[Math.floor(Math.random() * list.length)]; while (m === this.move); this.move = m; this.until = t + m[5]; this.since = t; }
    const [yaw, pitch, roll, armR, armL] = this.move;
    const to = { yaw, pitch, roll, armR, armL };
    for (const k in to) { const s = this.sp[k], w = k[0] === 'a' ? 9 : 6.5; s[1] += (w * w * (to[k] - s[0]) - 2 * 0.8 * w * s[1]) * dt; s[0] += s[1] * dt; }
    const { yaw: [y], pitch: [p], roll: [r], armR: [ar], armL: [al] } = this.sp, br = Math.sin(t * 2.1);
    P.head.rotation.set(p, y, r); P.head.position.set(-r * 0.12, P.neck + br * 0.018, 0.02);
    P.body.rotation.set(0, y * 0.16, r * 0.1); P.body.scale.set(P.b * (1 + br * 0.008), P.b * (1 + br * 0.012), P.b * (1 + br * 0.014));
    const wave = ar > 0.7 ? Math.sin((t - this.since) * 11) * 0.24 * ar : 0;
    P.armR.rotation.set(-0.42 - ar * 0.35, 0, 0.3 + ar * 2.0 + wave); P.armL.rotation.set(-0.42 - al * 1.1, 0, -0.3 - al * 0.35);
    P.tail.rotation.set(0, Math.sin(t * 1.3) * 0.13, Math.sin(t * 1.9) * 0.06);
    if (P.wings) P.wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (0.38 + Math.sin(t * 1.7) * 0.13); });
    P.ears.forEach((e, i) => { e.rotation.z = e.userData.z + Math.max(0, Math.sin(t * 1.1 + i * 2.4) - 0.86) * Math.sin(t * 26) * 0.5; });
    if (t > this.blinkAt + 0.16) this.blinkAt = t + 1.8 + Math.random() * 2.6;
    const q = t > this.blinkAt ? 1 - Math.sin(((t - this.blinkAt) / 0.16) * Math.PI) * 0.92 : 1; P.eyes.forEach((e) => (e.scale.y = q));
    // food falls in real time even when frames are far apart, so pieces never hang in front of the face
    for (const f of this.foods) {
      const u = f.userData;
      for (let left = Math.min(1.5, gap); left > 0 && (u.up || u.v); left -= 1 / 60) { u.v -= 16 / 60; u.up += u.v / 60; if (u.up <= 0) { u.up = 0; u.v = u.v < -1.5 ? -u.v * 0.32 : 0; } }
      f.position.y = u.y + u.up;
    }
  }
  rest() {
    const P = this.pet && this.pet.userData; if (!P) return;
    const sad = this.o.mood === 'sad', glad = this.o.mood === 'happy', flat = this.o.silhouette;
    P.head.rotation.set(sad ? 0.2 : flat ? 0 : 0.02, flat ? 0 : sad ? 0.3 : -0.2, flat ? 0 : sad ? -0.08 : 0.05); P.head.position.y = P.neck;
    P.armR.rotation.set(-0.42, 0, glad ? 2.3 : 0.3); P.armL.rotation.set(-0.42, 0, glad ? -2.3 : -0.3);
    if (P.wings) P.wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * 0.34; });
  }
  draw(t) {
    const c = this.canvas, w = c.offsetWidth, h = c.offsetHeight;
    this.dirty = false;
    if (!w || !h) { if (this.tries = (this.tries || 0) + 1, this.tries < 200) this.dirty = true; return; }
    try {
      const { r, env } = renderer(), k = this.moving() ? (cost > 24 ? 1 : w > 520 ? 1.5 : 2) : 2, W = Math.round(w * k), H = Math.round(h * k);
      if (this.moving()) this.animate(t); else this.rest();
      const s = r.getSize(new THREE.Vector2()); if (s.x !== W || s.y !== H) r.setSize(W, H, false);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      this.camera.aspect = W / H; this.camera.updateProjectionMatrix(); this.scene.environment = env;
      r.render(this.scene, this.camera);
      const x = c.getContext('2d'); x.clearRect(0, 0, W, H); x.drawImage(r.domElement, 0, 0);
    } catch (e) { live.delete(this); if (this.o.onFail) this.o.onFail(e); }
  }
  dispose() { live.delete(this); this.clear(); release(); }
}
window.Pet3D = { mount: (canvas, o) => new View(canvas, o) };
