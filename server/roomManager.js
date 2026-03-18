// Room Management System for Multiplayer Birthday Cake

class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> Room object
  }

  // Generate unique 6-character room code
  generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  // Create a new room
  createRoom(hostSocketId, hostName, birthdayAge) {
    const roomId = this.generateRoomId();

    // Dynamic candle count: use age if provided (capped 1-10), default 3
    let candles = 3;
    if (birthdayAge && !isNaN(birthdayAge)) {
      const ageNum = parseInt(birthdayAge);
      candles = Math.max(1, Math.min(10, ageNum <= 10 ? ageNum : Math.min(ageNum % 10 || 3, 10)));
    }

    const room = {
      id: roomId,
      host: hostSocketId,
      users: new Map(), // socketId -> user object
      birthdayPerson: null,
      birthdayAge: birthdayAge && !isNaN(birthdayAge) ? parseInt(birthdayAge) : null,
      candleBlown: false,      // True when ALL candles are blown
      candlesBlown: 0,         // Number of candles blown so far
      totalCandles: candles,   // Dynamic based on age
      cakeType: 'classic',     // Selected cake design
      setupStage: 'story',     // Visual story phase: 'story' | 'ready'
      createdAt: Date.now()
    };

    // Add host as first user
    room.users.set(hostSocketId, {
      socketId: hostSocketId,
      name: hostName,
      role: 'host',
      joinedAt: Date.now()
    });

    this.rooms.set(roomId, room);
    console.log(`[Room Created] ${roomId} by ${hostName}`);
    return room;
  }

  // Join an existing room
  joinRoom(roomId, socketId, userName) {
    const room = this.rooms.get(roomId);

    if (!room) {
      return { success: false, error: 'Room not found' };
    }

    if (room.users.size >= 10) {
      return { success: false, error: 'Room is full (max 10 users)' };
    }

    room.users.set(socketId, {
      socketId,
      name: userName,
      role: 'guest',
      joinedAt: Date.now()
    });

    console.log(`[User Joined] ${userName} joined room ${roomId}`);
    return { success: true, room };
  }

  // Leave a room
  leaveRoom(socketId) {
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.users.has(socketId)) {
        const user = room.users.get(socketId);
        room.users.delete(socketId);
        console.log(`[User Left] ${user.name} left room ${roomId}`);

        // Handle host disconnection
        if (room.host === socketId && room.users.size > 0) {
          const newHost = Array.from(room.users.values())[0];
          newHost.role = 'host';
          room.host = newHost.socketId;
          console.log(`[Host Transfer] New host: ${newHost.name}`);
        }

        // Delete empty rooms
        if (room.users.size === 0) {
          this.rooms.delete(roomId);
          console.log(`[Room Deleted] ${roomId} (empty)`);
        }

        return { roomId, user, room };
      }
    }
    return null;
  }

  // Set birthday person in a room
  setBirthdayPerson(roomId, socketId) {
    const room = this.rooms.get(roomId);

    if (!room) {
      return { success: false, error: 'Room not found' };
    }

    if (!room.users.has(socketId)) {
      return { success: false, error: 'User not in room' };
    }

    room.birthdayPerson = socketId;
    console.log(`[Birthday Person Set] ${room.users.get(socketId).name} in room ${roomId}`);
    return { success: true, room };
  }

  // Mark candles as blown — each blow extinguishes multiple candles
  // so total blows needed is max 2 (<=6 candles) or 3 (>6 candles)
  blowCandle(roomId, socketId) {
    const room = this.rooms.get(roomId);

    if (!room) {
      return { success: false, error: 'Room not found' };
    }

    if (room.birthdayPerson !== socketId) {
      return { success: false, error: 'Only birthday person can blow candles' };
    }

    if (room.candlesBlown >= room.totalCandles) {
      return { success: false, error: 'All candles already blown' };
    }

    // Calculate how many candles one blow extinguishes
    const maxBlows = room.totalCandles > 6 ? 3 : 2;
    const perBlow = Math.ceil(room.totalCandles / maxBlows);
    const remaining = room.totalCandles - room.candlesBlown;
    const blownThisTime = Math.min(perBlow, remaining);

    room.candlesBlown += blownThisTime;

    if (room.candlesBlown >= room.totalCandles) {
      room.candleBlown = true;
      console.log(`[All Candles Blown] by ${room.users.get(socketId).name} in room ${roomId}`);
    } else {
      console.log(`[Candle ${room.candlesBlown}/${room.totalCandles} Blown] (${blownThisTime} this blow) by ${room.users.get(socketId).name} in room ${roomId}`);
    }

    return { success: true, room, candlesBlown: room.candlesBlown, totalCandles: room.totalCandles, blownThisTime };
  }

  // Reset candle state
  resetCandle(roomId) {
    const room = this.rooms.get(roomId);
    if (room) {
      room.candleBlown = false;
      room.candlesBlown = 0;
      console.log(`[Candles Reset] in room ${roomId}`);
      return { success: true };
    }
    return { success: false, error: 'Room not found' };
  }

  // Get room details
  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  // Get room by socket ID
  getRoomBySocket(socketId) {
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.users.has(socketId)) {
        return { roomId, room };
      }
    }
    return null;
  }

  // Get serializable room data for clients
  getRoomData(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    return {
      id: room.id,
      host: room.host,
      users: Array.from(room.users.values()),
      birthdayPerson: room.birthdayPerson,
      birthdayAge: room.birthdayAge,
      candleBlown: room.candleBlown,
      candlesBlown: room.candlesBlown,
      totalCandles: room.totalCandles,
      cakeType: room.cakeType,
      setupStage: room.setupStage
    };
  }
}

module.exports = RoomManager;
