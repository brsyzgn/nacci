import { drawRelief, drawReverse } from "../../coin/emblem";
import {
  FULLSCREEN_VERTEX,
  easeMotion,
  link,
  measureTiles,
  newMotion,
  type StageEngine,
  type StageOptions,
  type TileRect,
  type TileState,
} from "./stage";

/**
 * COIN STAGE — commemorative coins and their presentation boxes, turning.
 *
 * Same idea, same studio and same camera as the metal stage (`ring-engine`):
 * one WebGL context for the whole row, every object a signed-distance function
 * sphere-traced in a fragment shader, reflections sampled from a procedural
 * jewellery studio fixed in WORLD space — so as a coin turns it catches and
 * loses each soft box.
 *
 * Coin: a rounded disc. The face carries a height map (the emblem) that bends
 * the shading normal — raised metal is frosted, the field is a mirror, the rim
 * and the edge are reeded. Surface treatments are materials (plating, chrome,
 * oxide, enamel in the field); accessories are geometry (a neck-chain loop, a
 * brooch pin on the back) or a second metal on the relief (two-tone).
 * Box: a rounded casket with a seam, a latch and wood grain.
 */

export interface CoinTile {
  kind: "coin" | "box";
  /** Relief / rim / body — normal-incidence reflectance, linear RGB. */
  f0: [number, number, number];
  /** The recessed field, when it differs from the relief (two-tone, oxide). */
  field?: [number, number, number];
  /** 0 = mirror, ~0.2 = satin. */
  rough: number;
  /** Diameter ÷ the largest coin (1 = 7 cm). */
  size?: number;
  /** Half thickness ÷ radius. */
  thick?: number;
  loop?: boolean;
  pin?: boolean;
  /** Enamel colour poured into the field (linear RGB). */
  enamel?: [number, number, number];
  /** Box: wood / paint colour (linear RGB), gloss 0…1, grain 0…1. */
  wood?: [number, number, number];
  gloss?: number;
  grain?: number;
}

export interface CoinStageOptions extends StageOptions {
  tiles: CoinTile[];
  /** Same design, drawn with a finer relief map and a denser frame. Used for the two metals. */
  sharp?: boolean;
}

const PERIOD = 14; // seconds per revolution
const TILT = 0.42;
const INFLATE = 0.14;
const STILL_ANGLE = 0.62;
const BASE_R = 0.8; // radius of the largest coin
const RELIEF_PX = 1024;

const COMMON = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uAngle;
uniform float uTilt;
uniform float uScale;
uniform float uOpacity;
uniform float uGlow;
uniform float uShift;
in vec2 vUv;
out vec4 outColor;

const float TAN_HALF = 0.215;
const float DIST = 6.0;

mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }

float sdBox(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }

// Rectangular soft box: c = direction to its centre, hs = half extents in tangent units.
float box(vec3 w, vec3 c, vec3 up, vec2 hs, float soft) {
  float z = dot(w, c);
  if (z <= 0.0) return 0.0;
  vec3 r = normalize(cross(up, c));
  vec3 u = cross(c, r);
  vec2 e = abs(vec2(dot(w, r), dot(w, u)) / z) / hs;
  return (1.0 - smoothstep(1.0 - soft, 1.0, e.x)) * (1.0 - smoothstep(1.0 - soft, 1.0, e.y));
}

