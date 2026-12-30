import * as THREE from 'three';
import { Kit, toy, shared, BEND } from './kit.js';
import { THEMES } from './themes.js';
import { LANDMARKS, STOPS, START, RING } from './places.js';
import { buildCity, streets, ribbon } from './city.js';
import { buildLandmark, spinner } from './temples.js';
import { buildStop } from './stops.js';
import { buildTraveller } from './traveller.js';

const canvas = document.getElementById('map'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 1.5, 900); scene.fog = new THREE.Fog('#fff', 80, 300);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- light and sky ----
const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 1, far: 220 }); scene.add(sun, sun.target, hemi);
const su = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, co: { value: 0 }, st: { value: 0 }, o1: { value: new THREE.Color() }, o2: { value: new THREE.Color() }, od: { value: new THREE.Vector4(0, 1, 0, 0) }, uTime: shared.uTime };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({
  side: 1, depthWrite: false, depthTest: false, uniforms: su, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 a,b,c,cl,o1,o2; uniform vec4 od; uniform float co,st,uTime;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// puffy flat-bottomed clouds built from rows of circles
float puff(vec2 p,float s){ vec2 q=p/vec2(1.,.34)*s; float i=floor(q.x), m=0.; float r=h(vec2(i,floor(s*7.))); vec2 f=vec2(fract(q.x)-.5,q.y-.25-r*.5);
 if(r<.38) return 0.; f*=vec2(3.1,1.25)/(.6+.6*r); for(int k=-2;k<3;k++){ float kk=float(k); float R=.5-.12*abs(kk)+.12*h(vec2(i+kk,r)); m=max(m,smoothstep(R,R-.05,length(f-vec2(kk*.42,.0)))); } return m*smoothstep(-.14,.3,f.y); }
void main(){ vec3 n=normalize(d); float y=n.y+.13; vec3 k=mix(c,b,smoothstep(.0,.2,y)); k=mix(k,a,smoothstep(.16,.55,y));
 float u=atan(n.z,n.x)*2.4+uTime*.004; float w=max(puff(vec2(u,y-.05),2.9),.7*puff(vec2(u*1.3+4.,y-.02),3.6)); 
 if(st>0.){ vec2 g=vec2(atan(n.z,n.x)*46.,n.y*52.); float r=h(floor(g)); k+=st*step(.93,r)*smoothstep(.16,.04,length(fract(g)-.5))*(.6+.4*sin(uTime*2.+r*90.))*smoothstep(.05,.25,y); }
 if(od.w>0.){ float e=degrees(acos(clamp(dot(n,normalize(od.xyz)),-1.,1.)))*4.; k=mix(k,o2,.75*exp(-max(e-od.w,0.)*.028)); k=mix(k,o1,smoothstep(od.w+1.2,od.w-1.2,e)); }
 k=mix(k,cl,w*co); gl_FragColor=vec4(k,1.);
 #include <colorspace_fragment>
}` })); sky.renderOrder = -50; sky.frustumCulled = false; scene.add(sky);

// ---- map ----
const glows = [], city = buildCity(scene, glows), temples = new Kit(), rings = new Kit();
for (const p of LANDMARKS) buildLandmark(temples, rings, p, (v) => glows.push([v.x, v.y, v.z, '#ffa94a', 2.1, .5]));
const templeMat = toy({}, { glow: true, fade: false, lift: .16 }); scene.add(temples.mesh(templeMat), rings.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false));
const spinners = LANDMARKS.map(spinner); scene.add(...spinners);
const stops = STOPS.map((p) => Object.assign(buildStop(p), { place: p })); scene.add(...stops);
const me = buildTraveller(); scene.add(me);

// Soft light pools, only visible once the lamps are on
const gg = new THREE.BufferGeometry(), gc = new THREE.Color();
gg.setAttribute('position', new THREE.Float32BufferAttribute(glows.flatMap((g) => g.slice(0, 3)), 3));
gg.setAttribute('tint', new THREE.Float32BufferAttribute(glows.flatMap((g) => gc.set(g[3]).toArray()), 3));
gg.setAttribute('size', new THREE.Float32BufferAttribute(glows.flatMap((g) => [g[4], g[5], g[6] || 0]), 3));
const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, px: { value: 1 }, uTime: shared.uTime },
  vertexShader: 'attribute vec3 tint,size; varying vec3 c; varying float s; uniform float px,uTime; void main(){ vec3 transformed=position; if(size.z>.5) transformed.z-=mod(uTime*.25+position.x,6.)-3.;\n#include <project_vertex>\n c=tint; s=size.y*(.82+.18*sin(uTime*7.+position.x*9.+position.z*5.)); gl_PointSize=size.x*px/-mvPosition.z; gl_Position.z-=.03; }',
  fragmentShader: 'varying vec3 c; varying float s; uniform float k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.2)*.42+smoothstep(.2,.06,d)*.55; gl_FragColor=vec4(c*a*s*k,1.);\n#include <colorspace_fragment>\n}' });
const glow = new THREE.Points(gg, gm); glow.frustumCulled = false; scene.add(glow);

// Paper kites over the rooftops
const kites = [['#ff5a6e', -14, 21, 30], ['#ffc933', 24, 25, 26], ['#35c2f0', 2, 28, 46], ['#ff8a1f', 34, 23, -8]].map(([c, x, y, z]) => { const s = new THREE.Shape(); s.moveTo(0, 1.1); s.lineTo(.85, 0); s.lineTo(0, -1.3); s.lineTo(-.85, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c, side: 2 })); const t = new THREE.Mesh(new THREE.PlaneGeometry(.12, 1.8), m.material); t.position.y = -2.1; m.add(t); m.scale.setScalar(.7); m.userData = [x, y, z]; scene.add(m); return m; });

// ---- walking: shortest way along the streets ----
const nodes = [], ids = new Map(), node = (p) => { const k = p[0].toFixed(1) + ',' + p[1].toFixed(1); if (!ids.has(k)) { ids.set(k, nodes.length); nodes.push({ p, to: [] }); } return ids.get(k); };
for (const s of streets) for (let i = 1; i < s.line.length; i++) { const a = node(s.line[i - 1]), b = node(s.line[i]), d = Math.hypot(s.line[i][0] - s.line[i - 1][0], s.line[i][1] - s.line[i - 1][1]); if (a !== b) { nodes[a].to.push([b, d]); nodes[b].to.push([a, d]); } }
const near = (x, z) => { let b = 0, d = 1e9; nodes.forEach((n, i) => { const e = Math.hypot(n.p[0] - x, n.p[1] - z); if (e < d) { d = e; b = i; } }); return b; };
function path(a, b) {
  const D = nodes.map(() => 1e9), from = [], open = new Set([a]); D[a] = 0;
  while (open.size) { let u = -1; for (const o of open) if (u < 0 || D[o] < D[u]) u = o; if (u === b) break; open.delete(u); for (const [v, d] of nodes[u].to) if (D[u] + d < D[v]) { D[v] = D[u] + d; from[v] = u; open.add(v); } }
  const out = []; for (let u = b; u !== undefined; u = from[u]) out.unshift(nodes[u].p); return out;
}
const pos = new THREE.Vector2(...START); let heading = 2.4, walk = 0, route = null, goal = null, walking = false, dirty = 0;
const trailMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { uTime: shared.uTime, col: { value: new THREE.Color('#ff7a1a') } },
  vertexShader: 'varying vec2 u; void main(){ u=uv; vec3 transformed=position;\n#include <project_vertex>\n}',
  fragmentShader: 'varying vec2 u; uniform float uTime; uniform vec3 col; void main(){ float x=abs(u.x-.5)*2.; float v=fract((u.y+x*1.1)/2.6-uTime*.55); float ch=step(.32,v)*step(v,.62)*step(x,.62); vec3 c=mix(col,vec3(1.),ch); float a=smoothstep(1.,.93,x); gl_FragColor=vec4(mix(vec3(1.),c,step(x,.84)),a*.97);\n#include <colorspace_fragment>\n}' });
const trail = new THREE.Mesh(new THREE.BufferGeometry(), trailMat); trail.frustumCulled = false; trail.visible = false; scene.add(trail);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 60, 40, 24, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 1, blending: THREE.NormalBlending, uniforms: { col: { value: new THREE.Color() }, uTime: shared.uTime }, vertexShader: 'varying vec2 u; void main(){ u=uv; vec3 transformed=position;\n#include <project_vertex>\n}', fragmentShader: 'varying vec2 u; uniform vec3 col; uniform float uTime; void main(){ float s=.75+.25*sin(u.x*50.+uTime); gl_FragColor=vec4(mix(col,vec3(1.),.45),pow(1.-u.y,2.4)*.42*s);\n#include <colorspace_fragment>\n}' })); beam.visible = false; scene.add(beam);

function go(place, start = true) {
  goal = place; route = path(near(pos.x, pos.y), near(...(place.gate || place.pos))); walking = start; trail.visible = beam.visible = !!place.name; dirty = 1;
  if (place.name) { beam.position.set(place.pos[0], 29, place.pos[1]); beam.scale.set(place.r * 1.15, 1, place.r * 1.15); beam.material.uniforms.col.value.set(RING[place.ring] || '#19b8f5'); }
}
const left = () => { let d = 0, p = [pos.x, pos.y]; for (const q of route || []) { d += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return d; };

// ---- camera: behind and above, drag to orbit, pinch or scroll to zoom ----
const cam = { yaw: 2.4 + Math.PI, zoom: .45, ty: null, tz: .45, look: new THREE.Vector3(pos.x, 0, pos.y), lift: 0 };
const smooth = (a, b, k) => a + (b - a) * k;
function frame(k) {
  cam.zoom = smooth(cam.zoom, cam.tz, k); if (cam.ty !== null) cam.yaw += Math.atan2(Math.sin(cam.ty - cam.yaw), Math.cos(cam.ty - cam.yaw)) * k;
  const portrait = innerHeight > innerWidth, dist = (13 + cam.zoom * 46) * (portrait ? 1.12 : .92), pitch = .36 + cam.zoom * .5;
  cam.look.lerp(new THREE.Vector3(pos.x, 1.5, pos.y), k * 1.4 > 1 ? 1 : k * 1.4);
  camera.position.set(cam.look.x + Math.sin(cam.yaw) * Math.cos(pitch) * dist, cam.look.y + Math.sin(pitch) * dist + cam.lift, cam.look.z + Math.cos(cam.yaw) * Math.cos(pitch) * dist);
  const ahead = dist * (portrait ? .42 : .3); camera.lookAt(cam.look.x - Math.sin(cam.yaw) * ahead, cam.look.y + dist * .05, cam.look.z - Math.cos(cam.yaw) * ahead);
}
const touch = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; pinch = 0; });
canvas.addEventListener('pointermove', (e) => {
  const p = touch.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); touch.set(e.pointerId, [e.clientX, e.clientY]);
  if (touch.size === 1) { cam.ty = null; cam.yaw -= dx * .0065; cam.tz = Math.min(1, Math.max(0, cam.tz + dy * .0012)); }
  else { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.tz = Math.min(1, Math.max(0, cam.tz - (d - pinch) * .004)); pinch = d; moved = 99; }
});
const up = (e) => { if (touch.delete(e.pointerId) && !touch.size && moved < 8 && e.type === 'pointerup') tap(e.clientX, e.clientY); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.tz = Math.min(1, Math.max(0, cam.tz + e.deltaY * .0011)); }, { passive: false });

const q = new THREE.Vector3();
function project(x, y, z) { // same bend as the shader
  q.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const upv = new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorldInverse), d = (q.x * q.x + q.z * q.z) * BEND; q.addScaledVector(upv, -d);
  const depth = -q.z; q.applyMatrix4(camera.projectionMatrix); return [(q.x * .5 + .5) * innerWidth, (-q.y * .5 + .5) * innerHeight, depth];
}
const all = [...LANDMARKS, ...STOPS];
function tap(x, y) {
  let best = null, bd = 1e9;
  for (const p of all) { const h = p.kind === 'stop' ? 5 : p.r * .8, [a, b, d] = project(p.pos[0], h, p.pos[1]); if (d < 2) continue; const reach = Math.max(34, innerHeight / d * p.r * .9), e = Math.hypot(a - x, b - y) / reach; if (e < 1 && e < bd) { bd = e; best = p; } }
  if (best) { const s = stops.find((o) => o.place === best); if (s && Math.hypot(best.pos[0] - pos.x, best.pos[1] - pos.y) < 13) return s.spin(); return go(best); }
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); const hit = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); if (hit) go({ pos: [hit.x, hit.z] });
}

// ---- name tags ----
const tags = document.getElementById('tags'), els = all.map((p) => { const e = document.createElement('div'); e.className = 'tag ' + p.kind; if (p.ring) e.style.setProperty('--c', RING[p.ring]); const n = document.createElement('b'), h = document.createElement('span'); n.textContent = p.name; h.textContent = p.hi; h.lang = 'hi'; e.append(n, h); tags.append(e); return { e, h, p, shown: null }; });
const TOP = { kashi: 19, durga: 18, manas: 15.5, nepali: 11.5, kalbhairav: 13, kedar: 13, sankat: 12.5, bharat: 10, ratneshwar: 9 };
function label() {
  const placed = [];
  for (const { e, h, p, w } of els.map((o) => ({ ...o, w: Math.hypot(o.p.pos[0] - pos.x, o.p.pos[1] - pos.y) - (o.p === goal ? 1e3 : 0) - (o.p.ring ? 40 : 0) })).sort((a, b) => a.w - b.w)) {
    const dist = Math.hypot(p.pos[0] - pos.x, p.pos[1] - pos.y), P = project(p.pos[0], p.ring ? TOP[p.id] : 8.4, p.pos[1]), d = P[2]; let [x, y] = P; if (p === goal && d > 4) x = Math.min(innerWidth - 90, Math.max(90, x));
    y = Math.max(y, Math.min(70, innerHeight * .1)); let on = d > 4 && x > 80 && x < innerWidth - 80 && y > 26 && y < innerHeight - 40 && (p === goal || (p.ring ? dist < 75 : dist < 13));
    if (on && placed.some(([a, b]) => Math.abs(a - x) < 150 && Math.abs(b - y) < 46)) on = false;
    if (on) { placed.push([x, y]); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; if (p === goal && route) h.textContent = `${Math.max(10, Math.round(left()) * 10)} m`; else if (h.textContent !== p.hi) h.textContent = p.hi; }
    e.classList.toggle('on', on); e.classList.toggle('goal', p === goal);
  }
}

// ---- themes ----
let sunDir = new THREE.Vector3();
function setTheme(name) {
  const t = THEMES[name], M = city.mats, S = (u, v) => u.value.set(v);
  S(su.a, t.sky[0]); S(su.b, t.sky[1]); S(su.c, t.sky[2]); S(su.cl, t.cloud[0]); su.co.value = t.cloud[1]; su.st.value = t.stars;
  sunDir.set(...t.sun[2]).normalize(); const orbDir = name === 'sunrise' ? new THREE.Vector3(.9, .075, -.46) : new THREE.Vector3(.55, .2, -.8); su.od.value.set(...orbDir.normalize().toArray(), t.orb ? t.orb[2] : 0); if (t.orb) { S(su.o1, t.orb[0]); S(su.o2, t.orb[1]); }
  scene.fog.color.set(t.fog); scene.fog.near = t.near; scene.fog.far = t.far; sun.color.set(t.sun[0]); sun.intensity = t.sun[1]; hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2];
  const g = M.ground; S(g.gA, t.ground[0]); S(g.gB, t.ground[1]); S(g.gC, t.ground[2]); for (const k of ['park', 'road', 'edge', 'plaza', 'sand']) M[k].color.set(t[k]);
  const w = M.water; S(w.wA, t.water[0]); S(w.wB, t.water[1]); S(w.wC, t.water[2]); S(w.fogColor, t.fog); w.fogNear.value = t.near; w.fogFar.value = t.far; w.uOrb.value.copy(su.od.value); w.uOrb.value.w = t.orb ? 1 : 0;
  t.walls.forEach((c, i) => M.walls.pal.value[i].set(c)); S(M.walls.wb, t.wallBase); M.window.color.set(t.window); M.stone.color.set(name === 'aarti' ? '#c9a5b8' : '#ffffff');
  shared.uGlow.value = t.glow; shared.uFloor.value.set(t.floor); gm.uniforms.k.value = t.lamps; glow.visible = t.lamps > 0;
  document.documentElement.dataset.look = name; document.querySelectorAll('[data-theme-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.themePick === name));
}
document.querySelectorAll('[data-theme-pick]').forEach((b) => b.addEventListener('click', () => { history.replaceState(null, '', '#' + b.dataset.themePick); setTheme(b.dataset.themePick); }));
const fromHash = () => setTheme(THEMES[location.hash.slice(1)] ? location.hash.slice(1) : 'day'); addEventListener('hashchange', fromHash); fromHash();

function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerHeight > innerWidth ? 52 : 42; camera.updateProjectionMatrix(); gm.uniforms.px.value = innerHeight * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360)); }
addEventListener('resize', size); size();

let last = performance.now(), T = 0;
function step(dt) {
  T += dt; shared.uTime.value = calm ? 0 : T;
  if (walking && route?.length) {
    let go = 9 * dt; while (go > 0 && route.length) { const [x, z] = route[0], d = Math.hypot(x - pos.x, z - pos.y); if (d <= go) { pos.set(x, z); go -= d; route.shift(); } else { pos.x += (x - pos.x) / d * go; pos.y += (z - pos.y) / d * go; go = 0; } }
    const a = route[Math.min(2, route.length - 1)]; if (a) { const h = Math.atan2(a[0] - pos.x, a[1] - pos.y); heading += Math.atan2(Math.sin(h - heading), Math.cos(h - heading)) * Math.min(1, dt * 7); if (!touch.size) cam.ty = heading + Math.PI; }
    if (!route.length) { walking = false; trail.visible = beam.visible = false; goal = null; cam.ty = null; }
    dirty = 1;
  }
  walk = smooth(walk, walking ? 1 : 0, Math.min(1, dt * 8));
  if (dirty && trail.visible && route?.length > 1) { trail.geometry.dispose(); trail.geometry = ribbon([[pos.x, pos.y], ...route], .78, .12); dirty = 0; }
  me.position.set(pos.x, 0, pos.y); me.tick(T, walk, heading); frame(Math.min(1, dt * 4.5));
  sun.target.position.set(cam.look.x - Math.sin(cam.yaw) * 26, 0, cam.look.z - Math.cos(cam.yaw) * 26); sun.position.copy(sun.target.position).addScaledVector(sunDir, 110);
  sky.position.copy(camera.position); if (!calm) { city.tick(T); spinners.forEach((s) => s.tick(T)); }
  for (const s of stops) s.tick(calm ? 0 : T, dt, Math.hypot(s.place.pos[0] - pos.x, s.place.pos[1] - pos.y), cam.yaw);
  for (const k of kites) { const [x, y, z] = k.userData; k.position.set(START[0] + x + Math.sin(T * .3 + x) * 3, y + Math.sin(T * .5 + z) * 1.2, START[1] - z + Math.cos(T * .25 + y) * 2); k.rotation.set(.2, cam.yaw, Math.sin(T * .8 + x) * .35); }
  camera.updateMatrixWorld(); label(); renderer.render(scene, camera);
}
city.tick(0);
let live = true; const loop = (n) => { if (live) step(Math.min(.05, (n - last) / 1000)); last = n; requestAnimationFrame(loop); }; 
// Open with a route already drawn, so the first view shows how directions look
go(LANDMARKS[0], false); requestAnimationFrame(loop); document.getElementById('wait').remove();

// Hooks for posing screenshots
window.varanasiGo = { all, pos, cam, setTheme, go, step, near, nodes, info: renderer.info, setHeading: (h) => (heading = h), pause: () => (live = false), clear: () => { goal = route = null; trail.visible = beam.visible = false; } };
