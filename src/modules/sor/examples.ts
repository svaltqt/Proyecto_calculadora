import type { Example } from '@/components/ExamplePicker';
import type { LinearSystem } from '@/core/types';
import {
  PARAM_DEFAULTS,
  toleranceFromDecimals,
} from '@/core/validators/params';

/** A preloaded exercise with the ω, x⁽⁰⁾ and tolerance of its statement. */
export interface SorExample {
  system: LinearSystem;
  omega: number;
  /** x⁽⁰⁾ as typed in the inputs. */
  x0: string[];
  tol: number;
  /** When the statement gives "n decimales", the tolerance is 0.5·10⁻ⁿ. */
  decimals?: number;
}

const ZERO = ['0', '0', '0'];
const ONES = ['1', '1', '1'];

/** GS-1, GS-2, GS-4 and SOR-1 to SOR-3 of docs/ejercicios-curso.md. */
export const SOR_EXAMPLES: Example<SorExample>[] = [
  {
    label: 'GS-1 · Hay que reordenar',
    description:
      'No es dominante en el orden dado; con el orden (fila 3, fila 2, fila 1) sí lo es y converge a (1, 4, 3).',
    data: {
      system: {
        A: [
          [2, 2, -6],
          [-3, -5, 1],
          [7, 1, -2],
        ],
        b: [-8, -20, 5],
      },
      omega: 1,
      x0: ZERO,
      tol: PARAM_DEFAULTS.tol,
    },
  },
  {
    label: 'GS-2 · Ya es dominante',
    description:
      'Gauss-Seidel converge directamente, con coeficientes negativos en la diagonal.',
    data: {
      system: {
        A: [
          [12, 3, -5],
          [3, -8, -3],
          [5, 4, -12],
        ],
        b: [1, 1, 3],
      },
      omega: 1,
      x0: ZERO,
      tol: PARAM_DEFAULTS.tol,
    },
  },
  {
    label: 'GS-4 · Compañía de electrónica',
    description:
      'Problema de aplicación ya dominante: x ≈ (99.803922, 37.205882, 87.156863).',
    data: {
      system: {
        A: [
          [8, 2, 1],
          [2, 6, 1],
          [1, 2, 5],
        ],
        b: [960, 510, 610],
      },
      omega: 1,
      x0: ZERO,
      tol: PARAM_DEFAULTS.tol,
    },
  },
  {
    label: 'SOR-1 · ω = 1.25, 7 decimales',
    description:
      'Ejemplo resuelto de SOR desde x⁽⁰⁾ = (1, 1, 1): sobrerrelaja y converge a (3, 4, −5).',
    data: {
      system: {
        A: [
          [4, 3, 0],
          [3, 4, -1],
          [0, -1, 4],
        ],
        b: [24, 30, -24],
      },
      omega: 1.25,
      x0: ONES,
      tol: toleranceFromDecimals(7),
      decimals: 7,
    },
  },
  {
    label: 'SOR-2 · ω = 1.2, tol < 0.02',
    description:
      'Con una tolerancia gruesa bastan pocas iteraciones para acercarse a (4, −2, 2).',
    data: {
      system: {
        A: [
          [4, 1, -1],
          [-1, 3, 1],
          [2, 2, 5],
        ],
        b: [12, -8, 14],
      },
      omega: 1.2,
      x0: ONES,
      tol: 0.02,
    },
  },
  {
    label: 'SOR-3 · ω = 1.2, tol < 0.01',
    description:
      'La fila 2 no es estrictamente dominante (|3| < |3| + |1|): aparece la advertencia, pero converge.',
    data: {
      system: {
        A: [
          [3, 1, 1],
          [3, 3, 1],
          [1, 1, 5],
        ],
        b: [4, 0, 5],
      },
      omega: 1.2,
      x0: ZERO,
      tol: 0.01,
    },
  },
];

/** ω when the page opens and the value «Restablecer» goes back to (HU-05). */
export const SOR_DEFAULT_OMEGA: number = PARAM_DEFAULTS.omega;

/**
 * What the page shows when it opens: the system of GS-4 with the default
 * ω = 1.25 (HU-05). The examples keep their own ω: loading a GS exercise
 * still sets ω = 1.
 */
export function initialSorSettings(): SorExample {
  const { data } = SOR_EXAMPLES[2];
  return { ...data, omega: SOR_DEFAULT_OMEGA };
}
