import * as Select from '@radix-ui/react-select';
import * as Slider from '@radix-ui/react-slider';
import * as Switch from '@radix-ui/react-switch';
import * as Tabs from '@radix-ui/react-tabs';
import { useMemo } from 'react';
import type { ParamDef } from '../core/types';
import { getEffectById } from '../effects';
import {
  autoBracketsPerWord,
  clearBrackets,
  parseTextTokens,
} from '../effects/inlineCutout';
import { useStudioStore } from '../state/studioStore';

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

  if (!layer || !effect) {
    return (
      <div className="p-4 text-xs text-zinc-500">Select a layer to edit parameters.</div>
    );
  }

  const defaultTab = groups[0]?.[0] ?? 'General';

  return (
    <Tabs.Root key={layer.id} defaultValue={defaultTab} className="flex flex-col flex-1 min-h-0">
      {groups.length > 1 && (
        <Tabs.List className="grid grid-cols-3 border-b border-studio-border bg-studio-surface/60 p-1.5 gap-1 shrink-0">
          {groups.map(([groupName]) => (
            <Tabs.Trigger
              key={groupName}
              value={groupName}
              className="px-2 py-1.5 rounded-md text-xs font-semibold transition text-zinc-400 hover:text-zinc-200 data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 data-[state=active]:shadow-sm truncate"
            >
              {groupName}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {groups.map(([groupName, entries]) => (
          <Tabs.Content key={groupName} value={groupName} className="space-y-4 outline-none">
            {entries.map(([key, def]) => {
              if (def.visibleWhen && !def.visibleWhen(layer.params)) {
                return null;
              }
              const value = layer.params[key];

              if (def.type === 'slider') {
                const numVal = typeof value === 'number' ? value : def.min;
                const displayVal = def.format
                  ? def.format(numVal)
                  : `${numVal}${def.unit ?? ''}`;
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-300">{def.label}</span>
                      <span className="font-mono text-zinc-400">{displayVal}</span>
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
                      className="relative flex items-center select-none touch-none w-full h-4 cursor-pointer"
                    >
                      <Slider.Track className="bg-zinc-800 relative grow rounded-full h-1">
                        <Slider.Range className="absolute bg-sky-400 rounded-full h-full" />
                      </Slider.Track>
                      <Slider.Thumb className="block w-3.5 h-3.5 bg-zinc-100 border-2 border-zinc-950 rounded-full shadow ring-1 ring-zinc-600 hover:bg-sky-400 hover:scale-110 transition focus:outline-none focus:ring-2 focus:ring-sky-400" />
                    </Slider.Root>
                  </div>
                );
              }

              if (def.type === 'segmented') {
                const strVal = String(value ?? '');
                return (
                  <div key={key} className="space-y-1.5">
                    <label className="text-xs text-zinc-400 block">{def.label}</label>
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
                            className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition ${
                              active
                                ? 'border-sky-500/60 bg-sky-500/10 text-sky-200'
                                : 'border-studio-border bg-studio-surface text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {opt.sublabel && (
                              <span className="block text-[9px] font-mono text-zinc-400">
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
                    <label className="text-xs text-zinc-400 block">{def.label}</label>
                    <Select.Root
                      value={strVal}
                      onValueChange={(v) => updateLayerParams(layer.id, { [key]: v }, true)}
                    >
                      <Select.Trigger className="w-full flex items-center justify-between rounded-lg bg-studio-surface border border-studio-border px-2.5 py-2 text-xs text-zinc-200 outline-none focus:border-sky-500">
                        <Select.Value />
                        <Select.Icon className="text-zinc-500 text-[10px]">▾</Select.Icon>
                      </Select.Trigger>
                      <Select.Portal>
                        <Select.Content className="z-50 overflow-hidden rounded-lg bg-zinc-900 border border-zinc-700 shadow-xl">
                          <Select.Viewport className="p-1">
                            {def.options.map((opt) => (
                              <Select.Item
                                key={opt.value}
                                value={opt.value}
                                className="px-2.5 py-1.5 rounded text-xs text-zinc-200 cursor-pointer outline-none data-[highlighted]:bg-zinc-800 data-[highlighted]:text-sky-300"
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
                      <div className="text-xs font-medium text-zinc-200">{def.label}</div>
                      {def.description && (
                        <div className="text-[10px] text-zinc-500">{def.description}</div>
                      )}
                    </div>
                    <Switch.Root
                      checked={checked}
                      onCheckedChange={(v) =>
                        updateLayerParams(layer.id, { [key]: v }, true)
                      }
                      className="w-9 h-5 bg-zinc-700 rounded-full relative data-[state=checked]:bg-sky-400 transition-colors cursor-pointer shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <Switch.Thumb className="block w-4 h-4 bg-white rounded-full transition-transform translate-x-0.5 data-[state=checked]:translate-x-[18px]" />
                    </Switch.Root>
                  </div>
                );
              }

              if (def.type === 'color') {
                const colorVal = String(value ?? '#ffffff');
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-400">{def.label}</span>
                      <span className="font-mono text-[11px] text-zinc-300">
                        {colorVal}
                      </span>
                    </div>
                    {def.swatches && (
                      <div className="flex items-center gap-2 flex-wrap">
                        {def.swatches.map((sw) => {
                          const active = sw.value === colorVal;
                          return (
                            <button
                              key={sw.value}
                              type="button"
                              title={sw.label}
                              onClick={() =>
                                updateLayerParams(layer.id, { [key]: sw.value }, true)
                              }
                              className={`px-2.5 py-1.5 rounded-md border text-[10px] font-mono font-semibold transition ${
                                active
                                  ? 'ring-2 ring-sky-400 border-sky-400'
                                  : 'border-zinc-600'
                              }`}
                              style={{
                                backgroundColor: sw.value,
                                color: sw.value === '#09090b' ? '#f4f4f5' : '#18181b',
                              }}
                            >
                              {sw.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              if (def.type === 'text') {
                const textVal = String(value ?? '');
                const isInlineText = layer.effectId === 'inlineCutout' && key === 'text';
                const slotCount = isInlineText ? parseTextTokens(textVal).slotCount : 0;

                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-zinc-400 block">{def.label}</label>
                      {isInlineText && (
                        <span className="font-mono text-[10px] text-sky-400">
                          {slotCount} slots
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={def.rows ?? 4}
                      value={textVal}
                      placeholder={def.placeholder}
                      onFocus={() => commitHistorySnapshot()}
                      onChange={(e) =>
                        updateLayerParams(layer.id, { [key]: e.target.value }, false)
                      }
                      className="w-full rounded-lg bg-studio-surface border border-studio-border p-2.5 text-xs font-mono text-zinc-200 outline-none focus:border-sky-500 resize-y leading-relaxed"
                    />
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
                          className="px-2.5 py-1.5 rounded-md bg-studio-surface hover:bg-zinc-800 border border-studio-border hover:border-sky-500/50 text-[11px] font-medium text-zinc-200 transition"
                        >
                          Auto [] Per Word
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
                          className="px-2.5 py-1.5 rounded-md bg-studio-surface hover:bg-zinc-800 border border-studio-border text-[11px] font-medium text-zinc-400 hover:text-zinc-200 transition"
                        >
                          Clear []
                        </button>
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
                className="w-full py-2 rounded-md bg-studio-surface hover:bg-zinc-800 border border-studio-border text-xs font-medium text-zinc-300 transition"
              >
                Reset Manually Dragged Cutouts
              </button>
            )}
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}
