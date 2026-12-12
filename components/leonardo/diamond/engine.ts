import { buildLeonardoCut } from "./leonardo-cut";
import { VERTEX, fragmentSource } from "./shaders";

/**
 * Minimal WebGL2 engine for the Leonardo exhibit diamond.
 *
 * Deliberately not three.js: one convex object and one shader do not justify a
 * ~170 kB (gzip) dependency. The whole engine is a few kB and is itself loaded
 * lazily, only when the hero is on screen.
 *
 * - Rotation is about the stone's OWN axis (a tilted turntable), 16 s / turn.
 * - Idle rendering is capped at 30 fps (a slow turn needs no more); it goes to
 *   display rate while the visitor is interacting.
 * - Pauses when off-screen or when the tab is hidden.
 * - Adaptive: if the GPU struggles it sheds dispersion, then resolution.
 */

export interface DiamondEngineOptions {
  canvas: HTMLCanvasElement;
  /** Seconds the engine waits (after creation) before the spin eases in. */
  spinDelay?: number;
  /** Seconds for one full revolution. */
  period?: number;
  /** Static frame only — prefers-reduced-motion. */
  still?: boolean;
  /** Smaller screens: fewer bounces, no dispersion, lower resolution. */
  lite?: boolean;
  onLost?: () => void;
}

export interface DiamondEngine {
  /** CSS pixel size of the (square) canvas. */
  resize(cssSize: number): void;
  /** Pointer relative to the stone: 1 = one stone-radius from centre. `near` is 0…1. */
  pointer(nx: number, ny: number, near: number): void;
  /** Drag deltas in CSS pixels. */
  dragStart(): void;
  dragMove(dx: number, dy: number): void;
  dragEnd(): void;
  setVisible(visible: boolean): void;
  destroy(): void;
  /** True once the first frame has been drawn. */
  readonly ready: boolean;
}

const BASE_TILT = 1.02; // ≈ 58° — table turned towards the viewer, crown facets still read
const FOV = (22 * Math.PI) / 180;
const DIST = 5.35;
const IOR = [2.4045, 2.4175, 2.4315] as const; // ±0.6 % — restrained fire
const MAX_PITCH = 0.32;
const IDLE_RESUME_MS = 1600;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function mul4(a: number[], b: number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("shader alloc");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`shader: ${log}`);
  }
  return sh;
}

interface Program {
  program: WebGLProgram;
  uMvp: WebGLUniformLocation | null;
  uCam: WebGLUniformLocation | null;
  uRot: WebGLUniformLocation | null;
  uIor: WebGLUniformLocation | null;
  uExposure: WebGLUniformLocation | null;
}

