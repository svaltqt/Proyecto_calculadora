# Ejercicios del curso (Análisis Numérico — Politécnico JIC)

Ejercicios tomados de las diapositivas del curso. Sirven como **ejemplos precargados** (HU-08) y como **tests con resultados conocidos**. Las soluciones exactas se calcularon con `numpy.linalg.solve`.

## LU (Doolittle: unos en la diagonal de L)

### LU-1 · Ejemplo de eliminación (diapositiva 7)
A = [[-2, 4, -1], [4, -5, 4], [-6, -3, -14]]
- Operaciones: f₂ += 2f₁ · f₃ += −3f₁ · f₃ += 5f₂
- U = [[-2, 4, -1], [0, 3, 2], [0, 0, -1]]
- L = [[1, 0, 0], [-2, 1, 0], [3, -5, 1]] (regla del curso: L₍q,p₎ = −λ)

### LU-2 · Ejemplo resuelto (diapositivas 8 a 10)
2x − 3y + z = 3 · −4x + 9y + 2z = 4 · 6x − 12y − 2z = −2
- L = [[1, 0, 0], [-2, 1, 0], [3, -1, 1]], U = [[2, -3, 1], [0, 3, 4], [0, 0, -1]]
- y = (3, 10, −1) · **x = (4, 2, 1)**

### LU-3 · Ejercicio
−3x + 2y + z = −8 · −6x + 7y = −3 · 6x − 7y − z = 5 → **x = (4, 3, −2)**

### LU-4 · Ejercicio
3x − y + 3z = 1 · −6x + 6y − 7z = −3 · 9x + 13y + 3z = 5 → **x = (3, −1, −3)**

### LU-5 · Problema: semillero de robótica
x + y + z = 25 · 9x + 14y + 38z = 410 · 15x + 200y + 50z = 2030
→ **(12, 8, 5)**: sensores, servomotores y placas Arduino.

### LU-6 · Problema: fábrica de muebles
5x + 2y + 4z = 300 · 3x + 2y + 4z = 240 · 2x + y + 3z = 180
→ (30, **−15**, 45). ⚠️ Da un número negativo de sillas, así que los datos de la diapositiva probablemente tienen un error (además, a "240 kg de ___" le falta la palabra "metal"). La app debe resolverlo igual: el resultado es matemáticamente correcto.

## Jacobi

### J-1 (diapositiva 13)
6x − 2y + z = 4.6 · x + 4z = 14.5 · −2x + 5y = 8.7
⚠️ La fila 2 tiene 0 en la diagonal. Al intercambiar las filas 2 y 3 queda diagonalmente dominante (HU-30).

### J-2
10x₁ + x₂ + 2x₃ = 3 · 4x₁ + 6x₂ − x₃ = 9 · −2x₁ + 3x₂ + 8x₃ = 51 → ya es dominante.

### J-3
2x + 5y − 2z = −6 · x − y − 3z = 6 · 3x − y + z = 4
⚠️ No es dominante en el orden dado. Con el orden (fila 3, fila 1, fila 2) sí lo es (HU-30).

## Gauss-Seidel

### GS-1
2x + 2y − 6z = −8 · −3x − 5y + z = −20 · 7x + y − 2z = 5
⚠️ Hay que reordenar: (fila 3, fila 2, fila 1) es dominante (HU-30).

### GS-2
12x₁ + 3x₂ − 5x₃ = 1 · 3x₁ − 8x₂ − 3x₃ = 1 · 5x₁ + 4x₂ − 12x₃ = 3 → ya es dominante.

### GS-3 · Problema: racks del datacenter
8x + 5y + 6z = 620 · 16x + 8y + 12z = 960 · 20x + 80y + 40z = 3500
→ (215, 140, **−300**). ⚠️ No es dominante con ninguna permutación de filas y la solución tiene un valor negativo, así que los datos probablemente tienen un error. Sirve como ejemplo de "sin dominancia: advertencia".

### GS-4 · Problema: compañía de electrónica
8x + 2y + z = 960 · 2x + 6y + z = 510 · x + 2y + 5z = 610
→ ya es dominante · **x ≈ (99.803922, 37.205882, 87.156863)**

## SOR

### SOR-1 · ω = 1.25, x⁽⁰⁾ = (1, 1, 1), 7 decimales
4x₁ + 3x₂ = 24 · 3x₁ + 4x₂ − x₃ = 30 · −x₂ + 4x₃ = −24 → **x = (3, 4, −5)**

### SOR-2 · ω = 1.2, tol < 0.02, x⁽⁰⁾ = (1, 1, 1)
4x₁ + x₂ − x₃ = 12 · −x₁ + 3x₂ + x₃ = −8 · 2x₁ + 2x₂ + 5x₃ = 14

### SOR-3 · ω = 1.2, tol < 0.01, x⁽⁰⁾ = (0, 0, 0)
3x₁ + x₂ + x₃ = 4 · 3x₁ + 3x₂ + x₃ = 0 · x₁ + x₂ + 5x₃ = 5
(La diapositiva dice "52", que casi seguro es "5x₃".) ⚠️ La fila 2 no es estrictamente dominante (|3| < |3| + |1|).

## Newton-Raphson 2×2

### N-1 · Ejemplo resuelto (diapositivas 5 a 7), x⁽⁰⁾ = (1.5, 3.5)
x² + xy − 10 = 0 · y + 3xy² = 57
- J = [[2x + y, x], [3y², 1 + 6xy]]
- Iteración 1: F = (−2.5, 1.625), J = [[6.5, 1.5], [36.75, 32.5]], J⁻¹F = (−0.5360, 0.6561) → **(2.0360, 2.8439)**
- Iteración 2 con precisión completa: **(1.9987, 3.0023)**. La diapositiva dice (1.999, 3.0022) porque redondea cada paso a 4 decimales.
- Solución: **(2, 3)**

### N-2 · x⁽⁰⁾ = (1, 1)
x² + y³ = 5 · x·sen(x) − y·cos(x) − 1 = 0

### N-3 · x⁽⁰⁾ = (2, 2)
ln(xy) + x²y² = 8 · x² − y³ = 9

### N-4 · Problema: mezcla química, x⁽⁰⁾ = (1, 1)
x² + y² = 4 · eˣ − y = 1

### N-5 · Ángulos, x⁽⁰⁾ = (π/9, π/6)
2cos(θ₁) − √2·cos(θ₂) = 1 · 2sen(θ₁) − √2·sen(θ₂) = −1
(En la app se escribe con x = θ₁ e y = θ₂.)

### N-6 · Balizas (sin x⁽⁰⁾ en la diapositiva; sugerido (2, 3))
x² + y² = 3.6² · (x − 5)² + (y − 2)² = 4.1²
