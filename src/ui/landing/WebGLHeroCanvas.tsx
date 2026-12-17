import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { useEffect, useRef, useState } from 'react';

interface WebGLHeroCanvasProps {
  images: ReadonlyArray<string>;
  activeIndex: number;
  scrollVelocityRef: React.MutableRefObject<number>;
}

const VERTEX = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexCurr;
  uniform sampler2D uTexNext;
  uniform vec2 uRes;
  uniform vec2 uImgCurr;
  uniform vec2 uImgNext;
  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uMouseVel;
  uniform float uScrollVel;

  varying vec2 vUv;

  vec2 coverUv(vec2 uv, vec2 screenRes, vec2 imgRes) {
    float screenAspect = screenRes.x / max(1.0, screenRes.y);
    float imgAspect = imgRes.x / max(1.0, imgRes.y);
    vec2 scale = vec2(1.0);
    if (screenAspect > imgAspect) {
      scale.y = imgAspect / screenAspect;
    } else {
      scale.x = screenAspect / imgAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 uv = vUv;

    // Subtle scroll-velocity liquid arch
    float scrollAmt = clamp(uScrollVel * 0.0022, -0.065, 0.065);
    uv.y += sin(uv.x * 3.14159265) * scrollAmt;

    // Pointer-velocity optical ripple
    vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
    vec2 diff = (uv - uMouse) * aspect;
    float dist = length(diff);
    float falloff = exp(-dist * 5.2);
    vec2 pointerWarp = uMouseVel * falloff * 0.14;

    // Gentle organic breeze on nature foliage
    float breeze = sin(uv.y * 5.0 + uTime * 0.65) * 0.0018 * (1.0 - uv.y * 0.3);

    // Transition liquid curtain + chromatic dispersion
    float p = uProgress;
    float transPeak = sin(p * 3.14159265);
    float wave = sin(uv.x * 6.0 + uTime * 1.4) * 0.018 * transPeak;
    vec2 disp = pointerWarp + vec2(breeze + wave, wave * 0.6);

    float chroma = (length(uMouseVel) * falloff * 0.028) + (transPeak * 0.012) + abs(scrollAmt) * 0.16;

    vec2 uvCurr = coverUv(uv - disp * (1.0 + p * 0.4), uRes, uImgCurr);
    vec2 uvNext = coverUv(uv - disp * (1.4 - p * 0.4), uRes, uImgNext);

    vec3 colCurr;
    colCurr.r = texture2D(uTexCurr, uvCurr + vec2(chroma, 0.0)).r;
    colCurr.g = texture2D(uTexCurr, uvCurr).g;
    colCurr.b = texture2D(uTexCurr, uvCurr - vec2(chroma, 0.0)).b;

    vec3 colNext;
    colNext.r = texture2D(uTexNext, uvNext + vec2(chroma, 0.0)).r;
    colNext.g = texture2D(uTexNext, uvNext).g;
    colNext.b = texture2D(uTexNext, uvNext - vec2(chroma, 0.0)).b;

    // Smooth diagonal liquid wipe
    float wipeEdge = smoothstep(p * 1.35 - 0.35, p * 1.35, (1.0 - vUv.y) * 0.78 + vUv.x * 0.22);
    vec3 color = mix(colNext, colCurr, wipeEdge);

    // Editorial daylight-to-twilight tone curve (keeps foliage rich, zero muddy wash)
    color = pow(max(color, vec3(0.0)), vec3(1.04)) * 0.9;

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * Full-bleed OGL WebGL2 hero canvas with pointer-velocity liquid refraction,
 * Lenis scroll-velocity arch, chromatic plate wipes, and clean GPU disposal.
 */
export function WebGLHeroCanvas({
  images,
  activeIndex,
  scrollVelocityRef,
}: WebGLHeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const stateRef = useRef({
    currIdx: activeIndex,
    nextIdx: activeIndex,
    progress: 1,
    mouseX: 0.5,
    mouseY: 0.5,
    targetMouseX: 0.5,
    targetMouseY: 0.5,
    velX: 0,
    velY: 0,
    smoothScrollVel: 0,
  });

  const texturesRef = useRef<Array<{ tex: Texture; w: number; h: number }>>([]);
  const programRef = useRef<Program | null>(null);

  // Trigger smooth shader wipe when activeIndex changes
  useEffect(() => {
    const st = stateRef.current;
    if (activeIndex === st.nextIdx) return;

    st.currIdx = st.nextIdx;
    st.nextIdx = activeIndex;
    st.progress = 0;

    const program = programRef.current;
    const currEntry = texturesRef.current[st.currIdx];
    const nextEntry = texturesRef.current[st.nextIdx];
    if (program && currEntry && nextEntry) {
      program.uniforms.uTexCurr.value = currEntry.tex;
      program.uniforms.uTexNext.value = nextEntry.tex;
      program.uniforms.uImgCurr.value = [currEntry.w, currEntry.h];
      program.uniforms.uImgNext.value = [nextEntry.w, nextEntry.h];
    }
  }, [activeIndex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setFallbackMode(true);
      return;
    }

    let renderer: Renderer;
    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const gl = renderer.gl;
    gl.clearColor(0.043, 0.039, 0.035, 1);
    const canvasEl = gl.canvas as HTMLCanvasElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';
    container.appendChild(canvasEl);

    const loadedEntries: Array<{ tex: Texture; w: number; h: number }> = images.map((src, idx) => {
      const tex = new Texture(gl, {
        generateMipmaps: true,
        minFilter: gl.LINEAR_MIPMAP_LINEAR,
        magFilter: gl.LINEAR,
        wrapS: gl.CLAMP_TO_EDGE,
        wrapT: gl.CLAMP_TO_EDGE,
      });
      // 1x1 warm charcoal placeholder until image decodes
      tex.image = new Uint8Array([14, 13, 11, 255]);
      tex.width = 1;
      tex.height = 1;

      const entry = { tex, w: 1920, h: 1280 };
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (gl.isContextLost()) return;
        tex.image = img;
        entry.w = img.naturalWidth || 1920;
        entry.h = img.naturalHeight || 1280;
        const st = stateRef.current;
        if (programRef.current) {
          if (idx === st.currIdx) {
            programRef.current.uniforms.uImgCurr.value = [entry.w, entry.h];
          }
          if (idx === st.nextIdx) {
            programRef.current.uniforms.uImgNext.value = [entry.w, entry.h];
          }
        }
      };
      img.src = src;
      return entry;
    });

    texturesRef.current = loadedEntries;

    const initial = loadedEntries[stateRef.current.nextIdx] ?? loadedEntries[0];
    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX,
      fragment: FRAGMENT,
      uniforms: {
        uTexCurr: { value: initial.tex },
        uTexNext: { value: initial.tex },
        uRes: { value: [container.clientWidth || 1280, container.clientHeight || 800] },
        uImgCurr: { value: [initial.w, initial.h] },
        uImgNext: { value: [initial.w, initial.h] },
        uProgress: { value: 1 },
        uTime: { value: 0 },
        uMouse: { value: [0.5, 0.5] },
        uMouseVel: { value: [0, 0] },
        uScrollVel: { value: 0 },
      },
    });
    programRef.current = program;
    const mesh = new Mesh(gl, { geometry, program });

    let heroWidth = Math.max(1, container.clientWidth);
    let heroHeight = Math.max(1, container.clientHeight);
    let heroLeft = 0;
    let heroTop = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      heroWidth = Math.max(1, container.clientWidth);
      heroHeight = Math.max(1, container.clientHeight);
      heroLeft = rect.left;
      heroTop = rect.top + window.scrollY;
      renderer.setSize(heroWidth, heroHeight);
      program.uniforms.uRes.value = [heroWidth, heroHeight];
    };
    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      if (window.scrollY > heroHeight * 1.2) return;
      const nx = (e.clientX - heroLeft) / heroWidth;
      const ny = 1 - (e.clientY + window.scrollY - heroTop) / heroHeight;
      const st = stateRef.current;
      st.velX += (nx - st.targetMouseX) * 1.4;
      st.velY += (ny - st.targetMouseY) * 1.4;
      st.targetMouseX = Math.max(0, Math.min(1, nx));
      st.targetMouseY = Math.max(0, Math.min(1, ny));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Pause GPU shader work while tab is hidden or hero is scrolled completely offscreen
      if (!document.hidden && window.scrollY <= heroHeight * 1.2) {
        const st = stateRef.current;

        if (st.progress < 1) {
          st.progress = Math.min(1, st.progress + dt * 1.45);
        }

        st.mouseX += (st.targetMouseX - st.mouseX) * 0.1;
        st.mouseY += (st.targetMouseY - st.mouseY) * 0.1;
        st.velX *= 0.88;
        st.velY *= 0.88;
        st.smoothScrollVel += (scrollVelocityRef.current - st.smoothScrollVel) * 0.12;

        const eased = 1 - Math.pow(1 - st.progress, 3);
        program.uniforms.uProgress.value = eased;
        program.uniforms.uTime.value = now * 0.001;
        program.uniforms.uMouse.value = [st.mouseX, st.mouseY];
        program.uniforms.uMouseVel.value = [st.velX, st.velY];
        program.uniforms.uScrollVel.value = st.smoothScrollVel;

        renderer.render({ scene: mesh });
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      programRef.current = null;
      texturesRef.current = [];
      for (const entry of loadedEntries) {
        if (entry.tex.texture) {
          gl.deleteTexture(entry.tex.texture);
        }
      }
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [images, scrollVelocityRef]);

  if (fallbackMode) {
    return (
      <div className="absolute inset-0">
        {images.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt=""
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-150"
            style={{ opacity: idx === activeIndex ? 1 : 0 }}
          />
        ))}
      </div>
    );
  }

  return <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />;
}
