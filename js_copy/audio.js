// Audio - Sound effect management
export class AudioManager {
    constructor() {
        this.sounds = {};
        this.isMuted = false;
        this.isInitialized = false;
    }

    /**
     * Initialize and load sounds
     */
    async init() {
        // Create audio context on user interaction (required by browsers)
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

        // Load poof sound (we'll use a generated sound for now)
        this.sounds.poof = await this.createPoofSound();

        this.isInitialized = true;
        console.log('AudioManager initialized');
    }

    /**
     * Create a synthesized poof sound
     */
    async createPoofSound() {
        // Generate a poof sound using Web Audio API
        const duration = 0.5;
        const sampleRate = this.audioContext.sampleRate;
        const buffer = this.audioContext.createBuffer(1, sampleRate * duration, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < buffer.length; i++) {
            const t = i / sampleRate;
            // White noise with envelope
            const noise = Math.random() * 2 - 1;
            const envelope = Math.exp(-t * 8) * (1 - t / duration);
            const lowFreq = Math.sin(2 * Math.PI * 100 * t) * 0.3;

            data[i] = (noise * 0.5 + lowFreq) * envelope;
        }

        return buffer;
    }

    /**
     * Play a sound
     * @param {string} name - Name of the sound to play
     * @param {number} volume - Volume 0-1
     */
    play(name, volume = 0.5) {
        if (!this.isInitialized || this.isMuted) return;

        const sound = this.sounds[name];
        if (!sound) return;

        // Resume audio context if suspended (browser requirement)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const source = this.audioContext.createBufferSource();
        source.buffer = sound;

        const gainNode = this.audioContext.createGain();
        gainNode.gain.value = volume;

        source.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        source.start(0);
    }

    /**
     * Play spawn sound (poof with variation)
     */
    playSpawn() {
        this.play('poof', 0.7);
    }

    /**
     * Play dismiss sound
     */
    playDismiss() {
        this.play('poof', 0.4);
    }

    /**
     * Toggle mute
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        return this.isMuted;
    }

    /**
     * Resume audio context (call on user interaction)
     */
    async resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            await this.audioContext.resume();
        }
    }
}