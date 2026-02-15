// Main Application Entry Point
import { HandTracker } from './handTracker.js';
import { GestureRecognizer } from './gestures.js';
import { SequenceDetector } from './sequenceDetector.js';
import { CloneManager } from './cloneManager.js';
import { Effects } from './effects.js';
import { AudioManager } from './audio.js';

class JutsuCam {
    constructor() {
        // DOM Elements
        this.video = document.getElementById('webcam');
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.loadingEl = document.getElementById('loading');
        this.gestureEl = document.getElementById('current-gesture');
        this.chargeBar = document.getElementById('charge-bar');
        this.chargeText = document.getElementById('charge-text');
        this.cloneCountEl = document.getElementById('clone-number');
        this.jutsuText = document.getElementById('jutsu-text');
        this.resetBtn = document.getElementById('reset-btn');
        this.sequenceSteps = document.querySelectorAll('.step');

        // App State
        this.state = 'IDLE'; // IDLE, DETECTING, CHARGING, CASTING, CLONES_ACTIVE, DISMISSING
        this.isRunning = false;

        // Initialize modules
        this.handTracker = new HandTracker();
        this.gestureRecognizer = new GestureRecognizer();
        this.sequenceDetector = new SequenceDetector();
        this.cloneManager = null; // Initialize after canvas size is set
        this.effects = null; // Initialize after canvas is ready
        this.audio = new AudioManager();

        // Bind methods
        this.render = this.render.bind(this);
        this.onHandResults = this.onHandResults.bind(this);
        this.handleReset = this.handleReset.bind(this);

        // Setup callbacks
        this.setupCallbacks();
    }

    setupCallbacks() {
        // Sequence detector callbacks
        this.sequenceDetector.onSequenceProgress = (current, total) => {
            this.updateSequenceUI(current);
        };

        this.sequenceDetector.onChargeUpdate = (progress) => {
            this.updateChargeUI(progress);
        };

        this.sequenceDetector.onSequenceComplete = (cloneCount) => {
            this.castJutsu(cloneCount);
        };

        // Reset button
        this.resetBtn.addEventListener('click', this.handleReset);
    }

    async init() {
        try {
            // Set canvas size
            this.resizeCanvas();
            window.addEventListener('resize', () => this.resizeCanvas());

            // Initialize modules
            this.cloneManager = new CloneManager(this.canvas.width, this.canvas.height);
            this.effects = new Effects(this.canvas);

            // Initialize audio
            await this.audio.init();

            // Initialize hand tracking
            await this.handTracker.init(this.video, this.onHandResults);

            // Hide loading screen
            this.loadingEl.classList.add('hidden');

            // Start render loop
            this.isRunning = true;
            this.render();

            console.log('JutsuCam initialized successfully');
        } catch (error) {
            console.error('Failed to initialize JutsuCam:', error);
            this.loadingEl.innerHTML = `
                <p style="color: #ff4444;">Failed to initialize camera</p>
                <p style="color: #888; font-size: 14px;">${error.message}</p>
                <p style="color: #666; font-size: 12px;">Please make sure you've granted camera permissions</p>
            `;
        }
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;

        if (this.cloneManager) {
            this.cloneManager.updateDimensions(this.canvas.width, this.canvas.height);
        }
        if (this.effects) {
            this.effects.updateCanvas(this.canvas);
        }
    }

    onHandResults(results) {
        // Process hand landmarks
        const gestureResult = this.gestureRecognizer.recognize(
            results.landmarks,
            results.handedness
        );

        // Update gesture display
        this.updateGestureUI(gestureResult.gesture);

        // Process based on current state
        if (this.state === 'IDLE' || this.state === 'DETECTING') {
            const sequenceResult = this.sequenceDetector.update(gestureResult);
            this.handleSequenceState(sequenceResult, gestureResult);
        } else if (this.state === 'CHARGING') {
            const sequenceResult = this.sequenceDetector.update(gestureResult);
            this.handleChargingState(sequenceResult, gestureResult);
        } else if (this.state === 'CLONES_ACTIVE') {
            // Check for dismiss gesture
            if (gestureResult.gesture === 'dismiss') {
                this.dismissClones();
            }
        }

        // Store landmarks for rendering
        this.currentLandmarks = results.landmarks;
    }

    handleSequenceState(result, gestureResult) {
        switch (result.state) {
            case 'idle':
                this.state = 'IDLE';
                break;
            case 'detecting':
            case 'waiting':
                this.state = 'DETECTING';
                break;
            case 'progress':
                this.state = 'DETECTING';
                this.updateSequenceUI(result.stepIndex + 1);
                break;
            case 'charging':
                this.state = 'CHARGING';
                break;
        }
    }

    handleChargingState(result, gestureResult) {
        if (result.state === 'charging') {
            // Still charging
            this.updateChargeUI(result.progress);
        } else if (gestureResult.gesture !== 'hold') {
            // Hold released - complete the jutsu
            const cloneCount = this.sequenceDetector.complete();
            this.castJutsu(cloneCount);
        } else {
            // Lost tracking or something else
            this.state = 'DETECTING';
        }
    }

