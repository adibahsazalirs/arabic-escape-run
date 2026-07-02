import Game from './Game.js';

/**
 * main.js
 * Entry point for the Arabic Escape Run Pure HTML5 game.
 * Boots up the Game core once the window is fully loaded.
 */
window.addEventListener('load', () => {
    console.log('main.js: Initializing Arabic Escape Run Game Engine...');
    
    // Create and boot the primary Game instance
    window.gameEngine = new Game();
});
