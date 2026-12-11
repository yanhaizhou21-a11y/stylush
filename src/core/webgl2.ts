import type { EffectScope, Mask } from './types';

export type GlUniformValue =
  | number
  | [number, number]
  | [number, number, number]
  | [number, number, number, number];

export function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [0, 0, 0];
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function buildScopeMaskCanvas(
  mask: Mask | null,
  scope: EffectScope,
  width: number,
  height: number,
): OffscreenCanvas | null {
  if (scope === 'whole' || !mask || mask.cells.length === 0) {
    return null;
  }

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const sx = width / Math.max(1, mask.width);
  const sy = height / Math.max(1, mask.height);

  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < mask.cells.length; i++) {
    const c = mask.cells[i];
    const include =
      scope === 'subject'
        ? !c.isBackground
        : scope === 'background'
          ? c.isBackground
          : true;
    if (!include) continue;
    ctx.fillRect(
      Math.floor(c.x * sx),
      Math.floor(c.y * sy),
      Math.ceil(c.w * sx),
      Math.ceil(c.h * sy),
    );
  }

  return canvas;
}

/**
 * Renders a Canvas 2D effect through an optional scope mask (`subject`/`background`/`per-cell`).
 * Avoids repeating scratch-canvas + `destination-in` compositing across Canvas 2D effects.
 */
export function applyScopeMask2D(
  outCtx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  mask: Mask | null,
  scope: EffectScope,
  width: number,
  height: number,
  renderLayer: (ctx: OffscreenCanvasRenderingContext2D) => void,
): void {
  const maskCanvas = buildScopeMaskCanvas(mask, scope, width, height);
  if (!maskCanvas) {
    renderLayer(outCtx);
    return;
  }

  const composed = new OffscreenCanvas(width, height);
  const cCtx = composed.getContext('2d');
  if (!cCtx) return;

  renderLayer(cCtx);
  cCtx.globalCompositeOperation = 'destination-in';
  cCtx.drawImage(maskCanvas, 0, 0);

  outCtx.clearRect(0, 0, width, height);
  outCtx.drawImage(source, 0, 0, width, height);
  outCtx.drawImage(composed, 0, 0);
}

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

out vec2 v_uv;