    async castJutsu(cloneCount) {
        this.state = 'CASTING';

        // Show jutsu text
        this.effects.showJutsuText(this.jutsuText);

        // Screen flash
        this.effects.screenFlash();

        // Play sound
        this.audio.playSpawn();

        // Update clone count display
        this.cloneCountEl.textContent = cloneCount;

        // Spawn clones
        this.cloneManager.spawn(cloneCount, () => {
            this.state = 'CLONES_ACTIVE';
            this.resetBtn.classList.remove('hidden');
        });

        // Create smoke effects at clone positions
        const positions = this.cloneManager.positions.slice(0, cloneCount);
        positions.forEach((pos, i) => {
            setTimeout(() => {
                this.effects.createSmoke(
                    this.canvas.width * (0.5 + pos.x),
                    this.canvas.height * (0.3 + pos.y),
                    7
                );
            }, i * 100);
        });
    }

    dismissClones() {
        if (this.state !== 'CLONES_ACTIVE') return;

        this.state = 'DISMISSING';
        this.resetBtn.classList.add('hidden');

        // Play dismiss sound
        this.audio.playDismiss();

        // Create smoke effects
        this.cloneManager.clones.forEach(clone => {
            this.effects.createSmoke(
                this.canvas.width * (0.5 + clone.position.x),
                this.canvas.height * clone.position.y,
                5
            );
        });

        // Dismiss clones
        this.cloneManager.dismiss(() => {
            this.state = 'IDLE';
            this.sequenceDetector.reset();
            this.updateSequenceUI(0);
            this.updateChargeUI(0);
            this.cloneCountEl.textContent = '0';
        });
    }

    handleReset() {
        this.dismissClones();
    }

    updateGestureUI(gesture) {
        this.gestureEl.textContent = gesture.charAt(0).toUpperCase() + gesture.slice(1);

        if (gesture !== 'none' && gesture !== 'unknown') {
            this.gestureEl.classList.add('active');
        } else {
            this.gestureEl.classList.remove('active');
        }
    }

    updateSequenceUI(currentStep) {
        this.sequenceSteps.forEach((step, index) => {
            step.classList.remove('active', 'completed');

            if (index < currentStep) {
                step.classList.add('completed');
            } else if (index === currentStep) {
                step.classList.add('active');
            }
        });
    }

    updateChargeUI(progress) {
        const percentage = Math.round(progress * 100);
        const fillEl = document.getElementById('charge-bar-fill');
        if (fillEl) {
            fillEl.style.width = `${percentage}%`;
        }
        this.chargeBar.classList.toggle('charging', progress > 0);
        this.chargeText.textContent = `Charge: ${percentage}%`;

        // Calculate clones
        const clones = progress < 0.25 ? 1 : progress < 0.5 ? 2 : progress < 0.75 ? 3 : 4;
        this.cloneCountEl.textContent = `→ ${clones}`;
    }

    render() {
        if (!this.isRunning) return;

        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw video (mirrored)
        this.ctx.save();
        this.ctx.scale(-1, 1);
        this.ctx.drawImage(
            this.video,
            -this.canvas.width,
            0,
            this.canvas.width,
            this.canvas.height
        );
        this.ctx.restore();

        // Draw hand landmarks
        if (this.currentLandmarks) {
            this.drawHandLandmarks();
        }

        // Update and draw clones
        if (this.cloneManager) {
            this.cloneManager.update();
            this.cloneManager.render(this.ctx, this.video);
        }

        // Update and draw effects
        if (this.effects) {
            this.effects.update();
            this.effects.render(this.ctx);
        }

        // Continue render loop
        requestAnimationFrame(this.render);
    }

    drawHandLandmarks() {
        if (!this.currentLandmarks) return;

        this.ctx.save();

        this.currentLandmarks.forEach((landmarks, handIndex) => {
            // Draw connections
            const connections = [
                [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
                [0, 5], [5, 6], [6, 7], [7, 8], // Index
                [0, 9], [9, 10], [10, 11], [11, 12], // Middle
                [0, 13], [13, 14], [14, 15], [15, 16], // Ring
                [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
                [5, 9], [9, 13], [13, 17] // Palm
            ];

            // Draw connections
            this.ctx.strokeStyle = '#00ff88';
            this.ctx.lineWidth = 2;

            connections.forEach(([start, end]) => {
                const startPoint = landmarks[start];
                const endPoint = landmarks[end];

                this.ctx.beginPath();
                this.ctx.moveTo(
                    (1 - startPoint.x) * this.canvas.width,
                    startPoint.y * this.canvas.height
                );
                this.ctx.lineTo(
                    (1 - endPoint.x) * this.canvas.width,
                    endPoint.y * this.canvas.height
                );
                this.ctx.stroke();
            });

            // Draw landmarks
            landmarks.forEach((landmark, i) => {
                const x = (1 - landmark.x) * this.canvas.width;
                const y = landmark.y * this.canvas.height;

                this.ctx.beginPath();
                this.ctx.arc(x, y, 4, 0, Math.PI * 2);
                this.ctx.fillStyle = i % 4 === 0 ? '#ff6600' : '#00ff88';
                this.ctx.fill();
            });
        });

        this.ctx.restore();
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new JutsuCam();
    app.init();

    // Resume audio on first user interaction
    document.addEventListener('click', () => {
        app.audio.resume();
    }, { once: true });
});