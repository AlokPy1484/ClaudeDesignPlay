// Hindu temples as chunky map landmarks: Nagara spires, amalaka discs, kalash finials, flags, on glowing gym-style bases
import * as THREE from 'three';
import { mix } from './kit.js';
import { RING } from './places.js';

const GOLD = '#ffc933', GOLD2 = '#f0a01c', SAFFRON = '#ff8a1f', DOOR = '#6b3a3f';

// Plus-shaped, stepped cross-section used by North Indian spires
const HALF = [[1, 0], [1, .34], [.9, .34], [.9, .62], [.77, .62], [.77, .77]];
const SECTION = (() => {
  const q = [...HALF, ...HALF.slice(1, -1).reverse().map(([a, b]) => [b, a])], out = [];
  for (let k = 0; k < 4; k++) for (const [x, y] of q) { const a = k * Math.PI / 2; out.push([x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); }
  return out;
})();

function loft(rings) { // rings: [radius, y]
  const p = [], n = SECTION.length;
  for (let i = 0; i < rings.length - 1; i++) {
    const [r0, y0] = rings[i], [r1, y1] = rings[i + 1];
    for (let j = 0; j < n; j++) {
      const a = SECTION[j], b = SECTION[(j + 1) % n];
      const A = [a[0] * r0, y0, a[1] * r0], B = [b[0] * r0, y0, b[1] * r0], C = [b[0] * r1, y1, b[1] * r1], D = [a[0] * r1, y1, a[1] * r1];
      p.push(...A, ...C, ...B, ...A, ...D, ...C);
    }
  }
  const [r, y] = rings[rings.length - 1];
  for (let j = 0; j < n; j++) { const a = SECTION[j], b = SECTION[(j + 1) % n]; p.push(0, y, 0, b[0] * r, y, b[1] * r, a[0] * r, y, a[1] * r); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

function amalaka(kit, r, color, x, y, z) {
  const g = new THREE.SphereGeometry(r, 48, 8), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = .86 + .14 * Math.abs(Math.cos(a * 7)); P.setXYZ(i, P.getX(i) * k, P.getY(i) * .38, P.getZ(i) * k); }
  g.computeVertexNormals(); kit.add(g, color, x, y, z, { smooth: true });
}
export function kalash(kit, s, x, y, z, color = GOLD) {
  kit.lathe([[0, 0], [.3, 0], [.2, .12], [.42, .3], [.46, .48], [.3, .66], [.14, .74], [.26, .84], [.12, .96], [.05, 1.3], [0, 1.6]].map(([a, b]) => [a * s, b * s]), color, x, y, z, 14);
}
function flag(kit, h, x, y, z, color = SAFFRON) {
  kit.cyl(.05, .05, h, '#b9742c', x, y, z, 6);
  const g = new THREE.BufferGeometry(), L = h * .75, T = h * .5;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .03, 0, -T, .03, L, -T * .5, .03, 0, 0, -.03, L, -T * .5, -.03, 0, -T, -.03], 3)); g.computeVertexNormals();
  kit.add(g, color, x, y + h, z);
}

