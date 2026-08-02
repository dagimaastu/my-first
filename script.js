const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const startBtn = document.getElementById('start-btn');
const gameSelect = document.getElementById('game-select');
const controlsText = document.getElementById('controls-text');

const tileSize = 20;
const tileCount = 21;
let currentGame = 'snake';
let running = false;
let gameLoop;
let score = 0;
let best = {};

// Load best scores from localStorage
function loadBestScores() {
  best = {
    snake: Number(localStorage.getItem('snake-best') || 0),
    pong: Number(localStorage.getItem('pong-best') || 0),
    breakout: Number(localStorage.getItem('breakout-best') || 0),
    tetris: Number(localStorage.getItem('tetris-best') || 0),
    memory: Number(localStorage.getItem('memory-best') || 0),
    flappybird: Number(localStorage.getItem('flappybird-best') || 0),
  };
  updateBestDisplay();
}

function updateBestDisplay() {
  bestEl.textContent = best[currentGame] || 0;
}

function saveBestScore() {
  if (score > (best[currentGame] || 0)) {
    best[currentGame] = score;
    localStorage.setItem(`${currentGame}-best`, String(score));
    updateBestDisplay();
  }
}

// Game state variables
let snake, food, direction, nextDirection, speed;
let paddle1, paddle2, ball, aiSpeed;
let paddle, bricks, ballDir, lives;
let tetrisBoard, tetromino, nextTetromino, dropCounter, dropInterval, lastTime;
let cards, flippedCards, matchedPairs, canFlip;
let bird, pipes, pipeTimer, gravity, lift, gameStarted;

// ==================== SNAKE GAME ====================
const SnakeGame = {
  controls: 'Arrow keys or WASD to move',
  
  init() {
    snake = [{ x: 10, y: 10 }];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    speed = 7;
    scoreEl.textContent = score;
    this.placeFood();
  },

  placeFood() {
    food = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
    const occupied = snake.some((part) => part.x === food.x && part.y === food.y);
    if (occupied) this.placeFood();
  },

  update() {
    direction = nextDirection;
    const head = { ...snake[0] };
    head.x += direction.x;
    head.y += direction.y;

    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
      this.gameOver(`You hit the wall. Your score was ${score}.`);
      return;
    }

    const hitSelf = snake.some((part) => part.x === head.x && part.y === head.y);
    if (hitSelf) {
      this.gameOver(`You bit yourself. Your score was ${score}.`);
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 1;
      scoreEl.textContent = score;
      saveBestScore();
      speed = Math.min(7 + Math.floor(score / 3), 15);
      clearInterval(gameLoop);
      gameLoop = setInterval(() => this.update(), 1000 / speed);
      this.placeFood();
    } else {
      snake.pop();
    }

    this.draw();
  },

  draw() {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < tileCount; i++) {
      for (let j = 0; j < tileCount; j++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.strokeRect(i * tileSize, j * tileSize, tileSize, tileSize);
      }
    }

    snake.forEach((part, index) => {
      ctx.fillStyle = index === 0 ? '#4ade80' : '#22c55e';
      ctx.fillRect(part.x * tileSize, part.y * tileSize, tileSize - 1, tileSize - 1);
    });

    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(food.x * tileSize, food.y * tileSize, tileSize - 1, tileSize - 1);
  },

  handleKey(key) {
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
    if (!isOpposite) nextDirection = desired;
  },

  gameOver(message) {
    running = false;
    clearInterval(gameLoop);
    overlayTitle.textContent = 'Game Over';
    overlayText.textContent = message;
    overlay.classList.add('visible');
    startBtn.textContent = 'Play Again';
  },

  start() {
    this.init();
    running = true;
    overlay.classList.remove('visible');
    gameLoop = setInterval(() => this.update(), 1000 / speed);
  }
};

