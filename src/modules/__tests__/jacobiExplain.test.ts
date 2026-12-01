import { describe, expect, it } from 'vitest';
import { jacobi } from '@/core/math/jacobi';
import { componentFormulas, explainJacobiStep } from '@/modules/jacobi/explain';

const J2 = {
  A: [
    [10, 1, 2],
    [4, 6, -1],
    [-2, 3, 8],
  ],
  b: [3, 9, 51],
};
const tol = 1e-6;
const result = jacobi(J2, { x0: [0, 0, 0], tol, maxIter: 100 });

describe('componentFormulas', () => {
  it('substitutes x⁽ᵏ⁻¹⁾ in each component, with negatives in parentheses', () => {
    expect(
      componentFormulas(J2, [0.3, 1.5, 6.375], [-1.125, 2.3625, 5.8875], 2),
    ).toBe(
      '\\begin{aligned}' +
        'x^{(2)} &= \\frac{3 - \\left(1 \\cdot 1.5 + 2 \\cdot 6.375\\right)}{10} = -1.125 \\\\ ' +
        'y^{(2)} &= \\frac{9 - \\left(4 \\cdot 0.3 + (-1) \\cdot 6.375\\right)}{6} = 2.3625 \\\\ ' +
        'z^{(2)} &= \\frac{51 - \\left((-2) \\cdot 0.3 + 3 \\cdot 1.5\\right)}{8} = 5.8875' +
        '\\end{aligned}',
    );
  });
});

describe('explainJacobiStep', () => {
  it('presents x⁽⁰⁾ at k = 0', () => {
    const { tex, text } = explainJacobiStep(J2, result, 0, tol);
    expect(tex).toContain('x^{(0)}');
    expect(text[0]).toContain('punto inicial');
  });

  it('says another iteration is needed while the error is above tol', () => {
    const { tex, text } = explainJacobiStep(J2, result, 1, tol);
    expect(tex).toContain(
      'x^{(1)} &= \\frac{3 - \\left(1 \\cdot 0 + 2 \\cdot 0\\right)}{10} = 0.3',
    );
    expect(text[1]).toContain('hace falta otra iteración');
  });

  it('says it stops at the last step, with ≤', () => {
    const last = result.steps.length - 1;
    const { text } = explainJacobiStep(J2, result, last, tol);
    expect(text[1]).toContain('≤ tol');
    expect(text[1]).toContain(`x⁽${last}⁾`);
  });

  it('says it did not converge at maxIter', () => {
    const short = jacobi(J2, { x0: [0, 0, 0], tol, maxIter: 2 });
    expect(explainJacobiStep(J2, short, 2, tol).text[1]).toContain(
      'no convergió',
    );
  });
});
