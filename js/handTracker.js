// HandTracker - MediaPipe Hands wrapper
export class HandTracker {
    constructor() {
        this.hands = null;
        this.camera = null;
        this.isReady = false;
        this.onResults = null;
        this.lastLandmarks = null;
    }

    async init(videoElement, onResultsCallback) {
        this.onResults = onResultsCallback;

        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }
        });

        this.hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.5
        });

        this.hands.onResults((results) => this.handleResults(results));

        // Start camera
        this.camera = new Camera(videoElement, {
            onFrame: async () => {
                await this.hands.send({ image: videoElement });
            },
            width: 1280,
            height: 720
        });

        await this.camera.start();
        this.isReady = true;
        console.log('HandTracker initialized');
    }

    handleResults(results) {
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            this.lastLandmarks = results.multiHandLandmarks;
            this.onResults({
                landmarks: results.multiHandLandmarks,
                handedness: results.multiHandedness,
                image: results.image
            });
        } else {
            this.lastLandmarks = null;
            this.onResults({
                landmarks: null,
                handedness: null,
                image: results.image
            });
        }
    }

    getLastLandmarks() {
        return this.lastLandmarks;
    }
}