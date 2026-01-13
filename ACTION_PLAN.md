# 🎯 AI Birthday Party - Complete Action Plan

## Project Goal
Build a multiplayer virtual birthday celebration where friends join a video call, watch a 3D cake together, and only the birthday person can blow out the candle using AI detection - everyone sees the celebration in real-time.

---

## 📋 Step-by-Step Implementation Plan

### **PHASE 1: Backend Foundation** ⏱️ Estimated: 3-4 hours

#### **Step 1.1: Set Up Node.js Server**
**What we'll do:**
- Create new `server/` directory
- Initialize Node.js project with `package.json`
- Install dependencies: `express`, `socket.io`, `cors`, `uuid`
- Create basic Express server on port 3000

**Files to create:**
```
E:\GUM\
├── server/
│   ├── package.json
│   ├── server.js         ← Main server file
│   ├── roomManager.js    ← Room logic
│   └── .env             ← Configuration
├── index.html           ← Existing (will modify later)
└── ... (other files)
```

**Commands to run:**
```bash
cd E:\GUM
mkdir server
cd server
npm init -y
npm install express socket.io cors uuid dotenv
```

**Deliverable:** Server running on `http://localhost:3001`

**Status:** ✅ COMPLETED

---

#### **Step 1.2: Implement Room Management System**
**What we'll do:**
- Create `roomManager.js` with room state management
- Generate unique room IDs (format: `party-XXXXX`)
- Store room data in memory (Map structure)
- Handle room creation, joining, and user tracking

**Room State Structure:**
```javascript
{
  roomId: 'party-abc123',
  hostId: 'socket_xyz',
  birthdayPersonId: null,  // Set later by host
  createdAt: timestamp,
  users: [
    {
      socketId: 'socket_xyz',
      name: 'Dad',
      role: 'host',
      isBirthdayPerson: false,
      joinedAt: timestamp
    }
  ],
  cakeState: {
    isLit: true,
    lastBlownBy: null,
    blownAt: null
  }
}
```

**Socket Events to implement:**
- `create_room` → Returns room ID
- `join_room` → Adds user to room
- `leave_room` → Removes user from room
- `get_room_state` → Returns current room state

**Code to write in `roomManager.js`:**
```javascript
const { v4: uuidv4 } = require('uuid');

class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  createRoom(hostSocketId, hostName) {
    const roomId = `party-${uuidv4().substring(0, 6)}`;
    const room = {
      roomId,
      hostId: hostSocketId,
      birthdayPersonId: null,
      createdAt: Date.now(),
      users: [{
        socketId: hostSocketId,
        name: hostName,
        role: 'host',
        isBirthdayPerson: false,
        joinedAt: Date.now()
      }],
      cakeState: {
        isLit: true,
        lastBlownBy: null,
        blownAt: null
      }
    };

    this.rooms.set(roomId, room);
    return room;
  }

  joinRoom(roomId, socketId, userName) {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const user = {
      socketId,
      name: userName,
      role: 'guest',
      isBirthdayPerson: false,
      joinedAt: Date.now()
    };

    room.users.push(user);
    return room;
  }

  removeUser(socketId) {
    for (const [roomId, room] of this.rooms.entries()) {
      const userIndex = room.users.findIndex(u => u.socketId === socketId);
      if (userIndex !== -1) {
        room.users.splice(userIndex, 1);

        // Delete room if empty
        if (room.users.length === 0) {
          this.rooms.delete(roomId);
        }
        // Transfer host if host left
        else if (room.hostId === socketId) {
          room.hostId = room.users[0].socketId;
          room.users[0].role = 'host';
        }

        return { roomId, room };
      }
    }
    return null;
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  assignBirthdayPerson(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    // Remove birthday person role from everyone
    room.users.forEach(u => u.isBirthdayPerson = false);

    // Assign to new person
    const user = room.users.find(u => u.socketId === socketId);
    if (user) {
      user.isBirthdayPerson = true;
      room.birthdayPersonId = socketId;
    }

    return room;
  }
}

module.exports = RoomManager;
```

**Deliverable:** Room creation & joining works via Socket.io

**Status:** ✅ COMPLETED

---

