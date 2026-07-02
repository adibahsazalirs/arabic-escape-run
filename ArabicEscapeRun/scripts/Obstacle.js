/**
 * Obstacle.js
 * Implements the Obstacle class with dynamic types, dimensions, collision boundaries,
 * object pooling compatibility, and highly polished procedural canvas drawing.
 */
export default class Obstacle {
    constructor() {
        this.type = 'rock'; // 'rock' | 'pillar' | 'crate' | 'spike' | 'statue'
        this.x = 0;
        this.y = 0;
        this.width = 0;
        this.height = 0;
        this.active = false;
        this.hit = false; // Prevents double-hitting the player
    }

    /**
     * Initializes or recycles an obstacle from the pool
     * @param {string} type 
     * @param {number} x 
     * @param {number} y 
     */
    init(type, x, y) {
        this.type = type;
        this.x = x;
        this.y = y;
        this.active = true;
        this.hit = false;

        // Set dimensions based on obstacle type
        switch (type) {
            case 'rock':
                this.width = 45;
                this.height = 40;
                break;
            case 'pillar':
                this.width = 36;
                this.height = 70;
                break;
            case 'crate':
                this.width = 42;
                this.height = 42;
                break;
            case 'spike':
                this.width = 55;
                this.height = 22;
                break;
            case 'statue':
                this.width = 65;
                this.height = 35;
                break;
            default:
                this.width = 40;
                this.height = 40;
        }
    }

    /**
     * Render the obstacle procedurally
     * @param {CanvasRenderingContext2D} ctx 
     */
    render(ctx) {
        if (!this.active) return;

        ctx.save();
        
        // Add subtle shadows to ground obstacles
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';

        switch (this.type) {
            case 'rock':
                this.drawLargeRock(ctx);
                break;
            case 'pillar':
                this.drawBrokenPillar(ctx);
                break;
            case 'crate':
                this.drawWoodenCrate(ctx);
                break;
            case 'spike':
                this.drawSpikeTrap(ctx);
                break;
            case 'statue':
                this.drawFallenStatue(ctx);
                break;
        }

        ctx.restore();

        // Optional: Draw bounding box for debugging (uncomment to test)
        /*
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
        */
    }

    /**
     * Draws a beautifully polished desert rock with cracks and amber highlights
     */
    drawLargeRock(ctx) {
        const x = this.x;
        const y = this.y;
        const w = this.width;
        const h = this.height;

        // Outer rock polygon
        ctx.fillStyle = '#4b5563'; // cool gray rock base
        ctx.beginPath();
        ctx.moveTo(x + w * 0.1, y + h);
        ctx.lineTo(x, y + h * 0.6);
        ctx.lineTo(x + w * 0.3, y + h * 0.1);
        ctx.lineTo(x + w * 0.7, y);
        ctx.lineTo(x + w * 0.95, y + h * 0.45);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
        ctx.fill();

        // Highlighting side (amber sand light reflection from the right)
        ctx.fillStyle = '#6b7280';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.3, y + h * 0.1);
        ctx.lineTo(x + w * 0.7, y);
        ctx.lineTo(x + w * 0.95, y + h * 0.45);
        ctx.lineTo(x + w * 0.6, y + h * 0.65);
        ctx.closePath();
        ctx.fill();

