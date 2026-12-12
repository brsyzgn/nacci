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
 * GEMSTONE STAGE — the homepage's own master photographs, turning on a table.
 *
 * Each stone is the SAME master asset the hero showcase uses (`/images/gems/
 * <id>-master.webp`) — no second, lesser rendition. They are placed in 3D as
 * a face-up stone on a consultation table, tilted towards the viewer, and
 * turned about their own axis with a perspective-correct, mip-mapped,
 * anisotropically filtered lookup — so they stay razor sharp on Retina.
 *
 * Light is fixed in WORLD space: as the stone turns, a soft band of light
 * travels across it and flashes the brightest facets, so the light on the
 * stone changes even though the photograph itself is a single view.
 *
 * HONEST LIMIT: a photograph has one viewpoint. True facet-by-facet change
 * needs per-stone turntable frames or 3D models (see docs/IMAGE_ASSETS.md).
 * Until they exist this is the best faithful
 * motion the supplied assets allow.
 */

export interface GemTile {
  /** Master photograph URL. */
  src: string;
  /** Starting angle, radians — so the stones never turn in lockstep. */
  phase: number;
  /** Seconds per revolution. */
  period: number;
}

export interface GemStageOptions extends StageOptions {
  gems: GemTile[];
}

const TILT = 0.46; // ≈ 26°: the stone's axis leans this far and travels round a cone
const INFLATE = 0.12;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uSpin;
uniform float uTilt;
uniform float uScale;
uniform float uOpacity;
uniform float uHover;
uniform float uSweep;     // 0…1 position of the travelling light
uniform float uFit;       // normalises how much of its canvas each master fills
in vec2 vUv;
out vec4 outColor;

const float TAN_HALF = 0.225;
const float DIST = 6.0;
const float HALF = 1.0;   // half the master canvas, world units

mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }

