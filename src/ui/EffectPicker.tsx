import { useEffect, useMemo, useRef, useState } from 'react';
import { getEffectPreviewUrl } from '../catalog/previewGenerator';
import type { EffectCategory } from '../core/types';
import { listEffects } from '../effects';

interface EffectPickerProps {
  onSelect: (effectId: string) => void;
  initialCategory?: EffectCategory;
}

const CATEGORIES: ReadonlyArray<{ id: EffectCategory; label: string }> = [
  { id: 'pixel', label: 'Pixel' },
  { id: 'type', label: 'Type' },
  { id: 'color', label: 'Color' },
  { id: 'distort', label: 'Distort' },
  { id: 'overlay', label: 'Overlay' },
];

export function EffectPicker({ onSelect, initialCategory }: EffectPickerProps) {
  const [open, setOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<EffectCategory | null>(
    initialCategory ?? 'pixel',
  );
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const grouped = useMemo(() => {
    const all = listEffects();
    return CATEGORIES.map((cat) => ({
      ...cat,
      items: all.filter((eff) => eff.category === cat.id),
    }));
  }, []);

  useEffect(() => {
    if (!open) return;

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !expandedCategory) return;
    const group = grouped.find((g) => g.id === expandedCategory);
    if (!group) return;

    let cancelled = false;
    for (const eff of group.items) {
      if (previews[eff.id]) continue;
      void getEffectPreviewUrl(eff.id).then((url) => {
        if (cancelled || !url) return;
        setPreviews((prev) => (prev[eff.id] ? prev : { ...prev, [eff.id]: url }));
      });
    }

    return () => {
      cancelled = true;
    };
  }, [open, expandedCategory, grouped, previews]);

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setExpandedCategory(initialCategory ?? 'pixel');
      }
      return next;
    });
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={open}
        className="min-h-[30px] px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] transition"
      >
        + ADD EFFECT
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Add effect"
          className="fixed inset-x-3 top-16 max-h-[75vh] lg:inset-x-auto lg:right-[262px] lg:top-16 lg:w-[320px] lg:max-h-[calc(100vh-5rem)] z-50 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-3 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between shrink-0">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
              ADD EFFECT
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close effect picker"
              className="w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition"
            >
              ✕
            </button>
          </div>

          <div className="overflow-y-auto p-2 space-y-1.5">
            {grouped.map((cat) => {
              const isExpanded = expandedCategory === cat.id;
              return (
                <div
                  key={cat.id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedCategory((prev) => (prev === cat.id ? null : cat.id))
                    }
                    className="w-full min-h-[36px] px-2.5 py-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] transition"
                  >
                    <span>
                      {cat.label}{' '}
                      <span className="text-[var(--ink-muted)]">({cat.items.length})</span>
                    </span>
                    <span className="text-[var(--ink-muted)] text-[10px]">
                      {isExpanded ? '▾' : '▸'}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="grid grid-cols-2 gap-2 p-2 pt-1.5 border-t border-[var(--border-hairline)] bg-[var(--bg-page)]">
                      {cat.items.map((eff) => {
                        const previewUrl = previews[eff.id];
                        return (
                          <button
                            key={eff.id}
                            type="button"
                            onClick={() => {
                              onSelect(eff.id);
                              setOpen(false);
                            }}
                            className="group flex flex-col overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--ink-primary)] transition text-left"
                          >
                            <div className="w-full aspect-[4/3] bg-[var(--bg-page)] overflow-hidden relative">
                              {previewUrl ? (
                                <img
                                  src={previewUrl}
                                  alt={eff.name}
                                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                                />
                              ) : (
                                <div className="w-full h-full animate-pulse bg-[var(--bg-surface)]" />
                              )}
                            </div>
                            <div className="px-2 py-1.5 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                              <span className="block truncate font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)]">
                                {eff.name}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
