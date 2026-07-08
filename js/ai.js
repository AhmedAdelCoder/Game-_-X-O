/**
 * Tic-Tac-Toe AI — Minimax with difficulty levels
 */
const AI = {
    WIN_LINES: [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ],

    getBestMove(board, aiPlayer, difficulty) {
        const empty = board.map((v, i) => v === '' ? i : null).filter(v => v !== null);

        if (empty.length === 0) return -1;

        switch (difficulty) {
            case 'easy':
                return this.getRandomMove(empty);
            case 'medium':
                return Math.random() < 0.6
                    ? this.minimaxMove(board, aiPlayer)
                    : this.getRandomMove(empty);
            case 'hard':
            default:
                return this.minimaxMove(board, aiPlayer);
        }
    },

    getRandomMove(emptyIndices) {
        return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    },

    minimaxMove(board, aiPlayer) {
        const human = aiPlayer === 'X' ? 'O' : 'X';
        let bestScore = -Infinity;
        let bestMove = -1;

        for (let i = 0; i < 9; i++) {
            if (board[i] === '') {
                board[i] = aiPlayer;
                const score = this.minimax(board, 0, false, aiPlayer, human);
                board[i] = '';
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = i;
                }
            }
        }
        return bestMove;
    },

    minimax(board, depth, isMaximizing, aiPlayer, human) {
        const winner = this.checkWinner(board);
        if (winner === aiPlayer) return 10 - depth;
        if (winner === human) return depth - 10;
        if (winner === 'tie') return 0;

        if (isMaximizing) {
            let best = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (board[i] === '') {
                    board[i] = aiPlayer;
                    best = Math.max(best, this.minimax(board, depth + 1, false, aiPlayer, human));
                    board[i] = '';
                }
            }
            return best;
        }

        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === '') {
                board[i] = human;
                best = Math.min(best, this.minimax(board, depth + 1, true, aiPlayer, human));
                board[i] = '';
            }
        }
        return best;
    },

    checkWinner(board) {
        for (const [a, b, c] of this.WIN_LINES) {
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                return board[a];
            }
        }
        return board.includes('') ? null : 'tie';
    }
};