void main() {
  vec2 uv = vUv / uScale;
  // The stone's axis leans by uTilt and travels round a cone (uSpin) — the way a jeweller turns a stone
  // in tweezers. The counter-roll keeps the stone's outline from wheeling round in the picture plane.
  mat3 M = rotZ(uSpin) * rotX(uTilt) * rotZ(-uSpin * 0.86);   // stone -> world
  vec3 n = M * vec3(0.0, 0.0, 1.0);
  vec3 ro = vec3(0.0, 0.0, DIST);
  vec3 rd = normalize(vec3(uv * TAN_HALF, -1.0));
  float den = dot(rd, n);
  vec4 col = vec4(0.0);
  if (abs(den) > 1e-4) {
    float t = -dot(ro, n) / den;
    if (t > 0.0) {
      vec3 p = ro + rd * t;
      vec3 l = transpose(M) * p;               // stone-local
      vec2 st = l.xy / HALF * 0.5 + 0.5;
      st.y = 1.0 - st.y;                       // image space

      // Soft contact shadow: a blurred copy of the stone's own silhouette, offset in WORLD space (down the table).
      vec3 ls = transpose(M) * (p + vec3(0.0, 0.07, 0.0));
      vec2 sUv = ls.xy / HALF * 0.5 + 0.5;
      sUv.y = 1.0 - sUv.y;
      float shadow = textureLod(uTex, sUv, 5.0).a * 0.22;

      vec4 tex = texture(uTex, st);
      // Brightness varies a touch with the angle to the key light, as facets turn.
      float lum = dot(tex.rgb, vec3(0.30, 0.59, 0.11)) / max(tex.a, 1e-3);
      // World-fixed light band: travels across the stone, flashing its brightest facets.
      vec2 dir = normalize(vec2(0.78, 0.62));
      float s = mix(-1.5, 1.5, uSweep);
      float band = exp(-pow((dot(p.xy, dir) - s) / 0.28, 2.0));
      float hi = smoothstep(0.35, 0.92, lum);
      vec3 rgb = tex.rgb;
      // As the axis swings through the key light, the whole stone brightens and its facets flash.
      float aim = smoothstep(0.80, 1.0, dot(n, normalize(vec3(-0.30, 0.38, 0.87))));
      rgb *= (0.88 + 0.26 * aim) * (1.0 + 0.10 * uHover);
      rgb += vec3(1.0, 0.975, 0.93) * tex.a * hi * (band * 0.22 + aim * 0.20) * (1.0 + 0.8 * uHover);

      col = vec4(rgb, tex.a);
      // Shadow beneath, stone over it.
      vec4 sh = vec4(vec3(0.07, 0.05, 0.03) * shadow, shadow);
      col = col + sh * (1.0 - col.a);
    }
  }
  outColor = col * uOpacity;
}
`;

export function createGemEngine(opts: GemStageOptions): StageEngine | null {
  const { canvas, root, slots, gems } = opts;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
    powerPreference: "default",
  });
  if (!gl) return null;

  let program: WebGLProgram;
  try {
    program = link(gl, FULLSCREEN_VERTEX, FRAGMENT);
  } catch {
    return null;
  }
  const U = (name: string) => gl.getUniformLocation(program, name);
  const uTex = U("uTex");
  const uSpin = U("uSpin");
  const uTilt = U("uTilt");
  const uScale = U("uScale");
  const uOpacity = U("uOpacity");
  const uHover = U("uHover");
  const uSweep = U("uSweep");
  const uFit = U("uFit");

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.SCISSOR_TEST);
  gl.clearColor(0, 0, 0, 0);

  const lite = !!opts.lite;
  const dprCap = lite ? 1.5 : 2;
  const still = !!opts.still;
  const n = slots.length;
  const motion = Array.from({ length: n }, newMotion);
  const spin = gems.map((g) => g.phase);
  const lag = Array.from({ length: n }, () => 0);
  const textures: (WebGLTexture | null)[] = Array.from({ length: n }, () => null);
  const fit = Array.from({ length: n }, () => 1);
  let rects: TileRect[] = [];
  let cssW = 0;
  let cssH = 0;
  let loaded = 0;

  let visible = true;
  let tabVisible = !document.hidden;
  let destroyed = false;
  let ready = false;
  let raf = 0;
  let last = 0;
  let sinceDraw = 0;
  let poked = true;
  let clock = 0;

  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  const upload = (i: number, img: HTMLImageElement) => {
    if (destroyed) return;
    const tex = gl.createTexture();
    if (!tex) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) {
      const max = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number;
      gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max));
    }
    textures[i] = tex;
    fit[i] = measureFit(img);
    loaded++;
    poked = true;
    if (still) draw();
    else schedule();
  };

  gems.forEach((g, i) => {
    const img = new Image();
    img.decoding = "async";
    img.crossOrigin = "anonymous";
    img.onload = () => upload(i, img);
    img.src = g.src;
  });

  const draw = () => {
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.scissor(0, 0, canvas.width, canvas.height);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(uTex, 0);
    let any = false;
    for (let i = 0; i < n; i++) {
      const r = rects[i];
      const tex = textures[i];
      if (!r || r.w < 8 || !tex) continue;
      const m = motion[i];
      const scale = 1 + 0.06 * m.hover + 0.08 * m.selected * (1 - 0.25 * m.hover);
      const opacity = 1 - 0.5 * m.dim;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.viewport(r.x, r.y, r.w, r.h);
      gl.scissor(r.x, r.y, r.w, r.h);
      gl.uniform1f(uSpin, spin[i]);
      gl.uniform1f(uTilt, TILT);
      gl.uniform1f(uScale, scale);
      gl.uniform1f(uFit, fit[i]);
      gl.uniform1f(uOpacity, opacity);
      gl.uniform1f(uHover, m.hover);
      // Each stone's light travels on its own, slow beat (≈ 9 s, with a rest between passes).
      const beat = ((clock / 9 + gems[i].phase * 0.37) % 1 + 1) % 1;
      gl.uniform1f(uSweep, smoothBeat(beat));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      any = true;
    }
    if (any && loaded === n) ready = true;
  };

  const applySize = () => {
    cssW = root.offsetWidth;
    cssH = root.offsetHeight;
    if (!cssW || !cssH) return;
    const dpr = Math.max(Math.min(window.devicePixelRatio || 1, dprCap), lite ? 1.25 : 1.6);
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
    clock += dt;

    let moving = false;
    for (let i = 0; i < n; i++) {
      const m = motion[i];
      if (easeMotion(m, dt, false)) moving = true;
      const omega = (Math.PI * 2) / gems[i].period;
      const f = 1 - 0.68 * m.hover;
      lag[i] += (1 - f) * omega * dt;
      const catchUp = m.hover < 0.02 && lag[i] > 0.0005 ? Math.min(0.5, lag[i] * 0.9) : 0;
      lag[i] = Math.max(0, lag[i] - catchUp * omega * dt);
      spin[i] += omega * (f + catchUp) * dt;
    }
    if (moving || sinceDraw >= 1000 / 30 - 2 || poked) {
      sinceDraw = 0;
      poked = false;
      draw();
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

  return {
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
      textures.forEach((t) => t && gl.deleteTexture(t));
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    get ready() {
      return ready;
    },
  };
}

/** 0 → 1 over the first 70 % of the beat, then rests off to the side. */
function smoothBeat(b: number): number {
  const t = Math.min(1, b / 0.7);
  return t * t * (3 - 2 * t);
}

/**
 * The masters pad their stones differently (the sapphire fills ~94 % of its canvas, the round brilliant ~83 %).
 * Measure the opaque bounding box once and return the zoom that brings the longest side to a common size.
 */
function measureFit(img: HTMLImageElement): number {
  try {
    const N = 96;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return 1;
    ctx.drawImage(img, 0, 0, N, N);
    const data = ctx.getImageData(0, 0, N, N).data;
    let x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++)
        if (data[(y * N + x) * 4 + 3] > 24) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 < 0) return 1;
    const longest = Math.max(x1 - x0 + 1, y1 - y0 + 1) / N;
    // Target: longest side ≈ 0.88 of the canvas. Clamp so no stone is ever pushed past its viewport.
    return Math.min(1.12, Math.max(0.85, 0.88 / longest));
  } catch {
    return 1;
  }
}
