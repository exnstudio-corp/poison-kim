// ============================================================
//  KPC — TOXIN MIXER | Full Match-3 Game Engine
// ============================================================

'use strict';

// ── Toast bridge ──────────────────────────────────────────────
const TOAST = {
  container: null,
  init() { this.container = document.getElementById('toast-container'); },
  show(msg, type = 'default', duration = 3500) {
    if (!this.container) return;
    const t = document.createElement('div');
    const icons = { default: '◈', error: '✕', warn: '⚠', success: '✓' };
    t.className = `toast${type !== 'default' ? ' toast-' + type : ''}`;
    t.innerHTML = `<span class="toast-icon">${icons[type] || '◈'}</span><span>${msg}</span>`;
    this.container.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('show')));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 400);
    }, duration);
  }
};

// ── Audio System ──────────────────────────────────────────────
const SFX = {
  ctx: null,
  enabled: true,
  init() {
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
  },
  beep(freq, type = 'sine', duration = 0.08, vol = 0.15) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.start(this.ctx.currentTime);
      osc.stop(this.ctx.currentTime + duration);
    } catch(e) {}
  },
  tap() { this.beep(440, 'sine', 0.05, 0.1); },
  match() {
    this.beep(523, 'sine', 0.08, 0.15);
    setTimeout(() => this.beep(659, 'sine', 0.08, 0.12), 60);
    setTimeout(() => this.beep(784, 'sine', 0.1, 0.18), 120);
  },
  chain() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.beep(f, 'triangle', 0.1, 0.2), i * 80));
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => this.beep(f, 'sine', 0.15, 0.25), i * 100));
  },
  loss() {
    [300, 250, 200].forEach((f, i) => setTimeout(() => this.beep(f, 'sawtooth', 0.15, 0.2), i * 150));
  },
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
};

// ── Constants ─────────────────────────────────────────────────
const COLS = 8, ROWS = 8;
const TILE_SIZE = 56;
const CANVAS_W = COLS * TILE_SIZE;
const CANVAS_H = ROWS * TILE_SIZE;
const ROUND_TIME = 30;
const TOTAL_ROUNDS = 5;
const MATCH_SCORE = 50;
const CHAIN_BONUS = 100;

const TOXINS = [
  { id: 0, name: 'Vireo',    color: '#00ff9d', dark: '#003322', sym: '◈' },
  { id: 1, name: 'Venom',    color: '#a855f7', dark: '#1a0030', sym: '⬡' },
  { id: 2, name: 'Corrosive',color: '#3b82f6', dark: '#001030', sym: '◇' },
  { id: 3, name: 'Necrox',   color: '#f97316', dark: '#2a0a00', sym: '△' },
  { id: 4, name: 'Plasma',   color: '#ec4899', dark: '#280018', sym: '✦' },
  { id: 5, name: 'Acidum',   color: '#eab308', dark: '#1a1400', sym: '◉' },
];

// ── Game State ────────────────────────────────────────────────
let grid = [];
let selected = null;
let score = 0;
let highScore = parseInt(localStorage.getItem('kpc_highscore') || '0');
let wins = parseInt(localStorage.getItem('kpc_wins') || '0');
let totalMatches = parseInt(localStorage.getItem('kpc_total_matches') || '0');
let currentRound = 1;
let timeLeft = ROUND_TIME;
let timerInterval = null;
let gameState = 'idle'; // idle | playing | roundEnd | gameOver | win
let chainCount = 0;
let animQueue = [];
let isAnimating = false;
let roundScores = [];

// ── Canvas ────────────────────────────────────────────────────
let canvas, ctx;
let particles = [];

// ── Init ──────────────────────────────────────────────────────
function initGame() {
  canvas = document.getElementById('gameCanvas');
  if (!canvas) return;
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  ctx = canvas.getContext('2d');

  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('touchstart', onCanvasTouch, { passive: false });

  TOAST.init();
  SFX.init();
  loadProgress();
  updateHUD();
  renderGrid();
  startIdleScreen();
}

