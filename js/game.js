/**
 * Core game logic — state management & rules
 */
class TicTacToeGame {
    static WIN_LINES = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    static TIMER_SECONDS = 15;

    constructor() {
        this.resetSession();
    }

    resetSession() {
        this.mode = 'pvp';
        this.difficulty = 'medium';
        this.timerEnabled = false;
        this.players = { X: 'اللاعب 1', O: 'اللاعب 2' };
        this.aiPlayer = 'O';
        this.scores = Storage.getSessionScores();
        this.resetRound();
    }

    resetRound() {
        this.board = Array(9).fill('');
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.moveHistory = [];
        this.winningLine = null;
        this.timerRemaining = TicTacToeGame.TIMER_SECONDS;
        this.timerId = null;
    }

    resetScores() {
        this.scores = { X: 0, O: 0, tie: 0 };
        Storage.saveSessionScores(this.scores);
        this.resetRound();
    }

    configure({ mode, playerX, playerO, difficulty, timerEnabled }) {
        this.mode = mode;
        this.difficulty = difficulty ?? 'medium';
        this.timerEnabled = timerEnabled ?? false;
        this.aiPlayer = 'O';

        if (mode === 'pve') {
            this.players = { X: playerX, O: 'AI 🤖' };
        } else {
            this.players = { X: playerX, O: playerO };
        }

        this.resetRound();
    }

    isAiTurn() {
        return this.mode === 'pve' && this.currentPlayer === this.aiPlayer && this.gameActive;
    }

    canPlay(index) {
        return this.gameActive && this.board[index] === '' && !this.isAiTurn();
    }

    playMove(index) {
        if (!this.gameActive || this.board[index] !== '') return false;

        this.board[index] = this.currentPlayer;
        this.moveHistory.push({ index, player: this.currentPlayer });
        return true;
    }

    checkResult() {
        for (const line of TicTacToeGame.WIN_LINES) {
            const [a, b, c] = line;
            if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
                return { type: 'win', winner: this.board[a], line };
            }
        }

        if (!this.board.includes('')) {
            return { type: 'tie' };
        }

        return null;
    }

    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
        this.timerRemaining = TicTacToeGame.TIMER_SECONDS;
    }

    handleWin(winner, line) {
        this.gameActive = false;
        this.winningLine = line;
        this.scores[winner]++;
        Storage.saveSessionScores(this.scores);
        this.updateGlobalStats('win', winner);
    }

    handleTie() {
        this.gameActive = false;
        this.scores.tie++;
        Storage.saveSessionScores(this.scores);
        this.updateGlobalStats('tie');
    }

    updateGlobalStats(result, winner) {
        const stats = Storage.getStats();
        stats.gamesPlayed++;

        if (result === 'tie') {
            stats.ties++;
        } else if (this.mode === 'pve') {
            if (winner === 'X') stats.wins++;
            else stats.losses++;
        }

        Storage.saveStats(stats);
    }

    undo() {
        if (this.moveHistory.length === 0 || !this.gameActive) return false;

        const steps = this.mode === 'pve' ? 2 : 1;
        if (this.moveHistory.length < steps) return false;

        for (let i = 0; i < steps; i++) {
            const last = this.moveHistory.pop();
            this.board[last.index] = '';
            this.currentPlayer = last.player;
        }

        this.timerRemaining = TicTacToeGame.TIMER_SECONDS;
        return true;
    }

    getAiMove() {
        return AI.getBestMove([...this.board], this.aiPlayer, this.difficulty);
    }

    handleTimeout() {
        if (!this.gameActive || !this.timerEnabled) return null;

        const empty = this.board
            .map((v, i) => v === '' ? i : null)
            .filter(v => v !== null);

        if (empty.length === 0) return null;

        const randomIndex = empty[Math.floor(Math.random() * empty.length)];
        this.playMove(randomIndex);
        return randomIndex;
    }

    getStatsSummary() {
        const stats = Storage.getStats();
        return stats;
    }
}
