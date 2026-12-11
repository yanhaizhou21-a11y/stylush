import { type LeftRailTab, useStudioStore } from '../state/studioStore';

const RAIL_TABS: ReadonlyArray<{
  id: LeftRailTab;
  label: string;
  glyph: string;
}> = [
  { id: 'looks', label: 'Looks', glyph: '◐' },
  { id: 'templates', label: 'Templates', glyph: '▣' },
  { id: 'colours', label: 'Colours', glyph: '◉' },
  { id: 'brand', label: 'Brand', glyph: 'Aa' },
  { id: 'layers', label: 'Layers', glyph: '☰' },
];

export function LeftRailTabs() {
  const leftRailTab = useStudioStore((s) => s.leftRailTab);
  const leftPanelOpen = useStudioStore((s) => s.leftPanelOpen);
  const setLeftRailTab = useStudioStore((s) => s.setLeftRailTab);
  const toggleLeftPanel = useStudioStore((s) => s.toggleLeftPanel);

  return (
    <nav
      aria-label="Studio panel tabs"
      className="w-[54px] shrink-0 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] shadow-[var(--card-shadow)] p-1.5 flex flex-col items-center justify-between gap-2"
    >
      <div className="flex flex-col gap-1.5 w-full">
        {RAIL_TABS.map((tab) => {
          const active = leftPanelOpen && leftRailTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (active) toggleLeftPanel();
                else setLeftRailTab(tab.id);
              }}
              aria-pressed={active}
              title={tab.label}
              className={`w-full py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                active
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-strong)] font-semibold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] border border-transparent'
              }`}
            >
              <span className="text-xs leading-none" aria-hidden="true">
                {tab.glyph}
              </span>
              <span className="font-mono text-[9px] tracking-tight leading-none mt-1">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={toggleLeftPanel}
        title={leftPanelOpen ? 'Collapse drawer' : 'Expand drawer'}
        aria-label={leftPanelOpen ? 'Collapse drawer' : 'Expand drawer'}
        className="w-full py-2 rounded-xl font-mono text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
      >
        {leftPanelOpen ? '‹' : '›'}
      </button>
    </nav>
  );
}
