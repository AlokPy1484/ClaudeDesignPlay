// Ghat and bazaar stops: a lotus bud on a slim pole that opens into a spinning picture disc when you are close
import * as THREE from 'three';
import { Kit, toy } from './kit.js';

const ICON = {
  lamp: (c) => { c.beginPath(); c.moveTo(60, 150); c.quadraticCurveTo(128, 215, 196, 150); c.closePath(); c.fill(); c.beginPath(); c.moveTo(128, 50); c.bezierCurveTo(172, 100, 160, 138, 128, 138); c.bezierCurveTo(96, 138, 84, 100, 128, 50); c.fill(); },
  flame: (c) => { c.beginPath(); c.moveTo(132, 38); c.bezierCurveTo(196, 96, 192, 200, 128, 204); c.bezierCurveTo(60, 200, 68, 128, 100, 104); c.bezierCurveTo(104, 128, 118, 128, 122, 112); c.bezierCurveTo(128, 88, 122, 64, 132, 38); c.fill(); },
  boat: (c) => { c.beginPath(); c.moveTo(42, 146); c.lineTo(214, 146); c.quadraticCurveTo(190, 194, 128, 194); c.quadraticCurveTo(66, 194, 42, 146); c.fill(); c.fillRect(122, 52, 10, 90); c.beginPath(); c.moveTo(138, 58); c.quadraticCurveTo(190, 90, 180, 132); c.lineTo(138, 132); c.fill(); },
  steps: (c) => { for (let i = 0; i < 4; i++) c.fillRect(56 + i * 16, 176 - i * 28, 144 - i * 32, 22); c.beginPath(); c.moveTo(128, 34); c.lineTo(152, 84); c.lineTo(104, 84); c.fill(); },
  sun: (c) => { c.beginPath(); c.arc(128, 128, 38, 0, 7); c.fill(); for (let i = 0; i < 10; i++) { c.save(); c.translate(128, 128); c.rotate(i * Math.PI / 5); c.beginPath(); c.moveTo(-11, -52); c.lineTo(0, -88); c.lineTo(11, -52); c.fill(); c.restore(); } },
  bell: (c) => { c.beginPath(); c.moveTo(60, 176); c.quadraticCurveTo(84, 156, 84, 116); c.quadraticCurveTo(84, 66, 128, 62); c.quadraticCurveTo(172, 66, 172, 116); c.quadraticCurveTo(172, 156, 196, 176); c.fill(); c.beginPath(); c.arc(128, 190, 16, 0, 7); c.arc(128, 52, 12, 0, 7); c.fill(); },
  bull: (c) => { c.beginPath(); c.moveTo(82, 96); c.quadraticCurveTo(44, 88, 46, 44); c.quadraticCurveTo(66, 76, 100, 76); c.lineTo(156, 76); c.quadraticCurveTo(190, 76, 210, 44); c.quadraticCurveTo(212, 88, 174, 96); c.lineTo(168, 150); c.quadraticCurveTo(160, 204, 128, 204); c.quadraticCurveTo(96, 204, 88, 150); c.fill(); },
};
function face(icon, a, b) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(128, 300, 170, 0, 7); c.fill(); c.fillStyle = '#fff'; ICON[icon](c);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const PAL = { fresh: ['#25c8ff', '#1487f0', '#0fa5f5', '#8fe9ff'], seen: ['#ff8fd0', '#d948b8', '#e85cc4', '#ffc9ea'] };

export function buildStop(place) {
  const g = new THREE.Group(); g.position.set(place.pos[0], 0, place.pos[1]);
  const make = (pal) => {
    const [a, b, c, lite] = PAL[pal], mat = toy({}, { glow: .35, fade: false, lift: .5 }), s = new THREE.Group();
    const pole = new Kit(); pole.cyl(1.15, 1.3, .22, '#ffffff', 0, 0, 0, 28).cyl(.85, .85, .1, c, 0, .22, 0, 28).cyl(.1, .15, 3.1, c, 0, .3, 0, 10).ball(.2, lite, 0, 3.4, 0); s.add(pole.mesh(mat));
    const bud = new Kit(), petal = (n, R, h, lean, col) => { for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; bud.add(new THREE.SphereGeometry(.42, 10, 8), col, Math.cos(w) * R, h, Math.sin(w) * R, { smooth: true, ry: -w, rz: -lean, s: [.42, 1.35, .8] }); } };
    petal(8, .55, .15, .75, c); petal(8, .34, .32, .38, a); petal(5, .14, .42, .1, lite); const B = bud.mesh(mat); B.position.y = 3.75; s.add(B);
    const D = new THREE.Group(), rim = new Kit(); rim.add(new THREE.TorusGeometry(1.5, .13, 10, 48), '#ffffff', 0, 0, 0, { smooth: true }).add(new THREE.TorusGeometry(1.78, .07, 8, 48), c, 0, 0, 0, { smooth: true }); for (let i = 0; i < 12; i++) { const w = i / 12 * Math.PI * 2; rim.add(new THREE.SphereGeometry(.24, 10, 8), i % 2 ? a : lite, Math.cos(w) * 1.98, Math.sin(w) * 1.98, 0, { smooth: true, rz: w, s: [1.25, .7, .45] }); }
    D.add(rim.mesh(mat)); const tex = face(place.icon, a, b); for (const r of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.45, 40), new THREE.MeshBasicMaterial({ map: tex })); m.rotation.y = r; m.position.z = r ? -.05 : .05; D.add(m); }
    D.position.y = 5.3; s.add(D); return { s, B, D };
  };
  const kinds = { fresh: make('fresh'), seen: make('seen') }; kinds.seen.s.visible = false; g.add(kinds.fresh.s, kinds.seen.s);
  let open = 0, spin = 0, v = 0; g.seen = false;
  g.spin = () => { v = 16; setTimeout(() => { g.seen = true; kinds.fresh.s.visible = false; kinds.seen.s.visible = true; }, 700); };
  g.tick = (t, dt, dist, yaw) => {
    open += ((dist < 13 ? 1 : 0) - open) * Math.min(1, dt * 6); v *= Math.exp(-dt * 1.6); spin += v * dt;
    for (const { B, D } of Object.values(kinds)) { B.scale.setScalar(Math.max(.001, 1.15 * (1 - open))); B.rotation.y = t * .8; B.position.y = 3.75 + Math.sin(t * 1.6 + place.pos[0]) * .12; D.scale.setScalar(Math.max(.001, open)); D.rotation.y = yaw + spin + Math.sin(t * .7) * .25; }
  };
  return g;
}
