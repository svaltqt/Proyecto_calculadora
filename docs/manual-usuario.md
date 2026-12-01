# Manual de Usuario — Calculadora de Métodos Numéricos

## 1. Introducción

La Calculadora de Métodos Numéricos resuelve sistemas de ecuaciones con cuatro métodos del curso de Análisis Numérico (ING01199) y muestra cada paso intermedio, una tabla de iteraciones y un simulador 3D. Todo se calcula en el navegador: no necesita instalación ni cuenta.

| Método | Qué resuelve | Tipo de entrada |
| --- | --- | --- |
| Factorización LU | Sistemas lineales n×n (2 ≤ n ≤ 6) | Matriz o ecuaciones |
| Jacobi | Sistemas lineales n×n | Matriz o ecuaciones |
| Gauss-Seidel y SOR | Sistemas lineales n×n | Matriz o ecuaciones |
| Newton-Raphson 2×2 | Sistemas no lineales de 2 ecuaciones con 2 incógnitas | Ecuaciones en x, y |

**Cómo acceder:** abra la dirección publicada en Render en cualquier navegador moderno (Chrome, Edge, Firefox o Safari), en computador o celular: https://calculadora-metodos-numericos-gsgf.onrender.com/

**Para ejecutarla en un computador local** (opcional): con Node.js 20.19 o superior, en la carpeta del proyecto ejecute `npm install` y luego `npm run dev`, y abra la dirección que aparece en la terminal.

## 2. Primeros pasos

La pantalla de inicio lista los cuatro métodos con su fórmula; haga clic en uno para abrirlo.

1. **Menú lateral:** a la izquierda están los métodos. Cada uno tiene su propia dirección (`#/lu`, `#/jacobi`, `#/gauss-seidel`, `#/newton`), que puede guardar como favorito.
2. **En celular:** el menú se oculta tras el botón **Menú**. Se cierra al elegir un método o con la tecla Escape.
3. **Tema claro u oscuro:** la aplicación sigue el tema del sistema operativo o del navegador.
4. **Estructura de cada método:** arriba la fórmula del método; luego el ingreso de datos y los parámetros; abajo los resultados, organizados en pestañas (pasos o tabla, **Simulador** y, en Gauss-Seidel/SOR, **Comparar**).
5. **Ejemplos del curso:** cada método trae ejercicios de las diapositivas listos para cargar con un clic (sección de ejemplos encima del editor). Es la forma más rápida de ver cómo funciona.

## 3. Ingreso de datos

Los sistemas lineales se ingresan como matriz o como ecuaciones; los no lineales, con el editor asistido de ecuaciones.

### 3.1 Editor de matriz (LU, Jacobi, Gauss-Seidel/SOR)

- **Tamaño:** elija n entre 2 y 6. Los valores ya escritos se conservan al cambiarlo.
- **Matriz aumentada [A | b]:** la línea vertical separa la matriz A del vector b.
- **Moverse:** Tab, Enter (abajo), Shift+Enter (arriba) y flechas.
- **Pegar desde Excel o Google Sheets:** copie el bloque de celdas y péguelo en la primera celda. Acepta coma decimal.
- **Botones:** Limpiar, Identidad (A = I, conserva b) y Ejemplo.
- **Vista previa:** debajo aparece el sistema escrito como ecuaciones; un recuadro ☐ marca los valores que faltan. Las celdas inválidas se marcan en rojo.

### 3.2 Modo Ecuaciones (sistemas lineales)

Cambie el selector a **Ecuaciones** y escriba una ecuación por línea, tal como aparece en el taller:

```
x + 2y + 3z = 14
2x + 5y + 2z = 18
3x + y + 5z = 20
```

- Variables: x, y, z si n ≤ 3; x1, x2, …, xn si n > 3.
- Acepta coeficientes implícitos (`-y` = −1·y), fracciones (`1/2 x`) y variables a ambos lados del «=».
- Si un término no es lineal (`xy`, `x^2`, `sin(x)`), la línea se marca y el mensaje dice cuál término es.

