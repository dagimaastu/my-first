// Canvas and UI elements
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const gameTitle = document.getElementById('game-title');
const menuOverlay = document.getElementById('menu-overlay');
const gameOverlay = document.getElementById('game-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const controlsInfo = document.getElementById('controls-info');
const gameButtons = document.querySelectorAll('.game-btn');

// Grid settings
const gridSize = 20;
const tileCount = 21;

// Game state
let currentGame = null;
let score = 0;
let best = 0;
let running = false;
let gameLoop = null;

// Load best scores from localStorage
function loadBest(gameName) {
  return Number(localStorage.getItem(`${gameName}-best`) || 0);
}

function saveBest(gameName, value) {
  localStorage.setItem(`${gameName}-best`, String(value));
}

// ==================== SNAKE GAME ====================
let snakeGame = {
  name: 'snake',
  title: '🐍 Snake',
  controls: 'Use Arrow Keys or WASD to move',
  snake: [],
  food: {},
  direction: { x: 1, y: 0 },
  nextDirection: { x: 1, y: 0 },
  speed: 7,
  
  init() {
    this.snake = [{ x: 10, y: 10 }];
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.speed = 7;
    this.placeFood();
  },
  
  placeFood() {
    do {
      this.food = {
        x: Math.floor(Math.random() * tileCount),
        y: Math.floor(Math.random() * tileCount),
      };
    } while (this.snake.some(part => part.x === this.food.x && part.y === this.food.y));
  },
  
  update() {
    this.direction = this.nextDirection;
    const head = { ...this.snake[0] };
    head.x += this.direction.x;
    head.y += this.direction.y;

    // Wall collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
      gameOver(`You hit the wall! Score: ${score}`);
      return;
    }

    // Self collision
    if (this.snake.some(part => part.x === head.x && part.y === head.y)) {
      gameOver(`You bit yourself! Score: ${score}`);
      return;
    }

    this.snake.unshift(head);

    // Food collision
    if (head.x === this.food.x && head.y === this.food.y) {
      score++;
      scoreEl.textContent = score;
      if (score > best) {
        best = score;
        bestEl.textContent = best;
        saveBest(this.name, best);
      }
      this.speed = Math.min(7 + Math.floor(score / 3), 15);
      clearInterval(gameLoop);
      gameLoop = setInterval(() => this.update(), 1000 / this.speed);
      this.placeFood();
    } else {
      this.snake.pop();
    }

    this.draw();
  },
  
  draw() {
    clearCanvas();
    
    // Draw grid
    for (let i = 0; i < tileCount; i++) {
      for (let j = 0; j < tileCount; j++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.strokeRect(i * gridSize, j * gridSize, gridSize, gridSize);
      }
    }

    // Draw snake
    this.snake.forEach((part, index) => {
      ctx.fillStyle = index === 0 ? '#4ade80' : '#22c55e';
      ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 1, gridSize - 1);
    });

    // Draw food
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(this.food.x * gridSize, this.food.y * gridSize, gridSize - 1, gridSize - 1);
  },
  
  handleInput(key) {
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
    if (!desired) return false;

    const isOpposite = desired.x === -this.direction.x && desired.y === -this.direction.y;
    if (!isOpposite) {
      this.nextDirection = desired;
    }
    return true;
  }
};

