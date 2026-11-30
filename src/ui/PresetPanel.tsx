import { getEffectById } from '../effects';
import { useStudioStore } from '../state/studioStore';

interface PresetPanelProps {
  onLoadDemo: (demo: 'botanical' | 'crosswalk') => void;
  savedPresetsSlot?: React.ReactNode;
}

export function PresetPanel({ onLoadDemo, savedPresetsSlot }: PresetPanelProps) {
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const applyEffectPreset = useStudioStore((s) => s.applyEffectPreset);
  const showToast = useStudioStore((s) => s.showToast);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
  const effect = selectedLayer ? getEffectById(selectedLayer.effectId) : undefined;
  const presets = effect?.presets ?? [];

  return (
    <div className="p-3 border-b border-studio-border space-y-3 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
          Presets
        </span>
        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => onLoadDemo('botanical')}
            className="text-sky-400 hover:text-sky-300 font-medium transition"
          >
            Flower Demo
          </button>
          <span className="text-zinc-700">·</span>
          <button
            type="button"
            onClick={() => onLoadDemo('crosswalk')}
            className="text-sky-400 hover:text-sky-300 font-medium transition"
          >
            Crosswalk Demo
          </button>
        </div>
      </div>

      {presets.length > 0 && selectedLayer && (
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                applyEffectPreset(selectedLayer.id, preset.id);
                showToast(`Applied "${preset.label}" preset`);
              }}
              className="px-2.5 py-2 rounded-lg bg-studio-surface hover:bg-zinc-800 border border-studio-border hover:border-sky-500/50 text-left transition"
            >
              <div className="text-xs font-semibold text-zinc-100 truncate">
                {preset.label}
              </div>
              <div className="text-[10px] text-zinc-400 truncate">{preset.subtitle}</div>
            </button>
          ))}
        </div>
      )}

      {savedPresetsSlot}
    </div>
  );
}
