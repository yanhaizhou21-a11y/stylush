import { useEffect, useState } from 'react';
import type { StudioPreset } from '../core/types';
import { getEffectById } from '../effects';
import {
  deleteSavedPreset,
  listSavedPresets,
  saveNamedPreset,
} from '../presets/storage';
import { useStudioStore } from '../state/studioStore';

interface PresetPanelProps {
  onLoadDemo: (demo: 'botanical' | 'crosswalk') => void;
}

export function PresetPanel({ onLoadDemo }: PresetPanelProps) {
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const applyEffectPreset = useStudioStore((s) => s.applyEffectPreset);
  const replaceLayers = useStudioStore((s) => s.replaceLayers);
  const showToast = useStudioStore((s) => s.showToast);

  const [savedPresets, setSavedPresets] = useState<StudioPreset[]>([]);
  const [presetName, setPresetName] = useState('');

  useEffect(() => {
    void listSavedPresets().then(setSavedPresets);
  }, []);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
  const effect = selectedLayer ? getEffectById(selectedLayer.effectId) : undefined;
  const presets = effect?.presets ?? [];

  const handleSave = async () => {
    const updated = await saveNamedPreset(presetName, layers);
    setSavedPresets(updated);
    setPresetName('');
    showToast('Saved preset to IndexedDB');
  };

  const handleDelete = async (id: string) => {
    const updated = await deleteSavedPreset(id);
    setSavedPresets(updated);
    showToast('Deleted saved preset');
  };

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

      {/* IndexedDB Saved Presets */}
      <div className="space-y-1.5 pt-1 border-t border-studio-border/60">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSave();
            }}
            placeholder="Save stack preset..."
            className="flex-1 min-w-0 rounded-md bg-studio-surface border border-studio-border px-2 py-1 text-[11px] text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={() => void handleSave()}
            className="px-2.5 py-1 rounded-md bg-studio-surface hover:bg-zinc-800 border border-studio-border hover:border-sky-500/50 text-[11px] font-medium text-zinc-200 transition shrink-0"
          >
            Save
          </button>
        </div>

        {savedPresets.length > 0 && (
          <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
            {savedPresets.map((sp) => (
              <div
                key={sp.id}
                className="inline-flex items-center gap-1 rounded bg-studio-surface border border-studio-border px-2 py-0.5 text-[10px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    replaceLayers(sp.layers, true);
                    showToast(`Loaded "${sp.name}"`);
                  }}
                  className="text-zinc-200 hover:text-sky-300 font-medium truncate max-w-[110px]"
                >
                  {sp.name}
                </button>
                <button
                  type="button"
                  title="Delete preset"
                  onClick={() => void handleDelete(sp.id)}
                  className="text-zinc-500 hover:text-rose-400"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
