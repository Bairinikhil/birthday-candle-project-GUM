// Multiplayer Birthday Cake Server
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');
const RoomManager = require('./roomManager');
const LiveKitManager = require('./livekitManager');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Update with your Vercel domain in production
    methods: ['GET', 'POST']
  }
});

const roomManager = new RoomManager();
const PORT = process.env.PORT || 3001;

// Initialize LiveKit
const livekitManager = new LiveKitManager(
  process.env.LIVEKIT_API_KEY,
  process.env.LIVEKIT_API_SECRET
);

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from parent directory (login.html, room.html, etc.)
app.use(express.static(path.join(__dirname, '..')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    rooms: roomManager.rooms.size,
    uptime: process.uptime()
  });
});

// Room info API — used by the join page to show "You're invited to X's birthday"
app.get('/api/room/:roomId', (req, res) => {
  const id = req.params.roomId.toUpperCase();
  console.log(`[API] GET /api/room/${id} — rooms in memory: [${Array.from(roomManager.rooms.keys()).join(', ')}]`);
  const info = roomManager.getRoomInfo(id);
  if (!info) {
    return res.status(404).json({ error: 'Room not found or expired' });
  }
  res.json(info);
});

// Shareable link: /room/:roomId serves the join page
app.get('/room/:roomId', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'join.html'));
});

