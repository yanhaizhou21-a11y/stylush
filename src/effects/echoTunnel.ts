import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export interface EchoTunnelParams extends Record<string, unknown> {
  text: string;
  copies: number;
  scaleStep: number;
  offsetX: number;
  offsetY: number;
  rotationStep: number;
  fontSize: number;
  strokeOnly: boolean;
  inkColor: string;
  accentColor: string;
  bgOpacity: number;
}

export const ECHO_TUNNEL_DEFAULTS: EchoTunnelParams = {
  text: 'ECHO',
  copies: 12,
  scaleStep: 86,
  offsetX: 0,
  offsetY: 10,
  rotationStep: 3,
  fontSize: 150,
  strokeOnly: true,
  inkColor: '#fafafa',
  accentColor: '#38bdf8',
  bgOpacity: 100,
};

export const ECHO_TUNNEL_SCHEMA: ParamSchema<EchoTunnelParams> = {
  text: {
    type: 'text',
    group: 'Tunnel',
    label: 'Headline Copy',
    multiline: false,
  },
  copies: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Echo Layers',
    min: 3,
    max: 24,
    step: 1,
  },
  scaleStep: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Step Scale',
    min: 60,
    max: 96,
    step: 1,
    unit: '%',
  },
  offsetX: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Drift X',
    min: -40,
    max: 40,
    step: 2,
    unit: 'px',
  },
  offsetY: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Drift Y',
    min: -40,
    max: 40,
    step: 2,
    unit: 'px',
  },
  rotationStep: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Twist Per Step',
    min: -15,
    max: 15,
    step: 1,
    unit: '°',
  },
  fontSize: {
    type: 'slider',
    group: 'Style',
    label: 'Base Font Size',
    min: 40,
    max: 180,
    step: 2,
    unit: 'px',
  },
  strokeOnly: {
    type: 'toggle',
    group: 'Style',
    label: 'Outline Echoes',
  },
  inkColor: {
    type: 'color',
    group: 'Style',
    label: 'Hero Ink',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fde047', label: 'ACID' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Style',
    label: 'Depth Echo Color',
    swatches: [
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#e11d48', label: 'ROSE' },
      { value: '#18181b', label: 'INK' },
    ],
  },
  bgOpacity: {
    type: 'slider',
    group: 'Style',
    label: 'Photo Backdrop Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const ECHO_TUNNEL_PRESETS: ReadonlyArray<EffectPreset<EchoTunnelParams>> = [
  {
    id: 'depthVortex',
    label: 'Depth Vortex',
    subtitle: 'Twisted outline tunnel',
    params: {
      copies: 14,
      scaleStep: 86,
      offsetX: 0,
      offsetY: 8,
      rotationStep: 4,
      fontSize: 150,
      strokeOnly: true,
      inkColor: '#fafafa',
      accentColor: '#38bdf8',
      bgOpacity: 100,
    },
  },
  {
    id: 'wireframeTunnel',
    label: 'Wireframe Void',
    subtitle: 'Zero-backdrop tunnel',
    params: {
      copies: 18,
      scaleStep: 88,
      offsetX: 0,
      offsetY: 0,
      rotationStep: 0,
      fontSize: 160,
      strokeOnly: true,
      inkColor: '#fafafa',
      accentColor: '#fafafa',
      bgOpacity: 0,
    },
  },
  {
    id: 'diagonalCascade',
    label: 'Diagonal Cascade',
    subtitle: 'Stepped poster trail',
    params: {
      copies: 10,
      scaleStep: 90,
      offsetX: 16,
      offsetY: 16,
      rotationStep: 0,
      fontSize: 136,
      strokeOnly: false,
      inkColor: '#18181b',
      accentColor: '#e11d48',
      bgOpacity: 100,
    },
  },
  {
    id: 'editorialEcho',
    label: 'Editorial Echo',
    subtitle: 'Vertical drop tunnel',
    params: {
      copies: 9,
      scaleStep: 92,
      offsetX: 0,
      offsetY: 22,
      rotationStep: 0,
      fontSize: 140,
      strokeOnly: true,
      inkColor: '#18181b',
      accentColor: '#18181b',
      bgOpacity: 100,
    },
  },
];

export const echoTunnelEffect: Effect<EchoTunnelParams> = {
  id: 'echoTunnel',
  name: 'Echo Tunnel',
  category: 'type',
  params: ECHO_TUNNEL_SCHEMA,
  defaults: ECHO_TUNNEL_DEFAULTS,
  presets: ECHO_TUNNEL_PRESETS,

  render(ctx: EffectContext<EchoTunnelParams>): void {
    const { params, out, source } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    outCtx.clearRect(0, 0, W, H);
    if (params.bgOpacity > 0) {
      outCtx.save();
      outCtx.globalAlpha = params.bgOpacity / 100;
      outCtx.drawImage(source, 0, 0, W, H);
      outCtx.restore();
    } else {
      outCtx.fillStyle = '#09090b';
      outCtx.fillRect(0, 0, W, H);
    }

    const label = params.text.trim() || 'ECHO';
    const scaleFactor = W / 900;
    const baseSize = Math.max(16, params.fontSize * scaleFactor);
    const stepScale = params.scaleStep / 100;
    const rotRad = (params.rotationStep * Math.PI) / 180;

    outCtx.save();
    outCtx.font = `700 ${baseSize}px "Inter", system-ui, sans-serif`;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';

    // Draw back-to-front so hero text sits cleanly on top
    for (let i = params.copies - 1; i >= 0; i--) {
      const t = i / Math.max(1, params.copies - 1);
      const s = Math.pow(stepScale, i);
      const dx = i * params.offsetX * scaleFactor;
      const dy = i * params.offsetY * scaleFactor;
      const alpha = i === 0 ? 1 : Math.max(0.14, 1 - t * 0.82);

      outCtx.save();
      outCtx.translate(W * 0.5 + dx, H * 0.5 + dy);
      outCtx.rotate(i * rotRad);
      outCtx.scale(s, s);
      outCtx.globalAlpha = alpha;

      if (i === 0) {
        outCtx.fillStyle = params.inkColor;
        outCtx.fillText(label, 0, 0);
      } else if (params.strokeOnly) {
        outCtx.strokeStyle = params.accentColor;
        outCtx.lineWidth = Math.max(1.2, 2.2 / Math.max(0.2, s));
        outCtx.strokeText(label, 0, 0);
      } else {
        outCtx.fillStyle = params.accentColor;
        outCtx.fillText(label, 0, 0);
      }
      outCtx.restore();
    }

    outCtx.restore();
  },
};
