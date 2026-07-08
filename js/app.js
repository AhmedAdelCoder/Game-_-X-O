/**
 * Application entry point
 */
document.addEventListener('DOMContentLoaded', () => {
    if (typeof TicTacToeGame === 'undefined' || typeof UI === 'undefined') {
        const err = document.getElementById('loadError');
        if (err) err.hidden = false;
        return;
    }

    try {
        const game = new TicTacToeGame();
        Sound.init();

        const settings = Storage.getSettings();
        if (settings.timerEnabled) {
            document.getElementById('timerEnabled').checked = true;
        }

        UI.init(game, {
            onMove: () => {},
            onRoundEnd: () => {}
        });

        document.getElementById('playerXName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !document.getElementById('startBtn').disabled) {
                UI.startGame();
            }
        });

        document.getElementById('playerOName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !document.getElementById('startBtn').disabled) {
                UI.startGame();
            }
        });
    } catch (err) {
        console.error(err);
        const el = document.getElementById('loadError');
        if (el) el.hidden = false;
    }
});
