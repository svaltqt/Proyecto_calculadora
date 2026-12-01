import type { Example } from '@/components/ExamplePicker';
import type { LinearSystem } from '@/core/types';

/** LU-2 to LU-6 of docs/ejercicios-curso.md. */
export const LU_EXAMPLES: Example<LinearSystem>[] = [
  {
    label: 'LU-2 · Ejemplo resuelto en clase',
    description: 'Diapositivas 8 a 10: y = (3, 10, −1) y x = (4, 2, 1).',
    data: {
      A: [
        [2, -3, 1],
        [-4, 9, 2],
        [6, -12, -2],
      ],
      b: [3, 4, -2],
    },
  },
  {
    label: 'LU-3 · Ejercicio',
    description: 'La solución es x = (4, 3, −2).',
    data: {
      A: [
        [-3, 2, 1],
        [-6, 7, 0],
        [6, -7, -1],
      ],
      b: [-8, -3, 5],
    },
  },
  {
    label: 'LU-4 · Ejercicio',
    description: 'La solución es x = (3, −1, −3).',
    data: {
      A: [
        [3, -1, 3],
        [-6, 6, -7],
        [9, 13, 3],
      ],
      b: [1, -3, 5],
    },
  },
  {
    label: 'LU-5 · Semillero de robótica',
    description:
      'Problema de aplicación: 12 sensores, 8 servomotores y 5 placas Arduino.',
    data: {
      A: [
        [1, 1, 1],
        [9, 14, 38],
        [15, 200, 50],
      ],
      b: [25, 410, 2030],
    },
  },
  {
    label: 'LU-6 · Fábrica de muebles',
    description:
      'Da x = (30, −15, 45): un número negativo de sillas. El cálculo es correcto; los datos de la diapositiva probablemente tienen un error.',
    data: {
      A: [
        [5, 2, 4],
        [3, 2, 4],
        [2, 1, 3],
      ],
      b: [300, 240, 180],
    },
  },
];
