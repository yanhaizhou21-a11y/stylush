import { useEffect, useState } from 'react';
import { useStudioStore } from '../state/studioStore';

export function Toast() {
  const toast = useStudioStore((s) => s.toast);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) return;
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[var(--ink-primary)] text-[var(--bg-page)] font-mono text-[11px] font-medium shadow-xl pointer-events-none transition-all duration-200 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
      }`}
    >
      {toast.message}
    </div>
  );
}
