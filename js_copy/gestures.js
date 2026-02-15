// GestureRecognizer - Analyzes hand landmarks to identify gestures
export class GestureRecognizer {
    constructor() {
        // MediaPipe hand landmark indices
        this.LANDMARKS = {
            WRIST: 0,
            THUMB_CMC: 1,
            THUMB_MCP: 2,
            THUMB_IP: 3,
            THUMB_TIP: 4,
            INDEX_MCP: 5,
            INDEX_PIP: 6,
            INDEX_DIP: 7,
            INDEX_TIP: 8,
            MIDDLE_MCP: 9,
            MIDDLE_PIP: 10,
            MIDDLE_DIP: 11,
            MIDDLE_TIP: 12,
            RING_MCP: 13,
            RING_PIP: 14,
            RING_DIP: 15,
            RING_TIP: 16,
            PINKY_MCP: 17,
            PINKY_PIP: 18,
            PINKY_DIP: 19,
            PINKY_TIP: 20
        };

        this.currentGesture = 'none';
    }

    /**
     * Analyze landmarks and return detected gesture
     * @param {Array} handLandmarks - Array of hand landmark arrays (can have 1 or 2 hands)
     * @param {Array} handedness - Array of 'Left'/'Right' labels
     * @returns {Object} - { gesture: string, confidence: number, details: object }
     */
    recognize(handLandmarks, handedness) {
        if (!handLandmarks || handLandmarks.length === 0) {
            this.currentGesture = 'none';
            return { gesture: 'none', confidence: 0, details: {} };
        }

        const hands = handLandmarks.map((landmarks, i) => ({
            landmarks,
            side: handedness?.[i]?.label || 'Unknown'
        }));

        // Check for specific gestures
        const crossResult = this.detectCross(hands);
        if (crossResult.detected) {
            this.currentGesture = 'cross';
            return { gesture: 'cross', confidence: crossResult.confidence, details: crossResult };
        }

        // const ramResult = this.detectRam(hands);
        // if (ramResult.detected) {
        //     this.currentGesture = 'ram';
        //     return { gesture: 'ram', confidence: ramResult.confidence, details: ramResult };
        // }

        const holdResult = this.detectHold(hands);
        if (holdResult.detected) {
            this.currentGesture = 'hold';
            return { gesture: 'hold', confidence: holdResult.confidence, details: holdResult };
        }

        // Check for dismiss gesture (wave across face)
        const dismissResult = this.detectDismiss(hands);
        if (dismissResult.detected) {
            this.currentGesture = 'dismiss';
            return { gesture: 'dismiss', confidence: dismissResult.confidence, details: dismissResult };
        }

        this.currentGesture = 'unknown';
        return { gesture: 'unknown', confidence: 0.5, details: {} };
    }

    /**
     * Check if a finger is extended
     */
    isFingerExtended(landmarks, fingerTip, fingerPip, fingerMcp) {
        const tip = landmarks[fingerTip];
        const pip = landmarks[fingerPip];
        const mcp = landmarks[fingerMcp];
        const wrist = landmarks[this.LANDMARKS.WRIST];

        // Finger is extended if tip is further from wrist than pip
        // and pip is further than mcp (approximately)
        const tipToWrist = this.distance(tip, wrist);
        const pipToWrist = this.distance(pip, wrist);

        // Also check if finger is pointing up (y decreases upward in image)
        const isPointingUp = tip.y < pip.y;

        return tipToWrist > pipToWrist && isPointingUp;
    }

    /**
     * Check if thumb is extended
     */
    isThumbExtended(landmarks) {
        const tip = landmarks[this.LANDMARKS.THUMB_TIP];
        const ip = landmarks[this.LANDMARKS.THUMB_IP];
        const mcp = landmarks[this.LANDMARKS.THUMB_MCP];
        const wrist = landmarks[this.LANDMARKS.WRIST];

        // Thumb extends outward from palm
        const tipToWrist = this.distance(tip, wrist);
        const ipToWrist = this.distance(ip, wrist);

        return tipToWrist > ipToWrist;
    }

    /**
     * Calculate distance between two landmarks
     */
    distance(p1, p2) {
        return Math.sqrt(
            Math.pow(p1.x - p2.x, 2) +
            Math.pow(p1.y - p2.y, 2) +
            Math.pow((p1.z || 0) - (p2.z || 0), 2)
        );
    }