// The spire. R is half its width, H its height up to the amalaka
function shikhara(kit, x, y, z, R, H, col, { trim = null, top = GOLD, disc = null, flagH = 0, levels = 11, ry = 0 } = {}) {
  const rings = [], f = (t) => R * (1 - .7 * t ** 1.75);
  for (let i = 0; i < levels; i++) {
    const a = i / levels, b = (i + 1) / levels;
    rings.push([f(a), a * H], [f(a + (b - a) * .72), (a + (b - a) * .72) * H], [f(b) * .93, (a + (b - a) * .78) * H], [f(b) * .93, b * H]);
  }
  const gold = col === GOLD, base = gold ? new THREE.Color('#e98a0c') : mix(col, '#7a4a3a', .22), lite = gold ? new THREE.Color('#ffd93b') : mix(col, '#ffffff', .28), tr = trim && new THREE.Color(trim);
  kit.at(x, y, z, ry, () => {
    kit.add(loft(rings), (px, py, pz) => {
      const t = py / H, mid = Math.abs(Math.abs(px) - Math.abs(pz)) / (f(Math.min(1, t)) || 1);
      if (tr && mid > .62) return tr;
      return mix(base, lite, .15 + t * .95);
    });
    const r = f(1);
    kit.cyl(r * .72, r * .8, R * .16, base, 0, H, 0, 16);
    amalaka(kit, r * 1.35, disc || lite, 0, H + R * .24, 0);
    kalash(kit, R * .42, 0, H + R * .34, 0, top);
    if (flagH) flag(kit, flagH, r * .4, H + R * .2, 0);
  });
}
// Main spire with half-size copies leaning on each face and small ones at the corners
function cluster(kit, x, y, z, R, H, col, o = {}) {
  shikhara(kit, x, y, z, R, H, col, o);
  const sub = { ...o, flagH: 0, levels: 7 };
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    shikhara(kit, x + Math.cos(a) * R * .62, y, z + Math.sin(a) * R * .62, R * .52, H * .56, col, sub);
    shikhara(kit, x + Math.cos(a + .785) * R * 1.12, y, z + Math.sin(a + .785) * R * 1.12, R * .27, H * .34, col, { ...sub, levels: 5 });
  }
}
// Square hall with pointed-arch doorways, moulded cornice
function arch(kit, w, h, color, x, y, z, ry) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h * .58); s.quadraticCurveTo(-w / 2, h * .86, 0, h); s.quadraticCurveTo(w / 2, h * .86, w / 2, h * .58); s.lineTo(w / 2, 0);
  kit.add(new THREE.ShapeGeometry(s, 6), color, x, y, z, { ry });
}
function hall(kit, x, y, z, w, h, d, col, { door = DOOR, frame = null, n = 1, lamps } = {}) {
  const fr = frame || mix(col, '#ffffff', .5);
  kit.box(w * 1.08, h * .12, d * 1.08, mix(col, '#7a4a3a', .3), x, y, z);
  kit.box(w, h * .82, d, (px, py) => mix(mix(col, '#7a4a3a', .18), col, py / h + .6), x, y + h * .1, z);
  kit.box(w * 1.1, h * .08, d * 1.1, fr, x, y + h * .84, z);
  kit.box(w * 1.02, h * .1, d * 1.02, col, x, y + h * .91, z);
  for (let k = 0; k < 4; k++) {
    const side = k % 2 ? w : d, len = k % 2 ? d : w, a = k * Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const u = ((i + .5) / n - .5) * len * .86, off = side / 2 + .02, aw = Math.min(len / n * .62, h * .6);
      const px = x + Math.sin(a) * off + Math.cos(a) * u, pz = z + Math.cos(a) * off - Math.sin(a) * u;
      arch(kit, aw * 1.32, h * .76, fr, px, y + h * .1, pz, a);
      arch(kit, aw, h * .64, door, px + Math.sin(a) * .03, y + h * .1, pz + Math.cos(a) * .03, a);
      lamps?.(px + Math.sin(a) * .3, y + h * .4, pz + Math.cos(a) * .3);
    }
  }
}
// Stepped pyramid roof over the prayer hall
function stepRoof(kit, x, y, z, w, d, h, col, top = GOLD, n = 5) {
  for (let i = 0; i < n; i++) { const t = i / n, s = 1 - t * .82; kit.box(w * s, h / n * .72, d * s, mix(col, '#ffffff', .1 + t * .35), x, y + i * h / n, z); kit.box(w * s * .9, h / n * .3, d * s * .9, mix(col, '#7a4a3a', .2), x, y + (i + .7) * h / n, z); }
  kalash(kit, h * .22, x, y + h, z, top);
}
export function dome(kit, x, y, z, r, col, top = GOLD) {
  kit.cyl(r * 1.02, r * 1.06, r * .28, mix(col, '#7a4a3a', .15), x, y, z, 18);
  kit.lathe([[r, 0], [r * 1.07, r * .3], [r * .98, r * .65], [r * .68, r * .98], [r * .3, r * 1.18], [0, r * 1.3]], col, x, y + r * .26, z, 18);
  kalash(kit, r * .45, x, y + r * 1.48, z, top);
}
export function chhatri(kit, x, y, z, s, col, cap) {
  kit.box(s * 1.1, s * .12, s * 1.1, col, x, y, z);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.cyl(s * .07, s * .08, s * .8, col, x + a * s * .4, y + s * .1, z + b * s * .4, 6);
  kit.box(s * 1.2, s * .1, s * 1.2, mix(col, '#ffffff', .4), x, y + s * .88, z);
  dome(kit, x, y + s * .95, z, s * .46, cap);
}
function steps(kit, w, n, h, col, z) { for (let i = 0; i < n; i++) kit.box(w - i * .12, h * (n - i) / n, .42, mix(col, '#ffffff', i % 2 * .3), 0, 0, z + i * .42); }