// ==================== PONG GAME ====================
const PongGame = {
  controls: 'W/S or Up/Down arrows to move paddle',
  
  init() {
    paddle1 = { x: 10, y: canvas.height / 2 - 40, width: 10, height: 80 };
    paddle2 = { x: canvas.width - 20, y: canvas.height / 2 - 40, width: 10, height: 80 };
    ball = { x: canvas.width / 2, y: canvas.height / 2, dx: 4, dy: 4, size: 10 };
    score = 0;
    aiSpeed = 3;
    scoreEl.textContent = score;
  },

  update() {
    // Move ball
    ball.x += ball.dx;
    ball.y += ball.dy;

    // Ball collision with top/bottom
    if (ball.y <= 0 || ball.y + ball.size >= canvas.height) {
      ball.dy *= -1;
    }

    // Ball out of bounds (scoring)
    if (ball.x <= 0) {
      this.gameOver(`Computer wins! Your score was ${score}.`);
      return;
    }
    if (ball.x >= canvas.width) {
      score += 1;
      scoreEl.textContent = score;
      saveBestScore();
      this.resetBall();
    }

    // Paddle collision
    if (this.checkPaddleCollision(paddle1) || this.checkPaddleCollision(paddle2)) {
      ball.dx *= -1;
      // Increase speed slightly
      ball.dx *= 1.05;
      ball.dy *= 1.05;
    }

    // AI movement
    const paddle2Center = paddle2.y + paddle2.height / 2;
    if (paddle2Center < ball.y - 10) {
      paddle2.y += aiSpeed;
    } else if (paddle2Center > ball.y + 10) {
      paddle2.y -= aiSpeed;
    }
    paddle2.y = Math.max(0, Math.min(canvas.height - paddle2.height, paddle2.y));

    this.draw();
  },

  checkPaddleCollision(paddle) {
    return (
      ball.x < paddle.x + paddle.width &&
      ball.x + ball.size > paddle.x &&
      ball.y < paddle.y + paddle.height &&
      ball.y + ball.size > paddle.y
    );
  },

  resetBall() {
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.dx = (Math.random() > 0.5 ? 4 : -4);
    ball.dy = (Math.random() * 6 - 3);
  },

  draw() {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Center line
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Paddles
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(paddle1.x, paddle1.y, paddle1.width, paddle1.height);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(paddle2.x, paddle2.y, paddle2.width, paddle2.height);

    // Ball
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(ball.x, ball.y, ball.size, ball.size);
  },

  handleKey(key) {
    const paddleSpeed = 30;
    if (key === 'w' || key === 'arrowup') {
      paddle1.y = Math.max(0, paddle1.y - paddleSpeed);
    }
    if (key === 's' || key === 'arrowdown') {
      paddle1.y = Math.min(canvas.height - paddle1.height, paddle1.y + paddleSpeed);
    }
    this.draw();
  },

  gameOver(message) {
    running = false;
    clearInterval(gameLoop);
    overlayTitle.textContent = 'Game Over';
    overlayText.textContent = message;
    overlay.classList.add('visible');
    startBtn.textContent = 'Play Again';
  },

  start() {
    this.init();
    running = true;
    overlay.classList.remove('visible');
    gameLoop = setInterval(() => this.update(), 1000 / 60);
  }
};