### 3.3 Editor de ecuaciones no lineales (Newton-Raphson)

Escriba f₁ y f₂ en los dos campos. Puede escribir la ecuación completa con «=»; la app la pasa a la forma f(x, y) = 0.

| Para escribir | Teclee | Ejemplo |
| --- | --- | --- |
| Potencia | `^` (o `**`) | `x^2` |
| Multiplicación | implícita o `*` | `3xy`, `x(y+1)` |
| Seno, coseno, tangente | `sen`, `sin`, `cos`, `tan` | `x*sen(x)` |
| Logaritmo natural | `ln` | `ln(x*y)` |
| Logaritmo base 10 | `log` | `log(100)` |
| Exponencial | `exp(x)` o `e^x` | `e^x - y = 1` |
| Raíz cuadrada | `sqrt()` | `sqrt(2)*cos(y)` |
| Valor absoluto | `abs()` | `abs(x)` |
| Constante π | `pi` o `π` | `pi/9` |

- **Paleta de botones:** inserta símbolos y funciones en el cursor y deja el cursor dentro de los paréntesis.
- **Vista previa en vivo:** muestra cómo entendió la app lo escrito. Revísela antes de calcular.
- **Variables:** solo x e y (también x1 y x2). Si un problema usa θ₁ y θ₂, escríbalos como x e y.
- **Plantillas:** cargan sistemas de ejemplo con un clic.

### 3.4 Parámetros

| Parámetro | Valor por defecto | Rango | Para qué sirve |
| --- | --- | --- | --- |
| Tolerancia (tol) | 1e-6 | 1e-15 a 0.1 | Se detiene cuando max\|xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾\| ≤ tol. Puede escribirse como valor o como «n decimales» (tol = 0.5·10⁻ⁿ). |
| Iteraciones máximas | 100 | 1 a 1000 | Detiene el método si no converge. |
| ω (solo SOR) | 1.25 | 0 < ω < 2 | Factor de relajación; ω = 1 es Gauss-Seidel. |
| x⁽⁰⁾ (valor inicial) | 0 en lineales; el punto del ejemplo en Newton | cualquier real | Punto de partida. Acepta expresiones como `pi/9` o `sqrt(2)`. |

Cada parámetro tiene un ícono ⓘ con su explicación y un botón **Restablecer**. Los valores fuera de rango bloquean el cálculo con un mensaje.

## 4. Factorización LU

LU descompone A = L·U (Doolittle: unos en la diagonal de L) y resuelve Ax = b en dos pasos: Ly = b (sustitución progresiva) y Ux = y (sustitución regresiva).

**Cómo usarla**

1. Abra **Factorización LU** en el menú.
2. Ingrese A y b en la matriz o en modo Ecuaciones, o cargue un ejemplo.
3. Opcional: active **Redondear como en clase** y elija los decimales.
4. Revise los resultados.

**Qué muestra**

- **Operaciones de fila** en la notación del curso, por ejemplo f₂ += −2·f₁. Cada operación deja el valor L₍q,p₎ = −λ.
- **Matriz única:** U se construye en la parte superior (con la diagonal) y L en la inferior, con las celdas que cambian resaltadas.
- **Matrices L y U**, el vector **y** y la solución **x**, término por término.
- **det(A) = u₁₁·u₂₂·…·uₙₙ**.
- **Verificación:** ‖LU − A‖∞ y ‖Ax − b‖∞ frente a la tolerancia.

**Pivote cero:** LU sin pivoteo no puede continuar si algún uᵢᵢ = 0. La app indica la fila y sugiere con cuál intercambiarla; si ninguna sirve, avisa que A es singular.

**Ejemplo guiado** (diapositivas del curso, ejemplo LU-2):

```
2x - 3y + z = 3
-4x + 9y + 2z = 4
6x - 12y - 2z = -2
```

Resultado esperado: L = [[1, 0, 0], [−2, 1, 0], [3, −1, 1]], U = [[2, −3, 1], [0, 3, 4], [0, 0, −1]], y = (3, 10, −1), **x = (4, 2, 1)** y det(A) = −6.

