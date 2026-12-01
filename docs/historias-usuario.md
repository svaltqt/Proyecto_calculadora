# Historias de usuario — Calculadora de Métodos Numéricos

**Usuario principal:** estudiante de Análisis Numérico que quiere resolver ejercicios y **entender** cómo trabaja cada método.
**Formato:** *Como … quiero … para …* más criterios de aceptación (Dado / Cuando / Entonces).
**Prioridad:** **M** = obligatoria · **D** = deseable.

## Decisiones técnicas que salen de estas HU

| Necesidad | Decisión |
|---|---|
| Gráficas 3D (ejes x, y, z, rotar, zoom, animar) | **Plotly.js** (`react-plotly.js` + `plotly.js-dist-min`), cargado de forma diferida (`React.lazy`) para no inflar la carga inicial |
| Mostrar ecuaciones bonitas | **KaTeX**, con el LaTeX generado por `mathjs` (`node.toTex()`) |
| Escribir ecuaciones sin teclear todo | Paleta de botones, plantillas y vista previa en vivo (HU-04). MathLive queda como mejora futura |
| Datos de las gráficas | Funciones puras en `src/visualization/<metodo>.ts`, testeables, separadas de la UI |

---

## Épica 0 — Experiencia común

### HU-01 · Navegar entre métodos · M
Como estudiante quiero un menú con los 4 métodos para cambiar de uno a otro sin recargar la página.
- Dado que abro la app, entonces veo el menú con LU, Jacobi, Gauss-Seidel/SOR y Newton 2×2.
- Cuando elijo un método, entonces se carga su módulo y la URL cambia (`#/lu`, `#/jacobi`…).
- Cuando agrego un módulo nuevo en `moduleRegistry.ts`, entonces aparece en el menú sin tocar otro código.

### HU-02 · Editor de matriz y vector · M
Como estudiante quiero llenar A y b en una cuadrícula para no escribir la matriz como texto.
- Puedo elegir n entre 2 y 6. La cuadrícula se ajusta y conserva los valores que ya había.
- Me muevo con Tab y Enter, y con las flechas entre celdas.
- Puedo **pegar** un bloque copiado de Excel o Google Sheets y se reparte en las celdas.
- Las celdas con valores no numéricos se marcan en rojo con un mensaje.
- Bajo la cuadrícula veo el sistema renderizado en KaTeX, por ejemplo `4x − y + z = 7`, y se actualiza en vivo.
- Botones: **Limpiar**, **Identidad**, **Ejemplo**.

### HU-03 · Escribir un sistema lineal como ecuaciones · D
Como estudiante quiero escribir `2x + 3y - z = 5` fila por fila para copiar el ejercicio tal como viene en el taller.
- Un selector cambia entre el modo **Cuadrícula** y el modo **Ecuaciones**.
- En modo Ecuaciones, cada línea se convierte en una fila de A y b. Las variables son x, y, z (o x1…xn si n > 3).
- Si una ecuación no es lineal o no se puede leer, se marca la línea y se explica el motivo.
- Al cambiar de modo, los datos se conservan en ambos sentidos.

### HU-04 · Editor asistido de ecuaciones no lineales · M
Como estudiante quiero ayudas para escribir f(x, y) para no pelear con la sintaxis en un campo de texto.
- **Paleta de botones** que inserta en la posición del cursor: `x`, `y`, `^`, `√`, `sin`, `cos`, `tan`, `exp`, `ln`, `log`, `π`, `e`, `( )`, `|x|`. Las funciones dejan el cursor dentro del paréntesis.
- **Vista previa en vivo** en KaTeX de lo que se entendió (por ejemplo `x^2+y^2-4` se ve como x² + y² − 4).
- Se acepta la multiplicación implícita: `2x`, `3xy`, `x(y+1)`.
- Se acepta la notación de las diapositivas:
  - `sen` como alias de `sin`.
  - Ecuaciones con "=": `lhs = rhs` se convierte en `lhs − (rhs) = 0`. Por ejemplo, `y + 3xy^2 = 57` se lee como `y + 3xy^2 − (57) = 0`.
  - `x1` y `x2` como alias de `x` e `y`.
- Si hay un error, se señala la posición y se muestra un mensaje en español ("falta cerrar paréntesis", "variable z no permitida: usa solo x, y").
- **Plantillas** de un clic: circunferencia y recta, parábola y elipse, sistema con exp/sin.
- Atajo de teclado: `**` se convierte en `^`.
- √ se escribe como `sqrt()` en el campo y aparece como √ en la vista previa.
- `log(` escrito a mano es el logaritmo en base 10 y `ln(` es el natural. La vista previa lo muestra explícitamente (log₁₀ y ln).

