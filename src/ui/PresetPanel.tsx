import { useEffect, useState } from 'react';
import type { StudioPreset } from '../core/types';
import { getEffectById } from '../effects';
import {
  deleteSavedPreset,
  listSavedPresets,
  saveNamedPreset,
} from '../presets/storage';
import { useStudioStore } from '../state/studioStore';

export function PresetPanel() {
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
    <div className="space-y-3">
      <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
        PRESETS
      </div>

      {presets.length > 0 && selectedLayer && (
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                applyEffectPreset(selectedLayer.id, preset.id);
                showToast(`Applied "${preset.label}"`);
              }}
              className="min-h-[44px] px-2.5 py-2 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-left transition"
            >
              <div className="text-[11px] font-semibold text-[var(--ink-primary)] truncate">
                {preset.label}
              </div>
              <div className="font-mono text-[9px] text-[var(--ink-muted)] truncate">
                {preset.subtitle}
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSave();
            }}
            placeholder="Save stack preset..."
            className="flex-1 min-w-0 min-h-[36px] rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-2.5 py-1 text-xs font-mono text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={() => void handleSave()}
            className="min-h-[36px] px-3 py-1 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] font-mono text-[10px] font-semibold uppercase tracking-wider hover:opacity-90 transition shrink-0"
          >
            Save
          </button>
        </div>

        {savedPresets.length > 0 && (
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {savedPresets.map((sp) => (
              <div
                key={sp.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] px-2.5 py-1 text-[10px] font-mono"
              >
                <button
                  type="button"
                  onClick={() => {
                    replaceLayers(sp.layers, true);
                    showToast(`Loaded "${sp.name}"`);
                  }}
                  className="text-[var(--ink-primary)] hover:text-[var(--accent)] font-medium truncate max-w-[120px]"
                >
                  {sp.name}
                </button>
                <button
                  type="button"
                  title="Delete preset"
                  onClick={() => void handleDelete(sp.id)}
                  className="text-[var(--ink-muted)] hover:text-rose-500"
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