// ==================== BREAKOUT GAME ====================
const BreakoutGame = {
  controls: 'Left/Right arrows or A/D to move paddle',
  
  init() {
    paddle = { x: canvas.width / 2 - 50, y: canvas.height - 30, width: 100, height: 10 };
    ball = { x: canvas.width / 2, y: canvas.height - 50, dx: 3, dy: -3, size: 8 };
    score = 0;
    lives = 3;
    this.createBricks();
    scoreEl.textContent = score;
  },

  createBricks() {
    bricks = [];
    const rows = 5;
    const cols = 7;
    const brickWidth = 50;
    const brickHeight = 20;
    const padding = 10;
    const offsetTop = 30;
    const offsetLeft = 15;

    for (let c = 0; c < cols; c++) {
      bricks[c] = [];
      for (let r = 0; r < rows; r++) {
        bricks[c][r] = { 
          x: c * (brickWidth + padding) + offsetLeft, 
          y: r * (brickHeight + padding) + offsetTop,
          width: brickWidth,
          height: brickHeight,
          active: true,
          color: `hsl(${r * 40}, 70%, 60%)`
        };
      }
    }
  },

  update() {
    // Move ball
    ball.x += ball.dx;
    ball.y += ball.dy;

    // Wall collisions
    if (ball.x <= 0 || ball.x + ball.size >= canvas.width) {
      ball.dx *= -1;
    }
    if (ball.y <= 0) {
      ball.dy *= -1;
    }

    // Ball falls out
    if (ball.y >= canvas.height) {
      lives--;
      if (lives <= 0) {
        this.gameOver(`Game Over! Your score was ${score}.`);
        return;
      }
      this.resetBall();
    }

    // Paddle collision
    if (
      ball.x > paddle.x &&
      ball.x < paddle.x + paddle.width &&
      ball.y + ball.size > paddle.y &&
      ball.y < paddle.y + paddle.height
    ) {
      ball.dy = -Math.abs(ball.dy);
      // Add angle based on where it hits the paddle
      const hitPoint = (ball.x - paddle.x) / paddle.width;
      ball.dx = (hitPoint - 0.5) * 8;
    }

    // Brick collision
    for (let c = 0; c < bricks.length; c++) {
      for (let r = 0; r < bricks[c].length; r++) {
        const b = bricks[c][r];
        if (b.active) {
          if (
            ball.x > b.x &&
            ball.x < b.x + b.width &&
            ball.y > b.y &&
            ball.y < b.y + b.height
          ) {
            ball.dy *= -1;
            b.active = false;
            score += 10;
            scoreEl.textContent = score;
            saveBestScore();
            
            // Check win
            if (bricks.every(col => col.every(brick => !brick.active))) {
              this.gameOver(`You Win! Score: ${score}`);
              return;
            }
          }
        }
      }
    }

    this.draw();
  },

  resetBall() {
    ball.x = canvas.width / 2;
    ball.y = canvas.height - 50;
    ball.dx = 3 * (Math.random() > 0.5 ? 1 : -1);
    ball.dy = -3;
  },

  draw() {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Paddle
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);

    // Ball
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(ball.x + ball.size/2, ball.y + ball.size/2, ball.size/2, 0, Math.PI * 2);
    ctx.fill();

    // Bricks
    for (let c = 0; c < bricks.length; c++) {
      for (let r = 0; r < bricks[c].length; r++) {
        const b = bricks[c][r];
        if (b.active) {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.width, b.height);
        }
      }
    }

    // Lives
    ctx.fillStyle = '#fff';
    ctx.font = '14px Arial';
    ctx.fillText(`Lives: ${lives}`, 10, 20);
  },

  handleKey(key) {
    const paddleSpeed = 30;
    if (key === 'a' || key === 'arrowleft') {
      paddle.x = Math.max(0, paddle.x - paddleSpeed);
    }
    if (key === 'd' || key === 'arrowright') {
      paddle.x = Math.min(canvas.width - paddle.width, paddle.x + paddleSpeed);
    }
    this.draw();
  },

  gameOver(message) {
    running = false;
    clearInterval(gameLoop);
    overlayTitle.textContent = 'Game Over';
    overlayText.textContent = message;
    overlay.classList.add('visible');
    startBtn.textContent = 'Play Again';
  },

  start() {
    this.init();
    running = true;
    overlay.classList.remove('visible');
    gameLoop = setInterval(() => this.update(), 1000 / 60);
  }
};

