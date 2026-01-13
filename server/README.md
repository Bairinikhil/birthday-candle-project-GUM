# 🎂 GUM Birthday Server - Phase 1 Complete

## What's Built

A complete multiplayer backend using **Socket.io** for real-time communication between birthday party participants.

## Server Features

### ✅ Room Management
- **Create rooms** with unique 6-character codes (e.g., `A3B7C9`)
- **Join rooms** with validation (max 10 users per room)
- **Auto-cleanup** when last user leaves
- **Host transfer** when host disconnects

### ✅ Role System
- **Host**: Creates room, assigns birthday person, can reset candle
- **Guest**: Joins room, watches celebration
- **Birthday Person**: Only person who can blow the candle

### ✅ Candle Detection Sync
- Only birthday person can trigger candle blow
- Event broadcasts to **ALL** users simultaneously
- Everyone sees confetti at the same time
- Host can reset for another attempt

### ✅ Real-time Events
The server handles these Socket.io events:

| Event | Who Can Use | What Happens |
|-------|-------------|--------------|
| `create-room` | Anyone | Creates new room, returns room ID |
| `join-room` | Anyone | Joins existing room |
| `set-birthday-person` | Host only | Assigns birthday role |
| `blow-candle` | Birthday person only | Triggers celebration for everyone |
| `reset-candle` | Host only | Resets candle state |
| `disconnect` | Auto | Handles user leaving, transfers host if needed |

## File Structure

```
server/
├── server.js           ← Main Socket.io server (port 3001)
├── roomManager.js      ← Room state management logic
├── package.json        ← Dependencies (Express, Socket.io, CORS)
├── .gitignore          ← Excludes node_modules
└── README.md           ← This file
```

## How to Run

### Development
```bash
cd server
npm start
```

Server runs on: `http://localhost:3001`

WebSocket endpoint: `ws://localhost:3001`

### Health Check
```bash
curl http://localhost:3001/health
```

Response:
```json
{
  "status": "healthy",
  "rooms": 0,
  "uptime": 123.45
}
```

## Technical Details

### Room State Structure
```javascript
{
  id: "A3B7C9",              // 6-char room code
  host: "socket_xyz",        // Host socket ID
  users: Map {               // All participants
    "socket_xyz" => {
      socketId: "socket_xyz",
      name: "Dad",
      role: "host",          // or "guest"
      joinedAt: 1234567890
    }
  },
  birthdayPerson: "socket_abc",  // Who can blow candle
  candleBlown: false,            // Celebration state
  createdAt: 1234567890
}
```

### Security Features
- **Host-only actions**: Only host can assign birthday person or reset
- **Birthday person validation**: Server rejects blow attempts from non-birthday users
- **Room capacity**: Maximum 10 users per room
- **Auto-cleanup**: Empty rooms are deleted automatically

## Next Steps (Phase 2)

Phase 1 is **COMPLETE**. Next up:

1. Create lobby page (create/join UI)
2. Modify existing cake page to connect to this server
3. Add participant list UI
4. Sync candle blow with existing AI detection

See [ACTION_PLAN.md](../ACTION_PLAN.md) for full roadmap.

## Dependencies

- **Express** `^4.18.2` - HTTP server
- **Socket.io** `^4.6.1` - Real-time WebSocket communication
- **CORS** `^2.8.5` - Cross-origin resource sharing

## Environment

- Node.js 14+
- Port: 3001 (configurable via `PORT` env variable)
