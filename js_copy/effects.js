// Effects - Smoke particles, flash, and visual effects
export class Effects {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.screenFlashing = false;
    }

    /**
     * Create smoke particles at a position
     * @param {number} x - Center x position
     * @param {number} y - Center y position
     * @param {number} count - Number of particles
     */
    createSmoke(x, y, count = 7) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = 2 + Math.random() * 3;

            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1, // Slight upward bias
                radius: 20 + Math.random() * 30,
                maxRadius: 80 + Math.random() * 40,
                opacity: 0.8,
                life: 1,
                decay: 0.02 + Math.random() * 0.02,
                type: 'smoke'
            });
        }
    }

    /**
     * Trigger screen flash effect
     */
    screenFlash() {
        this.screenFlashing = true;
        this.flashOpacity = 0.8;
        this.flashStartTime = Date.now();
    }

    /**
     * Update all effects (called each frame)
     */
    update() {
        // Update particles
        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.radius += 2;
            p.life -= p.decay;
            p.opacity = p.life * 0.8;

            return p.life > 0 && p.radius < p.maxRadius;
        });

        // Update screen flash
        if (this.screenFlashing) {
            const elapsed = Date.now() - this.flashStartTime;
            if (elapsed > 300) {
                this.screenFlashing = false;
            }
        }
    }

    /**
     * Render all effects
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        // Render screen flash
        if (this.screenFlashing) {
            const elapsed = Date.now() - this.flashStartTime;
            const opacity = Math.max(0, 0.8 - (elapsed / 300) * 0.8);

            ctx.save();
            ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.restore();
        }

        // Render smoke particles
        this.particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.opacity;

            // Create radial gradient for smoke
            const gradient = ctx.createRadialGradient(
                p.x, p.y, 0,
                p.x, p.y, p.radius
            );
            gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
            gradient.addColorStop(0.4, 'rgba(220, 220, 220, 0.5)');
            gradient.addColorStop(1, 'rgba(200, 200, 200, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        });
    }

    /**
     * Show jutsu text animation
     * @param {HTMLElement} element - The text element
     */
    showJutsuText(element) {
        element.classList.remove('hidden');
        element.classList.add('visible');

        setTimeout(() => {
            element.classList.remove('visible');
            element.classList.add('hidden');
        }, 1500);
    }

    /**
     * Clear all effects
     */
    clear() {
        this.particles = [];
        this.screenFlashing = false;
    }

    /**
     * Update canvas dimensions
     */
    updateCanvas(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
    }
}