// ==================== TETRIS GAME ====================
const TetrisGame = {
  controls: 'Arrow Left/Right to move, Up to rotate, Down to soft drop',
  
  init() {
    tetrisBoard = Array(20).fill().map(() => Array(10).fill(0));
    score = 0;
    dropCounter = 0;
    dropInterval = 1000;
    scoreEl.textContent = score;
    this.newTetromino();
    this.nextTetromino = this.getRandomTetromino();
  },

  getRandomTetromino() {
    const pieces = 'ILJOTSZ';
    const type = pieces[Math.floor(Math.random() * pieces.length)];
    const shapes = {
      I: [[1,1,1,1]],
      L: [[1,0,0],[1,1,1]],
      J: [[0,0,1],[1,1,1]],
      O: [[1,1],[1,1]],
      T: [[0,1,0],[1,1,1]],
      S: [[0,1,1],[1,1,0]],
      Z: [[1,1,0],[0,1,1]]
    };
    const colors = {
      I: '#06b6d4',
      L: '#f97316',
      J: '#3b82f6',
      O: '#eab308',
      T: '#a855f7',
      S: '#22c55e',
      Z: '#ef4444'
    };
    return {
      shape: shapes[type],
      color: colors[type],
      x: 3,
      y: 0
    };
  },

  newTetromino() {
    tetromino = this.nextTetromino;
    this.nextTetromino = this.getRandomTetromino();
    tetromino.x = 3;
    tetromino.y = 0;
    
    if (this.collides(tetromino)) {
      this.gameOver(`Game Over! Score: ${score}`);
    }
  },

  collides(piece) {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const newX = piece.x + x;
          const newY = piece.y + y;
          if (newX < 0 || newX >= 10 || newY >= 20 || (newY >= 0 && tetrisBoard[newY][newX])) {
            return true;
          }
        }
      }
    }
    return false;
  },

  rotate() {
    const rotated = {
      ...tetromino,
      shape: tetromino.shape[0].map((_, i) =>
        tetromino.shape.map(row => row[i]).reverse()
      )
    };
    if (!this.collides(rotated)) {
      tetromino = rotated;
    }
  },

  merge() {
    for (let y = 0; y < tetromino.shape.length; y++) {
      for (let x = 0; x < tetromino.shape[y].length; x++) {
        if (tetromino.shape[y][x]) {
          if (tetromino.y + y >= 0) {
            tetrisBoard[tetromino.y + y][tetromino.x + x] = tetromino.color;
          }
        }
      }
    }
  },

  clearLines() {
    let linesCleared = 0;
    for (let y = tetrisBoard.length - 1; y >= 0; y--) {
      if (tetrisBoard[y].every(cell => cell !== 0)) {
        tetrisBoard.splice(y, 1);
        tetrisBoard.unshift(Array(10).fill(0));
        linesCleared++;
        y++;
      }
    }
    if (linesCleared > 0) {
      const points = [0, 100, 300, 500, 800];
      score += points[linesCleared];
      scoreEl.textContent = score;
      saveBestScore();
      dropInterval = Math.max(100, 1000 - score);
    }
  },

  update(deltaTime) {
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
      tetromino.y++;
      if (this.collides(tetromino)) {
        tetromino.y--;
        this.merge();
        this.clearLines();
        this.newTetromino();
      }
      dropCounter = 0;
    }
    this.draw();
  },

  draw() {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const blockSize = 20;
    const offsetX = (canvas.width - 10 * blockSize) / 2;
    const offsetY = (canvas.height - 20 * blockSize) / 2;

    // Draw board
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 10; x++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.strokeRect(offsetX + x * blockSize, offsetY + y * blockSize, blockSize, blockSize);
        if (tetrisBoard[y][x]) {
          ctx.fillStyle = tetrisBoard[y][x];
          ctx.fillRect(offsetX + x * blockSize + 1, offsetY + y * blockSize + 1, blockSize - 2, blockSize - 2);
        }
      }
    }

    // Draw current piece
    if (tetromino) {
      for (let y = 0; y < tetromino.shape.length; y++) {
        for (let x = 0; x < tetromino.shape[y].length; x++) {
          if (tetromino.shape[y][x]) {
            ctx.fillStyle = tetromino.color;
            ctx.fillRect(
              offsetX + (tetromino.x + x) * blockSize + 1,
              offsetY + (tetromino.y + y) * blockSize + 1,
              blockSize - 2,
              blockSize - 2
            );
          }
        }
      }
    }
  },

  handleKey(key) {
    if (key === 'arrowleft') {
      tetromino.x--;
      if (this.collides(tetromino)) tetromino.x++;
    }
    if (key === 'arrowright') {
      tetromino.x++;
      if (this.collides(tetromino)) tetromino.x--;
    }
    if (key === 'arrowdown') {
      tetromino.y++;
      if (this.collides(tetromino)) tetromino.y--;
    }
    if (key === 'arrowup') {
      this.rotate();
    }
    this.draw();
  },

  gameOver(message) {
    running = false;
    overlayTitle.textContent = 'Game Over';
    overlayText.textContent = message;
    overlay.classList.add('visible');
    startBtn.textContent = 'Play Again';
  },

  start() {
    this.init();
    running = true;
    overlay.classList.remove('visible');
    lastTime = 0;
    const updateLoop = (time) => {
      if (!running) return;
      const deltaTime = time - lastTime;
      lastTime = time;
      this.update(deltaTime);
      requestAnimationFrame(updateLoop);
    };
    requestAnimationFrame(updateLoop);
  }
};

