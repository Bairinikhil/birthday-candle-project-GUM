# 🚀 Quick Start Guide - GUM Multiplayer Birthday Cake

## Prerequisites
- Node.js installed
- Modern web browser (Chrome, Firefox, Edge)
- Microphone and camera permissions

## Starting the Server

```bash
cd E:\GUM\server
npm start
```

You should see:
```
╔════════════════════════════════════════╗
║   🎂 GUM Birthday Server Running 🎂   ║
╠════════════════════════════════════════╣
║  Port: 3001                        ║
║  WebSocket: ws://localhost:3001     ║
║  Health: http://localhost:3001/health ║
╚════════════════════════════════════════╝
```

## Testing Multiplayer (Same Computer)

### Option 1: Two Browser Tabs

**Tab 1 - Host:**
1. Open `E:\GUM\lobby.html` in Chrome
2. Enter name: "Mom"
3. Click "Create Party Room"
4. Copy the room code (e.g., `A3B7C9`)

**Tab 2 - Guest:**
1. Open `E:\GUM\lobby.html` in a new tab
2. Enter name: "Sarah"
3. Paste room code: `A3B7C9`
4. Click "Join Party"

### Option 2: Two Different Browsers

**Browser 1 (Chrome) - Host:**
1. Open `E:\GUM\lobby.html`
2. Create room

**Browser 2 (Firefox/Edge) - Guest:**
1. Open `E:\GUM\lobby.html`
2. Join with room code

## In the Party Room

### As Host (First Person):
1. You'll see a crown 👑 next to your name
2. Click on any participant to make them birthday person
3. Watch as they blow the candle
4. Click "Light Again" to reset

### As Birthday Person:
1. You'll have a golden glow around your name
2. Instructions say "You are the birthday person!"
3. Position face in front of camera
4. Blow or make "O" mouth shape
5. Everyone sees confetti!

### As Guest:
1. Wait for host to assign birthday person
2. Watch the cake together
3. See confetti when birthday person blows

## Testing on Network (Multiple Devices)

### Find Your Local IP:
**Windows:**
```bash
ipconfig
```
Look for `IPv4 Address` (e.g., `192.168.1.100`)

**Mac/Linux:**
```bash
ifconfig | grep "inet "
```

### Update SERVER_URL:

**In `lobby.html` (line ~307):**
```javascript
const SERVER_URL = 'http://192.168.1.100:3001';
```

**In `room.html` (line ~975):**
```javascript
const SERVER_URL = 'http://192.168.1.100:3001';
```

### Access from Other Devices:
- **Phone**: Open `http://192.168.1.100:8000/lobby.html` (use HTTP server)
- **Laptop**: Same URL in browser
- Everyone must be on same WiFi network

## Serving HTML Files

The HTML files need to be served via HTTP (not file://):

**Option 1: Python (Recommended):**
```bash
cd E:\GUM
python -m http.server 8000
```
Then open: `http://localhost:8000/lobby.html`

**Option 2: Node.js:**
```bash
npm install -g http-server
cd E:\GUM
http-server -p 8000
```

**Option 3: VS Code:**
- Install "Live Server" extension
- Right-click `lobby.html` → "Open with Live Server"

## Troubleshooting

### "Disconnected from server"
- Check if server is running: `curl http://localhost:3001/health`
- Restart server: `cd server && npm start`

### "Room not found"
- Room code is case-sensitive
- Codes expire when last person leaves
- Create new room if expired

### Camera/Mic not working
- Allow permissions when browser prompts
- Check browser settings → Privacy → Camera/Microphone
- Close other apps using camera (Zoom, Teams)

### Candle won't blow
- Make sure you're assigned as birthday person (golden glow)
- Face must be detected (Face: ✓ indicator)
- Try making exaggerated "O" mouth shape
- Speak or blow into microphone

### Confetti not showing for everyone
- Check browser console for errors (F12)
- Ensure all users are in same room
- Birthday person must be assigned first

## Port Already in Use

If port 3001 is taken:

**Kill process:**
```bash
# Windows
netstat -ano | findstr :3001
taskkill //PID <PID_NUMBER> //F

# Mac/Linux
lsof -ti:3001 | xargs kill
```

**Or change port in:**
- `server/server.js` (line 13): `const PORT = 3002`
- `lobby.html` (line 307): `SERVER_URL = 'http://localhost:3002'`
- `room.html` (line 975): `SERVER_URL = 'http://localhost:3002'`

## File Structure

```
E:\GUM\
├── lobby.html          ← Start here (create/join rooms)
├── room.html           ← Multiplayer cake room
├── index.html          ← Original single-player (still works)
├── server/
│   ├── server.js       ← Socket.io server
│   ├── roomManager.js  ← Room logic
│   └── package.json    ← Dependencies
├── ACTION_PLAN.md      ← Full roadmap
├── PHASE2_COMPLETE.md  ← What we just built
└── QUICKSTART.md       ← This file
```

## Demo Flow (For Presentation)

1. **Start server** in terminal
2. **Open lobby** in Browser 1
3. **Create room** as "Host"
4. **Copy room code**, show it on screen
5. **Open lobby** in Browser 2
6. **Join room** as "Birthday Kid"
7. **Switch to Browser 1**, click "Birthday Kid" to assign
8. **Switch to Browser 2**, blow the candle
9. **Show both browsers** - confetti appears simultaneously!
10. **Browser 1** - Click "Light Again"
11. Both candles relight together

## Next Steps

- **Phase 3**: Add video chat (see friends' faces)
- **Phase 4**: Polish and deploy to production

---

**Questions?** Check [PHASE2_COMPLETE.md](PHASE2_COMPLETE.md) for technical details.
