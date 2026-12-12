/**
 * Shared plumbing for the configurator's object stages (metals, gemstones).
 *
 * ONE WebGL context per row, not one per object: the row's DOM buttons own
 * semantics, focus and layout; each exposes an empty "slot" element and the
 * stage paints the object into that slot's rectangle. That keeps five turning
 * objects to a single context, a single draw loop and a handful of draw calls.
 */

/** What React tells the stage about each object. All values ease; none jump. */
export interface TileState {
  /** 0…1 — pointer / keyboard focus is on the object. */
  hover: number;
  /** 0…1 — this object is the chosen one. */
  selected: number;
  /** 0…1 — another object is chosen, so this one recedes. */
  dim: number;
}

export interface StageEngine {
  /** Re-read slot rectangles and canvas size (layout changed). */
  measure(): void;
  set(index: number, state: Partial<TileState>): void;
  setVisible(visible: boolean): void;
  /** Ask for one more frame (reduced motion renders on demand only). */
  poke(): void;
  destroy(): void;
  readonly ready: boolean;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Positioned ancestor the canvas fills. */
  root: HTMLElement;
  /** One element per object, in order. */
  slots: HTMLElement[];
  /** prefers-reduced-motion: draw still frames only. */
  still?: boolean;
  /** Phones: cheaper shading, lower resolution. */
  lite?: boolean;
  onLost?: () => void;
}

export const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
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

export function link(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const v = compile(gl, gl.VERTEX_SHADER, vs);
  const f = compile(gl, gl.FRAGMENT_SHADER, fs);
  const prog = gl.createProgram();
  if (!prog) throw new Error("program alloc");
  gl.attachShader(prog, v);
  gl.attachShader(prog, f);
  gl.linkProgram(prog);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`link: ${gl.getProgramInfoLog(prog)}`);
  return prog;
}

/** Full-screen triangle — no vertex buffers needed. */
export const FULLSCREEN_VERTEX = /* glsl */ `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p * 2.0 - 1.0;
  gl_Position = vec4(vUv, 0.0, 1.0);
}
`;

export interface TileRect {
  /** Device pixels, origin bottom-left (GL convention), already inflated for overscan. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Slot rectangle in CSS px, relative to the root (for hit-testing / debugging). */
  css: { x: number; y: number; w: number; h: number };
}

/** Per-object eased values, advanced once per frame. */
export interface TileMotion extends TileState {
  hoverT: number;
  selectedT: number;
  dimT: number;
}

export const newMotion = (): TileMotion => ({ hover: 0, selected: 0, dim: 0, hoverT: 0, selectedT: 0, dimT: 0 });

/** Advance eased values. Returns true while anything is still moving. */
export function easeMotion(m: TileMotion, dt: number, instant: boolean): boolean {
  if (instant) {
    m.hover = m.hoverT;
    m.selected = m.selectedT;
    m.dim = m.dimT;
    return false;
  }
  const kh = 1 - Math.exp(-dt * 7);
  const ks = 1 - Math.exp(-dt * 5);
  const kd = 1 - Math.exp(-dt * 4);
  m.hover += (m.hoverT - m.hover) * kh;
  m.selected += (m.selectedT - m.selected) * ks;
  m.dim += (m.dimT - m.dim) * kd;
  const moving =
    Math.abs(m.hoverT - m.hover) > 0.002 || Math.abs(m.selectedT - m.selected) > 0.002 || Math.abs(m.dimT - m.dim) > 0.002;
  if (!moving) {
    m.hover = m.hoverT;
    m.selected = m.selectedT;
    m.dim = m.dimT;
  }
  return moving;
}

/**
 * Measure slots against the root. `inflate` grows each rectangle so a scaled
 * (hover / selected) object is never clipped by its own viewport.
 */
export function measureTiles(
  root: HTMLElement,
  slots: HTMLElement[],
  dpr: number,
  canvasHeightPx: number,
  inflate: number,
): TileRect[] {
  const rr = root.getBoundingClientRect();
  const sx = rr.width ? root.offsetWidth / rr.width : 1; // undo any ancestor scale
  const sy = rr.height ? root.offsetHeight / rr.height : 1;
  return slots.map((el) => {
    const r = el.getBoundingClientRect();
    const cx = (r.left - rr.left) * sx;
    const cy = (r.top - rr.top) * sy;
    const cw = r.width * sx;
    const ch = r.height * sy;
    const gx = cw * inflate;
    const gy = ch * inflate;
    const x = Math.round((cx - gx) * dpr);
    const w = Math.round((cw + gx * 2) * dpr);
    const h = Math.round((ch + gy * 2) * dpr);
    const yTop = Math.round((cy - gy) * dpr);
    return { x, y: canvasHeightPx - yTop - h, w, h, css: { x: cx, y: cy, w: cw, h: ch } };
  });
}
