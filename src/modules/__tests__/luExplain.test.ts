import { describe, expect, it } from 'vitest';
import { luSolve } from '@/core/math/lu';
import { LU_EXAMPLES } from '@/modules/lu/examples';
import { explainLuStep } from '@/modules/lu/explain';

const LU2 = LU_EXAMPLES[0].data;
const result = luSolve(LU2);

describe('explainLuStep', () => {
  it('describes the original system at step 0', () => {
    const { tex, text } = explainLuStep(LU2, result, 0);
    expect(tex).toContain('\\begin{aligned}');
    expect(text[0]).toContain('sistema original');
  });

  it('substitutes the numbers of the operation', () => {
    // Step 1 of LU-2: f₂ += 2f₁, λ = −(−4)/2 = 2, L₂,₁ = −2.
    const { tex, text } = explainLuStep(LU2, result, 1);
    expect(tex).toContain('-\\frac{-4}{2} = 2');
    expect(tex).toContain('L_{2,1} = -\\lambda = -2');
    expect(text).toEqual([
      'A la fila 2 se le suma la fila 1 multiplicada por λ = 2; así el elemento de la fila 2, columna 1 queda en 0.',
      'El multiplicador L₂,₁ = −λ = −2 se guarda en L, debajo de la diagonal.',
    ]);
  });
});

describe('LU_EXAMPLES', () => {
  it('has LU-2 to LU-6 and each one solves', () => {
    expect(LU_EXAMPLES.map((example) => example.label.slice(0, 4))).toEqual([
      'LU-2',
      'LU-3',
      'LU-4',
      'LU-5',
      'LU-6',
    ]);
    const solutions = LU_EXAMPLES.map((example) =>
      luSolve(example.data).solution.x.map(
        (value) => Math.round(value * 1e9) / 1e9,
      ),
    );
    expect(solutions).toEqual([
      [4, 2, 1],
      [4, 3, -2],
      [3, -1, -3],
      [12, 8, 5],
      [30, -15, 45],
    ]);
    expect(LU_EXAMPLES[4].description).toContain('negativo');
  });
});
