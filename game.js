// --- Constantes de configuración ---
const CANVAS_W       = 480;
const CANVAS_H       = 640;
const BALL_SPEED     = 300;   // px/s
const PADDLE_SPEED   = 400;   // px/s
const BLOCK_ROWS     = 7;
const BLOCK_COLS     = 11;
const BLOCK_W        = 40;
const BLOCK_H        = 20;
const POINTS_PER_BLOCK = 10;

const BASE_SPEEDS     = [200, 250, 310]; // px/s base por nivel
const SPEED_INCREMENT = 3;              // px/s extra por bloque destruido

const BLOCK_COLORS = ['gray', 'red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green'];
const BLOCK_OFFSET_X = (CANVAS_W - BLOCK_COLS * BLOCK_W) / 2;  // centrado horizontal
const BLOCK_OFFSET_Y = 60;                                       // margen superior

// --- Canvas ---
const canvas = document.getElementById('gameCanvas');
canvas.width  = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

// --- Estado global ---
let state = {
  screen: 'title',   // 'title' | 'playing' | 'gameover' | 'victory'
  score: 0,
  lives: 3,
};

const PADDLE_W = 96;
const PADDLE_H = 16;
const PADDLE_Y = CANVAS_H - 40;
const MIN_VY   = BALL_SPEED * 0.3; // evita trayectorias casi horizontales

const BALL_RADIUS = 8;

let ball            = {};
let paddle          = {};
let blocks          = [];
let explosions      = [];
let currentLevel    = 0;
let blocksDestroyed = 0;
let audioCtx        = null;
let sounds          = { bounce: null, break: null };

// --- Teclado ---
const keys = {};
document.addEventListener('keydown', e => { keys[e.key] = true; });
document.addEventListener('keyup',   e => { keys[e.key] = false; });

// --- Loop principal ---
let lastTime = null;

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // segundos, max 50ms
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

function initPaddle() {
  paddle = {
    x: CANVAS_W / 2 - PADDLE_W / 2,
    y: PADDLE_Y,
    width: PADDLE_W,
    height: PADDLE_H,
  };
}

function loadLevel(index) {
  blocks = [];
  const layout = LEVELS[index];
  for (let row = 0; row < layout.length; row++) {
    for (let col = 0; col < layout[row].length; col++) {
      const color = layout[row][col];
      if (color === null) continue;
      blocks.push({
        x:      BLOCK_OFFSET_X + col * BLOCK_W,
        y:      BLOCK_OFFSET_Y + row * BLOCK_H,
        width:  BLOCK_W,
        height: BLOCK_H,
        color,
        hits:   color === 'gray' ? 2 : 1,
        alive:  true,
      });
    }
  }
}

function initBall() {
  // Ángulo entre -45° y 45° hacia arriba desde el centro
  const angle = (Math.random() * 90 - 45) * (Math.PI / 180);
  const spd   = effectiveBallSpeed();
  ball = {
    x:  CANVAS_W / 2,
    y:  PADDLE_Y - BALL_RADIUS - 2,
    vx: spd * Math.sin(angle),
    vy: -spd * Math.cos(angle),
    radius: BALL_RADIUS,
  };
}

function collideBallPaddle() {
  const r = ball.radius;
  if (
    ball.vy > 0 &&
    ball.x + r > paddle.x &&
    ball.x - r < paddle.x + paddle.width &&
    ball.y + r > paddle.y &&
    ball.y - r < paddle.y + paddle.height
  ) {
    // Ángulo de rebote según punto de impacto en el paddle (-1 a 1)
    const impact = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
    const angle  = impact * 60 * (Math.PI / 180); // max ±60°
    const spd    = effectiveBallSpeed();
    ball.vx = spd * Math.sin(angle);
    ball.vy = -spd * Math.cos(angle);
    ball.y  = paddle.y - r;
  }
}

function collideBallBlocks() {
  const r = ball.radius;
  for (const b of blocks) {
    if (!b.alive) continue;
    if (
      ball.x + r < b.x || ball.x - r > b.x + b.width ||
      ball.y + r < b.y || ball.y - r > b.y + b.height
    ) continue;

    b.hits -= 1;

    if (b.hits > 0) {
      // Bloque gris dañado: cambia visualmente a rojo y sobrevive
      b.color = 'red';
      playSound(sounds.bounce);
    } else {
      // Bloque destruido
      b.alive = false;
      state.score += POINTS_PER_BLOCK;
      explosions.push({ x: b.x, y: b.y, w: b.width, h: b.height, color: b.color, frame: 0, elapsed: 0 });
      blocksDestroyed += 1;
      clampBallSpeed(); // aplica la nueva velocidad efectiva
      playSound(sounds.break);
    }

    // Determinar eje de colisión por menor solapamiento
    const overlapLeft   = (ball.x + r) - b.x;
    const overlapRight  = (b.x + b.width) - (ball.x - r);
    const overlapTop    = (ball.y + r) - b.y;
    const overlapBottom = (b.y + b.height) - (ball.y - r);
    const minH = Math.min(overlapLeft, overlapRight);
    const minV = Math.min(overlapTop, overlapBottom);

    if (minH < minV) {
      ball.vx = -ball.vx;
    } else {
      ball.vy = -ball.vy;
    }
    break; // un bloque por frame evita rebotes dobles
  }
}

