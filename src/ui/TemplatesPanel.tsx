import { OVERLAY_TEMPLATE_CATALOG } from '../core/overlayTemplates';
import { useStudioStore } from '../state/studioStore';

export function TemplatesPanel() {
  const activeOverlayId = useStudioStore((s) => s.activeOverlayId);
  const favoriteTemplates = useStudioStore((s) => s.favoriteTemplates);
  const overlayCopy = useStudioStore((s) => s.overlayCopy);
  const setActiveOverlayId = useStudioStore((s) => s.setActiveOverlayId);
  const setAllCardsOpen = useStudioStore((s) => s.setAllCardsOpen);
  const toggleFavoriteTemplate = useStudioStore((s) => s.toggleFavoriteTemplate);
  const updateOverlayCopy = useStudioStore((s) => s.updateOverlayCopy);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          Overlay Templates
        </span>
        <button
          type="button"
          onClick={() => setAllCardsOpen(true)}
          className="px-2.5 py-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[10px] text-[var(--ink-primary)] hover:opacity-85 transition cursor-pointer"
        >
          All cards
        </button>
      </div>

      <div className="space-y-1.5">
        {OVERLAY_TEMPLATE_CATALOG.map((tpl) => {
          const active = activeOverlayId === tpl.id;
          const isFav = favoriteTemplates.includes(tpl.id);
          return (
            <div
              key={tpl.id}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                active
                  ? 'border-[var(--ink-primary)] bg-[var(--bg-surface)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-panel)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveOverlayId(tpl.id)}
                className="flex-1 text-left min-w-0 cursor-pointer"
              >
                <div className="font-mono text-xs font-semibold text-[var(--ink-primary)] truncate">
                  {tpl.label}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] truncate">
                  {tpl.summary}
                </div>
              </button>

              {tpl.id !== 'off' && (
                <button
                  type="button"
                  onClick={() => toggleFavoriteTemplate(tpl.id)}
                  aria-label={isFav ? `Unfavorite ${tpl.label}` : `Favorite ${tpl.label}`}
                  className={`px-1.5 py-1 rounded text-xs cursor-pointer transition ${
                    isFav
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {isFav ? '★' : '☆'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {activeOverlayId !== 'off' && (
        <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Live Card Copy
          </div>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Eyebrow / Index
            </span>
            <input
              type="text"
              value={overlayCopy.eyebrow}
              onChange={(e) => updateOverlayCopy({ eyebrow: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Headline
            </span>
            <textarea
              rows={2}
              value={overlayCopy.headline}
              onChange={(e) => updateOverlayCopy({ headline: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none resize-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Subcopy
            </span>
            <textarea
              rows={2}
              value={overlayCopy.subcopy}
              onChange={(e) => updateOverlayCopy({ subcopy: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none resize-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Footer
              </span>
              <input
                type="text"
                value={overlayCopy.footer}
                onChange={(e) => updateOverlayCopy({ footer: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Button Label
              </span>
              <input
                type="text"
                value={overlayCopy.ctaLabel}
                onChange={(e) => updateOverlayCopy({ ctaLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