## 5. Método de Jacobi

Jacobi despeja cada variable de su ecuación y la recalcula usando solo los valores de la iteración anterior, hasta que el cambio sea menor o igual a la tolerancia.

**xᵢ⁽ᵏ⁺¹⁾ = (1 / aᵢᵢ) · ( bᵢ − Σ₍ⱼ ≠ ᵢ₎ aᵢⱼ · xⱼ⁽ᵏ⁾ )**, que en forma matricial (notación del curso) es **D · X⁽ᵏ⁺¹⁾ = (D − A) · X⁽ᵏ⁾ + B**, donde D es la diagonal de A.

**Cómo usarlo**

1. Abra **Jacobi**, ingrese A y b y, si quiere, x⁽⁰⁾, la tolerancia y las iteraciones máximas.
2. Revise los avisos de dominancia diagonal (abajo).
3. Lea la tabla: k, cada componente de x⁽ᵏ⁾ y el error max|xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾|. La última fila dice si convergió.

**Dominancia diagonal y reordenamiento de filas**

- Si algún aᵢᵢ = 0, el cálculo se bloquea.
- Si A no es estrictamente diagonalmente dominante (|aᵢᵢ| > suma de los demás |aᵢⱼ| de la fila), aparece una advertencia amarilla: el método puede no converger, pero se permite calcular.
- Si existe un orden de filas que sí es dominante, aparece el botón **Reordenar filas** con la explicación (por ejemplo, «Intercambia las filas 2 y 3»). Al aplicarlo se reordenan A y b juntos.
- Si no existe ningún orden dominante, la app lo dice y deja calcular con advertencia.

**Ejemplo guiado** (ejercicio J-1 del curso):

```
6x - 2y + z = 4.6
x + 4z = 14.5
-2x + 5y = 8.7
```

La fila 2 no tiene y, así que a₂₂ = 0 y el cálculo se bloquea. Pulse **Reordenar filas** (intercambia las filas 2 y 3) y calcule: converge a **x = (0.9, 2.1, 3.4)**.

## 6. Gauss-Seidel y SOR

Gauss-Seidel es como Jacobi, pero usa cada valor nuevo apenas lo calcula; SOR añade el factor ω, que estira o acorta cada paso.

**xᵢ⁽ᵏ⁾ = (1 − ω) · xᵢ⁽ᵏ⁻¹⁾ + (ω / aᵢᵢ) · [ bᵢ − Σ₍ⱼ < ᵢ₎ aᵢⱼ · xⱼ⁽ᵏ⁾ − Σ₍ⱼ > ᵢ₎ aᵢⱼ · xⱼ⁽ᵏ⁻¹⁾ ]**

**Cómo usarlo**

1. Abra **Gauss-Seidel / SOR** e ingrese A, b, x⁽⁰⁾, la tolerancia y las iteraciones.
2. Elija ω con el deslizador o escriba el valor exacto. El título cambia según ω:
    - ω = 1: **Gauss-Seidel**.
    - 0 < ω < 1: **SOR, subrelajación**.
    - 1 < ω < 2: **SOR, sobrerrelajación**.
3. Igual que en Jacobi, la app revisa la dominancia diagonal y ofrece **Reordenar filas** cuando hace falta.
4. Pestaña **Comparar:** resuelve el mismo sistema con Jacobi, Gauss-Seidel y SOR y muestra las tres curvas de error y una tabla con las iteraciones de cada uno.

**Elegir ω:** un buen ω entre 1 y 2 reduce las iteraciones, pero uno demasiado grande las aumenta o hace que el método no converja. En el ejercicio SOR-1, con 7 decimales:

| ω | Iteraciones |
| --- | --- |
| 1 (Gauss-Seidel) | 33 |
| 1.25 | 15 |
| 1.5 | 29 |
| 1.8 | 89 |

**Ejemplo guiado** (ejercicio SOR-1 del curso): cargue el ejemplo, o ingrese el sistema con ω = 1.25, x⁽⁰⁾ = (1, 1, 1) y tolerancia de 7 decimales.

