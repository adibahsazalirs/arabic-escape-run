/**
 * Player.js
 * Implements the player controller, keyboard input, smooth physics (gravity,
 * velocity, acceleration, friction), ground/platform collisions, and 
 * procedural cybernetic animations for Idle, Run, and Jump states.
 */
export default class Player {
    /**
     * @param {Game} gameReference - Reference to the core Game instance
     */
    constructor(gameReference) {
        this.game = gameReference;

        // Dimension and physics boundaries
        this.width = 30;
        this.height = 54;

        // Position & Kinematics
        this.x = 200;
        this.y = 350;
        this.vx = 0;
        this.vy = 0;

        // Physics Constants (tuned for crisp, responsive platforming)
        this.autoSpeed = 260;      // Endless runner default forward speed
        this.maxSpeed = 380;       // Pixels per second
        this.acceleration = 1600;  // Pixels per second squared
        this.friction = 8.5;       // Drag coefficient (exponential decay)
        this.gravity = 1800;       // Downward force (px/s^2)
        this.jumpForce = -680;     // Upward impulse velocity
        
        // State variables
        this.isGrounded = false;
        this.state = 'idle';       // 'idle' | 'run' | 'jump'
        this.facing = 'right';     // 'left' | 'right'
        this.isInvincible = false;
        this.invincibleTimer = 0;
        this.hitTimer = 0;
        
        // Animation progression
        this.animationTime = 0;
        this.glowPulse = 0;

        // Input mapping
        this.keys = {
            left: false,
            right: false,
            jump: false
        };

        // Initialize Keyboard Event Listeners
        this.initInput();

        // Trail systems for aesthetic motion blur
        this.trail = [];
        this.maxTrailLength = 8;
    }

    /**
     * Set up keyboard listener bindings
     */
    initInput() {
        this.keydownHandler = (e) => {
            if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
                this.keys.left = true;
            }
            if (e.code === 'KeyD' || e.code === 'ArrowRight') {
                this.keys.right = true;
            }
            if (e.code === 'Space') {
                this.keys.jump = true;
                // Prevent browser spacebar scrolling
                e.preventDefault();
            }
        };

