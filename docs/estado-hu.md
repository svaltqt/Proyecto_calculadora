# Estado de las historias de usuario

Revisión de [historias-usuario.md](historias-usuario.md) contra el código de `master` (commit `ef196ae`, después del PR #25) y los PR mergeados, hecha el 1 de diciembre de 2026. Cada criterio de aceptación se comprobó en el código o en la app, no solo en el título del PR.

**Resumen:** 29 HU completas, 2 parciales (HU-05 y HU-31) y ninguna pendiente.

| Estado | Significa |
|---|---|
| Completa | Se cumplen todos los criterios de aceptación. |
| Parcial | Está implementada, pero falta al menos un criterio. |
| Pendiente | No está implementada. |

## Tabla

| HU | Prioridad | Estado | PR | Qué falta |
|---|---|---|---|---|
| HU-01 · Navegar entre métodos | M | Completa | #11 | — |
| HU-02 · Editor de matriz y vector | M | Completa | #13 | — |
| HU-03 · Sistema lineal como ecuaciones | D | Completa | #13 | — |
| HU-04 · Editor asistido de ecuaciones | M | Completa | #14, #17 | — |
| HU-05 · Parámetros con valores por defecto | M | Parcial | #11, #22, #23 | ω empieza en 1 y su valor por defecto es 1 (pide 1.25). En Newton, x⁽⁰⁾ empieza en (1.5, 3.5) (pide 0). Detalle abajo. |
| HU-06 · Tabla de pasos e iteraciones | M | Completa | #11 | — |
| HU-07 · Insignia de verificación | M | Completa | #11 | — |
| HU-08 · Ejemplos precargados | D | Completa | #13, #19, #22, #23, #24 | — |
| HU-09 · Gráfica 3D interactiva | M | Completa | #18, #25 | — |
| HU-10 · Animación paso a paso | M | Completa | #18 | — |
| HU-11 · Gráfica de convergencia | M | Completa | #18, #25 | — |
| HU-12 · Panel «¿Qué estoy viendo?» | D | Completa | #18, #19, #22, #23, #24 | — |
| HU-13 · Resolver Ax = b con LU | M | Completa | #19 | — |
| HU-14 · Eliminación paso a paso | M | Completa | #19 | — |
| HU-15 · Simulador LU | M | Completa | #19 | — |
| HU-16 · Verificación LU | M | Completa | #10, #19 | — |
| HU-17 · Resolver con Jacobi | M | Completa | #22 | — |
| HU-18 · Simulador Jacobi | M | Completa | #22 | — |
| HU-19 · Verificación Jacobi | M | Completa | #10, #22 | — |
| HU-20 · Resolver con Gauss-Seidel/SOR | M | Completa | #23 | — |
| HU-21 · Simulador Gauss-Seidel/SOR | M | Completa | #23 | — |
| HU-22 · Comparar los métodos iterativos | D | Completa | #23, #25 | — |
| HU-23 · Verificación Gauss-Seidel/SOR | M | Completa | #10, #23 | — |
| HU-24 · Ecuaciones y Jacobiano | M | Completa | #24 | — |
| HU-25 · Iterar con Newton | M | Completa | #24 | — |
| HU-26 · Simulador Newton | M | Completa | #24 | — |
| HU-27 · Verificación Newton | M | Completa | #24 | — |
| HU-28 · Integración continua | M | Completa | #12, #20 | — |
| HU-29 · Despliegue en Render | M | Completa | #21 | — |
| HU-30 · Reordenar filas | M | Completa | #22 | — |
| HU-31 · Redondeo como en clase | D | Parcial | #19, #22, #23, #24 | En N-1, la iteración 2 da (1.9987, 3.0023), no (1.999, 3.0022) como en la diapositiva. Detalle abajo. |

El PR #22 («Feat/jacobi») no lleva las HU en el título; por sus commits cubre HU-17 a HU-19 y HU-30, y añade a HU-05 la tolerancia en n decimales y el punto inicial x⁽⁰⁾. El PR #10 aporta las utilidades de `matrix.ts` (residuo y normas) que usan los verificadores.

## Criterios que faltan

### HU-05 · Parámetros con valores por defecto
- **ω por defecto.** El criterio pide ω = 1.25. `PARAM_DEFAULTS.omega` sí vale 1.25, pero la página de Gauss-Seidel/SOR abre con el ejemplo GS-4 y ω = 1. Además, su campo de ω usa `defaultValue={1}`, así que muestra «Por defecto, 1» y el botón **Restablecer** vuelve a 1 (`src/modules/sor/SorPage.tsx`). Para cumplirlo, ese campo debe usar 1.25 como valor por defecto. Que la página abra en ω = 1 (Gauss-Seidel) se puede mantener o no; conviene decidirlo.
- **x⁽⁰⁾ por defecto.** El criterio pide x⁽⁰⁾ = 0. Jacobi y Gauss-Seidel/SOR empiezan en 0, pero Newton abre con el ejemplo N-1 cargado y x⁽⁰⁾ = (1.5, 3.5). El botón **Restablecer a 0** existe en los tres métodos. Para cumplirlo al pie de la letra, Newton debería empezar en 0, o el criterio debería aceptar que un ejemplo precargado traiga su propio x⁽⁰⁾. En N-1, x⁽⁰⁾ = (0, 0) no sirve porque J(0, 0) es singular.

Los demás criterios se cumplen: la tolerancia por valor o por n decimales (tol = 0.5·10⁻ⁿ), x⁽⁰⁾ editable con expresiones como `pi/9`, el ícono ⓘ en cada parámetro y los mensajes de Zod para valores fuera de rango.

### HU-31 · Redondeo como en clase
- El interruptor existe en LU, Jacobi, Gauss-Seidel/SOR y Newton, está apagado por defecto y redondea cada paso intermedio a los decimales de la tabla.
- **Falta:** el criterio pide reproducir N-1 de la diapositiva, donde la iteración 2 da (1.999, 3.0022). La app reproduce exactamente la iteración 1, (2.0360, 2.8439), pero en la iteración 2 da (1.9987, 3.0023): una diferencia de (−0.0003, +0.0001). Parece que la diapositiva redondea a menos decimales en algún paso intermedio. El test `newton.test.ts` documenta la diferencia.
- Para cerrarla hay dos caminos: averiguar qué redondeo usa la diapositiva y reproducirlo, o ajustar el criterio a «se acerca a la diapositiva con un error menor que 5·10⁻⁴».

## Observaciones (no cambian el estado)
- **HU-28:** el criterio menciona `tsc --noEmit`; el CI ejecuta `npx tsc -b`, que hace la misma revisión de tipos en modo build. El criterio y la HU-29 dicen `main`, pero la rama estable del repositorio es `master`.
- **HU-30:** la forma del curso D X⁽ᵏ⁺¹⁾ = (D − A) X⁽ᵏ⁾ + B es la de Jacobi y se muestra en su página. En Gauss-Seidel/SOR se usa el mismo botón **Reordenar filas**, sin esa forma.
- **HU-06:** el componente `IterationTable` usa 6 decimales si nadie le pasa el valor, pero las cuatro páginas le pasan 4, que es lo que pide el criterio.