### HU-05 · Parámetros con valores por defecto y ayuda · M
Como estudiante quiero que la tolerancia, las iteraciones máximas y ω vengan prellenados y explicados para no adivinar qué poner.
- Valores por defecto: tol = 1e-6, maxIter = 100, ω = 1.25.
- La tolerancia se puede escribir directamente (por ejemplo `1e-6`) o como **n decimales**, como en clase: tol = 0.5·10⁻ⁿ (4 decimales → tol = 0.00005).
- El punto inicial x⁽⁰⁾ se puede editar en todos los métodos iterativos (Jacobi, Gauss-Seidel/SOR y Newton).
  - En los métodos lineales (Jacobi y Gauss-Seidel/SOR) es 0 por defecto.
  - En Newton es el punto del ejemplo cargado, porque desde 0 el Jacobiano suele ser singular (en N-1, J(0, 0) no tiene inversa).
- Los valores iniciales aceptan expresiones como `pi/9` o `sqrt(2)`. Por ejemplo, N-5 empieza en x⁽⁰⁾ = (π/9, π/6).
- Cada parámetro tiene un ícono ⓘ con una explicación de una línea.
- Los valores fuera de rango se bloquean con un mensaje del validador Zod.

### HU-06 · Tabla de pasos e iteraciones · M
Como estudiante quiero ver cada iteración en una tabla para copiarla al taller o al quiz.
- Columnas según el método. Los decimales se pueden configurar (4, 6, 8 o 10). Por defecto son 4, como en clase.
- Al hacer clic en una fila, la gráfica salta a ese paso (ver HU-10).
- Botones **Copiar** (formato de tabla pegable en Excel) y **Descargar CSV**.
- La última fila se resalta y dice si el método convergió o no.

### HU-07 · Insignia de verificación · M
Como estudiante quiero saber si el resultado es confiable sin calcularlo a mano.
- Insignia verde **Verificado** con la norma del residuo y la tolerancia usada, o roja **No verificado** con el valor que falló.

### HU-08 · Ejemplos precargados · D
Como estudiante quiero ejemplos listos (que convergen, que divergen y casos singulares) para ver qué hace cada método en cada situación.
- Cada módulo tiene al menos 3 ejemplos con una etiqueta que explica qué enseña cada uno.
- Los ejemplos salen de `docs/ejercicios-curso.md`, que reúne los ejercicios de las diapositivas del curso.

### HU-31 · Redondeo como en clase · D
Como estudiante quiero que los pasos intermedios se redondeen como en el cuaderno para comparar mis cuentas con las de la app.
- Un interruptor **Redondear como en clase** redondea cada paso intermedio a n decimales, los mismos de la tabla (HU-06).
- Está apagado por defecto: sin él, todo se calcula con precisión completa.
- Con el interruptor activo se reproducen los pasos del cuaderno: cada operación intermedia se redondea a n decimales. Se acepta una diferencia de hasta 5·10⁻⁴ con la diapositiva cuando se debe a redondeos del profesor que no están especificados. Por ejemplo, en N-1 la iteración 1 da (2.0360, 2.8439), igual que en clase, y la iteración 2 da (1.9987, 3.0023) frente a (1.999, 3.0022) de la diapositiva.

---

## Épica V — Simulador visual (compartido)

### HU-09 · Gráfica 3D interactiva · M
Como estudiante quiero una gráfica 3D con ejes x, y, z para ver geométricamente qué está pasando.
- Ejes etiquetados x, y, z con cuadrícula. Puedo rotar, hacer zoom y desplazar con el mouse o el dedo.
- Botón **Restablecer vista** y vistas rápidas: 3D, XY, XZ, YZ.
- Leyenda para activar y desactivar cada elemento (planos, superficies, trayectoria).
- La gráfica se carga solo cuando el usuario abre la pestaña **Simulador**.

### HU-10 · Animación paso a paso · M
Como estudiante quiero recorrer las iteraciones como un video para ver cómo avanza el método.
- Controles: ⏮ ◀ ▶ ⏭, Play/Pausa, velocidad (0.5×, 1×, 2×) y un deslizador k.
- La gráfica, la tabla (HU-06) y el panel explicativo (HU-12) quedan sincronizados en el mismo paso.

### HU-11 · Gráfica de convergencia · M (iterativos)
Como estudiante quiero ver cómo baja el error para entender la velocidad de convergencia.
- Gráfica 2D del error vs k en escala logarítmica, con una línea horizontal en la tolerancia.
- Si el método diverge, se nota visualmente y aparece un aviso.

### HU-12 · Panel "¿Qué estoy viendo?" · D
Como estudiante quiero una explicación corta del paso actual para relacionar la gráfica con la fórmula.
- Muestra la fórmula del paso con los números reales sustituidos (KaTeX) y 1 o 2 frases de interpretación.

---

## Épica 1 — Factorización LU

