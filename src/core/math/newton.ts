import {
  ConstantNode,
  derivative,
  type EvalFunction,
  isConstantNode,
  type MathNode,
} from 'mathjs';
import { formatCompact } from '@/core/format';
import { normInfVector, subVec } from '@/core/math/matrix';
import { makeRounder, type RoundingOptions } from '@/core/math/rounding';
import { parseExpression } from '@/core/parsers/expression';
import type {
  IterationColumn,
  IterationRow,
  Matrix,
  MethodResult,
  Vector,
} from '@/core/types';

/** f₁, f₂ and their partial derivatives, ready to show and to evaluate. */
export interface NewtonSystem {
  /** f(x, y) after the course rewrites (f = lhs − rhs for an equation). */
  f: [MathNode, MathNode];
  /** jacobian[i][j] = ∂fᵢ/∂xⱼ with x₁ = x and x₂ = y (mathjs derivative). */
  jacobian: [[MathNode, MathNode], [MathNode, MathNode]];
  /** LaTeX of f₁ and f₂. */
  fTex: [string, string];
  /** LaTeX of the four partials, simplified, constants to 6 digits. */
  jacobianTex: [[string, string], [string, string]];
  /** F(x, y); a component is NaN when it is not a finite real number. */
  evaluateF: (point: Vector) => Vector;
  /** J(x, y), with NaN where an entry is not a finite real number. */
  evaluateJ: (point: Vector) => Matrix;
}

/**
 * mathjs folds constants while differentiating (√2 → 1.4142135623730951);
 * for display each constant keeps 6 significant digits.
 */
function displayTex(node: MathNode): string {
  return node
    .transform((child) =>
      isConstantNode(child) && typeof child.value === 'number'
        ? new ConstantNode(Number(child.value.toPrecision(6)))
        : child,
    )
    .toTex();
}

/**
 * Evaluates a compiled expression at (x, y). Anything that is not a finite
 * real number (a Complex from ln(−2), ±Infinity from 1/0, an exception)
 * becomes NaN or ±Infinity so the caller can explain it.
 */
function evaluateAt(code: EvalFunction, [x, y]: Vector): number {
  let value: unknown;
  try {
    value = code.evaluate({ x, y });
  } catch {
    return Number.NaN;
  }
  return typeof value === 'number' ? value : Number.NaN;
}

/**
 * HU-24: parses f₁ and f₂ (as validateNewton accepts them) and builds the
 * Jacobian with mathjs derivative() on the preprocessed tree. Evaluation
 * uses the compiled trees. Returns null if an equation does not parse.
 */
export function buildNewtonSystem(
  equations: [string, string],
): NewtonSystem | null {
  const parsed = equations.map(parseExpression);
  const [p1, p2] = parsed;
  if (!p1.ok || !p2.ok) return null;
  const f: [MathNode, MathNode] = [p1.node, p2.node];
  const jacobian = f.map((node) => [
    derivative(node, 'x'),
    derivative(node, 'y'),
  ]) as [[MathNode, MathNode], [MathNode, MathNode]];
  const fCode = f.map((node) => node.compile());
  const jCode = jacobian.map((row) => row.map((node) => node.compile()));
  return {
    f,
    jacobian,
    fTex: [p1.tex, p2.tex],
    jacobianTex: jacobian.map((row) => row.map(displayTex)) as [
      [string, string],
      [string, string],
    ],
    evaluateF: (point) => fCode.map((code) => evaluateAt(code, point)),
    evaluateJ: (point) =>
      jCode.map((row) => row.map((code) => evaluateAt(code, point))),
  };
}

/** What Newton does with J(xₖ) to reach xₖ₊₁, as on the slide. */
export interface NewtonUpdate {
  /** J⁻¹ = [[d, −b], [−c, a]] / (ad − bc). */
  inverse: Matrix;
  /** J⁻¹ F(xₖ) */
  delta: Vector;
  /** xₖ₊₁ = xₖ − J⁻¹ F(xₖ) */
  next: Vector;
}

/** Iteration k: the point xₖ and everything evaluated there. */
export interface NewtonStep {
  k: number;
  /** (xₖ, yₖ) */
  x: Vector;
  /** F(xₖ) = (f₁, f₂) */
  F: Vector;
  /** J(xₖ) = [[a, b], [c, d]] */
  J: Matrix;
  /** det J(xₖ) = ad − bc */
  det: number;
  /** max|xₖ − xₖ₋₁|; null for k = 0. */
  error: number | null;
  /** How xₖ₊₁ is computed; null at the last step. */
  update: NewtonUpdate | null;
}

export type NewtonStop = 'converged' | 'max-iter' | 'singular' | 'domain';

export interface NewtonSolution {
  /** The last point. */
  x: Vector;
  /** F at the last point. */
  F: Vector;
  stop: NewtonStop;
}

export type NewtonResult = MethodResult<NewtonSolution, NewtonStep>;

export interface NewtonOptions {
  x0: Vector;
  tol: number;
  maxIter: number;
  rounding?: RoundingOptions;
}

/**
 * Relative size under which det J counts as 0, as LU does with its pivots:
 * |ad − bc| ≤ 1e-12 · max(|ad|, |bc|) means the two products cancel down to
 * rounding noise, whatever the scale of J.
 */
export const SINGULAR_DET = 1e-12;

export function isSingular(J: Matrix): boolean {
  const [[a, b], [c, d]] = J;
  const scale = Math.max(Math.abs(a * d), Math.abs(b * c));
  return Math.abs(a * d - b * c) <= SINGULAR_DET * scale;
}

