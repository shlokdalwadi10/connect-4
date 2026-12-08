
const ROWS = 6;
const COLS = 7;

const HUMAN = 1;
const COMPUTER = 2;

const boardElement = document.getElementById("gameBoard");
const turnText = document.getElementById("turnText");
const gameMessage = document.getElementById("gameMessage");

const playerScoreElement = document.getElementById("playerScore");
const computerScoreElement = document.getElementById("computerScore");

const newGameBtn = document.getElementById("newGameBtn");
const resetScoreBtn = document.getElementById("resetScoreBtn");

let board = [];
let gameOver = false;
let computerThinking = false;

let playerScore = 0;
let computerScore = 0;

const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1]
];

const moveOrder = [3, 2, 4, 1, 5, 0, 6];

// START GAME
function startGame() {
    board = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(0)
    );

    gameOver = false;
    computerThinking = false;

    gameMessage.textContent = "First to connect four wins!";

    turnText.textContent = "YOUR TURN — DROP A RED COIN";

    renderBoard();
}

// DRAW BOARD
function renderBoard() {
    boardElement.innerHTML = "";

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {

            const cell = document.createElement("button");

            cell.type = "button";
            cell.className = "cell";
            cell.setAttribute("aria-label", `Column ${col + 1}`);

            if (board[row][col] === HUMAN) {
                cell.classList.add("red-piece");
            }

            if (board[row][col] === COMPUTER) {
                cell.classList.add("yellow-piece");
            }

            cell.addEventListener("click", () => {
                playMove(col);
            });

            boardElement.appendChild(cell);
        }
    }
}

// FIND EMPTY POSITION
function getOpenRow(col) {
    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row][col] === 0) {
            return row;
        }
    }

    return -1;
}

// PLAYER MOVE
function playMove(col) {
    if (gameOver || computerThinking) return;

    const row = getOpenRow(col);

    if (row === -1) return;

    board[row][col] = HUMAN;

    renderBoard();

    if (checkWinner(HUMAN)) {
        endGame(HUMAN);
        return;
    }

    if (isDraw()) {
        endGame(0);
        return;
    }

    computerThinking = true;

    turnText.textContent = "COMPUTER'S TURN — THINKING...";

    setTimeout(computerMove, 250);
}

// COMPUTER MOVE
function computerMove() {
    if (gameOver) return;

    const col = findBestMove();

    if (col === null) {
        endGame(0);
        return;
    }

    const row = getOpenRow(col);

    if (row === -1) return;

    board[row][col] = COMPUTER;

    renderBoard();

    computerThinking = false;

    if (checkWinner(COMPUTER)) {
        endGame(COMPUTER);
        return;
    }

    if (isDraw()) {
        endGame(0);
        return;
    }

    turnText.textContent = "YOUR TURN — DROP A RED COIN";
}

// CHECK WINNER
function checkWinner(player) {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {

            if (board[row][col] !== player) continue;

            for (const [dr, dc] of directions) {
                let count = 1;

                for (let i = 1; i < 4; i++) {
                    const r = row + dr * i;
                    const c = col + dc * i;

                    if (
                        r >= 0 && r < ROWS &&
                        c >= 0 && c < COLS &&
                        board[r][c] === player
                    ) {
                        count++;
                    } else {
                        break;
                    }
                }

                if (count === 4) return true;
            }
        }
    }

    return false;
}

// CHECK DRAW
function isDraw() {
    return board[0].every(cell => cell !== 0);
}

// END GAME
function endGame(winner) {
    gameOver = true;
    computerThinking = false;

    if (winner === HUMAN) {
        playerScore++;
        playerScoreElement.textContent = playerScore;

        turnText.textContent = "YOU WIN!";
        gameMessage.textContent = "Congratulations! You connected four!";
    }

    else if (winner === COMPUTER) {
        computerScore++;
        computerScoreElement.textContent = computerScore;

        turnText.textContent = "COMPUTER WINS!";
        gameMessage.textContent = "The computer got four in a row!";
    }

    else {
        turnText.textContent = "IT'S A DRAW!";
        gameMessage.textContent = "Well played! Nobody won this round.";
    }
}

// AVAILABLE COLUMNS
function getValidMoves() {
    return moveOrder.filter(col => board[0][col] === 0);
}

