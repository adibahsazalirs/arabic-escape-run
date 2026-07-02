/**
 * Guardian.js
 * Implements the Ancient Temple Guardian AI.
 * Represents a giant animated stone golem with glowing runes, fiery eyes, and multiple animations:
 * - Idle: breathing bob, pulsing runes
 * - Run: heavy stomps, swinging stone fists, emitting dust clouds
 * - Angry: roaring tilt, shaking torso, flaring red eye cracks
 * - Attack: lunging forward with massive stone fist punches, triggering camera shakes
 * 
 * Tracks the player, gets faster as distance increases, slows down on correct answers,
 * and speeds up on wrong answers.
 */
export default class Guardian {
    /**
     * @param {Game} gameReference - Reference to the core Game instance
     */
    constructor(gameReference) {
        this.game = gameReference;

        // Visual dimensions (larger than player to be imposing and scary!)
        this.width = 68;
        this.height = 98;

        // Absolute positioning and movement
        this.x = -150; // Starts behind the camera
        this.y = 350;  // Dynamically aligned with the ground

        this.vx = 0;
        this.state = 'run'; // 'idle' | 'run' | 'angry' | 'attack'
        
        // Base chase properties
        this.baseSpeed = 200;       // Pixels per second
        this.currentSpeed = 200;
        this.targetSpeed = 200;
        
        // Animation variables
        this.animationTime = 0;
        this.angryTimer = 0;
        this.attackTimer = 0;
        this.stepTimer = 0; // For footsteps audio and sand dust puffs

        // Sound configuration helpers (ready for real assets, procedurally synthesized otherwise)
        this.audioContext = null;
    }

    /**
     * Resets the Guardian to its starting position far behind the player
     */
    reset() {
        if (this.game.player) {
            this.x = this.game.player.x - 420; // 420px behind player
            this.y = this.game.player.y + (this.game.player.height - this.height);
        } else {
            this.x = -150;
            this.y = 350;
        }
        this.vx = 0;
        this.state = 'run';
        this.baseSpeed = 200;
        this.currentSpeed = 200;
        this.targetSpeed = 200;
        this.animationTime = 0;
        this.angryTimer = 0;
        this.attackTimer = 0;
        this.stepTimer = 0;
    }

    /**
     * Set speed and animation state after a correct answer (Guardian slows down)
     */
    slowDown() {
        this.targetSpeed = Math.max(120, this.baseSpeed * 0.55); // Cut speed dramatically
        this.angryTimer = 0;
        this.attackTimer = 0;
        
        // Push guardian back slightly to give the player breathing room
        this.x = Math.max(this.game.cameraX - 100, this.x - 140);
        
        // Return to standard run state
        this.state = 'run';

        // Play roar indicating dismay/slowing down (different tone)
        this.playRoar(110); // low pitch rumble
    }

    /**
     * Set speed and animation state after a wrong answer (Guardian charges forward angry)
     */
    speedUp() {
        this.state = 'angry';
        this.angryTimer = 2.5; // Stay angry for 2.5 seconds
        this.targetSpeed = this.baseSpeed * 1.55; // Charge forward quickly!

        // Instantly move the guardian closer
        this.x += 120;

        // Play loud terrifying roar
        this.playRoar(260); // High pitch angry roar
        
        // Cause immediate screen shake
        this.game.cameraShake = 18;
    }