### HU-13 · Resolver Ax = b con LU · M
Como estudiante quiero factorizar A = LU y resolver el sistema para obtener x con todos los pasos.
- El validador bloquea en estos casos: A no cuadrada, NaN o Infinity, pivote uᵢᵢ = 0 (indica en qué fila).
- Muestra L, U, y (de Ly = b) y x (de Ux = y).

### HU-14 · Ver la eliminación paso a paso · M
Como estudiante quiero ver cada multiplicador lᵢⱼ y cómo cambia la matriz para entender de dónde salen L y U.
- Cada paso muestra la operación con la notación del curso, `f_q += λ·f_p` (por ejemplo `f₂ += 2f₁`), la matriz resultante y las celdas que cambiaron resaltadas.
- El multiplicador pasa a L con la regla del curso: L₍q,p₎ = −λ (Doolittle: unos en la diagonal de L).
- Vista de **una sola matriz**, como en el cuaderno: U en la diagonal y arriba de ella, y los multiplicadores de L abajo.
- Después muestra la sustitución progresiva y la regresiva término por término.
- Deseable: muestra det(A) = ∏ uᵢᵢ.

### HU-15 · Simulador LU · M
Como estudiante quiero ver los planos del sistema para entender que la eliminación no cambia la solución.
- **n = 3:** los 3 planos de las ecuaciones en 3D y la solución como un punto en su intersección.
- Con el deslizador de pasos, los planos se transforman en los del sistema triangular: cambian, pero **siguen cortándose en el mismo punto**.
- **n = 2:** las rectas en el plano XY con el punto de corte.
- **n > 3:** un mensaje explica que no se puede graficar y muestra un mapa de calor de L y U.
- Los planos casi verticales (coeficiente de z ≈ 0) se dibujan bien, despejando la variable de mayor coeficiente.

### HU-16 · Verificación LU · M
- ‖LU − A‖∞ < tol y ‖Ax − b‖∞ < tol, mostrados en la insignia (HU-07).

---

## Épica 2 — Jacobi

### HU-17 · Resolver con Jacobi · M
Como estudiante quiero iterar con Jacobi desde x⁽⁰⁾ hasta cumplir la tolerancia.
- Bloquea si algún aᵢᵢ = 0. Si A no es estrictamente diagonal dominante, muestra una advertencia amarilla y permite calcular.
- La tabla muestra k, x⁽ᵏ⁾ (cada componente) y el error ‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞.
- Si llega a maxIter sin converger, lo dice claramente.

### HU-18 · Simulador Jacobi · M
Como estudiante quiero ver la trayectoria x⁽⁰⁾ → x⁽¹⁾ → … acercándose a la solución.
- n = 3: los planos del sistema más la trayectoria como puntos unidos por flechas. El punto actual se resalta.
- n = 2: lo mismo en el plano.
- Incluye la gráfica de convergencia (HU-11).

### HU-19 · Verificación Jacobi · M
- ‖Ax − b‖∞ < ε.

### HU-30 · Reordenar filas para lograr dominancia diagonal · M
Como estudiante quiero que la app reordene las filas cuando el sistema no es diagonalmente dominante en el orden dado, como se hace en clase antes de iterar.
- Aplica a Jacobi y a Gauss-Seidel/SOR.
- Si A no es estrictamente diagonal dominante, se busca una permutación de filas que sí lo sea. Con n ≤ 6 hay a lo sumo 720 permutaciones.
- Si existe, aparece el botón **Reordenar filas** con una explicación del intercambio (por ejemplo "intercambia las filas 2 y 3"). Al pulsarlo, A y b se reordenan juntos.
- Si no existe ninguna, se muestra una advertencia y se permite calcular igual.
- También se muestra la forma del curso: D X⁽ᵏ⁺¹⁾ = (D − A) X⁽ᵏ⁾ + B.
- Ejercicios de referencia: J-1 y J-3 (se reordenan), GS-1 (se reordena) y GS-3 (no tiene permutación dominante).

---

## Épica 3 — Gauss-Seidel y SOR

### HU-20 · Resolver con Gauss-Seidel/SOR · M
Como estudiante quiero elegir ω para comparar Gauss-Seidel (ω = 1) con SOR.
- El validador hereda las reglas de Jacobi y añade 0 < ω < 2.
- Deslizador de ω con un indicador: "Subrelajación" (ω < 1), "Gauss-Seidel" (ω = 1), "Sobrerrelajación" (ω > 1).

### HU-21 · Simulador Gauss-Seidel/SOR · M
Como estudiante quiero ver que Gauss-Seidel actualiza **una coordenada a la vez**.
- La trayectoria se dibuja en escalera: cada subpaso mueve solo x, luego y, luego z.
- Al mover el deslizador de ω, la trayectoria se recalcula en vivo y se ve el "sobrepaso" de SOR.
- Opción para superponer la trayectoria de Jacobi con la misma entrada.

