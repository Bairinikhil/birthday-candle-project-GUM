# Phase 3: LiveKit Video Integration Plan

## Overview
Add real-time video chat to the birthday party app using LiveKit, an open-source WebRTC platform.

## Why LiveKit?
- **Open Source**: Self-hostable, no vendor lock-in
- **Free Tier**: Self-hosted = unlimited usage
- **Great SDK**: Simple JavaScript API
- **Low Latency**: Built on WebRTC
- **Scalable**: Handles many participants efficiently

## Architecture Options

### Option 1: LiveKit Cloud (Quickest - Recommended for Testing)
- Sign up at https://livekit.io/
- Get free cloud account (50GB/month free)
- Use their hosted servers
- **Time**: 2-3 hours implementation

### Option 2: Self-Hosted LiveKit (Production)
- Run LiveKit server locally or on VPS
- Full control over infrastructure
- No usage limits
- **Time**: 4-5 hours (includes server setup)

## Implementation Plan

### Step 1: Set Up LiveKit Cloud (Quick Start)

**1.1 Create LiveKit Account**
- Go to https://cloud.livekit.io/
- Sign up for free account
- Create a new project
- Get API credentials:
  - API Key
  - API Secret
  - WebSocket URL (wss://your-project.livekit.cloud)

**1.2 Add to Server Environment**
```bash
cd E:\GUM\server
# Add to .env file
echo "LIVEKIT_API_KEY=your_api_key_here" >> .env
echo "LIVEKIT_API_SECRET=your_secret_here" >> .env
echo "LIVEKIT_URL=wss://your-project.livekit.cloud" >> .env
```

**1.3 Install LiveKit Server SDK**
```bash
npm install livekit-server-sdk
```

### Step 2: Backend Token Generation

LiveKit requires JWT tokens for security. Our Node.js server will generate these.

**File: `server/livekitManager.js`** (NEW)
```javascript
const { AccessToken } = require('livekit-server-sdk');

class LiveKitManager {
    constructor(apiKey, apiSecret) {
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
    }

    /**
     * Generate access token for a participant
     * @param {string} roomId - LiveKit room ID (same as our room ID)
     * @param {string} participantName - User's display name
     * @param {string} participantId - Unique user ID (socket ID)
     */
    generateToken(roomId, participantName, participantId) {
        const token = new AccessToken(this.apiKey, this.apiSecret, {
            identity: participantId,
            name: participantName,
        });

        token.addGrant({
            room: roomId,
            roomJoin: true,
            canPublish: true,
            canSubscribe: true,
        });

        return token.toJwt();
    }
}

module.exports = LiveKitManager;
```

**Update: `server/server.js`**
Add new socket event to generate tokens:
```javascript
const LiveKitManager = require('./livekitManager');

// Initialize LiveKit
const livekit = new LiveKitManager(
    process.env.LIVEKIT_API_KEY,
    process.env.LIVEKIT_API_SECRET
);

// Generate LiveKit token when user joins room
socket.on('request-livekit-token', ({ roomId, userName }) => {
    try {
        const token = livekit.generateToken(
            roomId,
            userName,
            socket.id
        );

        socket.emit('livekit-token', {
            token,
            url: process.env.LIVEKIT_URL
        });
    } catch (error) {
        console.error('Error generating LiveKit token:', error);
        socket.emit('error', { message: 'Failed to generate video token' });
    }
});
```

### Step 3: Frontend LiveKit Integration

**3.1 Install LiveKit Client SDK**

Add to `room.html` in `<head>`:
```html
<script src="https://unpkg.com/livekit-client/dist/livekit-client.umd.min.js"></script>
```

**3.2 Add Video Grid UI**

Add to `room.html` CSS:
```css
.video-container {
    position: fixed;
    top: 20px;
    right: 20px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 10px;
    max-width: 600px;
    z-index: 100;
}

.video-participant {
    position: relative;
    background: rgba(0, 0, 0, 0.8);
    border-radius: 10px;
    overflow: hidden;
    aspect-ratio: 16/9;
}

.video-participant video {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.participant-name {
    position: absolute;
    bottom: 5px;
    left: 5px;
    background: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 3px 8px;
    border-radius: 5px;
    font-size: 12px;
}

.video-controls {
    position: fixed;
    bottom: 20px;
    right: 20px;
    display: flex;
    gap: 10px;
    z-index: 101;
}

.control-btn {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    border: none;
    cursor: pointer;
    font-size: 20px;
    transition: all 0.3s;
}

.mic-btn {
    background: #4caf50;
    color: white;
}

.mic-btn.muted {
    background: #f44336;
}

.camera-btn {
    background: #2196f3;
    color: white;
}

.camera-btn.off {
    background: #757575;
}
```

Add to `room.html` body (before closing `</body>`):
```html
<!-- Video Chat Container -->
<div class="video-container" id="video-container"></div>

<!-- Video Controls -->
<div class="video-controls">
    <button class="control-btn mic-btn" id="mic-toggle" title="Toggle Microphone">
        🎤
    </button>
    <button class="control-btn camera-btn" id="camera-toggle" title="Toggle Camera">
        📹
    </button>
</div>
```

**3.3 Create LiveKit Connection Manager**

Add to `room.html` before `</script>` closing tag:
```javascript
// ============================================
// LIVEKIT VIDEO SYSTEM
// ============================================

class VideoManager {
    constructor() {
        this.room = null;
        this.isConnected = false;
        this.isMicEnabled = true;
        this.isCameraEnabled = true;
        this.videoContainer = document.getElementById('video-container');
        this.micBtn = document.getElementById('mic-toggle');
        this.cameraBtn = document.getElementById('camera-toggle');

        this.setupControls();
    }

    async connect(token, url) {
        try {
            console.log('🎥 Connecting to LiveKit room...');

            this.room = new LivekitClient.Room({
                adaptiveStream: true,
                dynacast: true,
            });

            // Set up event listeners
            this.room
                .on(LivekitClient.RoomEvent.TrackSubscribed, this.handleTrackSubscribed.bind(this))
                .on(LivekitClient.RoomEvent.TrackUnsubscribed, this.handleTrackUnsubscribed.bind(this))
                .on(LivekitClient.RoomEvent.ParticipantConnected, this.handleParticipantConnected.bind(this))
                .on(LivekitClient.RoomEvent.ParticipantDisconnected, this.handleParticipantDisconnected.bind(this))
                .on(LivekitClient.RoomEvent.Disconnected, this.handleDisconnected.bind(this));

            // Connect to room
            await this.room.connect(url, token);
            console.log('✅ Connected to LiveKit room');

            // Publish local tracks (camera + microphone)
            await this.room.localParticipant.enableCameraAndMicrophone();
            console.log('✅ Camera and microphone enabled');

            // Add local video
            this.addLocalVideo();

            this.isConnected = true;
        } catch (error) {
            console.error('❌ Failed to connect to LiveKit:', error);
            alert('Failed to connect to video chat. Please check camera/mic permissions.');
        }
    }

    addLocalVideo() {
        const localParticipant = this.room.localParticipant;
        const videoTrack = localParticipant.videoTracks.values().next().value;

        if (videoTrack) {
            const videoElement = videoTrack.track.attach();
            this.createParticipantElement(localParticipant.identity, localParticipant.name + ' (You)', videoElement, true);
        }
    }

    handleTrackSubscribed(track, publication, participant) {
        console.log('📹 Track subscribed:', participant.name, track.kind);

        if (track.kind === 'video') {
            const videoElement = track.attach();
            this.createParticipantElement(participant.identity, participant.name, videoElement);
        }
    }

    handleTrackUnsubscribed(track, publication, participant) {
        console.log('📹 Track unsubscribed:', participant.name);

        if (track.kind === 'video') {
            track.detach();
            this.removeParticipantElement(participant.identity);
        }
    }

    handleParticipantConnected(participant) {
        console.log('👤 Participant connected:', participant.name);
    }

    handleParticipantDisconnected(participant) {
        console.log('👤 Participant disconnected:', participant.name);
        this.removeParticipantElement(participant.identity);
    }

    handleDisconnected() {
        console.log('🔌 Disconnected from LiveKit room');
        this.isConnected = false;
        this.videoContainer.innerHTML = '';
    }

    createParticipantElement(identity, name, videoElement, isLocal = false) {
        // Remove existing element if present
        this.removeParticipantElement(identity);

        const participantDiv = document.createElement('div');
        participantDiv.className = 'video-participant';
        participantDiv.id = `video-${identity}`;

        if (isLocal) {
            videoElement.style.transform = 'scaleX(-1)'; // Mirror local video
        }

        const nameTag = document.createElement('div');
        nameTag.className = 'participant-name';
        nameTag.textContent = name;

        participantDiv.appendChild(videoElement);
        participantDiv.appendChild(nameTag);
        this.videoContainer.appendChild(participantDiv);
    }

    removeParticipantElement(identity) {
        const element = document.getElementById(`video-${identity}`);
        if (element) {
            element.remove();
        }
    }

    setupControls() {
        this.micBtn.addEventListener('click', () => this.toggleMicrophone());
        this.cameraBtn.addEventListener('click', () => this.toggleCamera());
    }

    async toggleMicrophone() {
        if (!this.room) return;

        this.isMicEnabled = !this.isMicEnabled;
        await this.room.localParticipant.setMicrophoneEnabled(this.isMicEnabled);

        this.micBtn.classList.toggle('muted', !this.isMicEnabled);
        this.micBtn.textContent = this.isMicEnabled ? '🎤' : '🔇';
        console.log('🎤 Microphone:', this.isMicEnabled ? 'ON' : 'OFF');
    }

    async toggleCamera() {
        if (!this.room) return;

        this.isCameraEnabled = !this.isCameraEnabled;
        await this.room.localParticipant.setCameraEnabled(this.isCameraEnabled);

        this.cameraBtn.classList.toggle('off', !this.isCameraEnabled);
        this.cameraBtn.textContent = this.isCameraEnabled ? '📹' : '📷';
        console.log('📹 Camera:', this.isCameraEnabled ? 'ON' : 'OFF');
    }

    disconnect() {
        if (this.room) {
            this.room.disconnect();
            this.room = null;
        }
    }
}

// Initialize video manager
let videoManager = null;

// Request LiveKit token after joining room
socket.on('room-joined', (data) => {
    console.log('🎉 Room joined, requesting video token...');
    socket.emit('request-livekit-token', {
        roomId: data.roomData.id,
        userName: data.userName
    });
});

socket.on('livekit-token', async (data) => {
    console.log('🎫 Received LiveKit token');

    videoManager = new VideoManager();
    await videoManager.connect(data.token, data.url);
});
```

### Step 4: Update Server to Emit room-joined Event

In `server/server.js`, update the join-room handler:
```javascript
socket.on('join-room', ({ roomId, userName }) => {
    try {
        const room = roomManager.joinRoom(roomId, socket.id, userName);
        socket.join(roomId);

        // Notify user they joined
        socket.emit('room-joined', {
            roomData: room,
            userName: userName,
            socketId: socket.id
        });

        // ... rest of existing code
    } catch (error) {
        // ...
    }
});
```

## Testing Plan

1. **Local Testing (Same Computer)**
   - Open 2 browser tabs
   - Create room in Tab 1
   - Join room in Tab 2
   - Verify both video feeds appear

2. **Network Testing (Different Devices)**
   - Update SERVER_URL in room.html
   - Test from phone + computer
   - Verify video quality and latency

3. **Multi-participant Test**
   - Have 3+ people join
   - Test video grid layout
   - Test mute/unmute controls

## Troubleshooting

### Camera/Mic Not Working
- Check browser permissions (chrome://settings/content)
- Ensure HTTPS (LiveKit requires secure context)
- Try different browser (Chrome recommended)

### Video Not Showing
- Check browser console for errors
- Verify LiveKit token is being generated
- Check WebSocket connection in Network tab

### Poor Video Quality
- Reduce video resolution in LiveKit settings
- Check network bandwidth
- Enable adaptive streaming (already configured)

## Next Steps After Video Works

1. **UI Improvements**
   - Resize video grid based on participant count
   - Add "speaking" indicator
   - Show connection quality

2. **Features**
   - Screen sharing capability
   - Chat messages
   - Reactions/emoji

3. **Polish**
   - Loading states
   - Error handling
   - Mobile responsive video grid

---

**Estimated Time**: 3-4 hours for basic implementation
**Dependencies**: LiveKit Cloud account (free) or self-hosted server
