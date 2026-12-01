import { latexNumber } from '@/core/latex';
import type { JacobiResult } from '@/core/math/jacobi';
import type { LinearSystem, Matrix, Vector } from '@/core/types';
import { variableLatex, variableNames } from '@/core/variables';

/** A number for a formula: up to 6 significant digits, × 10ⁿ when tiny. */
export const texNumber = (value: number) =>
  latexNumber(Number(value.toPrecision(6)));
/** A number inside a sentence. */
const text = (value: number) =>
  String(Number(value.toPrecision(6))).replace('-', '−');

/** (a)(b) with parentheses only around negative factors. */
const factor = (value: number) =>
  value < 0 ? `(${texNumber(value)})` : texNumber(value);

export const vectorTex = (values: Vector) =>
  `\\begin{pmatrix}${values.map(texNumber).join(' \\\\ ')}\\end{pmatrix}`;

export const matrixTex = (M: Matrix) =>
  `\\begin{pmatrix}${M.map((row) => row.map(texNumber).join(' & ')).join(' \\\\ ')}\\end{pmatrix}`;

/**
 * xᵢ⁽ᵏ⁾ = (bᵢ − Σ aᵢⱼ xⱼ⁽ᵏ⁻¹⁾) / aᵢᵢ with the numbers substituted, one
 * line per component (an `aligned` block).
 */
export function componentFormulas(
  { A, b }: LinearSystem,
  previous: Vector,
  next: Vector,
  k: number,
): string {
  const names = variableNames(A.length).map(variableLatex);
  const lines = A.map((row, i) => {
    const terms = row
      .map((a, j) => ({ a, j }))
      .filter(({ a, j }) => j !== i && a !== 0)
      .map(({ a, j }) => `${factor(a)} \\cdot ${factor(previous[j])}`);
    const sum =
      terms.length === 0 ? '' : ` - \\left(${terms.join(' + ')}\\right)`;
    return `${names[i]}^{(${k})} &= \\frac{${texNumber(b[i])}${sum}}{${texNumber(row[i])}} = ${texNumber(next[i])}`;
  });
  return `\\begin{aligned}${lines.join(' \\\\ ')}\\end{aligned}`;
}

/**
 * "¿Qué estoy viendo?" for step k (HU-12): k = 0 is the initial point; k ≥ 1
 * shows each component computed from x⁽ᵏ⁻¹⁾ and compares the error with tol.
 */
export function explainJacobiStep(
  system: LinearSystem,
  result: JacobiResult,
  k: number,
  tol: number,
): { tex: string; text: [string] | [string, string] } {
  const step = result.steps[k] ?? result.steps[0];
  if (step.k === 0) {
    return {
      tex: `x^{(0)} = ${vectorTex(step.x)}`,
      text: [
        'Es el punto inicial x⁽⁰⁾. En cada iteración, cada componente se despeja de su ecuación usando solo los valores de la iteración anterior.',
        system.A.length <= 3
          ? 'En el simulador es el primer punto de la trayectoria.'
          : 'Con más de 3 incógnitas no hay gráfica 3D, pero la gráfica de convergencia muestra cómo baja el error.',
      ],
    };
  }

  const previous = result.steps[step.k - 1].x;
  const error = step.error ?? Number.NaN;
  const stops = error <= tol;
  const isLast = step.k === result.steps.length - 1;
  let verdict: string;
  if (stops) {
    verdict = `El error ${text(error)} es ≤ tol = ${text(tol)}: el método se detiene y x⁽${step.k}⁾ es la aproximación.`;
  } else if (isLast) {
    verdict = `El error ${text(error)} sigue siendo mayor que tol = ${text(tol)} y se alcanzó el máximo de iteraciones: no convergió.`;
  } else {
    verdict = `El error ${text(error)} es mayor que tol = ${text(tol)}: hace falta otra iteración.`;
  }
  return {
    tex: `${componentFormulas(system, previous, step.x, step.k)} \\qquad \\max_i\\left|x_i^{(${step.k})} - x_i^{(${step.k - 1})}\\right| = ${texNumber(error)}`,
    text: [
      `Cada componente de x⁽${step.k}⁾ usa solo los valores de x⁽${step.k - 1}⁾; en el simulador, la trayectoria avanza un punto.`,
      verdict,
    ],
  };
}
