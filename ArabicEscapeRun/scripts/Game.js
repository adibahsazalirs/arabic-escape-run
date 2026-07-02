import SceneManager from './SceneManager.js';
import UIManager from './UIManager.js';
import Player from './Player.js';
import Obstacle from './Obstacle.js';
import QuestionSystem from './QuestionSystem.js';
import Guardian from './Guardian.js';

/**
 * Game.js
 * The core engine of Arabic Escape Run. Handles loop, canvas rendering,
 * resizing, and coordinates SceneManager and UIManager.
 */
export default class Game {
    constructor() {
        // Core Canvas Setup
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        // State variables
        this.isRunning = false;
        this.isPaused = false;
        this.lastTime = 0;
        this.simulatedTime = 0;

        // Camera coordinates for tracking player
        this.cameraX = 0;
        this.cameraY = 0;

        // Visual simulation state for background scrolling effect
        this.scrollOffset = 0;
        this.scrollSpeed = 350; // pixels per second
        this.gridColor = '#1e293b'; // slate-800
        this.accentColor = '#10b981'; // emerald-500
        this.particles = [];

        // Primary solid ground plane in world space coordinates
        this.mainGroundY = 540;

        // Instantiations
        this.sceneManager = new SceneManager(this);
        this.uiManager = new UIManager(this);

        // Player instance
        this.player = new Player(this);

        // Ancient Temple Guardian AI instance
        this.guardian = new Guardian(this);

        // Educational Question System
        this.questionSystem = new QuestionSystem(this);

        // Hook into QuestionSystem callbacks without modifying QuestionSystem.js file
        const originalConfirmAnswer = this.questionSystem.confirmAnswer.bind(this.questionSystem);
        this.questionSystem.confirmAnswer = () => {
            const q = this.questionSystem.currentQuestion;
            const selectedIdx = this.questionSystem.selectedChoiceIndex;
            const isCorrect = selectedIdx !== null && q.choices[selectedIdx] === q.correctAnswer;
            
            originalConfirmAnswer();
            
            if (selectedIdx !== null) {
                if (isCorrect) {
                    this.onQuizAnswerCorrect();
                } else {
                    this.onQuizAnswerWrong();
                }
            }
        };

        const originalTimerExpired = this.questionSystem.timerExpired.bind(this.questionSystem);
        this.questionSystem.timerExpired = () => {
            originalTimerExpired();
            this.onQuizAnswerWrong();
        };

        // Feedback Banner state
        this.feedbackMessage = "";
        this.feedbackTimer = 0;
        this.feedbackType = ""; // 'success' | 'error'
        this.cameraShake = 0;
        this.playerSpeedBoostTimer = 0;
        this.chaseMusicTimer = 0;

        // Checkpoint Gates
        this.checkpoints = [];
        this.nextCheckpointX = 1500;

        // Procedural interactive platforms list
        this.platforms = [];
        this.nextPlatformX = 400;

        // Obstacles and Pooling
        this.obstacles = [];
        this.obstaclePool = [];
        this.nextObstacleX = 600;

        // Parallax environment arrays
        this.clouds = [];
        this.palmTrees = [];
        this.nextPalmX = 200;

        // Arabic HUD metrics (Points, Distance, Lives)
        this.points = 0;
        this.distance = 0;
        this.lives = 3;

        // Bind resize and configure initial size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // Launch initial loading simulation sequence
        this.runLoadingSimulation();
    }

    /**
     * Resizes canvas to match container, handles device pixel ratios for sharp rendering
     */
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;

        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;
        
        // Scale back via CSS to fit
        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;

        this.ctx.scale(dpr, dpr);
        
        // Save unscaled coordinates
        this.logicalWidth = width;
        this.logicalHeight = height;