        // Golden cybernetic ambient highlight line on edges
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + h * 0.6);
        ctx.lineTo(x + w * 0.3, y + h * 0.1);
        ctx.lineTo(x + w * 0.7, y);
        ctx.stroke();

        // Cracks inside the stone
        ctx.strokeStyle = '#111827'; // Dark charcoal crack lines
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.45, y + h * 0.3);
        ctx.lineTo(x + w * 0.3, y + h * 0.6);
        ctx.lineTo(x + w * 0.35, y + h * 0.85);

        ctx.moveTo(x + w * 0.65, y + h * 0.4);
        ctx.lineTo(x + w * 0.8, y + h * 0.7);
        ctx.stroke();
    }

    /**
     * Draws an ancient classical broken pillar with architectural fluting
     */
    drawBrokenPillar(ctx) {
        const x = this.x;
        const y = this.y;
        const w = this.width;
        const h = this.height;

        // 1. Pillar Base block (plinth)
        ctx.fillStyle = '#374151'; // dark grey
        ctx.fillRect(x, y + h - 14, w, 14);
        ctx.strokeStyle = '#d97706'; // gold sand edge tint
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y + h - 14, w, 14);

        // 2. Main vertical column shaft
        const colW = w - 10;
        const colX = x + 5;
        const colH = h - 14;

        // Main cylindrical shape
        const pillarGrad = ctx.createLinearGradient(colX, y, colX + colW, y);
        pillarGrad.addColorStop(0, '#1f2937'); // Shadow side
        pillarGrad.addColorStop(0.3, '#4b5563'); // Base slate
        pillarGrad.addColorStop(0.7, '#6b7280'); // Reflective core
        pillarGrad.addColorStop(1, '#374151'); // Outer shade
        ctx.fillStyle = pillarGrad;

        // Jagged broken pattern at the top
        ctx.beginPath();
        ctx.moveTo(colX, y + colH);
        ctx.lineTo(colX, y + 10);
        ctx.lineTo(colX + colW * 0.25, y + 18);
        ctx.lineTo(colX + colW * 0.5, y + 5);
        ctx.lineTo(colX + colW * 0.75, y + 15);
        ctx.lineTo(colX + colW, y);
        ctx.lineTo(colX + colW, y + colH);
        ctx.closePath();
        ctx.fill();

        // 3. Vertical fluting lines for classical architectural texture
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        // Left flute
        ctx.moveTo(colX + colW * 0.25, y + 18);
        ctx.lineTo(colX + colW * 0.25, y + colH);
        // Center flute
        ctx.moveTo(colX + colW * 0.5, y + 5);
        ctx.lineTo(colX + colW * 0.5, y + colH);
        // Right flute
        ctx.moveTo(colX + colW * 0.75, y + 15);
        ctx.lineTo(colX + colW * 0.75, y + colH);
        ctx.stroke();

        // Highlight top jagged breaks
        ctx.strokeStyle = '#fbbf24'; // beautiful amber highlight glow
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(colX, y + 10);
        ctx.lineTo(colX + colW * 0.25, y + 18);
        ctx.lineTo(colX + colW * 0.5, y + 5);
        ctx.lineTo(colX + colW * 0.75, y + 15);
        ctx.lineTo(colX + colW, y);
        ctx.stroke();
    }

    /**
     * Draws a wooden crate with structural wood grains and an overlay cross-beam
     */
    drawWoodenCrate(ctx) {
        const x = this.x;
        const y = this.y;
        const w = this.width;
        const h = this.height;

        // Main brown wood background
        ctx.fillStyle = '#78350f'; // rich mahogany brown
        ctx.fillRect(x, y, w, h);

        // Dark inner borders
        ctx.strokeStyle = '#451a03'; // deep espresso brown border
        ctx.lineWidth = 3.5;
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

        // Highlight outer edges
        ctx.strokeStyle = '#b45309'; // bright amber wood edge
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);

        // Diagonal wooden cross planks (X structure)
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 5, y + 5);
        ctx.lineTo(x + w - 5, y + h - 5);
        ctx.moveTo(x + w - 5, y + 5);
        ctx.lineTo(x + 5, y + h - 5);
        ctx.stroke();

        ctx.strokeStyle = '#d97706'; // bright highlight overlay for X
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 6);
        ctx.lineTo(x + w - 6, y + h - 6);
        ctx.moveTo(x + w - 6, y + 6);
        ctx.lineTo(x + 6, y + h - 6);
        ctx.stroke();

        // Corner metallic bolts/brackets
        ctx.fillStyle = '#9ca3af'; // silver grey rivets
        const b = 6;
        ctx.beginPath();
        ctx.arc(x + b, y + b, 2, 0, Math.PI * 2);
        ctx.arc(x + w - b, y + b, 2, 0, Math.PI * 2);
        ctx.arc(x + b, y + h - b, 2, 0, Math.PI * 2);
        ctx.arc(x + w - b, y + h - b, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * Draws a deadly spike trap with sharp glowing needles
     */
    drawSpikeTrap(ctx) {
        const x = this.x;
        const y = this.y;
        const w = this.width;
        const h = this.height;

        // 1. Steel base plate
        ctx.fillStyle = '#1e293b'; // deep steel blue
        ctx.fillRect(x, y + h - 6, w, 6);
        
        ctx.strokeStyle = '#ef4444'; // dangerous glowing red line
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + h - 6);
        ctx.lineTo(x + w, y + h - 6);
        ctx.stroke();

        // 2. Draw 5 sharp triangular spikes
        const numSpikes = 5;
        const spikeW = w / numSpikes;

        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ef4444'; // glowing spikes red hazard glow

        ctx.fillStyle = '#ef4444'; // red spike hazard cores
        for (let i = 0; i < numSpikes; i++) {
            const sx = x + i * spikeW;
            ctx.beginPath();
            ctx.moveTo(sx, y + h - 6);
            ctx.lineTo(sx + spikeW / 2, y); // spike sharp tip
            ctx.lineTo(sx + spikeW, y + h - 6);
            ctx.closePath();
            ctx.fill();
        }

        // Silver steel spike highlights on left edge of spikes
        ctx.fillStyle = '#fca5a5'; // light pink/white metal sheen
        for (let i = 0; i < numSpikes; i++) {
            const sx = x + i * spikeW;
            ctx.beginPath();
            ctx.moveTo(sx, y + h - 6);
            ctx.lineTo(sx + spikeW / 2, y);
            ctx.lineTo(sx + spikeW / 2 + 1, y + h - 6);
            ctx.closePath();
            ctx.fill();
        }
    }

    /**
     * Draws a beautiful collapsed ancient Arabic bust statue profile or ruined crown
     */
    drawFallenStatue(ctx) {
        const x = this.x;
        const y = this.y;
        const w = this.width;
        const h = this.height;

        // Collapsed ancient bust head lying horizontally
        ctx.fillStyle = '#334155'; // deep ruined basalt stone
        ctx.beginPath();
        ctx.moveTo(x, y + h); // Back neck
        ctx.lineTo(x + w * 0.15, y + h * 0.3); // back skull curve
        ctx.quadraticCurveTo(x + w * 0.4, y - h * 0.2, x + w * 0.65, y + h * 0.2); // Head/Crown dome
        ctx.lineTo(x + w * 0.75, y + h * 0.35); // forehead block
        ctx.lineTo(x + w * 0.85, y + h * 0.45); // nose tip pointing sideways
        ctx.lineTo(x + w * 0.75, y + h * 0.6); // lips indentation
        ctx.lineTo(x + w * 0.82, y + h * 0.72); // chin block
        ctx.lineTo(x + w, y + h); // lower broken pedestal neck
        ctx.closePath();
        ctx.fill();

        // Sandy highlights (gold tint on cracked crown ridges)
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.3, y + h * 0.15);
        ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.05, x + w * 0.6, y + h * 0.25);
        ctx.lineTo(x + w * 0.55, y + h * 0.5);
        ctx.closePath();
        ctx.fill();

        // Decorative ancient geometric pattern grooves (carved in basalt)
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)'; // Amber/gold glowing runes on basalt
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.2, y + h * 0.4);
        ctx.lineTo(x + w * 0.3, y + h * 0.25);
        ctx.lineTo(x + w * 0.4, y + h * 0.45);

        ctx.moveTo(x + w * 0.4, y + h * 0.25);
        ctx.lineTo(x + w * 0.5, y + h * 0.1);
        ctx.lineTo(x + w * 0.6, y + h * 0.35);
        ctx.stroke();

        // Fine structural stone cracks
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.5, y + h * 0.5);
        ctx.lineTo(x + w * 0.35, y + h * 0.75);
        ctx.lineTo(x + w * 0.4, y + h * 0.95);
        ctx.stroke();
    }
}
