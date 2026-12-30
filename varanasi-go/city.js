// The city itself: ground, streets, blocks, trees, the river, ghats and boats
import * as THREE from 'three';
import { Kit, toy, mix, shared } from './kit.js';
import { BANK, ROADS, LANDMARKS, STOPS } from './places.js';
import { dome, chhatri, kalash } from './temples.js';

const WATER = -2.6, RIVER = 48;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = (a) => a[Math.floor(rnd() * a.length)];
const V = (p) => new THREE.Vector3(p[0], 0, p[1]);

// ---- river line ----
const curve = new THREE.CatmullRomCurve3(BANK.map(V), false, 'centripetal');
export const bank = curve.getSpacedPoints(420).map((p, i) => { const t = curve.getTangentAt(i / 420); return { x: p.x, z: p.z, nx: -t.z, nz: t.x, tx: t.x, tz: t.z }; }); // n points to the water
const lineX = (off) => {
  const pts = bank.map((b) => [b.x + b.nx * off, b.z + b.nz * off]);
  return (z) => { let lo = 0, hi = pts.length - 1; if (z >= pts[0][1]) return pts[0][0]; if (z <= pts[hi][1]) return pts[hi][0]; while (hi - lo > 1) { const m = (lo + hi) >> 1; pts[m][1] > z ? (lo = m) : (hi = m); } const t = (z - pts[lo][1]) / (pts[hi][1] - pts[lo][1]); return pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t; };
};
export const bankX = lineX(0), eastX = lineX(RIVER);
export const nearBank = (x, z) => { let d = 1e9, b; for (const q of bank) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; b = q; } } return [Math.sqrt(d), b]; };

// ---- streets ----
const WIDTH = { road: 2.4, lane: 1.3, plaza: 2.7 };
export const streets = ROADS.map((r) => {
  const c = new THREE.CatmullRomCurve3(r.pts.map(V), false, 'centripetal'), pts = [], stops = [0];
  for (let i = 0; i < r.pts.length - 1; i++) {
    const n = Math.max(4, Math.round(V(r.pts[i]).distanceTo(V(r.pts[i + 1])) / 1.6)), k = r.pts.length - 1;
    for (let j = i ? 1 : 0; j <= n; j++) { const p = c.getPoint((i + j / n) / k); pts.push([p.x, p.z]); }
    stops.push(pts.length - 1);
  }
  return { ...r, w: WIDTH[r.kind], line: pts, stops };
});
const cell = new Map(), key = (x, z) => Math.floor(x / 6) + ',' + Math.floor(z / 6);
for (const s of streets) for (const p of s.line) { const k = key(...p); (cell.get(k) || cell.set(k, []).get(k)).push([p[0], p[1], s.w]); }
const roadGap = (x, z) => { let d = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, w] of cell.get(key(x + i * 6, z + j * 6)) || []) d = Math.min(d, Math.hypot(a - x, b - z) - w); return d; };

