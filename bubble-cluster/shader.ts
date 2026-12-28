/** One quad per bubble, drawn with instancing. All the "3D" happens in the fragment shader. */

export const VERTEX = `#version 300 es
layout(location=0) in vec4 body;   // centre x, y and radius in css px, logo layer
layout(location=1) in vec4 motion; // squash vector x, y, hover 0-1, random seed
layout(location=2) in vec3 tint;   // light inside the bubble
layout(location=4) in vec2 state;  // logo pop (springs past 1), and 0-1 for stepping back
layout(location=3) in vec3 paint;  // film colour, for the single and logo modes
uniform vec2 view;
out vec2 disc;
out float radius;
flat out vec4 info; // layer, hover, seed, step back
flat out float pop;
flat out vec3 glow;
flat out vec3 ink;
void main(){
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  disc = corner * 1.05; // a little room for the soft edge
  // Stretch along one axis and shrink along the other, so the volume looks constant.
  vec2 q = motion.xy;
  vec2 p = mat2(1.0 + q.x, q.y, q.y, 1.0 - q.x) * disc * body.z + body.xy;
  gl_Position = vec4(p / view * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y *= -1.0;
  disc.y *= -1.0; // y points up from here on
  radius = body.z;
  info = vec4(body.w, motion.z, motion.w, state.y);
  pop = state.x;
  glow = tint;
  ink = paint;
}`;

/** The page behind the bubbles: a plain colour and the words of the active bubble. */
export const BACKDROP_VERTEX = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const BACKDROP_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D words;
uniform vec3 backdrop;
uniform float reveal;
out vec4 color;
void main(){
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(words, 0));
  vec4 ink = texture(words, vec2(uv.x, 1.0 - uv.y)) * reveal;
  color = vec4(backdrop * (1.0 - ink.a) + ink.rgb, 1.0);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray logos;
uniform sampler2D words;    // the text behind the bubbles, as large as the canvas
uniform vec3 backdrop;
uniform float reveal;       // how visible that text is
uniform float density;      // device px per css px
uniform sampler2D gradient; // your colours, wraps around
uniform float flow;         // grows with time, moves the swirls
uniform vec2 light;       // pointer position, -1 to 1, nudges the lights
uniform int mode;           // 0 rainbow, 1 gradient, 2 one colour per bubble
uniform float amount;
uniform float strength;
uniform float spread;
uniform float middle;
uniform float saturation;
uniform float bands;
uniform vec2 direction;     // which way the colours run
uniform float swirl;
uniform float shift;
uniform float variation;
uniform float contrast;
uniform float shine;
uniform float logoSize;
in vec2 disc;
in float radius;
flat in vec4 info;
flat in float pop;
flat in vec3 glow;
flat in vec3 ink;
out vec4 color;

// A soft rectangular studio light hanging in direction l.
float softbox(vec3 v, vec3 l, vec2 size, float blur){
  float facing = dot(v, l);
  if (facing <= 0.0) return 0.0;
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), l));
  vec2 p = vec2(dot(v, side), dot(v, cross(l, side))) / facing;
  vec2 d = abs(p) - size + 0.12;
  float box = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.12;
  return 1.0 - smoothstep(-blur, blur, box);
}

// The room the bubble reflects: dark walls, a little brighter above.
vec3 room(vec3 v){
  return mix(vec3(0.05, 0.06, 0.10), vec3(0.42, 0.48, 0.62), smoothstep(-0.7, 1.0, v.y));
}

// Its lights: a big one top left and a strip on the right. They sit slightly behind
// the bubble, which puts their reflections near the rim and clear of the logo.
vec3 lamps(vec3 v){
  vec3 key = normalize(vec3(-0.66 + light.x * 0.22, 0.74 + light.y * 0.22, -0.06));
  vec3 strip = normalize(vec3(0.95 + light.x * 0.15, -0.16 + light.y * 0.2, -0.22));
  vec3 c = vec3(0.0);
  c += vec3(1.0, 0.98, 0.95) * 11.0 * softbox(v, key, vec2(0.42, 0.30), 0.05);
  c += vec3(0.75, 0.86, 1.0) * 3.5 * softbox(v, strip, vec2(0.16, 0.75), 0.10);
  return c;
}

// Turns a colour around the grey axis. 1 is a full circle.
vec3 turn(vec3 c, float by){
  float a = by * 6.28319;
  vec3 axis = vec3(0.57735);
  return c * cos(a) + cross(axis, c) * sin(a) + axis * dot(axis, c) * (1.0 - cos(a));
}

// Soap film colour: light bouncing off the two faces of a thin wall interferes,
// and which wavelengths survive depends on the wall's thickness and the angle.
// The other modes keep the same moving bands and only swap the colours.
vec3 film(vec3 n, float seed){
  float t = flow + seed * 40.0;
  vec3 p = n * 2.1 + seed * 9.0;
  p += 0.7 * sin(p.yzx * 1.3 + vec3(t, t * 0.8, -t * 0.6));
  p += 0.4 * sin(p.zxy * 2.1 - vec3(t * 0.7, t, t * 0.5));
  float wave = sin(p.x + p.y) * 0.5 + sin(p.y * 1.4 - p.z) * 0.5;
  // In nm. Gravity makes a real film thin at the top.
  float thickness = 410.0 + bands * (wave * 240.0 * swirl - 150.0 * dot(n.xy, direction));
  float bent = sqrt(1.0 - (1.0 - n.z * n.z) / 1.77);
  float path = 2.0 * 1.33 * thickness * bent;
  float slide = shift + (seed - 0.5) * variation;
  if (mode == 0) {
    vec3 wavelength = vec3(650.0, 532.0, 450.0); // red, green, blue
    return max(vec3(0.0), turn(0.5 - 0.5 * cos(6.28319 * path / wavelength), slide));
  }
  float band = path / 532.0;
  vec3 c = mode == 1 ? textureLod(gradient, vec2(band + slide, 0.5), 0.0).rgb : ink;
  return c * mix(1.0, 0.5 - 0.5 * cos(6.28319 * band), contrast);
}

