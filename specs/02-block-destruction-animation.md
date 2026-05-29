# 02-block-destruction-animation

- **Estado:** Implement
- **Fecha:** 2026-05-29
- **Dependencias:** 01-arkanoid-mvp
- **Objetivo:** Reproducir una animación de explosión por color en el lugar de cada bloque destruido, usando los frames ya disponibles en el spritesheet.

## Alcance

### Dentro de este spec
- Al destruir un bloque, su sprite desaparece de inmediato y se inicia una animación de explosión
  en sus coordenadas, usando los 4 frames de `EXPLOSION_FRAMES` correspondientes a su color
- Múltiples explosiones pueden reproducirse en paralelo sin límite
- Un bloque en animación no tiene hitbox: la pelota no colisiona con él
- La animación dura `EXPLOSION_DURATION` (150 ms); al terminar desaparece sin dejar rastro

### Fuera de este spec
- Sonidos (`break-sound.mp3`) — se integran en un spec de audio posterior
- Efectos de partículas adicionales más allá de los frames del spritesheet
- Variaciones de velocidad o escala de la animación

## Modelo de datos

### Cambios en estructuras existentes

**Block** — sin cambios en su estructura; `alive: false` sigue siendo la señal de bloque destruido
y también la condición para ignorar su hitbox.

### Estructura nueva: `Explosion`

```js
explosion = {
  x: Number,      // coordenada x del bloque destruido (esquina superior izquierda)
  y: Number,      // coordenada y del bloque destruido
  w: Number,      // ancho del bloque (para centrar el frame)
  h: Number,      // alto del bloque
  color: String,  // color del bloque (ej. 'red') — selecciona el array de frames correcto
  frame: Number,  // índice del frame actual (0–3)
  elapsed: Number // tiempo acumulado en ms desde el inicio de la animación
}
```

### Array global de explosiones activas

```js
explosions = []  // se agrega una entrada al destruir un bloque; se elimina al terminar la animación
```

### Constantes (ya existen en el spritesheet, no hay que definirlas)
- `EXPLOSION_FRAMES` — objeto con arrays de 4 frames por color
- `EXPLOSION_DURATION` — 150 ms (duración total de los 4 frames)

## Plan de implementación

1. **Declarar `explosions = []`** en la cabecera de `game.js`, junto a las demás variables globales.

2. **Modificar la detección de colisión pelota-bloque** en `update(dt)`:
   - Al marcar `block.alive = false`, crear un objeto `Explosion` con las coordenadas,
     dimensiones y color del bloque y añadirlo a `explosions`.
   - No hay cambios en la lógica de rebote ni de puntuación.

3. **Añadir `updateExplosions(dt)`** — iterar `explosions`, sumar `dt` a `elapsed`,
   recalcular `frame = Math.floor(elapsed / (EXPLOSION_DURATION / 4))`,
   y filtrar las entradas donde `elapsed >= EXPLOSION_DURATION`.
   Llamar a esta función desde `update(dt)` solo cuando `state.screen === 'playing'`.

4. **Añadir `renderExplosions()`** — iterar `explosions` y llamar a
   `drawFrame(ctx, EXPLOSION_FRAMES[explosion.color][explosion.frame], x, y, w, h)`
   para cada entrada. Llamar a esta función desde `render()` después de dibujar los bloques
   y antes de dibujar la pelota y el paddle.

5. **Limpiar `explosions = []`** al reiniciar el juego (Game Over → Reintentar,
   Victoria → Jugar de nuevo) para que no queden explosiones huérfanas.

## Criterios de aceptación

- [x] Al destruir un bloque, su sprite desaparece de inmediato y aparece una animación
      de explosión en sus coordenadas
- [x] La animación usa el color correcto del bloque destruido (ej. bloque rojo → frames `EXPLOSION_FRAMES['red']`)
- [x] La animación recorre los 4 frames en exactamente 150 ms y luego desaparece
- [x] Destruir dos bloques casi simultáneamente reproduce dos animaciones en paralelo sin que
      una cancele a la otra
- [x] La pelota no rebota contra un bloque que ya fue destruido aunque su animación aún esté visible
- [x] Al reiniciar el juego (Game Over o Victoria) no quedan explosiones visibles en pantalla
- [ ] El resto del juego (paddle, pelota, HUD, vidas, puntuación) funciona igual que antes

## Decisiones tomadas y descartadas

- **El bloque desaparece de inmediato** (no se reemplaza progresivamente por los frames).
  Razón: comportamiento más limpio visualmente; evita ambigüedad sobre cuándo el bloque
  deja de ser colisionable.

- **Sin hitbox durante la animación.**
  Razón: `alive = false` ya es la señal de destrucción; reutilizarla evita añadir un estado
  intermedio y elimina el riesgo de doble-rebote.

- **Múltiples explosiones en paralelo sin límite.**
  Razón: el número máximo posible (77 bloques) es trivial para el canvas; no hay motivo
  para imponer un tope.

- **Sonido diferido a un spec de audio posterior.**
  Razón: el asset existe pero la integración de AudioContext merece su propio spec para
  no mezclar responsabilidades.

- **`explosions` como array global plano** en lugar de añadir estado a cada `block`.
  Razón: los bloques muertos no necesitan datos extra; un array separado es más fácil
  de limpiar al reiniciar.