const RECIPES = {
  // Two gold spires and a red stone one, inside a sandstone court
  kashi(k, L) {
    const red = '#e98d63', cream = '#fbdcae';
    k.box(15, .7, 12, cream, 0, 0, 0); k.box(14.2, .3, 11.2, '#fff0d2', 0, .7, 0);
    for (const [x, z, w, d] of [[0, -5.4, 14.6, .9], [-7, 0, .9, 11.6], [7, 0, .9, 11.6]]) { k.box(w, 1.7, d, red, x, .8, z); k.box(w + .3, .22, d + .3, '#fff0d2', x, 2.5, z); }
    for (const [x, z] of [[-7, -5.4], [7, -5.4], [-7, 5.4], [7, 5.4]]) { k.box(1.6, 2.1, 1.6, red, x, .8, z); chhatri(k, x, 2.9, z, 1.4, cream, GOLD); }
    hall(k, -3.6, 1, -.6, 5, 2.8, 5, red, { lamps: L }); cluster(k, -3.6, 3.7, -.6, 2.15, 8.4, GOLD, { trim: '#ffe25e', disc: GOLD2, flagH: 2.4 });
    hall(k, .7, 1, -.6, 3.8, 2.5, 4.4, red, { lamps: L }); k.cyl(1.9, 2, .7, GOLD2, .7, 3.5, -.6, 20); dome(k, .7, 4.1, -.6, 1.75, GOLD);
    hall(k, 4.4, 1, -.6, 3.6, 2.5, 4.2, red, { lamps: L }); cluster(k, 4.4, 3.4, -.6, 1.5, 5.4, '#e2744f', { trim: '#ffd0a0', disc: '#ffd0a0', flagH: 1.5 });
    hall(k, .2, 1, 3.6, 5.4, 1.9, 2.4, cream, { n: 2, lamps: L }); stepRoof(k, .2, 2.9, 3.6, 5.2, 2.4, 1.2, red, GOLD, 3);
    steps(k, 5, 4, 1, cream, 5.9);
  },
  // Red, many small spires climbing to one
  durga(k, L) {
    const r = '#ee4b3f';
    k.box(11.6, .8, 9.6, '#c93b39', 0, 0, 0); k.box(11, .25, 9, '#ffd9b8', 0, .8, 0);
    hall(k, 0, 1, -1, 5.4, 2.7, 5.4, r, { frame: '#ffd9b8', lamps: L }); cluster(k, 0, 3.6, -1, 2.45, 8.2, r, { trim: '#ff8a63', disc: '#ffd9b8', flagH: 2.2 });
    hall(k, 0, 1, 3, 4.6, 2, 2.6, r, { n: 2, frame: '#ffd9b8', lamps: L }); stepRoof(k, 0, 3, 3, 4.6, 2.8, 1.7, r, GOLD, 4);
    for (const x of [-4.7, 4.7]) for (const z of [-3.6, 0, 3.6]) { k.box(1.3, 1.4, 1.3, r, x, 1, z); shikhara(k, x, 2.4, z, .62, 2.1, r, { disc: '#ffd9b8', levels: 5 }); }
    steps(k, 3.4, 4, 1, '#ffd9b8', 4.7);
  },
  // White marble
  manas(k, L) {
    const w = '#fbf6f1';
    k.box(10, .8, 8, '#f6cfd6', 0, 0, 0);
    hall(k, 0, .8, 0, 8.4, 2.3, 6, w, { n: 3, frame: '#f8b9c6', door: '#8d6f9a', lamps: L }); hall(k, 0, 3, -.3, 6, 1.7, 4.4, w, { n: 2, frame: '#f8b9c6', door: '#8d6f9a' });
    shikhara(k, 0, 4.7, -.4, 1.75, 6, w, { trim: '#ffd3dc', flagH: 1.8 }); for (const x of [-3.2, 3.2]) shikhara(k, x, 3.1, 0, .95, 3.4, w, { trim: '#ffd3dc', levels: 7 });
    steps(k, 3.4, 3, .8, w, 4);
  },
  // Timber pagoda, two flared roofs
  nepali(k, L) {
    const wood = '#9c5a3c', roof = '#d8593f';
    k.box(6.4, .7, 6.4, '#e9c398', 0, 0, 0); k.box(5.4, .4, 5.4, '#f7ddb5', 0, .7, 0);
    const flare = (y, w, h, t) => { k.add(new THREE.CylinderGeometry(t, w, h, 4, 1), (px, py) => mix('#a83a31', roof, py / h + .6), 0, y + h / 2, 0, { ry: Math.PI / 4 }); k.box(w * 1.43, .16, w * 1.43, GOLD, 0, y - .1, 0); };
    hall(k, 0, 1.1, 0, 3.5, 2.3, 3.5, wood, { frame: '#d9985c', lamps: L }); flare(3.3, 3.7, 1.5, 1.4);
    k.box(2.1, 1.3, 2.1, wood, 0, 4.7, 0); flare(5.9, 2.45, 1.9, .28); kalash(k, .95, 0, 7.7, 0);
    steps(k, 2, 3, 1, '#f7ddb5', 3.2);
  },
  kalbhairav(k, L) {
    k.box(7.4, .7, 7.4, '#8b93c9', 0, 0, 0);
    hall(k, 0, .7, -.5, 4.4, 2.3, 4.4, '#7f86c4', { frame: '#ffd15c', lamps: L }); cluster(k, 0, 2.9, -.5, 1.8, 6, '#8f97d6', { trim: '#c4c9f2', disc: GOLD, flagH: 1.9 });
    hall(k, 0, .7, 2.7, 3, 1.7, 1.8, '#7f86c4', { frame: '#ffd15c', lamps: L }); dome(k, 0, 2.3, 2.7, .95, '#ffd15c'); steps(k, 2.4, 3, .7, '#c4c9f2', 3.8);
  },
  // South Indian striped walls and a tiered gopuram
  kedar(k, L) {
    k.box(8, .6, 7.4, '#fff0e0', 0, 0, 0);
    for (let i = 0; i < 6; i++) k.box(6.6, .42, 5.6, i % 2 ? '#fff6ec' : '#f0525a', 0, .6 + i * .42, -.4);
    k.box(7, .25, 6, '#ffd15c', 0, 3.1, -.4);
    const c = ['#4fc4c0', '#ff8fa8', '#ffd15c', '#6aa8f0', '#ff9d5c', '#7fd08a'];
    for (let i = 0; i < 6; i++) { const s = 1 - i * .125; k.box(4.4 * s, .62, 3.4 * s, c[i], 0, 3.35 + i * .85, 0); k.box(4.7 * s, .23, 3.7 * s, '#fff6ec', 0, 3.97 + i * .85, 0); for (const x of [-1, 0, 1]) k.ball(.2, GOLD, x * 1.5 * s, 4.3 + i * .85, 1.55 * s); }
    k.add(new THREE.CylinderGeometry(.75, .75, 1.9, 16), '#ff8fa8', 0, 8.6, 0, { rz: Math.PI / 2 }); for (const x of [-.6, 0, .6]) kalash(k, .42, x, 9.25, 0);
    arch(k, 1.9, 2.3, GOLD, 0, .6, 2.43, 0); arch(k, 1.4, 1.95, DOOR, 0, .6, 2.46, 0); L(0, 1.6, 2.8); steps(k, 2.6, 3, .6, '#fff0e0', 3.6);
  },
  sankat(k, L) {
    const s = '#ff8b2e';
    k.box(9, .7, 7.6, '#ffe2b8', 0, 0, 0); hall(k, 0, .7, .3, 7.4, 2.1, 5.6, s, { n: 3, frame: '#fff0d2', lamps: L });
    shikhara(k, -1.6, 2.8, 0, 1.6, 5.6, s, { trim: '#ffb867', disc: '#fff0d2', flagH: 2 }); shikhara(k, 1.8, 2.8, 0, 1.25, 4.1, s, { trim: '#ffb867', disc: '#fff0d2', flagH: 1.4, levels: 8 });
    steps(k, 3, 3, .7, '#fff0d2', 3.9);
  },
  bharat(k, L) {
    const s = '#f49a63';
    k.box(9.4, .8, 7.4, '#ffe2c4', 0, 0, 0); hall(k, 0, .8, 0, 7.6, 2.7, 5.6, s, { n: 4, frame: '#ffe2c4', lamps: L }); hall(k, 0, 3.5, 0, 5, 1.6, 3.6, s, { n: 3, frame: '#ffe2c4' });
    dome(k, 0, 5.1, 0, 1.2, '#ffe2c4'); for (const [x, z] of [[-3.3, 2.3], [3.3, 2.3], [-3.3, -2.3], [3.3, -2.3]]) chhatri(k, x, 3.5, z, 1.1, s, '#ffe2c4'); steps(k, 4, 4, .8, '#ffe2c4', 3.7);
  },
  // Leans about nine degrees, feet in the river
  ratneshwar(k, L) {
    k.at(0, -.5, 0, 0, () => {
      const g = '#cfa98f'; k.box(4.4, .9, 4.4, '#a98876', 0, 0, 0); hall(k, 0, .8, 0, 3, 2, 3, g, { lamps: L }); cluster(k, 0, 2.7, 0, 1.4, 5.6, g, { trim: '#e6c8a8', disc: '#e6c8a8', top: '#d9b98f' });
      hall(k, 0, .8, 2, 2, 1.5, 1.4, g, {}); stepRoof(k, 0, 2.3, 2, 2, 1.4, .8, g, '#d9b98f', 3);
    }, 1, .16);
  },
};