// The studio — the same one the metal bands are photographed in.
vec3 studio(vec3 w, float soft) {
  float up = clamp(w.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 floorC = vec3(0.50, 0.455, 0.385);
  vec3 roomC = mix(vec3(0.070, 0.066, 0.060), vec3(0.17, 0.16, 0.148), smoothstep(0.35, 0.95, up));
  vec3 col = mix(floorC, roomC, smoothstep(0.34, 0.52, up));
  col += vec3(1.00, 0.975, 0.93) * 3.4 * box(w, normalize(vec3(-0.52, 0.66, 0.54)), vec3(0.0, 1.0, 0.0), vec2(0.90, 0.52), soft);
  col += vec3(1.00, 0.985, 0.96) * 2.4 * box(w, normalize(vec3(0.04, 1.0, 0.10)), vec3(0.0, 0.0, -1.0), vec2(0.95, 0.60), soft);
  col += vec3(0.92, 0.96, 1.00) * 3.8 * box(w, normalize(vec3(0.88, 0.12, 0.40)), vec3(0.0, 1.0, 0.0), vec2(0.16, 0.95), soft * 1.2);
  col += vec3(1.00, 0.98, 0.95) * 3.0 * box(w, normalize(vec3(-0.90, 0.06, -0.42)), vec3(0.0, 1.0, 0.0), vec2(0.14, 0.95), soft * 1.2);
  col += vec3(0.95, 0.93, 0.90) * 0.9 * box(w, normalize(vec3(0.15, 0.25, -1.0)), vec3(0.0, 1.0, 0.0), vec2(1.2, 0.7), 0.9);
  col *= 1.0 - 0.92 * box(w, normalize(vec3(-0.80, -0.02, 0.60)), vec3(0.0, 1.0, 0.0), vec2(0.26, 0.85), soft + 0.15);
  col *= 1.0 - 0.90 * box(w, normalize(vec3(0.34, 0.08, 0.94)), vec3(0.0, 1.0, 0.0), vec2(0.16, 0.80), soft + 0.15);
  col *= 1.0 - 0.80 * box(w, normalize(vec3(0.0, -0.55, 0.84)), vec3(0.0, 1.0, 0.0), vec2(0.8, 0.12), soft + 0.15);
  return col * uGlow;
}

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 tone(vec3 lit) { return pow(aces(lit * 0.92), vec3(1.0 / 2.2)); }
`;

function coinFragment(steps: number, reliefPx: number): string {
  return (
    COMMON +
    /* glsl */ `
#define STEPS ${steps}
uniform sampler2D uRelief;
uniform sampler2D uReliefB;
uniform float uLod;
uniform vec3 uF0;
uniform vec3 uField;
uniform float uRough;
uniform float uR;
uniform float uThick;
uniform float uLoop;
uniform float uPin;
uniform vec3 uEnamel;
uniform float uEnamelAmt;

const float BOUND = 1.12;

float sdCoin(vec3 p, float R, float H) {
  float rr = min(H * 0.6, 0.03);
  vec2 d = vec2(length(p.xy), abs(p.z)) - vec2(R, H) + rr;
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - rr;
}
float sdTorusZ(vec3 p, float R, float r) { vec2 q = vec2(length(p.xy) - R, p.z); return length(q) - r; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float map(vec3 p) {
  float R = uR;
  float H = uR * uThick;
  float d = sdCoin(p, R, H);
  if (uLoop > 0.5) {
    // The neck-chain loop: a small ring in the coin's own plane, fused to the rim.
    d = smin(d, sdTorusZ(p - vec3(0.0, R + 0.07, 0.0), 0.115, 0.03), 0.035);
  }
  if (uPin > 0.5) {
    // The brooch back: hinge, pin and catch standing off the reverse.
    float z = -(H + 0.034);
    float pin = sdCapsule(p, vec3(-R * 0.56, R * 0.06, z), vec3(R * 0.50, R * 0.06, z), 0.017);
    float hinge = sdBox(p - vec3(-R * 0.60, R * 0.06, z + 0.012), vec3(0.05, 0.05, 0.028)) - 0.012;
    float latch = sdBox(p - vec3(R * 0.56, R * 0.06, z + 0.012), vec3(0.045, 0.04, 0.028)) - 0.012;
    d = min(d, min(pin, min(hinge, latch)));
  }
  return d;
}

vec3 calcN(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0007;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// Height (x) and its slope (yz) from a face's height map: two kernel widths averaged, so a
// stamped edge reads as a small rounded bevel instead of a one-pixel step.
vec3 sampleRelief(sampler2D tex, vec2 tc, float lod) {
  float e1 = 1.2 / ${reliefPx}.0;
  float e2 = 3.2 / ${reliefPx}.0;
  float hgt = textureLod(tex, tc, lod).r;
  vec2 g1 = vec2(textureLod(tex, tc + vec2(e1, 0.0), lod).r - textureLod(tex, tc - vec2(e1, 0.0), lod).r,
                 textureLod(tex, tc + vec2(0.0, e1), lod).r - textureLod(tex, tc - vec2(0.0, e1), lod).r) / (2.0 * e1);
  vec2 g2 = vec2(textureLod(tex, tc + vec2(e2, 0.0), lod).r - textureLod(tex, tc - vec2(e2, 0.0), lod).r,
                 textureLod(tex, tc + vec2(0.0, e2), lod).r - textureLod(tex, tc - vec2(0.0, e2), lod).r) / (2.0 * e2);
  return vec3(hgt, 0.5 * (g1 + g2));
}

vec3 fresnel(vec3 f0, float c) { return f0 + (1.0 - f0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }

void main() {
  vec2 uv = vUv / uScale;
  uv.y += uShift / (TAN_HALF * DIST);
  float pxAngle = (2.0 * TAN_HALF) / (uRes.y * uScale);

  mat3 R3 = rotX(uTilt) * rotY(uAngle);   // object -> world
  mat3 Rt = transpose(R3);
  vec3 ro = Rt * vec3(0.0, 0.0, DIST);
  vec3 rd = Rt * normalize(vec3(uv * TAN_HALF, -1.0));

  float b = dot(ro, rd);
  float c = dot(ro, ro) - BOUND;
  float h = b * b - c;
  vec4 col = vec4(0.0);

  if (h > 0.0) {
    float sq = sqrt(h);
    float t = -b - sq;
    float t1 = -b + sq;
    float dMin = 1e5, tMin = t;
    bool hit = false;
    vec3 pos = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      pos = ro + rd * t;
      float d = map(pos);
      if (d < dMin) { dMin = d; tMin = t; }
      if (d < max(0.0004, t * pxAngle * 0.3)) { hit = true; break; }
      t += d * 0.9;
      if (t > t1) break;
    }
    float cover = 0.0;
    if (hit) { cover = 1.0; tMin = t; }
    float pf = tMin * pxAngle * 1.1;
    if (!hit) cover = 1.0 - smoothstep(0.0, pf, dMin);
    if (cover > 0.002) {
      pos = ro + rd * tMin;
      vec3 n = calcN(pos);
      float Rr = uR;
      float H = uR * uThick;
      float rad = length(pos.xy) / Rr;
      bool body = rad < 1.02 && abs(pos.z) < H * 1.04;

      vec3 f0 = uF0;
      float soft = 0.16 + uRough * 1.6;
      float frost = 0.0;       // 0 = mirror field, 1 = frosted relief
      float field = 0.0;       // 1 = recessed field of the obverse
      vec3 nn = n;

      if (body && abs(n.z) > 0.6) {
        // Obverse and reverse each carry their own struck design (the reverse is read mirrored).
        bool front = n.z > 0.0;
        vec2 tc = vec2(front ? pos.x : -pos.x, -pos.y) / (2.0 * Rr) + 0.5;
        // Seen at a grazing angle the face is squeezed, so read a blurrier mip (no sparkle on the turn).
        float squeeze = clamp(abs(dot(-rd, n)), 0.05, 1.0);
        float lod = uLod + 0.85 * log2(1.0 / squeeze);
        vec3 sr = front ? sampleRelief(uRelief, tc, lod) : sampleRelief(uReliefB, tc, lod);
        float hgt = sr.x;
        vec2 g = vec2(sr.y, -sr.z) / (2.0 * Rr);
        if (!front) g.x = -g.x;
        field = (1.0 - smoothstep(0.35, 0.65, hgt)) * (1.0 - smoothstep(0.88, 0.91, rad));
        float relief = smoothstep(0.3, 0.7, hgt);
        frost = relief;
        f0 = mix(uField, uF0, relief);
        nn = normalize(vec3(-g * 0.011, n.z > 0.0 ? 1.0 : -1.0));
        // Keep the shading normal on the visible side of the bevel.
        nn = normalize(mix(n, nn, 0.96));
        // The mirror field is very slightly dished, so the studio light sweeps across it as the coin turns.
        nn = normalize(nn + vec3(-pos.xy / Rr * 0.085 * (1.0 - relief), 0.0));
      } else if (body) {
        // The edge: reeded.
        float a = atan(pos.y, pos.x);
        vec3 tg = vec3(-sin(a), cos(a), 0.0);
        nn = normalize(n + tg * sin(a * 96.0) * 0.32);
        frost = 0.2;
      }

      float cosV = dot(-rd, nn);
      vec3 rl = reflect(rd, nn);
      vec3 w = R3 * rl;
      vec3 F = fresnel(f0, cosV);
      vec3 mirror = studio(w, soft);
      vec3 matte = studio(w, 0.55);
      // Proof finish: the struck design is bright frosted metal, the field a deep mirror.
      vec3 frosted = matte * 1.22 + 0.10;
      vec3 lit = F * mix(mirror * 0.7, frosted, frost * 0.9);
      lit += f0 * 0.035;

      if (uEnamelAmt > 0.0 && field > 0.0) {
        // Hard enamel: a deep, glossy colour under a clear glaze.
        vec3 amb = studio(R3 * nn, 0.95) * 0.34 + 0.05;
        float fr = 0.045 + 0.955 * pow(1.0 - clamp(cosV, 0.0, 1.0), 5.0);
        vec3 enamel = uEnamel * amb + fr * studio(w, 0.22);
        lit = mix(lit, enamel, field * uEnamelAmt);
      }

      col = vec4(tone(lit), 1.0) * cover;
    }
  }

  // Contact shadow on the table.
  vec2 sp = vUv / uScale * (TAN_HALF * DIST);
  float half_w = 0.12 + 0.62 * uR * abs(cos(uAngle));
  vec2 e2 = (sp - vec2(0.0, -${(BASE_R * 0.97 + 0.07).toFixed(3)})) / vec2(half_w, 0.065);
  float shadow = exp(-dot(e2, e2) * 1.3) * 0.13;
  vec4 sh = vec4(vec3(0.08, 0.06, 0.04) * shadow, shadow);
  vec4 outc = col + sh * (1.0 - col.a);
  outColor = outc * uOpacity;
}
`
  );
}

function boxFragment(steps: number): string {
  return (
    COMMON +
    /* glsl */ `
#define STEPS ${steps}
uniform vec3 uWood;
uniform float uGloss;
uniform float uGrain;

const vec3 BH = vec3(0.62, 0.145, 0.42);   // half extents
const float SEAM = 0.026;
const float BOUND = 0.9;

float map(vec3 p) {
  vec3 q = abs(p) - BH + 0.04;
  float d = length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.04;
  // A fine seam where the lid meets the base — cut only into the shell.
  float s = max(abs(p.y - SEAM) - 0.006, -(d + 0.012));
  d = max(d, -s);
  // Clasp plate on the front.
  float pl = sdBox(p - vec3(0.0, SEAM, BH.z + 0.004), vec3(0.054, 0.044, 0.009)) - 0.006;
  return min(d, pl);
}

vec3 calcN(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0007;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

void main() {
  vec2 uv = vUv / uScale;
  uv.y += uShift / (TAN_HALF * DIST);
  float pxAngle = (2.0 * TAN_HALF) / (uRes.y * uScale);

  mat3 R3 = rotX(uTilt) * rotY(uAngle);
  mat3 Rt = transpose(R3);
  vec3 ro = Rt * vec3(0.0, 0.0, DIST);
  vec3 rd = Rt * normalize(vec3(uv * TAN_HALF, -1.0));

  float b = dot(ro, rd);
  float c = dot(ro, ro) - BOUND;
  float h = b * b - c;
  vec4 col = vec4(0.0);

  if (h > 0.0) {
    float sq = sqrt(h);
    float t = -b - sq;
    float t1 = -b + sq;
    float dMin = 1e5, tMin = t;
    bool hit = false;
    vec3 pos = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      pos = ro + rd * t;
      float d = map(pos);
      if (d < dMin) { dMin = d; tMin = t; }
      if (d < max(0.0004, t * pxAngle * 0.3)) { hit = true; break; }
      t += d * 0.9;
      if (t > t1) break;
    }
    float cover = 0.0;
    if (hit) { cover = 1.0; tMin = t; }
    float pf = tMin * pxAngle * 1.1;
    if (!hit) cover = 1.0 - smoothstep(0.0, pf, dMin);
    if (cover > 0.002) {
      pos = ro + rd * tMin;
      vec3 n = calcN(pos);
      float cosV = clamp(dot(-rd, n), 0.0, 1.0);
      vec3 w = R3 * reflect(rd, n);

      bool latch = pos.z > BH.z + 0.0008 && abs(pos.x) < 0.066 && abs(pos.y - SEAM) < 0.054;
      vec3 lit;
      if (latch) {
        vec3 f0 = vec3(1.0, 0.77, 0.33);
        vec3 F = f0 + (1.0 - f0) * pow(1.0 - cosV, 5.0);
        lit = F * studio(w, 0.2) + f0 * 0.03;
      } else {
        float gr = sin(pos.z * 30.0 + pos.y * 34.0 + 2.2 * sin(pos.x * 4.2 + pos.y * 9.0) + 0.9 * sin(pos.x * 13.0)) * 0.5 + 0.5;
        float gr2 = sin(pos.z * 83.0 + pos.y * 91.0 + 3.1 * sin(pos.x * 9.0)) * 0.5 + 0.5;
        vec3 albedo = uWood * (1.0 - uGrain * 0.5 + uGrain * (0.7 * gr + 0.3 * gr2));
        float F = 0.05 + 0.95 * pow(1.0 - cosV, 5.0);
        vec3 diff = albedo * (0.10 + 0.40 * studio(R3 * n, 0.95));
        vec3 spec = vec3(F * uGloss) * studio(w, mix(0.95, 0.2, uGloss));
        lit = diff + spec;
      }
      col = vec4(tone(lit), 1.0) * cover;
    }
  }

  vec2 sp = vUv / uScale * (TAN_HALF * DIST);
  float half_w = 0.70 + 0.17 * abs(cos(uAngle));
  vec2 e2 = (sp - vec2(0.0, -0.80)) / vec2(half_w, 0.09);
  float shadow = exp(-dot(e2, e2) * 1.3) * 0.15;
  vec4 sh = vec4(vec3(0.08, 0.06, 0.04) * shadow, shadow);
  vec4 outc = col + sh * (1.0 - col.a);
  outColor = outc * uOpacity;
}
`
  );
}

export function createCoinEngine(opts: CoinStageOptions): StageEngine | null {
  const { canvas, root, slots, tiles } = opts;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
    powerPreference: "default",
  });
  if (!gl) return null;

  const sharp = !!opts.sharp;
  const lite = !!opts.lite && !sharp;
  const dprCap = sharp ? 2.5 : lite ? 1.5 : 2;
  const reliefPx = sharp ? 2048 : RELIEF_PX;

  const needCoin = tiles.some((t) => t.kind === "coin");
  const needBox = tiles.some((t) => t.kind === "box");

  interface Prog {
    program: WebGLProgram;
    u: (name: string) => WebGLUniformLocation | null;
  }
  const make = (fs: string): Prog => {
    const program = link(gl, FULLSCREEN_VERTEX, fs);
    return { program, u: (name) => gl.getUniformLocation(program, name) };
  };

  let coinP: Prog | null = null;
  let boxP: Prog | null = null;
  let texture: WebGLTexture | null = null;
  let textureB: WebGLTexture | null = null;
  try {
    if (needCoin) {
      coinP = make(coinFragment(sharp ? 96 : lite ? 56 : 80, reliefPx));
      const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      const upload = (unit: number, source: HTMLCanvasElement) => {
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (sharp && aniso) {
          const max = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number;
          gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max));
        }
        return tex;
      };
      texture = upload(0, drawRelief(reliefPx));
      textureB = upload(1, drawReverse(reliefPx));
    }
    if (needBox) boxP = make(boxFragment(lite ? 56 : 80));
  } catch {
    return null;
  }

  const locs = (p: Prog, names: string[]) => Object.fromEntries(names.map((nm) => [nm, p.u(nm)])) as Record<string, WebGLUniformLocation | null>;
  const common = ["uRes", "uAngle", "uTilt", "uScale", "uOpacity", "uGlow", "uShift"];
  const coinU = coinP
    ? locs(coinP, [...common, "uRelief", "uReliefB", "uLod", "uF0", "uField", "uRough", "uR", "uThick", "uLoop", "uPin", "uEnamel", "uEnamelAmt"])
    : null;
  const boxU = boxP ? locs(boxP, [...common, "uWood", "uGloss", "uGrain"]) : null;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.SCISSOR_TEST);
  gl.clearColor(0, 0, 0, 0);

  const n = slots.length;
  const motion = Array.from({ length: n }, newMotion);
  const angle = Array.from({ length: n }, () => STILL_ANGLE);
  const lag = Array.from({ length: n }, () => 0);
  let rects: TileRect[] = [];
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let resScale = 1;

  let visible = true;
  let tabVisible = !document.hidden;
  let destroyed = false;
  let ready = false;
  let raf = 0;
  let last = 0;
  let sinceDraw = 0;
  let slowFrames = 0;
  let frames = 0;
  let poked = true;
  const still = !!opts.still;

  /** Returns false when this engine has no program for the tile's kind. */
  const drawTile = (t: CoinTile, r: TileRect, ang: number, scale: number, opacity: number, glow: number): boolean => {
    gl.viewport(r.x, r.y, r.w, r.h);
    gl.scissor(r.x, r.y, r.w, r.h);
    if (t.kind === "box") {
      if (!boxP || !boxU) return false;
      gl.useProgram(boxP.program);
      gl.uniform2f(boxU.uRes, r.w, r.h);
      gl.uniform1f(boxU.uAngle, ang);
      gl.uniform1f(boxU.uTilt, TILT);
      gl.uniform1f(boxU.uScale, scale);
      gl.uniform1f(boxU.uOpacity, opacity);
      gl.uniform1f(boxU.uGlow, glow);
      gl.uniform1f(boxU.uShift, 0.36);
      const wood = t.wood ?? [0.4, 0.3, 0.2];
      gl.uniform3f(boxU.uWood, wood[0], wood[1], wood[2]);
      gl.uniform1f(boxU.uGloss, t.gloss ?? 0.5);
      gl.uniform1f(boxU.uGrain, t.grain ?? 0);
    } else {
      if (!coinP || !coinU) return false;
      const size = t.size ?? 1;
      const R = BASE_R * size;
      gl.useProgram(coinP.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textureB);
      gl.uniform1i(coinU.uRelief, 0);
      gl.uniform1i(coinU.uReliefB, 1);
      gl.uniform2f(coinU.uRes, r.w, r.h);
      gl.uniform1f(coinU.uAngle, ang);
      gl.uniform1f(coinU.uTilt, TILT);
      gl.uniform1f(coinU.uScale, scale);
      gl.uniform1f(coinU.uOpacity, opacity);
      gl.uniform1f(coinU.uGlow, glow);
      // Coins of every size stand on the same table line.
      gl.uniform1f(coinU.uShift, BASE_R - R);
      const coinPx = Math.max(8, r.w * ((2 * R) / 2.58) * scale);
      gl.uniform1f(coinU.uLod, Math.max(0, Math.log2(reliefPx / coinPx) - (sharp ? 1.15 : 0.4)));
      gl.uniform3f(coinU.uF0, t.f0[0], t.f0[1], t.f0[2]);
      const field = t.field ?? t.f0;
      gl.uniform3f(coinU.uField, field[0], field[1], field[2]);
      gl.uniform1f(coinU.uRough, t.rough);
      gl.uniform1f(coinU.uR, R);
      gl.uniform1f(coinU.uThick, t.thick ?? 0.12);
      gl.uniform1f(coinU.uLoop, t.loop ? 1 : 0);
      gl.uniform1f(coinU.uPin, t.pin ? 1 : 0);
      const e = t.enamel ?? [0, 0, 0];
      gl.uniform3f(coinU.uEnamel, e[0], e[1], e[2]);
      gl.uniform1f(coinU.uEnamelAmt, t.enamel ? 1 : 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };

  const draw = () => {
    gl.bindVertexArray(vao);
    gl.scissor(0, 0, canvas.width, canvas.height);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < n; i++) {
      const r = rects[i];
      if (!r || r.w < 8) continue;
      const m = motion[i];
      const scale = 1 + 0.06 * m.hover + 0.08 * m.selected * (1 - 0.25 * m.hover);
      const opacity = 1 - 0.46 * m.dim;
      const glow = 1 + 0.16 * m.hover + 0.05 * m.selected;
      drawTile(tiles[i] ?? tiles[0], r, angle[i], scale, opacity, glow);
    }
    ready = true;
  };

  const applySize = () => {
    cssW = root.offsetWidth;
    cssH = root.offsetHeight;
    if (!cssW || !cssH) return;
    dpr = Math.max(Math.min(window.devicePixelRatio || 1, dprCap), sharp ? 2 : lite ? 1.25 : 1.6) * resScale;
    const w = Math.max(16, Math.round(cssW * dpr));
    const h = Math.max(16, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    rects = measureTiles(root, slots, w / cssW, h, INFLATE);
  };

  const step = (now: number) => {
    raf = 0;
    if (destroyed) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    sinceDraw += dt * 1000;
    const omega = (Math.PI * 2) / PERIOD;

    let moving = false;
    for (let i = 0; i < n; i++) {
      const m = motion[i];
      if (easeMotion(m, dt, false)) moving = true;
      const f = 1 - 0.68 * m.hover;
      lag[i] += (1 - f) * omega * dt;
      const catchUp = m.hover < 0.02 && lag[i] > 0.0005 ? Math.min(0.5, lag[i] * 0.9) : 0;
      lag[i] = Math.max(0, lag[i] - catchUp * omega * dt);
      angle[i] += omega * (f + catchUp) * dt;
    }

    if (moving || sinceDraw >= 1000 / 30 - 2 || poked) {
      sinceDraw = 0;
      poked = false;
      draw();
      frames++;
      if (frames > 60 && !moving) {
        if (dt * 1000 > 55) slowFrames++;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 30 && resScale > (sharp ? 0.9 : 0.7)) {
          slowFrames = 0;
          resScale = sharp ? 0.9 : 0.75;
          applySize();
        }
      }
    }
    schedule();
  };

  const canRun = () => !destroyed && visible && tabVisible && !still;
  const schedule = () => {
    if (!raf && canRun()) raf = requestAnimationFrame(step);
  };
  const halt = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  const onVisibility = () => {
    tabVisible = !document.hidden;
    if (tabVisible) schedule();
    else halt();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const onLost = (e: Event) => {
    e.preventDefault();
    halt();
    destroyed = true;
    opts.onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  const engine: StageEngine = {
    measure() {
      applySize();
      if (still) draw();
      else {
        poked = true;
        if (!raf) draw();
      }
    },
    set(index: number, s: Partial<TileState>) {
      const m = motion[index];
      if (!m) return;
      if (s.hover !== undefined) m.hoverT = s.hover;
      if (s.selected !== undefined) m.selectedT = s.selected;
      if (s.dim !== undefined) m.dimT = s.dim;
      if (still) {
        easeMotion(m, 0, true);
        draw();
      } else schedule();
    },
    setVisible(v) {
      visible = v;
      if (v) schedule();
      else halt();
    },
    poke() {
      if (still) draw();
      else {
        poked = true;
        schedule();
      }
    },
    destroy() {
      destroyed = true;
      halt();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      if (coinP) gl.deleteProgram(coinP.program);
      if (boxP) gl.deleteProgram(boxP.program);
      if (texture) gl.deleteTexture(texture);
      if (textureB) gl.deleteTexture(textureB);
      gl.deleteVertexArray(vao);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    get ready() {
      return ready;
    },
  };

  // Development aid: a transparent still of any tile this engine can paint (used to produce the static fallbacks).
  const dev = process.env.NODE_ENV !== "production" ? ((globalThis as Record<string, unknown>).__coinStages ??= []) as unknown[] : null;
  const devEntry = {
    snapshot(tile: CoinTile, ang = STILL_ANGLE, size = 640, scale = 1): string | null {
      const w0 = canvas.width;
      const h0 = canvas.height;
      canvas.width = size;
      canvas.height = size;
      gl.bindVertexArray(vao);
      gl.scissor(0, 0, size, size);
      gl.viewport(0, 0, size, size);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const ok = drawTile(tile, { x: 0, y: 0, w: size, h: size, css: { x: 0, y: 0, w: size, h: size } }, ang, scale, 1, 1);
      const url = ok ? canvas.toDataURL("image/png") : null;
      canvas.width = w0;
      canvas.height = h0;
      applySize();
      draw();
      return url;
    },
  };
  dev?.push(devEntry);
  const baseDestroy = engine.destroy;
  engine.destroy = () => {
    if (dev) dev.splice(dev.indexOf(devEntry), 1);
    baseDestroy();
  };

  return engine;
}
