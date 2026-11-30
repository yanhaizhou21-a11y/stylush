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
    <div className="p-3 border-b border-studio-border space-y-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
          Layers ({layers.length})
        </span>
        <div className="flex items-center gap-1">
          {effects.map((eff) => (
            <button
              key={eff.id}
              type="button"
              onClick={() => addLayer(eff.id)}
              className="px-2 py-1 rounded bg-studio-surface hover:bg-zinc-800 border border-studio-border hover:border-sky-500/50 text-[10px] font-medium text-zinc-200 transition"
            >
              + {eff.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
        {layers.map((layer, index) => {
          const isSelected = layer.id === selectedLayer?.id;
          return (
            <div
              key={layer.id}
              onClick={() => selectLayer(layer.id)}
              className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border text-xs cursor-pointer transition ${
                isSelected
                  ? 'bg-sky-500/10 border-sky-500/50 text-zinc-100'
                  : 'bg-studio-surface/70 border-studio-border text-zinc-400 hover:text-zinc-200'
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
                  className={`w-4 h-4 rounded flex items-center justify-center text-[10px] border ${
                    layer.visible
                      ? 'border-sky-500/60 text-sky-300 bg-sky-500/15'
                      : 'border-zinc-700 text-zinc-600'
                  }`}
                >
                  {layer.visible ? '●' : '○'}
                </button>
                <span className="truncate font-medium">{layer.name}</span>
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
                  className="px-1 text-[10px] text-zinc-500 hover:text-zinc-200 disabled:opacity-30"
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
                  className="px-1 text-[10px] text-zinc-500 hover:text-zinc-200 disabled:opacity-30"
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
                  className="px-1 text-[10px] text-zinc-500 hover:text-rose-400 disabled:opacity-30"
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {selectedLayer && (
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          <Select.Root
            value={selectedLayer.blendMode}
            onValueChange={(v) => setLayerBlendMode(selectedLayer.id, v as BlendMode)}
          >
            <Select.Trigger className="flex items-center justify-between px-2 py-1 rounded bg-studio-surface border border-studio-border text-[11px] text-zinc-200 outline-none focus:border-sky-500">
              <Select.Value />
              <Select.Icon className="text-zinc-500 text-[9px]">▾</Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="z-50 overflow-hidden rounded-lg bg-zinc-900 border border-zinc-700 shadow-xl">
                <Select.Viewport className="p-1">
                  {(['normal', 'multiply', 'screen', 'overlay'] as const).map((m) => (
                    <Select.Item
                      key={m}
                      value={m}
                      className="px-2 py-1 rounded text-xs text-zinc-200 cursor-pointer outline-none data-[highlighted]:bg-zinc-800 data-[highlighted]:text-sky-300 capitalize"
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
            <Select.Trigger className="flex items-center justify-between px-2 py-1 rounded bg-studio-surface border border-studio-border text-[11px] text-zinc-200 outline-none focus:border-sky-500">
              <Select.Value />
              <Select.Icon className="text-zinc-500 text-[9px]">▾</Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="z-50 overflow-hidden rounded-lg bg-zinc-900 border border-zinc-700 shadow-xl">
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
                      className="px-2 py-1 rounded text-xs text-zinc-200 cursor-pointer outline-none data-[highlighted]:bg-zinc-800 data-[highlighted]:text-sky-300"
                    >
                      <Select.ItemText>{opt.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>

          <div className="flex flex-col justify-center px-2 py-1 rounded bg-studio-surface border border-studio-border">
            <div className="flex justify-between text-[10px] font-mono text-zinc-400 mb-1">
              <span>OP</span>
              <span>{Math.round(selectedLayer.opacity * 100)}%</span>
            </div>
            <Slider.Root
              min={0}
              max={100}
              step={1}
              value={[Math.round(selectedLayer.opacity * 100)]}
              onPointerDown={() => commitHistorySnapshot()}
              onValueChange={([v]) => setLayerOpacity(selectedLayer.id, v / 100, false)}
              className="relative flex items-center select-none touch-none w-full h-3 cursor-pointer"
            >
              <Slider.Track className="bg-zinc-700 relative grow rounded-full h-1">
                <Slider.Range className="absolute bg-sky-400 rounded-full h-full" />
              </Slider.Track>
              <Slider.Thumb className="block w-3 h-3 bg-zinc-100 border border-zinc-950 rounded-full shadow focus:outline-none focus:ring-2 focus:ring-sky-400" />
            </Slider.Root>
          </div>
        </div>
      )}
    </div>
  );
}