### HU-22 · Comparar los métodos iterativos · D
Como estudiante quiero comparar Jacobi, Gauss-Seidel y SOR con el mismo sistema para ver cuál converge más rápido.
- Una sola gráfica de convergencia con las 3 curvas y una tabla resumen con las iteraciones de cada uno.

### HU-23 · Verificación Gauss-Seidel/SOR · M
- ‖Ax − b‖∞ < ε.

---

## Épica 4 — Newton-Raphson 2×2

### HU-24 · Ingresar el sistema y ver el Jacobiano · M
Como estudiante quiero escribir f₁ y f₂ con el editor asistido (HU-04) y ver las 4 derivadas parciales calculadas.
- El validador exige que ambas expresiones sean válidas en mathjs, que solo usen x e y, y que (x₀, y₀) sean números finitos.
- La matriz J(x, y) con ∂f₁/∂x, ∂f₁/∂y, ∂f₂/∂x y ∂f₂/∂y se muestra simplificada en KaTeX.

### HU-25 · Iterar con Newton · M
Como estudiante quiero la tabla de iteraciones para seguir el método paso a paso.
- Columnas: k, xₖ, yₖ, f₁, f₂, det(J), error.
- Cada iteración muestra, como en la diapositiva:
  - F(xₖ) y J(xₖ).
  - La inversa J⁻¹ = [[d, −b], [−c, a]] / (ad − bc).
  - El producto J⁻¹F.
  - La resta xₖ₊₁ = xₖ − J⁻¹F.
- Cada paso se resuelve con la inversa analítica 2×2.
- Si |det J| < 1e-12, se detiene con el mensaje "Jacobiano singular en (xₖ, yₖ): prueba otro punto inicial".

### HU-26 · Simulador Newton · M
Como estudiante quiero ver las superficies y los planos tangentes para entender por qué Newton converge tan rápido.
- Las superficies z = f₁(x, y) y z = f₂(x, y) se muestran semitransparentes y de colores distintos, junto con el plano z = 0.
- Sobre z = 0 aparecen las **curvas de nivel cero** de f₁ y f₂. Sus cruces son las soluciones.
- Para el paso k se dibujan los **planos tangentes** a cada superficie en (xₖ, yₖ). Se ve que su corte con z = 0 da (xₖ₊₁, yₖ₊₁).
- La trayectoria (x₀, y₀) → … se dibuja sobre el plano z = 0.
- El rango de los ejes se ajusta solo a la trayectoria y también se puede ajustar a mano.

### HU-27 · Verificación Newton · M
- max(|f₁(x*, y*)|, |f₂(x*, y*)|) < ε.

---

## Épica 5 — Calidad y despliegue

### HU-28 · Integración continua · M
Como desarrollador quiero que cada PR ejecute `biome check`, `tsc -b`, `vitest run` y `vite build` para no romper `master`.

### HU-29 · Despliegue en Render · M
Como estudiante quiero abrir la calculadora desde una URL pública que se actualice sola al mergear a `master`.

---

## Requisitos no funcionales
- **Rendimiento:** con n ≤ 6 y maxIter ≤ 1000 el cálculo tarda menos de 100 ms. La gráfica 3D no bloquea la UI.
- **Responsive:** se puede usar en celular. En pantallas angostas, la gráfica pasa debajo de la tabla.
- **Idioma:** la UI y los mensajes están en español. El código está en inglés.
- **Accesibilidad:** se puede navegar con teclado y los colores tienen buen contraste (las superficies también se distinguen por la leyenda, no solo por el color).

## Definición de terminado (para cada HU)
- El validador, el algoritmo y el verificador tienen tests, incluida al menos una propiedad fast-check.
- Las funciones de visualización (`src/visualization/`) tienen tests de forma (número de puntos, rangos).
- Los ejemplos resueltos de `docs/ejercicios-curso.md` (LU-1, LU-2, SOR-1 y N-1) son tests que reproducen los valores de la diapositiva.
- `biome check`, `tsc` y `vitest` pasan. Los commits siguen Conventional Commits, uno por capa.

## Mapa HU → ramas

| Rama | HU |
|---|---|
| `feat/app-shell` | HU-01, HU-05, HU-06, HU-07 |
| `feat/matrix-editor` | HU-02, HU-03, HU-08 |
| `feat/equation-editor` | HU-04 |
| `feat/viz-engine` | HU-09, HU-10, HU-11, HU-12 y HU-31 (o la primera rama de método que la necesite) |
| `feat/lu` | HU-13 a HU-16 |
| `feat/jacobi` | HU-17 a HU-19 y HU-30 |
| `feat/gauss-seidel-sor` | HU-20 a HU-23 (reutiliza HU-30) |
| `feat/newton-2x2` | HU-24 a HU-27 |
| `ci/github-actions` · `ci/render` | HU-28 · HU-29 |
