/**
 * Diamond shaders (WebGL2 / GLSL ES 3.00).
 *
 * The fragment shader is a small geometric-optics ray tracer:
 *   1. Light entering the front facet is refracted (Snell, n ≈ 2.42).
 *   2. Inside the stone the ray is intersected with the stone's facet
 *      planes (exact — the stone is a convex polyhedron).
 *   3. At each facet, Fresnel decides how much light leaves and how much is
 *      reflected; beyond the ≈24.4° critical angle the reflection is total.
 *   4. Light that leaves samples a procedural jewellery-studio environment
 *      (soft key, cool rim, warm fill, a few small sources on a dark room).
 *
 * The environment is fixed in WORLD space while the stone rotates, so as the
 * facets turn they catch and lose each source — that is the scintillation.
 * Dispersion traces R/G/B with slightly different indices (±0.6 %) — fire is
 * kept deliberately small; the stone stays white / platinum.
 */

export const VERTEX = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform mat4 uMvp;
out vec3 vPos;
out vec3 vNormal;
void main() {
  vPos = aPosition;
  vNormal = aNormal;
  gl_Position = uMvp * vec4(aPosition, 1.0);
}
`;

export function fragmentSource(opts: { planes: Float32Array; bounces: number; dispersion: boolean }): string {
  const NPL = opts.planes.length / 4;
  // The stone's planes never change, so they are baked in as a compile-time constant array:
  // the compiler can keep them in constant memory and optimise the intersection loop, which a
  // dynamically indexed uniform array prevents (≈ an order of magnitude on Apple GPUs).
  const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : n.toPrecision(7));
  const planeList = Array.from({ length: NPL }, (_, i) =>
    `vec4(${f(opts.planes[i * 4])},${f(opts.planes[i * 4 + 1])},${f(opts.planes[i * 4 + 2])},${f(opts.planes[i * 4 + 3])})`,
  ).join(",\n  ");
  return /* glsl */ `#version 300 es
precision highp float;
#define NP ${NPL}
#define BOUNCES ${opts.bounces}
${opts.dispersion ? "#define DISPERSION" : ""}

const vec4 PLANES[NP] = vec4[NP](
  ${planeList}
);
uniform vec3 uCam;      // camera position, object space
uniform mat3 uRot;      // object -> world
uniform vec3 uIor;      // per-channel index of refraction
uniform float uExposure;

in vec3 vPos;
in vec3 vNormal;
out vec4 outColor;

// Rectangular soft box: c = direction to its centre, hs = half extents (tangent units), soft = edge softness.
float box(vec3 w, vec3 c, vec3 up, vec2 hs, float soft) {
  float z = dot(w, c);
  if (z <= 0.0) return 0.0;
  vec3 r = normalize(cross(up, c));
  vec3 u = cross(c, r);
  vec2 e = abs(vec2(dot(w, r), dot(w, u)) / z) / hs;
  return (1.0 - smoothstep(1.0 - soft, 1.0, e.x)) * (1.0 - smoothstep(1.0 - soft, 1.0, e.y));
}

float spot(vec3 w, vec3 c, float size) {
  float d = dot(w, normalize(c));
  return smoothstep(1.0 - size, 1.0 - size * 0.25, d);
}