void main() {
  // Fullscreen triangle covering clip space [-1, 1]
  vec2 pos = vec2(
    float((gl_VertexID & 1) << 2) - 1.0,
    float((gl_VertexID & 2) << 1) - 1.0
  );
  gl_Position = vec4(pos, 0.0, 1.0);
  // Flip Y so v_uv (0,0) is top-left matching Canvas 2D coordinates
  v_uv = vec2((pos.x + 1.0) * 0.5, 1.0 - (pos.y + 1.0) * 0.5);
}
`;

interface GlContextPool {
  canvas: OffscreenCanvas;
  gl: WebGL2RenderingContext;
  programs: Map<string, WebGLProgram>;
  vao: WebGLVertexArrayObject;
  srcTex: WebGLTexture;
  maskTex: WebGLTexture;
  extraTex: WebGLTexture;
  fallbackMaskCanvas: OffscreenCanvas;
}

let pool: GlContextPool | null = null;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create WebGL2 shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`WebGL2 shader compile error: ${info}`);
  }
  return shader;
}

function getPool(): GlContextPool {
  if (pool) return pool;

  const canvas = new OffscreenCanvas(1, 1);
  const gl = canvas.getContext('webgl2', {
    preserveDrawingBuffer: true,
    premultipliedAlpha: false,
    alpha: true,
  });
  if (!gl) {
    throw new Error('WebGL2 is not supported in this environment');
  }

  const vao = gl.createVertexArray();
  const srcTex = gl.createTexture();
  const maskTex = gl.createTexture();
  const extraTex = gl.createTexture();
  if (!vao || !srcTex || !maskTex || !extraTex) {
    throw new Error('Failed to allocate WebGL2 resources');
  }

  for (const tex of [srcTex, maskTex, extraTex]) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  const fallbackMaskCanvas = new OffscreenCanvas(1, 1);
  const fCtx = fallbackMaskCanvas.getContext('2d');
  if (fCtx) {
    fCtx.fillStyle = '#ffffff';
    fCtx.fillRect(0, 0, 1, 1);
  }

  pool = {
    canvas,
    gl,
    programs: new Map(),
    vao,
    srcTex,
    maskTex,
    extraTex,
    fallbackMaskCanvas,
  };
  return pool;
}

function getProgram(p: GlContextPool, fragmentSource: string): WebGLProgram {
  const cached = p.programs.get(fragmentSource);
  if (cached) return cached;

  const { gl } = p;
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('Failed to create WebGL2 program');
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) ?? 'Unknown program link error';
    gl.deleteProgram(program);
    throw new Error(`WebGL2 program link error: ${info}`);
  }

  p.programs.set(fragmentSource, program);
  return program;
}

export interface RunFragmentShaderOptions {
  source: ImageBitmap;
  fragmentSource: string;
  uniforms: Record<string, GlUniformValue>;
  out: OffscreenCanvas;
  mask?: Mask | null;
  scope?: EffectScope;
  extraTexture?: OffscreenCanvas | ImageBitmap | null;
  extraNearest?: boolean;
}

export function runFragmentShader({
  source,
  fragmentSource,
  uniforms,
  out,
  mask = null,
  scope = 'whole',
  extraTexture = null,
  extraNearest = false,
}: RunFragmentShaderOptions): void {
  const p = getPool();
  const { gl } = p;
  const W = out.width;
  const H = out.height;

  if (p.canvas.width !== W) p.canvas.width = W;
  if (p.canvas.height !== H) p.canvas.height = H;

  const program = getProgram(p, fragmentSource);
  gl.viewport(0, 0, W, H);
  gl.useProgram(program);
  gl.bindVertexArray(p.vao);

  // Bind source image on TEXTURE0
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, p.srcTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  const locImg = gl.getUniformLocation(program, 'u_image');
  if (locImg) gl.uniform1i(locImg, 0);

  // Bind scope mask on TEXTURE1
  const maskCanvas = buildScopeMaskCanvas(mask, scope, W, H);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, p.maskTex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    maskCanvas ?? p.fallbackMaskCanvas,
  );
  const locMask = gl.getUniformLocation(program, 'u_mask');
  if (locMask) gl.uniform1i(locMask, 1);
  const locHasMask = gl.getUniformLocation(program, 'u_hasMask');
  if (locHasMask) gl.uniform1i(locHasMask, maskCanvas ? 1 : 0);

  // Bind optional extra texture on TEXTURE2
  if (extraTexture) {
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, p.extraTex);
    const filter = extraNearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, extraTexture);
    const locExtra = gl.getUniformLocation(program, 'u_extra');
    if (locExtra) gl.uniform1i(locExtra, 2);
  }

  const locRes = gl.getUniformLocation(program, 'u_resolution');
  if (locRes) gl.uniform2f(locRes, W, H);

  for (const [name, val] of Object.entries(uniforms)) {
    const loc = gl.getUniformLocation(program, name);
    if (!loc) continue;
    if (typeof val === 'number') {
      gl.uniform1f(loc, val);
    } else if (val.length === 2) {
      gl.uniform2f(loc, val[0], val[1]);
    } else if (val.length === 3) {
      gl.uniform3f(loc, val[0], val[1], val[2]);
    } else if (val.length === 4) {
      gl.uniform4f(loc, val[0], val[1], val[2], val[3]);
    }
  }

  gl.drawArrays(gl.TRIANGLES, 0, 3);

  const outCtx = out.getContext('2d');
  if (outCtx) {
    outCtx.clearRect(0, 0, W, H);
    outCtx.drawImage(p.canvas, 0, 0);
  }
}