// Builds the temple plus its round base. lamp(vec3) is called for each doorway light.
export function buildLandmark(kit, basic, place, lamp) {
  const { r, ring, id, face, pos: [x, z], water } = place, y = water ? -2.3 : 0;
  kit.at(x, y, z, face, () => {
    if (!water) {
      kit.cyl(r * 1.06, r * 1.12, .3, '#e8f4f6', 0, 0, 0, 56);
      kit.cyl(r, r * 1.02, .35, '#ffffff', 0, .3, 0, 56);
      kit.cyl(r * .93, r * .93, .1, mix('#ffffff', RING[ring], .22), 0, .62, 0, 56);
    }
    kit.at(0, water ? 0 : .7, 0, 0, () => RECIPES[id](kit, (a, b, c) => lamp(kit.world(a, b, c))));
  });
  if (!water) basic.at(x, y, z, face, () => {
    const t = (R, w, h, col) => basic.add(new THREE.TorusGeometry(R, w, 8, 72), col, 0, h, 0, { rx: Math.PI / 2, smooth: true });
    t(r * 1.01, .13, .66, RING[ring]);
  });
}
// The slow segmented ring that turns around each base
export function spinner(place) {
  const g = new THREE.Group(), col = RING[place.ring], r = place.r;
  for (const [R, w, n, gap, o] of [[r * 1.22, .5, 3, .35, .95], [r * 1.36, .16, 8, .22, .75]]) {
    const s = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 / n, m = new THREE.Mesh(new THREE.RingGeometry(R - w / 2, R + w / 2, 40, 1, i * a, a - gap), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, side: 2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.rotation.x = -Math.PI / 2; s.add(m);
    }
    s.position.y = .16; g.add(s);
  }
  g.position.set(place.pos[0], place.water ? -2.2 : 0, place.pos[1]);
  g.tick = (t) => { g.children[0].rotation.y = t * .25; g.children[1].rotation.y = -t * .4; };
  return g;
}
