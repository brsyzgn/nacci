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
 * METAL STAGE — five identical bands, one material each.
 *
 * Geometry, camera, tilt, lighting and scale are shared; ONLY the metal's
 * response to light (its normal-incidence reflectance colour and its polish)
 * differs, so the comparison is honest.
 *
 * The band is a signed-distance function (a rounded-profile torus) sphere-
 * traced in a fragment shader — no mesh, no 3D library, and edges stay
 * razor sharp at any pixel ratio. Reflections sample a procedural jewellery
 * studio fixed in WORLD space, so as a band turns it picks up and loses each
 * soft box. One secondary bounce lets the inside of the band reflect the band.
 */

export interface RingMaterial {
  /** Normal-incidence reflectance, linear RGB — the colour of the metal. */
  f0: [number, number, number];
  /** 0 = mirror, ~0.2 = satin. */
  rough: number;
}

export interface RingStageOptions extends StageOptions {
  metals: RingMaterial[];
}

const PERIOD = 15; // seconds per revolution
const TILT = 0.42; // ≈ 24° — the inside of the band shows as it turns
const INFLATE = 0.14;
const STILL_ANGLE = 0.62;

function fragment(steps: number, steps2: number): string {
  return /* glsl */ `#version 300 es
precision highp float;
#define STEPS ${steps}
#define STEPS2 ${steps2}

uniform vec2 uRes;
uniform float uAngle;
uniform float uTilt;
uniform float uScale;
uniform float uOpacity;
uniform float uGlow;
uniform vec3 uF0;
uniform float uRough;
in vec2 vUv;
out vec4 outColor;

const float RM = 0.875;                // radius to the middle of the band
const vec2 HB = vec2(0.090, 0.150);    // half thickness (radial), half width (axial)
const float RR = 0.072;                // edge round-over
const float TAN_HALF = 0.215;
const float DIST = 6.0;

mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }

float map(vec3 p) {
  vec2 q = vec2(length(p.xy) - RM, p.z);
  vec2 d = abs(q) - HB + RR;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - RR;
}

vec3 calcN(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0008;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// Rectangular soft box: c = direction to its centre, hs = half extents in tangent units.
float box(vec3 w, vec3 c, vec3 up, vec2 hs, float soft) {
  float z = dot(w, c);
  if (z <= 0.0) return 0.0;
  vec3 r = normalize(cross(up, c));
  vec3 u = cross(c, r);
  vec2 e = abs(vec2(dot(w, r), dot(w, u)) / z) / hs;
  return (1.0 - smoothstep(1.0 - soft, 1.0, e.x)) * (1.0 - smoothstep(1.0 - soft, 1.0, e.y));
}

// The studio: a warm ivory sweep, soft boxes, and black cards ("flags") that give polished metal its edges.
vec3 studio(vec3 w, float soft) {
  float up = clamp(w.y * 0.5 + 0.5, 0.0, 1.0);
  // Sweep: warm ivory below (the table), a calmer grey-warm room above.
  vec3 floorC = vec3(0.50, 0.455, 0.385);
  vec3 roomC = mix(vec3(0.070, 0.066, 0.060), vec3(0.17, 0.16, 0.148), smoothstep(0.35, 0.95, up));
  vec3 col = mix(floorC, roomC, smoothstep(0.34, 0.52, up));

  // Key soft box — large, upper left, front.
  col += vec3(1.00, 0.975, 0.93) * 3.4 * box(w, normalize(vec3(-0.52, 0.66, 0.54)), vec3(0.0, 1.0, 0.0), vec2(0.90, 0.52), soft);
  // Overhead panel.
  col += vec3(1.00, 0.985, 0.96) * 2.4 * box(w, normalize(vec3(0.04, 1.0, 0.10)), vec3(0.0, 0.0, -1.0), vec2(0.95, 0.60), soft);
  // Tall strip, right — draws the long highlight down the band.
  col += vec3(0.92, 0.96, 1.00) * 3.8 * box(w, normalize(vec3(0.88, 0.12, 0.40)), vec3(0.0, 1.0, 0.0), vec2(0.16, 0.95), soft * 1.2);
  // Back strip, left — rim light.
  col += vec3(1.00, 0.98, 0.95) * 3.0 * box(w, normalize(vec3(-0.90, 0.06, -0.42)), vec3(0.0, 1.0, 0.0), vec2(0.14, 0.95), soft * 1.2);
  // Back panel — a soft gradient behind the piece.
  col += vec3(0.95, 0.93, 0.90) * 0.9 * box(w, normalize(vec3(0.15, 0.25, -1.0)), vec3(0.0, 1.0, 0.0), vec2(1.2, 0.7), 0.9);

  // Flags — black cards that bite into the reflection.
  col *= 1.0 - 0.92 * box(w, normalize(vec3(-0.80, -0.02, 0.60)), vec3(0.0, 1.0, 0.0), vec2(0.26, 0.85), soft + 0.15);
  col *= 1.0 - 0.90 * box(w, normalize(vec3(0.34, 0.08, 0.94)), vec3(0.0, 1.0, 0.0), vec2(0.16, 0.80), soft + 0.15);
  col *= 1.0 - 0.80 * box(w, normalize(vec3(0.0, -0.55, 0.84)), vec3(0.0, 1.0, 0.0), vec2(0.8, 0.12), soft + 0.15);
  return col * uGlow;
}

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

vec3 fresnel(float c) { return uF0 + (1.0 - uF0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }

void main() {
  float soft = 0.16 + uRough * 1.6;
  vec2 uv = vUv / uScale;
  float pxAngle = (2.0 * TAN_HALF) / (uRes.y * uScale);

  mat3 R = rotX(uTilt) * rotY(uAngle);   // object -> world
  mat3 Rt = transpose(R);
  vec3 ro = Rt * vec3(0.0, 0.0, DIST);
  vec3 rd = Rt * normalize(vec3(uv * TAN_HALF, -1.0));

  // Bounding sphere (radius 1.02) keeps the march short.
  float b = dot(ro, rd);
  float c = dot(ro, ro) - 1.04;
  float h = b * b - c;
  vec4 col = vec4(0.0);

  float cover = 0.0;
  vec3 pos = vec3(0.0);
  if (h > 0.0) {
    float sq = sqrt(h);
    float t = -b - sq;
    float t1 = -b + sq;
    float dMin = 1e5, tMin = t;
    bool hit = false;
    for (int i = 0; i < STEPS; i++) {
      pos = ro + rd * t;
      float d = map(pos);
      if (d < dMin) { dMin = d; tMin = t; }
      if (d < max(0.0004, t * pxAngle * 0.3)) { hit = true; break; }
      t += d * 0.9;
      if (t > t1) break;
    }
    if (hit) {
      cover = 1.0;
      tMin = t;
    }
    float pf = tMin * pxAngle * 1.1;
    if (!hit) cover = 1.0 - smoothstep(0.0, pf, dMin);
    if (cover > 0.002) {
      pos = ro + rd * tMin;
      vec3 n = calcN(pos);
      float cosV = dot(-rd, n);
      vec3 F1 = fresnel(cosV);

      // One secondary bounce — the inside of the band reflects the band.
      vec3 rl = reflect(rd, n);
      vec3 p2 = pos + n * 0.004;
      float t2 = 0.0;
      bool hit2 = false;
      for (int j = 0; j < STEPS2; j++) {
        float d2 = map(p2 + rl * t2);
        if (d2 < max(0.0006, t2 * pxAngle * 0.5)) { hit2 = true; break; }
        t2 += d2 * 0.95;
        if (t2 > 2.4) break;
      }
      vec3 bounce;
      if (hit2) {
        vec3 q = p2 + rl * t2;
        vec3 n2 = calcN(q);
        vec3 r2 = reflect(rl, n2);
        bounce = fresnel(dot(-rl, n2)) * studio(R * r2, soft);
      } else {
        bounce = studio(R * rl, soft);
      }
      vec3 lit = F1 * bounce;
      // A trace of body tone so a mirror-dark patch never goes dead.
      lit += uF0 * 0.035;
      vec3 mapped = pow(aces(lit * 0.92), vec3(1.0 / 2.2));
      col = vec4(mapped, 1.0) * cover;
    }
  }

  // Contact shadow — a very soft ellipse where the band would meet the table.
  vec2 sp = vUv / uScale * (TAN_HALF * DIST);       // screen position in world units
  float half_w = 0.14 + 0.62 * abs(cos(uAngle));
  vec2 e = (sp - vec2(0.0, -1.08)) / vec2(half_w, 0.065);
  float shadow = exp(-dot(e, e) * 1.3) * 0.13;
  vec4 sh = vec4(vec3(0.08, 0.06, 0.04) * shadow, shadow);
  vec4 outc = col + sh * (1.0 - col.a);
  outColor = outc * uOpacity;
}
`;
}

