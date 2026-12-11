import { describe, expect, it } from 'vitest';
import {
  buildGradientStops,
  CANVAS_ASPECT_DIMENSIONS,
  DEFAULT_CANVAS_BACKGROUND,
  getAspectDimensions,
} from './blankCanvas';

describe('blankCanvas defaults and helpers', () => {
  it('defaults to a blank white (#ffffff) 3:4 solid canvas', () => {
    expect(DEFAULT_CANVAS_BACKGROUND.mode).toBe('solid');
    expect(DEFAULT_CANVAS_BACKGROUND.solidColor).toBe('#ffffff');
    expect(DEFAULT_CANVAS_BACKGROUND.aspect).toBe('3:4');
    expect(getAspectDimensions(DEFAULT_CANVAS_BACKGROUND.aspect)).toEqual({
      width: 1200,
      height: 1600,
    });
  });

  it('provides expected dimensions for every canvas aspect preset', () => {
    expect(CANVAS_ASPECT_DIMENSIONS['1:1']).toEqual({ width: 1200, height: 1200 });
    expect(CANVAS_ASPECT_DIMENSIONS['16:9']).toEqual({ width: 1600, height: 900 });
    expect(CANVAS_ASPECT_DIMENSIONS['9:16']).toEqual({ width: 900, height: 1600 });
  });

  it('builds 2-stop, 3-stop, and conic wrap gradient stops cleanly', () => {
    expect(
      buildGradientStops({
        from: '#ffffff',
        to: '#000000',
        mid: '#9984d8',
        useMid: false,
        type: 'linear',
      }),
    ).toEqual([
      { offset: 0, color: '#ffffff' },
      { offset: 1, color: '#000000' },
    ]);

    expect(
      buildGradientStops({
        from: '#ffffff',
        to: '#000000',
        mid: '#9984d8',
        useMid: true,
        type: 'radial',
      }),
    ).toEqual([
      { offset: 0, color: '#ffffff' },
      { offset: 0.5, color: '#9984d8' },
      { offset: 1, color: '#000000' },
    ]);

    const conicStops = buildGradientStops({
      from: '#ffffff',
      to: '#111216',
      mid: '#9984d8',
      useMid: false,
      type: 'conic',
    });
    expect(conicStops[0].color).toBe('#ffffff');
    expect(conicStops[conicStops.length - 1].color).toBe('#ffffff');
  });
});
