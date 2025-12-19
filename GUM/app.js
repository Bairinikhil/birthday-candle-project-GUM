// AI Candle System - Main Application
class CandleSystem {
    constructor() {
        // DOM elements
        this.video = document.getElementById('video');
        this.flameWrapper = document.querySelector('.flame-wrapper');
        this.flame = document.querySelector('.flame');
        this.statusText = document.getElementById('status-text');
        this.faceIndicator = document.getElementById('face-indicator');
        this.blowIndicator = document.getElementById('blow-indicator');
        this.audioIndicator = document.getElementById('audio-indicator');
        this.resetBtn = document.getElementById('reset-btn');

        // State
        this.isLit = true;
        this.faceDetected = false;
        this.blowingDetected = false;
        this.audioBlowDetected = false;
        this.blowConfidence = 0;
        this.audioConfidence = 0;

        // Configuration
        this.BLOW_THRESHOLD = 0.4; // Mouth aspect ratio threshold
        this.CONFIDENCE_THRESHOLD = 15; // Number of frames to confirm blow
        this.AUDIO_THRESHOLD = 0.02; // Audio amplitude threshold

        // MediaPipe Face Mesh
        this.faceMesh = null;
        this.camera = null;

        // Audio
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.dataArray = null;

        // Initialize
        this.init();
    }

    async init() {
        // Set up reset button
        this.resetBtn.addEventListener('click', () => this.reset());

        try {
            // Initialize camera and face detection
            await this.initCamera();
            await this.initFaceMesh();

            // Initialize audio detection
            await this.initAudio();

            this.statusText.textContent = 'Ready! Blow toward the camera to extinguish the flame.';
        } catch (error) {
            console.error('Initialization error:', error);
            this.statusText.textContent = 'Error: ' + error.message;
        }
    }

