(() => {
  "use strict";

  const ROWS = 6;
  const COLS = 7;
  const HUMAN = 1;
  const COMPUTER = 2;
  const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  const MOVE_ORDER = [3, 2, 4, 1, 5, 0, 6];

  const boardElement = document.getElementById("gameBoard");
  const turnText = document.getElementById("turnText");
  const turnIndicator = document.getElementById("turnIndicator");
  const gameMessage = document.getElementById("gameMessage");
  const playerScoreElement = document.getElementById("playerScore");
  const computerScoreElement = document.getElementById("computerScore");
  const newGameButton = document.getElementById("newGameBtn");
  const resetScoreButton = document.getElementById("resetScoreBtn");

  let board = [];
  let gameOver = false;
  let computerThinking = false;
  let playerScore = 0;
  let computerScore = 0;
  let computerTimer = null;

  function createEmptyBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function startGame() {
    if (computerTimer !== null) {
      clearTimeout(computerTimer);
      computerTimer = null;
    }

    board = createEmptyBoard();
    gameOver = false;
    computerThinking = false;
    turnText.textContent = "Your turn — choose a column";
    gameMessage.textContent = "Connect four coins in a row to win.";
    turnIndicator.classList.remove("computer-turn");
    renderBoard();
  }

  function renderBoard() {
    boardElement.replaceChildren();

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        cell.dataset.row = String(row);
        cell.dataset.col = String(col);
        cell.setAttribute("aria-label", `Column ${col + 1}, row ${row + 1}`);

        if (board[row][col] === HUMAN) cell.classList.add("red-piece");
        if (board[row][col] === COMPUTER) cell.classList.add("yellow-piece");

        cell.disabled = gameOver || computerThinking || board[0][col] !== 0;
        cell.addEventListener("click", () => playMove(col));
        boardElement.appendChild(cell);
      }
    }

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "win-line");
    svg.setAttribute("id", "winLine");
    svg.setAttribute("aria-hidden", "true");
    boardElement.appendChild(svg);
  }

  function getOpenRow(col) {
    for (let row = ROWS - 1; row >= 0; row--) {
      if (board[row][col] === 0) return row;
    }
    return -1;
  }

  function getWinningCells(player) {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (board[row][col] !== player) continue;

        for (const [dr, dc] of DIRECTIONS) {
          const cells = [[row, col]];

          for (let step = 1; step < 4; step++) {
            const nextRow = row + dr * step;
            const nextCol = col + dc * step;

            if (
              nextRow < 0 || nextRow >= ROWS ||
              nextCol < 0 || nextCol >= COLS ||
              board[nextRow][nextCol] !== player
            ) break;

            cells.push([nextRow, nextCol]);
          }

          if (cells.length === 4) return cells;
        }
      }
    }
    return null;
  }

  function drawWinningLine(cells, player) {
    if (!cells) return;

    const svg = document.getElementById("winLine");
    if (!svg) return;

    const boardRect = boardElement.getBoundingClientRect();
    const firstCell = boardElement.querySelector(
      `[data-row="${cells[0][0]}"][data-col="${cells[0][1]}"]`
    );
    const lastCell = boardElement.querySelector(
      `[data-row="${cells[3][0]}"][data-col="${cells[3][1]}"]`
    );

    if (!firstCell || !lastCell) return;

    const firstRect = firstCell.getBoundingClientRect();
    const lastRect = lastCell.getBoundingClientRect();

    const x1 = firstRect.left + firstRect.width / 2 - boardRect.left;
    const y1 = firstRect.top + firstRect.height / 2 - boardRect.top;
    const x2 = lastRect.left + lastRect.width / 2 - boardRect.left;
    const y2 = lastRect.top + lastRect.height / 2 - boardRect.top;

    svg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
    svg.classList.add(player === HUMAN ? "red-line" : "yellow-line");

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    svg.appendChild(line);
  }

  function isDraw() {
    return board[0].every(value => value !== 0);
  }

  function finishGame(winner) {
    gameOver = true;
    computerThinking = false;

    if (winner === HUMAN) {
      playerScore++;
      playerScoreElement.textContent = String(playerScore);
      turnText.textContent = "You win!";
      gameMessage.textContent = "Great game — you connected four!";
      renderBoard();
      drawWinningLine(getWinningCells(HUMAN), HUMAN);
    } else if (winner === COMPUTER) {
      computerScore++;
      computerScoreElement.textContent = String(computerScore);
      turnText.textContent = "Computer wins!";
      gameMessage.textContent = "The computer connected four this round.";
      renderBoard();
      drawWinningLine(getWinningCells(COMPUTER), COMPUTER);
    } else {
      turnText.textContent = "It's a draw!";
      gameMessage.textContent = "The board is full. Start a new game to play again.";
      renderBoard();
    }
  }

  function playMove(col) {
    if (gameOver || computerThinking || board[0][col] !== 0) return;

    const row = getOpenRow(col);
    if (row === -1) return;

    board[row][col] = HUMAN;
    renderBoard();

    if (getWinningCells(HUMAN)) {
      finishGame(HUMAN);
      return;
    }

    if (isDraw()) {
      finishGame(0);
      return;
    }

    computerThinking = true;
    turnText.textContent = "Computer's turn…";
    turnIndicator.classList.add("computer-turn");
    renderBoard();

    computerTimer = window.setTimeout(() => {
      computerTimer = null;
      makeComputerMove();
    }, 350);
  }

  function makeComputerMove() {
    if (gameOver) return;

    const col = findBestMove();
    if (col === null) {
      finishGame(0);
      return;
    }

    const row = getOpenRow(col);
    if (row === -1) {
      computerThinking = false;
      return;
    }

    board[row][col] = COMPUTER;
    computerThinking = false;
    turnIndicator.classList.remove("computer-turn");
    renderBoard();

    if (getWinningCells(COMPUTER)) {
      finishGame(COMPUTER);
      return;
    }

    if (isDraw()) {
      finishGame(0);
      return;
    }

    turnText.textContent = "Your turn — choose a column";
  }

  function validMoves() {
    return MOVE_ORDER.filter(col => board[0][col] === 0);
  }

  function simulateMove(col, player) {
    const row = getOpenRow(col);
    if (row !== -1) board[row][col] = player;
    return row;
  }

  function undoMove(row, col) {
    if (row !== -1) board[row][col] = 0;
  }

  function isWinningMove(col, player) {
    const row = simulateMove(col, player);
    if (row === -1) return false;
    const wins = Boolean(getWinningCells(player));
    undoMove(row, col);
    return wins;
  }

  function findBestMove() {
    const moves = validMoves();
    if (moves.length === 0) return null;

    for (const col of moves) {
      if (isWinningMove(col, COMPUTER)) return col;
    }

    for (const col of moves) {
      if (isWinningMove(col, HUMAN)) return col;
    }

    let bestScore = -Infinity;
    let bestCol = moves[0];

    for (const col of moves) {
      const row = simulateMove(col, COMPUTER);
      const score = minimax(3, false, -Infinity, Infinity);
      undoMove(row, col);

      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
    }

    return bestCol;
  }

  function minimax(depth, maximizing, alpha, beta) {
    if (getWinningCells(COMPUTER)) return 100000 + depth;
    if (getWinningCells(HUMAN)) return -100000 - depth;
    if (depth === 0 || isDraw()) return evaluateBoard();

    const moves = validMoves();

    if (maximizing) {
      let best = -Infinity;
      for (const col of moves) {
        const row = simulateMove(col, COMPUTER);
        const score = minimax(depth - 1, false, alpha, beta);
        undoMove(row, col);
        best = Math.max(best, score);
        alpha = Math.max(alpha, best);
        if (alpha >= beta) break;
      }
      return best;
    }

    let best = Infinity;
    for (const col of moves) {
      const row = simulateMove(col, HUMAN);
      const score = minimax(depth - 1, true, alpha, beta);
      undoMove(row, col);
      best = Math.min(best, score);
      beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }

  function evaluateBoard() {
    let score = 0;

    for (let row = 0; row < ROWS; row++) {
      if (board[row][3] === COMPUTER) score += 5;
      if (board[row][3] === HUMAN) score -= 5;
    }

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        for (const [dr, dc] of DIRECTIONS) {
          const window = [];

          for (let i = 0; i < 4; i++) {
            const r = row + dr * i;
            const c = col + dc * i;

            if (r < 0 || r >= ROWS || c < 0 || c >= COLS) break;
            window.push(board[r][c]);
          }

          if (window.length !== 4) continue;

          const bot = window.filter(value => value === COMPUTER).length;
          const human = window.filter(value => value === HUMAN).length;
          const empty = window.filter(value => value === 0).length;

          if (human === 0) {
            if (bot === 3 && empty === 1) score += 100;
            else if (bot === 2 && empty === 2) score += 10;
            else if (bot === 1 && empty === 3) score += 2;
          }

          if (bot === 0) {
            if (human === 3 && empty === 1) score -= 100;
            else if (human === 2 && empty === 2) score -= 10;
          }
        }
      }
    }

    return score;
  }

  newGameButton.addEventListener("click", startGame);

  resetScoreButton.addEventListener("click", () => {
    playerScore = 0;
    computerScore = 0;
    playerScoreElement.textContent = "0";
    computerScoreElement.textContent = "0";
    startGame();
  });

  startGame();
})();
