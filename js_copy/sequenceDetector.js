// SequenceDetector - Tracks gesture sequence with timing
export class SequenceDetector {
    constructor() {
        this.sequence = ['cross', 'ram', 'hold'];
        this.currentIndex = 0;
        this.gestureStartTime = 0;
        this.holdStartTime = 0;
        this.currentGesture = 'none';
        this.lastGesture = 'none';

        // Timing thresholds (in milliseconds)
        this.minGestureTime = 400;      // Min time to hold each gesture
        this.maxGestureTime = 3000;     // Max time before gesture expires
        this.holdChargeTime = 2000;     // Max charge time for hold

        // Callbacks
        this.onSequenceProgress = null;
        this.onSequenceComplete = null;
        this.onChargeUpdate = null;
    }

    /**
     * Update with new gesture recognition result
     * @param {Object} result - { gesture, confidence }
     */
    update(result) {
        const now = Date.now();
        const gesture = result.gesture;

        // Track gesture changes
        if (gesture !== this.lastGesture) {
            this.gestureStartTime = now;
            this.lastGesture = gesture;
        }

        // If no hands detected, reset after timeout
        if (gesture === 'none') {
            if (now - this.gestureStartTime > 500) {
                this.reset();
            }
            return { state: 'idle', progress: 0 };
        }

        const expectedGesture = this.sequence[this.currentIndex];

        // Check if current gesture matches expected
        if (gesture === expectedGesture) {
            const gestureDuration = now - this.gestureStartTime;

            // Gesture held long enough
            if (gestureDuration >= this.minGestureTime) {
                // If this is the hold gesture, track charge time
                if (gesture === 'hold') {
                    if (this.holdStartTime === 0) {
                        this.holdStartTime = now;
                    }

                    const chargeTime = now - this.holdStartTime;
                    const chargeProgress = Math.min(chargeTime / this.holdChargeTime, 1);

                    // Update charge callback
                    if (this.onChargeUpdate) {
                        this.onChargeUpdate(chargeProgress);
                    }

                    // Return charging state
                    return {
                        state: 'charging',
                        progress: chargeProgress,
                        gesture: gesture,
                        stepIndex: this.currentIndex
                    };
                } else {
                    // Advance to next gesture in sequence
                    this.advance();

                    return {
                        state: 'progress',
                        progress: (this.currentIndex) / this.sequence.length,
                        gesture: gesture,
                        stepIndex: this.currentIndex - 1
                    };
                }
            }

            // Gesture detected but not held long enough
            return {
                state: 'detecting',
                progress: gestureDuration / this.minGestureTime,
                gesture: gesture,
                stepIndex: this.currentIndex
            };
        }

        // Gesture doesn't match expected - might be wrong gesture
        // Don't reset immediately, give some tolerance
        if (gesture !== 'none' && gesture !== expectedGesture) {
            // If we're in the middle of a sequence and they do the wrong gesture for too long, reset
            if (this.currentIndex > 0 && now - this.gestureStartTime > 1000) {
                this.reset();
            }
        }

        return {
            state: 'waiting',
            progress: 0,
            expectedGesture: expectedGesture
        };
    }

    /**
     * Advance to next gesture in sequence
     */
    advance() {
        this.currentIndex++;

        if (this.onSequenceProgress) {
            this.onSequenceProgress(this.currentIndex, this.sequence.length);
        }

        // Check if sequence complete (but hold is last, handled separately)
        if (this.currentIndex >= this.sequence.length - 1 && this.sequence[this.currentIndex] === 'hold') {
            // Ready for hold/charge phase
            console.log('Ready to charge!');
        }

        this.gestureStartTime = Date.now();
    }

    /**
     * Complete the sequence (called when hold is released)
     */
    complete() {
        const chargeTime = Date.now() - this.holdStartTime;
        const cloneCount = this.calculateCloneCount(chargeTime);

        if (this.onSequenceComplete) {
            this.onSequenceComplete(cloneCount);
        }

        return cloneCount;
    }

    /**
     * Calculate number of clones based on hold time
     * @param {number} holdTime - Time held in ms
     * @returns {number} - Number of clones (1-4)
     */
    calculateCloneCount(holdTime) {
        if (holdTime < 500) return 1;
        if (holdTime < 1000) return 2;
        if (holdTime < 1500) return 3;
        return 4;
    }

    /**
     * Reset the sequence
     */
    reset() {
        this.currentIndex = 0;
        this.gestureStartTime = 0;
        this.holdStartTime = 0;
        this.lastGesture = 'none';

        if (this.onChargeUpdate) {
            this.onChargeUpdate(0);
        }

        if (this.onSequenceProgress) {
            this.onSequenceProgress(0, this.sequence.length);
        }
    }

    /**
     * Get current state for UI
     */
    getState() {
        return {
            currentIndex: this.currentIndex,
            currentGesture: this.currentGesture,
            expectedGesture: this.sequence[this.currentIndex],
            isComplete: this.currentIndex >= this.sequence.length
        };
    }
}