// ==================== MEMORY MATCH GAME ====================
const MemoryGame = {
  controls: 'Click cards to flip and find matching pairs',
  
  init() {
    score = 0;
    flippedCards = [];
    matchedPairs = 0;
    canFlip = true;
    this.createCards();
    scoreEl.textContent = score;
  },

  createCards() {
    const emojis = ['🎮', '🕹️', '🎲', '🎯', '🎪', '🎨', '🎭', '🎸'];
    const cardValues = [...emojis, ...emojis];
    // Shuffle
    for (let i = cardValues.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cardValues[i], cardValues[j]] = [cardValues[j], cardValues[i]];
    }
    
    cards = cardValues.map((value, index) => ({
      value,
      flipped: false,
      matched: false,
      index
    }));
  },

  getCardAt(x, y) {
    const cols = 4;
    const rows = 4;
    const cardWidth = 80;
    const cardHeight = 80;
    const gap = 15;
    const startX = (canvas.width - (cols * cardWidth + (cols - 1) * gap)) / 2;
    const startY = (canvas.height - (rows * cardHeight + (rows - 1) * gap)) / 2;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cardX = startX + col * (cardWidth + gap);
        const cardY = startY + row * (cardHeight + gap);
        if (x >= cardX && x <= cardX + cardWidth && y >= cardY && y <= cardY + cardHeight) {
          return row * cols + col;
        }
      }
    }
    return -1;
  },

  flipCard(index) {
    if (!canFlip || cards[index].flipped || cards[index].matched) return;
    
    cards[index].flipped = true;
    flippedCards.push(index);

    if (flippedCards.length === 2) {
      canFlip = false;
      const [first, second] = flippedCards;
      
      if (cards[first].value === cards[second].value) {
        cards[first].matched = true;
        cards[second].matched = true;
        matchedPairs++;
        score += 100;
        scoreEl.textContent = score;
        saveBestScore();
        flippedCards = [];
        canFlip = true;
        
        if (matchedPairs === 8) {
          setTimeout(() => {
            this.gameOver(`You Win! Score: ${score}`);
          }, 500);
        }
      } else {
        setTimeout(() => {
          cards[first].flipped = false;
          cards[second].flipped = false;
          flippedCards = [];
          canFlip = true;
          this.draw();
        }, 1000);
      }
    }
    this.draw();
  },

  draw() {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cols = 4;
    const rows = 4;
    const cardWidth = 80;
    const cardHeight = 80;
    const gap = 15;
    const startX = (canvas.width - (cols * cardWidth + (cols - 1) * gap)) / 2;
    const startY = (canvas.height - (rows * cardHeight + (rows - 1) * gap)) / 2;

    for (let i = 0; i < cards.length; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const x = startX + col * (cardWidth + gap);
      const y = startY + row * (cardHeight + gap);

      const card = cards[i];
      
      // Card shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x + 3, y + 3, cardWidth, cardHeight);

      if (card.flipped || card.matched) {
        // Card front
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y, cardWidth, cardHeight);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, cardWidth, cardHeight);
        
        // Emoji
        ctx.fillStyle = '#fff';
        ctx.font = '40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.value, x + cardWidth / 2, y + cardHeight / 2);
      } else {
        // Card back
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, y, cardWidth, cardHeight);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, cardWidth, cardHeight);
        
        // Pattern
        ctx.fillStyle = '#475569';
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', x + cardWidth / 2, y + cardHeight / 2);
      }
    }
    ctx.lineWidth = 1;
  },

  handleClick(x, y) {
    const index = this.getCardAt(x, y);
    if (index >= 0) {
      this.flipCard(index);
    }
  },

  handleKey(key) {
    // No keyboard controls for memory game
  },

  gameOver(message) {
    running = false;
    overlayTitle.textContent = 'Game Complete';
    overlayText.textContent = message;
    overlay.classList.add('visible');
    startBtn.textContent = 'Play Again';
  },

  start() {
    this.init();
    running = true;
    overlay.classList.remove('visible');
    this.draw();
  }
};