function loadProgress() {
  wins = parseInt(localStorage.getItem('kpc_wins') || '0');
  highScore = parseInt(localStorage.getItem('kpc_highscore') || '0');
  totalMatches = parseInt(localStorage.getItem('kpc_total_matches') || '0');
}

function saveProgress() {
  localStorage.setItem('kpc_wins', wins);
  localStorage.setItem('kpc_highscore', highScore);
  localStorage.setItem('kpc_total_matches', totalMatches);
  if (wins >= 5) {
    localStorage.setItem('kpc_unlocked', '1');
  }
}

// ── Grid ──────────────────────────────────────────────────────
function createGrid() {
  grid = [];
  for (let r = 0; r < ROWS; r++) {
    grid[r] = [];
    for (let c = 0; c < COLS; c++) {
      grid[r][c] = randomTile(r, c);
    }
  }
  // Ensure no initial matches
  let attempts = 0;
  while (hasMatches() && attempts < 50) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (isPartOfMatch(r, c)) grid[r][c] = randomTile(r, c);
      }
    }
    attempts++;
  }
}

function randomTile(r, c) {
  return {
    type: Math.floor(Math.random() * TOXINS.length),
    r, c,
    x: c * TILE_SIZE,
    y: r * TILE_SIZE,
    targetY: r * TILE_SIZE,
    scale: 1,
    alpha: 1,
    matched: false,
    falling: false,
  };
}

function isPartOfMatch(r, c) {
  const t = grid[r][c].type;
  // Check horizontal
  if (c >= 2 && grid[r][c-1]?.type === t && grid[r][c-2]?.type === t) return true;
  // Check vertical
  if (r >= 2 && grid[r-1]?.[c]?.type === t && grid[r-2]?.[c]?.type === t) return true;
  return false;
}

// ── Match Detection ───────────────────────────────────────────
function findMatches() {
  const matched = new Set();

  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 2; c++) {
      const t = grid[r][c]?.type;
      if (t === undefined) continue;
      let end = c + 1;
      while (end < COLS && grid[r][end]?.type === t) end++;
      if (end - c >= 3) {
        for (let i = c; i < end; i++) matched.add(`${r},${i}`);
      }
    }
  }

  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 2; r++) {
      const t = grid[r]?.[c]?.type;
      if (t === undefined) continue;
      let end = r + 1;
      while (end < ROWS && grid[end]?.[c]?.type === t) end++;
      if (end - r >= 3) {
        for (let i = r; i < end; i++) matched.add(`${i},${c}`);
      }
    }
  }

  return matched;
}

function hasMatches() {
  return findMatches().size > 0;
}

// ── Swap ──────────────────────────────────────────────────────
function isAdjacent(a, b) {
  return (Math.abs(a.r - b.r) + Math.abs(a.c - b.c)) === 1;
}

function swapTiles(a, b) {
  const temp = { type: grid[a.r][a.c].type };
  grid[a.r][a.c].type = grid[b.r][b.c].type;
  grid[b.r][b.c].type = temp.type;
}

// ── Gravity ───────────────────────────────────────────────────
function applyGravity() {
  let moved = false;
  for (let c = 0; c < COLS; c++) {
    let emptyRow = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][c] !== null) {
        if (r !== emptyRow) {
          grid[emptyRow][c] = grid[r][c];
          grid[emptyRow][c].r = emptyRow;
          grid[emptyRow][c].targetY = emptyRow * TILE_SIZE;
          grid[r][c] = null;
          moved = true;
        }
        emptyRow--;
      }
    }
    // Fill from top
    for (let r = emptyRow; r >= 0; r--) {
      const t = {
        type: Math.floor(Math.random() * TOXINS.length),
        r, c,
        x: c * TILE_SIZE,
        y: -TILE_SIZE * (emptyRow - r + 1),
        targetY: r * TILE_SIZE,
        scale: 1,
        alpha: 1,
        matched: false,
        falling: true,
      };
      grid[r][c] = t;
      moved = true;
    }
  }
  return moved;
}

