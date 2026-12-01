import type { Example } from '@/components/ExamplePicker';

/** A preloaded system with the initial point of its statement. */
export interface NewtonExample {
  equations: [string, string];
  /** (x₀, y₀) as typed; expressions such as pi/9 are allowed. */
  x0: [string, string];
}

/** N-1 to N-6 of docs/ejercicios-curso.md. */
export const NEWTON_EXAMPLES: Example<NewtonExample>[] = [
  {
    label: 'N-1 · Ejemplo resuelto (diapositivas 5 a 7)',
    description:
      'Desde (1.5, 3.5) llega a (2, 3) en pocas iteraciones; la primera da (2.0360, 2.8439), como en clase.',
    data: {
      equations: ['x^2 + xy - 10 = 0', 'y + 3xy^2 = 57'],
      x0: ['1.5', '3.5'],
    },
  },
  {
    label: 'N-2 · Seno y coseno',
    description:
      'Mezcla un polinomio con funciones trigonométricas; desde (1, 1) converge a (1.3517, 1.4694).',
    data: {
      equations: ['x^2 + y^3 = 5', 'x sen(x) - y cos(x) - 1 = 0'],
      x0: ['1', '1'],
    },
  },
  {
    label: 'N-3 · Con logaritmo',
    description:
      'ln(xy) solo existe con xy > 0. Desde (2, 2) converge a (3.1022, 0.8544); prueba un x₀ negativo para ver el aviso.',
    data: {
      equations: ['ln(xy) + x^2 y^2 = 8', 'x^2 - y^3 = 9'],
      x0: ['2', '2'],
    },
  },
  {
    label: 'N-4 · Problema: mezcla química',
    description:
      'Una circunferencia y una exponencial; desde (1, 1) se cortan en (1.0042, 1.7296).',
    data: {
      equations: ['x^2 + y^2 = 4', 'e^x - y = 1'],
      x0: ['1', '1'],
    },
  },
  {
    label: 'N-5 · Ángulos θ₁ y θ₂',
    description:
      'Con x = θ₁ e y = θ₂, desde (π/9, π/6) converge a (0, π/4). El punto inicial se escribe como expresión.',
    data: {
      equations: [
        '2cos(x) - sqrt(2) cos(y) = 1',
        '2sen(x) - sqrt(2) sen(y) = -1',
      ],
      x0: ['pi/9', 'pi/6'],
    },
  },
  {
    label: 'N-6 · Balizas',
    description:
      'Dos circunferencias de radios 3.6 y 4.1. La diapositiva no da x⁽⁰⁾; desde (2, 3) llega a (1.1505, 3.4112).',
    data: {
      equations: ['x^2 + y^2 = 3.6^2', '(x - 5)^2 + (y - 2)^2 = 4.1^2'],
      x0: ['2', '3'],
    },
  },
];
