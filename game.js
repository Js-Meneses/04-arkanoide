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

let ball   = {};
let paddle = {};
let blocks = [];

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

function update(dt) {
  // lógica por pantalla — se irá completando en pasos siguientes
}

function render() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  if (state.screen === 'title')    renderTitle();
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
function onTitleInput() {
  if (state.screen !== 'title') return;
  state.screen = 'playing';
}

canvas.addEventListener('click', onTitleInput);
document.addEventListener('keydown', onTitleInput);

// --- Arranque ---
loadSpritesheet(() => {
  requestAnimationFrame(loop);
});
