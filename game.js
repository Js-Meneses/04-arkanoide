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
  // contenido de cada pantalla — se irá completando en pasos siguientes
}

// --- Arranque ---
loadSpritesheet(() => {
  requestAnimationFrame(loop);
});
