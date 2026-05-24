// --- AUDIO & STATE ---
const moveSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3');
const captureSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3');

// Redirect if not logged in
if (!localStorage.getItem("user")) {
    window.location.href = "login.html";
}
let chessboard = [];
let p1Name = "White", p2Name = "Black";
let gameMode = 'multi'; 
let currentTurn = 'white';
let selectedSquare = null;
let gameActive = true; // NEW: Track if game is running

const pieceSymbols = {
    'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟',
    'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'
};

const weights = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// --- NAVIGATION & INIT ---
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(screenId);
    if(target) target.classList.remove('hidden');
}

function startMultiplayer() {
    p1Name = document.getElementById('p1-name').value || "White";
    p2Name = document.getElementById('p2-name').value || "Black";
    gameMode = 'multi';
    initGame();
}

function startAI() {
    p1Name = document.getElementById('ai-player-name').value || "Player";
    p2Name = "AlphaChess AI";
    gameMode = 'ai';
    initGame();
}

function initGame() {
    chessboard = [
        ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
        ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
        ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
    ];
    currentTurn = 'white';
    selectedSquare = null;
    gameActive = true;
    document.getElementById('turn-status').textContent = `${p1Name}'s Turn`;
    showScreen('screen-game');
    renderChessboard();
}

function renderChessboard() {
    const boardEl = document.getElementById('chessboard');
    boardEl.innerHTML = '';
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const square = document.createElement('div');
            square.className = `square ${(r + c) % 2 === 0 ? 'white-square' : 'black-square'}`;
            if (selectedSquare?.row === r && selectedSquare?.col === c) square.classList.add('selected');
            
            const piece = chessboard[r][c];
            if (piece) {
                square.textContent = pieceSymbols[piece];
                square.style.color = isWhite(piece) ? "#fff" : "#000";
            }
            square.onclick = () => handleSquareClick(r, c);
            boardEl.appendChild(square);
        }
    }
}

function handleSquareClick(r, c) {
    if (!gameActive || (gameMode === 'ai' && currentTurn === 'black')) return;

    if (selectedSquare) {
        if (attemptMove(selectedSquare, { row: r, col: c })) {
            finishTurn();
            return;
        }
    }

    const piece = chessboard[r][c];
    if (piece && (currentTurn === 'white' ? isWhite(piece) : isBlack(piece))) {
        selectedSquare = { row: r, col: c };
        renderChessboard();
        highlightMoves(r, c);
    }
}

function attemptMove(from, to) {
    const piece = chessboard[from.row][from.col];
    if (!isLegalMove(piece, from, to, chessboard)) return false;

    const target = chessboard[to.row][to.col];
    
    // Check if King is captured
    if (target && target.toLowerCase() === 'k') {
        captureSound.play();
        chessboard[to.row][to.col] = piece;
        chessboard[from.row][from.col] = '';
        endGame(currentTurn === 'white' ? p1Name : p2Name);
        return true;
    }

    if (target) captureSound.play();
    else moveSound.play();

    chessboard[to.row][to.col] = piece;
    chessboard[from.row][from.col] = '';

    // Promotion
    if (piece.toLowerCase() === 'p' && (to.row === 0 || to.row === 7)) {
        chessboard[to.row][to.col] = isWhite(piece) ? 'Q' : 'q';
    }
    return true;
}

function finishTurn() {
    if (!gameActive) return;
    
    currentTurn = currentTurn === 'white' ? 'black' : 'white';
    selectedSquare = null;
    renderChessboard();

    // Check for Checkmate (No legal moves left for the next player)
    const nextPlayerMoves = getAllPossibleMoves(chessboard, currentTurn);
    if (nextPlayerMoves.length === 0) {
        // If no moves, the player who just moved wins!
        endGame(currentTurn === 'white' ? p2Name : p1Name);
        return;
    }

    document.getElementById('turn-status').textContent = `${currentTurn === 'white' ? p1Name : p2Name}'s Turn`;

    if (gameMode === 'ai' && currentTurn === 'black') {
        setTimeout(aiController, 400);
    }
}

function endGame(winner) {
    gameActive = false;

    document.getElementById('winner-text').textContent =
        `${winner} Wins!`;

    document.getElementById('game-over-overlay')
        .classList.remove('hidden');

    document.getElementById('turn-status').textContent =
        `WINNER: ${winner}`;
}

// --- AI LOGIC (MINIMAX) ---
function aiController() {
    if (!gameActive) return;
    const level = document.getElementById('ai-difficulty').value;
    let result;

    if (level === "easy") {
        const moves = getAllPossibleMoves(chessboard, 'black');
        result = { move: moves[Math.floor(Math.random() * moves.length)] };
    } else {
        const depth = level === "medium" ? 2 : 3;
        result = minimax(chessboard, depth, -Infinity, Infinity, true);
    }

    if (result && result.move) {
        attemptMove(result.move.f, result.move.t);
        finishTurn();
    }
}

