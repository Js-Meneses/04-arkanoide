# CLAUDE.md

Este archivo proporciona orientación a Claude Code (claude.ai/code) al trabajar con el código de este repositorio.

## Descripción del proyecto

Juego de Arkanoid en JavaScript puro — sin herramientas de construcción, sin bundler, sin npm. El juego se ejecuta directamente en el navegador abriendo `index.html`. El flujo de desarrollo utiliza las skills de desarrollo guiado por especificaciones `/spec` y `/spec-impl`.

## Desarrollo

**Ejecutar el juego:** Abrir `index.html` en un navegador (no se necesita servidor para la mayoría de las funciones; usar un servidor HTTP local si la carga de assets falla por CORS).

```powershell
# Servidor local rápido si es necesario
npx serve .
# o
python -m http.server 8080
```

**Sin paso de compilación, sin comando de lint, sin test runner.** Todo el código es JS puro cargado mediante etiquetas `<script>`.

## Assets

### Spritesheet (`assets/spritesheet.js`)

Expone tres funciones globales usadas en todo el juego:

- `loadSpritesheet(cb)` — carga `assets/spritesheet-breakout.png` una sola vez; llama a `cb` cuando está lista
- `drawSprite(ctx, name, x, y, w, h)` — dibuja un sprite por nombre; los sprites de bloques usan el prefijo `block_<color>` (ej. `block_red`, `block_cyan`)
- `drawFrame(ctx, frame, x, y, w, h)` — dibuja un frame de animación con la forma `{sx, sy, sw, sh}`

Nombres de sprites disponibles: `paddle`, `ball`, `block_gray`, `block_red`, `block_yellow`, `block_cyan`, `block_magenta`, `block_hotpink`, `block_green`

Las animaciones de explosión (`EXPLOSION_FRAMES`) tienen 4 frames por color, con duración definida por `EXPLOSION_DURATION` (150 ms).

### Sonidos (`assets/sounds/`)

- `ball-bounce.mp3`
- `break-sound.mp3`

### Skills

Este proyecto utiliza el flujo de desarrollo guiado por especificaciones:

- `/spec` — diseñar una especificación de feature antes de implementar
- `/spec-impl` — implementar una especificación aprobada paso a paso