export function ribbon(line, w, y = 0) {
  const p = [], ix = [], uv = []; let L = 0;
  line.forEach(([x, z], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w;
    if (i) L += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    p.push(x + nx, y, z + nz, x - nx, y, z - nz); uv.push(0, L, 1, L);
    if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function flat(geos, mat, order) {
  const P = [];
  for (const g of geos) { const q = g.index ? g.toNonIndexed() : g; for (const n of q.attributes.position.array) P.push(n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.Mesh(g, mat); m.renderOrder = order; m.receiveShadow = true; m.frustumCulled = false; return m;
}
const disc = (x, z, r) => { const g = new THREE.CircleGeometry(r, 18); g.rotateX(-Math.PI / 2); g.translate(x, 0, z); return g; };
const paint = () => toy({ vertexColors: false, depthTest: false, depthWrite: false, side: 2 }, { fade: false });

export function buildCity(scene, glows) {
  const mats = {}, tick = [];
  // Ground sheet: city side of the bank
  const sheet = (xa, xb, cols, y) => { const up = xb(0) > xa(0);
    const zs = []; for (let z = 520; z > -330; z -= 4) zs.push(z); const p = [], ix = [];
    zs.forEach((z, i) => { const a = xa(z), b = xb(z); for (let j = 0; j <= cols; j++) { p.push(a + (b - a) * (j / cols) ** 1.6, y, z); if (i && j) { const k = i * (cols + 1) + j; up ? ix.push(k - cols - 2, k - cols - 1, k - 1, k - cols - 1, k, k - 1) : ix.push(k - cols - 2, k - 1, k - cols - 1, k - cols - 1, k - 1, k); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
  };
  const gu = { gA: { value: new THREE.Color() }, gB: { value: new THREE.Color() }, gC: { value: new THREE.Color() } }; mats.ground = gu;
  const groundMat = toy({ vertexColors: false, side: 2, userData: { uniforms: gu } }, {
    fade: false, head: 'uniform vec3 gA,gB,gC;', body: `
float n1=vn(vWP.xz*.055)+.35*vn(vWP.xz*.21); float n2=vn(vWP.xz*.075+40.)+.3*vn(vWP.xz*.3);
diffuseColor.rgb=mix(gA,gB,smoothstep(.70,.74,n1)); diffuseColor.rgb=mix(diffuseColor.rgb,gC,smoothstep(.86,.89,n2)*.75);`,
  });
  const ground = new THREE.Mesh(sheet(bankX, () => -470, 90, 0), groundMat); ground.receiveShadow = true; ground.renderOrder = -20; ground.frustumCulled = false; scene.add(ground);
  mats.sand = toy({ vertexColors: false, side: 2, color: '#fff' }, { fade: false, body: 'diffuseColor.rgb*=.95+.08*step(.55,vn(vWP.xz*.08));' });
  const sand = new THREE.Mesh(sheet(eastX, () => 620, 70, WATER + .25), mats.sand); sand.renderOrder = -21; sand.frustumCulled = false; scene.add(sand);

  // Parks and lawns
  const parks = []; for (const [x, z, r] of [[-60, 130, 13], [-76, 20, 11], [-34, -22, 9], [-90, -120, 15], [-20, -110, 9], [-110, 190, 16], [-46, 78, 9], [40, -190, 12], [-140, 60, 16], [-66, -58, 10], [-10, 26, 6]]) for (let i = 0; i < 6; i++) parks.push(disc(x + Math.cos(i * 1.05) * r * .5, z + Math.sin(i * 1.05) * r * .5, r * (.5 + rnd() * .25)));
  scene.add(flat(parks, (mats.park = paint()), -18));

  // Streets are three flat layers: pale outline, then lanes, then roads, so junctions join cleanly
  const layer = (kinds, extra) => streets.filter((s) => kinds.includes(s.kind)).flatMap((s) => [ribbon(s.line, s.w + extra), disc(...s.line[0], s.w + extra), disc(...s.line.at(-1), s.w + extra)]);
  scene.add(flat(layer(['road', 'lane', 'plaza'], .34), (mats.edge = paint()), -14), flat(layer(['road', 'lane'], 0), (mats.road = paint()), -13), flat(layer(['plaza'], 0), (mats.plaza = paint()), -12));

  // ---- river ----
  const wu = { wA: { value: new THREE.Color() }, wB: { value: new THREE.Color() }, wC: { value: new THREE.Color() }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 }, uTime: shared.uTime, uOrb: { value: new THREE.Vector4() } }; mats.water = wu;
  const water = new THREE.Mesh(sheet((z) => bankX(z) - 6, (z) => eastX(z) + 6, 24, WATER), new THREE.ShaderMaterial({
    uniforms: wu, side: 2,
    vertexShader: 'varying vec3 w; varying float d; void main(){ vec3 transformed=position; w=(modelMatrix*vec4(position,1.)).xyz;\n#include <project_vertex>\nd=-mvPosition.z; }',
    fragmentShader: `varying vec3 w; varying float d; uniform vec3 wA,wB,wC,fogColor; uniform float fogNear,fogFar,uTime; uniform vec4 uOrb;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=w.xz; float t=uTime;
 vec3 c=mix(wA,wB,smoothstep(.42,.5,n(p*.06+vec2(t*.05,t*.12))*.7+n(p*.17-vec2(0.,t*.2))*.3));
 float k=n(vec2(p.x*.16,p.y*.5)+vec2(t*.1,t*.35)); float line=smoothstep(.035,.0,abs(k-.62))*step(.45,n(p*.09+7.));
 c=mix(c,wC,line*.75*smoothstep(170.,30.,d));
 float g=step(.93,h(floor(p*1.1)))*step(.4,sin(t*2.+h(floor(p*1.1)+3.)*40.)); 
 vec3 vd=normalize(w-cameraPosition); float al=pow(max(0.,dot(normalize(vd.xz),normalize(uOrb.xz))),70.)*uOrb.w;
 c+=wC*al*(.25+.75*step(.5,n(vec2(p.x*.35,p.y*1.6)+t*.4)))*.55; c=mix(c,wC,g*al);
 c=mix(c,fogColor,smoothstep(fogNear,fogFar,d)); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}` })); water.renderOrder = -22; water.frustumCulled = false; scene.add(water);

  // ---- ghats: wide sandstone steps down to the water ----
  const stone = new Kit(), S = ['#f0cfa0', '#e3b783', '#f7dfb9'], N = 7, rise = -WATER / N * 1.08, tread = 1.12;
  const span = bank.slice(95, 330);
  for (let i = 0; i < span.length - 1; i++) {
    const a = span[i], b = span[i + 1], tint = Math.floor(i / 9) % 4, P = (q, o, y) => [q.x + q.nx * o, y, q.z + q.nz * o];
    for (let s = 0; s < N; s++) {
      const o0 = s * tread - .4, o1 = o0 + tread, y = -s * rise + .04, red = tint === 1 && s % 2 === 0, col = red ? '#f27f63' : tint === 1 ? '#fff0dc' : S[s % 2 ? 0 : 2], dk = red ? '#c95a47' : S[1];
      const quad = (A, B, C, D, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...C, ...A, ...C, ...D], 3)); g.computeVertexNormals(); stone.add(g, c); };
      quad(P(a, o0, y), P(a, o1, y), P(b, o1, y), P(b, o0, y), col); quad(P(a, o1, y), P(a, o1, y - rise), P(b, o1, y - rise), P(b, o1, y), dk);
    }
  }
  // Bastions, parasols, small shrines and mooring boats along the steps
  const deco = new Kit(), umb = ['#ff9d2e', '#ffc83d', '#f25f5c', '#ffb25c'];
  span.forEach((b, i) => {
    const ry = Math.atan2(b.nx, b.nz);
    if (i % 14 === 6) stone.at(b.x + b.nx * 4.6, WATER - .3, b.z + b.nz * 4.6, ry, (k) => { k.cyl(1.9, 2.15, 2.5, S[1], 0, 0, 0, 8); k.cyl(2.05, 2.05, .22, S[2], 0, 2.5, 0, 8); if (i % 28 === 6) { chhatri(k, 0, 2.7, 0, 1.7, '#ffe6c2', '#ff9a4a'); } });
    if (i % 3 === 1 && rnd() < .8) { const o = 1 + rnd() * 5, y = -Math.floor((o + .4) / tread) * rise; deco.at(b.x + b.nx * o, y, b.z + b.nz * o, rnd() * 6, (k) => { k.cyl(.05, .05, 1.7, '#a0693f', 0, 0, 0, 5); k.cyl(.07, 1.15, .45, pick(umb), 0, 1.45, 0, 10, { rz: .12 }); k.box(1.1, .22, .9, '#d99a5b', .3, 0, 0); }); }
  });
  // Five aarti platforms at Dashashwamedh
  const dg = STOPS[0].pos, [, db] = nearBank(...dg);
  for (let k = -3; k <= 3; k++) {
    const x = db.x + db.nx * 6.2 + db.tx * k * 2.7, z = db.z + db.nz * 6.2 + db.tz * k * 2.7;
    deco.at(x, WATER, z, 0, (q) => { q.cyl(.95, 1.05, 1.5, '#f25f5c', 0, 0, 0, 12); q.cyl(1.05, 1.05, .16, '#ffd15c', 0, 1.5, 0, 12); q.lathe([[0, 0], [.16, 0], [.06, .15], [.06, .5], [.34, .62], [.3, .7], [0, .7]], '#ffc933', 0, 1.66, 0, 10); q.cyl(.05, .05, 3.2, '#a0693f', -.7, 1.6, 0, 5); q.cyl(.07, 1.2, .5, '#ffc83d', -.7, 4.6, 0, 10); });
    glows.push([x, WATER + 2.75, z, '#ffb03a', 4.2, .8]); glows.push([x, WATER + 2.6, z, '#fff0b0', 2, 1]);
  }

  // ---- blocks ----
  const walls = new Kit(), glass = new Kit(), taken = [], glassPts = [];
  const W = 5, tones = [...Array(W).keys()].map((i) => new THREE.Color((i + 1) / 8, 0, 0)), base = new THREE.Color(0, 0, 0), roofC = tones.map((t) => new THREE.Color(t.r, 1, 0));
  const blocked = (x, z, r) => LANDMARKS.some((p) => !p.water && Math.hypot(p.pos[0] - x, p.pos[1] - z) < p.r * 1.5 + r) || STOPS.some((p) => Math.hypot(p.pos[0] - x, p.pos[1] - z) < 2.6 + r * .8);
  function place(x, z, w, d, ry, h, special) {
    const r = Math.max(w, d) * .5; if (blocked(x, z, r)) return false;
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const [u, v] of [[0, 0], [.5, .5], [.5, -.5], [-.5, .5], [-.5, -.5], [.5, 0], [-.5, 0], [0, .5], [0, -.5]]) { const px = x + u * w * c + v * d * s, pz = z - u * w * s + v * d * c; if (roadGap(px, pz) < .55 || px > bankX(pz) - 1.2) return false; }
    if (taken.some(([a, b, q]) => Math.abs(a - x) < 9 && Math.hypot(a - x, b - z) < (q + r) * .98 + .15)) return false;
    taken.push([x, z, r]); const t = Math.floor(rnd() * W);
    // colour channel r = wall tone, g = 1 on roofs; the shader looks up the theme's colours
    walls.at(x, 0, z, ry, (k) => {
      const wall = (px, py) => new THREE.Color(tones[t].r, 0, Math.min(1, Math.max(0, py / h + .5)));
      k.box(w, h, d, wall, 0, 0, 0); k.box(w + .14, .16, d + .14, roofC[t], 0, h, 0); k.box(w - .35, .03, d - .35, new THREE.Color(tones[t].r, .5, 1), 0, h + .15, 0);
      if (rnd() < .45) k.box(w * .42, .7, d * .42, (a, b) => new THREE.Color(tones[t].r, b > 0 ? 1 : 0, 1), w * .16, h + .2, d * .14);
     
      for (let f = 0; f < Math.floor(h / .95); f++) for (const sd of [1, -1]) for (let i = 0; i < Math.floor(w / 1.35); i++) if (rnd() < .62) glassPts.push([k.m.clone(), (i + .5 - Math.floor(w / 1.35) / 2) * 1.2, .55 + f * .95, sd * (d / 2 + .02), sd > 0 ? 0 : Math.PI]);
    });
    const u = rnd();
    if (special) deco.at(x, h, z, ry, (k) => { for (const a of [-1, 1]) chhatri(k, a * (w / 2 - .7), .2, d / 2 - .7, 1.15, '#ffe2bd', pick(['#ff9a4a', '#f27f8a', '#ffc94d', '#7fc7e8'])); });
    else if (u < .07) deco.at(x, h, z, ry, (k) => { k.box(1.1, .7, 1.1, '#ffe2bd', -.3, .2, 0); k.add(new THREE.CylinderGeometry(.12, .62, 1.6, 8), pick(['#ff9a4a', '#f2615c', '#fff3e6']), -.3, 1.7, 0); kalash(k, .3, -.3, 2.45, 0); });
    else if (u < .28) deco.at(x, h, z, ry, (k) => k.cyl(.3, .32, .55, '#6f93a8', -w * .24, .2, -d * .2, 10));
    else if (u < .33) deco.at(x, h, z, ry, (k) => dome(k, 0, .2, 0, Math.min(w, d) * .3, '#fff3e6'));
    return true;
  }
  // Riverfront palaces first, then street fronts, then infill
  for (let i = 0; i < span.length; i += 2) { const b = span[i], w = 4.5 + rnd() * 2.5; place(b.x - b.nx * 6.2, b.z - b.nz * 6.2, w, 4, Math.atan2(b.nx, b.nz), 2.6 + rnd() * 2.2, rnd() < .55); }
  for (const s of streets) for (let i = 2; i < s.line.length - 1; i += 2) for (const side of [1, -1]) {
    const [x, z] = s.line[i], [a, b] = s.line[i + 1], l = Math.hypot(a - x, b - z), tx = (a - x) / l, tz = (b - z) / l, w = 3.2 + rnd() * 2.8, d = 3 + rnd() * 2.2, o = s.w + .75 + d / 2;
    if (rnd() < .86) place(x - tz * side * o, z + tx * side * o, w, d, Math.atan2(-tz * side, tx * side) + Math.PI, 1 + rnd() * rnd() * 2.5);
  }
  for (let x = -250; x < 330; x += 5.6) for (let z = -270; z < 420; z += 5.6) { const px = x + rnd() * 2.6, pz = z + rnd() * 2.6; if (px < bankX(pz) - 4 && rnd() < (px > bankX(pz) - 75 ? .82 : .42) && !parkAt(px, pz)) place(px, pz, 3 + rnd() * 2.4, 3 + rnd() * 2, rnd() < .7 ? .3 : 1.2, 1 + rnd() * rnd() * 2.2); }
  function parkAt(x, z) { return [[-60, 130, 13], [-76, 20, 11], [-34, -22, 9], [-90, -120, 15], [-20, -110, 9], [-110, 190, 16], [-46, 78, 9], [40, -190, 12], [-140, 60, 16], [-66, -58, 10], [-10, 26, 6]].some((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + 1.5); }
  const bu = { pal: { value: [...Array(W)].map(() => new THREE.Color()) }, wb: { value: new THREE.Color() } }; mats.walls = bu;
  const wallMat = toy({ userData: { uniforms: bu } }, { head: `uniform vec3 pal[${W}],wb;`, body: `int ti=int(vColor.r*8.-.5); vec3 wc=pal[0]; for(int i=0;i<${W};i++) if(i==ti) wc=pal[i];
diffuseColor.rgb=vColor.g>.8?mix(wc,vec3(1.),.45):vColor.g>.3?mix(wc,wb,.16):mix(wb,wc,smoothstep(-.1,.75,vColor.b));` });
  scene.add(walls.mesh(wallMat));
  const wg = new THREE.PlaneGeometry(.36, .5), wm = (mats.window = new THREE.MeshBasicMaterial()), inst = new THREE.InstancedMesh(wg, wm, glassPts.length), o = new THREE.Object3D();
  glassPts.forEach(([m, x, y, z, ry], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.updateMatrix(); inst.setMatrixAt(i, m.clone().multiply(o.matrix)); }); inst.frustumCulled = false; scene.add(inst);

  // ---- trees: soft round canopies ----
  const spots = [];
  const tree = (x, z, s) => { if (roadGap(x, z) < .8 * s || blocked(x, z, s * .5) || taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + s * .7)) return; spots.push([x, 0, z, s]); };
  for (const p of parks) { const a = p.attributes.position; for (let i = 0; i < 4; i++) { const j = 1 + Math.floor(rnd() * 17), t = rnd(); tree(a.getX(0) + (a.getX(j) - a.getX(0)) * t, a.getZ(0) + (a.getZ(j) - a.getZ(0)) * t, .9 + rnd() * .8); } }
  for (let i = 0; i < 2600; i++) { const z = -260 + rnd() * 660, x = bankX(z) - 3 - rnd() * 260; tree(x, z, .6 + rnd() * .7); }
  for (let i = 0; i < 420; i++) { const z = -260 + rnd() * 660, x = eastX(z) + 34 + rnd() ** 2 * 160; spots.push([x, WATER + .2, z, 1 + rnd() * 1.6]); }
  const tk = new Kit(); tk.cyl(.16, .26, 1.3, '#a8764e', 0, 0, 0, 7); for (const [x, y, z, r, c] of [[0, 2.05, 0, 1.05, '#62cf74'], [.62, 1.65, .25, .72, '#4ab562'], [-.6, 1.7, -.2, .75, '#66d077'], [.05, 1.6, -.6, .66, '#4ab562'], [0, 2.7, .1, .66, '#7ddf86']]) tk.add(new THREE.IcosahedronGeometry(r, 1), c, x, y, z, { smooth: true, s: [1, .88, 1] });
  const proto = tk.mesh(null).geometry; mats.tree = toy({}, { lift: .22 });
  const plots = new Map(); // grouped by area so the ones out of view are skipped
  for (const t of spots) { const k = Math.floor(t[0] / 60) + ',' + Math.floor(t[2] / 60); (plots.get(k) || plots.set(k, []).get(k)).push(t); }
  for (const list of plots.values()) { const m = new THREE.InstancedMesh(proto, mats.tree, list.length); list.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.y = x; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 14; scene.add(m); }

  // ---- boats ----
  const hull = (c, stripe) => { const k = new Kit(), s = new THREE.Shape(); s.moveTo(0, 3); s.quadraticCurveTo(1.15, 1.4, .95, -1.6); s.quadraticCurveTo(.6, -2.5, 0, -2.6); s.quadraticCurveTo(-.6, -2.5, -.95, -1.6); s.quadraticCurveTo(-1.15, 1.4, 0, 3);
    const e = (h, col, y, sc) => k.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }), col, 0, y, 0, { rx: -Math.PI / 2, s: [sc, sc, 1] });
    e(.5, c, 0, .9); e(.22, stripe, .5, 1); e(.05, '#c98d58', .7, .86); for (const z of [-1.1, .1, 1.2]) k.box(1.5, .14, .36, '#8f5a38', 0, .78, z);
    k.cyl(.05, .05, 1.5, '#8f5a38', .7, .7, .9, 5); k.cyl(.05, .05, 1.5, '#8f5a38', -.7, .7, .9, 5); k.box(1.9, .1, 2.2, stripe, 0, 2.15, .6, { rx: 0 }); k.cyl(.05, .05, 1.5, '#8f5a38', .7, .7, -.5, 5); k.cyl(.05, .05, 1.5, '#8f5a38', -.7, .7, -.5, 5); return k; };
  const boatMat = toy(); mats.boat = boatMat;
  [['#3aa0e8', '#ffd23f'], ['#f2615c', '#fff1d6'], ['#35c29a', '#ff9a3c'], ['#ff9a3c', '#3f7de0']].forEach(([c, st], q) => {
    const g = hull(c, st).mesh(null).geometry, list = [];
    for (let i = 0; i < 26; i++) { const b = span[Math.floor(rnd() * span.length)], moored = rnd() < .55, off = moored ? 9.8 + rnd() * 1.5 : 15 + rnd() * 26; list.push({ x: b.x + b.nx * off, z: b.z + b.nz * off, ry: Math.atan2(b.tx, b.tz) + (moored ? 1.5 + rnd() * .4 : rnd() * .5), v: moored ? 0 : (.4 + rnd() * .5) * (rnd() < .5 ? 1 : -1), p: rnd() * 9, tx: b.tx, tz: b.tz }); }
    const im = new THREE.InstancedMesh(g, boatMat, list.length); im.castShadow = true; im.frustumCulled = false; scene.add(im);
    tick.push((t) => { list.forEach((b, i) => { const s = Math.sin(t * .05 * b.v + b.p) * 14 * (b.v ? 1 : 0); o.position.set(b.x + b.tx * s, WATER - .12 + Math.sin(t * 1.3 + b.p) * .07, b.z + b.tz * s); o.rotation.set(0, b.ry, Math.sin(t + b.p) * .04, 'YXZ'); o.scale.setScalar(1.05); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
    for (const b of list) if (!b.v) glows.push([b.x, WATER + 1.6, b.z, '#ffc76b', 2.6, .7]);
  });
  // Floating diyas, lit in the evening
  for (let i = 0; i < 520; i++) { const b = span[Math.floor(60 + rnd() * 110)], o2 = 8.6 + rnd() ** 1.6 * 32; glows.push([b.x + b.nx * o2 + rnd() * 3, WATER + .3, b.z + b.nz * o2 + rnd() * 3, pick(['#ffb545', '#ffd27a', '#ff8f4a']), 1.1 + rnd() * .9, 1, 1]); }
  // Street lamps
  for (const s of streets.filter((q) => q.kind !== 'lane')) for (let i = 4; i < s.line.length - 2; i += 9) { const [x, z] = s.line[i], [a, b] = s.line[i + 1], l = Math.hypot(a - x, b - z), sd = i % 2 ? 1 : -1, px = x - (b - z) / l * sd * (s.w + .5), pz = z + (a - x) / l * sd * (s.w + .5); if (blocked(px, pz, .2) || roadGap(px, pz) < .3) continue; deco.at(px, 0, pz, 0, (k) => { k.cyl(.05, .09, 2.5, '#5b7c8f', 0, 0, 0, 6); k.ball(.24, '#fff3cf', 0, 2.65, 0); }); glows.push([px, 2.65, pz, '#ffb45c', 3.8, .8]); }

  mats.stone = toy({}, { glow: .3 }); scene.add(stone.mesh(mats.stone));
  scene.add(deco.mesh((mats.deco = toy({}, { glow: .45 }))));
  return { mats, tick: (t) => tick.forEach((f) => f(t)) };
}
