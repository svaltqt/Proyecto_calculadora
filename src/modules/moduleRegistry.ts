import { type ComponentType, type LazyExoticComponent, lazy } from 'react';

export type ModuleStatus = 'available' | 'coming-soon';

/**
 * A module page. Register it with React.lazy, e.g.
 * `component: lazy(() => import('@/modules/lu/LuPage'))`, so its code and
 * heavy libraries (mathjs, Plotly) stay out of the initial bundle.
 */
export type ModuleComponent =
  | LazyExoticComponent<ComponentType>
  | ComponentType;

interface ModuleInfo {
  /** Used in the URL: #/<id>. */
  id: string;
  name: string;
  description: string;
  /** LaTeX shown on the home page and on the module page. */
  formula: string;
}

/** An available module must provide its component; a coming-soon one has none. */
export type ModuleEntry = ModuleInfo &
  (
    | { status: 'available'; component: ModuleComponent }
    | { status: 'coming-soon'; component?: undefined }
  );

/** Adding an entry here is enough for it to appear in the menu, the home page and the routes. */
export const modules: ModuleEntry[] = [
  {
    id: 'lu',
    name: 'Factorización LU',
    description:
      'Factoriza A = LU y resuelve Ax = b con sustitución progresiva y regresiva.',
    formula: 'A = LU,\\quad Ly = b,\\quad Ux = y',
    status: 'available',
    component: lazy(() => import('@/modules/lu/LuPage')),
  },
  {
    id: 'jacobi',
    name: 'Jacobi',
    description:
      'Aproxima la solución de Ax = b calculando cada variable con los valores de la iteración anterior.',
    formula:
      'x_i^{(k+1)} = \\frac{1}{a_{ii}}\\Big(b_i - \\sum_{j \\ne i} a_{ij}\\, x_j^{(k)}\\Big)',
    status: 'available',
    component: lazy(() => import('@/modules/jacobi/JacobiPage')),
  },
  {
    id: 'gauss-seidel',
    name: 'Gauss-Seidel y SOR',
    description:
      'Usa cada valor nuevo apenas se calcula. Con ω distinto de 1 se convierte en SOR.',
    formula:
      'x_i^{(k+1)} = (1-\\omega)\\, x_i^{(k)} + \\frac{\\omega}{a_{ii}}\\Big(b_i - \\sum_{j<i} a_{ij}\\, x_j^{(k+1)} - \\sum_{j>i} a_{ij}\\, x_j^{(k)}\\Big)',
    status: 'available',
    component: lazy(() => import('@/modules/sor/SorPage')),
  },
  {
    id: 'newton',
    name: 'Newton-Raphson 2×2',
    description:
      'Resuelve un sistema no lineal de dos ecuaciones usando el Jacobiano en cada paso.',
    formula:
      '\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - J\\big(\\mathbf{x}^{(k)}\\big)^{-1} F\\big(\\mathbf{x}^{(k)}\\big)',
    status: 'available',
    component: lazy(() => import('@/modules/newton/NewtonPage')),
  },
];

export function findModule(id: string): ModuleEntry | undefined {
  return modules.find((module) => module.id === id);
}
