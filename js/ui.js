/**
 * UI Controller — DOM rendering, animations & effects
 */
const UI = {
    game: null,
    onMove: null,
    onRoundEnd: null,
    timerInterval: null,
    particleCtx: null,
    confettiCtx: null,
    particles: [],
    confettiPieces: [],
    animationFrame: null,

    init(game, callbacks) {
        this.game = game;
        this.onMove = callbacks.onMove;
        this.onRoundEnd = callbacks.onRoundEnd;

        this.applyTheme(Storage.getSettings().theme);
        this.buildBoard();
        this.initParticles();
        this.bindEvents();
    },

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
    },

    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        this.applyTheme(next);
        const settings = Storage.getSettings();
        settings.theme = next;
        Storage.saveSettings(settings);
    },

    buildBoard() {
        const board = document.getElementById('board');
        board.innerHTML = '';

        for (let i = 0; i < 9; i++) {
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'cell';
            cell.dataset.index = String(i);
            cell.setAttribute('role', 'gridcell');
            cell.setAttribute('aria-label', `خلية ${i + 1}`);
            board.appendChild(cell);
        }

        if (!this._boardBound) {
            board.addEventListener('click', (e) => {
                const cell = e.target.closest('.cell');
                if (!cell || cell.disabled) return;
                const index = parseInt(cell.dataset.index, 10);
                if (!Number.isNaN(index)) this.handleCellClick(index);
            });
            this._boardBound = true;
        }
    },

    bindEvents() {
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('soundToggle').addEventListener('click', () => Sound.toggle());

        document.querySelectorAll('.mode-card').forEach(card => {
            card.addEventListener('click', () => this.selectMode(card.dataset.mode));
        });

        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.addEventListener('click', () => this.selectDifficulty(btn.dataset.diff));
        });

        ['playerXName', 'playerOName'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.validateSetup());
        });

        document.getElementById('timerEnabled').addEventListener('change', () => this.validateSetup());

        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('undoBtn').addEventListener('click', () => this.handleUndo());
        document.getElementById('resetRoundBtn').addEventListener('click', () => this.resetRound());
        document.getElementById('resetScoreBtn').addEventListener('click', () => this.resetScores());
        document.getElementById('menuBtn').addEventListener('click', () => this.showSetup());

        document.getElementById('modalPlayAgain').addEventListener('click', () => {
            document.getElementById('resultModal').close();
            this.resetRound();
        });

        document.getElementById('modalClose').addEventListener('click', () => {
            document.getElementById('resultModal').close();
        });

        this.setupBoardTilt();
        this.validateSetup();
    },

    selectMode(mode) {
        document.querySelectorAll('.mode-card').forEach(c => {
            c.classList.toggle('active', c.dataset.mode === mode);
            c.setAttribute('aria-checked', c.dataset.mode === mode);
        });

        const isPve = mode === 'pve';
        document.getElementById('aiSettings').classList.toggle('hidden', !isPve);
        document.getElementById('playerOGroup').classList.toggle('hidden', isPve);
        this.currentMode = mode;
        this.validateSetup();
    },

    selectDifficulty(diff) {
        document.querySelectorAll('.diff-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.diff === diff);
        });
    },

    validateSetup() {
        const xName = document.getElementById('playerXName').value.trim();
        const oName = document.getElementById('playerOName').value.trim();
        const mode = document.querySelector('.mode-card.active')?.dataset.mode ?? 'pvp';
        const valid = xName.length > 0 && (mode === 'pve' || (oName.length > 0 && xName !== oName));
        document.getElementById('startBtn').disabled = !valid;
    },

    startGame() {
        const mode = document.querySelector('.mode-card.active').dataset.mode;
        const difficulty = document.querySelector('.diff-btn.active')?.dataset.diff ?? 'medium';
        const timerEnabled = document.getElementById('timerEnabled').checked;

        this.game.configure({
            mode,
            playerX: document.getElementById('playerXName').value.trim(),
            playerO: document.getElementById('playerOName').value.trim(),
            difficulty,
            timerEnabled
        });

        document.getElementById('setupPanel').classList.add('hidden');
        document.getElementById('gamePanel').classList.remove('hidden');
        document.getElementById('timerRing').classList.toggle('hidden', !timerEnabled);

        this.renderAll();
        this.startTimer();

        if (this.game.isAiTurn()) {
            this.triggerAiMove();
        }
    },

    showSetup() {
        this.stopTimer();
        document.getElementById('gamePanel').classList.add('hidden');
        document.getElementById('setupPanel').classList.remove('hidden');
    },

    handleCellClick(index) {
        if (!this.game.canPlay(index)) return;
        this.makeMove(index);
    },

    makeMove(index) {
        const player = this.game.currentPlayer;
        if (!this.game.playMove(index)) return;

        this.renderCell(index, player);
        Sound.playMove(player);
        this.updateHistory();
        this.stopTimer();

        const result = this.game.checkResult();
        if (result) {
            this.handleRoundEnd(result);
            return;
        }

        this.game.switchPlayer();
        this.renderStatus();
        this.updateUndoButton();
        this.startTimer();

        if (this.game.isAiTurn()) {
            this.triggerAiMove();
        }
    },

    triggerAiMove() {
        const cells = document.querySelectorAll('.cell:not(:disabled)');
        cells.forEach(c => c.classList.add('ai-thinking'));

        setTimeout(() => {
            cells.forEach(c => c.classList.remove('ai-thinking'));
            const move = this.game.getAiMove();
            if (move !== -1) this.makeMove(move);
        }, 500 + Math.random() * 400);
    },

    handleRoundEnd(result) {
        this.stopTimer();
        document.getElementById('undoBtn').disabled = true;

        if (result.type === 'win') {
            result.line.forEach(i => {
                document.querySelector(`#board .cell[data-index="${i}"]`)?.classList.add('winning');
            });
            this.game.handleWin(result.winner, result.line);
            Sound.playWin();
            this.launchConfetti();
            this.showResultModal('win', result.winner);
        } else {
            this.game.handleTie();
            Sound.playTie();
            this.showResultModal('tie');
        }

        this.renderScores();
        if (this.onRoundEnd) this.onRoundEnd(result);
    },

    showResultModal(type, winner) {
        const modal = document.getElementById('resultModal');
        const icon = document.getElementById('modalIcon');
        const title = document.getElementById('modalTitle');
        const message = document.getElementById('modalMessage');
        const stats = document.getElementById('modalStats');

        if (type === 'win') {
            icon.textContent = '🏆';
            title.textContent = 'فوز!';
            message.textContent = `${this.game.players[winner]} انتصر في هذه الجولة!`;
        } else {
            icon.textContent = '🤝';
            title.textContent = 'تعادل!';
            message.textContent = 'لا فائز هذه الجولة — حاول مرة أخرى!';
        }

        const globalStats = this.game.getStatsSummary();
        stats.innerHTML = `
            <div><strong>${globalStats.gamesPlayed}</strong>مباراة</div>
            <div><strong>${globalStats.wins}</strong>فوز vs AI</div>
            <div><strong>${globalStats.ties}</strong>تعادل</div>
        `;

        modal.showModal?.();
        if (!modal.open) {
            window.alert(message.textContent);
        }
    },

    handleUndo() {
        if (!this.game.undo()) return;
        Sound.playUndo();
        this.renderBoard();
        this.renderStatus();
        this.updateHistory();
        this.updateUndoButton();
        this.startTimer();
    },

    resetRound() {
        this.stopTimer();
        this.game.resetRound();
        this.renderAll();
        this.startTimer();

        if (this.game.isAiTurn()) {
            this.triggerAiMove();
        }
    },

    resetScores() {
        this.game.resetScores();
        this.renderAll();
    },

    renderAll() {
        this.renderBoard();
        this.renderStatus();
        this.renderScores();
        this.updateHistory();
        this.updateUndoButton();
    },

    renderBoard() {
        for (let i = 0; i < 9; i++) {
            this.renderCell(i, this.game.board[i], true);
        }
    },

    renderCell(index, value) {
        const cell = document.querySelector(`#board .cell[data-index="${index}"]`);
        if (!cell) return;

        cell.textContent = value || '';
        cell.classList.remove('x', 'o', 'winning', 'ai-thinking');

        if (value) {
            cell.classList.add(value.toLowerCase());
            cell.disabled = true;
        } else {
            cell.disabled = !this.game.gameActive;
        }
    },

    renderStatus() {
        const player = this.game.currentPlayer;
        document.getElementById('currentPlayerName').textContent = this.game.players[player];
        const badge = document.getElementById('currentBadge');
        badge.textContent = player;
        badge.className = `player-badge badge-${player.toLowerCase()}`;
    },

    renderScores() {
        document.getElementById('scoreLabelX').textContent = this.game.players.X;
        document.getElementById('scoreLabelO').textContent = this.game.players.O;
        document.getElementById('scoreX').textContent = this.game.scores.X;
        document.getElementById('scoreO').textContent = this.game.scores.O;
        document.getElementById('scoreTie').textContent = this.game.scores.tie;
    },

    updateHistory() {
        const track = document.getElementById('moveHistory');
        track.innerHTML = this.game.moveHistory
            .map((m, i) => `<span class="history-chip chip-${m.player.toLowerCase()}">${i + 1}:${m.player}</span>`)
            .join('');
        track.scrollLeft = track.scrollWidth;
    },

    updateUndoButton() {
        const minMoves = this.game.mode === 'pve' ? 2 : 1;
        document.getElementById('undoBtn').disabled =
            !this.game.gameActive || this.game.moveHistory.length < minMoves;
    },

    /* === Timer === */
    startTimer() {
        this.stopTimer();
        if (!this.game.timerEnabled || !this.game.gameActive) return;

        const ring = document.getElementById('timerRing');
        const progress = document.getElementById('timerProgress');
        const text = document.getElementById('timerText');
        const circumference = 97.4;

        this.updateTimerDisplay();

        this.timerInterval = setInterval(() => {
            this.game.timerRemaining--;
            this.updateTimerDisplay();

            if (this.game.timerRemaining <= 0) {
                this.stopTimer();
                Sound.playTimeout();
                const index = this.game.handleTimeout();
                if (index !== null) {
                    this.renderCell(index, this.game.currentPlayer);
                    this.updateHistory();

                    const result = this.game.checkResult();
                    if (result) {
                        this.handleRoundEnd(result);
                        return;
                    }

                    this.game.switchPlayer();
                    this.renderStatus();
                    this.startTimer();

                    if (this.game.isAiTurn()) {
                        this.triggerAiMove();
                    }
                }
            }
        }, 1000);
    },

    updateTimerDisplay() {
        const ring = document.getElementById('timerRing');
        const progress = document.getElementById('timerProgress');
        const text = document.getElementById('timerText');
        const max = TicTacToeGame.TIMER_SECONDS;
        const remaining = this.game.timerRemaining;
        const circumference = 97.4;

        text.textContent = remaining;
        progress.style.strokeDashoffset = circumference * (1 - remaining / max);

        ring.classList.toggle('warning', remaining <= 8 && remaining > 4);
        ring.classList.toggle('danger', remaining <= 4);
    },

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    },

    /* === 3D Board Tilt === */
    setupBoardTilt() {
        const wrapper = document.getElementById('board3d');
        const gamePanel = document.getElementById('gamePanel');

        document.addEventListener('mousemove', (e) => {
            if (gamePanel.classList.contains('hidden')) return;
            const rect = wrapper.getBoundingClientRect();
            const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
            const y = (e.clientY - rect.top - rect.height / 2) / rect.height;
            wrapper.style.transform = `rotateX(${8 + y * -10}deg) rotateY(${x * 10}deg)`;
        });

        document.addEventListener('mouseleave', () => {
            wrapper.style.transform = 'rotateX(8deg) rotateY(0deg)';
        });
    },

    /* === Particle Background === */
    initParticles() {
        const canvas = document.getElementById('particles');
        if (!canvas) return;

        this.particleCtx = canvas.getContext('2d');
        this.resizeCanvas(canvas);
        window.addEventListener('resize', () => this.resizeCanvas(canvas));

        const colors = ['#ff4757', '#2ed573', '#ffd93d', '#6c5ce7', '#ffffff'];
        for (let i = 0; i < 60; i++) {
            this.particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2.5 + 0.5,
                speedY: Math.random() * 0.5 + 0.2,
                speedX: (Math.random() - 0.5) * 0.3,
                color: colors[Math.floor(Math.random() * colors.length)],
                opacity: Math.random() * 0.5 + 0.2
            });
        }

        this.animateParticles(canvas);
    },

    resizeCanvas(canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    },

    animateParticles(canvas) {
        const ctx = this.particleCtx;
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        this.particles.forEach(p => {
            p.y -= p.speedY;
            p.x += p.speedX;

            if (p.y < -10) {
                p.y = canvas.height + 10;
                p.x = Math.random() * canvas.width;
            }

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.opacity;
            ctx.fill();
        });

        ctx.globalAlpha = 1;
        this.animationFrame = requestAnimationFrame(() => this.animateParticles(canvas));
    },

    /* === Confetti === */
    launchConfetti() {
        const canvas = document.getElementById('confetti');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        this.confettiCtx = canvas.getContext('2d');
        this.confettiPieces = [];

        const colors = ['#ff4757', '#2ed573', '#ffd93d', '#6c5ce7', '#a29bfe', '#ff6b81'];
        for (let i = 0; i < 120; i++) {
            this.confettiPieces.push({
                x: canvas.width / 2 + (Math.random() - 0.5) * 200,
                y: canvas.height / 2,
                w: Math.random() * 10 + 5,
                h: Math.random() * 6 + 3,
                color: colors[Math.floor(Math.random() * colors.length)],
                vx: (Math.random() - 0.5) * 12,
                vy: Math.random() * -14 - 4,
                rotation: Math.random() * 360,
                rotSpeed: (Math.random() - 0.5) * 10,
                gravity: 0.25
            });
        }

        this.animateConfetti(canvas);
    },

    animateConfetti(canvas) {
        const ctx = this.confettiCtx;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        let alive = false;
        this.confettiPieces.forEach(p => {
            p.vy += p.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.rotation += p.rotSpeed;
            p.vx *= 0.99;

            if (p.y < canvas.height + 20) alive = true;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation * Math.PI / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        });

        if (alive) {
            requestAnimationFrame(() => this.animateConfetti(canvas));
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }
};
