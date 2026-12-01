import { describe, expect, it } from 'vitest';
import { buildNewtonSystem, newton } from '@/core/math/newton';
import { readInitialVector } from '@/core/parsers/numericExpression';
import { validateNewton } from '@/core/validators/newton';
import { newtonEpsilon, verifyNewton } from '@/core/verifiers/newton';
import { NEWTON_EXAMPLES } from '@/modules/newton/examples';
import { explainNewtonStep, newtonStages } from '@/modules/newton/explain';

const N1 = buildNewtonSystem(['x^2 + xy - 10 = 0', 'y + 3xy^2 = 57']);
if (!N1) throw new Error('N-1 debe ser válido.');
const tol = 1e-6;
const result = newton(N1, { x0: [1.5, 3.5], tol, maxIter: 50 });

describe('newtonStages', () => {
  it('shows the iteration as on the slide: F and J, J⁻¹, J⁻¹F, subtraction', () => {
    const stages = newtonStages(result.steps[0]);
    expect(stages.map((s) => s.title)).toEqual([
      'Evalúa F y J',
      'Invierte J',
      'Multiplica J⁻¹F',
      'Resta',
    ]);
    expect(stages[0].tex).toContain('-2.5 \\\\ 1.625');
    expect(stages[0].tex).toContain('6.5 & 1.5 \\\\ 36.75 & 32.5');
    expect(stages[1].tex).toContain(
      '\\frac{1}{156.125}\\begin{pmatrix}32.5 & -1.5 \\\\ -36.75 & 6.5\\end{pmatrix}',
    );
    expect(stages[3].tex).toContain('x^{(1)} = x^{(0)} - J^{-1}F');
  });

  it('has only the first stage at the last step', () => {
    expect(newtonStages(result.steps.at(-1) ?? result.steps[0])).toHaveLength(
      1,
    );
  });
});

describe('explainNewtonStep', () => {
  it('relates the step to the tangent planes and to tol', () => {
    expect(explainNewtonStep(result, 0, tol)[1]).toContain('planos tangentes');
    expect(explainNewtonStep(result, 1, tol)[0]).toContain(
      'hace falta otra iteración',
    );
    const last = result.steps.length - 1;
    expect(explainNewtonStep(result, last, tol)[0]).toContain('≤ tol');
  });
});

describe('NEWTON_EXAMPLES (N-1 to N-6)', () => {
  it('has the six exercises, and each one converges and verifies from its x⁽⁰⁾', () => {
    expect(NEWTON_EXAMPLES.map((e) => e.label.slice(0, 3))).toEqual([
      'N-1',
      'N-2',
      'N-3',
      'N-4',
      'N-5',
      'N-6',
    ]);
    for (const { data } of NEWTON_EXAMPLES) {
      const x0 = readInitialVector(data.x0).values;
      if (!x0) throw new Error(`x⁽⁰⁾ de ${data.equations[0]} debe leerse.`);
      expect(
        validateNewton({ equations: data.equations, x0, tol, maxIter: 50 }).ok,
      ).toBe(true);
      const system = buildNewtonSystem(data.equations);
      if (!system) throw new Error('Debe ser válido.');
      const run = newton(system, { x0, tol, maxIter: 50 });
      expect(run.converged).toBe(true);
      expect(verifyNewton(run, newtonEpsilon(run, tol)).ok).toBe(true);
    }
  });

  it('N-6 starts at (2, 3)', () => {
    expect(NEWTON_EXAMPLES[5].data.x0).toEqual(['2', '3']);
  });
});