    async initCamera() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 1280, height: 720 }
            });
            this.video.srcObject = stream;
            await new Promise(resolve => {
                this.video.onloadedmetadata = () => resolve();
            });
        } catch (error) {
            throw new Error('Camera access denied or not available');
        }
    }

    async initFaceMesh() {
        this.faceMesh = new FaceMesh({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
            }
        });

        this.faceMesh.setOptions({
            maxNumFaces: 1,
            refineLandmarks: true,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        this.faceMesh.onResults((results) => this.onFaceMeshResults(results));

        // Start camera
        this.camera = new Camera(this.video, {
            onFrame: async () => {
                if (this.isLit) {
                    await this.faceMesh.send({ image: this.video });
                }
            },
            width: 1280,
            height: 720
        });

        this.camera.start();
    }

    async initAudio() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.microphone = this.audioContext.createMediaStreamSource(stream);

            this.analyser.fftSize = 2048;
            this.microphone.connect(this.analyser);

            const bufferLength = this.analyser.frequencyBinCount;
            this.dataArray = new Uint8Array(bufferLength);

            // Start audio analysis loop
            this.analyzeAudio();
        } catch (error) {
            console.warn('Microphone access denied:', error);
            this.audioIndicator.textContent = 'Audio: ⚠️ (not available)';
        }
    }

    analyzeAudio() {
        if (!this.analyser || !this.isLit) {
            setTimeout(() => this.analyzeAudio(), 100);
            return;
        }

        this.analyser.getByteTimeDomainData(this.dataArray);

        // Calculate audio amplitude
        let sum = 0;
        for (let i = 0; i < this.dataArray.length; i++) {
            const normalized = (this.dataArray[i] - 128) / 128;
            sum += normalized * normalized;
        }
        const rms = Math.sqrt(sum / this.dataArray.length);

        // Detect blowing sound (high amplitude, specific frequency range)
        if (rms > this.AUDIO_THRESHOLD) {
            this.audioBlowDetected = true;
            this.audioConfidence++;
            this.audioIndicator.classList.add('active');
            this.audioIndicator.textContent = 'Audio: ✓ Blowing sound detected';
        } else {
            this.audioBlowDetected = false;
            this.audioConfidence = Math.max(0, this.audioConfidence - 1);
            this.audioIndicator.classList.remove('active');
            this.audioIndicator.textContent = 'Audio: ❌';
        }

        // Check if we should extinguish
        this.checkExtinguish();

        requestAnimationFrame(() => this.analyzeAudio());
    }

    onFaceMeshResults(results) {
        if (!this.isLit) return;

        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
            this.faceDetected = true;
            this.faceIndicator.classList.add('active');
            this.faceIndicator.textContent = 'Face: ✓';

            const landmarks = results.multiFaceLandmarks[0];

            // Detect blowing gesture
            const isBlowing = this.detectBlowing(landmarks);

            if (isBlowing) {
                this.blowingDetected = true;
                this.blowConfidence++;
                this.blowIndicator.classList.add('active');
                this.blowIndicator.textContent = 'Blowing: ✓ (' + this.blowConfidence + ')';
            } else {
                this.blowingDetected = false;
                this.blowConfidence = Math.max(0, this.blowConfidence - 1);
                this.blowIndicator.classList.remove('active');
                this.blowIndicator.textContent = 'Blowing: ❌';
            }

            // Check if we should extinguish
            this.checkExtinguish();
        } else {
            this.faceDetected = false;
            this.faceIndicator.classList.remove('active');
            this.faceIndicator.textContent = 'Face: ❌';
        }
    }

    detectBlowing(landmarks) {
        // Lip landmarks for mouth aspect ratio
        // Upper lip: 13, 14
        // Lower lip: 78, 308
        // Left mouth: 61
        // Right mouth: 291

        const upperLipTop = landmarks[13];
        const lowerLipBottom = landmarks[14];
        const leftMouth = landmarks[61];
        const rightMouth = landmarks[291];

        // Calculate mouth width and height
        const mouthWidth = this.distance(leftMouth, rightMouth);
        const mouthHeight = this.distance(upperLipTop, lowerLipBottom);

        // Mouth aspect ratio
        const mouthAspectRatio = mouthHeight / mouthWidth;

        // Detect blowing: mouth is slightly open and elongated (pursed lips)
        // Blowing typically has MAR between 0.2 and 0.5
        const isBlowing = mouthAspectRatio > 0.15 && mouthAspectRatio < this.BLOW_THRESHOLD;

        // Additional check: mouth is relatively small (pursed)
        const mouthArea = mouthWidth * mouthHeight;
        const isPursed = mouthArea < 0.015; // Small mouth opening

        return isBlowing && isPursed;
    }

    distance(point1, point2) {
        const dx = point1.x - point2.x;
        const dy = point1.y - point2.y;
        const dz = point1.z - point2.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    checkExtinguish() {
        if (!this.isLit) return;

        // Extinguish if either:
        // 1. Visual blow detection is strong, OR
        // 2. Both visual and audio detection are present
        const shouldExtinguish =
            (this.blowConfidence > this.CONFIDENCE_THRESHOLD) ||
            (this.blowConfidence > 5 && this.audioConfidence > 5);

        if (shouldExtinguish) {
            this.extinguish();
        }
    }

    extinguish() {
        if (!this.isLit) return;

        this.isLit = false;
        this.flame.classList.add('extinguishing');
        this.statusText.textContent = '🎉 You blew out the candle!';

        // Create smoke effect
        this.createSmoke();

        setTimeout(() => {
            this.flame.classList.remove('extinguishing');
            this.flame.classList.add('extinguished');
            this.resetBtn.style.display = 'block';
        }, 800);

        // Reset confidence scores
        this.blowConfidence = 0;
        this.audioConfidence = 0;
    }

    createSmoke() {
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                const smoke = document.createElement('div');
                smoke.classList.add('smoke');
                smoke.style.left = `calc(50% + ${(Math.random() - 0.5) * 20}px)`;
                this.flameWrapper.appendChild(smoke);

                setTimeout(() => {
                    smoke.remove();
                }, 2000);
            }, i * 100);
        }
    }

    reset() {
        this.isLit = true;
        this.flame.classList.remove('extinguished');
        this.resetBtn.style.display = 'none';
        this.statusText.textContent = 'Ready! Blow toward the camera to extinguish the flame.';
        this.blowConfidence = 0;
        this.audioConfidence = 0;

        // Restart camera
        if (this.camera) {
            this.camera.start();
        }
    }
}

// Initialize the system when page loads
window.addEventListener('load', () => {
    new CandleSystem();
});
