# 03-niveles-y-sonidos

- **Estado:** Implemented
- **Fecha:** 2026-05-29
- **Dependencias:** 01-arkanoid-mvp, 02-block-destruction-animation
- **Objetivo:** Añadir progresión de 3 niveles con dificultad escalada (bloques grises de 2 golpes,
  velocidad base creciente por nivel y aceleración por bloque roto), pantalla de transición entre
  niveles, y sonidos de rebote y destrucción al colisionar con bloques.

## Alcance

### Dentro de este spec
- 3 niveles en total (el nivel actual del MVP se convierte en nivel 1; se añaden niveles 2 y 3)
- Layouts de bloques definidos en un archivo `levels.js` separado
- Bloques grises (`block_gray`) resisten 2 golpes; al primer golpe cambian visualmente a `block_red`
- Velocidad base de la pelota escala por nivel; dentro de cada nivel, cada bloque roto incrementa la velocidad
- Pantalla "Nivel completado" con botón "Continuar" al limpiar todos los bloques de un nivel (salvo el último)
- Pantalla de victoria final distinta a la actual al completar el nivel 3
- Sonido `ball-bounce.mp3` al rebotar contra un bloque sin destruirlo
- Sonido `break-sound.mp3` al destruir un bloque
- AudioContext inicializado al pulsar el botón "Jugar" en el menú
- Sin control de volumen en pantalla (el jugador usa el volumen del sistema)

### Fuera de este spec
- Sonidos de rebote con bordes laterales, techo o paddle
- Niveles adicionales más allá del 3
- Efectos visuales en bloques grises al recibir el primer golpe (más allá del cambio de sprite)
- Guardado de progreso entre sesiones (niveles completados, puntuación acumulada)
- Dificultad variable dentro de un mismo nivel (enemigos, power-ups)

## Modelo de datos

### Archivo nuevo: `levels.js`

Expone una constante global `LEVELS` — array de 3 niveles. Cada nivel es un array de filas;
cada fila es un array de strings de color o `null` para celda vacía:

```js
LEVELS = [
  // Nivel 1 (layout actual del MVP migrado aquí)
  [
    ['red', 'red', 'red', ...],
    ['cyan', null, 'cyan', ...],
    // ...
  ],
  // Nivel 2
  [ ... ],
  // Nivel 3
  [ ... ]
]
```

Colores válidos: `'gray'`, `'red'`, `'yellow'`, `'cyan'`, `'magenta'`, `'hotpink'`, `'green'`.
`'gray'` es el único color que genera un bloque de 2 golpes.

### Cambios en la estructura `Block`

Se añaden dos campos:

```js
block = {
  // ...campos existentes (x, y, w, h, alive)...
  color:  String,  // color de display actual; cambia de 'gray' → 'red' al primer golpe
  hits:   Number,  // golpes restantes; bloques grises inician en 2, el resto en 1
}
```

Al construir bloques desde `LEVELS`, `hits` se inicializa según el color:
`hits = (color === 'gray') ? 2 : 1`.

### Cambios en el estado global del juego

```js
currentLevel    = Number  // índice 0-based del nivel activo (0, 1, 2)
blocksDestroyed = Number  // bloques rotos en el nivel actual; se reinicia al cambiar de nivel
```

`state.screen` añade un valor posible: `'level-complete'`.

### Constantes de velocidad (en `game.js`)

```js
BASE_SPEEDS     = [200, 250, 310]  // px/s base por nivel (valores a ajustar en impl.)
SPEED_INCREMENT = 3                // px/s extra por cada bloque destruido
```

Velocidad efectiva de la pelota: `BASE_SPEEDS[currentLevel] + blocksDestroyed * SPEED_INCREMENT`.
Se recalcula en el momento de la colisión, no en cada frame.

### Audio

```js
audioCtx = null          // AudioContext; se instancia al pulsar "Jugar"
sounds   = {             // AudioBuffers cargados al iniciar el nivel 1
  bounce: AudioBuffer,
  break:  AudioBuffer
}
```

Reproducción: `audioCtx.createBufferSource()` + `.start()` por cada evento
(sin reutilizar nodos — la Web Audio API no lo permite).

## Plan de implementación