    /**
     * Detect Cross gesture (index and middle fingers crossed)
     * Single hand gesture
     */
    detectCross(hands) {
        if (hands.length === 0) return { detected: false };

        for (const hand of hands) {
            const lm = hand.landmarks;

            const indexTip = lm[this.LANDMARKS.INDEX_TIP];
            const middleTip = lm[this.LANDMARKS.MIDDLE_TIP];
            const ringTip = lm[this.LANDMARKS.RING_TIP];
            const pinkyTip = lm[this.LANDMARKS.PINKY_TIP];

            // Check if ring and pinky are curled
            const ringExtended = this.isFingerExtended(lm,
                this.LANDMARKS.RING_TIP,
                this.LANDMARKS.RING_PIP,
                this.LANDMARKS.RING_MCP
            );
            const pinkyExtended = this.isFingerExtended(lm,
                this.LANDMARKS.PINKY_TIP,
                this.LANDMARKS.PINKY_PIP,
                this.LANDMARKS.PINKY_MCP
            );

            // Index and middle tips should be close together (crossed)
            const indexMiddleDist = this.distance(indexTip, middleTip);

            // Ring and pinky should be curled (not extended)
            // Index and middle should be close
            if (indexMiddleDist < 0.08 && !ringExtended && !pinkyExtended) {
                return { detected: true, confidence: 0.8, hand: hand.side };
            }
        }

        return { detected: false };
    }

    /**
     * Detect Ram gesture (both hands in fists with index and middle up)
     * Two hand gesture
     */
    detectRam(hands) {
        if (hands.length < 2) return { detected: false };

        let bothHandsCorrect = true;

        for (const hand of hands) {
            const lm = hand.landmarks;

            // Check index and middle extended
            const indexExtended = this.isFingerExtended(lm,
                this.LANDMARKS.INDEX_TIP,
                this.LANDMARKS.INDEX_PIP,
                this.LANDMARKS.INDEX_MCP
            );
            const middleExtended = this.isFingerExtended(lm,
                this.LANDMARKS.MIDDLE_TIP,
                this.LANDMARKS.MIDDLE_PIP,
                this.LANDMARKS.MIDDLE_MCP
            );

            // Ring and pinky should be curled
            const ringExtended = this.isFingerExtended(lm,
                this.LANDMARKS.RING_TIP,
                this.LANDMARKS.RING_PIP,
                this.LANDMARKS.RING_MCP
            );
            const pinkyExtended = this.isFingerExtended(lm,
                this.LANDMARKS.PINKY_TIP,
                this.LANDMARKS.PINKY_PIP,
                this.LANDMARKS.PINKY_MCP
            );

            // Index and middle up, ring and pinky down
            if (!indexExtended || !middleExtended || ringExtended || pinkyExtended) {
                bothHandsCorrect = false;
                break;
            }
        }

        if (bothHandsCorrect) {
            // Check if fists are close together (touching)
            const wrist1 = hands[0].landmarks[this.LANDMARKS.WRIST];
            const wrist2 = hands[1].landmarks[this.LANDMARKS.WRIST];
            const wristDist = this.distance(wrist1, wrist2);

            if (wristDist < 0.3) {
                return { detected: true, confidence: 0.85 };
            }
        }

        return { detected: false };
    }

    /**
     * Detect Hold gesture (open hand, palm forward)
     * Single hand gesture - all fingers extended
     */
    detectHold(hands) {
        if (hands.length === 0) return { detected: false };

        for (const hand of hands) {
            const lm = hand.landmarks;

            // All fingers should be extended
            const thumbExtended = this.isThumbExtended(lm);
            const indexExtended = this.isFingerExtended(lm,
                this.LANDMARKS.INDEX_TIP,
                this.LANDMARKS.INDEX_PIP,
                this.LANDMARKS.INDEX_MCP
            );
            const middleExtended = this.isFingerExtended(lm,
                this.LANDMARKS.MIDDLE_TIP,
                this.LANDMARKS.MIDDLE_PIP,
                this.LANDMARKS.MIDDLE_MCP
            );
            const ringExtended = this.isFingerExtended(lm,
                this.LANDMARKS.RING_TIP,
                this.LANDMARKS.RING_PIP,
                this.LANDMARKS.RING_MCP
            );
            const pinkyExtended = this.isFingerExtended(lm,
                this.LANDMARKS.PINKY_TIP,
                this.LANDMARKS.PINKY_PIP,
                this.LANDMARKS.PINKY_MCP
            );

            if (indexExtended && middleExtended && ringExtended && pinkyExtended) {
                return { detected: true, confidence: 0.75, hand: hand.side };
            }
        }

        return { detected: false };
    }

    /**
     * Detect Dismiss gesture (hand wave across face)
     * Quick horizontal movement detection would need tracking over time
     * For now, detect open palm moving hand
     */
    detectDismiss(hands) {
        // This is a simplified version - a proper implementation would track hand movement over time
        // For now, we'll detect a specific pose: open palm facing sideways (like waving)
        if (hands.length === 0) return { detected: false };

        // For now, return false - dismiss will be handled by a different mechanism
        // (either a button or tracking hand movement velocity)
        return { detected: false };
    }

    getCurrentGesture() {
        return this.currentGesture;
    }
}