// ── Process Matches ───────────────────────────────────────────
async function processMatches() {
  isAnimating = true;
  let chain = 0;

  while (true) {
    const matched = findMatches();
    if (matched.size === 0) break;

    chain++;
    chainCount++;
    const matchCount = matched.size;
    totalMatches += matchCount;

    // Score
    const chainMult = chain > 1 ? chain : 1;
    const gained = matchCount * MATCH_SCORE * chainMult;
    score += gained;

    if (chain > 1) {
      SFX.chain();
      spawnParticles(matched);
      TOAST.show(`CHAIN x${chain} — +${gained} POINTS`, 'success', 1500);
    } else {
      SFX.match();
      spawnParticles(matched);
    }

    // Animate out
    matched.forEach(key => {
      const [r, c] = key.split(',').map(Number);
      if (grid[r]?.[c]) grid[r][c].matched = true;
    });

    renderGrid();
    await sleep(180);

    // Remove matched
    matched.forEach(key => {
      const [r, c] = key.split(',').map(Number);
      if (grid[r]) grid[r][c] = null;
    });

    applyGravity();
    renderGrid();
    await sleep(220);
  }

  updateHUD();
  saveProgress();
  isAnimating = false;

  if (score > highScore) {
    highScore = score;
    saveProgress();
  }
}

// ── Particles ─────────────────────────────────────────────────
function spawnParticles(matched) {
  matched.forEach(key => {
    const [r, c] = key.split(',').map(Number);
    const tile = grid[r]?.[c];
    if (!tile) return;
    const toxin = TOXINS[tile.type];
    for (let i = 0; i < 6; i++) {
      particles.push({
        x: c * TILE_SIZE + TILE_SIZE / 2,
        y: r * TILE_SIZE + TILE_SIZE / 2,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 1,
        color: toxin.color,
        size: Math.random() * 4 + 2,
      });
    }
  });
}

function updateParticles() {
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
    p.life -= 0.04;
  });
}

// ── Rendering ─────────────────────────────────────────────────
let animFrame;
function renderLoop() {
  renderGrid();
  updateParticles();
  animFrame = requestAnimationFrame(renderLoop);
}

function renderGrid() {
  if (!ctx) return;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Background
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Grid lines
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1;
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * TILE_SIZE);
    ctx.lineTo(CANVAS_W, r * TILE_SIZE);
    ctx.stroke();
  }
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * TILE_SIZE, 0);
    ctx.lineTo(c * TILE_SIZE, CANVAS_H);
    ctx.stroke();
  }

  // Tiles
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const tile = grid[r]?.[c];
      if (!tile) continue;

      // Animate fall
      if (tile.y < tile.targetY) {
        tile.y = Math.min(tile.y + 8, tile.targetY);
      }

      const x = tile.x;
      const y = tile.y;
      const toxin = TOXINS[tile.type];
      const isSelected = selected && selected.r === r && selected.c === c;
      const isMatched = tile.matched;

      const pad = 3;
      const size = TILE_SIZE - pad * 2;

      // Tile bg
      ctx.globalAlpha = isMatched ? 0.4 : 1;
      ctx.fillStyle = toxin.dark;
      ctx.fillRect(x + pad, y + pad, size, size);

      // Border
      ctx.strokeStyle = isSelected ? '#ffffff' : (isMatched ? toxin.color : toxin.color + '55');
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.strokeRect(x + pad, y + pad, size, size);

      // Glow for selected
      if (isSelected) {
        ctx.shadowColor = toxin.color;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = toxin.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + pad, y + pad, size, size);
        ctx.shadowBlur = 0;
      }

      // Symbol
      ctx.globalAlpha = isMatched ? 0.5 : 1;
      ctx.fillStyle = toxin.color;
      ctx.font = `bold ${Math.floor(TILE_SIZE * 0.4)}px 'Share Tech Mono', monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(toxin.sym, x + TILE_SIZE / 2, y + TILE_SIZE / 2);

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
  }

  // Particles
  particles.forEach(p => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  // Idle animation
  if (gameState === 'idle') {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#00ff9d';
    ctx.font = `bold 20px 'Orbitron', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRESS START', CANVAS_W / 2, CANVAS_H / 2);
    ctx.font = `12px 'Share Tech Mono', monospace`;
    ctx.fillStyle = '#888';
    ctx.fillText('TOXIN MIXER v2.0', CANVAS_W / 2, CANVAS_H / 2 + 28);
  }
}

