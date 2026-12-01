import { describe, expect, it } from 'vitest';
import { sor } from '@/core/math/sor';
import { explainSorStep, sorComponentFormulas } from '@/modules/sor/explain';

/** SOR-1 of docs/ejercicios-curso.md. */
const SOR1 = {
  A: [
    [4, 3, 0],
    [3, 4, -1],
    [0, -1, 4],
  ],
  b: [24, 30, -24],
};
const tol = 1e-6;
const options = { x0: [1, 1, 1], tol, maxIter: 100 };

describe('sorComponentFormulas', () => {
  it('uses x⁽ᵏ⁾ for j < i and x⁽ᵏ⁻¹⁾ for j > i (Gauss-Seidel)', () => {
    const result = sor(SOR1, { ...options, omega: 1 });
    const tex = sorComponentFormulas(SOR1, [1, 1, 1], result.steps[1], 1);
    // x = (24 − 3·1)/4 = 5.25, then y uses the new x = 5.25.
    expect(tex).toContain(
      'x^{(1)} &= \\frac{24 - \\left(3 \\cdot 1\\right)}{4} = 5.25',
    );
    expect(tex).toContain(
      'y^{(1)} &= \\frac{30 - \\left(3 \\cdot 5.25 + (-1) \\cdot 1\\right)}{4}',
    );
  });

  it('adds the relaxation with ω ≠ 1', () => {
    const result = sor(SOR1, { ...options, omega: 1.25 });
    const tex = sorComponentFormulas(SOR1, [1, 1, 1], result.steps[1], 1.25);
    expect(tex).toContain(
      'x^{(1)} &= (1 - 1.25) \\cdot 1 + 1.25 \\cdot \\frac{24 - \\left(3 \\cdot 1\\right)}{4} = 6.3125',
    );
  });
});

describe('explainSorStep', () => {
  const result = sor(SOR1, { ...options, omega: 1.25 });

  it('presents x⁽⁰⁾ at k = 0', () => {
    const { tex, text } = explainSorStep(SOR1, result, 0, tol);
    expect(tex).toContain('x^{(0)}');
    expect(text[0]).toContain('SOR actualiza una componente a la vez');
  });

  it('explains the relaxation and the staircase', () => {
    const { text } = explainSorStep(SOR1, result, 1, tol);
    expect(text[0]).toContain('ω = 1.25');
    expect(text[0]).toContain('escalera');
    expect(text[1]).toContain('hace falta otra iteración');
  });

  it('says it stops at the last step, with ≤', () => {
    const last = result.steps.length - 1;
    expect(explainSorStep(SOR1, result, last, tol).text[1]).toContain('≤ tol');
  });
});
