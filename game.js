// Hex Gomoku Game Logic

class HexGomoku {
    constructor() {
        this.boardRadius = 6;
        this.cells = new Map();
        this.currentPlayer = 'black';
        this.moveHistory = [];
        this.gameOver = false;
        this.aiMode = true; // AI mode is default
        this.aiThinking = false;
        this.init();
    }

    init() {
        this.createBoard();
        this.setupEventListeners();
        this.render();
    }

    createBoard() {
        this.cells.clear();
        this.moveHistory = [];
        this.currentPlayer = 'black';
        this.gameOver = false;
        this.aiThinking = false;

        for (let q = -this.boardRadius; q <= this.boardRadius; q++) {
            let r1 = Math.max(-this.boardRadius, -q - this.boardRadius);
            let r2 = Math.min(this.boardRadius, -q + this.boardRadius);
            for (let r = r1; r <= r2; r++) {
                const key = `${q},${r}`;
                this.cells.set(key, { q, r, piece: null });
            }
        }
    }

    setupEventListeners() {
        document.getElementById('reset-btn').addEventListener('click', () => this.reset());
        document.getElementById('undo-btn').addEventListener('click', () => this.undo());
        document.getElementById('mode-btn').addEventListener('click', () => this.toggleMode());
    }

    toggleMode() {
        this.aiMode = !this.aiMode;
        this.reset();
    }

    render() {
        const board = document.getElementById('board');
        board.innerHTML = '';

        const rows = new Map();
        for (const [key, cell] of this.cells) {
            if (!rows.has(cell.r)) {
                rows.set(cell.r, []);
            }
            rows.get(cell.r).push(cell);
        }

        const sortedRows = Array.from(rows.entries()).sort((a, b) => a[0] - b[0]);

        for (const [r, cellsInRow] of sortedRows) {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'hex-row';
            cellsInRow.sort((a, b) => a.q - b.q);

            for (const cell of cellsInRow) {
                const hex = document.createElement('div');
                hex.className = 'hexagon';
                hex.dataset.q = cell.q;
                hex.dataset.r = cell.r;

                if (cell.piece) {
                    hex.classList.add(cell.piece);
                } else {
                    hex.classList.add('empty');
                }

                if (this.moveHistory.length > 0) {
                    const lastMove = this.moveHistory[this.moveHistory.length - 1];
                    if (lastMove.q === cell.q && lastMove.r === cell.r) {
                        hex.classList.add('last-move');
                    }
                }

                const isHumanTurn = !(this.aiMode && this.currentPlayer === 'white');
                if (!this.gameOver && !cell.piece && !this.aiThinking && isHumanTurn) {
                    hex.addEventListener('click', () => this.handleClick(cell.q, cell.r));
                }

                rowDiv.appendChild(hex);
            }

            board.appendChild(rowDiv);
        }

        this.updateUI();
    }

    handleClick(q, r) {
        if (this.gameOver || this.aiThinking) return;

        const key = `${q},${r}`;
        const cell = this.cells.get(key);
        if (!cell || cell.piece !== null) return;

        this.placePiece(q, r);

        // In AI mode, trigger AI move after human plays
        if (this.aiMode && !this.gameOver && this.currentPlayer === 'white') {
            this.aiThinking = true;
            this.render();
            setTimeout(() => this.aiMove(), 200);
        }
    }

    placePiece(q, r) {
        const key = `${q},${r}`;
        const cell = this.cells.get(key);
        cell.piece = this.currentPlayer;
        this.moveHistory.push({ q, r, player: this.currentPlayer });

        if (this.checkWin(q, r)) {
            this.gameOver = true;
            this.render();
            return;
        }

        if (this.checkDraw()) {
            this.gameOver = true;
            this.render();
            return;
        }

        this.currentPlayer = this.currentPlayer === 'black' ? 'white' : 'black';
        this.render();
    }

    // ==================== AI Logic ====================

    aiMove() {
        if (this.gameOver || this.currentPlayer !== 'white') {
            this.aiThinking = false;
            return;
        }

        const bestMove = this.findBestMove();
        if (bestMove) {
            this.placePiece(bestMove.q, bestMove.r);
        }
        this.aiThinking = false;
        this.render();
    }

