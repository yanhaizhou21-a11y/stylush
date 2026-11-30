import type { Effect } from '../core/types';
import { fragmentSlitEffect } from './fragmentSlit';

export type RegisteredEffect = Effect<Record<string, unknown>>;

export const EFFECTS: Readonly<Record<string, RegisteredEffect>> = {
  [fragmentSlitEffect.id]: fragmentSlitEffect as unknown as RegisteredEffect,
};

export function getEffectById(id: string): RegisteredEffect | undefined {
  return EFFECTS[id];
}

export function listEffects(): RegisteredEffect[] {
  return Object.values(EFFECTS);
}