```
4x + 3y = 24
3x + 4y - z = 30
-y + 4z = -24
```

Resultado esperado: **x = (3, 4, −5)**. La app advierte que la fila 2 no es estrictamente dominante (|4| = |3| + |−1|); aun así converge.

## 7. Newton-Raphson para sistemas 2×2

Newton-Raphson resuelve dos ecuaciones no lineales con dos incógnitas: en cada paso aproxima el sistema con su Jacobiano y corrige el punto.

**x⁽ᵏ⁾ = x⁽ᵏ⁻¹⁾ − J(x⁽ᵏ⁻¹⁾)⁻¹ · F(x⁽ᵏ⁻¹⁾)**, y la inversa 2×2 se calcula como **[[a, b], [c, d]]⁻¹ = 1 / (ad − bc) · [[d, −b], [−c, a]]**.

**Cómo usarlo**

1. Abra **Newton-Raphson 2×2**.
2. Escriba f₁ y f₂ con el editor de ecuaciones (sección 3.3), o cargue una plantilla o un ejemplo.
3. Revise el **Jacobiano** que calcula la app: las cuatro derivadas parciales ∂f₁/∂x, ∂f₁/∂y, ∂f₂/∂x y ∂f₂/∂y.
4. Ingrese el punto inicial (x₀, y₀). Acepta expresiones como `pi/9`.
5. Lea la tabla (k, xₖ, yₖ, f₁, f₂, det J y error) y abra cualquier iteración para ver sus cuatro pasos, como en la diapositiva:
    1. F(xₖ) y J(xₖ) con números.
    2. La inversa de J con la fórmula [[d, −b], [−c, a]] / (ad − bc).
    3. El producto J⁻¹·F.
    4. La resta xₖ − J⁻¹·F, que da el punto siguiente.

**Cuándo se detiene sin solución**

- **Jacobiano singular** (det J ≈ 0): «Jacobiano singular en (xₖ, yₖ): prueba otro punto inicial».
- **Valor no definido**, por ejemplo ln de un número negativo: la app indica en qué punto ocurrió. Pruebe otro punto inicial.

**Ejemplo guiado** (diapositivas del curso, ejemplo N-1), con x₀ = 1.5 e y₀ = 3.5:

```
x^2 + xy - 10 = 0
y + 3xy^2 = 57
```

Resultado esperado: J = [[2x + y, x], [3y², 1 + 6xy]]; iteración 1 con F = (−2.5, 1.625) y J = [[6.5, 1.5], [36.75, 32.5]] da (2.0360, 2.8439); converge a **(2, 3)**.

La diapositiva muestra la iteración 2 como (1.999, 3.0022) y la app como (1.9987, 3.0023). La diferencia (menor que 0.0005) viene del redondeo intermedio de la diapositiva.

## 8. Simulador y resultados

Todos los métodos comparten la misma forma de presentar resultados: tabla, simulador 3D, gráfica de convergencia e insignia de verificación.

### 8.1 Simulador 3D

Abra la pestaña **Simulador**; la gráfica se carga la primera vez que la abre.

| Método | Qué se ve |
| --- | --- |
| LU (n = 3) | Los tres planos del sistema cortándose en la solución. Al avanzar los pasos, los planos cambian pero siguen pasando por el mismo punto. |
| Jacobi | Los planos y la trayectoria x⁽⁰⁾ → x⁽¹⁾ → … hasta la solución. |
| Gauss-Seidel / SOR | Trayectoria en escalera: cada tramo cambia una sola coordenada. Al mover ω se recalcula; una casilla superpone la trayectoria de Jacobi. |
| Newton 2×2 | Superficies z = f₁ y z = f₂, el plano z = 0 con las curvas donde cada función vale cero, y los planos tangentes del paso actual, cuyo corte con z = 0 da el punto siguiente. |

Con n = 2 se dibujan rectas en el plano; con n > 3 no se puede graficar en 3D y LU muestra un mapa de calor de L y U.

