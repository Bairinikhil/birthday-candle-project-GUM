# 🐛 Bug Fix: "Room Not Found" Issue

## Problem
When creating a room in lobby.html and joining from another tab, users got "Room not found" error.

## Root Cause
1. User clicks "Create Room" in `lobby.html`
2. Lobby creates Socket.io connection and emits `create-room`
3. Server creates room tied to lobby's socket ID
4. Lobby redirects to `room.html`
5. **Lobby socket disconnects during redirect**
6. Server deletes room (last user left)
7. Room.html loads with new socket ID
8. Tries to join deleted room → "Room not found"

## Solution
**Deferred Room Creation**: Don't create the socket in lobby, create it in room.html

### Changes Made:

**lobby.html:**
- Removed Socket.io connection entirely
- Now only stores user info in `sessionStorage`:
  ```javascript
  sessionStorage.setItem('userName', 'Dad');
  sessionStorage.setItem('action', 'create'); // or 'join'
  sessionStorage.setItem('roomId', 'ABC123'); // only for join
  ```
- Immediately redirects to `room.html`

**room.html:**
- Reads `action` from sessionStorage
- If `action === 'create'`: Emits `create-room` event
- If `action === 'join'`: Emits `join-room` event
- Socket stays alive throughout the session
- Updates sessionStorage with room ID after creation

## Flow After Fix

### Creating Room:
1. User enters name in lobby → Clicks "Create Room"
2. Lobby stores `{ userName: 'Dad', action: 'create' }`
3. Redirects to room.html
4. Room.html connects socket
5. Emits `create-room` with userName
6. Server creates room, returns room ID
7. Room.html updates UI with room code
8. Socket stays connected ✅

### Joining Room:
1. User enters name + room code → Clicks "Join"
2. Lobby stores `{ userName: 'Sarah', roomId: 'ABC123', action: 'join' }`
3. Redirects to room.html
4. Room.html connects socket
5. Emits `join-room` with roomId and userName
6. Server adds user to existing room
7. Room.html updates UI
8. Both sockets connected ✅

## Testing
After fix:
```bash
# Terminal 1: Server should show
[Room Created] ABC123 by Dad
[User Joined] Sarah joined room ABC123

# Not this anymore:
# [Room Deleted] ABC123 (empty)  ❌
```

## Files Modified
- `lobby.html` - Removed Socket.io, simplified to data storage + redirect
- `room.html` - Added logic to create OR join based on sessionStorage

---

**Status**: ✅ Fixed and deployed
