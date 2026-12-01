# Calculadora de Métodos Numéricos
 
Calculadora web de métodos numéricos para el curso de Análisis Numérico.
Todo se calcula en el navegador (sin backend ni base de datos).
 
## Stack
- React + TypeScript (`strict`) + Vite + Tailwind CSS
- mathjs (parse, derivative, toTex) · Zod (validación de entradas)
- Plotly (`react-plotly.js` + `plotly.js-dist-min`, carga diferida) para el simulador 3D · KaTeX para renderizar ecuaciones
- Biome (lint + formato) · Vitest + fast-check (tests)
- GitHub Actions (CI) + Render (Static Site)
## Módulos
LU · Jacobi · Gauss-Seidel/SOR · Newton-Raphson 2×2
 
## Arquitectura (4 capas por módulo)
- `src/core/math/<metodo>.ts`: algoritmo puro, sin React. Devuelve `MethodResult` (solución, pasos, advertencias).
- `src/core/validators/<metodo>.ts`: precondiciones con Zod. Si la entrada es inválida, devuelve un error claro en español.
- `src/core/verifiers/<metodo>.ts`: postcondiciones. Comprueba que el residuo sea menor que la tolerancia.
- `src/core/__tests__/<metodo>.test.ts`: tests deterministas más propiedades con fast-check.
- `src/core/parsers/`: conversión de ecuaciones de texto a matrices o expresiones (puro, con tests).
- `src/visualization/<metodo>.ts`: funciones puras que convierten un `MethodResult` en trazas de Plotly (planos, superficies, trayectorias). Sin React.
- `src/modules/<metodo>/`: UI del módulo, registrada en `src/modules/moduleRegistry.ts`.
- `src/components/`: componentes compartidos (MatrixInput, VectorInput, IterationTable, VerificationBadge).
Reglas:
- `core/` nunca importa nada de React ni de `modules/`.
- Usa las utilidades de `src/core/math/matrix.ts` en vez de reescribir normas o sustituciones.
- Sin `any`. Los tipos compartidos están en `src/core/types.ts`.
## Comandos
- `npm run dev` · `npm run build`
- `npm run lint`: `biome check .`
- `npm run format`: `biome format --write .`
- `npm run test`: `vitest run`
- `npx tsc --noEmit`
Antes de cada commit, ejecuta lint, tsc y test. Todo debe pasar.
 
## Git
- `master` siempre está estable. Cada tarea se hace en una rama nueva desde `master`.
- Prefijos de rama: `chore/`, `feat/`, `test/`, `ci/`, `fix/`, `docs/`.
- Conventional Commits, un commit por capa:
  `feat(lu): add validator`, `feat(lu): add algorithm`, `feat(lu): add verifier`,
  `test(lu): add property tests`, `feat(lu): add ui`.
- Cada commit lleva en el pie las HU que toca: `Refs: HU-13` (o `Refs: HU-13, HU-14`).
- Título del PR: `<tipo>(<alcance>): <resumen> [HU-13..HU-16]`.
- Cuerpo del PR: llena `.github/pull_request_template.md`. La línea `HU:` es obligatoria (en `chore/` y `docs/` puede decir "Sin HU").
  El workflow `pr-hu-check` falla si falta o si cita una HU que no existe.
- No hagas push ni merge a `master` sin que yo lo pida.
## Requisitos
Las historias de usuario están en `docs/historias-usuario.md`. Léelas antes de implementar y cumple sus criterios de aceptación.
 
## Forma de trabajo
- Haz solo el paso que te pida. No adelantes pasos futuros.
- Al terminar: resume qué cambió, lista los commits y detente.
- Textos de la UI y mensajes de error en español; código e identificadores en inglés.
 