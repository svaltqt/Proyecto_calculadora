---
name: nuevo-modulo-numerico
description: Crea un módulo de método numérico completo (validador, algoritmo, verificador, tests, UI) siguiendo la arquitectura de 4 capas, con un commit por capa en una rama feat/. Úsala al agregar LU, Jacobi, Gauss-Seidel/SOR, Newton 2x2 u otro método.
---

# Nuevo módulo numérico

Sigue estos pasos en orden. Cada paso es un commit, y cada commit termina con el pie `Refs: HU-xx` de las HU que toca.

0. Lee las HU del método en `docs/historias-usuario.md`. Luego:
   `git checkout master && git pull && git checkout -b feat/<metodo>`
1. **Validador** en `src/core/validators/<metodo>.ts`
   - Esquema Zod para todas las entradas (dimensiones, valores finitos, tolerancia > 0, iteraciones máximas entero > 0).
   - Separa los **errores** (bloquean el cálculo) de las **advertencias** (dejan calcular, por ejemplo falta de dominancia diagonal).
   - Commit: `feat(<metodo>): add validator`
2. **Algoritmo** en `src/core/math/<metodo>.ts`
   - Función pura que recibe la entrada ya validada y devuelve `MethodResult`.
   - Guarda cada paso o iteración para mostrarlo en la tabla.
   - Reutiliza `matrix.ts`. Nunca lances errores sin mensaje.
   - Commit: `feat(<metodo>): add algorithm`
3. **Verificador** en `src/core/verifiers/<metodo>.ts`
   - Recibe la entrada y el resultado. Devuelve `{ ok, residual, tolerance }`.
   - Commit: `feat(<metodo>): add verifier`
4. **Tests** en `src/core/__tests__/<metodo>.test.ts`
   - Al menos un caso con solución conocida, un caso inválido y una propiedad fast-check (genera matrices diagonalmente dominantes y comprueba que el verificador pasa).
   - Ejecuta `npm run test`.
   - Commit: `test(<metodo>): add unit and property tests`
5. **Simulación** en `src/visualization/<metodo>.ts`
   - Función pura `(input, result, step) => trazas de Plotly`, según la HU del simulador del método.
   - Reutiliza `visualization/common.ts` (planos, superficies, rangos).
   - Tests de forma: número de trazas y puntos, y que la trayectoria termine en la solución.
   - Commit: `feat(<metodo>): add 3d simulation data`
6. **UI** en `src/modules/<metodo>/` y regístrala en `moduleRegistry.ts`
   - Usa los componentes compartidos: MatrixInput o EquationEditor, IterationTable, VerificationBadge, Plot3D, StepPlayer, ConvergenceChart.
   - Muestra errores y advertencias del validador, la tabla de pasos, el simulador sincronizado y la insignia.
   - Si está disponible, usa la skill frontend-design para el estilo.
   - Commit: `feat(<metodo>): add ui`
7. Ejecuta `npm run lint && npx tsc --noEmit && npm run test && npm run build`.
   Lista los commits de la rama y prepara el PR: título `feat(<metodo>): … [HU-a..HU-b]` y cuerpo con la plantilla, línea `HU:` incluida.
   Detente. No hagas merge a `master`.