function effectiveBallSpeed() {
  return BASE_SPEEDS[currentLevel] + blocksDestroyed * SPEED_INCREMENT;
}

function clampBallSpeed() {
  const target = effectiveBallSpeed();
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0) {
    ball.vx = (ball.vx / speed) * target;
    ball.vy = (ball.vy / speed) * target;
  }
  if (Math.abs(ball.vy) < MIN_VY) {
    ball.vy = ball.vy < 0 ? -MIN_VY : MIN_VY;
    const newSpeed = Math.hypot(ball.vx, ball.vy);
    ball.vx = (ball.vx / newSpeed) * target;
    ball.vy = (ball.vy / newSpeed) * target;
  }
}

function updateBall(dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Rebote pared izquierda / derecha
  if (ball.x - ball.radius < 0) {
    ball.x = ball.radius;
    ball.vx = Math.abs(ball.vx);
    clampBallSpeed();
  } else if (ball.x + ball.radius > CANVAS_W) {
    ball.x = CANVAS_W - ball.radius;
    ball.vx = -Math.abs(ball.vx);
    clampBallSpeed();
  }

  // Rebote techo
  if (ball.y - ball.radius < 0) {
    ball.y = ball.radius;
    ball.vy = Math.abs(ball.vy);
    clampBallSpeed();
  }
}

function updatePaddle(dt) {
  if (keys['ArrowLeft'])  paddle.x -= PADDLE_SPEED * dt;
  if (keys['ArrowRight']) paddle.x += PADDLE_SPEED * dt;
  paddle.x = Math.max(0, Math.min(CANVAS_W - paddle.width, paddle.x));
}

function checkBallOut() {
  if (ball.y - ball.radius > CANVAS_H) {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.screen = 'gameover';
    } else {
      initBall();
    }
  }
}

function checkVictory() {
  if (blocks.every(b => !b.alive)) {
    state.screen = currentLevel < 2 ? 'level-complete' : 'victory';
  }
}

function updateExplosions(dt) {
  for (const e of explosions) {
    e.elapsed += dt * 1000;
    e.frame = Math.min(3, Math.floor(e.elapsed / (EXPLOSION_DURATION / 4)));
  }
  explosions = explosions.filter(e => e.elapsed < EXPLOSION_DURATION);
}

function update(dt) {
  if (state.screen === 'playing') {
    updatePaddle(dt);
    updateBall(dt);
    collideBallPaddle();
    collideBallBlocks();
    checkBallOut();
    checkVictory();
    updateExplosions(dt);
  }
}

function render() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  if (state.screen === 'title')          renderTitle();
  if (state.screen === 'playing')        renderPlaying();
  if (state.screen === 'gameover')       renderGameOver();
  if (state.screen === 'victory')        renderVictory();
  if (state.screen === 'level-complete') renderLevelComplete();
}

// --- Pantalla de Nivel Completado ---
function renderLevelComplete() {
  ctx.textAlign = 'center';

  ctx.fillStyle = '#ff0';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(`¡Nivel ${currentLevel + 1}`, CANVAS_W / 2, CANVAS_H / 2 - 70);
  ctx.fillText('completado!', CANVAS_W / 2, CANVAS_H / 2 - 20);

  ctx.fillStyle = '#fff';
  ctx.font = '20px monospace';
  ctx.fillText(`Puntaje: ${state.score}`, CANVAS_W / 2, CANVAS_H / 2 + 30);

  const bw = 200, bh = 44;
  const bx = CANVAS_W / 2 - bw / 2;
  const by = CANVAS_H / 2 + 65;
  ctx.fillStyle = '#fff';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#000';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('Continuar', CANVAS_W / 2, by + 29);
}

// --- Pantalla de Victoria final (completar los 3 niveles) ---
function renderVictory() {
  ctx.textAlign = 'center';

  // Título destacado en dorado
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 42px monospace';
  ctx.fillText('¡JUEGO', CANVAS_W / 2, CANVAS_H / 2 - 100);
  ctx.fillText('COMPLETADO!', CANVAS_W / 2, CANVAS_H / 2 - 52);

  // Subtítulo
  ctx.fillStyle = '#fff';
  ctx.font = '18px monospace';
  ctx.fillText('Superaste los 3 niveles', CANVAS_W / 2, CANVAS_H / 2 - 10);

  // Puntaje final resaltado
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`Puntaje final: ${state.score}`, CANVAS_W / 2, CANVAS_H / 2 + 30);

  // Botón Jugar de nuevo
  const bw = 240, bh = 44;
  const bx = CANVAS_W / 2 - bw / 2;
  const by = CANVAS_H / 2 + 70;
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#000';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('Jugar de nuevo', CANVAS_W / 2, by + 29);
}