#### **Step 1.3: Add Role Assignment Logic**
**What we'll do:**
- Implement host-only permission to assign birthday person
- Add server-side validation (only host can assign)
- Broadcast role updates to all room participants
- Handle edge cases (birthday person disconnects, host leaves)

**Socket Events to implement in `server.js`:**
```javascript
// Client → Server: Assign birthday person (host only)
socket.on('assign_birthday_person', (data) => {
  const { roomId, userId } = data;
  const room = roomManager.getRoom(roomId);

  // Validate: Is requester the host?
  if (socket.id !== room.hostId) {
    socket.emit('error', { message: 'Only host can assign birthday person' });
    return;
  }

  const updatedRoom = roomManager.assignBirthdayPerson(roomId, userId);
  const birthdayUser = updatedRoom.users.find(u => u.socketId === userId);

  // Broadcast to everyone in room
  io.to(roomId).emit('role_updated', {
    birthdayPersonId: userId,
    birthdayPersonName: birthdayUser.name,
    users: updatedRoom.users
  });
});

// Handle disconnect
socket.on('disconnect', () => {
  const result = roomManager.removeUser(socket.id);
  if (result) {
    const { roomId, room } = result;

    // Notify remaining users
    io.to(roomId).emit('user_left', {
      socketId: socket.id,
      users: room.users
    });

    // If birthday person left, notify
    if (socket.id === room.birthdayPersonId) {
      io.to(roomId).emit('birthday_person_left');
    }
  }
});
```

**Deliverable:** Host can designate birthday person, everyone gets notified

**Status:** ✅ COMPLETED

---

### **PHASE 2: Frontend Integration** ⏱️ Estimated: 4-5 hours

#### **Step 2.1: Create Lobby UI**
**What we'll do:**
- Create new file: `lobby.html` (landing page)
- Add "Create Room" button → generates room link
- Add "Join Room" input → enter room code
- Style with existing color scheme (dark purple gradient)

**User Flow:**
1. Visit `/` → Shows `lobby.html`
2. Click "Create Room" → Get shareable link
3. Share link with friends
4. Friends click link → Join same room

**File to create: `lobby.html`**
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Birthday Party Lobby</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Arial', sans-serif;
            background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            color: #fff;
        }

        .lobby-container {
            text-align: center;
            padding: 40px;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 20px;
            backdrop-filter: blur(10px);
            max-width: 500px;
        }

        h1 {
            font-size: 2.5em;
            margin-bottom: 20px;
            text-shadow: 0 0 10px rgba(255, 165, 0, 0.5);
        }

        .emoji {
            font-size: 4em;
            margin-bottom: 20px;
        }

        .button {
            padding: 15px 40px;
            font-size: 1.2em;
            margin: 10px;
            border: none;
            border-radius: 30px;
            cursor: pointer;
            transition: transform 0.2s, box-shadow 0.2s;
        }

        .create-btn {
            background: linear-gradient(135deg, #ff9800 0%, #f44336 100%);
            color: white;
            box-shadow: 0 4px 15px rgba(255, 152, 0, 0.4);
        }

        .create-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(255, 152, 0, 0.6);
        }

        .join-section {
            margin-top: 30px;
            padding-top: 30px;
            border-top: 1px solid rgba(255, 255, 255, 0.2);
        }

        .input-group {
            display: flex;
            gap: 10px;
            margin-top: 15px;
            justify-content: center;
        }

        input {
            padding: 12px 20px;
            border-radius: 20px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            background: rgba(255, 255, 255, 0.1);
            color: white;
            font-size: 1em;
            width: 250px;
        }

        input::placeholder {
            color: rgba(255, 255, 255, 0.5);
        }

        .join-btn {
            background: linear-gradient(135deg, #4caf50 0%, #8bc34a 100%);
            color: white;
            box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4);
        }

        .join-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(76, 175, 80, 0.6);
        }

        .name-input {
            width: 100%;
            margin-bottom: 20px;
        }
    </style>
