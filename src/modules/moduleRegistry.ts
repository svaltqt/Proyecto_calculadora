import type { ComponentType } from 'react';

export type ModuleStatus = 'available' | 'coming-soon';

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
    | { status: 'available'; component: ComponentType }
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
    status: 'coming-soon',
  },
  {
    id: 'jacobi',
    name: 'Jacobi',
    description:
      'Aproxima la solución de Ax = b calculando cada variable con los valores de la iteración anterior.',
    formula:
      'x_i^{(k+1)} = \\frac{1}{a_{ii}}\\Big(b_i - \\sum_{j \\ne i} a_{ij}\\, x_j^{(k)}\\Big)',
    status: 'coming-soon',
  },
  {
    id: 'gauss-seidel',
    name: 'Gauss-Seidel y SOR',
    description:
      'Usa cada valor nuevo apenas se calcula. Con ω distinto de 1 se convierte en SOR.',
    formula:
      'x_i^{(k+1)} = (1-\\omega)\\, x_i^{(k)} + \\frac{\\omega}{a_{ii}}\\Big(b_i - \\sum_{j<i} a_{ij}\\, x_j^{(k+1)} - \\sum_{j>i} a_{ij}\\, x_j^{(k)}\\Big)',
    status: 'coming-soon',
  },
  {
    id: 'newton',
    name: 'Newton-Raphson 2×2',
    description:
      'Resuelve un sistema no lineal de dos ecuaciones usando el Jacobiano en cada paso.',
    formula:
      '\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - J\\big(\\mathbf{x}^{(k)}\\big)^{-1} F\\big(\\mathbf{x}^{(k)}\\big)',
    status: 'coming-soon',
  },
];

export function findModule(id: string): ModuleEntry | undefined {
  return modules.find((module) => module.id === id);
}
