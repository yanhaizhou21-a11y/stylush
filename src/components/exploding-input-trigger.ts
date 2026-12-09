export type WordBurstAction = 'burst' | 'schedule_idle' | 'cancel_idle' | 'none';

export interface WordBurstTracker {
  onInput(nextValue: string, inputType?: string): WordBurstAction;
  onIdleTimeout(): boolean;
  reset(initialValue?: string): void;
}

const WORD_BOUNDARY_RE = /[\s,.;:!?()[\]{}]/;

function countWords(value: string): number {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}

function isWordBoundaryChar(ch: string): boolean {
  return ch.length > 0 && WORD_BOUNDARY_RE.test(ch);
}

/**
 * Tracks word-level input progress so particle bursts fire once per completed
 * word (on boundary character or brief idle pause) rather than per keystroke.
 */
export function createWordBurstTracker(initialValue = ''): WordBurstTracker {
  let prevValue = initialValue;
  let burstWordCount = countWords(initialValue);
  let trailingWordBurst = false;

  return {
    onInput(nextValue: string, inputType?: string): WordBurstAction {
      const prev = prevValue;
      prevValue = nextValue;

      if (
        inputType?.startsWith('delete') ||
        nextValue.length < prev.length ||
        nextValue.trim().length === 0
      ) {
        burstWordCount = countWords(nextValue);
        trailingWordBurst = false;
        return 'cancel_idle';
      }

      const lastChar = nextValue.slice(-1);
      const wordCount = countWords(nextValue);

      if (isWordBoundaryChar(lastChar)) {
        if (wordCount > burstWordCount) {
          burstWordCount = wordCount;
          trailingWordBurst = false;
          return 'burst';
        }
        trailingWordBurst = false;
        return 'cancel_idle';
      }

      if (wordCount > burstWordCount || (!trailingWordBurst && nextValue.length > prev.length)) {
        trailingWordBurst = false;
        return 'schedule_idle';
      }

      return 'none';
    },

    onIdleTimeout(): boolean {
      const wordCount = countWords(prevValue);
      if (wordCount > burstWordCount && prevValue.trim().length > 0) {
        burstWordCount = wordCount;
        trailingWordBurst = true;
        return true;
      }
      return false;
    },

    reset(nextInitial = ''): void {
      prevValue = nextInitial;
      burstWordCount = countWords(nextInitial);
      trailingWordBurst = false;
    },
  };
}
