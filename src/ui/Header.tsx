import * as Select from '@radix-ui/react-select';
import { useRef, useState } from 'react';
import { useStudioStore } from '../state/studioStore';

export type ExportScale = 1 | 2 | 4;

interface HeaderProps {
  onUploadFile: (file: File) => void;
  onExportPng: (scale: ExportScale) => Promise<void>;
  onShareUrl?: () => void;
}

export function Header({ onUploadFile, onExportPng, onShareUrl }: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [exportScale, setExportScale] = useState<ExportScale>(1);
  const [isExporting, setIsExporting] = useState(false);

  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const layers = useStudioStore((s) => s.layers);
  const pastCount = useStudioStore((s) => s.past.length);
  const futureCount = useStudioStore((s) => s.future.length);
  const setLayerSeed = useStudioStore((s) => s.setLayerSeed);
  const setShowOriginal = useStudioStore((s) => s.setShowOriginal);
  const triggerScanAnimation = useStudioStore((s) => s.triggerScanAnimation);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];

  const handleRandomizeSeed = () => {
    if (!selectedLayer) return;
    const nextSeed = Math.floor(1000 + Math.random() * 899999);
    setLayerSeed(selectedLayer.id, nextSeed);
  };

  const handleExportClick = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await onExportPng(exportScale);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <header className="h-14 border-b border-studio-border bg-studio-panel/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-950 flex items-center justify-center font-extrabold text-xs tracking-tighter shadow-sm shrink-0">
          ST
        </div>
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-tight text-zinc-100 truncate">
              STYLUSH
            </h1>
            <span className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/60">
              STUDIO v1.0
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 hidden md:block truncate">
            Non-Destructive Generative Graphic Studio
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadFile(file);
              e.target.value = '';
            }
          }}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-studio-surface hover:bg-zinc-800 border border-studio-border text-xs font-medium text-zinc-200 transition active:scale-95"
        >
          <svg
            className="w-3.5 h-3.5 text-sky-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>
          <span className="hidden sm:inline">Upload</span>
        </button>

        <button
          type="button"
          onClick={() => triggerScanAnimation()}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold transition active:scale-95"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 7V5a2 2 0 012-2h2m10 0h2a2 2 0 012 2v2m0 10v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 12h10"
            />
          </svg>
          <span className="hidden sm:inline">Scan Object</span>
        </button>

        <button
          type="button"
          title="Randomize Seed"
          onClick={handleRandomizeSeed}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-studio-surface hover:bg-zinc-800 border border-studio-border text-xs font-medium text-zinc-300 transition active:scale-95"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          <span className="hidden lg:inline">Seed</span>
        </button>

        <button
          type="button"
          title="Undo (Ctrl+Z)"
          disabled={pastCount === 0}
          onClick={undo}
          className="px-2 py-1.5 rounded-lg bg-studio-surface hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none border border-studio-border text-xs text-zinc-300 transition"
        >
          ↶
        </button>
        <button
          type="button"
          title="Redo (Ctrl+Shift+Z)"
          disabled={futureCount === 0}
          onClick={redo}
          className="px-2 py-1.5 rounded-lg bg-studio-surface hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none border border-studio-border text-xs text-zinc-300 transition"
        >
          ↷
        </button>

        <button
          type="button"
          title="Hold to view original"
          onPointerDown={() => setShowOriginal(true)}
          onPointerUp={() => setShowOriginal(false)}
          onPointerLeave={() => setShowOriginal(false)}
          onPointerCancel={() => setShowOriginal(false)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-studio-surface hover:bg-zinc-800 active:bg-sky-500/20 active:border-sky-500 border border-studio-border text-xs font-medium text-zinc-300 transition select-none"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
            />
          </svg>
          <span className="hidden md:inline">Original</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        {onShareUrl && (
          <button
            type="button"
            title="Copy shareable preset URL"
            onClick={onShareUrl}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-studio-surface hover:bg-zinc-800 border border-studio-border text-xs font-medium text-zinc-300 transition active:scale-95"
          >
            Share
          </button>
        )}

        <Select.Root
          value={String(exportScale)}
          onValueChange={(v) => setExportScale(Number(v) as ExportScale)}
        >
          <Select.Trigger
            aria-label="Export scale"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-studio-surface hover:bg-zinc-800 border border-studio-border text-xs font-mono text-zinc-200 outline-none focus:border-sky-500"
          >
            <Select.Value />
            <Select.Icon className="text-zinc-500 text-[10px]">▾</Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content className="z-50 overflow-hidden rounded-lg bg-zinc-900 border border-zinc-700 shadow-xl">
              <Select.Viewport className="p-1">
                {(['1', '2', '4'] as const).map((val) => (
                  <Select.Item
                    key={val}
                    value={val}
                    className="px-2.5 py-1.5 rounded text-xs font-mono text-zinc-200 cursor-pointer outline-none data-[highlighted]:bg-zinc-800 data-[highlighted]:text-sky-300"
                  >
                    <Select.ItemText>{val}× PNG</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>

        <button
          type="button"
          disabled={isExporting}
          onClick={handleExportClick}
          className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-xs font-bold shadow-sm transition active:scale-95"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          <span>{isExporting ? 'Exporting…' : 'Export'}</span>
        </button>
      </div>
    </header>
  );
}