// ==================== FLAPPY BIRD GAME ====================
const FlappyBirdGame = {
  controls: 'Space or Click to flap, game starts on first flap',
  
  init() {
    bird = { x: 50, y: canvas.height / 2, velocity: 0, size: 20 };
    pipes = [];
    pipeTimer = 0;
    gravity = 0.5;
    lift = -8;
    score = 0;
    gameStarted = false;
    scoreEl.textContent = score;
  },

  update() {
    // Apply gravity
    bird.velocity += gravity;
    bird.y += bird.velocity;

    // Check floor/ceiling collision
    if (bird.y + bird.size >= canvas.height || bird.y <= 0) {
      this.gameOver(`You hit the ground! Score: ${score}`);
      return;
    }

    // Generate pipes
    pipeTimer++;
    if (pipeTimer > 100) {
      pipeTimer = 0;
      const gapSize = 150;
      const minPipeHeight = 50;
      const maxPipeHeight = canvas.height - gapSize - minPipeHeight;
      const topHeight = Math.floor(Math.random() * (maxPipeHeight - minPipeHeight + 1)) + minPipeHeight;
      
      pipes.push({
        x: canvas.width,
        topHeight: topHeight,
        bottomY: topHeight + gapSize,
        width: 50,
        passed: false
      });
    }

    // Update pipes
    for (let i = pipes.length - 1; i >= 0; i--) {
      pipes[i].x -= 3;

      // Check collision with pipes
      if (
        bird.x < pipes[i].x + pipes[i].width &&
        bird.x + bird.size > pipes[i].x &&
        (bird.y < pipes[i].topHeight || bird.y + bird.size > pipes[i].bottomY)
      ) {
        this.gameOver(`You hit a pipe! Score: ${score}`);
        return;
      }

      // Score when passing pipe
      if (!pipes[i].passed && pipes[i].x + pipes[i].width < bird.x) {
        pipes[i].passed = true;
        score++;
        scoreEl.textContent = score;
        saveBestScore();
      }

      // Remove off-screen pipes
      if (pipes[i].x + pipes[i].width < 0) {
        pipes.splice(i, 1);
      }
    }

    this.draw();
  },

  draw() {
    ctx.fillStyle = '#70c5ce';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw pipes
    for (const pipe of pipes) {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(pipe.x, 0, pipe.width, pipe.topHeight);
      ctx.fillRect(pipe.x, pipe.bottomY, pipe.width, canvas.height - pipe.bottomY);
      
      // Pipe caps
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(pipe.x - 5, pipe.topHeight - 20, pipe.width + 10, 20);
      ctx.fillRect(pipe.x - 5, pipe.bottomY, pipe.width + 10, 20);
    }

    // Draw bird
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(bird.x + bird.size/2, bird.y + bird.size/2, bird.size/2, 0, Math.PI * 2);
    ctx.fill();
    
    // Bird eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(bird.x + bird.size/2 + 5, bird.y + bird.size/2 - 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(bird.x + bird.size/2 + 6, bird.y + bird.size/2 - 3, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Bird beak
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(bird.x + bird.size/2 + 8, bird.y + bird.size/2);
    ctx.lineTo(bird.x + bird.size/2 + 15, bird.y + bird.size/2 + 3);
    ctx.lineTo(bird.x + bird.size/2 + 8, bird.y + bird.size/2 + 6);
    ctx.fill();

    // Ground
    ctx.fillStyle = '#ded895';
    ctx.fillRect(0, canvas.height - 10, canvas.width, 10);

    if (!gameStarted) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.font = '20px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Press Space or Click to Start', canvas.width / 2, canvas.height / 2 - 50);
    }
  },

  flap() {
    if (!gameStarted) {
      gameStarted = true;
    }
    bird.velocity = lift;
  },

  handleKey(key) {
    if (key === ' ') {
      this.flap();
    }
  },

  gameOver(message) {
    running = false;
    clearInterval(gameLoop);
    overlayTitle.textContent = 'Game Over';
    overlayText.textContent = message;
    overlay.classList.add('visible');
    startBtn.textContent = 'Play Again';
  },

  start() {
    this.init();
    running = true;
    overlay.classList.remove('visible');
    gameLoop = setInterval(() => this.update(), 1000 / 60);
  }
};

