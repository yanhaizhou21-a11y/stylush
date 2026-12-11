import * as Popover from '@radix-ui/react-popover';
import * as Switch from '@radix-ui/react-switch';
import { OVERLAY_TEMPLATE_CATALOG } from '../core/overlayTemplates';
import { useStudioStore } from '../state/studioStore';

export function OverlayDock() {
  const activeOverlayId = useStudioStore((s) => s.activeOverlayId);
  const overlayVisible = useStudioStore((s) => s.overlayVisible);
  const allCardsOpen = useStudioStore((s) => s.allCardsOpen);
  const setActiveOverlayId = useStudioStore((s) => s.setActiveOverlayId);
  const setOverlayVisible = useStudioStore((s) => s.setOverlayVisible);
  const setAllCardsOpen = useStudioStore((s) => s.setAllCardsOpen);

  const activeMeta =
    OVERLAY_TEMPLATE_CATALOG.find((t) => t.id === activeOverlayId) ??
    OVERLAY_TEMPLATE_CATALOG[0];

  return (
    <div className="pointer-events-auto inline-flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-md">
      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="min-h-[32px] px-3 rounded-full bg-[var(--bg-surface)] hover:opacity-85 font-mono text-[11px] text-[var(--ink-primary)] flex items-center gap-2 transition cursor-pointer"
          >
            <span className="truncate max-w-[140px]">{activeMeta.label}</span>
            <span className="text-[10px] text-[var(--ink-muted)]" aria-hidden="true">
              ▾
            </span>
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            sideOffset={8}
            className="z-50 w-64 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl p-1.5 space-y-0.5"
          >
            <div className="px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest text-[var(--ink-muted)]">
              Pick a card
            </div>
            {OVERLAY_TEMPLATE_CATALOG.map((tpl) => {
              const selected = tpl.id === activeOverlayId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setActiveOverlayId(tpl.id)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-xl font-mono text-[11px] transition cursor-pointer ${
                    selected
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] font-semibold'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <button
        type="button"
        onClick={() => setAllCardsOpen(!allCardsOpen)}
        aria-pressed={allCardsOpen}
        className={`min-h-[32px] px-3 rounded-full font-mono text-[11px] transition cursor-pointer ${
          allCardsOpen
            ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] font-semibold'
            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
        }`}
      >
        All cards
      </button>

      <div className="h-4 w-px bg-[var(--border-hairline)] mx-0.5" aria-hidden="true" />

      <label className="flex items-center gap-1.5 px-2 cursor-pointer">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
          UI
        </span>
        <Switch.Root
          checked={overlayVisible && activeOverlayId !== 'off'}
          onCheckedChange={(checked) => {
            if (checked && activeOverlayId === 'off') {
              setActiveOverlayId('brand-guidelines');
            } else {
              setOverlayVisible(checked);
            }
          }}
          className="w-8 h-5 rounded-full bg-[var(--border-strong)] relative data-[state=checked]:bg-[var(--status-live)] transition-colors cursor-pointer"
        >
          <Switch.Thumb className="block w-3.5 h-3.5 rounded-full bg-white transition-transform translate-x-0.5 data-[state=checked]:translate-x-4" />
        </Switch.Root>
      </label>
    </div>
  );
}
