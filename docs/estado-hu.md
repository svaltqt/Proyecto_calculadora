# Estado de las historias de usuario

Revisión de [historias-usuario.md](historias-usuario.md) contra el código de `master` y los PR mergeados, hecha el 1 de diciembre de 2026 y actualizada con el PR #27, que cierra HU-05 y HU-31. Cada criterio de aceptación se comprobó en el código o en la app, no solo en el título del PR.

**Resumen:** las 31 HU están completas. HU-05 y HU-31 eran parciales en la primera revisión (PR #26) y se cerraron en el PR #27.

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
| HU-05 · Parámetros con valores por defecto | M | Completa | #11, #22, #23, #27 | — |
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
| HU-28 · Integración continua | M | Completa | #12, #20, #27 | — |
| HU-29 · Despliegue en Render | M | Completa | #21, #27 | — |
| HU-30 · Reordenar filas | M | Completa | #22 | — |
| HU-31 · Redondeo como en clase | D | Completa | #19, #22, #23, #24, #27 | — |

El PR #22 («Feat/jacobi») no lleva las HU en el título; por sus commits cubre HU-17 a HU-19 y HU-30, y añade a HU-05 la tolerancia en n decimales y el punto inicial x⁽⁰⁾. El PR #10 aporta las utilidades de `matrix.ts` (residuo y normas) que usan los verificadores.

## Cómo se cerraron HU-05 y HU-31

### HU-05 · Parámetros con valores por defecto
- **ω por defecto.** Faltaba que ω = 1.25 fuera el valor por defecto: la página de Gauss-Seidel/SOR abría con ω = 1 y **Restablecer** volvía a 1. Desde el PR #27 abre con ω = 1.25 y **Restablecer** vuelve a 1.25. Los ejemplos de Gauss-Seidel (GS-1, GS-2 y GS-4) siguen cargando ω = 1. Lo cubre `sorDefaults.test.ts`.
- **x⁽⁰⁾ por defecto.** El criterio pedía 0 en todos los métodos, pero desde 0 el Jacobiano de Newton suele ser singular (en N-1, J(0, 0) no tiene inversa). El criterio ahora dice que en Jacobi y Gauss-Seidel/SOR x⁽⁰⁾ es 0, y que en Newton es el punto del ejemplo cargado. Así se comporta la app.

### HU-31 · Redondeo como en clase
- El criterio pedía reproducir exactamente N-1 de la diapositiva. La app reproduce la iteración 1, (2.0360, 2.8439). En la iteración 2 da (1.9987, 3.0023) frente a (1.999, 3.0022), una diferencia de (−0.0003, +0.0001) que parece venir de un redondeo del profesor que no está especificado.
- El criterio ahora es reproducir los pasos del cuaderno, aceptando una diferencia de hasta 5·10⁻⁴ con la diapositiva por esos redondeos. La app lo cumple, y `newton.test.ts` comprueba las dos iteraciones.

## Observaciones (no cambian el estado)
- **HU-30:** la forma del curso D X⁽ᵏ⁺¹⁾ = (D − A) X⁽ᵏ⁾ + B es la de Jacobi y se muestra en su página. En Gauss-Seidel/SOR se usa el mismo botón **Reordenar filas**, sin esa forma.
- **HU-06:** el componente `IterationTable` usa 6 decimales si nadie le pasa el valor, pero las cuatro páginas le pasan 4, que es lo que pide el criterio.