function startIdleScreen() {
  gameState = 'idle';
  renderLoop();
}

// ── Input Handling ────────────────────────────────────────────
function getTileFromPos(x, y) {
  const c = Math.floor(x / TILE_SIZE);
  const r = Math.floor(y / TILE_SIZE);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
  return { r, c };
}

function onCanvasClick(e) {
  if (gameState !== 'playing' || isAnimating) return;
  SFX.resume();
  SFX.tap();

  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_W / rect.width;
  const scaleY = CANVAS_H / rect.height;
  const x = (e.clientX - rect.left) * scaleX;
  const y = (e.clientY - rect.top) * scaleY;
  handleTileSelect(x, y);
}

function onCanvasTouch(e) {
  e.preventDefault();
  if (gameState !== 'playing' || isAnimating) return;
  SFX.resume();
  SFX.tap();

  const touch = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_W / rect.width;
  const scaleY = CANVAS_H / rect.height;
  const x = (touch.clientX - rect.left) * scaleX;
  const y = (touch.clientY - rect.top) * scaleY;
  handleTileSelect(x, y);
}

async function handleTileSelect(x, y) {
  const pos = getTileFromPos(x, y);
  if (!pos) return;

  if (!selected) {
    selected = pos;
    renderGrid();
    return;
  }

  if (selected.r === pos.r && selected.c === pos.c) {
    selected = null;
    renderGrid();
    return;
  }

  if (isAdjacent(selected, pos)) {
    const a = { ...selected };
    const b = { ...pos };
    selected = null;

    swapTiles(a, b);
    renderGrid();

    const matches = findMatches();
    if (matches.size === 0) {
      // Swap back
      await sleep(200);
      swapTiles(a, b);
      renderGrid();
      TOAST.show('No match — swap reversed', 'warn', 1200);
    } else {
      await processMatches();
    }
  } else {
    selected = pos;
    renderGrid();
  }
}

// ── Timer ─────────────────────────────────────────────────────
function startTimer() {
  clearInterval(timerInterval);
  timeLeft = ROUND_TIME;
  timerInterval = setInterval(() => {
    timeLeft--;
    updateHUD();
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      endRound();
    }
  }, 1000);
}

async function endRound() {
  gameState = 'roundEnd';
  roundScores.push(score);

  if (currentRound >= TOTAL_ROUNDS) {
    endGame(true);
  } else {
    currentRound++;
    score = 0;
    showRoundTransition();
    await sleep(2000);
    startRound();
  }
}