// The studio. A dark room; a few sources of very different size and temperature.
vec3 studio(vec3 w) {
  float up = clamp(w.y * 0.5 + 0.5, 0.0, 1.0);
  // Faint warm room, a little lighter overhead so dark facets never go dead black.
  vec3 col = mix(vec3(0.010, 0.0095, 0.009), vec3(0.085, 0.080, 0.072), smoothstep(0.1, 0.95, up));

  // Soft key — large, upper left, neutral-warm (~5200 K).
  col += vec3(1.00, 0.97, 0.93) * 4.4 * box(w, normalize(vec3(-0.58, 0.60, 0.55)), vec3(0.0, 1.0, 0.0), vec2(0.70, 0.40), 0.22);
  // Cool rim — tall strip, right.
  col += vec3(0.80, 0.90, 1.00) * 4.6 * box(w, normalize(vec3(0.86, 0.20, 0.42)), vec3(0.0, 1.0, 0.0), vec2(0.20, 0.95), 0.55);
  // Overhead — what the table sees when it faces the lamp.
  col += vec3(1.00, 0.98, 0.95) * 1.9 * box(w, normalize(vec3(0.05, 1.0, 0.22)), vec3(0.0, 0.0, -1.0), vec2(0.42, 0.22), 0.3);
  // Very subtle warm fill, low left — keeps lower facets silver, not blue.
  col += vec3(1.00, 0.84, 0.64) * 0.85 * box(w, normalize(vec3(-0.80, -0.22, 0.52)), vec3(0.0, 1.0, 0.0), vec2(0.50, 0.28), 0.8);
  // A few small sources: these are what flash as individual facets turn.
  col += vec3(1.0, 0.98, 0.95) * 16.0 * spot(w, vec3( 0.22, 0.52, 0.84), 0.0035);
  col += vec3(1.0, 0.99, 0.97) * 13.0 * spot(w, vec3(-0.40, 0.16, 0.90), 0.0028);
  col += vec3(0.9, 0.95, 1.00) * 12.0 * spot(w, vec3( 0.62,-0.18, 0.76), 0.0030);
  col += vec3(1.0, 0.96, 0.90) * 10.0 * spot(w, vec3(-0.08, 0.86, 0.50), 0.0040);
  return col;
}

vec3 env(vec3 objDir) { return studio(uRot * objDir); }

// Unpolarised Fresnel reflectance, light travelling inside (index n) towards vacuum.
float fresnelInside(float cosI, float n) {
  float s2 = n * n * (1.0 - cosI * cosI);
  if (s2 >= 1.0) return 1.0;
  float cosT = sqrt(1.0 - s2);
  float rs = (n * cosI - cosT) / (n * cosI + cosT);
  float rp = (cosI - n * cosT) / (cosI + n * cosT);
  return 0.5 * (rs * rs + rp * rp);
}

vec3 trace(vec3 p, vec3 d, float n) {
  vec3 acc = vec3(0.0);
  float thr = 1.0;
  for (int b = 0; b < BOUNCES; b++) {
    float tMin = 1e5;
    vec3 nrm = vec3(0.0, 1.0, 0.0);
    for (int i = 0; i < NP; i++) {
      vec4 pl = PLANES[i];
      float den = dot(pl.xyz, d);
      if (den > 1e-4) {
        float t = (pl.w - dot(pl.xyz, p)) / den;
        if (t < tMin) { tMin = t; nrm = pl.xyz; }
      }
    }
    p += d * tMin;
    float c = dot(d, nrm);
    float F = fresnelInside(c, n);
    if (F < 1.0) {
      vec3 out_ = refract(d, -nrm, n);
      acc += env(out_) * thr * (1.0 - F);
    }
    thr *= F * 0.985; // a hair of absorption per bounce
    d = reflect(d, nrm);
    if (thr < 0.012) break;
  }
  // Light still bouncing: approximate its eventual exit instead of leaving dead-black facets.
  acc += env(d) * thr * 0.55;
  return acc;
}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vPos - uCam);                // camera -> surface
  float cosV = clamp(dot(-V, N), 0.0, 1.0);

  // Light reflected straight off the polished front facet.
  float F0 = 0.172;                                // ((2.42 - 1) / (2.42 + 1))^2
  float Fr = F0 + (1.0 - F0) * pow(1.0 - cosV, 5.0);
  vec3 refl = env(reflect(V, N));

#ifdef DISPERSION
  vec3 inside;
  inside.r = trace(vPos, refract(V, N, 1.0 / uIor.r), uIor.r).r;
  inside.g = trace(vPos, refract(V, N, 1.0 / uIor.g), uIor.g).g;
  inside.b = trace(vPos, refract(V, N, 1.0 / uIor.b), uIor.b).b;
#else
  vec3 inside = trace(vPos, refract(V, N, 1.0 / uIor.g), uIor.g);
#endif

  // Platinum-clear: a whisper of cool, no body colour.
  vec3 col = (inside * vec3(0.975, 0.985, 1.0)) * (1.0 - Fr) + refl * Fr;
  col = aces(col * uExposure);
  col = pow(col, vec3(1.0 / 2.2));
  outColor = vec4(col, 1.0);
}
`;
}
