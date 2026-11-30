import type { Effect } from '../core/types';
import { ditherEffect } from './dither';
import { fragmentSlitEffect } from './fragmentSlit';
import { halftoneEffect } from './halftone';
import { inlineCutoutEffect } from './inlineCutout';

export type RegisteredEffect = Effect<Record<string, unknown>>;

export const EFFECTS: Readonly<Record<string, RegisteredEffect>> = {
  [fragmentSlitEffect.id]: fragmentSlitEffect as unknown as RegisteredEffect,
  [inlineCutoutEffect.id]: inlineCutoutEffect as unknown as RegisteredEffect,
  [halftoneEffect.id]: halftoneEffect as unknown as RegisteredEffect,
  [ditherEffect.id]: ditherEffect as unknown as RegisteredEffect,
};

export function getEffectById(id: string): RegisteredEffect | undefined {
  return EFFECTS[id];
}

export function listEffects(): RegisteredEffect[] {
  return Object.values(EFFECTS);
}