export function createDiamondEngine(opts: DiamondEngineOptions): DiamondEngine | null {
  const { canvas } = opts;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
    powerPreference: "default",
  });
  if (!gl) return null;

  const geo = buildLeonardoCut();
  const period = opts.period ?? 16;
  const spinDelay = opts.spinDelay ?? 1.8;
  const dprCap = opts.lite ? 1.5 : 2;

  let program: Program;
  const makeProgram = (bounces: number, dispersion: boolean): Program => {
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource({ planes: geo.planes, bounces, dispersion }));
    const prog = gl.createProgram();
    if (!prog) throw new Error("program alloc");
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`link: ${gl.getProgramInfoLog(prog)}`);
    return {
      program: prog,
      uMvp: gl.getUniformLocation(prog, "uMvp"),
      uCam: gl.getUniformLocation(prog, "uCam"),
      uRot: gl.getUniformLocation(prog, "uRot"),
      uIor: gl.getUniformLocation(prog, "uIor"),
      uExposure: gl.getUniformLocation(prog, "uExposure"),
    };
  };

  // Quality ladder. 0 = full (dispersion), 1 = no dispersion, 2 = no dispersion + resolution step.
  let tier = opts.lite ? 1 : 0;
  const programs: Program[] = [];
  const getProgram = (t: number) => {
    const key = t === 0 ? 0 : 1;
    if (!programs[key]) programs[key] = key === 0 ? makeProgram(8, true) : makeProgram(opts.lite ? 6 : 7, false);
    return programs[key];
  };

  try {
    program = getProgram(tier);
  } catch {
    return null;
  }

  // Geometry
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geo.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const norBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, norBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geo.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  // Perspective (aspect 1)
  const f = 1 / Math.tan(FOV / 2);
  const near = 1;
  const far = 20;
  const proj = [f, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];

  // --- State ---------------------------------------------------------------
  const born = performance.now();
  let spin = 0.35; // radians — a flattering first angle for the still frame
  let speed = 0; // 0…1, eased
  let speedTarget = 1;
  let yawUser = 0;
  let pitchUser = 0;
  let yawPtr = 0;
  let pitchPtr = 0;
  let yawPtrT = 0;
  let pitchPtrT = 0;
  let dragging = false;
  let lastInteract = -1e9;
  let visible = true;
  let tabVisible = !document.hidden;
  let destroyed = false;
  let ready = false;
  let raf = 0;
  let last = 0;
  let sinceDraw = 0;
  let cssSize = 0;
  let resScale = 1;
  let slowFrames = 0;
  let frames = 0;
  let pointerNear = 0;

  const draw = (now: number) => {
    const t = (now - born) / 1000;
    const p = program;
    gl.useProgram(p.program);

    const tilt = BASE_TILT + pitchUser + pitchPtr;
    const yaw = spin + yawUser + yawPtr;
    const sa = Math.sin(tilt);
    const ca = Math.cos(tilt);
    const sb = Math.sin(yaw);
    const cb = Math.cos(yaw);
    // R = Rx(tilt) · Ry(yaw), row-major
    const r00 = cb;
    const r01 = 0;
    const r02 = sb;
    const r10 = sa * sb;
    const r11 = ca;
    const r12 = -sa * cb;
    const r20 = -ca * sb;
    const r21 = sa;
    const r22 = ca * cb;

    // Model = [R | (0,0,-DIST)], column-major
    const model = [r00, r10, r20, 0, r01, r11, r21, 0, r02, r12, r22, 0, 0, 0, -DIST, 1];
    gl.uniformMatrix4fv(p.uMvp, false, mul4(proj, model));
    gl.uniformMatrix3fv(p.uRot, false, [r00, r10, r20, r01, r11, r21, r02, r12, r22]);
    gl.uniform3f(p.uCam, DIST * r20, DIST * r21, DIST * r22);
    gl.uniform3f(p.uIor, IOR[0], IOR[1], IOR[2]);
    // Light comes up with the entrance: the reflections "switch on" over ~1.5 s.
    gl.uniform1f(p.uExposure, 0.35 + 0.65 * smooth(t / 1.5));

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, geo.vertexCount);
    if (calibrated < CALIBRATION_FRAMES && !opts.still) calibrate();
    ready = true;
  };

  // --- Start-up calibration ------------------------------------------------
  // The stone is a per-pixel ray tracer, so its cost depends entirely on the GPU. Rather than
  // discovering that over ~60 janky frames, time frames 2–4 synchronously (frame 1 pays for the
  // shader compile) and pick the quality tier and resolution once, before the visitor sees it.
  const FRAME_BUDGET_MS = 20; // idle rendering is capped at 30 fps (33 ms), so this leaves headroom
  const CALIBRATION_FRAMES = 4;
  const DISPERSION_COST = 2.8; // tier 0 → 1 divides the work by about this much
  let calibrated = 0;
  let calibMin = Infinity;
  const calibrate = () => {
    const t0 = performance.now();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const ms = performance.now() - t0;
    calibrated++;
    if (calibrated > 1) calibMin = Math.min(calibMin, ms);
    if (calibrated < CALIBRATION_FRAMES) return;
    let est = calibMin;
    if (est > FRAME_BUDGET_MS && tier === 0) {
      tier = 1;
      program = getProgram(1);
      est /= DISPERSION_COST;
    }
    if (est > FRAME_BUDGET_MS) {
      resScale = Math.max(0.5, Math.sqrt(FRAME_BUDGET_MS / est));
      applySize();
    }
    slowFrames = 0;
  };

  const applySize = () => {
    if (!cssSize) return;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap) * resScale;
    const px = Math.max(64, Math.round(cssSize * dpr));
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    gl.viewport(0, 0, px, px);
  };

  const step = (now: number) => {
    raf = 0;
    if (destroyed) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;

    const interacting = dragging || now - lastInteract < IDLE_RESUME_MS;
    const idleGap = 1000 / 30;
    sinceDraw += dt * 1000;

    // --- motion ---
    const t = (now - born) / 1000;
    const ramp = smooth((t - spinDelay) / 1.6);
    speedTarget = dragging ? 0 : now - lastInteract < IDLE_RESUME_MS ? 0 : 1;
    const nearSlow = 1 - 0.62 * pointerNear; // approaching the stone slows the turn
    const target = speedTarget * nearSlow * ramp;
    speed += (target - speed) * (1 - Math.exp(-dt * 3.2));
    spin += ((Math.PI * 2) / period) * speed * dt;
    yawPtr += (yawPtrT - yawPtr) * (1 - Math.exp(-dt * 3));
    pitchPtr += (pitchPtrT - pitchPtr) * (1 - Math.exp(-dt * 3));
    if (!dragging && now - lastInteract > IDLE_RESUME_MS) {
      pitchUser += (0 - pitchUser) * (1 - Math.exp(-dt * 1.4));
    }

    // Render at 30 fps; at display rate only while the visitor is dragging.
    // (The stone turns slowly: 30 fps is smooth, and it keeps the GPU free for the rest of the page.)
    if (interacting || sinceDraw >= idleGap - 2) {
      sinceDraw = 0;
      draw(now);

      // Adaptive quality, judged on idle frames (expected ≈ 33 ms apart).
      frames++;
      if (frames > 40 && !interacting) {
        const frameMs = dt * 1000;
        if (frameMs > 52) slowFrames++;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 24) {
          slowFrames = 0;
          if (tier === 0) {
            tier = 1;
            program = getProgram(1);
          } else if (tier === 1) {
            tier = 2;
            resScale = 0.75;
            applySize();
          }
        }
      }
    }
    schedule();
  };

  const canRun = () => !destroyed && visible && tabVisible && !opts.still;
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

  const stillRedraw = () => {
    if (opts.still && !destroyed) draw(born + 4000);
  };

  return {
    resize(size: number) {
      cssSize = size;
      applySize();
      if (opts.still) stillRedraw();
      else if (!raf) draw(performance.now());
    },
    pointer(nx, ny, near) {
      pointerNear += (near - pointerNear) * 0.35;
      // Restrained: at most ≈ 9° of yaw and ≈ 6° of pitch.
      yawPtrT = Math.max(-1, Math.min(1, nx)) * 0.16 * near;
      pitchPtrT = Math.max(-1, Math.min(1, ny)) * 0.11 * near;
    },
    dragStart() {
      dragging = true;
      lastInteract = performance.now();
    },
    dragMove(dx, dy) {
      yawUser += dx * 0.0085;
      pitchUser = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitchUser + dy * 0.0055));
      lastInteract = performance.now();
    },
    dragEnd() {
      dragging = false;
      lastInteract = performance.now();
    },
    setVisible(v) {
      visible = v;
      if (v) schedule();
      else halt();
    },
    destroy() {
      destroyed = true;
      halt();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      programs.forEach((p) => p && gl.deleteProgram(p.program));
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(norBuf);
      gl.deleteVertexArray(vao);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    get ready() {
      return ready;
    },
  };
}
