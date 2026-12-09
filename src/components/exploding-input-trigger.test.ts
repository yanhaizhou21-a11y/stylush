import { describe, expect, it } from 'vitest';
import { createWordBurstTracker } from './exploding-input-trigger';

describe('createWordBurstTracker', () => {
  it('schedules idle instead of bursting mid-word', () => {
    const tracker = createWordBurstTracker('');

    expect(tracker.onInput('h')).toBe('schedule_idle');
    expect(tracker.onInput('he')).toBe('schedule_idle');
    expect(tracker.onInput('hel')).toBe('schedule_idle');
    expect(tracker.onInput('hell')).toBe('schedule_idle');
    expect(tracker.onInput('hello')).toBe('schedule_idle');
  });

  it('bursts once when space completes a word and ignores consecutive spaces', () => {
    const tracker = createWordBurstTracker('');

    tracker.onInput('h');
    tracker.onInput('he');
    tracker.onInput('hel');
    tracker.onInput('hell');
    tracker.onInput('hello');

    expect(tracker.onInput('hello ')).toBe('burst');
    expect(tracker.onInput('hello  ')).toBe('cancel_idle');
    expect(tracker.onInput('hello   ')).toBe('cancel_idle');
  });

  it('bursts once on idle timeout for a trailing word and does not double-fire on trailing space', () => {
    const tracker = createWordBurstTracker('');

    tracker.onInput('r');
    tracker.onInput('re');
    tracker.onInput('reb');
    tracker.onInput('rebu');
    expect(tracker.onInput('rebus')).toBe('schedule_idle');

    expect(tracker.onIdleTimeout()).toBe(true);
    expect(tracker.onIdleTimeout()).toBe(false);
    expect(tracker.onInput('rebus ')).toBe('cancel_idle');
  });

  it('cancels pending idle and never bursts on backspace or deletion', () => {
    const tracker = createWordBurstTracker('');

    tracker.onInput('rebus');
    expect(tracker.onInput('rebu')).toBe('cancel_idle');
    expect(tracker.onIdleTimeout()).toBe(false);

    expect(tracker.onInput('reb', 'deleteContentBackward')).toBe('cancel_idle');
    expect(tracker.onInput('', 'deleteContentBackward')).toBe('cancel_idle');
    expect(tracker.onIdleTimeout()).toBe(false);
  });

  it('triggers exactly once per completed word across multi-word input', () => {
    const tracker = createWordBurstTracker('');
    const inputs = [
      'h',
      'he',
      'hel',
      'hell',
      'hello',
      'hello ',
      'hello w',
      'hello wo',
      'hello wor',
      'hello worl',
      'hello world',
      'hello world ',
    ];

    const bursts = inputs.filter((val) => tracker.onInput(val) === 'burst');
    expect(bursts).toEqual(['hello ', 'hello world ']);
  });

  it('triggers a burst on punctuation boundaries', () => {
    const tracker = createWordBurstTracker('');

    tracker.onInput('hello');
    expect(tracker.onInput('hello,')).toBe('burst');
    expect(tracker.onInput('hello, ')).toBe('cancel_idle');
  });

  it('seeds baseline word count from initial value and on reset', () => {
    const tracker = createWordBurstTracker('initial text');

    expect(tracker.onInput('initial text ')).toBe('cancel_idle');
    expect(tracker.onIdleTimeout()).toBe(false);

    tracker.onInput('initial text here');
    expect(tracker.onInput('initial text here ')).toBe('burst');

    tracker.reset('two words');
    expect(tracker.onInput('two words ')).toBe('cancel_idle');
    expect(tracker.onIdleTimeout()).toBe(false);
  });
});