// What you see through the bubble. The wall bends it more towards the rim, and
// splits the colours a little there. A bubble that has stepped back doesn't bend it at
// all, so the words stay readable.
vec3 through(float r){
  vec2 size = vec2(textureSize(words, 0));
  vec2 bend = disc * radius * density * (0.42 * pow(r, 5.0) - 0.05) * (1.0 - info.w);
  vec3 c = backdrop;
  for (int i = 0; i < 3; i++) {
    vec2 uv = (gl_FragCoord.xy + bend * (0.94 + 0.06 * float(i))) / size;
    vec4 ink = textureLod(words, vec2(uv.x, 1.0 - uv.y), 0.0) * reveal;
    c[i] = backdrop[i] * (1.0 - ink.a) + ink[i];
  }
  return c;
}

void main(){
  float r = length(disc);
  float px = fwidth(r);
  float edge = 1.0 - smoothstep(1.0 - px * 1.5, 1.0, r);
  if (edge <= 0.0) discard;

  // The flat disc becomes a sphere: this is the surface direction at this pixel.
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 n = vec3(disc, z);
  float rim = pow(1.0 - z, 2.6);
  float mirror = 0.055 + 0.8 * rim; // glass reflects more at grazing angles

  vec3 soap = mix(vec3(0.55), film(n, info.z) * 1.25, amount);

  // Front wall, then the far wall seen from inside, which flips the room upside down.
  vec3 seen = reflect(vec3(0.0, 0.0, -1.0), n);
  vec3 inner = normalize(vec3(-disc * 0.86, z + 0.12));
  vec3 behind = reflect(vec3(0.0, 0.0, -1.0), inner);

  vec3 tinted = mix(vec3(1.0), soap * 1.6, mode == 0 ? 0.72 : 0.72 + 0.28 * amount);
  vec3 shell = room(seen) * mirror * tinted;
  vec3 glint = lamps(seen) * (0.13 + 0.25 * rim) * mix(vec3(1.0), tinted, 0.35) * shine; // nearly white
  shell += (room(behind) + lamps(behind)) * (0.022 + 0.09 * rim) * tinted;
  float band = smoothstep(1.0 - max(spread, 0.01), 1.0, r);
  shell += soap * (0.19 * middle + 0.42 * band * band * strength);
  shell *= shine;

  // Logo colour scattered through the bubble, pooling opposite the main light.
  float pool = smoothstep(-0.5, 1.0, dot(disc, normalize(vec2(0.5, -0.85))));
  shell += glow * (0.035 + 0.30 * pool * r * r + 0.16 * rim) * (1.0 + info.y * 0.9);

  vec3 grey = vec3(0.299, 0.587, 0.114);
  shell = max(vec3(0.0), mix(vec3(dot(shell, grey)), shell, saturation));
  glint = max(vec3(0.0), mix(vec3(dot(glint, grey)), glint, saturation));

  // The logo floats at the centre and is bent a little by the curved wall.
  vec2 uv = disc * (1.0 + 0.16 * r * r) - light * vec2(0.018, 0.018);
  uv = uv / (logoSize * (1.0 + pop * 0.34)) * vec2(0.5, -0.5) + 0.5;
  // Popped, it floats above the glass and drops a soft shadow (a blurry mip level).
  float shade = textureLod(logos, vec3(uv - vec2(0.03, 0.07) * pop, info.x), 4.5).a * clamp(pop, 0.0, 1.0);
  // Mip level comes from the smooth coordinate, before the bounds check.
  vec2 gx = dFdx(uv), gy = dFdy(uv);
  vec4 logo = vec4(0.0);
  if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0)
    logo = textureGrad(logos, vec3(uv, info.x), gx, gy);
  logo.rgb *= 0.9 + 0.14 * disc.y;

  float body = 0.10 + 0.25 * rim;
  vec3 lit = 1.0 - exp(-shell * 1.35);
  if (mode != 0) {
    // Scale all three channels together, so a picked colour keeps its hue when it gets bright.
    float peak = max(max(shell.r, shell.g), max(shell.b, 1e-4));
    lit = shell / peak * (1.0 - exp(-peak * 1.35));
  }
  lit = 1.0 - (1.0 - lit) * exp(-glint * 1.35); // the highlight goes on top and can reach white
  lit *= 1.0 - 0.6 * shade;
  float lift = clamp(pop, 0.0, 1.0);
  vec3 c = mix(lit, lit * (1.0 - logo.a), lift) + logo.rgb * (1.0 - lit * 0.75 * (1.0 - lift));
  // A grain too fine to see, which stops dark gradients from banding.
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  vec3 world = through(r);
  c += world * (1.0 - max(logo.a, body)) * (1.0 - 0.35 * shade);
  // While another bubble is active this one fades back, so the words can be read.
  color = vec4(mix(c, world, 0.84 * info.w), 1.0) * edge;
}`;
