// Low-level helpers: the toy-map material, and a builder that merges coloured parts into one mesh
import * as THREE from 'three';

// Bend the world away from the camera so the horizon curves like a small planet.
// Only perspective cameras bend, which keeps the shadow camera straight.
export const BEND = 0.00042;
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position =', `
if ( projectionMatrix[2][3] < -0.5 ) mvPosition.xyz -= normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) * dot( mvPosition.xz, mvPosition.xz ) * ${BEND};
gl_Position =`);

export const shared = { uTime: { value: 0 }, uGlow: { value: 0 }, uFloor: { value: new THREE.Color() }, uRim: { value: 0.22 } };

// Lambert plus a soft rim light, a warm uplight for night, and a dissolve when something blocks the camera
export function toy(params = {}, { glow = false, lift = 0, body = '', head = '', fade = true } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...params });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, params.userData?.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', `vec4 wp0 = vec4(transformed,1.);
#ifdef USE_INSTANCING
wp0 = instanceMatrix*wp0;
#endif
vWP=(modelMatrix*wp0).xyz;
#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP; uniform float uTime,uGlow,uRim; uniform vec3 uFloor;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${fade ? 'float dz=length(vViewPosition); if(dz<13. && h21(floor(gl_FragCoord.xy/2.))>smoothstep(5.,13.,dz)) discard;' : ''}
${body}`)
      .replace('#include <opaque_fragment>', `float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
outgoingLight+=diffuseColor.rgb*rim*uRim;
${glow ? 'outgoingLight+=diffuseColor.rgb*mix(uFloor,vec3(1.),.45)*uGlow*' + Number(glow).toFixed(2) + '*(.55+.75*exp(-max(vWP.y-1.,0.)*.12));' : ''}
outgoingLight=mix(outgoingLight,diffuseColor.rgb,${lift.toFixed(2)});
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => glow + '|' + lift + body + head + fade;
  return m;
}

const c = new THREE.Color(), v = new THREE.Vector3();
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.stack = [new THREE.Matrix4()]; }
  get m() { return this.stack[this.stack.length - 1]; }
  // run fn with everything it adds moved by x,y,z, turned by ry, tilted by rz and scaled by s
  at(x, y, z, ry, fn, s = 1, rz = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
    this.stack.push(this.m.clone().multiply(m)); fn(this); this.stack.pop();
  }
  // color: a colour, or (x,y,z)=>colour in the part's own space
  add(geo, color, x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, smooth = false, s = [1, 1, 1] } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    const fn = typeof color === 'function' ? color : null;
    const P = g.attributes.position, cols = [];
    c.set(fn ? '#fff' : color);
    for (let i = 0; i < P.count; i++) { if (fn) c.set(fn(P.getX(i), P.getY(i), P.getZ(i))); cols.push(c.r, c.g, c.b); }
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...s));
    const m = this.m.clone().multiply(local);
    g = g.clone().applyMatrix4(m); if (!smooth) g.computeVertexNormals();
    const A = g.attributes.position.array, B = g.attributes.normal.array;
    for (let i = 0; i < A.length; i++) { this.p.push(A[i]); this.n.push(B[i]); }
    for (const q of cols) this.c.push(q);
    return this;
  }
  box(w, h, d, color, x = 0, y = 0, z = 0, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  cyl(r1, r2, h, color, x = 0, y = 0, z = 0, seg = 20, o) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y + h / 2, z, { smooth: false, ...o }); }
  ball(r, color, x = 0, y = 0, z = 0, o) { return this.add(new THREE.SphereGeometry(r, 16, 12), color, x, y, z, { smooth: true, ...o }); }
  lathe(pts, color, x = 0, y = 0, z = 0, seg = 20, o) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), color, x, y, z, { smooth: true, ...o }); }
  // world position of a local point, for lamps and labels
  world(x, y, z) { return v.set(x, y, z).applyMatrix4(this.m).clone(); }
  mesh(mat, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; return m;
  }
}
export const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t)));
