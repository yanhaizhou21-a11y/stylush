import { useEffect } from 'react';
import { computeContrastRatio } from '../core/brandKit';
import { STUDIO_FONT_OPTIONS, type StudioTypeFont } from '../core/typeSdf';
import {
  deleteBrandKit,
  listSavedBrandKits,
  saveBrandKit,
} from '../presets/brandKitStorage';
import { useStudioStore } from '../state/studioStore';
import { ColorPicker } from './ColorPicker';

export function BrandKitPanel() {
  const brandKit = useStudioStore((s) => s.brandKit);
  const savedBrandKits = useStudioStore((s) => s.savedBrandKits);
  const updateBrandKit = useStudioStore((s) => s.updateBrandKit);
  const setSavedBrandKits = useStudioStore((s) => s.setSavedBrandKits);
  const applyBrandKitToActive = useStudioStore((s) => s.applyBrandKitToActive);
  const setActiveOverlayId = useStudioStore((s) => s.setActiveOverlayId);
  const showToast = useStudioStore((s) => s.showToast);

  useEffect(() => {
    void listSavedBrandKits().then(setSavedBrandKits).catch(() => {});
  }, [setSavedBrandKits]);

  const contrast = computeContrastRatio(
    brandKit.palette.ink,
    brandKit.palette.ground,
  );
  const contrastPass = contrast >= 4.5;

  const handleSaveKit = async () => {
    try {
      const updated = await saveBrandKit(brandKit);
      setSavedBrandKits(updated);
      showToast(`Saved Brand Kit: ${brandKit.name}`);
    } catch {
      showToast('Failed to save Brand Kit locally.');
    }
  };

  const handleDeleteKit = async (id: string) => {
    try {
      const updated = await deleteBrandKit(id);
      setSavedBrandKits(updated);
      showToast('Deleted Brand Kit');
    } catch {
      showToast('Failed to delete Brand Kit.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          Brand Guidelines Kit
        </span>
        <span
          className={`px-2 py-0.5 rounded-full font-mono text-[9px] uppercase border ${
            contrastPass
              ? 'border-[var(--status-live)] text-[var(--status-live)]'
              : 'border-amber-500 text-amber-500'
          }`}
          title="WCAG AA contrast between Ink and Ground"
        >
          AA {contrast.toFixed(1)}:1
        </span>
      </div>

      {/* Primary actions */}
      <div className="grid grid-cols-1 gap-1.5">
        <button
          type="button"
          onClick={() => {
            applyBrandKitToActive();
            showToast(`Applied ${brandKit.name} palette & type`);
          }}
          style={{ background: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
          className="w-full py-2 px-3 rounded-xl font-mono text-[11px] font-semibold hover:opacity-90 transition cursor-pointer"
        >
          Apply Brand Kit to Canvas & Effect
        </button>

        <button
          type="button"
          onClick={() => setActiveOverlayId('brand-guidelines')}
          className="w-full py-2 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[11px] text-[var(--ink-primary)] hover:opacity-85 transition cursor-pointer"
        >
          Preview Brand Guidelines Sheet
        </button>
      </div>

      {/* Identity Fields */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
        <div className="grid grid-cols-[1fr_72px] gap-2">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Brand Name
            </span>
            <input
              type="text"
              value={brandKit.name}
              onChange={(e) => updateBrandKit({ name: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Mark
            </span>
            <input
              type="text"
              maxLength={3}
              value={brandKit.monogram}
              onChange={(e) => updateBrandKit({ monogram: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono text-xs text-center uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
            Tagline
          </span>
          <input
            type="text"
            value={brandKit.tagline}
            onChange={(e) => updateBrandKit({ tagline: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
            Domain / Handle
          </span>
          <input
            type="text"
            value={brandKit.website}
            onChange={(e) => updateBrandKit({ website: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
          />
        </label>
      </div>

      {/* 5 Brand Palette Tokens */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
        <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          Palette Tokens
        </div>
        <ColorPicker
          label="Ground"
          value={brandKit.palette.ground}
          onChange={(hex) =>
            updateBrandKit({ palette: { ...brandKit.palette, ground: hex } })
          }
        />
        <ColorPicker
          label="Surface"
          value={brandKit.palette.surface}
          onChange={(hex) =>
            updateBrandKit({ palette: { ...brandKit.palette, surface: hex } })
          }
        />
        <ColorPicker
          label="Ink"
          value={brandKit.palette.ink}
          onChange={(hex) =>
            updateBrandKit({ palette: { ...brandKit.palette, ink: hex } })
          }
        />
        <ColorPicker
          label="Primary"
          value={brandKit.palette.primary}
          onChange={(hex) =>
            updateBrandKit({ palette: { ...brandKit.palette, primary: hex } })
          }
        />
        <ColorPicker
          label="Accent"
          value={brandKit.palette.accent}
          onChange={(hex) =>
            updateBrandKit({ palette: { ...brandKit.palette, accent: hex } })
          }
        />
      </div>

      {/* Typography Scale Picks */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          Brand Typefaces
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Display
            </span>
            <select
              value={brandKit.typography.displayFont}
              onChange={(e) =>
                updateBrandKit({
                  typography: {
                    ...brandKit.typography,
                    displayFont: e.target.value as StudioTypeFont,
                  },
                })
              }
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)]"
            >
              {STUDIO_FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Body
            </span>
            <select
              value={brandKit.typography.bodyFont}
              onChange={(e) =>
                updateBrandKit({
                  typography: {
                    ...brandKit.typography,
                    bodyFont: e.target.value as StudioTypeFont,
                  },
                })
              }
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)]"
            >
              {STUDIO_FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Save / Load IndexedDB Brand Kits */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Saved Brand Kits
          </span>
          <button
            type="button"
            onClick={() => void handleSaveKit()}
            className="px-2.5 py-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[10px] text-[var(--ink-primary)] hover:opacity-85 cursor-pointer"
          >
            Save Kit
          </button>
        </div>

        {savedBrandKits.length === 0 ? (
          <p className="text-[11px] text-[var(--ink-muted)]">
            Save this brand system locally in IndexedDB to switch identities across posters.
          </p>
        ) : (
          <div className="space-y-1.5">
            {savedBrandKits.map((kit) => (
              <div
                key={kit.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    updateBrandKit(kit);
                    showToast(`Loaded ${kit.name}`);
                  }}
                  className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[var(--border-strong)] shrink-0"
                    style={{ backgroundColor: kit.palette.primary }}
                  />
                  <span className="font-mono text-xs text-[var(--ink-primary)] truncate">
                    {kit.name}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteKit(kit.id)}
                  aria-label={`Delete ${kit.name}`}
                  className="font-mono text-[10px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] px-1 cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