// --- Pantalla de Game Over ---
function renderGameOver() {
  ctx.textAlign = 'center';

  ctx.fillStyle = '#f33';
  ctx.font = 'bold 56px monospace';
  ctx.fillText('GAME OVER', CANVAS_W / 2, CANVAS_H / 2 - 60);

  ctx.fillStyle = '#fff';
  ctx.font = '22px monospace';
  ctx.fillText(`Puntaje: ${state.score}`, CANVAS_W / 2, CANVAS_H / 2);

  // Botón Reintentar
  const bw = 200, bh = 44;
  const bx = CANVAS_W / 2 - bw / 2;
  const by = CANVAS_H / 2 + 40;
  ctx.fillStyle = '#fff';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#000';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('Reintentar', CANVAS_W / 2, by + 29);
}

function renderHUD() {
  ctx.font = '16px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(`Puntaje: ${state.score}`, 8, 20);

  ctx.textAlign = 'right';
  ctx.fillText(`Vidas: ${state.lives}`, CANVAS_W - 8, 20);
}

function renderExplosions() {
  for (const e of explosions) {
    drawFrame(ctx, EXPLOSION_FRAMES[e.color][e.frame], e.x, e.y, e.w, e.h);
  }
}

function renderPlaying() {
  renderHUD();
  for (const b of blocks) {
    if (b.alive) drawSprite(ctx, 'block_' + b.color, b.x, b.y, b.width, b.height);
  }
  renderExplosions();
  drawSprite(ctx, 'paddle', paddle.x, paddle.y, paddle.width, paddle.height);
  drawSprite(ctx, 'ball',
    ball.x - ball.radius, ball.y - ball.radius,
    ball.radius * 2, ball.radius * 2);
}

// --- Pantalla de título ---
function renderTitle() {
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';

  ctx.font = 'bold 64px monospace';
  ctx.fillText('ARKANOID', CANVAS_W / 2, CANVAS_H / 2 - 40);

  ctx.font = '20px monospace';
  ctx.fillText('Presioná para jugar', CANVAS_W / 2, CANVAS_H / 2 + 20);
}

// --- Inputs para pantalla de título ---
function startGame() {
  state.screen    = 'playing';
  state.score     = 0;
  state.lives     = 3;
  explosions      = [];
  currentLevel    = 0;
  blocksDestroyed = 0;
  initPaddle();
  loadLevel(0);
  initBall();
}

function startNextLevel() {
  currentLevel    += 1;
  blocksDestroyed  = 0;
  explosions       = [];
  initPaddle();
  loadLevel(currentLevel);
  initBall();
  state.screen = 'playing';
}

async function initAudio() {
  if (audioCtx !== null) return; // ya inicializado
  try {
    audioCtx = new AudioContext();
    const [bufBounce, bufBreak] = await Promise.all([
      fetch('assets/sounds/ball-bounce.mp3').then(r => r.arrayBuffer()).then(b => audioCtx.decodeAudioData(b)),
      fetch('assets/sounds/break-sound.mp3').then(r => r.arrayBuffer()).then(b => audioCtx.decodeAudioData(b)),
    ]);
    sounds.bounce = bufBounce;
    sounds.break  = bufBreak;
  } catch (err) {
    console.warn('Audio no disponible:', err);
  }
}

function playSound(buffer) {
  if (!audioCtx || !buffer) return;
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(audioCtx.destination);
  source.start();
}

function onTitleInput() {
  if (state.screen !== 'title') return;
  initAudio();
  startGame();
}

canvas.addEventListener('click', onTitleInput);
document.addEventListener('keydown', e => {
  onTitleInput(e);
  if (e.key === 'Enter') {
    if (state.screen === 'gameover' || state.screen === 'victory') startGame();
  }
});

canvas.addEventListener('click', () => {
  if (state.screen === 'gameover' || state.screen === 'victory') startGame();
  if (state.screen === 'level-complete') startNextLevel();
});

// --- Mouse: mover paddle ---
canvas.addEventListener('mousemove', e => {
  if (state.screen !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  paddle.x = Math.max(0, Math.min(CANVAS_W - paddle.width, mouseX - paddle.width / 2));
});

// --- Arranque ---
loadSpritesheet(() => {
  requestAnimationFrame(loop);
});
