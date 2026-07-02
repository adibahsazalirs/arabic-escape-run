/**
 * UIManager.js
 * Handles binding DOM event listeners and updating dynamic text/elements on screen.
 * Redesigned for a professional educational user interface.
 */
export default class UIManager {
    /**
     * @param {Game} gameReference - Reference to the core Game instance
     */
    constructor(gameReference) {
        this.game = gameReference;

        // Settings State
        this.soundMuted = false;

        // Initialize UI bindings
        this.initEventListeners();
        this.loadSettings();
    }

    /**
     * Load settings from localStorage
     */
    loadSettings() {
        const storedName = localStorage.getItem('arabic_escape_researcher');
        const nameInput = document.getElementById('setting-name-input');
        if (nameInput && storedName) {
            nameInput.value = storedName;
        }

        // Display current best score
        const bestScore = localStorage.getItem('arabic_escape_high_score') || '0';
        const bestScoreEl = document.getElementById('best-score-html');
        if (bestScoreEl) {
            bestScoreEl.textContent = Number(bestScore).toLocaleString();
        }
    }

    /**
     * Bind click and keyboard events to respective action triggers
     */
    initEventListeners() {
        // --- Main Menu Buttons ---
        const btnStart = document.getElementById('btn-start');
        if (btnStart) {
            btnStart.addEventListener('click', () => {
                this.game.startSimulation();
            });
        }

        const btnSettings = document.getElementById('btn-settings');
        if (btnSettings) {
            btnSettings.addEventListener('click', () => {
                this.showModal('modal-settings');
            });
        }

        const btnHowToPlay = document.getElementById('btn-howtoplay');
        if (btnHowToPlay) {
            btnHowToPlay.addEventListener('click', () => {
                this.showModal('modal-howtoplay');
            });
        }

        const btnHighScores = document.getElementById('btn-highscores');
        if (btnHighScores) {
            btnHighScores.addEventListener('click', () => {
                this.showModal('modal-highscores');
                // Refresh score display from localStorage
                const bestScore = localStorage.getItem('arabic_escape_high_score') || '0';
                const bestScoreEl = document.getElementById('best-score-html');
                if (bestScoreEl) {
                    bestScoreEl.textContent = Number(bestScore).toLocaleString();
                }
            });
        }

        const btnExit = document.getElementById('btn-exit');
        if (btnExit) {
            btnExit.addEventListener('click', () => {
                const conf = confirm('هل تريد العودة إلى لوحة تحكم التطبيق الرئيسية؟');
                if (conf) {
                    // Try to trigger return to parent wrapper
                    window.parent.postMessage('exit_to_parent', '*');
                }
            });
        }

        // --- Modals Closing Buttons ---
        const settingsClose = document.getElementById('setting-close');
        if (settingsClose) {
            settingsClose.addEventListener('click', () => {
                const nameInput = document.getElementById('setting-name-input');
                if (nameInput && nameInput.value.trim()) {
                    localStorage.setItem('arabic_escape_researcher', nameInput.value.trim());
                    // Sync to React app
                    window.parent.postMessage({ type: 'sync_name', name: nameInput.value.trim() }, '*');
                }
                this.hideModal('modal-settings');
            });
        }

        const howToPlayClose = document.getElementById('howtoplay-close');
        if (howToPlayClose) {
            howToPlayClose.addEventListener('click', () => {
                this.hideModal('modal-howtoplay');
            });
        }

        const highscoresClose = document.getElementById('highscores-close');
        if (highscoresClose) {
            highscoresClose.addEventListener('click', () => {
                this.hideModal('modal-highscores');
            });
        }

        // --- Sound Toggle Inside Settings ---
        const btnSoundToggle = document.getElementById('setting-sound-toggle');
        if (btnSoundToggle) {
            btnSoundToggle.addEventListener('click', () => {
                this.soundMuted = !this.soundMuted;
                btnSoundToggle.textContent = this.soundMuted ? 'مغلق ❌' : 'تشغيل ✅';
                btnSoundToggle.className = this.soundMuted ? 'btn btn-secondary inline-btn btn-danger' : 'btn btn-secondary inline-btn';
                this.game.soundMuted = this.soundMuted;
            });
        }

        // --- Pause Screen Buttons ---
        const btnResume = document.getElementById('btn-resume');
        if (btnResume) {
            btnResume.addEventListener('click', () => {
                this.game.resumeSimulation();
            });
        }

        const btnRestartPaused = document.getElementById('btn-restart-paused');
        if (btnRestartPaused) {
            btnRestartPaused.addEventListener('click', () => {
                this.game.restartSimulation();
            });
        }

        const btnMenuPaused = document.getElementById('btn-menu-paused');
        if (btnMenuPaused) {
            btnMenuPaused.addEventListener('click', () => {
                this.game.abortToMenu();
            });
        }

        // --- Game Over Screen Buttons ---
        const btnRestartOver = document.getElementById('btn-restart-over');
        if (btnRestartOver) {
            btnRestartOver.addEventListener('click', () => {
                this.game.restartSimulation();
            });
        }

        const btnMenuOver = document.getElementById('btn-menu-over');
        if (btnMenuOver) {
            btnMenuOver.addEventListener('click', () => {
                this.game.abortToMenu();
            });
        }

        // --- HUD HUD Action Buttons ---
        const btnPauseHud = document.getElementById('btn-pause-hud');
        if (btnPauseHud) {
            btnPauseHud.addEventListener('click', () => {
                this.game.pauseSimulation();
            });
        }
    }

    /**
     * Show Modal popup
     * @param {string} modalId - The DOM ID of the modal backdrop element
     */
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            setTimeout(() => {
                modal.classList.add('active');
            }, 10);
        }
    }

    /**
     * Hide Modal popup
     * @param {string} modalId - The DOM ID of the modal backdrop element
     */
    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            setTimeout(() => {
                modal.style.display = 'none';
            }, 300);
        }
    }

    /**
     * Updates loading screen progress bar
     * @param {number} percentage - Progress from 0 to 100
     * @param {string} statusText - Current sub-task string
     */
    updateLoadingProgress(percentage, statusText) {
        const progressBar = document.getElementById('loading-progress');
        const statusLabel = document.getElementById('loading-status');

        if (progressBar) {
            progressBar.style.width = `${percentage}%`;
        }
        if (statusLabel) {
            statusLabel.textContent = statusText.toUpperCase();
        }
    }

    /**
     * Sets final score value on Game Over Screen
     * @param {number} finalScore - score to display
     */
    setFinalScore(finalScore) {
        const scoreVal = document.getElementById('final-score');
        if (scoreVal) {
            scoreVal.textContent = finalScore.toLocaleString('ar-EG', {
                minimumIntegerDigits: 6,
                useGrouping: false
            });
        }
    }
}