function showRoundTransition() {
  // Quick overlay drawn on canvas
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#00ff9d';
  ctx.font = `bold 24px 'Orbitron', monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`ROUND ${currentRound - 1} COMPLETE`, CANVAS_W / 2, CANVAS_H / 2 - 16);
  ctx.fillStyle = '#eaeaea';
  ctx.font = `14px 'Share Tech Mono', monospace`;
  ctx.fillText(`NEXT: ROUND ${currentRound} / ${TOTAL_ROUNDS}`, CANVAS_W / 2, CANVAS_H / 2 + 20);
}

// ── Game Flow ─────────────────────────────────────────────────
function startGame() {
  score = 0;
  currentRound = 1;
  chainCount = 0;
  roundScores = [];
  particles = [];
  gameState = 'playing';
  createGrid();
  updateHUD();
  startRound();
  hideGameOverlay();
}

function startRound() {
  gameState = 'playing';
  createGrid();
  startTimer();
  renderGrid();
  updateHUD();
}

function endGame(isWin) {
  clearInterval(timerInterval);
  gameState = isWin ? 'win' : 'gameOver';

  const totalScore = roundScores.reduce((a, b) => a + b, 0) + score;
  if (totalScore > highScore) {
    highScore = totalScore;
  }

  if (isWin) {
    wins++;
    SFX.win();
    TOAST.show('SYNTHESIS COMPLETE — VICTORY!', 'success', 4000);
    if (wins >= 5) {
      TOAST.show('KPC ACCESS GRANTED — CLUB UNLOCKED!', 'success', 5000);
    }
  } else {
    SFX.loss();
    TOAST.show('SYNTHESIS FAILED', 'error', 3000);
  }

  saveProgress();
  updateHUD();
  showGameOverlay(isWin, totalScore);
}

// ── Overlay ───────────────────────────────────────────────────
function showGameOverlay(isWin, totalScore) {
  const overlay = document.getElementById('game-overlay');
  const title = document.getElementById('overlay-title');
  const msg = document.getElementById('overlay-msg');
  const scoreEl = document.getElementById('overlay-score');

  if (!overlay) return;

  title.textContent = isWin ? 'SYNTHESIS COMPLETE' : 'SYNTHESIS FAILED';
  title.style.color = isWin ? 'var(--accent)' : 'var(--danger)';
  msg.textContent = isWin
    ? `All ${TOTAL_ROUNDS} rounds survived. Toxin synthesis achieved.`
    : `Round ${currentRound} — Time expired. Lab contaminated.`;
  scoreEl.textContent = `SCORE: ${totalScore.toLocaleString()}`;
  overlay.style.display = 'flex';
}

function hideGameOverlay() {
  const overlay = document.getElementById('game-overlay');
  if (overlay) overlay.style.display = 'none';
}

// ── HUD Updates ───────────────────────────────────────────────
function updateHUD() {
  set('hud-score', score.toLocaleString());
  set('hud-round', `${currentRound} / ${TOTAL_ROUNDS}`);
  set('hud-timer', timeLeft);
  set('hud-wins', `${wins} / 5`);
  set('hud-highscore', highScore.toLocaleString());
  set('hud-matches', totalMatches.toLocaleString());

  // Timer bar
  const timerPct = (timeLeft / ROUND_TIME) * 100;
  const timerBar = document.getElementById('hud-timer-bar');
  if (timerBar) {
    timerBar.style.width = timerPct + '%';
    timerBar.className = 'hud-bar-fill' + (timeLeft <= 10 ? ' danger' : timeLeft <= 20 ? ' warn' : '');
  }

  // Wins bar
  const winsPct = Math.min((wins / 5) * 100, 100);
  const winsBar = document.getElementById('hud-wins-bar');
  if (winsBar) winsBar.style.width = winsPct + '%';

  // Lock status
  const lockStatus = document.getElementById('kpc-lock-status');
  if (lockStatus) {
    lockStatus.textContent = wins >= 5 ? 'KPC UNLOCKED ✓' : `${5 - wins} wins to unlock`;
    lockStatus.style.color = wins >= 5 ? 'var(--accent)' : 'var(--text-dim)';
  }
}

function set(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ── Utility ───────────────────────────────────────────────────
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── Navbar (shared) ───────────────────────────────────────────
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('nav-hamburger');
  const mobilePanel = document.getElementById('nav-mobile-panel');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) navbar?.classList.add('scrolled');
    else navbar?.classList.remove('scrolled');
  }, { passive: true });
  hamburger?.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobilePanel?.classList.toggle('open');
  });
  mobilePanel?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger?.classList.remove('open');
      mobilePanel.classList.remove('open');
    });
  });
}

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  TOAST.init();
  SFX.init();
  initNavbar();
  initGame();

  document.getElementById('btn-start')?.addEventListener('click', startGame);
  document.getElementById('btn-restart')?.addEventListener('click', startGame);
  document.getElementById('btn-toggle-sfx')?.addEventListener('click', function() {
    SFX.enabled = !SFX.enabled;
    this.textContent = SFX.enabled ? 'SFX: ON' : 'SFX: OFF';
    TOAST.show(SFX.enabled ? 'Sound enabled' : 'Sound muted', 'default', 1500);
  });
  document.getElementById('btn-quit')?.addEventListener('click', () => {
    clearInterval(timerInterval);
    gameState = 'idle';
    selected = null;
    score = 0;
    currentRound = 1;
    updateHUD();
    createGrid();
    renderGrid();
    hideGameOverlay();
  });

  updateHUD();
});