        console.log(`Game: Canvas resized to ${width}x${height} with DPR ${dpr}`);
    }

    /**
     * Simulates asset pre-loading stage to showcase SceneManager states
     */
    runLoadingSimulation() {
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.floor(Math.random() * 15) + 5;
            
            let statusText = 'Initializing Canvas Engine...';
            if (progress >= 30 && progress < 60) {
                statusText = 'Loading Geometric Assets...';
            } else if (progress >= 60 && progress < 90) {
                statusText = 'Compiling Scene Manager Protocols...';
            } else if (progress >= 90) {
                statusText = 'Ready!';
            }

            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);
                this.uiManager.updateLoadingProgress(progress, statusText);
                setTimeout(() => {
                    this.sceneManager.changeScene('menu');
                }, 500);
            } else {
                this.uiManager.updateLoadingProgress(progress, statusText);
            }
        }, 150);
    }

    /**
     * Scene transition callback trigger from SceneManager
     * @param {string} newScene - Name of the active scene
     */
    onSceneChanged(newScene) {
        if (newScene === 'playing') {
            this.isRunning = true;
            this.isPaused = false;
        } else if (newScene === 'paused') {
            this.isPaused = true;
        } else {
            this.isRunning = false;
            this.isPaused = false;
        }
    }

    /**
     * Action to commence running simulation
     */
    startSimulation() {
        this.simulatedTime = 0;
        this.scrollOffset = 0;
        this.cameraX = 0;
        this.cameraY = 0;

        // Reset Arabic HUD metrics
        this.points = 0;
        this.distance = 0;
        this.lives = 3;

        // Reset obstacles and pool status
        this.obstacles = [];
        this.obstaclePool.forEach(o => { o.active = false; o.hit = false; });
        this.nextObstacleX = 700; // start spawning obstacles a bit ahead

        // Reset checkpoints
        this.checkpoints = [];
        this.nextCheckpointX = 1500;

        this.initProceduralBackground();
        this.generatePlatforms();

        // Reset player standing at start position on the solid ground floor
        if (this.player) {
            this.player.reset(150, this.mainGroundY - this.player.height);
        }

        // Reset Guardian
        if (this.guardian) {
            this.guardian.reset();
        }

        // Reset feedback banner and mechanics
        this.feedbackMessage = "";
        this.feedbackTimer = 0;
        this.feedbackType = "";
        this.cameraShake = 0;
        this.playerSpeedBoostTimer = 0;
        this.chaseMusicTimer = 0;

        this.sceneManager.changeScene('playing');
        
        // Kickstart loop
        this.lastTime = performance.now();
        requestAnimationFrame((timestamp) => this.gameLoop(timestamp));
    }

    /**
     * Generates endless geometric platforms procedurally
     */
    generatePlatforms() {
        this.platforms = [];
        this.nextPlatformX = 450;
        
        // Pre-generate initial safe platform chain
        for (let i = 0; i < 15; i++) {
            this.spawnPlatform();
        }
    }

    /**
     * Spawns a single platform procedurally with varied gap and width
     */
    spawnPlatform() {
        const width = Math.floor(Math.random() * 80) + 130;  // 130px to 210px wide
        const height = 18;
        const gap = Math.floor(Math.random() * 80) + 110;    // 110px to 190px gap
        const y = Math.floor(Math.random() * 150) + 260;    // Y-altitude between 260 and 410

        this.platforms.push({
            x: this.nextPlatformX,
            y: y,
            width: width,
            height: height
        });
        
        this.nextPlatformX += width + gap;
    }

    /**
     * Spawns a physical ancient checkpoint gate procedurally on the ground path
     */
    spawnCheckpointGate() {
        this.checkpoints.push({
            x: this.nextCheckpointX,
            width: 100,
            height: 180,
            triggered: false,
            y: this.mainGroundY - 180
        });
        // Checkpoints are spaced 2200 pixels apart to provide a smooth, balanced difficulty curve
        this.nextCheckpointX += 2200;
    }

    /**
     * Pauses the game loop and displays the gorgeous educational question popup
     */
    triggerQuestionEvent() {
        this.isPaused = true; // Halts the game updates immediately
        
        // Let the QuestionSystem handle the popup, timer, and choice evaluation
        this.questionSystem.showQuestionPopup(() => {
            this.resumeFromQuiz();
        });
    }

    /**
     * Safely resumes the game loop after the quiz overlay completes
     */
    resumeFromQuiz() {
        this.isPaused = false;
        this.lastTime = performance.now();
        requestAnimationFrame((timestamp) => this.gameLoop(timestamp));
    }

    /**
     * Spawns a single palm tree along the dunes and paths
     */
    spawnPalmTree() {
        const x = this.nextPalmX + Math.floor(Math.random() * 250) + 180;
        const scale = Math.random() * 0.4 + 0.8; // 80% to 120% scale
        
        this.palmTrees.push({ x, scale });
        this.nextPalmX = x;
    }

    /**
     * Spawns a single ancient obstacle procedurally from the object pool
     */
    spawnObstacle() {
        const types = ['rock', 'pillar', 'crate', 'spike', 'statue'];
        const type = types[Math.floor(Math.random() * types.length)];

        // Object Pooling: Retrieve an inactive obstacle
        let obstacle = this.obstaclePool.find(o => !o.active);
        if (!obstacle) {
            obstacle = new Obstacle();
            this.obstaclePool.push(obstacle);
        }

        const ox = this.nextObstacleX;
        let oy = this.mainGroundY;

        // Temporary initial configuration to get its height
        obstacle.init(type, ox, oy);

        // 35% chance to spawn on top of an upcoming platform
        let spawnedOnPlatform = false;
        if (Math.random() < 0.35 && this.platforms.length > 0) {
            // Search for an upcoming platform near ox
            const plat = this.platforms.find(p => p.x > ox - 120 && p.x < ox + 220);
            if (plat) {
                // Center the obstacle nicely on top of the platform
                const cx = plat.x + (plat.width - obstacle.width) / 2;
                oy = plat.y - obstacle.height;
                obstacle.init(type, cx, oy);
                spawnedOnPlatform = true;
            }
        }

        if (!spawnedOnPlatform) {
            // Spawn standard ground obstacle
            oy = this.mainGroundY - obstacle.height;
            obstacle.init(type, ox, oy);
        }

        // Add to active obstacles list
        this.obstacles.push(obstacle);

        // Spacing: set coordinate of next obstacle, ensuring proper playable distance
        this.nextObstacleX += Math.floor(Math.random() * 320) + 420; // 420px to 740px gap
    }

    /**
     * Updates active obstacles, object pooling, and checks player collision
     */
    updateObstacles(dt) {
        // 1. Cull off-screen active obstacles (object pooling cleanup)
        this.obstacles = this.obstacles.filter(obstacle => {
            const isOffscreen = obstacle.x + obstacle.width < this.cameraX - 150;
            if (isOffscreen) {
                obstacle.active = false; // release for recycling
                return false;
            }
            return true;
        });

        // 2. Collision checking (active only in the playing state)
        if (this.sceneManager.currentSceneName !== 'playing') return;

        if (this.player) {
            for (let i = 0; i < this.obstacles.length; i++) {
                const obstacle = this.obstacles[i];
                if (obstacle.active && !obstacle.hit) {
                    if (this.player.checkCollision(this.player, obstacle)) {
                        // Collision detected!
                        if (!this.player.isInvincible) {
                            this.lives -= 1;
                            this.playHitSound();
                            this.player.triggerHit();
                            obstacle.hit = true;

                            // Handle life depletion (Game Over)
                            if (this.lives <= 0) {
                                this.lives = 0;
                                this.uiManager.setFinalScore(this.points);
                                this.sceneManager.changeScene('gameover');
                            }
                        }
                    }
                }
            }
        }
    }

    /**
     * Synthesizes a beautiful retro impact crash sound procedurally
     */
    playHitSound() {
        if (this.uiManager && this.uiManager.soundMuted) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;
            const audioCtx = new AudioContextClass();
            
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            // Retro explosive sliding pitch sweep
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(320, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.38);
            
            // Smooth decay envelope
            gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.38);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.38);
        } catch (e) {
            console.warn("Web Audio API blocked or not supported:", e);
        }
    }

    /**
     * Action to pause running simulation
     */
    pauseSimulation() {
        if (this.sceneManager.getCurrentScene() === 'playing') {
            this.sceneManager.changeScene('paused');
        }
    }

    /**
     * Action to resume from pause
     */
    resumeSimulation() {
        if (this.sceneManager.getCurrentScene() === 'paused') {
            this.sceneManager.changeScene('playing');
            this.lastTime = performance.now();
            requestAnimationFrame((timestamp) => this.gameLoop(timestamp));
        }
    }

    /**
     * Action to restart simulation from scratch
     */
    restartSimulation() {
        this.startSimulation();
    }

    /**
     * Action to abort game and return to main menu
     */
    abortToMenu() {
        this.sceneManager.changeScene('menu');
    }

    /**
     * Triggers simulated crash/gameover to show full flow cycle
     */
    triggerGameOver() {
        this.uiManager.setFinalScore(this.points);
        this.sceneManager.changeScene('gameover');
    }

    /**
     * Initialize simple particle arrays, cloud models, and palm trees for dynamic desert parallax
     */
    initProceduralBackground() {
        // Base stars
        this.particles = [];
        for (let i = 0; i < 40; i++) {
            this.particles.push({
                x: Math.random() * this.logicalWidth,
                y: Math.random() * this.logicalHeight,
                size: Math.random() * 2 + 1,
                speed: Math.random() * 100 + 40
            });
        }

        // Puffy clouds
        this.clouds = [
            { x: 100, y: 50, scale: 1.2, speed: 10 },
            { x: 380, y: 95, scale: 0.8, speed: 7 },
            { x: 650, y: 60, scale: 1.5, speed: 12 },
            { x: 920, y: 110, scale: 1.0, speed: 8 },
            { x: 1200, y: 40, scale: 1.3, speed: 11 }
        ];

        // Palm trees
        this.palmTrees = [];
        this.nextPalmX = 200;
        for (let i = 0; i < 12; i++) {
            this.spawnPalmTree();
        }
    }

    /**
     * Core Loop
     * @param {number} timestamp - Ellapsed frame milliseconds
     */
    gameLoop(timestamp) {
        // Kill loop if we transition out of playing scene
        if (!this.isRunning || this.isPaused) {
            return;
        }

        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        // Caps to prevent giant leaps in focus context switching
        const dt = Math.min(deltaTime, 0.1);

        // Update elements
        this.update(dt);

        // Render elements
        this.render();

        // Queue next frame
        requestAnimationFrame((timestamp) => this.gameLoop(timestamp));
    }

    /**
     * Logic update step
     * @param {number} dt - deltaTime in seconds
     */
    update(dt) {
        this.simulatedTime += dt;

        // Automatically update points and distance based on player's progressive position
        if (this.player) {
            this.distance = Math.floor(this.player.x / 10);
            this.points = Math.floor(this.player.x * 0.15);
        }

        // Slowly scroll road lanes details
        this.scrollOffset = (this.scrollOffset + this.scrollSpeed * dt) % 120;

        // Update Guardian AI
        if (this.guardian) {
            this.guardian.update(dt);
        }

        // Decay feedback timer
        if (this.feedbackTimer > 0) {
            this.feedbackTimer -= dt;
        }

        // Decay player speed boost
        if (this.playerSpeedBoostTimer > 0) {
            this.playerSpeedBoostTimer -= dt;
            if (this.player && this.playerSpeedBoostTimer <= 0) {
                this.player.autoSpeed = 260; // Restore baseline forward auto-speed
            }
        }

        // Decay camera shake intensity
        if (this.cameraShake > 0) {
            this.cameraShake -= dt * 32;
            if (this.cameraShake < 0) this.cameraShake = 0;
        }

        // Procedural Chase Music pulse beats
        if (this.sceneManager && this.sceneManager.currentSceneName === 'playing') {
            this.chaseMusicTimer = (this.chaseMusicTimer || 0) + dt;
            const distanceToGuardian = this.player && this.guardian ? (this.player.x - this.guardian.x) : 1000;
            const beatInterval = Math.max(0.28, Math.min(0.9, (distanceToGuardian / 500) * 0.9));
            if (this.chaseMusicTimer >= beatInterval) {
                this.chaseMusicTimer = 0;
                this.playOminousBeat(distanceToGuardian);
            }
        }

        // Update player physics (pass platforms and ground)
        if (this.player) {
            this.player.update(dt, this.platforms, this.mainGroundY);
        }

        // Keep player slightly left of screen center so that they can see obstacles/platforms ahead
        if (this.player) {
            const targetCamX = this.player.x - this.logicalWidth * 0.28;
            const targetCamY = this.player.y - this.logicalHeight * 0.60;
            
            // Linear interpolation (lerp) for smooth camera tracking
            this.cameraX += (targetCamX - this.cameraX) * 7 * dt;
            this.cameraY += (targetCamY - this.cameraY) * 5 * dt;

            // Constrain camera Y to prevent panning too deep under the floor
            const maxCamY = this.mainGroundY - this.logicalHeight * 0.72;
            if (this.cameraY > maxCamY) {
                this.cameraY += (maxCamY - this.cameraY) * 6 * dt;
            }
        }

        // Dynamically spawn floating platforms, palm trees and ancient obstacles ahead of the player
        while (this.nextPlatformX < this.cameraX + this.logicalWidth + 600) {
            this.spawnPlatform();
        }
        while (this.nextPalmX < this.cameraX + this.logicalWidth + 600) {
            this.spawnPalmTree();
        }
        while (this.nextObstacleX < this.cameraX + this.logicalWidth + 400) {
            this.spawnObstacle();
        }
        while (this.nextCheckpointX < this.cameraX + this.logicalWidth + 600) {
            this.spawnCheckpointGate();
        }

        // Update obstacles and check collisions
        this.updateObstacles(dt);

        // Check checkpoint crossings
        if (this.player && this.sceneManager.currentSceneName === 'playing') {
            for (let i = 0; i < this.checkpoints.length; i++) {
                const cp = this.checkpoints[i];
                if (!cp.triggered && this.player.x + this.player.width >= cp.x + cp.width / 2) {
                    cp.triggered = true;
                    this.triggerQuestionEvent();
                    break; // Trigger one at a time to prevent overlapping overlays
                }
            }
        }

        // Memory cleanup: cull off-screen platforms and trees that are left behind
        this.platforms = this.platforms.filter(p => p.x + p.width > this.cameraX - 400);
        this.palmTrees = this.palmTrees.filter(t => t.x > this.cameraX - 400);
        this.checkpoints = this.checkpoints.filter(cp => cp.x + cp.width > this.cameraX - 400);

        // Update moving clouds across the screen with gentle wind drift
        this.clouds.forEach(c => {
            c.x += c.speed * dt;
            if (c.x > this.cameraX + this.logicalWidth + 150) {
                c.x = this.cameraX - 250;
            }
        });

        // Update particles (ambient drifting golden sand particles + custom physics landing/running sparks)
        this.particles = this.particles.filter(p => {
            if (p.customPhysics) {
                p.x += (p.vx || 0) * dt;
                p.y += (p.vy || 0) * dt;
                p.life -= (p.decay || 1) * dt;
                return p.life > 0;
            } else {
                // Drifting sand particles move horizontally to the left
                p.x -= p.speed * dt;
                // Add a subtle wavy breeze bobbing
                p.y += Math.sin(this.simulatedTime * 2.5 + p.x * 0.02) * 0.35;
                
                if (p.x < 0) {
                    p.x = this.logicalWidth;
                    p.y = Math.random() * this.logicalHeight;
                }
                return true;
            }
        });
    }

    /**
     * Canvas drawing step
     */
    render() {
        const ctx = this.ctx;
        const w = this.logicalWidth;
        const h = this.logicalHeight;

        // 1. Draw Beautiful Arabian Blue Sky Gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#0284c7');     // Rich deep blue sky
        skyGrad.addColorStop(0.45, '#38bdf8');  // Smooth sky blue
        skyGrad.addColorStop(0.68, '#bae6fd');  // Light warm horizon blue
        skyGrad.addColorStop(0.82, '#ffedd5');  // Warm horizon peach glow
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // 1b. Draw Ambient Drifting Golden Sand Particles in desert breeze
        this.particles.forEach(p => {
            if (!p.customPhysics) {
                ctx.save();
                ctx.fillStyle = 'rgba(251, 191, 36, 0.45)'; // Amber/gold sand color
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        });

        // 2. Draw Moving Clouds (Parallax Layer 1: slowest)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        this.clouds.forEach(c => {
            const cx = c.x - this.cameraX * 0.12; // slow parallax shift
            const cy = c.y;
            const s = c.scale;
            ctx.beginPath();
            ctx.arc(cx, cy, 20 * s, 0, Math.PI * 2);
            ctx.arc(cx + 15 * s, cy - 10 * s, 25 * s, 0, Math.PI * 2);
            ctx.arc(cx + 35 * s, cy, 18 * s, 0, Math.PI * 2);
            ctx.arc(cx - 15 * s, cy + 5 * s, 15 * s, 0, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
        });

        // 3. Draw Deep Mountain Ranges (Parallax Layer 2: 0.05 speed)
        ctx.fillStyle = '#471b50'; // indigo/violet mountain silhouettes
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let sx = 0; sx <= w; sx += 15) {
            const worldX = sx + this.cameraX * 0.05;
            const my = h * 0.52 + Math.sin(worldX * 0.001) * 60 + Math.sin(worldX * 0.0035) * 15;
            ctx.lineTo(sx, my);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // 4. Draw Ancient Temple Silhouettes (Parallax Layer 3: 0.12 speed)
        const templeSpacing = 1600;
        const firstTempleIndex = Math.floor((this.cameraX * 0.12 - 300) / templeSpacing);
        const lastTempleIndex = Math.ceil((this.cameraX * 0.12 + w + 300) / templeSpacing);
        for (let i = firstTempleIndex; i <= lastTempleIndex; i++) {
            const tx = i * templeSpacing - this.cameraX * 0.12 + 600;
            const ty = h * 0.54;
            this.drawTemple(ctx, tx, ty, 0.85);
        }

        // 5. Draw Desert Dunes (Parallax Layer 4: 0.22 speed)
        ctx.fillStyle = '#b45309'; // Warm golden-amber dunes
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let sx = 0; sx <= w; sx += 10) {
            const worldX = sx + this.cameraX * 0.22;
            const dy = h * 0.58 + Math.sin(worldX * 0.0012) * 35 + Math.cos(worldX * 0.003) * 10;
            ctx.lineTo(sx, dy);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // 5b. Draw Ancient ruins nestled on the desert dunes (Parallax speed 0.22)
        const ruinsSpacing = 800;
        const startRuinsIdx = Math.floor((this.cameraX * 0.22 - 200) / ruinsSpacing);
        const endRuinsIdx = Math.ceil((this.cameraX * 0.22 + w + 200) / ruinsSpacing);
        for (let i = startRuinsIdx; i <= endRuinsIdx; i++) {
            const rx = i * ruinsSpacing - this.cameraX * 0.22 + 400;
            const worldXForY = rx + this.cameraX * 0.22;
            const ry = h * 0.58 + Math.sin(worldXForY * 0.0012) * 35 + Math.cos(worldXForY * 0.003) * 10;
            
            // Alternating ruins types: broken column, ancient gate, background rocks
            const ruinsType = Math.abs(i) % 3;
            if (ruinsType === 0) {
                this.drawBackgroundColumn(ctx, rx, ry, 0.65);
            } else if (ruinsType === 1) {
                this.drawAncientGate(ctx, rx, ry, 0.72);
            } else {
                this.drawBackgroundRocks(ctx, rx, ry, 0.55);
            }
        }

        // 6. Draw Foreground Desert Dunes with Highlighting (Parallax Layer 5: 0.35 speed)
        ctx.fillStyle = '#d97706'; // Rich warm gold
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let sx = 0; sx <= w; sx += 10) {
            const worldX = sx + this.cameraX * 0.35;
            const dy = h * 0.63 + Math.cos(worldX * 0.0015) * 45 + Math.sin(worldX * 0.004) * 12;
            ctx.lineTo(sx, dy);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Dune top gold gloss highlight
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let sx = 0; sx <= w; sx += 10) {
            const worldX = sx + this.cameraX * 0.35;
            const dy = h * 0.63 + Math.cos(worldX * 0.0015) * 45 + Math.sin(worldX * 0.004) * 12;
            if (sx === 0) ctx.moveTo(sx, dy);
            else ctx.lineTo(sx, dy);
        }
        ctx.stroke();

        // 7. --- Draw World Space elements (affected by camera coordinates with camera shake support) ---
        ctx.save();
        let shakeX = 0;
        let shakeY = 0;
        if (this.cameraShake > 0) {
            shakeX = (Math.random() - 0.5) * this.cameraShake;
            shakeY = (Math.random() - 0.5) * this.cameraShake;
        }
        ctx.translate(-this.cameraX + shakeX, -this.cameraY + shakeY);

        // 7a. Draw Palm Trees along the path
        this.palmTrees.forEach(t => {
            if (t.x > this.cameraX - 100 && t.x < this.cameraX + w + 100) {
                this.drawPalmTree(ctx, t.x, this.mainGroundY, t.scale);
            }
        });

        // 7b. Draw Custom Spark/Landing particles
        this.particles.forEach(p => {
            if (p.customPhysics) {
                ctx.save();
                ctx.fillStyle = p.color || '#10b981';
                ctx.globalAlpha = p.life;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        });

        // 7c. Draw Floating Platforms
        this.platforms.forEach(p => {
            if (p.x + p.width > this.cameraX - 100 && p.x < this.cameraX + w + 100) {
                // Main geometric plate
                ctx.fillStyle = 'rgba(30, 27, 75, 0.85)'; // Deep violet transparent plate
                ctx.fillRect(p.x, p.y, p.width, p.height);

                // Thin neon boundary
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(p.x, p.y, p.width, p.height);

                // Glowing landing surface
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + p.width, p.y);
                ctx.stroke();

                // Amber circuit node detailing
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(p.x + 8, p.y + p.height / 2, 2.5, 0, Math.PI * 2);
                ctx.arc(p.x + p.width - 8, p.y + p.height / 2, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // 7c-2. Draw Active Obstacles
        this.obstacles.forEach(o => {
            if (o.x + o.width > this.cameraX - 100 && o.x < this.cameraX + w + 100) {
                o.render(ctx);
            }
        });

        // 7c-3. Draw Checkpoint Gates
        this.checkpoints.forEach(cp => {
            if (cp.x + cp.width > this.cameraX - 100 && cp.x < this.cameraX + w + 100) {
                this.drawCheckpointGate(ctx, cp);
            }
        });

        // 7d. Draw Player
        if (this.player) {
            this.player.render(ctx);
        }

        // 7e. Draw Guardian AI
        if (this.guardian) {
            this.guardian.render(ctx);
        }

        ctx.restore();

        // 8. Draw Endless Scrolling Ground Floor Path (Gapless and seamless)
        ctx.fillStyle = '#7c2d12'; // Rich clay terracotta sand ground
        ctx.fillRect(0, this.mainGroundY, w, h - this.mainGroundY);

        // Endless path gold neon top border line
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, this.mainGroundY);
        ctx.lineTo(w, this.mainGroundY);
        ctx.stroke();

        // Infinite perspective ground lines scrolling 1:1 with camera speed
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.lineWidth = 2;
        const step = 80;
        const groundScroll = - (this.cameraX % step);
        for (let gx = groundScroll; gx < w + step; gx += step) {
            ctx.beginPath();
            ctx.moveTo(gx, this.mainGroundY + 4);
            ctx.lineTo(gx - 25, h);
            ctx.stroke();
        }

        // 9a. Draw Lives panel at top left (Three hearts with label 'الحياة')
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'rgba(245, 158, 11, 0.25)';

        // Frosted card background for Lives
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
        ctx.lineWidth = 2;
        this.drawRoundedRect(ctx, 24, 24, 175, 48, 10);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Text & hearts inside lives panel
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'right';
        ctx.font = 'bold 16px "Inter", "Arial", sans-serif';
        ctx.fillText(`الحياة:`, 185, 54);

        // Draw Health/Life Hearts in the top-left panel, side by side with the label
        const startHeartX = 120;
        const heartY = 46;
        for (let i = 0; i < 3; i++) {
            if (i < this.lives) {
                this.drawHeart(ctx, startHeartX - i * 22, heartY, 11);
            } else {
                this.drawEmptyHeart(ctx, startHeartX - i * 22, heartY, 11);
            }
        }
        ctx.restore();

        // 9b. Draw Points & Distance panel at top right
        const hudW = 200;
        const hudH = 75;
        const hudX = w - hudW - 24;
        const hudY = 24;

        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'rgba(245, 158, 11, 0.25)';

        // Frosted card background for Points & Distance
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
        ctx.lineWidth = 2;
        this.drawRoundedRect(ctx, hudX, hudY, hudW, hudH, 10);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Text inside Points & Distance panel
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'right';
        ctx.font = 'bold 15px "Inter", "Arial", sans-serif';
        ctx.fillText(`النقاط: ${this.points}`, hudX + hudW - 16, hudY + 30);
        ctx.fillText(`المسافة: ${this.distance} م`, hudX + hudW - 16, hudY + 56);
        ctx.restore();

        // 10. Display Custom Arabic Control Tips in page footer
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.textAlign = 'center';
        ctx.font = 'bold 13px "Inter", "Arial", sans-serif';
        ctx.fillText(`التحكم: A / D أو الأسهم للتحرك  |  زر المسافة للقفز`, w / 2, h - 25);

        // 11. Render Arabic Feedback Banner
        if (this.feedbackTimer > 0 && this.feedbackMessage) {
            ctx.save();
            
            const bannerW = 420;
            const bannerH = 75;
            const bannerX = (w - bannerW) / 2;
            const bannerY = 90; // Just below the top panels
            
            // Frosted backdrop with glowing border based on type
            ctx.shadowBlur = 15;
            ctx.shadowColor = this.feedbackType === 'success' ? '#10b981' : '#ef4444';
            
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = this.feedbackType === 'success' ? '#10b981' : '#ef4444';
            ctx.lineWidth = 2.5;
            
            this.drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 8);
            ctx.fill();
            ctx.stroke();
            
            // Text settings
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.font = 'bold 18px "Inter", "Arial", sans-serif';
            ctx.shadowBlur = 6;
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            
            // Split by newline and render lines
            const lines = this.feedbackMessage.split('\n');
            if (lines.length > 1) {
                ctx.fillText(lines[0], w / 2, bannerY + 30);
                ctx.fillText(lines[1], w / 2, bannerY + 54);
            } else {
                ctx.fillText(this.feedbackMessage, w / 2, bannerY + 44);
            }
            
            ctx.restore();
        }
    }

    /**
     * Renders a highly detailed, glowing Arabic checkpoint archway on the path
     */
    drawCheckpointGate(ctx, cp) {
        const x = cp.x - this.cameraX;
        const y = cp.y - this.cameraY;
        const w = cp.width;
        const h = cp.height;

        ctx.save();

        // 1. Draw glowing background field inside the portal if not triggered yet
        if (!cp.triggered) {
            const portalGrad = ctx.createLinearGradient(x, y, x, y + h);
            portalGrad.addColorStop(0, 'rgba(245, 158, 11, 0.15)'); // Golden glowing mist
            portalGrad.addColorStop(1, 'rgba(15, 23, 42, 0.02)');
            ctx.fillStyle = portalGrad;
            
            ctx.beginPath();
            ctx.moveTo(x + 10, y + h);
            ctx.lineTo(x + 10, y + 50);
            ctx.arcTo(x + w / 2, y + 10, x + w - 10, y + 50, w / 2 - 10);
            ctx.lineTo(x + w - 10, y + h);
            ctx.closePath();
            ctx.fill();

            // Draw scanning lines/waves inside active portal
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
            ctx.lineWidth = 1.5;
            const waveY = y + 50 + (Math.sin(this.simulatedTime * 4) * 45 + 45);
            ctx.beginPath();
            ctx.moveTo(x + 12, waveY);
            ctx.lineTo(x + w - 12, waveY);
            ctx.stroke();
        }

        // 2. Draw majestic structural columns (Left and Right)
        const colW = 16;
        ctx.fillStyle = '#1e1b4b'; // Deep twilight violet
        ctx.strokeStyle = '#fbbf24'; // Golden outline
        ctx.lineWidth = 2;

        // Left Column
        ctx.fillRect(x, y + 35, colW, h - 35);
        ctx.strokeRect(x, y + 35, colW, h - 35);

        // Right Column
        ctx.fillRect(x + w - colW, y + 35, colW, h - 35);
        ctx.strokeRect(x + w - colW, y + 35, colW, h - 35);

        // Decorative column bases
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(x - 4, y + h - 12, colW + 8, 12);
        ctx.strokeRect(x - 4, y + h - 12, colW + 8, 12);
        ctx.fillRect(x + w - colW - 4, y + h - 12, colW + 8, 12);
        ctx.strokeRect(x + w - colW - 4, y + h - 12, colW + 8, 12);

        // Decorative column caps
        ctx.fillRect(x - 2, y + 30, colW + 4, 10);
        ctx.strokeRect(x - 2, y + 30, colW + 4, 10);
        ctx.fillRect(x + w - colW - 2, y + 30, colW + 4, 10);
        ctx.strokeRect(x + w - colW - 2, y + 30, colW + 4, 10);

        // 3. Draw Arabic Pointed Arch spanning the columns
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.moveTo(x - 2, y + 35);
        ctx.quadraticCurveTo(x + w / 4, y + 15, x + w / 2, y - 5);
        ctx.quadraticCurveTo(x + 3 * w / 4, y + 15, x + w + 2, y + 35);
        ctx.lineTo(x + w - colW, y + 30);
        ctx.quadraticCurveTo(x + 3 * w / 4, y + 5, x + w / 2, y - 18);
        ctx.quadraticCurveTo(x + w / 4, y + 5, x + colW, y + 30);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 4. Glowing dome / crescent spire at the pointed top
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y - 18);
        ctx.lineTo(x + w / 2, y - 35);
        ctx.stroke();

        // Little crescent moon
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(x + w / 2 + 4, y - 40, 5, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(x + w / 2 + 1, y - 40, 4, Math.PI * 1.5, Math.PI * 0.5, true);
        ctx.closePath();
        ctx.fill();

        // 5. Draw Arabic Text Above: "بوابة القواعد" (Grammar Gate)
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = 'bold 12px "Inter", sans-serif';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#f59e0b';
        ctx.fillText("بوابة القواعد", x + w / 2, y - 48);

        ctx.restore();
    }

    /**
     * Helper to draw a beautiful Arabic temple silhouette
     */
    drawTemple(ctx, rx, ry, scale = 1.0) {
        ctx.fillStyle = '#2e1065'; // Majestic purple-black silhouette

        // Main Dome
        ctx.beginPath();
        ctx.arc(rx, ry, 45 * scale, Math.PI, 0);
        ctx.lineTo(rx + 45 * scale, ry);
        ctx.lineTo(rx - 45 * scale, ry);
        ctx.closePath();
        ctx.fill();

        // Draw decorative Arabic golden patterns on the dome
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.arc(rx, ry, 45 * scale, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        // Cross-hatching pattern lines representing traditional Islamic geometry/tiling
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.2)';
        ctx.lineWidth = 1 * scale;
        ctx.beginPath();
        for (let angle = Math.PI; angle <= Math.PI * 2; angle += Math.PI / 10) {
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + Math.cos(angle) * 45 * scale, ry + Math.sin(angle) * 45 * scale);
        }
        ctx.stroke();

        // Dome crescent spire
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry - 52 * scale, 4 * scale, 0, Math.PI * 1.5);
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(rx - 1.5 * scale, ry - 60 * scale, 3 * scale, 15 * scale);

        // Left Minaret Tower
        const minX1 = rx - 90 * scale;
        ctx.fillStyle = '#2e1065';
        ctx.fillRect(minX1 - 10 * scale, ry - 80 * scale, 20 * scale, 80 * scale);
        // conical roof
        ctx.beginPath();
        ctx.moveTo(minX1 - 12 * scale, ry - 80 * scale);
        ctx.lineTo(minX1, ry - 110 * scale);
        ctx.lineTo(minX1 + 12 * scale, ry - 80 * scale);
        ctx.closePath();
        ctx.fill();

        // Right Minaret Tower
        const minX2 = rx + 90 * scale;
        ctx.fillRect(minX2 - 10 * scale, ry - 80 * scale, 20 * scale, 80 * scale);
        ctx.beginPath();
        ctx.moveTo(minX2 - 12 * scale, ry - 80 * scale);
        ctx.lineTo(minX2, ry - 110 * scale);
        ctx.lineTo(minX2 + 12 * scale, ry - 80 * scale);
        ctx.closePath();
        ctx.fill();

        // Main architectural base block
        ctx.fillStyle = '#2e1065';
        ctx.fillRect(rx - 65 * scale, ry, 130 * scale, 40 * scale);

        // Intersecting diamond arabesque patterns on the base block
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
        ctx.lineWidth = 1 * scale;
        ctx.beginPath();
        const bx = rx - 65 * scale;
        const bw = 130 * scale;
        const bh = 40 * scale;
        for (let offset = 0; offset < bw; offset += 20 * scale) {
            ctx.moveTo(bx + offset, ry);
            ctx.lineTo(bx + offset + 20 * scale, ry + bh);
            ctx.moveTo(bx + offset + 20 * scale, ry);
            ctx.lineTo(bx + offset, ry + bh);
        }
        ctx.stroke();

        // Elegant arched entrance door
        ctx.fillStyle = '#b45309'; // Warm amber glow interior
        ctx.beginPath();
        ctx.arc(rx, ry + 40 * scale, 15 * scale, Math.PI, 0);
        ctx.lineTo(rx + 15 * scale, ry + 40 * scale);
        ctx.lineTo(rx - 15 * scale, ry + 40 * scale);
        ctx.closePath();
        ctx.fill();
    }

    /**
     * Helper to draw an ancient broken column silhouette in the background
     */
    drawBackgroundColumn(ctx, cx, cy, scale = 1.0) {
        ctx.fillStyle = '#1e1b4b'; // Deep dark violet/indigo silhouette
        const cw = 18 * scale;
        const ch = 75 * scale;
        
        // Base block
        ctx.fillRect(cx - cw * 0.7, cy - 8 * scale, cw * 1.4, 8 * scale);
        // Column main body
        ctx.fillRect(cx - cw/2, cy - ch, cw, ch - 8 * scale);
        
        // Broken jagged top of column
        ctx.fillStyle = '#38bdf8'; // sky background color to trim the top
        ctx.beginPath();
        ctx.moveTo(cx - cw/2 - 2, cy - ch);
        ctx.lineTo(cx, cy - ch + 12 * scale);
        ctx.lineTo(cx + cw/2 + 2, cy - ch - 4 * scale);
        ctx.lineTo(cx + cw/2 + 2, cy - ch - 15 * scale);
        ctx.lineTo(cx - cw/2 - 2, cy - ch - 15 * scale);
        ctx.closePath();
        ctx.fill();
        
        // Highlight cracks on column representing ruined state
        ctx.strokeStyle = '#d97706'; // thin amber/gold line
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - cw/4, cy - ch * 0.7);
        ctx.lineTo(cx + cw/4, cy - ch * 0.6);
        ctx.lineTo(cx - cw * 0.3, cy - ch * 0.4);
        ctx.stroke();
    }

    /**
     * Helper to draw an ancient portal gate/arch silhouette in the background
     */
    drawAncientGate(ctx, gx, gy, scale = 1.0) {
        ctx.fillStyle = '#1e1b4b'; // Deep shadow silhouette
        
        const w = 90 * scale;
        const h = 110 * scale;
        
        // Left column
        ctx.fillRect(gx - w/2, gy - h, 14 * scale, h);
        // Right column
        ctx.fillRect(gx + w/2 - 14 * scale, gy - h, 14 * scale, h);
        
        // Top arch block connecting them
        ctx.fillRect(gx - w/2, gy - h - 12 * scale, w, 12 * scale);
        
        // Draw the iconic Arabic horseshoe / keyhole arch inside
        ctx.fillStyle = 'rgba(217, 119, 6, 0.15)'; // warm glowing inside archway
        ctx.beginPath();
        ctx.arc(gx, gy - h + 15 * scale, 30 * scale, Math.PI, 0);
        ctx.lineTo(gx + 30 * scale, gy);
        ctx.lineTo(gx - 30 * scale, gy);
        ctx.closePath();
        ctx.fill();
        
        // Arch outline
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.arc(gx, gy - h + 15 * scale, 30 * scale, Math.PI, 0);
        ctx.stroke();
    }

    /**
     * Helper to draw background desert rocks silhouettes
     */
    drawBackgroundRocks(ctx, bx, by, scale = 1.0) {
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.moveTo(bx - 30 * scale, by);
        ctx.lineTo(bx - 20 * scale, by - 15 * scale);
        ctx.lineTo(bx, by - 32 * scale);
        ctx.lineTo(bx + 18 * scale, by - 18 * scale);
        ctx.lineTo(bx + 35 * scale, by);
        ctx.closePath();
        ctx.fill();
    }

    /**
     * Helper to draw a palm tree
     */
    drawPalmTree(ctx, tx, ty, scale = 1.0) {
        ctx.save();

        // Styled Curved trunk
        ctx.strokeStyle = '#451a03'; // Deep warm trunk brown
        ctx.lineWidth = 6 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx - 15 * scale, ty - 40 * scale, tx - 5 * scale, ty - 85 * scale);
        ctx.stroke();

        // Green leaves drooping naturally
        const lx = tx - 5 * scale;
        const ly = ty - 85 * scale;
        ctx.strokeStyle = '#064e3b'; // Forest emerald green
        ctx.lineWidth = 4 * scale;

        const leafAngles = [-0.1, -0.4, -0.8, -1.2, -1.9, -2.3, -2.7, -3.0];
        leafAngles.forEach(angle => {
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            const cx = lx + Math.cos(angle) * 30 * scale;
            const cy = ly + Math.sin(angle) * 30 * scale;
            const ex = lx + Math.cos(angle) * 45 * scale;
            const ey = ly + Math.sin(angle) * 45 * scale + 10 * scale; // droop fall
            ctx.quadraticCurveTo(cx, cy, ex, ey);
            ctx.stroke();
        });

        ctx.restore();
    }

    /**
     * Helper to draw a rounded rectangle
     */
    drawRoundedRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    /**
     * Helper to draw a glowing vector heart
     */
    drawHeart(ctx, hx, hy, size) {
        ctx.save();
        ctx.fillStyle = '#ef4444'; // Glowing rose-500 red
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.bezierCurveTo(hx - size / 2, hy - size / 2, hx - size, hy + size / 3, hx, hy + size);
        ctx.bezierCurveTo(hx + size, hy + size / 3, hx + size / 2, hy - size / 2, hx, hy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    /**
     * Helper to draw an empty vector heart (lost life indicator)
     */
    drawEmptyHeart(ctx, hx, hy, size) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)'; // Transparent faded rose outline
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.bezierCurveTo(hx - size / 2, hy - size / 2, hx - size, hy + size / 3, hx, hy + size);
        ctx.bezierCurveTo(hx + size, hy + size / 3, hx + size / 2, hy - size / 2, hx, hy);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Triggered when the player answers a quiz question correctly.
     * Slows down the guardian and gives the player a brief speed boost.
     */
    onQuizAnswerCorrect() {
        if (this.guardian) {
            this.guardian.slowDown();
        }
        
        // Give player a speed boost
        if (this.player) {
            this.player.autoSpeed = 430; // Boost speed!
            this.playerSpeedBoostTimer = 2.5; // for 2.5s
            
            // Spawn emerald visual sparks around the player to show the boost is active
            const cx = this.player.x + this.player.width / 2;
            const cy = this.player.y + this.player.height / 2;
            for (let i = 0; i < 20; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = Math.random() * 150 + 60;
                this.particles.push({
                    x: cx,
                    y: cy,
                    size: Math.random() * 3.5 + 1.5,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    speed: 0,
                    customPhysics: true,
                    life: 0.8,
                    decay: Math.random() * 1.5 + 1.0,
                    color: '#34d399' // glowing emerald sparks
                });
            }
        }

        // Display success banner
        this.feedbackMessage = "أحسنت!\nواصل التقدم.";
        this.feedbackType = "success";
        this.feedbackTimer = 3.0; // Show for 3 seconds
    }

    /**
     * Triggered when the player answers a quiz question incorrectly or runs out of time.
     * Guardian speeds up, screen shakes, and player loses one heart.
     */
    onQuizAnswerWrong() {
        if (this.guardian) {
            this.guardian.speedUp();
        }

        // Shake screen
        this.cameraShake = 18;

        // Display warning banner
        this.feedbackMessage = "إجابة خاطئة!\nالحارس يقترب!";
        this.feedbackType = "error";
        this.feedbackTimer = 3.0; // Show for 3 seconds
    }

    /**
     * Synthesizes an ominous chase beat that gets more intense/louder as the guardian gets closer
     */
    playOminousBeat(distance) {
        if (this.uiManager && this.uiManager.soundMuted) return;
        try {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtxClass) return;
            const ctx = new AudioCtxClass();
            
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            // Low bass pulse
            osc.type = 'triangle';
            
            // Frequency gets slightly higher and more urgent if closer
            const freq = distance < 180 ? 65 : 48; // G1 or G0 approx
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            
            // Gain (volume) is louder as guardian gets closer
            const volume = Math.max(0.08, Math.min(0.32, 1.0 - (distance / 450))) * 0.5;
            gain.gain.setValueAtTime(volume, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.start();
            osc.stop(ctx.currentTime + 0.22);
        } catch (e) {}
    }
}
