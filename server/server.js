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
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const roomManager = new RoomManager();
const PORT = process.env.PORT || 3001;

// Track which room each socket is in so disconnect can find it fast
const socketRoomMap = new Map(); // socketId -> roomId

const livekitManager = new LiveKitManager(
  process.env.LIVEKIT_API_KEY,
  process.env.LIVEKIT_API_SECRET
);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', uptime: process.uptime() });
});

app.get('/api/room/:roomId', async (req, res) => {
  const id = req.params.roomId.toUpperCase();
  const info = await roomManager.getRoomInfo(id);
  if (!info) return res.status(404).json({ error: 'Room not found or expired' });
  res.json(info);
});

app.get('/room/:roomId', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'join.html'));
});

io.on('connection', (socket) => {
  console.log(`[Connected] Socket ${socket.id}`);

  socket.on('create-room', async ({ userName, birthdayPersonName, birthdayAge }) => {
    const room = await roomManager.createRoom(socket.id, userName, birthdayPersonName || userName, birthdayAge);
    socketRoomMap.set(socket.id, room.id);
    socket.join(room.id);
    socket.emit('room-created', {
      success: true,
      roomId: room.id,
      roomData: roomManager.getRoomData(room)
    });
    console.log(`[Event] create-room: ${userName} created ${room.id}`);
  });

  socket.on('join-room', async ({ roomId, userName }) => {
    const result = await roomManager.joinRoom(roomId, socket.id, userName);
    if (!result.success) {
      socket.emit('join-error', { error: result.error });
      return;
    }
    socketRoomMap.set(socket.id, roomId);
    socket.join(roomId);
    socket.emit('room-joined', {
      success: true,
      roomId,
      roomData: roomManager.getRoomData(result.room)
    });
    io.to(roomId).emit('user-joined', {
      roomData: roomManager.getRoomData(result.room),
      newUser: { socketId: socket.id, name: userName }
    });
    console.log(`[Event] join-room: ${userName} joined ${roomId}`);
  });

  socket.on('request-livekit-token', async ({ roomId, userName }) => {
    try {
      const token = await livekitManager.generateToken(roomId, userName, socket.id);
      socket.emit('livekit-token', { token, url: process.env.LIVEKIT_URL });
      console.log(`[Event] livekit-token: Generated for ${userName} in ${roomId}`);
    } catch (error) {
      console.error('❌ Error generating LiveKit token:', error);
      socket.emit('error', { message: 'Failed to generate video token' });
    }
  });

  socket.on('update-setup-stage', async ({ roomId, stage }) => {
    const room = await roomManager.getRoom(roomId);
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can update setup stage' });
      return;
    }
    room.setupStage = stage;
    await roomManager._set(roomId, room);
    io.to(roomId).emit('setup-stage-updated', { stage, roomData: roomManager.getRoomData(room) });
    console.log(`[Event] update-setup-stage: ${stage} in ${roomId}`);
  });

  socket.on('set-cake-type', async ({ roomId, cakeType }) => {
    const room = await roomManager.getRoom(roomId);
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can set cake type' });
      return;
    }
    room.cakeType = cakeType;
    await roomManager._set(roomId, room);
    io.to(roomId).emit('cake-type-set', { cakeType, roomData: roomManager.getRoomData(room) });
    console.log(`[Event] set-cake-type: ${cakeType} in ${roomId}`);
  });

  socket.on('set-birthday-person', async ({ roomId, targetSocketId }) => {
    const room = await roomManager.getRoom(roomId);
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can set birthday person' });
      return;
    }
    const result = await roomManager.setBirthdayPerson(roomId, targetSocketId);
    if (result.success) {
      io.to(roomId).emit('birthday-person-set', {
        roomData: roomManager.getRoomData(result.room),
        birthdayPerson: targetSocketId
      });
      console.log(`[Event] set-birthday-person: ${targetSocketId} in ${roomId}`);
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  socket.on('ready-to-blow', async ({ roomId }) => {
    console.log(`[Event] ready-to-blow received from ${socket.id} for room ${roomId}`);
    const room = await roomManager.getRoom(roomId);
    if (!room) {
      socket.emit('error', { message: 'Room not found' });
      return;
    }
    if (!room.birthdayPerson) {
      socket.emit('error', { message: 'Choose a birthday person first' });
      return;
    }
    const canStart = room.birthdayPerson === socket.id || room.host === socket.id;
    if (!canStart) {
      socket.emit('error', { message: 'Only the birthday person or host can start the countdown' });
      return;
    }
    if (room.candleBlown) {
      socket.emit('error', { message: 'Candle already blown' });
      return;
    }

    io.to(roomId).emit('countdown-start');
    setTimeout(() => io.to(roomId).emit('countdown-tick', { number: 3 }), 0);
    setTimeout(() => io.to(roomId).emit('countdown-tick', { number: 2 }), 1000);
    setTimeout(() => io.to(roomId).emit('countdown-tick', { number: 1 }), 2000);
    setTimeout(() => io.to(roomId).emit('countdown-tick', { number: 0, text: 'BLOW!' }), 3000);
    setTimeout(() => io.to(roomId).emit('countdown-end'), 3500);
    console.log(`[Event] ready-to-blow: countdown started in ${roomId}`);
  });

  socket.on('blow-candle', async ({ roomId }) => {
    const result = await roomManager.blowCandle(roomId, socket.id);
    if (result.success) {
      io.to(roomId).emit('candle-blown', {
        roomData: roomManager.getRoomData(result.room),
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

  socket.on('reset-candle', async ({ roomId }) => {
    const room = await roomManager.getRoom(roomId);
    if (!room || room.host !== socket.id) {
      socket.emit('error', { message: 'Only host can reset candle' });
      return;
    }
    const result = await roomManager.resetCandle(roomId);
    if (result.success) {
      const updatedRoom = await roomManager.getRoom(roomId);
      io.to(roomId).emit('candle-reset', { roomData: roomManager.getRoomData(updatedRoom) });
      console.log(`[Event] reset-candle in ${roomId}`);
    }
  });

  socket.on('send-message', async ({ roomId, message }) => {
    const room = await roomManager.getRoom(roomId);
    if (room) {
      const user = room.users.get(socket.id);
      if (user) {
        io.to(roomId).emit('new-message', { from: user.name, message, timestamp: Date.now() });
      }
    }
  });

  socket.on('disconnect', async () => {
    const roomId = socketRoomMap.get(socket.id);
    socketRoomMap.delete(socket.id);

    if (!roomId) {
      console.log(`[Disconnected] Socket ${socket.id} (not in room)`);
      return;
    }

    const result = await roomManager.leaveRoomById(roomId, socket.id);
    if (result) {
      const { user, room } = result;
      io.to(roomId).emit('user-left', {
        roomData: roomManager.getRoomData(room),
        leftUser: { socketId: socket.id, name: user.name }
      });
      if (room.host !== socket.id && room.users.size > 0) {
        io.to(roomId).emit('host-changed', {
          newHost: room.host,
          roomData: roomManager.getRoomData(room)
        });
      }
      console.log(`[Disconnected] ${user.name} from ${roomId}`);
    }
  });
});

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

process.on('SIGTERM', () => {
  console.log('[Shutdown] Closing server...');
  server.close(() => {
    console.log('[Shutdown] Server closed');
    process.exit(0);
  });
});