1. **Crear `levels.js`** — definir `LEVELS` con 3 layouts. El nivel 1 es el grid actual del
   MVP migrado a este formato; los niveles 2 y 3 son diseños nuevos que incluyen bloques `'gray'`.

2. **Actualizar `index.html`** — añadir `<script src="levels.js"></script>` antes de `game.js`.

3. **Añadir constantes y variables globales en `game.js`** — `BASE_SPEEDS`, `SPEED_INCREMENT`,
   `currentLevel = 0`, `blocksDestroyed = 0`.

4. **Extraer construcción de bloques en `loadLevel(index)`** — reemplazar el layout hardcodeado
   por una función que lea `LEVELS[index]`, construya los objetos `Block` con `hits` según color
   (`gray → 2`, resto → `1`) y los asigne a la variable global de bloques.

5. **Actualizar colisión pelota-bloque en `update(dt)`**:
   - Al colisionar: decrementar `block.hits`.
   - Si `block.hits > 0` (bloque gris sobrevive): cambiar `block.color` a `'red'`; reproducir
     `sounds.bounce`.
   - Si `block.hits === 0` (bloque destruido): marcar `block.alive = false`, crear explosión,
     incrementar `blocksDestroyed`, recalcular velocidad de la pelota
     (`BASE_SPEEDS[currentLevel] + blocksDestroyed * SPEED_INCREMENT`); reproducir `sounds.break`.

6. **Implementar pantalla `'level-complete'`** — render con mensaje "Nivel X completado" y botón
   "Continuar"; handler que al pulsarlo ejecuta la transición al nivel siguiente.

7. **Implementar transición de nivel** — `currentLevel++`, `blocksDestroyed = 0`,
   `explosions = []`, llamar a `loadLevel(currentLevel)`, resetear posición de pelota y paddle,
   cambiar `state.screen` a `'playing'`.

8. **Actualizar condición de nivel completo** — al quedar cero bloques vivos:
   - Si `currentLevel < 2` → `state.screen = 'level-complete'`.
   - Si `currentLevel === 2` → `state.screen = 'victory'`.

9. **Actualizar pantalla de victoria final** — diseñar una pantalla distinta a la actual
   (mensaje diferente, sin "Reintentar"; botón "Jugar de nuevo" vuelve al nivel 1).

10. **Inicializar audio al pulsar "Jugar"** — en el handler del botón: crear `audioCtx`,
    cargar `ball-bounce.mp3` y `break-sound.mp3` con `fetch` + `decodeAudioData`,
    guardar los buffers en `sounds`.

11. **Reproducir sonidos** — función `playSound(buffer)` que crea un `BufferSourceNode`,
    lo conecta a `audioCtx.destination` y llama a `.start()`. Llamarla desde el paso 5.
    Si `audioCtx` es `null`, omitir sin error.

## Criterios de aceptación

**Niveles**
- [x] El juego carga el nivel 1 al iniciar una partida; el layout coincide con el definido en `LEVELS[0]`
- [x] Al destruir todos los bloques del nivel 1, aparece la pantalla "Nivel 1 completado" con botón "Continuar"
- [x] Al pulsar "Continuar", el nivel 2 carga con su propio layout, la pelota y el paddle se reposicionan
- [x] Al destruir todos los bloques del nivel 2, aparece la pantalla "Nivel 2 completado" con botón "Continuar"
- [x] Al pulsar "Continuar", el nivel 3 carga correctamente
- [x] Al destruir todos los bloques del nivel 3, aparece la pantalla de victoria final (distinta a la de nivel completado)
- [x] El botón "Jugar de nuevo" en la victoria final reinicia desde el nivel 1

**Bloques grises de 2 golpes**
- [x] Un bloque gris recibe el primer golpe: cambia visualmente a rojo, la pelota rebota, el bloque sigue vivo
- [x] Un bloque gris recibe el segundo golpe: se destruye con animación de explosión (color rojo)
- [x] Los bloques de cualquier otro color se destruyen en un solo golpe, sin cambio visual previo

