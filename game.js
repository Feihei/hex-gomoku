// Hex Gomoku Game Logic

class HexGomoku {
    constructor() {
        this.boardRadius = 6; // Controls board size
        this.cells = new Map(); // Using axial coordinates (q, r)
        this.currentPlayer = 'black';
        this.moveHistory = [];
        this.gameOver = false;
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
        
        // Create hexagonal grid using axial coordinates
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
    }

    render() {
        const board = document.getElementById('board');
        board.innerHTML = '';

        // Group cells by row (r coordinate)
        const rows = new Map();
        for (const [key, cell] of this.cells) {
            if (!rows.has(cell.r)) {
                rows.set(cell.r, []);
            }
            rows.get(cell.r).push(cell);
        }

        // Sort rows by r coordinate
        const sortedRows = Array.from(rows.entries()).sort((a, b) => a[0] - b[0]);

        // Render each row
        for (const [r, cellsInRow] of sortedRows) {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'hex-row';

            // Sort cells by q coordinate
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

                // Highlight last move
                if (this.moveHistory.length > 0) {
                    const lastMove = this.moveHistory[this.moveHistory.length - 1];
                    if (lastMove.q === cell.q && lastMove.r === cell.r) {
                        hex.classList.add('last-move');
                    }
                }

                if (!this.gameOver && !cell.piece) {
                    hex.addEventListener('click', () => this.handleClick(cell.q, cell.r));
                }

                rowDiv.appendChild(hex);
            }

            board.appendChild(rowDiv);
        }

        this.updateUI();
    }

    handleClick(q, r) {
        if (this.gameOver) return;

        const key = `${q},${r}`;
        const cell = this.cells.get(key);
        
        if (!cell || cell.piece !== null) return;

        // Place piece
        cell.piece = this.currentPlayer;
        this.moveHistory.push({ q, r, player: this.currentPlayer });

        // Check for win
        if (this.checkWin(q, r)) {
            this.gameOver = true;
            this.render();
            return;
        }

        // Check for draw
        if (this.checkDraw()) {
            this.gameOver = true;
            this.render();
            return;
        }

        // Switch player
        this.currentPlayer = this.currentPlayer === 'black' ? 'white' : 'black';
        this.render();
    }

    checkWin(q, r) {
        const player = this.cells.get(`${q},${r}`).piece;
        const directions = [
            // Horizontal
            [{ dq: 1, dr: 0 }, { dq: -1, dr: 0 }],
            // Diagonal 1 (top-left to bottom-right)
            [{ dq: 0, dr: 1 }, { dq: 0, dr: -1 }],
            // Diagonal 2 (bottom-left to top-right)
            [{ dq: 1, dr: -1 }, { dq: -1, dr: 1 }]
        ];

        for (const [dir1, dir2] of directions) {
            let count = 1; // Count the current piece

            // Check in one direction
            let nq = q + dir1.dq;
            let nr = r + dir1.dr;
            while (this.cells.get(`${nq},${nr}`)?.piece === player) {
                count++;
                nq += dir1.dq;
                nr += dir1.dr;
            }

            // Check in opposite direction
            nq = q + dir2.dq;
            nr = r + dir2.dr;
            while (this.cells.get(`${nq},${nr}`)?.piece === player) {
                count++;
                nq += dir2.dq;
                nr += dir2.dr;
            }

            if (count >= 5) {
                return true;
            }
        }

        return false;
    }

    checkDraw() {
        for (const cell of this.cells.values()) {
            if (cell.piece === null) {
                return false;
            }
        }
        return true;
    }

    undo() {
        if (this.moveHistory.length === 0 || this.gameOver) return;

        const lastMove = this.moveHistory.pop();
        const key = `${lastMove.q},${lastMove.r}`;
        this.cells.get(key).piece = null;

        this.currentPlayer = lastMove.player;
        this.render();
    }

    reset() {
        this.createBoard();
        this.render();
    }

    updateUI() {
        const turnIndicator = document.getElementById('turn-indicator');
        const gameStatus = document.getElementById('game-status');

        if (this.gameOver) {
            turnIndicator.textContent = 'Game Over';
            if (this.checkDraw()) {
                gameStatus.textContent = "It's a Draw!";
            } else {
                const winner = this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1);
                gameStatus.textContent = `${winner} Wins!`;
            }
        } else {
            turnIndicator.textContent = `${this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1)}'s Turn`;
            gameStatus.textContent = '';
        }
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new HexGomoku();
});