// ==================== PONG GAME ====================
let pongGame = {
  name: 'pong',
  title: '🏓 Pong',
  controls: 'Use W/S or ↑/↓ to move your paddle',
  playerY: 8,
  aiY: 8,
  paddleHeight: 4,
  paddleWidth: 1,
  ball: { x: 10, y: 10, dx: 0.3, dy: 0.3 },
  aiSpeed: 0.15,
  
  init() {
    this.playerY = 8;
    this.aiY = 8;
    this.resetBall();
  },
  
  resetBall() {
    this.ball = {
      x: 10,
      y: 10,
      dx: (Math.random() > 0.5 ? 0.3 : -0.3),
      dy: (Math.random() - 0.5) * 0.4
    };
  },
  
  update() {
    // Move ball
    this.ball.x += this.ball.dx;
    this.ball.y += this.ball.dy;

    // Ball bounce off top/bottom
    if (this.ball.y <= 0 || this.ball.y >= tileCount - 1) {
      this.ball.dy *= -1;
    }

    // Player paddle collision
    if (this.ball.x <= 2 && 
        this.ball.y >= this.playerY && 
        this.ball.y <= this.playerY + this.paddleHeight) {
      this.ball.dx = Math.abs(this.ball.dx) * 1.05;
      this.ball.x = 2;
    }

    // AI paddle collision
    if (this.ball.x >= tileCount - 3 && 
        this.ball.y >= this.aiY && 
        this.ball.y <= this.aiY + this.paddleHeight) {
      this.ball.dx = -Math.abs(this.ball.dx) * 1.05;
      this.ball.x = tileCount - 3;
    }

    // AI movement
    const targetY = this.ball.y - this.paddleHeight / 2;
    if (this.aiY < targetY) {
      this.aiY += this.aiSpeed;
    } else {
      this.aiY -= this.aiSpeed;
    }
    this.aiY = Math.max(0, Math.min(tileCount - this.paddleHeight - 1, this.aiY));

    // Scoring
    if (this.ball.x < 0) {
      gameOver(`AI wins! Score: ${score}`);
      return;
    }
    if (this.ball.x >= tileCount) {
      score++;
      scoreEl.textContent = score;
      if (score > best) {
        best = score;
        bestEl.textContent = best;
        saveBest(this.name, best);
      }
      this.resetBall();
    }

    this.draw();
  },
  
  draw() {
    clearCanvas();

    // Draw center line
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw paddles
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(2 * gridSize, this.playerY * gridSize, this.paddleWidth * gridSize, this.paddleHeight * gridSize);
    
    ctx.fillStyle = '#f472b6';
    ctx.fillRect((tileCount - 3) * gridSize, this.aiY * gridSize, this.paddleWidth * gridSize, this.paddleHeight * gridSize);

    // Draw ball
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(
      this.ball.x * gridSize + gridSize / 2,
      this.ball.y * gridSize + gridSize / 2,
      gridSize / 2 - 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  },
  
  handleInput(key) {
    const paddleSpeed = 2;
    if (key === 'w' || key === 'arrowup') {
      this.playerY = Math.max(0, this.playerY - paddleSpeed);
      return true;
    }
    if (key === 's' || key === 'arrowdown') {
      this.playerY = Math.min(tileCount - this.paddleHeight - 1, this.playerY + paddleSpeed);
      return true;
    }
    return false;
  }
};

// ==================== BREAKOUT GAME ====================
let breakoutGame = {
  name: 'breakout',
  title: '🧱 Breakout',
  controls: 'Use ←/→ or A/D to move paddle',
  paddleX: 9,
  paddleWidth: 4,
  ball: { x: 10, y: 15, dx: 0.25, dy: -0.25 },
  bricks: [],
  brickRows: 5,
  brickCols: 10,
  
  init() {
    this.paddleX = 8;
    this.resetBall();
    this.createBricks();
  },
  
  resetBall() {
    this.ball = {
      x: 10,
      y: 15,
      dx: (Math.random() > 0.5 ? 0.25 : -0.25),
      dy: -0.25
    };
  },
  
  createBricks() {
    this.bricks = [];
    const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];
    for (let row = 0; row < this.brickRows; row++) {
      for (let col = 0; col < this.brickCols; col++) {
        this.bricks.push({
          x: col + 0.5,
          y: row + 1,
          active: true,
          color: colors[row]
        });
      }
    }
  },
  
  update() {
    this.ball.x += this.ball.dx;
    this.ball.y += this.ball.dy;

    // Wall collisions
    if (this.ball.x <= 0 || this.ball.x >= tileCount - 1) {
      this.ball.dx *= -1;
    }
    if (this.ball.y <= 0) {
      this.ball.dy *= -1;
    }

    // Paddle collision
    if (this.ball.y >= tileCount - 3 &&
        this.ball.x >= this.paddleX &&
        this.ball.x <= this.paddleX + this.paddleWidth) {
      this.ball.dy = -Math.abs(this.ball.dy);
      this.ball.y = tileCount - 3;
      
      // Add angle based on where ball hits paddle
      const hitPos = (this.ball.x - this.paddleX) / this.paddleWidth - 0.5;
      this.ball.dx = hitPos * 0.5;
    }

    // Brick collisions
    this.bricks.forEach(brick => {
      if (brick.active &&
          this.ball.x >= brick.x - 0.5 && this.ball.x <= brick.x + 0.5 &&
          this.ball.y >= brick.y - 0.5 && this.ball.y <= brick.y + 0.5) {
        brick.active = false;
        this.ball.dy *= -1;
        score++;
        scoreEl.textContent = score;
        if (score > best) {
          best = score;
          bestEl.textContent = best;
          saveBest(this.name, best);
        }
      }
    });

    // Check win
    if (this.bricks.every(b => !b.active)) {
      this.createBricks();
      this.resetBall();
    }

    // Ball out
    if (this.ball.y >= tileCount) {
      gameOver(`Ball lost! Score: ${score}`);
      return;
    }

    this.draw();
  },
  
  draw() {
    clearCanvas();

    // Draw bricks
    this.bricks.forEach(brick => {
      if (brick.active) {
        ctx.fillStyle = brick.color;
        ctx.fillRect(
          brick.x * gridSize - gridSize / 2 + 1,
          brick.y * gridSize - gridSize / 2 + 1,
          gridSize - 2,
          gridSize - 2
        );
      }
    });

    // Draw paddle
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(
      this.paddleX * gridSize,
      (tileCount - 3) * gridSize,
      this.paddleWidth * gridSize,
      gridSize
    );

    // Draw ball
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(
      this.ball.x * gridSize + gridSize / 2,
      this.ball.y * gridSize + gridSize / 2,
      gridSize / 2 - 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  },
  
  handleInput(key) {
    const speed = 1;
    if (key === 'a' || key === 'arrowleft') {
      this.paddleX = Math.max(0, this.paddleX - speed);
      return true;
    }
    if (key === 'd' || key === 'arrowright') {
      this.paddleX = Math.min(tileCount - this.paddleWidth, this.paddleX + speed);
      return true;
    }
    return false;
  }
};

// ==================== GAME MANAGER ====================
function clearCanvas() {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function startGame(gameName) {
  // Stop any running game
  if (gameLoop) {
    clearInterval(gameLoop);
  }

  // Select game
  switch(gameName) {
    case 'snake':
      currentGame = snakeGame;
      break;
    case 'pong':
      currentGame = pongGame;
      break;
    case 'breakout':
      currentGame = breakoutGame;
      break;
    default:
      return;
  }

  // Setup UI
  gameTitle.textContent = currentGame.title;
  controlsInfo.textContent = currentGame.controls;
  score = 0;
  scoreEl.textContent = score;
  best = loadBest(currentGame.name);
  bestEl.textContent = best;

  // Initialize game
  currentGame.init();
  running = true;

  // Hide menu, show game
  menuOverlay.classList.remove('visible');
  gameOverlay.classList.remove('visible');

  // Start game loop
  currentGame.draw();
  gameLoop = setInterval(() => currentGame.update(), 1000 / 15);
}

function gameOver(message) {
  running = false;
  if (gameLoop) {
    clearInterval(gameLoop);
  }
  overlayTitle.textContent = 'Game Over';
  overlayText.textContent = message;
  gameOverlay.classList.add('visible');
}

function showMenu() {
  if (gameLoop) {
    clearInterval(gameLoop);
  }
  running = false;
  gameOverlay.classList.remove('visible');
  menuOverlay.classList.add('visible');
  gameTitle.textContent = 'Arcade';
  controlsInfo.textContent = 'Select a game to see controls';
  clearCanvas();
}

// Event Listeners
gameButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const gameName = btn.getAttribute('data-game');
    startGame(gameName);
  });
});

restartBtn.addEventListener('click', () => {
  if (currentGame) {
    startGame(currentGame.name);
  }
});

menuBtn.addEventListener('click', showMenu);

document.addEventListener('keydown', (event) => {
  if (!running || !currentGame) return;
  
  const key = event.key.toLowerCase();
  if (currentGame.handleInput(key)) {
    event.preventDefault();
  }
});

// Initial draw
clearCanvas();
