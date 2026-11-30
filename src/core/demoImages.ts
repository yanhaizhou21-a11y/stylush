import { createRNG } from './rng';

function createCanvas2D(w: number, h: number): {
  canvas: OffscreenCanvas;
  ctx: OffscreenCanvasRenderingContext2D;
} {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for procedural demo image');
  }
  return { canvas, ctx };
}

/**
 * Generates the procedural 900x1200 botanical flower bouquet demo.
 * Faithful port of reference/object pattern.html L542-692.
 */
export async function generateBotanicalDemo(): Promise<ImageBitmap> {
  const W = 900;
  const H = 1200;
  const { canvas, ctx } = createCanvas2D(W, H);

  const bgGrad = ctx.createLinearGradient(0, 0, W * 0.6, H);
  bgGrad.addColorStop(0, '#e39d5b');
  bgGrad.addColorStop(0.52, '#e8b482');
  bgGrad.addColorStop(0.58, '#e2d7d1');
  bgGrad.addColorStop(1, '#cfc4be');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const rng = createRNG(2026);
  for (let i = 0; i < 160; i++) {
    const bx = W * 0.35 + rng() * W * 0.65;
    const by = rng() * H * 0.58;
    const r = 4 + rng() * 14;
    const g = ctx.createRadialGradient(bx, by, 1, bx, by, r);
    g.addColorStop(0, 'rgba(255, 252, 248, 0.92)');
    g.addColorStop(0.6, 'rgba(255, 245, 235, 0.45)');
    g.addColorStop(1, 'rgba(255, 245, 235, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStem(
    x1: number,
    y1: number,
    cx: number,
    cy: number,
    x2: number,
    y2: number,
    width: number,
    color: string,
  ): void {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  }

  drawStem(530, 1180, 560, 780, 620, 490, 11, '#4c6b2d');
  drawStem(520, 1150, 450, 680, 270, 320, 9, '#2e4f21');
  drawStem(490, 980, 420, 740, 250, 570, 8, '#385c27');
  drawStem(460, 950, 560, 820, 680, 820, 7, '#2d4d20');
  drawStem(220, 1180, 260, 980, 240, 770, 14, '#6d8f28');

  function drawLeaf(
    x: number,
    y: number,
    rx: number,
    ry: number,
    angle: number,
    color: string,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const lg = ctx.createLinearGradient(-rx, 0, rx, 0);
    lg.addColorStop(0, color);
    lg.addColorStop(1, '#8fb339');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawLeaf(125, 860, 32, 115, -0.35, '#5b8220');
  drawLeaf(365, 910, 28, 90, 0.35, '#688f24');
  drawLeaf(440, 700, 14, 52, -0.7, '#2b4a1e');

  function drawGerbera(cx: number, cy: number, radius: number): void {
    const layers = [
      { count: 34, len: radius, w: 15, c1: '#ffb9a1', c2: '#ff8a6b' },
      { count: 30, len: radius * 0.85, w: 13, c1: '#ffa385', c2: '#f26a4b' },
      { count: 24, len: radius * 0.62, w: 10, c1: '#ff7b57', c2: '#d9482b' },
    ];
    layers.forEach((layer, li) => {
      for (let i = 0; i < layer.count; i++) {
        const a = (i / layer.count) * Math.PI * 2 + li * 0.14;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        const pg = ctx.createLinearGradient(0, 0, layer.len, 0);
        pg.addColorStop(0, layer.c2);
        pg.addColorStop(1, layer.c1);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(0, -layer.w * 0.3);
        ctx.quadraticCurveTo(layer.len * 0.6, -layer.w, layer.len, 0);
        ctx.quadraticCurveTo(layer.len * 0.6, layer.w, 0, layer.w * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });

    const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 0.24);
    coreGrad.addColorStop(0, '#2e0b05');
    coreGrad.addColorStop(0.65, '#8a230e');
    coreGrad.addColorStop(1, '#e85d35');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCarnation(
    cx: number,
    cy: number,
    r: number,
    primary: string,
    highlight: string,
  ): void {
    for (let i = 0; i < 38; i++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * r * 0.55;
      const pr = r * (0.25 + rng() * 0.32);
      ctx.fillStyle = i % 3 === 0 ? highlight : primary;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTulip(cx: number, cy: number, r: number, rot: number): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i / 6) * Math.PI * 2);
      const tg = ctx.createLinearGradient(0, 0, r, 0);
      tg.addColorStop(0, '#ff8e3c');
      tg.addColorStop(0.55, '#ff7b73');
      tg.addColorStop(1, '#ffb7b2');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.5, r, 0);
      ctx.quadraticCurveTo(r * 0.5, r * 0.5, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawGerbera(615, 495, 165);
  drawCarnation(415, 390, 62, '#d62839', '#ffccd5');
  drawCarnation(250, 415, 58, '#c9182b', '#ffd6e0');
  drawCarnation(250, 565, 56, '#d92638', '#ffe3e8');
  drawCarnation(110, 345, 38, '#cc0000', '#ff4d4d');
  drawCarnation(445, 825, 68, '#b80000', '#e61919');
  drawCarnation(675, 830, 52, '#c40000', '#ff2a2a');
  drawTulip(245, 750, 128, -0.2);
  drawTulip(235, 1020, 148, 0.35);
  drawTulip(570, 950, 110, 0.9);

  return createImageBitmap(canvas);
}

/**
 * Generates the procedural 1200x800 overhead urban crosswalk demo.
 * Faithful port of reference/IMAGE PATTERN.html L747-922.
 */
export async function generateCrosswalkDemo(): Promise<ImageBitmap> {
  const W = 1200;
  const H = 800;
  const { canvas, ctx } = createCanvas2D(W, H);
  const rng = createRNG(90210);

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#2e3136');
  bgGrad.addColorStop(0.5, '#383b42');
  bgGrad.addColorStop(1, '#26292e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 9000; i++) {
    const nx = rng() * W;
    const ny = rng() * H;
    const lum = Math.floor(35 + rng() * 38);
    ctx.fillStyle = `rgba(${lum},${lum + 2},${lum + 4},0.22)`;
    ctx.fillRect(nx, ny, 2 + rng() * 2, 2 + rng() * 2);
  }

  ctx.save();
  ctx.translate(W * 0.52, H * 0.55);
  ctx.rotate(-0.56);

  const stripeW = 46;
  const stripeGap = 44;
  const stripeLen = 580;

  ctx.fillStyle = 'rgba(225, 228, 232, 0.72)';
  ctx.fillRect(-760, -stripeLen * 0.5 - 88, 1520, 14);

  for (let x = -780; x <= 780; x += stripeW + stripeGap) {
    const alpha = 0.82 + rng() * 0.12;
    ctx.fillStyle = `rgba(232, 234, 238, ${alpha.toFixed(2)})`;
    ctx.fillRect(x, -stripeLen * 0.5, stripeW, stripeLen);

    ctx.fillStyle = 'rgba(42, 45, 50, 0.14)';
    for (let s = 0; s < 5; s++) {
      const sy = -stripeLen * 0.5 + rng() * stripeLen;
      ctx.fillRect(x, sy, stripeW, 4 + rng() * 10);
    }
  }
  ctx.restore();

  const coatPalette = [
    '#18191d', '#1f2229', '#252a34', '#16181c',
    '#e8e8e4', '#d8dad6', '#f2f0ea',
    '#b91c1c', '#dc2626',
    '#1d4ed8', '#1e3a5f',
    '#d97706', '#ca8a04',
    '#4d5d53', '#6b7280', '#7c2d12',
  ];

  const hairPalette = ['#111113', '#1c1917', '#292524', '#3f2e21', '#d6d3d1'];

  interface Pedestrian {
    x: number;
    y: number;
    angle: number;
    scale: number;
    coat: string;
    hair: string;
    hasBag: boolean;
    hasCap: boolean;
    stride: number;
  }

  const pedestrians: Pedestrian[] = [];
  for (let i = 0; i < 62; i++) {
    const px = 55 + rng() * (W - 110);
    const py = 55 + rng() * (H - 110);

    let tooClose = false;
    for (let j = 0; j < pedestrians.length; j++) {
      const dx = pedestrians[j].x - px;
      const dy = pedestrians[j].y - py;
      if (dx * dx + dy * dy < 54 * 54) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    pedestrians.push({
      x: px,
      y: py,
      angle: (rng() > 0.45 ? 0.95 : -2.18) + (rng() - 0.5) * 0.55,
      scale: 0.85 + rng() * 0.34,
      coat: coatPalette[Math.floor(rng() * coatPalette.length)],
      hair: hairPalette[Math.floor(rng() * hairPalette.length)],
      hasBag: rng() > 0.52,
      hasCap: rng() > 0.84,
      stride: (rng() - 0.5) * 10,
    });
  }

  ctx.save();
  for (const p of pedestrians) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.42);
    const grad = ctx.createLinearGradient(0, 0, 62 * p.scale, 10);
    grad.addColorStop(0, 'rgba(10, 12, 16, 0.55)');
    grad.addColorStop(1, 'rgba(10, 12, 16, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(26 * p.scale, 4, 34 * p.scale, 13 * p.scale, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  for (const p of pedestrians) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(p.scale, p.scale);

    ctx.fillStyle = '#121316';
    ctx.beginPath();
    ctx.ellipse(-6, 12 + p.stride * 0.4, 5, 8, 0.1, 0, Math.PI * 2);
    ctx.ellipse(7, -11 - p.stride * 0.4, 5, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.coat;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(-3, -2, 12, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    if (p.hasBag) {
      ctx.fillStyle = p.coat === '#18191d' ? '#e5e7eb' : '#18181b';
      ctx.beginPath();
      ctx.roundRect(-9, -14, 18, 8, 3);
      ctx.fill();
    }

    ctx.fillStyle = p.hasCap ? '#f5f5f4' : p.hair;
    ctx.beginPath();
    ctx.arc(0, 2, 7.2, 0, Math.PI * 2);
    ctx.fill();

    if (p.hasCap) {
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.ellipse(0, 8, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(-2, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.3, W * 0.5, H * 0.5, W * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  return createImageBitmap(canvas);
}
