import type { SorResult, SorStep } from '@/core/math/sor';
import type { LinearSystem, Vector } from '@/core/types';
import { variableLatex, variableNames } from '@/core/variables';
import { texNumber, vectorTex } from '@/modules/jacobi/explain';

/** A number inside a sentence. */
const text = (value: number) =>
  String(Number(value.toPrecision(6))).replace('-', '−');

/** (a) with parentheses only around negative factors. */
const factor = (value: number) =>
  value < 0 ? `(${texNumber(value)})` : texNumber(value);

/**
 * One line per component, with the numbers substituted: the values of x⁽ᵏ⁾
 * already computed for j < i and those of x⁽ᵏ⁻¹⁾ for j > i. With ω ≠ 1 the
 * line also shows (1 − ω)·xᵢ⁽ᵏ⁻¹⁾ + ω·(Gauss-Seidel value).
 */
export function sorComponentFormulas(
  { A, b }: LinearSystem,
  previous: Vector,
  step: SorStep,
  omega: number,
): string {
  const names = variableNames(A.length).map(variableLatex);
  const lines = A.map((row, i) => {
    const terms = row
      .map((a, j) => ({ a, j }))
      .filter(({ a, j }) => j !== i && a !== 0)
      .map(
        ({ a, j }) =>
          `${factor(a)} \\cdot ${factor(j < i ? step.x[j] : previous[j])}`,
      );
    const sum =
      terms.length === 0 ? '' : ` - \\left(${terms.join(' + ')}\\right)`;
    const fraction = `\\frac{${texNumber(b[i])}${sum}}{${texNumber(row[i])}}`;
    const lhs = `${names[i]}^{(${step.k})}`;
    if (omega === 1) {
      return `${lhs} &= ${fraction} = ${texNumber(step.x[i])}`;
    }
    return `${lhs} &= (1 - ${texNumber(omega)}) \\cdot ${factor(previous[i])} + ${texNumber(omega)} \\cdot ${fraction} = ${texNumber(step.x[i])}`;
  });
  return `\\begin{aligned}${lines.join(' \\\\ ')}\\end{aligned}`;
}

/**
 * "¿Qué estoy viendo?" for step k (HU-12): k = 0 is the initial point; k ≥ 1
 * shows each component, which already uses the new values, and compares
 * the error with tol.
 */
export function explainSorStep(
  system: LinearSystem,
  result: SorResult,
  k: number,
  tol: number,
): { tex: string; text: [string] | [string, string] } {
  const step = result.steps[k] ?? result.steps[0];
  const { omega } = result.solution;
  const method = omega === 1 ? 'Gauss-Seidel' : 'SOR';
  if (step.k === 0) {
    return {
      tex: `x^{(0)} = ${vectorTex(step.x)}`,
      text: [
        `Es el punto inicial x⁽⁰⁾. ${method} actualiza una componente a la vez y usa enseguida cada valor nuevo.`,
        system.A.length <= 3
          ? 'En el simulador es el primer punto de la trayectoria en escalera.'
          : 'Con más de 3 incógnitas no hay gráfica 3D, pero la gráfica de convergencia muestra cómo baja el error.',
      ],
    };
  }

  const previous = result.steps[step.k - 1].x;
  const error = step.error ?? Number.NaN;
  const isLast = step.k === result.steps.length - 1;
  let verdict: string;
  if (error <= tol) {
    verdict = `El error ${text(error)} es ≤ tol = ${text(tol)}: el método se detiene y x⁽${step.k}⁾ es la aproximación.`;
  } else if (isLast) {
    verdict = `El error ${text(error)} sigue siendo mayor que tol = ${text(tol)} y se alcanzó el máximo de iteraciones: no convergió.`;
  } else {
    verdict = `El error ${text(error)} es mayor que tol = ${text(tol)}: hace falta otra iteración.`;
  }
  const relaxation =
    omega === 1
      ? ''
      : ` Luego se relaja con ω = ${text(omega)}: (1 − ω)·valor anterior + ω·valor de Gauss-Seidel.`;
  return {
    tex: `${sorComponentFormulas(system, previous, step, omega)} \\qquad \\max_i\\left|x_i^{(${step.k})} - x_i^{(${step.k - 1})}\\right| = ${texNumber(error)}`,
    text: [
      `Cada componente de x⁽${step.k}⁾ usa los valores nuevos ya calculados en esta iteración y los de x⁽${step.k - 1}⁾ para el resto.${relaxation} En el simulador, la trayectoria avanza en escalera: una coordenada por tramo.`,
      verdict,
    ],
  };
}
