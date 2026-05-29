# 01-arkanoid-mvp

- **Estado:** implement
- **Fecha:** 2026-05-29
- **Dependencias:** ninguna (spec inicial)
- **Objetivo:** Implementar un juego de Arkanoid jugable en el navegador con un nivel fijo, tres vidas, puntuación básica y pantallas de título, victoria y game over.

## Alcance

### Dentro del MVP
- Pantalla de título con mensaje "Presioná para jugar" (clic o cualquier tecla)
- Un nivel fijo: grilla de 7 filas × 11 columnas, una fila por color de bloque
- Paddle controlado simultáneamente con mouse y teclado (flechas ← →)
- Pelota con velocidad constante y físicas predecibles (rebote en paredes, paddle y bloques)
- 3 vidas; se pierde una vida cuando la pelota cae por debajo del paddle
- HUD visible durante el juego: puntaje actual y vidas restantes
- 10 puntos por bloque destruido
- Pantalla de Game Over (sin vidas) con botón "Reintentar" (clic o Enter)
- Pantalla de Victoria (todos los bloques destruidos) con botón "Jugar de nuevo" (clic o Enter)
- La pelota se lanza automáticamente al inicio de cada vida

### Fuera del MVP
- Sonidos
- Power-ups
- Múltiples niveles
- High scores / persistencia
- Bloques con más de un golpe para romperse
- Efectos de partículas / animaciones de explosión avanzadas
- Pantalla de pausa

## Modelo de datos

### Archivos nuevos
- `index.html` — canvas principal, carga de scripts
- `game.js` — todo el código del juego (loop, entidades, pantallas)

### Estructuras principales (objetos JS literales)

**Estado global**
```js
state = {
  screen: 'title' | 'playing' | 'gameover' | 'victory',
  score: Number,
  lives: Number,          // inicia en 3
}
```

**Ball**
```js
ball = { x, y, vx, vy, radius }
```

**Paddle**
```js
paddle = { x, y, width, height }
```

**Block**
```js
block = { x, y, width, height, color, alive: Boolean }
```

**Grilla de bloques**  
Array plano de 77 objetos `block` (7 filas × 11 columnas).  
Orden de filas por color: `gray, red, yellow, cyan, magenta, hotpink, green`.

### Constantes de configuración (en la cabecera de `game.js`)
`CANVAS_W`, `CANVAS_H`, `BALL_SPEED`, `PADDLE_SPEED`, `BLOCK_ROWS`, `BLOCK_COLS`,
`BLOCK_W`, `BLOCK_H`, `POINTS_PER_BLOCK` (= 10)

## Plan de implementación

1. **Scaffolding básico** — Crear `index.html` con un `<canvas>` centrado y cargar
   `assets/spritesheet.js` y `game.js` vía `<script>`.

2. **Loop principal y estado global** — Inicializar `state`, arrancar el `requestAnimationFrame`
   loop con `update(dt)` + `render()`. Pantalla negra funcional en el navegador.

3. **Pantalla de título** — Dibujar texto "ARKANOID" y "Presioná para jugar".
   Escuchar clic y `keydown` para pasar a `playing`.

4. **Paddle** — Dibujar paddle con sprite. Mover con mouse (`mousemove` en canvas)
   y con teclado (flechas ← →). Limitar movimiento a los bordes del canvas.

5. **Pelota** — Dibujar pelota con sprite. Aplicar velocidad constante (`BALL_SPEED`).
   Rebote en paredes izquierda, derecha y techo. Lanzamiento automático al entrar en `playing`.

6. **Grilla de bloques** — Generar los 77 bloques con sus posiciones y colores.
   Dibujar solo los bloques con `alive = true`.

7. **Colisiones** — Detectar colisión pelota-paddle (rebote) y pelota-bloque
   (marcar `alive = false`, invertir velocidad, sumar 10 puntos).

8. **Vidas y Game Over** — Detectar cuando la pelota sale por debajo del canvas:
   restar vida, relanzar la pelota. Si `lives === 0`, pasar a `gameover`.

9. **Pantalla de Game Over** — Mostrar texto y botón "Reintentar".
   Reiniciar estado completo al confirmar (clic o Enter).

10. **Victoria** — Detectar cuando todos los bloques tienen `alive = false`:
    pasar a `victory`. Mostrar texto y botón "Jugar de nuevo".
    Reiniciar estado completo al confirmar.

11. **HUD** — Dibujar puntaje y vidas restantes sobre el canvas durante `playing`.

12. **Pulido mínimo** — Ajustar velocidad, tamaño de paddle y ángulo de rebote
    para que la partida sea jugable y no frustrante.

## Criterios de aceptación

- [x] Al abrir `index.html` en el navegador se muestra la pantalla de título con el texto "ARKANOID" y "Presioná para jugar"
- [x] Al hacer clic o presionar cualquier tecla desde la pantalla de título, el juego comienza
- [x] La grilla muestra 7 filas × 11 columnas de bloques con los 7 colores del spritesheet
- [x] El paddle se mueve con el mouse y con las teclas ← → de forma simultánea sin conflictos
- [x] El paddle no sale de los bordes del canvas
- [x] La pelota se lanza automáticamente al iniciar cada vida
- [x] La pelota rebota correctamente en paredes, techo y paddle
- [x] Al golpear un bloque, este desaparece y se suman 10 puntos al marcador
- [x] El HUD muestra el puntaje actual y las vidas restantes en todo momento durante el juego
- [x] Al perder una vida la pelota se relanza automáticamente; el marcador no se reinicia
- [x] Al llegar a 0 vidas aparece la pantalla de Game Over con botón "Reintentar"
- [x] "Reintentar" con clic o Enter reinicia el juego completo (score, vidas y bloques)
- [x] Al destruir todos los bloques aparece la pantalla de Victoria con botón "Jugar de nuevo"
- [x] "Jugar de nuevo" con clic o Enter reinicia el juego completo

## Decisiones tomadas y descartadas

- **Un solo archivo `game.js`** en lugar de módulos separados (ball.js, paddle.js, etc.).
  Razón: sin bundler ni build step, un archivo único evita complejidad de dependencias entre scripts.

- **Velocidad constante** en lugar de velocidad progresiva.
  Razón: simplifica el balanceo para el MVP; la dificultad progresiva queda para specs futuros.

- **Control simultáneo mouse + teclado** desde el inicio.
  Razón: el costo de implementación es mínimo y mejora significativamente la experiencia.

- **Sonidos diferidos** a un spec posterior.
  Razón: los assets existen pero integrarlos agrega complejidad de AudioContext fuera del MVP.

- **Power-ups excluidos del MVP.**
  Razón: aumentan la complejidad del modelo de datos y las colisiones; se especificarán aparte.

- **Sin pantalla de pausa.**
  Razón: fuera del alcance del MVP; se puede agregar en un spec de pulido posterior.

- **Reinicio completo al reintentar** (score + vidas + bloques).
  Razón: comportamiento estándar de Arkanoid; no hay persistencia de progreso en el MVP.