// TEMPORARY MOVE
function simulateMove(col, player) {
    const row = getOpenRow(col);

    if (row === -1) return -1;

    board[row][col] = player;

    return row;
}

// UNDO TEMPORARY MOVE
function undoMove(row, col) {
    board[row][col] = 0;
}

// CHECK IF A MOVE WINS
function isWinningMove(col, player) {
    const row = simulateMove(col, player);

    if (row === -1) return false;

    const won = checkWinner(player);

    undoMove(row, col);

    return won;
}

// FIND THE COMPUTER'S BEST MOVE
function findBestMove() {
    const validMoves = getValidMoves();

    if (validMoves.length === 0) return null;

    // Win immediately if possible
    for (const col of validMoves) {
        if (isWinningMove(col, COMPUTER)) {
            return col;
        }
    }

    // Block the player's immediate win
    for (const col of validMoves) {
        if (isWinningMove(col, HUMAN)) {
            return col;
        }
    }

    // Strategic search
    let bestScore = -Infinity;
    let bestMove = validMoves[0];

    for (const col of validMoves) {
        const row = simulateMove(col, COMPUTER);

        const score = minimax(3, false, -Infinity, Infinity);

        undoMove(row, col);

        if (score > bestScore) {
            bestScore = score;
            bestMove = col;
        }
    }

    return bestMove;
}

// COMPUTER STRATEGY
function minimax(depth, maximizing, alpha, beta) {
    if (checkWinner(COMPUTER)) return 100000 + depth;
    if (checkWinner(HUMAN)) return -100000 - depth;
    if (depth === 0 || isDraw()) return evaluateBoard();

    const validMoves = getValidMoves();

    if (maximizing) {
        let bestScore = -Infinity;

        for (const col of validMoves) {
            const row = simulateMove(col, COMPUTER);

            const score = minimax(depth - 1, false, alpha, beta);

            undoMove(row, col);

            bestScore = Math.max(bestScore, score);
            alpha = Math.max(alpha, bestScore);

            if (alpha >= beta) break;
        }

        return bestScore;
    }

    else {
        let bestScore = Infinity;

        for (const col of validMoves) {
            const row = simulateMove(col, HUMAN);

            const score = minimax(depth - 1, true, alpha, beta);

            undoMove(row, col);

            bestScore = Math.min(bestScore, score);
            beta = Math.min(beta, bestScore);

            if (alpha >= beta) break;
        }

        return bestScore;
    }
}

// EVALUATE BOARD POSITIONS
function evaluateBoard() {
    let score = 0;

    // Prefer the center column
    for (let row = 0; row < ROWS; row++) {
        if (board[row][3] === COMPUTER) score += 5;
        if (board[row][3] === HUMAN) score -= 5;
    }

    // Evaluate groups of four
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            for (const [dr, dc] of directions) {

                const cells = [];

                for (let i = 0; i < 4; i++) {
                    const r = row + dr * i;
                    const c = col + dc * i;

                    if (
                        r < 0 || r >= ROWS ||
                        c < 0 || c >= COLS
                    ) {
                        break;
                    }

                    cells.push(board[r][c]);
                }

                if (cells.length !== 4) continue;

                const botCount = cells.filter(x => x === COMPUTER).length;
                const humanCount = cells.filter(x => x === HUMAN).length;
                const emptyCount = cells.filter(x => x === 0).length;

                if (humanCount === 0) {
                    if (botCount === 3 && emptyCount === 1) score += 100;
                    if (botCount === 2 && emptyCount === 2) score += 10;
                    if (botCount === 1 && emptyCount === 3) score += 2;
                }

                if (botCount === 0) {
                    if (humanCount === 3 && emptyCount === 1) score -= 100;
                    if (humanCount === 2 && emptyCount === 2) score -= 10;
                }
            }
        }
    }

    return score;
}

// NEW GAME
newGameBtn.addEventListener("click", startGame);

// RESET SCORE
resetScoreBtn.addEventListener("click", () => {
    playerScore = 0;
    computerScore = 0;

    playerScoreElement.textContent = "0";
    computerScoreElement.textContent = "0";

    startGame();
});

// INITIALIZE
startGame();
