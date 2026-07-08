/**
 * LocalStorage persistence layer
 */
const Storage = {
    KEY: 'nexus-xo-data',

    load() {
        try {
            const raw = localStorage.getItem(this.KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    save(data) {
        try {
            localStorage.setItem(this.KEY, JSON.stringify(data));
        } catch {
            /* quota exceeded — silently ignore */
        }
    },

    getSettings() {
        const data = this.load();
        return data?.settings ?? {
            theme: 'dark',
            sound: true,
            timerEnabled: false
        };
    },

    saveSettings(settings) {
        const data = this.load() ?? {};
        data.settings = settings;
        this.save(data);
    },

    getStats() {
        const data = this.load();
        return data?.stats ?? { wins: 0, losses: 0, ties: 0, gamesPlayed: 0 };
    },

    saveStats(stats) {
        const data = this.load() ?? {};
        data.stats = stats;
        this.save(data);
    },

    getSessionScores() {
        const data = this.load();
        return data?.sessionScores ?? { X: 0, O: 0, tie: 0 };
    },

    saveSessionScores(scores) {
        const data = this.load() ?? {};
        data.sessionScores = scores;
        this.save(data);
    }
};
