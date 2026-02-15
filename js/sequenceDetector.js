// SequenceDetector - Tracks gesture sequence with timing
export class SequenceDetector {
    constructor() {
        this.sequence = ['cross'];
        this.currentIndex = 0;
        this.gestureStartTime = 0;
        this.currentGesture = 'none';
        this.lastGesture = 'none';

        // Timing thresholds (in milliseconds)
        this.minGestureTime = 400;      // Min time to hold cross gesture
        this.maxGestureTime = 3000;     // Max time before gesture expires

        // Callbacks
        this.onSequenceProgress = null;
        this.onSequenceComplete = null;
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

            // Gesture held long enough - complete immediately
            if (gestureDuration >= this.minGestureTime) {
                // Trigger completion callback with fixed clone count
                if (this.onSequenceComplete) {
                    this.onSequenceComplete(4); // Fixed 4 clones
                }

                // Reset for next cast
                this.reset();

                return {
                    state: 'complete',
                    progress: 1,
                    gesture: gesture,
                    stepIndex: 0
                };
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
     * Advance to next gesture in sequence (not used in single-gesture mode)
     */
    advance() {
        this.currentIndex++;

        if (this.onSequenceProgress) {
            this.onSequenceProgress(this.currentIndex, this.sequence.length);
        }

        this.gestureStartTime = Date.now();
    }

    /**
     * Complete the sequence (returns fixed clone count)
     */
    complete() {
        const cloneCount = 4; // Fixed clone count

        if (this.onSequenceComplete) {
            this.onSequenceComplete(cloneCount);
        }

        return cloneCount;
    }

    /**
     * Reset the sequence
     */
    reset() {
        this.currentIndex = 0;
        this.gestureStartTime = 0;
        this.lastGesture = 'none';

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