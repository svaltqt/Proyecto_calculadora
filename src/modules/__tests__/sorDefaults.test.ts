import { describe, expect, it } from 'vitest';
import { PARAM_FIELDS } from '@/components/paramFields';
import { PARAM_DEFAULTS } from '@/core/validators/params';
import {
  initialSorSettings,
  SOR_DEFAULT_OMEGA,
  SOR_EXAMPLES,
} from '@/modules/sor/examples';

describe('default ω of Gauss-Seidel/SOR (HU-05)', () => {
  it('opens with ω = 1.25, the shared default', () => {
    expect(SOR_DEFAULT_OMEGA).toBe(1.25);
    expect(SOR_DEFAULT_OMEGA).toBe(PARAM_DEFAULTS.omega);
    expect(initialSorSettings().omega).toBe(1.25);
  });

  it('«Restablecer» goes back to 1.25, the default of the ω field', () => {
    expect(PARAM_FIELDS.omega.defaultValue).toBe(SOR_DEFAULT_OMEGA);
  });

  it('opens with the system of GS-4 and its x⁽⁰⁾ and tolerance', () => {
    const gs4 = SOR_EXAMPLES[2].data;
    const initial = initialSorSettings();
    expect(SOR_EXAMPLES[2].label).toMatch(/^GS-4/);
    expect(initial.system).toEqual(gs4.system);
    expect(initial.x0).toEqual(gs4.x0);
    expect(initial.tol).toBe(gs4.tol);
  });

  it('the Gauss-Seidel examples still load ω = 1', () => {
    const gs = SOR_EXAMPLES.filter((e) => e.label.startsWith('GS-'));
    expect(gs.map((e) => e.label.slice(0, 4))).toEqual([
      'GS-1',
      'GS-2',
      'GS-4',
    ]);
    for (const example of gs) expect(example.data.omega).toBe(1);
    // Reading the initial settings does not change the example.
    initialSorSettings();
    expect(SOR_EXAMPLES[2].data.omega).toBe(1);
  });
});
