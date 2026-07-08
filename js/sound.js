/**
 * Web Audio API — procedural sound effects (no external files)
 */
const Sound = {
    ctx: null,
    enabled: true,

    init() {
        this.enabled = Storage.getSettings().sound;
        document.body.classList.toggle('sound-muted', !this.enabled);
    },

    toggle() {
        this.enabled = !this.enabled;
        document.body.classList.toggle('sound-muted', !this.enabled);
        const settings = Storage.getSettings();
        settings.sound = this.enabled;
        Storage.saveSettings(settings);
        if (this.enabled) this.playClick();
    },

    getContext() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        return this.ctx;
    },

    playTone(freq, duration, type = 'sine', volume = 0.15) {
        if (!this.enabled) return;
        try {
            const ctx = this.getContext();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            gain.gain.setValueAtTime(volume, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + duration);
        } catch {
            /* audio not supported */
        }
    },

    playClick() {
        this.playTone(800, 0.08, 'sine', 0.1);
    },

    playMove(player) {
        this.playTone(player === 'X' ? 440 : 523, 0.12, 'triangle', 0.12);
    },

    playWin() {
        if (!this.enabled) return;
        [523, 659, 784, 1047].forEach((freq, i) => {
            setTimeout(() => this.playTone(freq, 0.2, 'sine', 0.14), i * 120);
        });
    },

    playTie() {
        this.playTone(330, 0.3, 'sine', 0.1);
    },

    playUndo() {
        this.playTone(350, 0.1, 'sine', 0.08);
    },

    playTimeout() {
        this.playTone(200, 0.25, 'square', 0.08);
    }
};