function minimax(board, depth, alpha, beta, isMax) {
    if (depth === 0) return { score: evaluateBoard(board) };

    const moves = getAllPossibleMoves(board, isMax ? 'black' : 'white');
    if (moves.length === 0) return { score: isMax ? -99999 : 99999 };

    let bestMove = moves[0];
    if (isMax) {
        let maxEval = -Infinity;
        for (const m of moves) {
            const ev = minimax(simulate(board, m), depth - 1, alpha, beta, false).score;
            if (ev > maxEval) { maxEval = ev; bestMove = m; }
            alpha = Math.max(alpha, ev);
            if (beta <= alpha) break;
        }
        return { score: maxEval, move: bestMove };
    } else {
        let minEval = Infinity;
        for (const m of moves) {
            const ev = minimax(simulate(board, m), depth - 1, alpha, beta, true).score;
            if (ev < minEval) { minEval = ev; bestMove = m; }
            beta = Math.min(beta, ev);
            if (beta <= alpha) break;
        }
        return { score: minEval, move: bestMove };
    }
}

function evaluateBoard(board) {
    let score = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (!p) continue;
            let val = weights[p.toLowerCase()];
            score += isBlack(p) ? val : -val;
        }
    }
    return score;
}

// --- UTILS ---
function simulate(board, move) {
    const nb = board.map(row => [...row]);
    nb[move.t.row][move.t.col] = nb[move.f.row][move.f.col];
    nb[move.f.row][move.f.col] = '';
    return nb;
}

function isWhite(p) { return p === p.toUpperCase() && p !== ''; }
function isBlack(p) { return p === p.toLowerCase() && p !== ''; }

function getAllPossibleMoves(board, turn) {
    const moves = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (p && (turn === 'white' ? isWhite(p) : isBlack(p))) {
                for (let tr = 0; tr < 8; tr++) {
                    for (let tc = 0; tc < 8; tc++) {
                        if (isLegalMove(p, {row:r, col:c}, {row:tr, col:tc}, board)) {
                            const target = board[tr][tc];
                            if (!(target && isWhite(p) === isWhite(target))) {
                                moves.push({f:{row:r, col:c}, t:{row:tr, col:tc}});
                            }
                        }
                    }
                }
            }
        }
    }
    return moves;
}

function isLegalMove(piece, from, to, board) {
    if (from.row === to.row && from.col === to.col) return false;
    const rD = to.row - from.row, cD = to.col - from.col;
    const aR = Math.abs(rD), aC = Math.abs(cD);
    const target = board[to.row][to.col];

    switch (piece.toLowerCase()) {
        case 'p': 
            const dir = isWhite(piece) ? -1 : 1;
            if (cD === 0 && target === '') {
                if (rD === dir) return true;
                if (from.row === (isWhite(piece)?6:1) && rD === 2*dir && board[from.row+dir][from.col] === '') return true;
            }
            return (aC === 1 && rD === dir && target !== '' && isWhite(piece) !== isWhite(target));
        case 'r': return (rD === 0 || cD === 0) && isPathClear(from, to, board);
        case 'b': return (aR === aC) && isPathClear(from, to, board);
        case 'q': return (aR === aC || rD === 0 || cD === 0) && isPathClear(from, to, board);
        case 'n': return (aR === 2 && aC === 1) || (aR === 1 && aC === 2);
        case 'k': return aR <= 1 && aC <= 1;
    }
    return false;
}

function isPathClear(f, t, b) {
    const rS = Math.sign(t.row - f.row), cS = Math.sign(t.col - f.col);
    let r = f.row + rS, c = f.col + cS;
    while (r !== t.row || c !== t.col) {
        if (b[r][c] !== '') return false;
        r += rS; c += cS;
    }
    return true;
}

function highlightMoves(row, col) {
    const p = chessboard[row][col];
    const tiles = document.getElementById('chessboard').children;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (isLegalMove(p, {row, col}, {row: r, col: c}, chessboard)) {
                if (chessboard[r][c] && isWhite(p) === isWhite(chessboard[r][c])) continue;
                tiles[r * 8 + c].classList.add(chessboard[r][c] ? 'possible-capture' : 'possible-move');
            }
        }
    }
}
function resetGame() {
    document.getElementById('game-over-overlay').classList.add('hidden');
    initGame();
}

function changeTheme() {
    const value = document.getElementById('theme-select').value;

    document.body.className = '';

    if (value === 'classic') {
        document.body.classList.add('theme-classic');
    } else {
        document.body.classList.add(`theme-${value}`);
    }
}
function goHome() {
    // Optional: Add a confirmation to prevent accidental clicks
    if (confirm("Are you sure you want to quit the game and go to the HOMEPAGE?")) {
        window.location.href = "dashboard.html";
    }
}