    findBestMove() {
        const candidates = this.getCandidates();
        if (candidates.length === 0) return null;

        // First move: play center
        if (this.moveHistory.length === 0) {
            return { q: 0, r: 0 };
        }
        // AI's first move: play near opponent
        if (this.moveHistory.length === 1) {
            const last = this.moveHistory[0];
            const offsets = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
            for (const [dq, dr] of offsets) {
                const nq = last.q + dq, nr = last.r + dr;
                if (this.cells.has(`${nq},${nr}`) && this.cells.get(`${nq},${nr}`).piece === null) {
                    return { q: nq, r: nr };
                }
            }
        }

        let bestScore = -Infinity;
        let bestMoves = [];

        for (const { q, r } of candidates) {
            const attackScore = this.evaluatePosition(q, r, 'white');
            const defendScore = this.evaluatePosition(q, r, 'black');

            // Winning move: take it immediately
            if (attackScore >= 100000) return { q, r };

            const totalScore = attackScore * 1.05 + defendScore;

            // Small center bias for tiebreaking
            const centerBias = -(Math.abs(q) + Math.abs(r) + Math.abs(q + r)) * 0.5;
            const finalScore = totalScore + centerBias;

            if (finalScore > bestScore) {
                bestScore = finalScore;
                bestMoves = [{ q, r }];
            } else if (Math.abs(finalScore - bestScore) < 0.01) {
                bestMoves.push({ q, r });
            }
        }

        return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    getCandidates() {
        const candidateSet = new Set();
        const result = [];

        for (const [key, cell] of this.cells) {
            if (cell.piece !== null) {
                for (let dq = -2; dq <= 2; dq++) {
                    for (let dr = -2; dr <= 2; dr++) {
                        if (Math.abs(dq + dr) > 2) continue;
                        const nq = cell.q + dq;
                        const nr = cell.r + dr;
                        const nkey = `${nq},${nr}`;
                        if (this.cells.has(nkey) && this.cells.get(nkey).piece === null && !candidateSet.has(nkey)) {
                            candidateSet.add(nkey);
                            result.push({ q: nq, r: nr });
                        }
                    }
                }
            }
        }

        return result;
    }

    evaluatePosition(q, r, player) {
        const directions = [
            { dq: 1, dr: 0 },
            { dq: 0, dr: 1 },
            { dq: 1, dr: -1 }
        ];

        let totalScore = 0;

        for (const dir of directions) {
            const { count, openEnds } = this.countLine(q, r, dir.dq, dir.dr, player);
            totalScore += this.patternScore(count, openEnds);
        }

        return totalScore;
    }

    countLine(q, r, dq, dr, player) {
        let count = 1;
        let openEnds = 0;

        // Count forward
        let nq = q + dq, nr = r + dr;
        while (this.cells.has(`${nq},${nr}`) && this.cells.get(`${nq},${nr}`).piece === player) {
            count++;
            nq += dq;
            nr += dr;
        }
        if (this.cells.has(`${nq},${nr}`) && this.cells.get(`${nq},${nr}`).piece === null) {
            openEnds++;
        }

        // Count backward
        nq = q - dq;
        nr = r - dr;
        while (this.cells.has(`${nq},${nr}`) && this.cells.get(`${nq},${nr}`).piece === player) {
            count++;
            nq -= dq;
            nr -= dr;
        }
        if (this.cells.has(`${nq},${nr}`) && this.cells.get(`${nq},${nr}`).piece === null) {
            openEnds++;
        }

        return { count, openEnds };
    }

    patternScore(count, openEnds) {
        if (count >= 5) return 100000;
        if (openEnds === 0) return 0;

        switch (count) {
            case 4: return openEnds === 2 ? 50000 : 5000;
            case 3: return openEnds === 2 ? 5000 : 500;
            case 2: return openEnds === 2 ? 500 : 50;
            case 1: return openEnds === 2 ? 50 : 5;
            default: return 0;
        }
    }

    // ==================== End AI Logic ====================

    checkWin(q, r) {
        const player = this.cells.get(`${q},${r}`).piece;
        const directions = [
            [{ dq: 1, dr: 0 }, { dq: -1, dr: 0 }],
            [{ dq: 0, dr: 1 }, { dq: 0, dr: -1 }],
            [{ dq: 1, dr: -1 }, { dq: -1, dr: 1 }]
        ];

        for (const [dir1, dir2] of directions) {
            let count = 1;

            let nq = q + dir1.dq;
            let nr = r + dir1.dr;
            while (this.cells.get(`${nq},${nr}`)?.piece === player) {
                count++;
                nq += dir1.dq;
                nr += dir1.dr;
            }

            nq = q + dir2.dq;
            nr = r + dir2.dr;
            while (this.cells.get(`${nq},${nr}`)?.piece === player) {
                count++;
                nq += dir2.dq;
                nr += dir2.dr;
            }

            if (count >= 5) return true;
        }

        return false;
    }

    checkDraw() {
        for (const cell of this.cells.values()) {
            if (cell.piece === null) return false;
        }
        return true;
    }

    undo() {
        if (this.moveHistory.length === 0 || this.gameOver || this.aiThinking) return;

        // In AI mode, undo 2 moves (player + AI)
        const movesToUndo = this.aiMode ? 2 : 1;
        for (let i = 0; i < movesToUndo && this.moveHistory.length > 0; i++) {
            const lastMove = this.moveHistory.pop();
            const key = `${lastMove.q},${lastMove.r}`;
            this.cells.get(key).piece = null;
            this.currentPlayer = lastMove.player;
        }

        this.render();
    }

    reset() {
        this.createBoard();
        this.render();
    }

    updateUI() {
        const turnIndicator = document.getElementById('turn-indicator');
        const gameStatus = document.getElementById('game-status');
        const modeBtn = document.getElementById('mode-btn');

        modeBtn.textContent = this.aiMode ? '🤖 vs AI' : '👥 PvP';
        modeBtn.classList.toggle('active', this.aiMode);

        if (this.gameOver) {
            turnIndicator.textContent = 'Game Over';
            if (this.checkDraw()) {
                gameStatus.textContent = "It's a Draw!";
            } else {
                const winner = this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1);
                if (this.aiMode) {
                    gameStatus.textContent = winner === 'Black' ? 'You Win!' : 'AI Wins!';
                } else {
                    gameStatus.textContent = `${winner} Wins!`;
                }
            }
        } else {
            if (this.aiMode && this.currentPlayer === 'white') {
                turnIndicator.textContent = "AI's Turn";
            } else {
                turnIndicator.textContent = `${this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1)}'s Turn`;
            }
            gameStatus.textContent = '';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new HexGomoku();
});