    /**
     * Logic update step
     * @param {number} dt - delta time in seconds
     */
    update(dt) {
        this.animationTime += dt;

        if (this.game.isPaused) return;

        // 1. Difficulty: Increase base speed gradually based on distance traveled
        // For every 500 meters, speed up by 15 pixels/s
        const distanceKm = (this.game.distance || 0) / 1000;
        this.baseSpeed = 200 + (distanceKm * 35);

        // 2. State & Speed transition
        if (this.angryTimer > 0) {
            this.angryTimer -= dt;
            if (this.angryTimer <= 0 && this.state === 'angry') {
                this.state = 'run';
            }
        }

        if (this.attackTimer > 0) {
            this.attackTimer -= dt;
            if (this.attackTimer <= 0 && this.state === 'attack') {
                this.state = 'run';
            }
        }

        // Handle proximity logic: if very close, switch to attack animation
        const distanceToPlayer = this.game.player ? (this.game.player.x - (this.x + this.width)) : 1000;
        if (distanceToPlayer < 75 && this.state !== 'angry' && this.attackTimer <= 0) {
            this.state = 'attack';
            this.attackTimer = 1.0;
            this.game.cameraShake = Math.max(this.game.cameraShake, 10);
            this.playAttackChopSound();
        }

        // Interpolate current speed to target speed
        const speedInterpRate = this.state === 'angry' ? 5 : 2;
        this.currentSpeed += (this.targetSpeed - this.currentSpeed) * speedInterpRate * dt;

        // Automatically recover speed to baseline baseSpeed if no recent events override it
        if (this.state === 'run') {
            this.targetSpeed = this.baseSpeed;
        }

        // 3. Move Guardian forward
        this.vx = this.currentSpeed;
        this.x += this.vx * dt;

        // Ensure the guardian is locked to the floor/ground level
        this.y = this.game.mainGroundY - this.height;

        // 4. Heavy Footsteps dust particles & audio triggers
        if (this.state === 'run' || this.state === 'angry') {
            const cycleRate = this.state === 'angry' ? 0.22 : 0.35;
            this.stepTimer += dt;
            if (this.stepTimer >= cycleRate) {
                this.stepTimer = 0;
                this.spawnRunningDust();
                this.playFootstepSound();
            }
        }

        // 5. Game Over condition: Guardian catches player
        if (this.game.player && (this.x + this.width - 15) >= this.game.player.x) {
            this.game.triggerGameOver();
        }
    }

