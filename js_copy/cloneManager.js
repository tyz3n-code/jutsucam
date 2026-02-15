// CloneManager - Manages shadow clone spawning and positioning
export class CloneManager {
    constructor(canvasWidth, canvasHeight) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.clones = [];
        this.maxClones = 4;
        this.cloneScale = 0.85;
        this.cloneOpacity = 0.7;
        this.isSpawning = false;
        this.isDismissing = false;

        // Clone positions (relative to center, will be mirrored)
        this.positions = [
            { x: 0.15, y: 0.1 },      // Left-center
            { x: -0.15, y: 0.1 },     // Right-center (mirrored)
            { x: 0.3, y: 0.15 },      // Far-left
            { x: -0.3, y: 0.15 },     // Far-right (mirrored)
        ];
    }

    /**
     * Spawn clones with animation
     * @param {number} count - Number of clones to spawn
     * @param {Function} onComplete - Callback when spawn animation complete
     */
    spawn(count, onComplete = null) {
        if (this.isSpawning) return;

        this.isSpawning = true;
        this.clones = [];

        const actualCount = Math.min(count, this.maxClones);

        for (let i = 0; i < actualCount; i++) {
            this.clones.push({
                id: i,
                position: this.positions[i],
                scale: this.cloneScale,
                opacity: 0, // Start invisible for fade-in
                targetOpacity: this.cloneOpacity,
                spawnTime: Date.now() + (i * 100), // Stagger spawn
                animationPhase: 'waiting' // waiting -> smoke -> fadein -> active
            });
        }

        // Animation will be handled in render loop
        this.onSpawnComplete = onComplete;
    }

    /**
     * Dismiss all clones with animation
     * @param {Function} onComplete - Callback when dismiss animation complete
     */
    dismiss(onComplete = null) {
        if (this.isDismissing || this.clones.length === 0) return;

        this.isDismissing = true;

        // Start dismiss animation
        this.clones.forEach((clone, i) => {
            clone.dismissTime = Date.now() + (i * 50);
            clone.animationPhase = 'dismissing';
        });

        this.onDismissComplete = onComplete;
    }

    /**
     * Update clone states (called each frame)
     */
    update() {
        const now = Date.now();
        let allActive = true;
        let allDismissed = true;

        this.clones.forEach(clone => {
            // Handle spawn animation
            if (clone.animationPhase === 'waiting' && now >= clone.spawnTime) {
                clone.animationPhase = 'smoke';
                clone.smokeStartTime = now;
            }

            if (clone.animationPhase === 'smoke') {
                const smokeElapsed = now - clone.smokeStartTime;
                if (smokeElapsed > 300) {
                    clone.animationPhase = 'fadein';
                    clone.fadeStartTime = now;
                }
            }

            if (clone.animationPhase === 'fadein') {
                const fadeElapsed = now - clone.fadeStartTime;
                const fadeDuration = 500;
                clone.opacity = Math.min(fadeElapsed / fadeDuration, 1) * clone.targetOpacity;

                if (fadeElapsed >= fadeDuration) {
                    clone.animationPhase = 'active';
                    clone.opacity = clone.targetOpacity;
                }
            }

            // Handle dismiss animation
            if (clone.animationPhase === 'dismissing') {
                if (now >= clone.dismissTime) {
                    const dismissElapsed = now - clone.dismissTime;
                    const dismissDuration = 300;
                    clone.opacity = clone.targetOpacity * (1 - dismissElapsed / dismissDuration);

                    if (dismissElapsed >= dismissDuration) {
                        clone.animationPhase = 'dismissed';
                    }
                }
            }

            // Check if all clones are active
            if (clone.animationPhase !== 'active') {
                allActive = false;
            }

            // Check if all clones are dismissed
            if (clone.animationPhase !== 'dismissed') {
                allDismissed = false;
            }
        });

        // Trigger callbacks
        if (this.isSpawning && allActive) {
            this.isSpawning = false;
            if (this.onSpawnComplete) {
                this.onSpawnComplete();
            }
        }

        if (this.isDismissing && allDismissed) {
            this.isDismissing = false;
            this.clones = [];
            if (this.onDismissComplete) {
                this.onDismissComplete();
            }
        }
    }

    /**
     * Render clones on canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {HTMLVideoElement} video - Video source
     */
    render(ctx, video) {
        this.clones.forEach(clone => {
            if (clone.animationPhase === 'waiting' || clone.animationPhase === 'dismissed') {
                return;
            }

            const x = this.canvasWidth * (0.5 + clone.position.x);
            const y = this.canvasHeight * clone.position.y;
            const width = this.canvasWidth * clone.scale;
            const height = this.canvasHeight * clone.scale;

            ctx.save();

            // Apply opacity
            ctx.globalAlpha = clone.opacity;

            // Draw video frame as clone
            // Note: Video is already mirrored via CSS, so we need to mirror again for clones
            ctx.translate(x + width / 2, 0);
            ctx.scale(-1, 1);
            ctx.translate(-(x + width / 2), 0);

            // Draw the video frame
            ctx.drawImage(
                video,
                x - width / 2,
                y,
                width,
                height
            );

            // Add purple/blue tint overlay for shadow clone effect
            ctx.globalCompositeOperation = 'multiply';
            ctx.fillStyle = `rgba(150, 100, 200, ${clone.opacity * 0.3})`;
            ctx.fillRect(x - width / 2, y, width, height);

            ctx.restore();
        });
    }

    /**
     * Get active clone count
     */
    getCloneCount() {
        return this.clones.filter(c => c.animationPhase === 'active').length;
    }

    /**
     * Check if clones are currently active
     */
    hasActiveClones() {
        return this.clones.some(c => c.animationPhase === 'active');
    }

    /**
     * Update canvas dimensions
     */
    updateDimensions(width, height) {
        this.canvasWidth = width;
        this.canvasHeight = height;
    }
}