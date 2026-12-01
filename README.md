# Calculadora de Métodos Numéricos

Calculadora web para el curso de Análisis Numérico. Resuelve sistemas de ecuaciones paso a paso, con la notación de clase, y muestra cada paso en un simulador 3D. Todo se calcula en el navegador: no hay backend ni base de datos.

**App en línea:** https://calculadora-metodos-numericos-gsgf.onrender.com/

## Métodos

| Método | Estado | Qué muestra |
|---|---|---|
| Factorización LU (Doolittle, sin pivoteo) | Disponible | Operaciones `f_q += λ·f_p`, L y U, Ly = b, Ux = y, det(A) y los planos del sistema en cada paso |
| Jacobi | Disponible | Reordenar filas para lograr dominancia, tabla de iteraciones, trayectoria sobre los planos y convergencia |
| Gauss-Seidel y SOR | Disponible | Deslizador de ω (subrelajación, Gauss-Seidel, sobrerrelajación), trayectoria en escalera con Jacobi superpuesto y comparación de Jacobi, Gauss-Seidel y SOR |
| Newton-Raphson 2×2 | Disponible | Jacobiano simbólico, cada iteración como en la diapositiva (F, J, J⁻¹, J⁻¹F), superficies con sus curvas de nivel cero y planos tangentes |

En todos los métodos:
- Las entradas se validan con mensajes en español.
- La solución se verifica con el residuo (‖Ax − b‖∞ < tol).
- Puedes redondear cada paso a n decimales, como se hace en clase.

## Manual de usuario

Explica cómo ingresar los datos, cómo usar cada método con un ejemplo guiado del curso, cómo leer el simulador y la tabla, y qué hacer con cada mensaje de error.

- [Manual en Markdown](docs/manual-usuario.md), para leerlo en GitHub.
- [Manual en PDF](docs/Manual_de_Usuario_Calculadora.pdf), para descargarlo o imprimirlo.

## Correr en local

Requisitos: Node 20.19 o superior (se usa Node 24) y npm.

```bash
npm ci
npm run dev
```

Abre la URL que imprime Vite (por defecto http://localhost:5173).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Revisa los tipos (`tsc -b`) y genera `dist/` |
| `npm run preview` | Sirve `dist/` para probar el build |
| `npm run lint` | Lint y formato con Biome (`biome check .`) |
| `npm run format` | Aplica el formato de Biome |
| `npm run test` | Tests con Vitest y fast-check |
| `npm run test:watch` | Tests en modo observador |
| `npx tsc --noEmit` | Solo revisión de tipos |

## Stack

React, TypeScript (`strict`), Vite y Tailwind CSS. También usa mathjs, Zod, KaTeX y Plotly (cargado de forma diferida), con Biome, Vitest y fast-check como herramientas de desarrollo.

Cada método se arma por capas:
- **Validador:** `src/core/validators`.
- **Algoritmo:** `src/core/math`.
- **Verificador:** `src/core/verifiers`.
- **Tests:** `src/core/__tests__`.
- **Simulación:** `src/visualization`.
- **UI:** `src/modules/<metodo>`.

Los detalles están en [CLAUDE.md](CLAUDE.md).

## Flujo de trabajo

### Ramas

`master` siempre está estable. Cada tarea se hace en una rama nueva desde `master`, con uno de estos prefijos:

| Prefijo | Para qué |
|---|---|
| `feat/` | Funcionalidades |
| `fix/` | Correcciones |
| `test/` | Tests |
| `ci/` | Integración y despliegue |
| `docs/` | Documentación |
| `chore/` | Mantenimiento |

### Commits

Se usa Conventional Commits, con un commit por capa (`feat(lu): add validator`, `feat(lu): add algorithm`…). Cada commit lleva en el pie las historias de usuario que toca:

```
Refs: HU-13, HU-14
```

Si no toca ninguna, el pie dice `Refs: Sin HU`.

### Pull requests

- **Título:** `<tipo>(<alcance>): <resumen> [HU-13..HU-16]`.
- **Cuerpo:** se llena con [la plantilla](.github/pull_request_template.md). La línea `HU:` es obligatoria (`HU-07`, `HU-13, HU-14` o `HU-13 a HU-16`). En ramas `chore/` y `docs/` puede decir `Sin HU`.
- **Checks:** se ejecutan dos y ambos deben pasar antes de mergear.
  - **CI** ([ci.yml](.github/workflows/ci.yml)): lint, tipos, tests y build.
  - **hu-check** ([pr-hu-check.yml](.github/workflows/pr-hu-check.yml)): valida que las HU existan, pone las etiquetas `HU-xx` y comenta sus criterios de aceptación.

### Historias de usuario

Las historias de usuario y sus criterios de aceptación están en [docs/historias-usuario.md](docs/historias-usuario.md). Los ejercicios del curso que sirven de casos de prueba están en [docs/ejercicios-curso.md](docs/ejercicios-curso.md).

## Despliegue

La app se publica como Static Site en Render con el Blueprint [render.yaml](render.yaml), que hace lo siguiente:
- Construye con `npm ci && npm run build` y publica `dist/`.
- Reescribe cualquier ruta a `/index.html`.
- Guarda en caché por un año los archivos de `/assets/*`, que llevan un hash en el nombre.
- Despliega `master` automáticamente solo cuando todos los checks de GitHub del commit pasan.

URL pública: https://calculadora-metodos-numericos-gsgf.onrender.com/