**Controles:** arrastre para rotar, rueda o pellizco para acercar; botones **Restablecer vista** y vistas rápidas 3D, XY, XZ y YZ; clic en la leyenda para ocultar o mostrar elementos.

### 8.2 Recorrer los pasos

- **Reproductor:** ⏮ ◀ ▶ ⏭, Reproducir/Pausa, velocidad 0.5×, 1× o 2× y un deslizador k.
- **Sincronización:** el simulador, la fila de la tabla y la explicación del paso se mueven juntos. Hacer clic en una fila de la tabla lleva la gráfica a ese paso.
- **¿Qué estoy viendo?:** panel con la fórmula del paso con los números reales y una breve interpretación.

### 8.3 Gráfica de convergencia

Muestra el error de cada iteración en escala logarítmica, con una línea horizontal en la tolerancia. Si el error crece en las últimas iteraciones, la curva se pone roja y aparece un aviso de divergencia.

### 8.4 Tabla, verificación y redondeo

- **Decimales:** 4 por defecto (como en clase); también 6, 8 o 10. Los valores muy pequeños o muy grandes se muestran en notación científica.
- **Copiar:** copia la tabla lista para pegar en Excel o Google Sheets. **Descargar CSV:** guarda la tabla como archivo.
- **Insignia de verificación:** «✓ Verificado» o «✕ No verificado», con el residuo calculado y el límite usado. LU revisa ‖LU − A‖∞ y ‖Ax − b‖∞; Jacobi y Gauss-Seidel/SOR revisan ‖Ax − b‖∞; Newton revisa max(|f₁|, |f₂|) en la solución.
- **Redondear como en clase:** redondea cada resultado intermedio a los decimales elegidos para reproducir los números del cuaderno. Puede hacer que la verificación supere la tolerancia; la página lo explica.

## 9. Mensajes de error y solución de problemas

| Mensaje o situación | Causa | Qué hacer |
| --- | --- | --- |
| Celda marcada en rojo | El valor no es un número válido | Escriba un número (acepta coma o punto decimal) |
| «Término no lineal» en modo Ecuaciones | La ecuación tiene `xy`, `x^2`, `sin(x)` u otro término no lineal | LU, Jacobi y Gauss-Seidel solo aceptan sistemas lineales; para no lineales use Newton 2×2 |
| «Variable no permitida» | Se usó una variable distinta de x, y (o x1, x2) en Newton | Renombre las variables a x e y |
| «Falta cerrar el paréntesis…» | Paréntesis sin cerrar | Revise la posición indicada en el mensaje |
| «El pivote uᵢᵢ es 0…» (LU) | LU sin pivoteo no puede continuar | Intercambie las filas que sugiere el mensaje |
| «aᵢᵢ = 0» (Jacobi, Gauss-Seidel/SOR) | Un elemento de la diagonal es cero | Pulse **Reordenar filas** |
| Advertencia de dominancia diagonal | La matriz no es estrictamente dominante | Pulse **Reordenar filas** si aparece; si no, el método puede no converger |
| «No convergió» | Se alcanzaron las iteraciones máximas | Reordene filas, aumente las iteraciones, cambie x⁽⁰⁾ o, en SOR, pruebe otro ω |
| «Jacobiano singular…» (Newton) | det J ≈ 0 en ese punto | Pruebe otro punto inicial |
| Valor no definido (Newton) | Por ejemplo, ln o sqrt de un número negativo | Elija un punto inicial dentro del dominio de las funciones |
| «ω fuera de rango» | ω no está entre 0 y 2 | Use 0 < ω < 2 |
| La gráfica 3D tarda en aparecer | Se descarga la primera vez que se abre el simulador | Espere unos segundos; luego queda guardada en el navegador |
| Resultado con valores negativos en un problema de aplicación | Los datos del enunciado dan esa solución | Revise el enunciado; el cálculo es correcto para los datos ingresados |
| El último decimal no coincide con el cuaderno | El cuaderno redondea cada paso | Active **Redondear como en clase** |