// Socket.io connection handler
io.on('connection', (socket) => {
  console.log(`[Connected] Socket ${socket.id}`);

  // Event: Create Room
  socket.on('create-room', ({ userName, birthdayAge }) => {
    const room = roomManager.createRoom(socket.id, userName, birthdayAge);
    socket.join(room.id);

    socket.emit('room-created', {
      success: true,
      roomId: room.id,
      roomData: roomManager.getRoomData(room.id)
    });

    console.log(`[Event] create-room: ${userName} created ${room.id}`);
  });

  // Event: Join Room
  socket.on('join-room', ({ roomId, userName }) => {
    const result = roomManager.joinRoom(roomId, socket.id, userName);

    if (!result.success) {
      socket.emit('join-error', { error: result.error });
      return;
    }

    socket.join(roomId);

    // Notify the user who joined
    socket.emit('room-joined', {
      success: true,
      roomId,
      roomData: roomManager.getRoomData(roomId)
    });

    // Notify everyone in the room about new user
    io.to(roomId).emit('user-joined', {
      roomData: roomManager.getRoomData(roomId),
      newUser: {
        socketId: socket.id,
        name: userName
      }
    });

    console.log(`[Event] join-room: ${userName} joined ${roomId}`);
  });

  // Event: Request LiveKit Token
  socket.on('request-livekit-token', async ({ roomId, userName }) => {
    try {
      const token = await livekitManager.generateToken(
        roomId,
        userName,
        socket.id
      );

      socket.emit('livekit-token', {
        token,
        url: process.env.LIVEKIT_URL
      });

      console.log(`[Event] livekit-token: Generated for ${userName} in ${roomId}`);
    } catch (error) {
      console.error('❌ Error generating LiveKit token:', error);
      socket.emit('error', { message: 'Failed to generate video token' });
    }
  });

  // Event: Update Setup Stage
  socket.on('update-setup-stage', ({ roomId, stage }) => {
    const room = roomManager.getRoom(roomId);

    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can update setup stage' });
      return;
    }

    room.setupStage = stage;

    io.to(roomId).emit('setup-stage-updated', {
      stage,
      roomData: roomManager.getRoomData(roomId)
    });

    console.log(`[Event] update-setup-stage: ${stage} in ${roomId}`);
  });

  // Event: Set Cake Type
  socket.on('set-cake-type', ({ roomId, cakeType }) => {
    const room = roomManager.getRoom(roomId);

    // Only host can set cake type
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can set cake type' });
      return;
    }

    room.cakeType = cakeType;
    
    // Notify all users in room
    io.to(roomId).emit('cake-type-set', {
      cakeType: cakeType,
      roomData: roomManager.getRoomData(roomId)
    });

    console.log(`[Event] set-cake-type: ${cakeType} in ${roomId}`);
  });

  // Event: Set Birthday Person
  socket.on('set-birthday-person', ({ roomId, targetSocketId }) => {
    const room = roomManager.getRoom(roomId);

    // Only host can set birthday person
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can set birthday person' });
      return;
    }

    const result = roomManager.setBirthdayPerson(roomId, targetSocketId);

    if (result.success) {
      // Notify all users in room
      io.to(roomId).emit('birthday-person-set', {
        roomData: roomManager.getRoomData(roomId),
        birthdayPerson: targetSocketId
      });

      console.log(`[Event] set-birthday-person: ${targetSocketId} in ${roomId}`);
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  // Event: Ready to Blow (starts countdown on all screens)
  socket.on('ready-to-blow', ({ roomId }) => {
    console.log(`[Event] ready-to-blow received from ${socket.id} for room ${roomId}`);
    
    const room = roomManager.getRoom(roomId);
    
    if (!room) {
      console.log(`[Error] Room ${roomId} not found`);
      socket.emit('error', { message: 'Room not found' });
      return;
    }
    
    console.log(`[Debug] Room birthdayPerson: ${room.birthdayPerson}, socket.id: ${socket.id}`);

    if (!room.birthdayPerson) {
      socket.emit('error', { message: 'Choose a birthday person first' });
      return;
    }

    const canStartCountdown =
      room.birthdayPerson === socket.id || room.host === socket.id;
    if (!canStartCountdown) {
      console.log(`[Error] Not allowed to start countdown. birthdayPerson=${room.birthdayPerson}, host=${room.host}, got ${socket.id}`);
      socket.emit('error', { message: 'Only the birthday person or host can start the countdown' });
      return;
    }

    // Don't allow if candle already blown
    if (room.candleBlown) {
      console.log(`[Error] Candle already blown`);
      socket.emit('error', { message: 'Candle already blown' });
      return;
    }

    console.log(`[Event] ready-to-blow: Starting countdown in ${roomId}`);

    // Broadcast countdown start to ALL users in room
    io.to(roomId).emit('countdown-start');
    console.log(`[Broadcast] countdown-start sent to room ${roomId}`);

    // Send countdown ticks: 3, 2, 1, BLOW!
    setTimeout(() => {
      io.to(roomId).emit('countdown-tick', { number: 3 });
      console.log(`[Broadcast] countdown-tick: 3`);
    }, 0);
    setTimeout(() => {
      io.to(roomId).emit('countdown-tick', { number: 2 });
      console.log(`[Broadcast] countdown-tick: 2`);
    }, 1000);
    setTimeout(() => {
      io.to(roomId).emit('countdown-tick', { number: 1 });
      console.log(`[Broadcast] countdown-tick: 1`);
    }, 2000);
    setTimeout(() => {
      io.to(roomId).emit('countdown-tick', { number: 0, text: 'BLOW!' });
      console.log(`[Broadcast] countdown-tick: BLOW!`);
    }, 3000);
    setTimeout(() => {
      io.to(roomId).emit('countdown-end');
      console.log(`[Broadcast] countdown-end`);
    }, 3500);
  });

  // Event: Blow Candle (supports multiple candles)
  socket.on('blow-candle', ({ roomId }) => {
    const result = roomManager.blowCandle(roomId, socket.id);

    if (result.success) {
      // Broadcast to ALL users in room (including sender)
      io.to(roomId).emit('candle-blown', {
        roomData: roomManager.getRoomData(roomId),
        blownBy: socket.id,
        candlesBlown: result.candlesBlown,
        totalCandles: result.totalCandles,
        blownThisTime: result.blownThisTime,
        allBlown: result.candlesBlown >= result.totalCandles
      });

      console.log(`[Event] blow-candle: ${socket.id} in ${roomId} (${result.candlesBlown}/${result.totalCandles})`);
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  // Event: Reset Candle
  socket.on('reset-candle', ({ roomId }) => {
    const room = roomManager.getRoom(roomId);

    // Only host can reset
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can reset candle' });
      return;
    }

    const result = roomManager.resetCandle(roomId);

    if (result.success) {
      io.to(roomId).emit('candle-reset', {
        roomData: roomManager.getRoomData(roomId)
      });

      console.log(`[Event] reset-candle in ${roomId}`);
    }
  });

  // Event: Send Chat Message (optional feature)
  socket.on('send-message', ({ roomId, message }) => {
    const roomData = roomManager.getRoomBySocket(socket.id);

    if (roomData) {
      const user = roomData.room.users.get(socket.id);
      io.to(roomId).emit('new-message', {
        from: user.name,
        message,
        timestamp: Date.now()
      });
    }
  });

  // Event: Disconnect
  socket.on('disconnect', () => {
    const result = roomManager.leaveRoom(socket.id);

    if (result) {
      const { roomId, user, room } = result;

      // Notify remaining users
      io.to(roomId).emit('user-left', {
        roomData: roomManager.getRoomData(roomId),
        leftUser: {
          socketId: socket.id,
          name: user.name
        }
      });

      // If host changed, notify
      if (room.host !== socket.id && room.users.size > 0) {
        io.to(roomId).emit('host-changed', {
          newHost: room.host,
          roomData: roomManager.getRoomData(roomId)
        });
      }

      console.log(`[Disconnected] ${user.name} from ${roomId}`);
    } else {
      console.log(`[Disconnected] Socket ${socket.id} (not in room)`);
    }
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   🎂 GUM Birthday Server Running 🎂   ║
╠════════════════════════════════════════╣
║  Port: ${PORT}                        ║
║  WebSocket: ws://localhost:${PORT}     ║
║  Health: http://localhost:${PORT}/health ║
╚════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Shutdown] Closing server...');
  server.close(() => {
    console.log('[Shutdown] Server closed');
    process.exit(0);
  });
});
