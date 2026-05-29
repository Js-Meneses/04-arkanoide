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

let ball       = {};
let paddle     = {};
let blocks     = [];
let explosions = [];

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

function initBlocks() {
  blocks = [];
  for (let row = 0; row < BLOCK_ROWS; row++) {
    const color = BLOCK_COLORS[row];
    for (let col = 0; col < BLOCK_COLS; col++) {
      blocks.push({
        x:      BLOCK_OFFSET_X + col * BLOCK_W,
        y:      BLOCK_OFFSET_Y + row * BLOCK_H,
        width:  BLOCK_W,
        height: BLOCK_H,
        color,
        alive:  true,
      });
    }
  }
}

function initBall() {
  // Ángulo entre -45° y 45° hacia arriba desde el centro
  const angle = (Math.random() * 90 - 45) * (Math.PI / 180);
  ball = {
    x:  CANVAS_W / 2,
    y:  PADDLE_Y - BALL_RADIUS - 2,
    vx: BALL_SPEED * Math.sin(angle),
    vy: -BALL_SPEED * Math.cos(angle),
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
    ball.vx = BALL_SPEED * Math.sin(angle);
    ball.vy = -BALL_SPEED * Math.cos(angle);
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

    b.alive = false;
    state.score += POINTS_PER_BLOCK;
    explosions.push({ x: b.x, y: b.y, w: b.width, h: b.height, color: b.color, frame: 0, elapsed: 0 });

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
    clampBallSpeed();
    break; // un bloque por frame evita rebotes dobles
  }
}

function clampBallSpeed() {
  // Mantiene velocidad constante y evita trayectorias casi horizontales
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0) {
    ball.vx = (ball.vx / speed) * BALL_SPEED;
    ball.vy = (ball.vy / speed) * BALL_SPEED;
  }
  if (Math.abs(ball.vy) < MIN_VY) {
    ball.vy = ball.vy < 0 ? -MIN_VY : MIN_VY;
    const newSpeed = Math.hypot(ball.vx, ball.vy);
    ball.vx = (ball.vx / newSpeed) * BALL_SPEED;
    ball.vy = (ball.vy / newSpeed) * BALL_SPEED;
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
    state.screen = 'victory';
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

  if (state.screen === 'title')    renderTitle();
  if (state.screen === 'playing')  renderPlaying();
  if (state.screen === 'gameover') renderGameOver();
  if (state.screen === 'victory')  renderVictory();
}

// --- Pantalla de Victoria ---
function renderVictory() {
  ctx.textAlign = 'center';

  ctx.fillStyle = '#0f0';
  ctx.font = 'bold 56px monospace';
  ctx.fillText('¡VICTORIA!', CANVAS_W / 2, CANVAS_H / 2 - 60);

  ctx.fillStyle = '#fff';
  ctx.font = '22px monospace';
  ctx.fillText(`Puntaje: ${state.score}`, CANVAS_W / 2, CANVAS_H / 2);

  // Botón Jugar de nuevo
  const bw = 220, bh = 44;
  const bx = CANVAS_W / 2 - bw / 2;
  const by = CANVAS_H / 2 + 40;
  ctx.fillStyle = '#fff';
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
  state.screen = 'playing';
  state.score  = 0;
  state.lives  = 3;
  explosions   = [];
  initPaddle();
  initBlocks();
  initBall();
}

function onTitleInput() {
  if (state.screen !== 'title') return;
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