    /**
     * Spawn beautiful desert sand/dust particles behind the guardian's heavy steps
     */
    spawnRunningDust() {
        if (!this.game || !this.game.particles) return;
        const footX = this.x + this.width / 2;
        const footY = this.y + this.height - 4;

        // Emit sand cloud particles
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI + (Math.random() * 0.4 - 0.2); // Flinging backwards and up
            const speed = Math.random() * 110 + 50;
            this.game.particles.push({
                x: footX + (Math.random() * 16 - 8),
                y: footY,
                size: Math.random() * 6 + 3,
                vx: Math.cos(angle) * speed - (this.vx * 0.2), // backward velocity relative to ground
                vy: Math.sin(angle) * speed - 20,
                speed: 0,
                customPhysics: true,
                life: 0.9,
                decay: Math.random() * 2.0 + 1.2,
                color: Math.random() > 0.5 ? '#eab308' : '#d97706' // warm sand/amber puffs
            });
        }
    }

    /**
     * Vector draw/rendering of the imposing Temple Guardian Golem
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    render(ctx) {
        const x = this.x;
        const y = this.y;
        const w = this.width;
        const h = this.height;

        ctx.save();

        // Glow effects on the ancient runes
        ctx.shadowBlur = 15;
        const runeGlowColor = this.state === 'angry' ? '#ef4444' : (this.state === 'attack' ? '#f97316' : '#fbbf24');
        ctx.shadowColor = runeGlowColor;

        const cx = x + w / 2;
        const cy = y + h / 2;

        // Animation Bobbing & Stances
        let bobY = 0;
        let headTilt = 0;
        let armOffsetLeft = 0;
        let armOffsetRight = 0;
        let legCycle = 0;

        if (this.state === 'idle') {
            bobY = Math.sin(this.animationTime * 3) * 3;
            armOffsetLeft = Math.cos(this.animationTime * 3) * 4;
            armOffsetRight = -Math.cos(this.animationTime * 3) * 4;
        } else if (this.state === 'run') {
            bobY = Math.abs(Math.sin(this.animationTime * 10)) * -5; // Thumping bounce
            headTilt = Math.sin(this.animationTime * 10) * 0.05;
            legCycle = this.animationTime * 10;
            armOffsetLeft = Math.sin(this.animationTime * 10) * 14;
            armOffsetRight = -Math.sin(this.animationTime * 10) * 14;
        } else if (this.state === 'angry') {
            bobY = Math.sin(this.animationTime * 28) * 3; // Furious shaking
            headTilt = -0.15 + Math.sin(this.animationTime * 25) * 0.04; // Head thrown back
            armOffsetLeft = -12;
            armOffsetRight = -12;
        } else if (this.state === 'attack') {
            bobY = -2;
            headTilt = 0.1; // Head forward lunging
            armOffsetLeft = 24 * Math.sin(this.animationTime * 8); // Rapid punching forward
            armOffsetRight = -15;
        }

        // Draw Shadow on Ground
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(cx, y + h, w * 0.6, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Translate the golem drawing base
        ctx.translate(0, bobY);

        // A. DRAW LEGS (Thick ancient columns of stone)
        ctx.fillStyle = '#334155'; // Dark slate granite stone
        ctx.strokeStyle = '#f59e0b'; // Gold border accents
        ctx.lineWidth = 2.5;

        const hipY = y + h - 35;
        const legW = 18;

        if (this.state === 'run' || this.state === 'angry') {
            // Animated walking/stomping legs
            const leftLegYOffset = Math.sin(legCycle) * 10;
            const rightLegYOffset = -Math.sin(legCycle) * 10;

            // Left Leg
            ctx.fillRect(cx - 24, hipY, legW, 35 + leftLegYOffset);
            ctx.strokeRect(cx - 24, hipY, legW, 35 + leftLegYOffset);
            // Left Foot cap
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(cx - 28, hipY + 30 + leftLegYOffset, legW + 6, 6);
            ctx.strokeRect(cx - 28, hipY + 30 + leftLegYOffset, legW + 6, 6);

            // Right Leg
            ctx.fillStyle = '#334155';
            ctx.fillRect(cx + 6, hipY, legW, 35 + rightLegYOffset);
            ctx.strokeRect(cx + 6, hipY, legW, 35 + rightLegYOffset);
            // Right Foot cap
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(cx + 2, hipY + 30 + rightLegYOffset, legW + 6, 6);
            ctx.strokeRect(cx + 2, hipY + 30 + rightLegYOffset, legW + 6, 6);
        } else {
            // Standing Legs (Idle / Attack)
            ctx.fillRect(cx - 24, hipY, legW, 35);
            ctx.strokeRect(cx - 24, hipY, legW, 35);
            ctx.fillRect(cx + 6, hipY, legW, 35);
            ctx.strokeRect(cx + 6, hipY, legW, 35);

            // Foot caps
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(cx - 28, hipY + 30, legW + 6, 6);
            ctx.strokeRect(cx - 28, hipY + 30, legW + 6, 6);
            ctx.fillRect(cx + 2, hipY + 30, legW + 6, 6);
            ctx.strokeRect(cx + 2, hipY + 30, legW + 6, 6);
        }

        // B. DRAW TORSO (Imposing Shield-like Obsidian Plate)
        ctx.fillStyle = '#1e293b'; // Obsidian grey
        ctx.strokeStyle = '#f59e0b'; // Ancient gold binding
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(cx, y + 15);        // Neck top
        ctx.lineTo(cx + w / 2, y + 25); // Right upper shoulder
        ctx.lineTo(cx + w / 2 - 8, y + h - 30); // Right lower waist
        ctx.lineTo(cx - w / 2 + 8, y + h - 30); // Left lower waist
        ctx.lineTo(cx - w / 2, y + 25); // Left upper shoulder
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Ancient Runes engraved on the Torso chest
        ctx.strokeStyle = runeGlowColor;
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 10;
        ctx.shadowColor = runeGlowColor;

        // Left rune
        ctx.beginPath();
        ctx.moveTo(cx - 15, y + 35);
        ctx.lineTo(cx - 8, y + 50);
        ctx.lineTo(cx - 15, y + 65);
        ctx.stroke();

        // Right rune
        ctx.beginPath();
        ctx.moveTo(cx + 15, y + 35);
        ctx.lineTo(cx + 8, y + 50);
        ctx.lineTo(cx + 15, y + 65);
        ctx.stroke();

        // Center jewel rune
        ctx.fillStyle = runeGlowColor;
        ctx.beginPath();
        ctx.arc(cx, y + 50, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // C. DRAW MASSIVE ARMS (Heavy stone columns with large fists)
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;

        // Left Arm
        ctx.save();
        ctx.translate(cx - w / 2, y + 30);
        ctx.fillRect(-15, -5 + armOffsetLeft, 15, 38);
        ctx.strokeRect(-15, -5 + armOffsetLeft, 15, 38);
        // Left Heavy Fist
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-18, 28 + armOffsetLeft, 20, 14);
        ctx.strokeRect(-18, 28 + armOffsetLeft, 20, 14);
        ctx.restore();

        // Right Arm
        ctx.save();
        ctx.translate(cx + w / 2, y + 30);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, -5 + armOffsetRight, 15, 38);
        ctx.strokeRect(0, -5 + armOffsetRight, 15, 38);
        // Right Heavy Fist
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-2, 28 + armOffsetRight, 20, 14);
        ctx.strokeRect(-2, 28 + armOffsetRight, 20, 14);
        ctx.restore();

        // D. DRAW HEAD WITH ANCIENT TEMPLED CROWN
        ctx.save();
        ctx.translate(cx, y + 15);
        ctx.rotate(headTilt);

        // Core Stone Head Box
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-16, -26, 32, 26);
        ctx.strokeRect(-16, -26, 32, 26);

        // Glowing Monolithic Red/Orange Slit-Eyes
        ctx.fillStyle = runeGlowColor;
        ctx.shadowBlur = 12;
        ctx.shadowColor = runeGlowColor;
        
        if (this.state === 'angry') {
            // Angry flaring slanted eyes
            ctx.beginPath();
            ctx.moveTo(-12, -18);
            ctx.lineTo(-2, -13);
            ctx.lineTo(-11, -11);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(12, -18);
            ctx.lineTo(2, -13);
            ctx.lineTo(11, -11);
            ctx.closePath();
            ctx.fill();
        } else {
            // Standard rectangular slit glowing eyes
            ctx.fillRect(-11, -16, 8, 4);
            ctx.fillRect(3, -16, 8, 4);
        }

        // Temple dome-spire Crown on forehead
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-16, -26);
        ctx.lineTo(0, -42);
        ctx.lineTo(16, -26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Golden crown orb
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, -43, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.restore();
    }

    /**
     * Synthesizes deep roaring sounds procedurally using Web Audio API
     * @param {number} startFreq - Starting frequency of the roar rumble
     */
    playRoar(startFreq = 160) {
        if (this.game.uiManager && this.game.uiManager.soundMuted) return;
        try {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtxClass) return;
            const ctx = new AudioCtxClass();
            
            // Generate a combination of sawtooth and square oscillators for maximum growl
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const noise = ctx.createBiquadFilter();
            const gain = ctx.createGain();

            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(startFreq, ctx.currentTime);
            osc1.frequency.exponentialRampToValueAtTime(startFreq * 0.4, ctx.currentTime + 1.2);

            osc2.type = 'square';
            osc2.frequency.setValueAtTime(startFreq - 20, ctx.currentTime);
            osc2.frequency.exponentialRampToValueAtTime((startFreq - 20) * 0.3, ctx.currentTime + 1.2);

            noise.type = 'lowpass';
            noise.frequency.setValueAtTime(400, ctx.currentTime);

            gain.gain.setValueAtTime(0.28, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);

            osc1.connect(noise);
            osc2.connect(noise);
            noise.connect(gain);
            gain.connect(ctx.destination);

            osc1.start();
            osc2.start();
            
            osc1.stop(ctx.currentTime + 1.4);
            osc2.stop(ctx.currentTime + 1.4);
        } catch (e) {
            console.warn("Roar synth sound skipped:", e);
        }
    }

    /**
     * Synthesizes stomping sound for footsteps
     */
    playFootstepSound() {
        if (this.game.uiManager && this.game.uiManager.soundMuted) return;
        try {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtxClass) return;
            const ctx = new AudioCtxClass();
            
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const filter = ctx.createBiquadFilter();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(55, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(10, ctx.currentTime + 0.18);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(120, ctx.currentTime);

            gain.gain.setValueAtTime(0.22, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.18);
        } catch (e) {}
    }

    /**
     * Synthesizes heavy chopping attack sound
     */
    playAttackChopSound() {
        if (this.game.uiManager && this.game.uiManager.soundMuted) return;
        try {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtxClass) return;
            const ctx = new AudioCtxClass();
            
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(180, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.25);

            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.25);
        } catch (e) {}
    }
}