**Velocidad escalada**
- [x] La pelota en el nivel 2 arranca visiblemente más rápida que en el nivel 1
- [x] La pelota en el nivel 3 arranca visiblemente más rápida que en el nivel 2
- [x] Dentro de cada nivel, la pelota acelera de forma perceptible a medida que se rompen bloques
- [x] La velocidad se reinicia a la base del nivel correspondiente al cargar un nivel nuevo

**Sonidos**
- [x] Al pulsar "Jugar" en el menú, el AudioContext se inicializa sin errores en consola
- [x] Al rebotar contra un bloque gris en el primer golpe, se reproduce `ball-bounce.mp3`
- [x] Al destruir cualquier bloque, se reproduce `break-sound.mp3`
- [x] Dos destrucciones casi simultáneas reproducen dos sonidos sin que uno cancele al otro
- [x] Si no hubo interacción previa al menú (caso edge), no se lanza error por AudioContext bloqueado

**Regresión**
- [x] Las vidas, puntuación, animaciones de explosión y Game Over funcionan igual que antes

## Decisiones tomadas y descartadas

- **3 niveles en total (no más).** Se evaluó empezar con 5, pero 3 permite validar la
  mecánica de progresión sin comprometer tiempo de diseño de layouts. Escalar a más niveles
  es trivial añadiendo entradas a `LEVELS`.

- **Layouts en `levels.js` separado** en lugar de hardcodearlos en `game.js`.
  Razón: mantiene `game.js` enfocado en lógica; los layouts son datos, no código.

- **Bloque gris dañado → sprite `block_red`** en lugar de opacidad reducida o sprite nuevo.
  Razón: reutiliza assets existentes sin requerir cambios en el spritesheet; el cambio de
  color es suficientemente claro para el jugador.

- **Explosión del bloque gris usa color `'red'`** (el color visual en el momento del golpe
  final). Razón: coherencia visual — el bloque ya se ve rojo, la explosión lo confirma.

- **Velocidad recalculada en el momento de la colisión**, no en cada frame.
  Razón: más eficiente y evita aceleraciones fantasma en frames intermedios.

- **Velocidad base del nivel 1 es la misma que en el MVP actual** para no romper la
  experiencia conocida; los valores de `BASE_SPEEDS` se ajustan durante la implementación.

- **AudioContext inicializado en "Jugar"**, no en el primer rebote ni en un botón de mute.
  Razón: es el gesto de usuario más natural y garantiza que el contexto esté listo antes
  de que empiece el juego.

- **Sin control de volumen en pantalla.** El jugador usa el volumen del sistema.
  Razón: añadir UI de audio es alcance de otro spec; los assets de sonido son sutiles.

- **Sonido `bounce` solo en colisiones que no destruyen** (bloque gris primer golpe).
  Razón: cuando un bloque se destruye, `break` es suficiente; superponer ambos sonaría mal.

- **Spec combinado (niveles + sonidos)** en lugar de dos specs separados.
  Decisión del usuario; se registra para contexto futuro.

## Riesgos identificados

- **AudioContext bloqueado por el navegador.** Algunos navegadores bloquean la creación del
  contexto incluso con un clic si la política de autoplay es estricta. Mitigación: envolver
  la creación en `try/catch` y registrar un warning en consola sin romper el juego.

- **Velocidad demasiado alta en niveles avanzados.** La combinación de velocidad base elevada
  y muchos bloques rotos puede hacer el juego injugable en el nivel 3. Mitigación: los valores
  de `BASE_SPEEDS` y `SPEED_INCREMENT` se calibran manualmente durante la implementación;
  considerar un tope máximo de velocidad (`MAX_SPEED`).

- **Explosión con color incorrecto en bloque gris.** Si la explosión lee `block.color` antes
  de que cambie a `'red'`, usará `'gray'` — y `EXPLOSION_FRAMES['gray']` puede no existir.
  Mitigación: verificar que el cambio de `block.color` ocurra antes de crear el objeto
  `Explosion`, o mapear explícitamente `'gray'` → `'red'` al construir la explosión.

- **Estado sucio al Game Over en mitad de un nivel.** Si el jugador pierde todas las vidas
  en el nivel 2 y reinicia, `currentLevel` y `blocksDestroyed` deben resetearse a 0.
  Mitigación: incluir este reset en el paso de reinicio del juego (ya cubierto en el plan,
  pero fácil de olvidar).