/** A number for a message: 6 significant digits and a real minus sign. */
const show = (value: number) =>
  String(Number(value.toPrecision(6))).replace('-', '−');
export const showPoint = ([x, y]: Vector) => `(${show(x)}, ${show(y)})`;

const PARTIALS = [
  ['∂f₁/∂x', '∂f₁/∂y'],
  ['∂f₂/∂x', '∂f₂/∂y'],
];

/** Why a value is not usable: "da infinito" or "no da un número real (NaN)". */
const whatItGives = (value: number) =>
  Number.isNaN(value) ? 'no da un número real (NaN)' : 'da infinito';

/**
 * Newton-Raphson 2×2 as on the slide: at each xₖ it evaluates F and J,
 * inverts J with [[d, −b], [−c, a]] / (ad − bc), computes J⁻¹F and
 * xₖ₊₁ = xₖ − J⁻¹F. It stops when max|xₖ₊₁ − xₖ| ≤ tol, after maxIter
 * iterations, when J(xₖ) is singular, or when F or J is not a finite real
 * number at xₖ (for example ln of a negative number). With rounding
 * (HU-31) every intermediate result is rounded to n decimals.
 */
export function newton(
  system: NewtonSystem,
  { x0, tol, maxIter, rounding }: NewtonOptions,
): NewtonResult {
  const round = makeRounder(rounding);
  const steps: NewtonStep[] = [];
  const warnings: string[] = [];
  let x = x0.map(round);
  let error: number | null = null;
  let stop: NewtonStop = 'max-iter';

  for (let k = 0; ; k++) {
    const F = system.evaluateF(x).map(round);
    const J = system.evaluateJ(x).map((row) => row.map(round));
    const [[a, b], [c, d]] = J;
    const det = round(round(a * d) - round(b * c));
    const step: NewtonStep = { k, x, F, J, det, error, update: null };
    steps.push(step);

    const badF = F.findIndex((v) => !Number.isFinite(v));
    if (badF !== -1) {
      stop = 'domain';
      warnings.push(
        `F no está definida en ${showPoint(x)}: f${badF === 0 ? '₁' : '₂'} ${whatItGives(F[badF])}, por ejemplo por un ln o una raíz de un número negativo o una división entre 0. Prueba otro punto inicial.`,
      );
      break;
    }
    const badJ = J.flat().findIndex((v) => !Number.isFinite(v));
    if (badJ !== -1) {
      const [i, j] = [Math.floor(badJ / 2), badJ % 2];
      stop = 'domain';
      warnings.push(
        `El Jacobiano no está definido en ${showPoint(x)}: ${PARTIALS[i][j]} ${whatItGives(J[i][j])}. Prueba otro punto inicial.`,
      );
      break;
    }
    if (error !== null && error <= tol) {
      stop = 'converged';
      break;
    }
    if (k === maxIter) {
      warnings.push(
        `No convergió: tras ${maxIter} ${maxIter === 1 ? 'iteración' : 'iteraciones'} el error ${formatCompact(error ?? Number.NaN)} sigue siendo mayor que tol = ${formatCompact(tol)}.`,
      );
      break;
    }
    if (isSingular(J)) {
      stop = 'singular';
      warnings.push(
        `Jacobiano singular en ${showPoint(x)}: prueba otro punto inicial. Ahí det(J) = ${show(det)} es prácticamente 0 frente a los términos de J, así que J no tiene inversa.`,
      );
      break;
    }

    // As by hand: [[d, −b], [−c, a]]·F first, then ÷ det. Rounding the
    // entries of J⁻¹ before multiplying would lose digits (HU-31).
    const adjugate = [
      [d, -b],
      [-c, a],
    ];
    const inverse = adjugate.map((row) => row.map((v) => round(v / det)));
    const delta = adjugate.map((row) =>
      round(round(round(row[0] * F[0]) + round(row[1] * F[1])) / det),
    );
    const next = x.map((value, i) => round(value - delta[i]));
    step.update = { inverse, delta, next };

    if (!next.every(Number.isFinite)) {
      stop = 'domain';
      warnings.push(
        `No convergió: los valores se desbordaron en la iteración ${k + 1}, así que Newton diverge desde este punto inicial.`,
      );
      break;
    }
    error = round(normInfVector(subVec(next, x)));
    x = next;
  }

  const last = steps[steps.length - 1];
  return {
    solution: { x: last.x, F: last.F, stop },
    steps,
    warnings,
    converged: stop === 'converged',
    iterations: last.k,
  };
}

export type NewtonColumn = 'x' | 'y' | 'f1' | 'f2' | 'detJ';

/** Columns of the table of HU-25 (k and the error are added by the table). */
export const NEWTON_COLUMNS: IterationColumn<NewtonColumn>[] = [
  { key: 'x', label: 'xₖ' },
  { key: 'y', label: 'yₖ' },
  { key: 'f1', label: 'f₁(xₖ, yₖ)' },
  { key: 'f2', label: 'f₂(xₖ, yₖ)' },
  { key: 'detJ', label: 'det J' },
];

/** Rows of the table: k, xₖ, yₖ, f₁, f₂, det(J) and the error. */
export function newtonRows(steps: NewtonStep[]): IterationRow<NewtonColumn>[] {
  return steps.map((step) => ({
    k: step.k,
    values: {
      x: step.x[0],
      y: step.x[1],
      f1: step.F[0],
      f2: step.F[1],
      detJ: step.det,
    },
    error: step.error,
  }));
}