</head>
<body>
    <div class="lobby-container">
        <div class="emoji">🎂</div>
        <h1>Birthday Party</h1>
        <p style="margin-bottom: 30px; color: #ccc;">Celebrate together, virtually!</p>

        <input type="text" id="name-input" class="name-input" placeholder="Enter your name" required>

        <button class="button create-btn" onclick="createRoom()">Create New Party</button>

        <div class="join-section">
            <h3>Join Existing Party</h3>
            <div class="input-group">
                <input type="text" id="room-code" placeholder="Enter room code">
                <button class="button join-btn" onclick="joinRoom()">Join</button>
            </div>
        </div>
    </div>

    <script src="/socket.io/socket.io.js"></script>
    <script>
        const socket = io();

        function createRoom() {
            const name = document.getElementById('name-input').value.trim();
            if (!name) {
                alert('Please enter your name');
                return;
            }

            socket.emit('create_room', { name }, (response) => {
                if (response.success) {
                    window.location.href = `/room/${response.roomId}?name=${encodeURIComponent(name)}`;
                }
            });
        }

        function joinRoom() {
            const name = document.getElementById('name-input').value.trim();
            const roomCode = document.getElementById('room-code').value.trim();

            if (!name) {
                alert('Please enter your name');
                return;
            }

            if (!roomCode) {
                alert('Please enter room code');
                return;
            }

            window.location.href = `/room/${roomCode}?name=${encodeURIComponent(name)}`;
        }

        // Allow Enter key to join
        document.getElementById('room-code').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') joinRoom();
        });
    </script>
</body>
</html>
```

**Deliverable:** Lobby page with room creation/joining

**Status:** ✅ COMPLETED

---

#### **Step 2.2: Modify Existing Cake Page for Multiplayer**
**What we'll do:**
- Rename `index.html` → `room.html`
- Add Socket.io client library
- Create `client.js` for socket communication
- Add participant list UI (sidebar showing who's in the room)
- Add host controls (assign birthday person button)

**New UI Elements to add to `room.html`:**
```html
<!-- Add before closing </body> tag -->
<div class="participants-panel">
    <h3>Participants 👥</h3>
    <div id="user-list"></div>
</div>

<style>
.participants-panel {
    position: fixed;
    top: 20px;
    right: 20px;
    width: 250px;
    background: rgba(0, 0, 0, 0.7);
    padding: 20px;
    border-radius: 15px;
    border: 2px solid rgba(255, 255, 255, 0.2);
    z-index: 100;
}

.participants-panel h3 {
    margin-bottom: 15px;
    font-size: 1.2em;
}

