// The traveller: sun hat, backpack, marigold scarf
import * as THREE from 'three';
import { Kit, toy } from './kit.js';

export function buildTraveller() {
  const g = new THREE.Group(), mat = toy({}, { glow: .4, fade: false, lift: .3 }), part = (fn, x = 0, y = 0, z = 0) => { const k = new Kit(); fn(k); const m = k.mesh(mat); m.position.set(x, y, z); return m; };
  const cap = (k, r, l, c, x, y, z, o) => k.add(new THREE.CapsuleGeometry(r, l, 5, 12), c, x, y, z, { smooth: true, ...o });
  const SKIN = '#c98a5e', KURTA = '#ffffff', PANT = '#33548c';
  const body = part((k) => {
    k.lathe([[0, 0], [.34, 0], [.37, .15], [.3, .5], [.31, .82], [.24, 1.02], [.1, 1.08], [0, 1.08]], KURTA, 0, 1.28, 0, 18, { s: [1, 1, .78] });
    k.lathe([[.375, 0], [.385, .06], [.375, .12]], '#22b7c9', 0, 1.36, 0, 18, { s: [1, 1, .8] });
    k.add(new THREE.TorusGeometry(.19, .085, 8, 18), '#ff8a1f', 0, 2.32, .01, { rx: 1.45, smooth: true }); cap(k, .075, .5, '#ff8a1f', .13, 1.98, .24, { rz: -.12 }); cap(k, .075, .3, '#ffb02e', -.12, 2.05, .24, { rz: .12 });
    cap(k, .27, .34, '#f2415f', 0, 1.86, -.36, { s: [1, 1, .72] }); cap(k, .17, .12, '#ffc933', 0, 1.7, -.56, { s: [1, 1, .6] }); k.cyl(.11, .11, .62, '#22b7c9', -.31, 2.3, -.36, 10, { rz: Math.PI / 2 });
    k.ball(.3, SKIN, 0, 2.66, 0, { s: [.95, 1.05, .95] }); k.ball(.31, '#3a2a2a', 0, 2.7, -.05, { s: [1, 1, .95] });
    k.cyl(.6, .62, .06, '#ffdf8e', 0, 2.82, 0, 26); k.lathe([[.36, 0], [.35, .16], [.27, .29], [0, .34]], '#ffdf8e', 0, 2.86, 0, 20); k.cyl(.37, .37, .09, '#f2415f', 0, 2.87, 0, 20);
  });
  const leg = (s) => part((k) => { cap(k, .15, .85, PANT, 0, -.55, 0); k.add(new THREE.CapsuleGeometry(.14, .2, 4, 10), '#ff8a1f', 0, -1.2, .08, { rx: Math.PI / 2, smooth: true }); }, s * .17, 1.36, 0);
  const arm = (s) => part((k) => { cap(k, .1, .42, KURTA, 0, -.26, 0); cap(k, .08, .26, SKIN, 0, -.72, .03); }, s * .4, 2.2, 0);
  const L = leg(1), R = leg(-1), A = arm(1), B = arm(-1); A.rotation.z = .16; B.rotation.z = -.16;
  const man = new THREE.Group(); man.add(body, L, R, A, B); man.scale.setScalar(1.05); g.add(man);
  // Location ring, pulse and heading wedge on the ground
  const flat = (geo, color, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.rotation.x = -Math.PI / 2; m.position.y = .14; return m; };
  const ring = flat(new THREE.RingGeometry(.95, 1.2, 48), '#ffffff', .95), dot = flat(new THREE.CircleGeometry(.95, 48), '#19c3e6', .55), pulse = flat(new THREE.RingGeometry(.94, 1, 72), '#ffffff', .6), reach = flat(new THREE.RingGeometry(11.7, 12, 96), '#ffffff', .55), wash = flat(new THREE.CircleGeometry(11.8, 72), '#ffffff', .07);
  const tri = new THREE.Shape(); tri.moveTo(0, -2.1); tri.lineTo(.5, -1.42); tri.quadraticCurveTo(0, -1.58, -.5, -1.42); const head = flat(new THREE.ShapeGeometry(tri), '#ffffff', 1);
  const still = new THREE.Group(); still.add(ring, dot, pulse, reach, wash); g.add(still); man.add(head);
  g.tick = (t, walk, heading) => {
    man.rotation.y = heading; const s = Math.sin(t * 9) * .62 * walk;
    L.rotation.x = s; R.rotation.x = -s; A.rotation.x = -s * .8; B.rotation.x = s * .8; man.position.y = Math.abs(Math.cos(t * 9)) * .09 * walk + Math.sin(t * 2) * .012;
    const p = (t * .32) % 1; pulse.scale.setScalar(1 + p * 11); pulse.material.opacity = .6 * (1 - p);
  };
  return g;
}
