import type { z } from 'zod';
import {
  maxIterSchema,
  omegaSchema,
  PARAM_DEFAULTS,
  TOL_DECIMALS,
  tolDecimalsSchema,
  tolSchema,
} from '@/core/validators/params';

export interface ParamField {
  label: string;
  help: string;
  rangeText: string;
  schema: z.ZodType<number>;
  defaultValue: number;
}

/** Labels, help and limits for the shared parameters. Spread into <ParamInput>. */
export const PARAM_FIELDS = {
  tol: {
    label: 'Tolerancia',
    help: 'El método se detiene cuando el error entre dos iteraciones es menor o igual que este valor.',
    rangeText: 'Entre 1e-15 y 0.1',
    schema: tolSchema,
    defaultValue: PARAM_DEFAULTS.tol,
  },
  tolDecimals: {
    label: 'Decimales exactos',
    help: 'Como en clase: con n decimales exactos la tolerancia es 0.5·10⁻ⁿ (4 decimales → 0.00005).',
    rangeText: `Entero entre ${TOL_DECIMALS.min} y ${TOL_DECIMALS.max}`,
    schema: tolDecimalsSchema,
    defaultValue: TOL_DECIMALS.default,
  },
  maxIter: {
    label: 'Iteraciones máximas',
    help: 'Si el método no converge en este número de iteraciones, se detiene y lo indica.',
    rangeText: 'Entero entre 1 y 1000',
    schema: maxIterSchema,
    defaultValue: PARAM_DEFAULTS.maxIter,
  },
  omega: {
    label: 'Factor de relajación ω',
    help: 'Con ω < 1 se subrelaja, con ω = 1 es Gauss-Seidel y con ω > 1 se sobrerrelaja.',
    rangeText: 'Mayor que 0 y menor que 2',
    schema: omegaSchema,
    defaultValue: PARAM_DEFAULTS.omega,
  },
} as const satisfies Record<string, ParamField>;
