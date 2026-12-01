import { describe, expect, it } from 'vitest';
import { legendLayout, TOOLBAR_STRIP } from '@/visualization/legend';

describe('legendLayout', () => {
  it('starts the legend below the toolbar strip, in container coordinates', () => {
    const legend = legendLayout(460);
    expect(legend).toMatchObject({
      orientation: 'h',
      x: 0,
      yref: 'container',
      yanchor: 'top',
    });
    // The top of the legend is TOOLBAR_STRIP px below the top of the chart.
    expect((1 - (legend.y as number)) * 460).toBeCloseTo(TOOLBAR_STRIP, 10);
  });

  it('keeps the same strip in px whatever the height', () => {
    for (const height of [260, 460, 520, 900]) {
      const y = legendLayout(height).y as number;
      expect((1 - y) * height).toBeCloseTo(TOOLBAR_STRIP, 10);
    }
  });
});