.user-item {
    padding: 10px;
    margin: 8px 0;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.user-item.host {
    border: 2px solid gold;
}

.user-item.birthday-person {
    border: 2px solid #ff1493;
    background: rgba(255, 20, 147, 0.2);
}

.user-item .name {
    font-size: 0.9em;
}

.assign-btn {
    padding: 5px 10px;
    font-size: 0.8em;
    background: #ff9800;
    border: none;
    border-radius: 5px;
    color: white;
    cursor: pointer;
}

.assign-btn:hover {
    background: #f57c00;
}
</style>

<script src="/socket.io/socket.io.js"></script>
<script src="client.js"></script>
```

**File to create: `client.js`**
```javascript
// Socket.io client for multiplayer functionality
const socket = io();

// Get room ID from URL
const urlParams = new URLSearchParams(window.location.search);
const roomId = window.location.pathname.split('/room/')[1];
const userName = urlParams.get('name') || 'Guest';

let mySocketId = null;
let myRole = 'guest';
let currentRoom = null;

// Join room on load
socket.emit('join_room', { roomId, name: userName });

// Handle successful join
socket.on('room_joined', (data) => {
    mySocketId = socket.id;
    currentRoom = data.room;
    myRole = data.role;

    updateParticipantList(data.room.users);
    console.log('Joined room:', data.room);
});

// Update participant list
function updateParticipantList(users) {
    const userList = document.getElementById('user-list');
    userList.innerHTML = '';

    users.forEach(user => {
        const userDiv = document.createElement('div');
        userDiv.className = 'user-item';

        if (user.role === 'host') userDiv.classList.add('host');
        if (user.isBirthdayPerson) userDiv.classList.add('birthday-person');

        let displayName = user.name;
        if (user.role === 'host') displayName = '👑 ' + displayName;
        if (user.isBirthdayPerson) displayName = '🎂 ' + displayName;

        userDiv.innerHTML = `
            <span class="name">${displayName}</span>
            ${myRole === 'host' && !user.isBirthdayPerson ?
                `<button class="assign-btn" onclick="assignBirthdayPerson('${user.socketId}')">Make 🎂</button>`
                : ''}
        `;

        userList.appendChild(userDiv);
    });
}

// Assign birthday person (host only)
function assignBirthdayPerson(userId) {
    socket.emit('assign_birthday_person', { roomId, userId });
}

// Listen for role updates
socket.on('role_updated', (data) => {
    updateParticipantList(data.users);

    // Update my role
    const me = data.users.find(u => u.socketId === mySocketId);
    if (me && me.isBirthdayPerson) {
        myRole = 'birthdayPerson';
        showNotification(`You are now the birthday person! 🎂`);
    } else {
        myRole = me?.role || 'guest';
    }
});

// Listen for user joined/left
socket.on('user_joined', (data) => {
    updateParticipantList(data.users);
    showNotification(`${data.userName} joined the party!`);
});

socket.on('user_left', (data) => {
    updateParticipantList(data.users);
});

socket.on('birthday_person_left', () => {
    showNotification('Birthday person left. Host can assign a new one.');
});

// Notification helper
function showNotification(message) {
    const statusText = document.getElementById('status-text');
    const originalText = statusText.textContent;
    statusText.textContent = message;
    setTimeout(() => {
        statusText.textContent = originalText;
    }, 3000);
}
```

**Deliverable:** Room page connects to server, shows participant list

**Status:** ✅ COMPLETED

---

#### **Step 2.3: Sync Candle Blow Detection**
**What we'll do:**
- Modify `CandleSystem` class to check if user is birthday person
- Only run MediaPipe/Audio detection if `isBirthdayPerson === true`
- Emit `candle_blown` event when detection triggers
- Listen for `trigger_celebration` event from server
- Trigger confetti/smoke for ALL users simultaneously

**Modify CandleSystem class in `room.html`:**
```javascript
class CandleSystem {
    constructor() {
        // ... existing code ...

        // NEW: Listen for celebration trigger from server
        socket.on('trigger_celebration', (data) => {
            this.celebrateForEveryone(data);
        });
    }

    checkExtinguish() {
        if (!this.isLit) return;

        // NEW: Only detect if I'm the birthday person
        if (myRole !== 'birthdayPerson') {
            return;
        }

        const shouldExtinguish =
            (this.blowConfidence > this.CONFIDENCE_THRESHOLD) ||
            (this.blowConfidence > 5 && this.audioConfidence > 5);

        if (shouldExtinguish) {
            // Don't extinguish locally, ask server first
            socket.emit('candle_blown', {
                roomId: currentRoom.roomId,
                userId: mySocketId
            });
        }
    }

    // NEW: Called when server confirms blow
    celebrateForEveryone(data) {
        if (!this.isLit) return;

        this.isLit = false;
        extinguishFlame();
        this.statusText.textContent = `🎉 ${data.blownByName} blew out the candle!`;

        setTimeout(() => {
            this.resetBtn.style.display = 'block';
        }, 800);

        this.blowConfidence = 0;
        this.audioConfidence = 0;
    }

    reset() {
        // Only host can relight
        if (myRole === 'host') {
            socket.emit('relight_candle', { roomId: currentRoom.roomId });
        } else {
            alert('Only the host can light the candle again');
        }
    }
}

// Listen for relight from server
socket.on('candle_relit', () => {
    isFlameVisible = true;
    lightFlame();
    const resetBtn = document.getElementById('reset-btn');
    resetBtn.style.display = 'none';
    document.getElementById('status-text').textContent = 'Ready! Blow toward the camera to extinguish the flame.';
});
```

**Add to `server.js`:**
```javascript
// Handle candle blown
socket.on('candle_blown', (data) => {
    const { roomId, userId } = data;
    const room = roomManager.getRoom(roomId);

    // Validate: Is this user the birthday person?
    if (userId !== room.birthdayPersonId) {
        console.warn('Unauthorized blow attempt from', userId);
        return;
    }

    // Is candle already out?
    if (!room.cakeState.isLit) {
        console.warn('Candle already extinguished');
        return;
    }

    // Update state
    room.cakeState.isLit = false;
    room.cakeState.blownBy = userId;
    room.cakeState.blownAt = Date.now();

    const user = room.users.find(u => u.socketId === userId);

    // Broadcast to EVERYONE in room
    io.to(roomId).emit('trigger_celebration', {
        blownBy: userId,
        blownByName: user.name,
        timestamp: Date.now()
    });
});

// Handle relight
socket.on('relight_candle', (data) => {
    const { roomId } = data;
    const room = roomManager.getRoom(roomId);

    // Validate: Is requester the host?
    if (socket.id !== room.hostId) {
        return;
    }

    room.cakeState.isLit = true;
    room.cakeState.blownBy = null;
    room.cakeState.blownAt = null;

    io.to(roomId).emit('candle_relit');
});
```

**Deliverable:** Birthday person blows candle → everyone sees it instantly

**Status:** ✅ COMPLETED

---

#### **Step 2.4: Add "Light Again" Sync**
**What we'll do:**
- Modify reset button to only work for host
- Emit `relight_candle` event
- Server broadcasts `candle_relit` to all
- All clients run `lightFlame()` simultaneously

**Already implemented in Step 2.3 above**

**Deliverable:** Host can restart the celebration

**Status:** ✅ COMPLETED

---

## ✅ PHASE 2 COMPLETE!

**All Phase 2 features successfully implemented and tested:**
- ✅ Lobby UI for creating/joining rooms
- ✅ Room.html with multiplayer cake synchronization
- ✅ Participant list with role indicators
- ✅ Host-only birthday person assignment
- ✅ Real-time candle blow synchronization with confetti
- ✅ Reset candle functionality
- ✅ Proper disconnect and host transfer handling

**See [PHASE2_COMPLETE.md](PHASE2_COMPLETE.md) for detailed documentation.**

**Fixed Bugs:**
- Room deletion on redirect (documented in [BUG_FIX.md](BUG_FIX.md))
- Candle blow not syncing (documented in [SYNC_FIX.md](SYNC_FIX.md))

---

### **PHASE 3: Video Integration** ⏱️ Estimated: 5-6 hours

#### **Step 3.1: Choose & Set Up Video SDK**
**Recommendation: Daily.co** (easiest to integrate)

**What we'll do:**
1. Sign up for Daily.co free account at https://www.daily.co/
2. Get API key from dashboard
3. Add Daily.co script to `room.html`
4. Initialize video call when joining room

**Add to `room.html` in `<head>`:**
```html
<script src="https://unpkg.com/@daily-co/daily-js"></script>
```

**Create new file: `videoManager.js`**
```javascript
class VideoManager {
    constructor(roomId) {
        this.roomId = roomId;
        this.callFrame = null;
        this.participants = new Map();
    }

    async initialize() {
        // Create Daily.co call frame
        this.callFrame = window.DailyIframe.createFrame({
            showLeaveButton: true,
            iframeStyle: {
                position: 'relative',
                width: '100%',
                height: '100%',
                border: 'none'
            }
        });

        // Listen for participant events
        this.callFrame
            .on('joined-meeting', this.handleJoinedMeeting.bind(this))
            .on('participant-joined', this.handleParticipantJoined.bind(this))
            .on('participant-left', this.handleParticipantLeft.bind(this));

        // Join the Daily.co room
        await this.callFrame.join({
            url: `https://YOUR-DOMAIN.daily.co/${this.roomId}`
        });
    }

    handleJoinedMeeting(event) {
        console.log('Joined video call', event);
    }

    handleParticipantJoined(event) {
        console.log('Participant joined video', event.participant);
        this.updateVideoGrid();
    }

    handleParticipantLeft(event) {
        console.log('Participant left video', event.participant);
        this.updateVideoGrid();
    }

    updateVideoGrid() {
        // Will implement in Step 3.2
    }

    destroy() {
        if (this.callFrame) {
            this.callFrame.leave();
            this.callFrame.destroy();
        }
    }
}

// Initialize video when room is joined
let videoManager;
socket.on('room_joined', (data) => {
    // ... existing code ...

    // Initialize video
    videoManager = new VideoManager(data.room.roomId);
    videoManager.initialize();
});
```

**Alternative: PeerJS (Open Source)**
If you prefer not to use a third-party service:
```bash
npm install peerjs
```

**Deliverable:** Video calls work between participants

**Status:** 🔲 Not Started

---

#### **Step 3.2: Design Video Layout**
**What we'll do:**
- Split screen: 70% cake canvas, 30% video grid
- Stack video tiles vertically in sidebar
- Highlight birthday person's video (gold border + 🎂 icon)
- Add mute/camera toggle buttons

**Modify `room.html` structure:**
```html
<style>
    body {
        margin: 0;
        padding: 0;
        overflow: hidden;
    }

    .party-container {
        display: flex;
        height: 100vh;
        width: 100vw;
    }

    .cake-section {
        flex: 0 0 70%;
        position: relative;
    }

    #canvas-container {
        width: 100%;
        height: 100%;
        position: absolute;
        top: 0;
        left: 0;
    }

    .video-section {
        flex: 0 0 30%;
        background: rgba(15, 12, 41, 0.95);
        display: flex;
        flex-direction: column;
        padding: 20px;
        overflow-y: auto;
    }

    .video-grid {
        display: flex;
        flex-direction: column;
        gap: 15px;
    }

    .video-tile {
        position: relative;
        border: 2px solid rgba(255, 255, 255, 0.2);
        border-radius: 12px;
        overflow: hidden;
        background: #000;
        aspect-ratio: 4/3;
    }

    .video-tile video {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .video-tile.birthday-person {
        border: 3px solid gold;
        box-shadow: 0 0 20px rgba(255, 215, 0, 0.6);
    }

    .video-tile .name-tag {
        position: absolute;
        bottom: 10px;
        left: 10px;
        background: rgba(0, 0, 0, 0.7);
        padding: 5px 10px;
        border-radius: 5px;
        font-size: 0.9em;
    }

    .video-tile .birthday-badge {
        position: absolute;
        top: 10px;
        right: 10px;
        font-size: 1.5em;
    }

    /* Mobile responsive */
    @media (max-width: 768px) {
        .party-container {
            flex-direction: column;
        }

        .cake-section {
            flex: 0 0 60%;
        }

        .video-section {
            flex: 0 0 40%;
            padding: 10px;
        }

        .video-grid {
            flex-direction: row;
            flex-wrap: wrap;
        }

        .video-tile {
            flex: 0 0 calc(50% - 10px);
        }
    }
</style>

<div class="party-container">
    <div class="cake-section">
        <div id="canvas-container"></div>

        <!-- UI overlay stays here -->
        <div class="ui-overlay">
            <!-- ... existing UI ... -->
        </div>
    </div>

    <div class="video-section">
        <h2 style="margin-bottom: 20px;">Party Room 🎉</h2>

        <!-- Participants list -->
        <div class="participants-panel" style="position: relative; margin-bottom: 20px;">
            <h3>Participants 👥</h3>
            <div id="user-list"></div>
        </div>

        <!-- Video grid -->
        <div class="video-grid" id="video-grid"></div>
    </div>
</div>
```

**Update `videoManager.js` to render video tiles:**
```javascript
updateVideoGrid() {
    const videoGrid = document.getElementById('video-grid');
    const participants = this.callFrame.participants();

    videoGrid.innerHTML = '';

    Object.values(participants).forEach(participant => {
        if (participant.local || participant.video) {
            const tile = document.createElement('div');
            tile.className = 'video-tile';
            tile.id = `video-${participant.session_id}`;

            // Check if this is the birthday person
            const user = currentRoom.users.find(u => u.name === participant.user_name);
            if (user && user.isBirthdayPerson) {
                tile.classList.add('birthday-person');
                tile.innerHTML += '<div class="birthday-badge">🎂</div>';
            }

            tile.innerHTML += `
                <video autoplay playsinline id="video-element-${participant.session_id}"></video>
                <div class="name-tag">${participant.user_name || 'Guest'}</div>
            `;

            videoGrid.appendChild(tile);

            // Attach video track
            const videoElement = document.getElementById(`video-element-${participant.session_id}`);
            if (participant.video && participant.videoTrack) {
                videoElement.srcObject = new MediaStream([participant.videoTrack]);
            }
        }
    });
}
```

**Deliverable:** Professional video grid layout

**Status:** 🔲 Not Started

---

#### **Step 3.3: Sync Video with Roles**
**What we'll do:**
- When user joins room, pass their name to Daily.co
- Display participant name below video
- Show 🎂 icon on birthday person's video
- Update UI when roles change

**Modify video initialization:**
```javascript
async initialize(userName) {
    this.callFrame = window.DailyIframe.createFrame({
        showLeaveButton: true,
        userName: userName, // Pass user's name
        iframeStyle: {
            position: 'relative',
            width: '100%',
            height: '100%',
            border: 'none'
        }
    });

    // ... rest of code
}
```

**Listen for role updates and refresh video grid:**
```javascript
socket.on('role_updated', (data) => {
    updateParticipantList(data.users);

    // Update video grid to show birthday person badge
    if (videoManager) {
        videoManager.updateVideoGrid();
    }

    const me = data.users.find(u => u.socketId === mySocketId);
    if (me && me.isBirthdayPerson) {
        myRole = 'birthdayPerson';
        showNotification(`You are now the birthday person! 🎂 Blow the candle!`);
    }
});
```

**Deliverable:** Video tiles update when birthday person is assigned

**Status:** 🔲 Not Started

---

### **PHASE 4: Polish & Deploy** ⏱️ Estimated: 3-4 hours

#### **Step 4.1: Error Handling**
**What we'll do:**
- Add connection status indicator
- Handle MediaPipe load failures → show manual "Blow Candle" button
- Handle socket disconnections → attempt reconnect
- Show toast notifications for events

**Add to `room.html`:**
```javascript
// Connection status indicator
const connectionStatus = document.createElement('div');
connectionStatus.id = 'connection-status';
connectionStatus.style = `
    position: fixed;
    top: 10px;
    left: 10px;
    padding: 8px 15px;
    background: rgba(76, 175, 80, 0.9);
    border-radius: 20px;
    font-size: 0.9em;
    z-index: 1000;
`;
connectionStatus.textContent = '🟢 Connected';
document.body.appendChild(connectionStatus);

// Socket connection events
socket.on('connect', () => {
    connectionStatus.textContent = '🟢 Connected';
    connectionStatus.style.background = 'rgba(76, 175, 80, 0.9)';
});

socket.on('disconnect', () => {
    connectionStatus.textContent = '🔴 Disconnected';
    connectionStatus.style.background = 'rgba(244, 67, 54, 0.9)';
});

socket.on('reconnecting', () => {
    connectionStatus.textContent = '🟡 Reconnecting...';
    connectionStatus.style.background = 'rgba(255, 152, 0, 0.9)';
});

// MediaPipe fallback
async function initFaceMesh() {
    try {
        // ... existing MediaPipe code
    } catch (error) {
        console.error('MediaPipe failed:', error);
        showManualBlowButton();
    }
}

function showManualBlowButton() {
    const manualBtn = document.createElement('button');
    manualBtn.textContent = 'Blow Candle (Manual)';
    manualBtn.className = 'reset-button';
    manualBtn.style.display = 'block';
    manualBtn.style.background = 'linear-gradient(135deg, #2196F3 0%, #3F51B5 100%)';
    manualBtn.onclick = () => {
        if (myRole === 'birthdayPerson') {
            socket.emit('candle_blown', {
                roomId: currentRoom.roomId,
                userId: mySocketId
            });
        }
    };
    document.querySelector('.ui-overlay').appendChild(manualBtn);
}

// Toast notifications
function showToast(message, duration = 3000) {
    const toast = document.createElement('div');
    toast.style = `
        position: fixed;
        bottom: 30px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 15px 30px;
        border-radius: 10px;
        font-size: 1em;
        z-index: 10000;
        animation: slideUp 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideDown 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideUp {
        from { bottom: -50px; opacity: 0; }
        to { bottom: 30px; opacity: 1; }
    }
    @keyframes slideDown {
        from { bottom: 30px; opacity: 1; }
        to { bottom: -50px; opacity: 0; }
    }
`;
document.head.appendChild(style);
```

**Deliverable:** App handles errors gracefully

**Status:** 🔲 Not Started

---

#### **Step 4.2: Mobile Optimization**
**What we'll do:**
- Test on mobile browsers
- Adjust particle counts for performance
- Ensure touch controls work
- Optimize MediaPipe for mobile

**Add to `room.html`:**
```javascript
// Detect mobile device
const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

// Reduce particles on mobile
function createConfetti() {
    const confettiCount = isMobile ? 50 : 100; // Reduced for mobile
    // ... rest of confetti code
}

// Reduce sprinkles on initial render
if (isMobile) {
    addConfetti(5, 3.5, 1.75, 100); // Instead of 200
    addConfetti(3.5, 3, 5, 50);     // Instead of 100
}

// Adjust camera for mobile viewport
if (isMobile && window.innerWidth < window.innerHeight) {
    // Portrait mode - zoom out more
    camera.position.set(0, 10, 30);
}
```

**Deliverable:** Works smoothly on mobile browsers

**Status:** 🔲 Not Started

---

#### **Step 4.3: Deploy Backend**
**Recommendation: Railway** (https://railway.app/)

**What we'll do:**
1. Create `Procfile` or use Railway auto-detection
2. Add `.env` variables
3. Push to GitHub
4. Deploy on Railway

**Create `.env.example`:**
```
PORT=3000
NODE_ENV=production
DAILY_API_KEY=your_daily_api_key_here
```

**Update `server.js` to use environment variables:**
```javascript
require('dotenv').config();
const PORT = process.env.PORT || 3000;

// ... rest of server code

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
```

**Deployment steps:**
```bash
# 1. Commit everything
git add .
git commit -m "Add multiplayer video party features"
git push origin main

# 2. Sign up for Railway at https://railway.app/
# 3. Create new project from GitHub repo
# 4. Add environment variables in Railway dashboard
# 5. Deploy automatically happens
```

**Update frontend to point to production:**
```javascript
// In client.js
const socket = io(process.env.NODE_ENV === 'production'
    ? 'https://your-app.railway.app'
    : 'http://localhost:3000'
);
```

**Deliverable:** Backend live at production URL

**Status:** 🔲 Not Started

---

#### **Step 4.4: Deploy Frontend**
**What we'll do:**
- Update Vercel deployment
- Point frontend to production backend URL
- Test end-to-end with real users

**Update environment variables in Vercel:**
```bash
# In Vercel dashboard, add:
VITE_BACKEND_URL=https://your-app.railway.app
```

**Test checklist:**
- [ ] Room creation works
- [ ] Multiple users can join
- [ ] Video calls connect
- [ ] Host can assign birthday person
- [ ] Birthday person can blow candle
- [ ] All users see confetti simultaneously
- [ ] Host can relight candle
- [ ] Mobile browsers work

**Deliverable:** Full app live and shareable

**Status:** 🔲 Not Started

---

## 📊 **Progress Tracker**

| Phase | Status | Started | Completed |
|-------|--------|---------|-----------|
| **Phase 1: Backend** | 🔲 Not Started | - | - |
| Step 1.1 | 🔲 | - | - |
| Step 1.2 | 🔲 | - | - |
| Step 1.3 | 🔲 | - | - |
| **Phase 2: Frontend** | 🔲 Not Started | - | - |
| Step 2.1 | 🔲 | - | - |
| Step 2.2 | 🔲 | - | - |
| Step 2.3 | 🔲 | - | - |
| Step 2.4 | 🔲 | - | - |
| **Phase 3: Video** | 🔲 Not Started | - | - |
| Step 3.1 | 🔲 | - | - |
| Step 3.2 | 🔲 | - | - |
| Step 3.3 | 🔲 | - | - |
| **Phase 4: Deploy** | 🔲 Not Started | - | - |
| Step 4.1 | 🔲 | - | - |
| Step 4.2 | 🔲 | - | - |
| Step 4.3 | 🔲 | - | - |
| Step 4.4 | 🔲 | - | - |

---

## 🎯 **Next Action**

**Ready to start Step 1.1: Set Up Node.js Server**

Say "Let's start" to begin! 🚀
