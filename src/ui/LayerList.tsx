import * as Select from '@radix-ui/react-select';
import * as Slider from '@radix-ui/react-slider';
import type { BlendMode, EffectScope } from '../core/types';
import { listEffects } from '../effects';
import { useStudioStore } from '../state/studioStore';

export function LayerList() {
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const selectLayer = useStudioStore((s) => s.selectLayer);
  const addLayer = useStudioStore((s) => s.addLayer);
  const removeLayer = useStudioStore((s) => s.removeLayer);
  const moveLayer = useStudioStore((s) => s.moveLayer);
  const toggleLayerVisibility = useStudioStore((s) => s.toggleLayerVisibility);
  const setLayerOpacity = useStudioStore((s) => s.setLayerOpacity);
  const setLayerBlendMode = useStudioStore((s) => s.setLayerBlendMode);
  const setLayerScope = useStudioStore((s) => s.setLayerScope);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);

  const effects = listEffects();
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          LAYERS ({layers.length})
        </span>
        <div className="flex items-center gap-1">
          {effects.map((eff) => (
            <button
              key={eff.id}
              type="button"
              onClick={() => addLayer(eff.id)}
              className="min-h-[30px] px-2 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-[10px] text-[var(--ink-primary)] hover:opacity-80 transition"
            >
              + {eff.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
        {layers.map((layer, index) => {
          const isSelected = layer.id === selectedLayer?.id;
          return (
            <div
              key={layer.id}
              onClick={() => selectLayer(layer.id)}
              className={`min-h-[38px] flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition ${
                isSelected
                  ? 'bg-[var(--bg-elevated)] border-[var(--ink-primary)] text-[var(--ink-primary)] font-medium'
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  title={layer.visible ? 'Hide layer' : 'Show layer'}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLayerVisibility(layer.id);
                  }}
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] border ${
                    layer.visible
                      ? 'border-[var(--ink-primary)] text-[var(--ink-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--ink-muted)]'
                  }`}
                >
                  {layer.visible ? '●' : '○'}
                </button>
                <span className="truncate font-mono text-[11px]">{layer.name}</span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Move down"
                  disabled={index === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveLayer(index, index - 1);
                  }}
                  className="px-1.5 py-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  title="Move up"
                  disabled={index === layers.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveLayer(index, index + 1);
                  }}
                  className="px-1.5 py-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  title="Remove layer"
                  disabled={layers.length <= 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeLayer(layer.id);
                  }}
                  className="px-1.5 py-1 text-[11px] text-[var(--ink-muted)] hover:text-rose-500 disabled:opacity-30"
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {selectedLayer && (
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <Select.Root
            value={selectedLayer.blendMode}
            onValueChange={(v) => setLayerBlendMode(selectedLayer.id, v as BlendMode)}
          >
            <Select.Trigger className="min-h-[34px] flex items-center justify-between px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-mono text-[10px] uppercase text-[var(--ink-primary)] outline-none">
              <Select.Value />
              <Select.Icon className="text-[var(--ink-muted)] text-[9px]">▾</Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="z-50 overflow-hidden rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl">
                <Select.Viewport className="p-1">
                  {(['normal', 'multiply', 'screen', 'overlay'] as const).map((m) => (
                    <Select.Item
                      key={m}
                      value={m}
                      className="px-2 py-1.5 rounded text-xs font-mono uppercase text-[var(--ink-primary)] cursor-pointer outline-none data-[highlighted]:bg-[var(--bg-surface)]"
                    >
                      <Select.ItemText>{m}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>

          <Select.Root
            value={selectedLayer.scope}
            onValueChange={(v) => setLayerScope(selectedLayer.id, v as EffectScope)}
          >
            <Select.Trigger className="min-h-[34px] flex items-center justify-between px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-mono text-[10px] uppercase text-[var(--ink-primary)] outline-none">
              <Select.Value />
              <Select.Icon className="text-[var(--ink-muted)] text-[9px]">▾</Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="z-50 overflow-hidden rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl">
                <Select.Viewport className="p-1">
                  {(
                    [
                      { value: 'whole', label: 'Whole' },
                      { value: 'subject', label: 'Subject' },
                      { value: 'background', label: 'Backdrop' },
                      { value: 'per-cell', label: 'Per-Cell' },
                    ] as const
                  ).map((opt) => (
                    <Select.Item
                      key={opt.value}
                      value={opt.value}
                      className="px-2 py-1.5 rounded text-xs font-mono uppercase text-[var(--ink-primary)] cursor-pointer outline-none data-[highlighted]:bg-[var(--bg-surface)]"
                    >
                      <Select.ItemText>{opt.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>

          <div className="col-span-2 flex flex-col justify-center px-2.5 py-2 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <div className="flex justify-between font-mono text-[10px] text-[var(--ink-secondary)] mb-1.5">
              <span>OPACITY</span>
              <span>{Math.round(selectedLayer.opacity * 100)}%</span>
            </div>
            <Slider.Root
              min={0}
              max={100}
              step={1}
              value={[Math.round(selectedLayer.opacity * 100)]}
              onPointerDown={() => commitHistorySnapshot()}
              onValueChange={([v]) => setLayerOpacity(selectedLayer.id, v / 100, false)}
              className="relative flex items-center select-none touch-none w-full h-4 cursor-pointer"
            >
              <Slider.Track className="bg-[var(--border-hairline)] relative grow rounded-full h-[2px]">
                <Slider.Range className="absolute bg-[var(--ink-primary)] rounded-full h-full" />
              </Slider.Track>
              <Slider.Thumb className="block w-3 h-3 bg-[var(--ink-primary)] border border-[var(--bg-page)] rounded-full shadow focus:outline-none focus:ring-2 focus:ring-[var(--accent)]" />
            </Slider.Root>
          </div>
        </div>
      )}
    </div>
  );
}