// ==================== GAME MANAGER ====================
const games = {
  snake: SnakeGame,
  pong: PongGame,
  breakout: BreakoutGame,
  tetris: TetrisGame,
  memory: MemoryGame,
  flappybird: FlappyBirdGame
};

function switchGame(gameName) {
  currentGame = gameName;
  const game = games[gameName];
  controlsText.textContent = `${gameName.charAt(0).toUpperCase() + gameName.slice(1)}: ${game.controls}`;
  updateBestDisplay();
  
  // Clear canvas and show initial state
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  if (gameName === 'snake') {
    SnakeGame.init();
    SnakeGame.draw();
  } else if (gameName === 'pong') {
    PongGame.init();
    PongGame.draw();
  } else if (gameName === 'breakout') {
    BreakoutGame.init();
    BreakoutGame.draw();
  } else if (gameName === 'tetris') {
    TetrisGame.init();
    TetrisGame.draw();
  } else if (gameName === 'memory') {
    MemoryGame.init();
    MemoryGame.draw();
  } else if (gameName === 'flappybird') {
    FlappyBirdGame.init();
    FlappyBirdGame.draw();
  }
  
  overlayTitle.textContent = gameName.charAt(0).toUpperCase() + gameName.slice(1);
  overlayText.textContent = game.controls;
  startBtn.textContent = 'Start Game';
  running = false;
  if (gameLoop) clearInterval(gameLoop);
}

function startCurrentGame() {
  const game = games[currentGame];
  game.start();
}

// Event Listeners
startBtn.addEventListener('click', () => {
  if (running) {
    // If game is running, restart
    startCurrentGame();
  } else {
    startCurrentGame();
  }
});

gameSelect.addEventListener('change', (e) => {
  switchGame(e.target.value);
});

document.addEventListener('keydown', (event) => {
  if (!running) return;
  const game = games[currentGame];
  game.handleKey(event.key.toLowerCase());
  event.preventDefault();
});

canvas.addEventListener('click', (event) => {
  if (!running || currentGame !== 'memory') return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;
  MemoryGame.handleClick(x, y);
});

// Handle click for Flappy Bird
canvas.addEventListener('click', (event) => {
  if (!running || currentGame !== 'flappybird') return;
  FlappyBirdGame.flap();
});

// Initialize
loadBestScores();
switchGame('snake');
