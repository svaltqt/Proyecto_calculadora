import type { NewtonResult, NewtonStep } from '@/core/math/newton';
import type { Matrix, Vector } from '@/core/types';
import { texNumber } from '@/modules/jacobi/explain';

/** A number inside a sentence. */
const text = (value: number) =>
  String(Number(value.toPrecision(6))).replace('-', '−');

const column = (values: Vector) =>
  `\\begin{pmatrix}${values.map(texNumber).join(' \\\\ ')}\\end{pmatrix}`;
const matrix = (M: Matrix) =>
  `\\begin{pmatrix}${M.map((row) => row.map(texNumber).join(' & ')).join(' \\\\ ')}\\end{pmatrix}`;

/** One stage of an iteration, as on the slide. */
export interface NewtonStage {
  title: string;
  tex: string;
}

/**
 * The iteration from xₖ as on the slide (HU-25): F(xₖ) and J(xₖ), the
 * inverse [[d, −b], [−c, a]] / (ad − bc) with the numbers, J⁻¹F and the
 * subtraction xₖ − J⁻¹F. The last step only has the first stage.
 */
export function newtonStages(step: NewtonStep): NewtonStage[] {
  const k = step.k;
  const [[a, b], [c, d]] = step.J;
  const stages: NewtonStage[] = [
    {
      title: 'Evalúa F y J',
      tex: `F\\big(x^{(${k})}\\big) = ${column(step.F)},\\quad J\\big(x^{(${k})}\\big) = ${matrix(step.J)}`,
    },
  ];
  if (!step.update) return stages;
  const { inverse, delta, next } = step.update;
  stages.push(
    {
      title: 'Invierte J',
      tex: `J^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix} = \\frac{1}{${texNumber(step.det)}}${matrix(
        [
          [d, -b],
          [-c, a],
        ].map((row) => row.map((v) => v + 0)),
      )} = ${matrix(inverse)}`,
    },
    {
      title: 'Multiplica J⁻¹F',
      tex: `J^{-1} F = ${matrix(inverse)}${column(step.F)} = ${column(delta)}`,
    },
    {
      title: 'Resta',
      tex: `x^{(${k + 1})} = x^{(${k})} - J^{-1}F = ${column(step.x)} - ${column(delta)} = ${column(next)}`,
    },
  );
  return stages;
}

/** The two sentences of "¿Qué estoy viendo?" for step k (HU-12). */
export function explainNewtonStep(
  result: NewtonResult,
  k: number,
  tol: number,
): [string, string] {
  const step = result.steps[k] ?? result.steps[0];
  const picture = step.update
    ? `En el simulador, los planos tangentes a z = f₁ y z = f₂ en (x${sub(step.k)}, y${sub(step.k)}) cortan el plano z = 0 en dos rectas; su cruce es el punto siguiente.`
    : 'Es el último punto: no hace falta otro plano tangente.';
  if (step.k === 0) {
    return [
      'Es el punto inicial. Newton reemplaza cada superficie por su plano tangente y resuelve ese sistema lineal.',
      picture,
    ];
  }
  const error = step.error ?? Number.NaN;
  const isLast = step.k === result.steps.length - 1;
  let verdict: string;
  if (error <= tol) {
    verdict = `max|Δ| = ${text(error)} es ≤ tol = ${text(tol)}: el método se detiene.`;
  } else if (isLast && result.solution.stop === 'max-iter') {
    verdict = `max|Δ| = ${text(error)} sigue siendo mayor que tol = ${text(tol)} y se alcanzó el máximo de iteraciones.`;
  } else if (isLast) {
    verdict = 'El método se detuvo aquí; mira el aviso de arriba.';
  } else {
    verdict = `max|Δ| = ${text(error)} es mayor que tol = ${text(tol)}: hace falta otra iteración.`;
  }
  return [verdict, picture];
}

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
function sub(k: number): string {
  return String(k).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)]);
}
