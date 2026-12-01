# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

The app is not scaffolded yet: there is no `package.json` or `src/`. The source of truth for scope, tech decisions and acceptance criteria is [docs/historias-usuario.md](docs/historias-usuario.md) (user stories HU-01…HU-29, in Spanish). Read the relevant HU before implementing a feature and use its acceptance criteria (Dado / Cuando / Entonces) as the test cases.

## What it is

A web calculator for a Numerical Analysis course that solves exercises **and shows how each method works**. It covers four methods: LU factorization, Jacobi, Gauss-Seidel/SOR, and Newton-Raphson for 2×2 nonlinear systems. Each method has a step table, a verification badge and an interactive 3D simulator.

## Stack (decided in the user stories)

- React + TypeScript + Vite, hash routing (`#/lu`, `#/jacobi`, …)
- `mathjs` for parsing expressions, symbolic derivatives (Jacobian) and LaTeX (`node.toTex()`)
- KaTeX for rendering math
- Plotly.js (`react-plotly.js` + `plotly.js-dist-min`), **lazy-loaded with `React.lazy`** and only mounted when the user opens the Simulador tab
- Zod for parameter and input validation
- Vitest + fast-check for tests, Biome for lint and format
- Deployment: Render, auto-deploys on merge to `main`

## Commands

CI (HU-28) runs these on every PR, and all four must pass:

```
npx biome check .
npx tsc --noEmit
npx vitest run
npx vite build
```

To run a single test: `npx vitest run path/to/file.test.ts -t "test name"`.

## Architecture

- **Module registry:** the methods are registered in `moduleRegistry.ts`. Adding an entry there must be enough for a method to appear in the menu and routing, with no other code changes (HU-01).
- **Layers per method:** each method is split into **validator → algorithm → verifier**.
  - The validator uses Zod. It blocks invalid input with a Spanish message, or only warns (e.g. a matrix that is not diagonally dominant in Jacobi).
  - The algorithm returns the full list of steps and iterations, not just the result, because the table, the animation and the explanation panel all read from those steps.
  - The verifier computes the residual norms shown in the Verificado / No verificado badge.
  - Gauss-Seidel/SOR reuses Jacobi's validator rules and adds 0 < ω < 2.
- **Visualization data** lives in pure functions in `src/visualization/<method>.ts`, separate from the UI. They take the steps and return Plotly traces (planes, surfaces, trajectories, zero level curves, tangent planes) and have shape tests (number of points, ranges).
- **Shared step index:** the 3D plot, the iteration table and the "¿Qué estoy viendo?" panel stay synchronized on one current step `k` (HU-06, HU-10, HU-12).
- **Shared UI components:** the matrix/vector editor, the assisted equation editor and the parameter inputs (defaults: tol = 1e-6, maxIter = 100, ω = 1.25) are used by all methods.

## Method-specific details that are easy to get wrong

- **LU:** stop with an error when a pivot uᵢᵢ = 0 and say which row. Verify both ‖LU − A‖∞ and ‖Ax − b‖∞. In the simulator, the planes change as elimination progresses but must keep intersecting at the same point. When a plane's z coefficient ≈ 0, solve for the variable with the largest coefficient so the plane is still drawn. For n > 3, show heatmaps of L and U instead of the 3D plot.
- **Jacobi / Gauss-Seidel / SOR:** the error is ‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞. Gauss-Seidel's trajectory is drawn as a staircase with one coordinate updated per sub-step, so the algorithm must record the sub-steps.
- **Newton 2×2:** take partial derivatives symbolically with mathjs and solve each step with the analytic 2×2 inverse. If |det J| < 1e-12, stop with "Jacobiano singular en (xₖ, yₖ): prueba otro punto inicial". Expressions may only use x and y, and implicit multiplication (`2x`, `3xy`, `x(y+1)`) must be accepted.

## Conventions

- **Language:** the UI and all user-facing messages are in **Spanish**. Code (identifiers, comments) is in **English**.
- **Definition of done for each HU:**
  - The validator, algorithm and verifier have tests, including at least one fast-check property.
  - The visualization functions have shape tests.
  - Biome, tsc and Vitest pass.
- **Commits** follow Conventional Commits, with one commit per layer.
- **Branches** follow the map at the end of the user stories doc, e.g. `feat/lu` covers HU-13…16 and `feat/newton-2x2` covers HU-24…27.
- **Non-functional requirements:**
  - With n ≤ 6 and maxIter ≤ 1000, a computation takes under 100 ms, and the 3D plot must not block the UI.
  - The app works on phones; on narrow screens the plot goes below the table.
  - Everything is keyboard-navigable, and surfaces are told apart by the legend, not only by color.
