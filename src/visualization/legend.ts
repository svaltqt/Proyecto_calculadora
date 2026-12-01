import type { Layout } from 'plotly.js-dist-min';

/**
 * Height (px) of the strip kept free at the top for Plotly's toolbar. The
 * toolbar is about 28 px tall; it shows on hover with a mouse and is always
 * visible on touch screens.
 */
export const TOOLBAR_STRIP = 36;

/**
 * Horizontal legend on top of the plot that starts below the toolbar strip,
 * so the toolbar never covers it, on touch screens or on hover (HU-09). It
 * is placed in container coordinates: Plotly then pushes the plot area down
 * to fit every row, however many the width needs.
 */
export function legendLayout(
  height: number,
  bgcolor = 'rgba(0,0,0,0)',
): Partial<NonNullable<Layout['legend']>> {
  return {
    orientation: 'h',
    x: 0,
    xanchor: 'left',
    yref: 'container',
    y: 1 - TOOLBAR_STRIP / height,
    yanchor: 'top',
    bgcolor,
  };
}