export function createRingEngine(opts: RingStageOptions): StageEngine | null {
  const { canvas, root, slots, metals } = opts;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
    powerPreference: "default",
  });
  if (!gl) return null;

  const lite = !!opts.lite;
  const dprCap = lite ? 1.5 : 2;
  let program: WebGLProgram;
  try {
    program = link(gl, FULLSCREEN_VERTEX, fragment(lite ? 52 : 80, lite ? 24 : 36));
  } catch {
    return null;
  }
  const U = (name: string) => gl.getUniformLocation(program, name);
  const uRes = U("uRes");
  const uAngle = U("uAngle");
  const uTilt = U("uTilt");
  const uScale = U("uScale");
  const uOpacity = U("uOpacity");
  const uGlow = U("uGlow");
  const uF0 = U("uF0");
  const uRough = U("uRough");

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

  const drawTile = (i: number, r: TileRect, ang: number, scale: number, opacity: number, glow: number) => {
    gl.viewport(r.x, r.y, r.w, r.h);
    gl.scissor(r.x, r.y, r.w, r.h);
    gl.uniform2f(uRes, r.w, r.h);
    gl.uniform1f(uAngle, ang);
    gl.uniform1f(uTilt, TILT);
    gl.uniform1f(uScale, scale);
    gl.uniform1f(uOpacity, opacity);
    gl.uniform1f(uGlow, glow);
    const m = metals[i] ?? metals[0];
    gl.uniform3f(uF0, m.f0[0], m.f0[1], m.f0[2]);
    gl.uniform1f(uRough, m.rough);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const draw = () => {
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.scissor(0, 0, canvas.width, canvas.height);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < n; i++) {
      const r = rects[i];
      if (!r || r.w < 8) continue;
      const m = motion[i];
      // Selected leads (→ 1.08); hover alone reaches 1.06.
      const scale = 1 + 0.06 * m.hover + 0.08 * m.selected * (1 - 0.25 * m.hover);
      const opacity = 1 - 0.46 * m.dim;
      // Reflection strengthens a little under the pointer.
      const glow = 1 + 0.16 * m.hover + 0.05 * m.selected;
      drawTile(i, r, angle[i], scale, opacity, glow);
    }
    ready = true;
  };

  const applySize = () => {
    cssW = root.offsetWidth;
    cssH = root.offsetHeight;
    if (!cssW || !cssH) return;
    // Never below 1.6×: on 1× screens the browser's downscale of the bigger bitmap is free anti-aliasing.
    dpr = Math.max(Math.min(window.devicePixelRatio || 1, dprCap), lite ? 1.25 : 1.6) * resScale;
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
      // Hover slows the turn; afterwards it catches up with its neighbours so the five always read as a set.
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
        // Idle frames are expected ≈ 33 ms apart; sustained misses step quality down.
        if (dt * 1000 > 55) slowFrames++;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 30 && resScale > 0.7) {
          slowFrames = 0;
          resScale = 0.75;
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
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    get ready() {
      return ready;
    },
  };

  // Development aid: export a transparent still of one band (used to produce the static fallbacks).
  if (process.env.NODE_ENV !== "production") {
    (globalThis as Record<string, unknown>).__ringStage = {
      snapshot(index: number, ang = STILL_ANGLE, size = 640) {
        const w0 = canvas.width;
        const h0 = canvas.height;
        canvas.width = size;
        canvas.height = size;
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.scissor(0, 0, size, size);
        gl.viewport(0, 0, size, size);
        gl.clear(gl.COLOR_BUFFER_BIT);
        drawTile(index, { x: 0, y: 0, w: size, h: size, css: { x: 0, y: 0, w: size, h: size } }, ang, 1, 1, 1);
        const url = canvas.toDataURL("image/png");
        canvas.width = w0;
        canvas.height = h0;
        applySize();
        draw();
        return url;
      },
    };
  }

  return engine;
}