        this.keyupHandler = (e) => {
            if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
                this.keys.left = false;
            }
            if (e.code === 'KeyD' || e.code === 'ArrowRight') {
                this.keys.right = false;
            }
            if (e.code === 'Space') {
                this.keys.jump = false;
            }
        };

        window.addEventListener('keydown', this.keydownHandler);
        window.addEventListener('keyup', this.keyupHandler);
    }

    /**
     * Unbind key listeners when resetting or destroying
     */
    destroy() {
        window.removeEventListener('keydown', this.keydownHandler);
        window.removeEventListener('keyup', this.keyupHandler);
    }

    /**
     * Reset kinematics and status
     * @param {number} startX 
     * @param {number} startY 
     */
    reset(startX = 200, startY = 350) {
        this.x = startX;
        this.y = startY;
        this.vx = 0;
        this.vy = 0;
        this.isGrounded = false;
        this.state = 'idle';
        this.facing = 'right';
        this.isInvincible = false;
        this.invincibleTimer = 0;
        this.hitTimer = 0;
        this.animationTime = 0;
        this.trail = [];
        this.keys.left = false;
        this.keys.right = false;
        this.keys.jump = false;
    }

    /**
     * Logic update step
     * @param {number} dt - delta time in seconds
     * @param {Array} platforms - List of platform objects in the world
     * @param {number} mainGroundY - Y coordinate of the main floor line
     */
    update(dt, platforms, mainGroundY) {
        this.animationTime += dt;
        this.glowPulse = Math.sin(this.animationTime * 5) * 0.5 + 0.5;

        // Decrement hit and invincibility timers
        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= dt;
            if (this.invincibleTimer <= 0) {
                this.isInvincible = false;
            }
        }
        if (this.hitTimer > 0) {
            this.hitTimer -= dt;
        }

        // --- 1. Horizontal Movement (Smooth Acceleration & Friction) ---
        let moveDirection = 0;
        if (this.keys.left) {
            moveDirection -= 1;
            this.facing = 'left';
        }
        if (this.keys.right) {
            moveDirection += 1;
            this.facing = 'right';
        }

        // Endless runner forward auto speed (active during gameplay)
        const isGameRunning = this.game && this.game.sceneManager && this.game.sceneManager.currentScene === 'playing';
        const currentAutoSpeed = isGameRunning ? (this.autoSpeed || 260) : 0;

        if (currentAutoSpeed > 0 && moveDirection === 0) {
            this.facing = 'right';
        }

        if (moveDirection !== 0) {
            // Apply acceleration
            this.vx += moveDirection * this.acceleration * dt;
            // Cap at maximum speed
            if (Math.abs(this.vx) > this.maxSpeed) {
                this.vx = Math.sign(this.vx) * this.maxSpeed;
            }
            this.state = this.isGrounded ? 'run' : 'jump';
        } else {
            // Apply exponential friction decay when no keys are pressed
            this.vx *= Math.pow(0.1, dt * this.friction);
            // Snap to zero to prevent microscopic sliding
            if (Math.abs(this.vx) < 5) {
                this.vx = 0;
            }
            this.state = this.isGrounded ? (currentAutoSpeed > 0 ? 'run' : 'idle') : 'jump';
        }

        // --- 2. Vertical Movement & Gravity ---
        if (!this.isGrounded) {
            this.vy += this.gravity * dt;
            this.state = 'jump';
        }

        // --- 3. Jump Triggering ---
        if (this.keys.jump && this.isGrounded) {
            this.vy = this.jumpForce;
            this.isGrounded = false;
            this.state = 'jump';
            
            // Add aesthetic visual burst of particles at the feet on jump
            if (this.game && this.game.particles) {
                this.createLandingParticles(this.x + this.width / 2, this.y + this.height, 8);
            }
        }

        // Save previous position for collision response
        const prevX = this.x;
        const prevY = this.y;

        // Apply kinematics movement (incorporates endless automatic running)
        this.x += (currentAutoSpeed + this.vx) * dt;
        this.y += this.vy * dt;

        // --- 4. Collisions & Response ---
        this.isGrounded = false; // Reset grounded status to re-evaluate

        // 4a. Main Ground Collision
        if (this.y + this.height >= mainGroundY) {
            this.y = mainGroundY - this.height;
            this.vy = 0;
            this.isGrounded = true;
        }

        // 4b. Platform Collisions (AABB Response)
        if (platforms && platforms.length > 0) {
            platforms.forEach(platform => {
                if (this.checkCollision(this, platform)) {
                    // Check if we were previously above the platform (falling onto it)
                    const wasAbove = (prevY + this.height <= platform.y + 2); // small tolerance
                    const wasBelow = (prevY >= platform.y + platform.height - 2);
                    const wasLeft = (prevX + this.width <= platform.x + 2);
                    const wasRight = (prevX >= platform.x + platform.width - 2);

                    if (wasAbove && this.vy >= 0) {
                        // Land on top
                        this.y = platform.y - this.height;
                        this.vy = 0;
                        this.isGrounded = true;
                    } else if (wasBelow && this.vy < 0) {
                        // Bump head
                        this.y = platform.y + platform.height;
                        this.vy = 0;
                    } else if (wasLeft) {
                        // Hit left wall of platform
                        this.x = platform.x - this.width;
                        this.vx = 0;
                    } else if (wasRight) {
                        // Hit right wall of platform
                        this.x = platform.x + platform.width;
                        this.vx = 0;
                    }
                }
            });
        }

        // --- 5. Movement Trail System ---
        if (Math.abs(this.vx) > 50 || !this.isGrounded) {
            this.trail.push({ x: this.x, y: this.y, state: this.state, facing: this.facing, time: this.animationTime });
            if (this.trail.length > this.maxTrailLength) {
                this.trail.shift();
            }
        } else {
            if (this.trail.length > 0) {
                this.trail.shift();
            }
        }
    }

    /**
     * Bounding box intersection check
     */
    checkCollision(rect1, rect2) {
        return (
            rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y
        );
    }

    /**
     * Create beautiful aesthetic sparks on jump or landing
     */
    createLandingParticles(x, y, count) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI + Math.PI; // Upwards fan
            const speed = Math.random() * 120 + 60;
            this.game.particles.push({
                x: x + (Math.random() * 10 - 5),
                y: y,
                size: Math.random() * 3 + 1,
                // Add velocity vectors
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                speed: 0, // Disable background scrolling speed override
                customPhysics: true, // Tag to tell Game.js not to scroll it vertically
                life: 1.0,
                decay: Math.random() * 1.5 + 1.0,
                color: '#10b981' // emerald sparks
            });
        }
    }

    /**
     * Trigger collision response for hitting an obstacle
     */
    triggerHit() {
        this.isInvincible = true;
        this.invincibleTimer = 1.0; // 1 second temporary invincibility
        this.hitTimer = 0.5; // 0.5 seconds tilt/hit recoil animation

        // Play red/orange collision sparks at the center of player
        if (this.game && this.game.particles) {
            const cx = this.x + this.width / 2;
            const cy = this.y + this.height / 2;
            for (let i = 0; i < 15; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = Math.random() * 180 + 80;
                this.game.particles.push({
                    x: cx,
                    y: cy,
                    size: Math.random() * 4 + 1.5,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    speed: 0,
                    customPhysics: true,
                    life: 1.0,
                    decay: Math.random() * 2.0 + 1.5,
                    color: '#ef4444' // red sparks
                });
            }
        }
    }

    /**
     * Render the player on the Canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    render(ctx) {
        const x = this.x;
        const y = this.y;
        const w = this.width;
        const h = this.height;

        // --- 1. Draw Motion Trail (Ghost Shadows) ---
        this.trail.forEach((t, index) => {
            const alpha = (index + 1) / (this.trail.length + 1) * 0.22;
            ctx.save();
            ctx.globalAlpha = alpha;
            this.drawPlayerVector(ctx, t.x, t.y, t.state, t.facing, t.time, true);
            ctx.restore();
        });

        // --- 2. Draw Active Player Character ---
        if (this.isInvincible) {
            // Blink every 3-4 frames (~50ms) to create a visual invincibility state
            const blink = Math.floor(this.animationTime * 20) % 2 === 0;
            if (!blink) return;
        }
        this.drawPlayerVector(ctx, x, y, this.state, this.facing, this.animationTime, false);
    }

    /**
     * Procedural vector rendering of the runner
     */
    drawPlayerVector(ctx, x, y, state, facing, animTime, isGhost = false) {
        ctx.save();

        const cx = x + this.width / 2;
        const cy = y + this.height / 2;

        // Neon design aesthetics
        const primaryColor = isGhost ? '#047857' : '#10b981'; // emerald
        const secondaryColor = isGhost ? '#d97706' : '#fbbf24'; // amber
        const glowColor = '#34d399'; // emerald light

        ctx.shadowBlur = isGhost ? 0 : 12;
        ctx.shadowColor = primaryColor;

        // --- Body Bobbing & Tilt Calculation ---
        let bobY = 0;
        let tilt = 0;
        let legCycle = 0;
        let armCycle = 0;

        if (state === 'idle') {
            bobY = Math.sin(animTime * 4) * 2.2;
            tilt = 0;
        } else if (state === 'run') {
            bobY = Math.sin(animTime * 12) * 3;
            tilt = facing === 'right' ? 0.15 : -0.15; // Lean forward
            legCycle = animTime * 14; // Leg cycle frequency
            armCycle = animTime * 14;
        } else if (state === 'jump') {
            bobY = -2;
            tilt = facing === 'right' ? 0.08 : -0.08;
        }

        // Apply hit reaction shaking and backward flailing
        if (this.hitTimer > 0 && !isGhost) {
            tilt = -0.32 * Math.sin(this.hitTimer * Math.PI * 8); // Backwards flail tilt wobble
            bobY += Math.sin(this.hitTimer * Math.PI * 22) * 4;   // Sharp high frequency shaking
        }

        // Apply global character tilt
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.translate(-cx, -cy);

        // --- A. Draw Legs ---
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const hipX = cx;
        const hipY = y + 36;

        if (state === 'idle') {
            // Left Leg (standing)
            ctx.beginPath();
            ctx.moveTo(hipX - 5, hipY);
            ctx.lineTo(hipX - 7, y + 46 + bobY * 0.5);
            ctx.lineTo(hipX - 9, y + 54);
            ctx.stroke();

            // Right Leg (standing slightly relaxed)
            ctx.beginPath();
            ctx.moveTo(hipX + 5, hipY);
            ctx.lineTo(hipX + 8, y + 45 + bobY * 0.3);
            ctx.lineTo(hipX + 10, y + 54);
            ctx.stroke();
        } else if (state === 'run') {
            // Animated scissor-kick running legs
            const phaseLeft = legCycle;
            const phaseRight = legCycle + Math.PI;

            // Left Leg
            const lKneeX = hipX - 5 + Math.sin(phaseLeft) * 12;
            const lKneeY = hipY + 10 + Math.cos(phaseLeft) * 4;
            const lFootX = hipX - 6 + Math.sin(phaseLeft - 0.5) * 16;
            const lFootY = hipY + 18 + Math.max(0, Math.cos(phaseLeft - 0.5) * 6);
            ctx.beginPath();
            ctx.moveTo(hipX - 5, hipY);
            ctx.lineTo(lKneeX, lKneeY);
            ctx.lineTo(lFootX, Math.min(y + 54, lFootY));
            ctx.stroke();

            // Right Leg
            const rKneeX = hipX + 5 + Math.sin(phaseRight) * 12;
            const rKneeY = hipY + 10 + Math.cos(phaseRight) * 4;
            const rFootX = hipX + 6 + Math.sin(phaseRight - 0.5) * 16;
            const rFootY = hipY + 18 + Math.max(0, Math.cos(phaseRight - 0.5) * 6);
            ctx.beginPath();
            ctx.moveTo(hipX + 5, hipY);
            ctx.lineTo(rKneeX, rKneeY);
            ctx.lineTo(rFootX, Math.min(y + 54, rFootY));
            ctx.stroke();
        } else if (state === 'jump') {
            // Legs drawn tucked/dynamic for flight
            ctx.beginPath();
            ctx.moveTo(hipX - 5, hipY);
            ctx.lineTo(hipX - 10, hipY + 8);
            ctx.lineTo(hipX - 6, hipY + 14);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(hipX + 5, hipY);
            ctx.lineTo(hipX + 4, hipY + 10);
            ctx.lineTo(hipX + 9, hipY + 14);
            ctx.stroke();
        }

        // --- B. Torso (Glowing Polyhedron Armor) ---
        ctx.fillStyle = '#0f172a'; // slate-900 background
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(cx, y + 16 + bobY); // Top neck center
        ctx.lineTo(cx + 12, y + 22 + bobY); // Right shoulder
        ctx.lineTo(cx + 7, y + 36 + bobY);  // Right hip
        ctx.lineTo(cx - 7, y + 36 + bobY);  // Left hip
        ctx.lineTo(cx - 12, y + 22 + bobY); // Left shoulder
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner glowing core/heart
        if (!isGhost) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = secondaryColor;
            ctx.fillStyle = secondaryColor;
            ctx.beginPath();
            ctx.arc(cx, y + 26 + bobY, 3 + this.glowPulse * 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // --- C. Arms ---
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 3.5;
        const shoulderY = y + 21 + bobY;

        if (state === 'idle') {
            // Left Arm
            ctx.beginPath();
            ctx.moveTo(cx - 11, shoulderY);
            ctx.lineTo(cx - 15, shoulderY + 8 + bobY * 0.2);
            ctx.lineTo(cx - 12, shoulderY + 15);
            ctx.stroke();

            // Right Arm
            ctx.beginPath();
            ctx.moveTo(cx + 11, shoulderY);
            ctx.lineTo(cx + 15, shoulderY + 8 + bobY * 0.2);
            ctx.lineTo(cx + 12, shoulderY + 15);
            ctx.stroke();
        } else if (state === 'run') {
            const phaseLeft = armCycle + Math.PI;
            const phaseRight = armCycle;

            // Left Arm (swinging)
            const lElbowX = cx - 11 + Math.sin(phaseLeft) * 10;
            const lElbowY = shoulderY + 6 + Math.cos(phaseLeft) * 4;
            const lHandX = cx - 14 + Math.sin(phaseLeft) * 12;
            const lHandY = shoulderY + 12 + Math.cos(phaseLeft) * 2;
            ctx.beginPath();
            ctx.moveTo(cx - 11, shoulderY);
            ctx.lineTo(lElbowX, lElbowY);
            ctx.lineTo(lHandX, lHandY);
            ctx.stroke();

            // Right Arm (swinging opposite)
            const rElbowX = cx + 11 + Math.sin(phaseRight) * 10;
            const rElbowY = shoulderY + 6 + Math.cos(phaseRight) * 4;
            const rHandX = cx + 14 + Math.sin(phaseRight) * 12;
            const rHandY = shoulderY + 12 + Math.cos(phaseRight) * 2;
            ctx.beginPath();
            ctx.moveTo(cx + 11, shoulderY);
            ctx.lineTo(rElbowX, rElbowY);
            ctx.lineTo(rHandX, rHandY);
            ctx.stroke();
        } else if (state === 'jump') {
            // Arms raised for flight
            ctx.beginPath();
            ctx.moveTo(cx - 11, shoulderY);
            ctx.lineTo(cx - 18, shoulderY - 4);
            ctx.lineTo(cx - 14, shoulderY - 12);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx + 11, shoulderY);
            ctx.lineTo(cx + 18, shoulderY - 4);
            ctx.lineTo(cx + 14, shoulderY - 12);
            ctx.stroke();
        }

        // --- D. Head & Visor (Sleek Cyber Helmet) ---
        const headY = y + 10 + bobY;
        ctx.fillStyle = '#020617'; // very deep blue helmet
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, headY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing visor band
        if (!isGhost) {
            ctx.shadowBlur = 10;
            ctx.shadowColor = secondaryColor;
            ctx.fillStyle = secondaryColor;
            
            // Adjust visor position depending on which direction player is facing
            if (facing === 'right') {
                ctx.beginPath();
                ctx.ellipse(cx + 4, headY - 1, 4, 2, 0.1, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.ellipse(cx - 4, headY - 1, 4, 2, -0.1, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    }
}
