/**
 * SceneManager.js
 * Manages transitions between different game states and UI screen overlays.
 */
export default class SceneManager {
    /**
     * @param {Game} gameReference - Reference to the core Game instance
     */
    constructor(gameReference) {
        this.game = gameReference;
        this.currentSceneName = 'loading';

        // DOM Screen Cache
        this.screens = {
            'loading': document.getElementById('screen-loading'),
            'menu': document.getElementById('screen-menu'),
            'paused': document.getElementById('screen-paused'),
            'gameover': document.getElementById('screen-gameover')
        };

        // HUD Cache
        this.hudOverlay = document.getElementById('hud-overlay');
    }

    /**
     * Switch to a new scene
     * @param {string} sceneName - Name of the target scene ('loading' | 'menu' | 'playing' | 'paused' | 'gameover')
     */
    changeScene(sceneName) {
        // Validate scene target
        if (sceneName !== 'playing' && !this.screens[sceneName]) {
            console.error(`SceneManager: Scene "${sceneName}" does not exist in DOM cache.`);
            return;
        }

        console.log(`SceneManager: Transitioning from "${this.currentSceneName}" to "${sceneName}"`);
        this.currentSceneName = sceneName;

        // 1. Hide all screen overlays
        Object.keys(this.screens).forEach(key => {
            if (this.screens[key]) {
                this.screens[key].classList.remove('active');
            }
        });

        // 2. Hide HUD initially
        if (this.hudOverlay) {
            this.hudOverlay.style.display = 'none';
        }

        // 3. Handle scene-specific DOM activations and state configurations
        switch (sceneName) {
            case 'loading':
                if (this.screens['loading']) {
                    this.screens['loading'].classList.add('active');
                }
                break;

            case 'menu':
                if (this.screens['menu']) {
                    this.screens['menu'].classList.add('active');
                }
                break;

            case 'playing':
                // In playing state, no fullscreen overlays are active
                // Ensure HUD is visible
                if (this.hudOverlay) {
                    this.hudOverlay.style.display = 'flex';
                }
                break;

            case 'paused':
                // Keep HUD visible in background of pause overlay
                if (this.hudOverlay) {
                    this.hudOverlay.style.display = 'flex';
                }
                if (this.screens['paused']) {
                    this.screens['paused'].classList.add('active');
                }
                break;

            case 'gameover':
                if (this.screens['gameover']) {
                    this.screens['gameover'].classList.add('active');
                }
                break;
        }

        // Notify parent Game engine of the scene transition
        this.game.onSceneChanged(sceneName);
    }

    /**
     * Retrieve current scene name
     * @returns {string} The active scene name
     */
    getCurrentScene() {
        return this.currentSceneName;
    }
}
