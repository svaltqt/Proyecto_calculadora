import { latexNumber, systemLatex } from '@/core/latex';
import type { LuSolution, LuStep } from '@/core/math/lu';
import type { LinearSystem, MethodResult } from '@/core/types';
import { variableNames } from '@/core/variables';

/** A number for a formula: up to 6 significant digits, × 10ⁿ when tiny. */
const tex = (value: number) => latexNumber(Number(value.toPrecision(6)));
/** A number inside a sentence. */
const text = (value: number) =>
  String(Number(value.toPrecision(6))).replace('-', '−');

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (i: number) =>
  String(i + 1).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)]);

/**
 * "¿Qué estoy viendo?" for slider position k (HU-12): 0 is the original
 * system, k is the k-th row operation with its λ and multiplier.
 */
export function explainLuStep(
  input: LinearSystem,
  result: MethodResult<LuSolution, LuStep>,
  k: number,
): { tex: string; text: [string] | [string, string] } {
  if (k === 0 || result.steps.length === 0) {
    return {
      tex: systemLatex(input.A, input.b, variableNames(input.A.length)),
      text:
        result.steps.length === 0
          ? [
              'A ya es triangular superior: no hace falta ninguna operación, así que U = A y L = I.',
            ]
          : [
              'Es el sistema original. Cada operación le suma a una fila otra fila multiplicada por λ, y así anula un elemento debajo de la diagonal.',
              input.A.length <= 3
                ? `Las operaciones no cambian la solución: en el simulador ${input.A.length === 3 ? 'los planos' : 'las rectas'} se transforman, pero siguen cortándose en el mismo punto.`
                : 'Las operaciones no cambian la solución del sistema.',
            ],
    };
  }

  const step = result.steps[k - 1];
  const before = k === 1 ? input.A : result.steps[k - 2].matrix;
  const { pivotRow: p, targetRow: q, lambda, multiplier } = step;
  const a = before[q][p];
  const pivot = before[p][p];
  return {
    tex: `${step.operation},\\qquad \\lambda = -\\frac{a_{${q + 1}${p + 1}}}{a_{${p + 1}${p + 1}}} = -\\frac{${tex(a)}}{${tex(pivot)}} = ${tex(lambda)},\\qquad L_{${q + 1},${p + 1}} = -\\lambda = ${tex(multiplier)}`,
    text: [
      `A la fila ${q + 1} se le suma la fila ${p + 1} multiplicada por λ = ${text(lambda)}; así el elemento de la fila ${q + 1}, columna ${p + 1} queda en 0.`,
      `El multiplicador L${sub(q)},${sub(p)} = −λ = ${text(multiplier)} se guarda en L, debajo de la diagonal.`,
    ],
  };
}
