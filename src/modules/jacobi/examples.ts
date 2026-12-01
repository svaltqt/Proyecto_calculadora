import type { Example } from '@/components/ExamplePicker';
import type { LinearSystem } from '@/core/types';

/** J-1 to J-3 of docs/ejercicios-curso.md. */
export const JACOBI_EXAMPLES: Example<LinearSystem>[] = [
  {
    label: 'J-1 · Cero en la diagonal (diapositiva 13)',
    description:
      'a₂₂ = 0, así que Jacobi no puede empezar. Al intercambiar las filas 2 y 3 queda dominante y converge a (0.9, 2.1, 3.4).',
    data: {
      A: [
        [6, -2, 1],
        [1, 0, 4],
        [-2, 5, 0],
      ],
      b: [4.6, 14.5, 8.7],
    },
  },
  {
    label: 'J-2 · Ya es dominante',
    description: 'Converge directamente a x = (−1, 3, 5).',
    data: {
      A: [
        [10, 1, 2],
        [4, 6, -1],
        [-2, 3, 8],
      ],
      b: [3, 9, 51],
    },
  },
  {
    label: 'J-3 · Hay que reordenar',
    description:
      'No es dominante en el orden dado; con el orden (fila 3, fila 1, fila 2) sí lo es y converge a (1, −2, −1).',
    data: {
      A: [
        [2, 5, -2],
        [1, -1, -3],
        [3, -1, 1],
      ],
      b: [-6, 6, 4],
    },
  },
];
