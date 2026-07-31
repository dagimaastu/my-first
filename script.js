const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const startBtn = document.getElementById('start-btn');

const gridSize = 20;
const tileCount = 21;
const initialSpeed = 7;
let snake;
let food;
let direction;
let nextDirection;
let score;
let running;
let gameLoop;
let speed;
let best = Number(localStorage.getItem('snake-best') || 0);

bestEl.textContent = best;

function resetGame() {
  snake = [{ x: 10, y: 10 }];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  speed = initialSpeed;
  scoreEl.textContent = score;
  placeFood();
}

function startGame() {
  resetGame();
  running = true;
  overlay.classList.remove('visible');
  if (gameLoop) clearInterval(gameLoop);
  gameLoop = setInterval(step, 1000 / speed);
}

function stopGame(message) {
  running = false;
  if (gameLoop) clearInterval(gameLoop);
  overlayTitle.textContent = 'Game Over';
  overlayText.textContent = message;
  overlay.classList.add('visible');
  startBtn.textContent = 'Play Again';
}

function placeFood() {
  food = {
    x: Math.floor(Math.random() * tileCount),
    y: Math.floor(Math.random() * tileCount),
  };

  const occupied = snake.some((part) => part.x === food.x && part.y === food.y);
  if (occupied) placeFood();
}

function step() {
  if (!running) return;

  direction = nextDirection;
  const head = { ...snake[0] };
  head.x += direction.x;
  head.y += direction.y;

  if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
    stopGame(`You hit the wall. Your score was ${score}.`);
    return;
  }

  const hitSelf = snake.some((part) => part.x === head.x && part.y === head.y);
  if (hitSelf) {
    stopGame(`You bit yourself. Your score was ${score}.`);
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 1;
    scoreEl.textContent = score;
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      localStorage.setItem('snake-best', String(best));
    }
    speed = Math.min(initialSpeed + Math.floor(score / 3), 15);
    clearInterval(gameLoop);
    gameLoop = setInterval(step, 1000 / speed);
    placeFood();
  } else {
    snake.pop();
  }

  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < tileCount; i += 1) {
    for (let j = 0; j < tileCount; j += 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.strokeRect(i * gridSize, j * gridSize, gridSize, gridSize);
    }
  }

  snake.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? '#4ade80' : '#22c55e';
    ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 1, gridSize - 1);
  });

  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 1, gridSize - 1);
}

function changeDirection(event) {
  const key = event.key.toLowerCase();
  const map = {
    arrowup: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 },
  };

  const desired = map[key];
  if (!desired) return;

  const isOpposite = desired.x === -direction.x && desired.y === -direction.y;
  if (!isOpposite) {
    nextDirection = desired;
  }
  event.preventDefault();
}

startBtn.addEventListener('click', () => {
  startGame();
});

document.addEventListener('keydown', changeDirection);

draw();
