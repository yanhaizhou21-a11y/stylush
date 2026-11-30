import type { ParamDef, ParamSchema } from './types';

function snapToStep(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  if (step <= 0) return clamped;
  const steps = Math.round((clamped - min) / step);
  const snapped = min + steps * step;
  // Avoid floating point drift like 1.1500000000000001
  const decimals = (step.toString().split('.')[1] ?? '').length;
  const rounded = Number(snapped.toFixed(decimals));
  return Math.min(max, Math.max(min, rounded));
}

function sanitizeParamValue<V>(def: ParamDef<V>, rawValue: unknown, fallback: V): V {
  switch (def.type) {
    case 'slider': {
      const num = typeof rawValue === 'number' ? rawValue : Number(rawValue);
      if (!Number.isFinite(num)) return fallback;
      return snapToStep(num, def.min, def.max, def.step) as V;
    }
    case 'select':
    case 'segmented': {
      if (typeof rawValue !== 'string') return fallback;
      const valid = def.options.some((opt) => opt.value === rawValue);
      return (valid ? rawValue : fallback) as V;
    }
    case 'toggle': {
      if (typeof rawValue === 'boolean') return rawValue as V;
      if (rawValue === 'true' || rawValue === 1) return true as V;
      if (rawValue === 'false' || rawValue === 0) return false as V;
      return fallback;
    }
    case 'text':
    case 'color': {
      if (typeof rawValue === 'string') return rawValue as V;
      return fallback;
    }
  }
}

/**
 * Merges untrusted partial params with effect defaults, clamping sliders,
 * validating select/segmented options, and coercing primitive types.
 */
export function sanitizeParams<P extends Record<string, unknown>>(
  schema: ParamSchema<P>,
  defaults: P,
  raw: Partial<Record<string, unknown>>,
): P {
  const result: Record<string, unknown> = { ...defaults };

  for (const key of Object.keys(defaults)) {
    const def = schema[key as keyof P];
    const rawVal = raw[key];
    const fallback = defaults[key as keyof P];

    if (def === undefined) {
      if (rawVal !== undefined && typeof rawVal === typeof fallback) {
        result[key] = rawVal;
      }
      continue;
    }

    if (rawVal === undefined) {
      result[key] = sanitizeParamValue(def, fallback, fallback);
    } else {
      result[key] = sanitizeParamValue(def, rawVal, fallback);
    }
  }

  return result as P;
}

/**
 * Validates and normalizes an effect's defaults against its ParamSchema.
 */
export function validateParamDefaults<P extends Record<string, unknown>>(
  schema: ParamSchema<P>,
  defaults: P,
): P {
  return sanitizeParams(schema, defaults, defaults);
}
