import * as Popover from '@radix-ui/react-popover';
import * as Select from '@radix-ui/react-select';
import * as Slider from '@radix-ui/react-slider';
import * as Switch from '@radix-ui/react-switch';
import { useMemo, useState } from 'react';
import { ExplodingInput, EFFECT_TEXT_EXPLODING_PROPS } from '../components/exploding-input';
import { REBUS_ICONS } from '../assets/rebusIcons';
import type { ParamDef } from '../core/types';
import { getEffectById } from '../effects';
import {
  autoBracketsPerWord,
  clearBrackets,
  parseTextTokens,
} from '../effects/inlineCutout';
import { autoRebusTokens, clearRebusTokens } from '../effects/rebus';
import { useStudioStore } from '../state/studioStore';
import { ColorPicker } from './ColorPicker';

export function ParamControls() {
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const updateLayerParams = useStudioStore((s) => s.updateLayerParams);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);
  const showToast = useStudioStore((s) => s.showToast);

  const layer = layers.find((l) => l.id === selectedLayerId) ?? layers[0] ?? null;
  const effect = layer ? getEffectById(layer.effectId) : undefined;

  const groups = useMemo(() => {
    if (!effect) return [];
    const map = new Map<string, Array<[string, ParamDef<unknown>]>>();
    for (const [key, rawDef] of Object.entries(effect.params)) {
      if (!rawDef) continue;
      const def = rawDef as ParamDef<unknown>;
      const groupName = def.group ?? 'General';
      const list = map.get(groupName) ?? [];
      list.push([key, def]);
      map.set(groupName, list);
    }
    return Array.from(map.entries());
  }, [effect]);

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  if (!layer || !effect) {
    return (
      <div className="p-3 font-mono text-xs text-[var(--ink-muted)]">
        Select a layer to edit parameters.
      </div>
    );
  }

  const toggleGroup = (name: string) => {
    setCollapsed((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <div className="divide-y divide-[var(--border-hairline)]">
      {groups.map(([groupName, entries], groupIndex) => {
        const isCollapsed = collapsed[groupName] ?? groupIndex > 1;
        return (
          <section key={`${layer.id}-${groupName}`} className="py-3">
            <button
              type="button"
              onClick={() => toggleGroup(groupName)}
              className="w-full min-h-[36px] flex items-center justify-between text-left font-mono text-[10px] uppercase tracking-widest text-[var(--ink-primary)] hover:opacity-80 transition"
            >
              <span>{groupName}</span>
              <span className="text-[var(--ink-muted)] text-xs">
                {isCollapsed ? '+' : '−'}
              </span>
            </button>

            {!isCollapsed && (
              <div className="pt-3 space-y-4">
                {entries.map(([key, def]) => {
                  if (def.visibleWhen && !def.visibleWhen(layer.params)) {
                    return null;
                  }
                  const value = layer.params[key];

                  if (def.type === 'slider') {
                    const numVal = typeof value === 'number' ? value : def.min;
                    const rawDefault = effect.defaults[key];
                    const defaultVal =
                      typeof rawDefault === 'number' ? rawDefault : undefined;
                    const isModified =
                      defaultVal !== undefined && numVal !== defaultVal;
                    const resetToDefault = () => {
                      if (defaultVal === undefined || !isModified) return;
                      updateLayerParams(layer.id, { [key]: defaultVal }, true);
                    };
                    const displayVal = def.format
                      ? def.format(numVal)
                      : `${numVal}${def.unit ?? ''}`;
                    return (
                      <div
                        key={key}
                        className="space-y-1.5"
                        onDoubleClick={resetToDefault}
                      >
                        <div className="flex justify-between items-baseline text-[11px]">
                          <span
                            className="font-mono uppercase tracking-wider text-[var(--ink-secondary)] select-none"
                            title={
                              isModified
                                ? 'Double-click to reset to default'
                                : undefined
                            }
                          >
                            {def.label}
                          </span>
                          {isModified ? (
                            <button
                              type="button"
                              onClick={resetToDefault}
                              title="Click or double-click to reset to default"
                              aria-label={`Reset ${def.label} to default`}
                              className="inline-flex items-center gap-1.5 px-1.5 py-0.5 -mr-1.5 rounded font-mono text-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_20%,transparent)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                                aria-hidden="true"
                              />
                              <span>{displayVal}</span>
                            </button>
                          ) : (
                            <span className="font-mono text-[var(--ink-primary)]">
                              {displayVal}
                            </span>
                          )}
                        </div>
                        <Slider.Root
                          min={def.min}
                          max={def.max}
                          step={def.step}
                          value={[numVal]}
                          onPointerDown={() => commitHistorySnapshot()}
                          onValueChange={([v]) =>
                            updateLayerParams(layer.id, { [key]: v }, false)
                          }
                          className="relative flex items-center select-none touch-none w-full h-7 cursor-pointer"
                        >
                          <Slider.Track className="bg-[var(--border-hairline)] relative grow rounded-full h-[2px]">
                            <Slider.Range className="absolute bg-[var(--ink-primary)] rounded-full h-full" />
                          </Slider.Track>
                          <Slider.Thumb className="block w-3.5 h-3.5 bg-[var(--ink-primary)] border-2 border-[var(--bg-page)] rounded-full shadow hover:scale-110 transition focus:outline-none focus:ring-2 focus:ring-[var(--accent)]" />
                        </Slider.Root>
                      </div>
                    );
                  }

                  if (def.type === 'segmented') {
                    const strVal = String(value ?? '');
                    return (
                      <div key={key} className="space-y-1.5">
                        <label className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)] block">
                          {def.label}
                        </label>
                        <div
                          className="grid gap-1.5"
                          style={{
                            gridTemplateColumns: `repeat(${Math.min(3, def.options.length)}, minmax(0, 1fr))`,
                          }}
                        >
                          {def.options.map((opt) => {
                            const active = opt.value === strVal;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  updateLayerParams(layer.id, { [key]: opt.value }, true)
                                }
                                className={`min-h-[36px] px-2 py-1.5 rounded-md text-[11px] font-mono border transition ${
                                  active
                                    ? 'bg-[var(--ink-primary)] text-[var(--bg-page)] border-[var(--ink-primary)] font-semibold'
                                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                                }`}
                              >
                                <span>{opt.label}</span>
                                {opt.sublabel && (
                                  <span className="block text-[9px] opacity-75">
                                    {opt.sublabel}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  if (def.type === 'select') {
                    const strVal = String(value ?? '');
                    return (
                      <div key={key} className="space-y-1.5">
                        <label className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)] block">
                          {def.label}
                        </label>
                        <Select.Root
                          value={strVal}
                          onValueChange={(v) =>
                            updateLayerParams(layer.id, { [key]: v }, true)
                          }
                        >
                          <Select.Trigger className="w-full min-h-[38px] flex items-center justify-between rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]">
                            <Select.Value />
                            <Select.Icon className="text-[var(--ink-muted)] text-[10px]">
                              ▾
                            </Select.Icon>
                          </Select.Trigger>
                          <Select.Portal>
                            <Select.Content className="z-50 overflow-hidden rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl">
                              <Select.Viewport className="p-1">
                                {def.options.map((opt) => (
                                  <Select.Item
                                    key={opt.value}
                                    value={opt.value}
                                    className="px-2.5 py-2 rounded text-xs text-[var(--ink-primary)] cursor-pointer outline-none data-[highlighted]:bg-[var(--bg-surface)]"
                                  >
                                    <Select.ItemText>{opt.label}</Select.ItemText>
                                  </Select.Item>
                                ))}
                              </Select.Viewport>
                            </Select.Content>
                          </Select.Portal>
                        </Select.Root>
                      </div>
                    );
                  }

                  if (def.type === 'toggle') {
                    const checked = Boolean(value);
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between py-1 gap-3"
                      >
                        <div>
                          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-primary)]">
                            {def.label}
                          </div>
                          {def.description && (
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              {def.description}
                            </div>
                          )}
                        </div>
                        <Switch.Root
                          checked={checked}
                          onCheckedChange={(v) =>
                            updateLayerParams(layer.id, { [key]: v }, true)
                          }
                          className="w-10 h-6 bg-[var(--border-strong)] rounded-full relative data-[state=checked]:bg-[var(--ink-primary)] transition-colors cursor-pointer shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                        >
                          <Switch.Thumb className="block w-4 h-4 bg-[var(--bg-page)] rounded-full transition-transform translate-x-1 data-[state=checked]:translate-x-5" />
                        </Switch.Root>
                      </div>
                    );
                  }

                  if (def.type === 'color') {
                    const colorVal = String(value ?? '#ffffff');
                    return (
                      <ColorPicker
                        key={key}
                        label={def.label}
                        value={colorVal}
                        swatches={def.swatches}
                        onDragStart={() => commitHistorySnapshot()}
                        onChange={(hex, commit) =>
                          updateLayerParams(layer.id, { [key]: hex }, commit)
                        }
                      />
                    );
                  }

                  if (def.type === 'text') {
                    const textVal = String(value ?? '');
                    const isInlineText =
                      layer.effectId === 'inlineCutout' && key === 'text';
                    const isRebusText =
                      layer.effectId === 'rebus' && key === 'text';
                    const slotCount = isInlineText
                      ? parseTextTokens(textVal).slotCount
                      : 0;

                    return (
                      <div key={key} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)] block">
                            {def.label}
                          </label>
                          {isInlineText && (
                            <span className="font-mono text-[10px] text-[var(--accent)]">
                              {slotCount} slots
                            </span>
                          )}
                        </div>
                        <label className="block">
                          <textarea
                            rows={def.rows ?? 4}
                            value={textVal}
                            placeholder={def.placeholder}
                            onFocus={() => commitHistorySnapshot()}
                            onChange={(e) =>
                              updateLayerParams(layer.id, { [key]: e.target.value }, false)
                            }
                            className="w-full rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-2.5 text-xs font-mono text-[var(--ink-primary)] outline-none focus:border-[var(--accent)] resize-y leading-relaxed"
                          />
                          <ExplodingInput
                            key={`${layer.id}-${key}`}
                            className="z-50"
                            {...EFFECT_TEXT_EXPLODING_PROPS}
                          />
                        </label>
                        {isInlineText && (
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateLayerParams(
                                  layer.id,
                                  { text: autoBracketsPerWord(textVal) },
                                  true,
                                )
                              }
                              className="min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] hover:opacity-90 border border-[var(--border-strong)] text-[11px] font-mono text-[var(--ink-primary)] transition"
                            >
                              Auto [] / Word
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateLayerParams(
                                  layer.id,
                                  { text: clearBrackets(textVal) },
                                  true,
                                )
                              }
                              className="min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] hover:opacity-90 border border-[var(--border-hairline)] text-[11px] font-mono text-[var(--ink-secondary)] transition"
                            >
                              Clear []
                            </button>
                          </div>
                        )}
                        {isRebusText && (
                          <div className="grid grid-cols-3 gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateLayerParams(
                                  layer.id,
                                  { text: autoRebusTokens(textVal) },
                                  true,
                                )
                              }
                              className="min-h-[36px] px-2 py-1.5 rounded-md bg-[var(--bg-surface)] hover:opacity-90 border border-[var(--border-strong)] text-[11px] font-mono text-[var(--ink-primary)] transition"
                            >
                              Auto []
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateLayerParams(
                                  layer.id,
                                  { text: clearRebusTokens(textVal) },
                                  true,
                                )
                              }
                              className="min-h-[36px] px-2 py-1.5 rounded-md bg-[var(--bg-surface)] hover:opacity-90 border border-[var(--border-hairline)] text-[11px] font-mono text-[var(--ink-secondary)] transition"
                            >
                              Clear []
                            </button>
                            <Popover.Root>
                              <Popover.Trigger asChild>
                                <button
                                  type="button"
                                  className="min-h-[36px] px-2 py-1.5 rounded-md bg-[var(--bg-surface)] hover:opacity-90 border border-[var(--border-strong)] text-[11px] font-mono text-[var(--ink-primary)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                                >
                                  Insert Icon
                                </button>
                              </Popover.Trigger>
                              <Popover.Portal>
                                <Popover.Content
                                  sideOffset={6}
                                  align="end"
                                  className="z-50 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl focus:outline-none"
                                >
                                  <div className="w-72 max-h-64 overflow-y-auto grid grid-cols-6 gap-1.5 p-2">
                                    {REBUS_ICONS.map((icon) => (
                                      <button
                                        key={icon.id}
                                        type="button"
                                        title={`${icon.label} [${icon.id}]`}
                                        aria-label={`Insert ${icon.label}`}
                                        onClick={() => {
                                          const needsSpace =
                                            textVal.length > 0 &&
                                            !/\s$/.test(textVal);
                                          const nextText = `${textVal}${needsSpace ? ' ' : ''}[${icon.id}]`;
                                          updateLayerParams(
                                            layer.id,
                                            { text: nextText },
                                            true,
                                          );
                                        }}
                                        className="h-9 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--ink-primary)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                                      >
                                        <svg
                                          viewBox="0 0 256 256"
                                          className="w-6 h-6 fill-current"
                                          aria-hidden="true"
                                        >
                                          <path d={icon.path} />
                                        </svg>
                                      </button>
                                    ))}
                                  </div>
                                </Popover.Content>
                              </Popover.Portal>
                            </Popover.Root>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return null;
                })}

                {layer.effectId === 'inlineCutout' && groupName === 'Cutout Scan' && (
                  <button
                    type="button"
                    onClick={() => {
                      updateLayerParams(layer.id, { manualOverrides: {} }, true);
                      showToast('Reset manually dragged cutouts');
                    }}
                    className="w-full min-h-[38px] py-2 rounded-md bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-mono text-[var(--ink-primary)] hover:opacity-90 transition"
                  >
                    Reset Dragged Cutouts
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
