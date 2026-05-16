// Room Management System for Multiplayer Birthday Cake

class RoomManager {
  constructor() {
    this._rooms = new Map();
  }

  generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  async createRoom(hostSocketId, hostName, birthdayPersonName, birthdayAge) {
    const roomId = this.generateRoomId();

    let candles = 3;
    if (birthdayAge && !isNaN(birthdayAge)) {
      const ageNum = parseInt(birthdayAge);
      candles = Math.max(1, Math.min(10, ageNum <= 10 ? ageNum : Math.min(ageNum % 10 || 3, 10)));
    }

    const room = {
      id: roomId,
      host: hostSocketId,
      birthdayName: birthdayPersonName || hostName,
      users: new Map(),
      birthdayPerson: null,
      birthdayAge: birthdayAge && !isNaN(birthdayAge) ? parseInt(birthdayAge) : null,
      candleBlown: false,
      candlesBlown: 0,
      totalCandles: candles,
      cakeType: 'classic',
      setupStage: 'story',
      createdAt: Date.now()
    };

    room.users.set(hostSocketId, {
      socketId: hostSocketId,
      name: hostName,
      role: 'host',
      joinedAt: Date.now()
    });

    this._rooms.set(roomId, room);
    console.log(`[Room Created] ${roomId} by ${hostName} for ${room.birthdayName}`);
    return room;
  }

  async getRoomInfo(roomId) {
    const room = this._rooms.get(roomId);
    if (!room) return null;
    return {
      id: room.id,
      birthdayName: room.birthdayName,
      userCount: room.users.size,
      createdAt: room.createdAt,
    };
  }

  async joinRoom(roomId, socketId, userName) {
    const room = this._rooms.get(roomId);

    if (!room) return { success: false, error: 'Room not found' };
    if (room.users.size >= 10) return { success: false, error: 'Room is full (max 10 users)' };

    room.users.set(socketId, {
      socketId,
      name: userName,
      role: 'guest',
      joinedAt: Date.now()
    });

    console.log(`[User Joined] ${userName} joined room ${roomId}`);
    return { success: true, room };
  }

  async leaveRoomById(roomId, socketId) {
    const room = this._rooms.get(roomId);
    if (!room || !room.users.has(socketId)) return null;
    return this._leaveFromRoom(roomId, room, socketId);
  }

  _leaveFromRoom(roomId, room, socketId) {
    const user = room.users.get(socketId);
    room.users.delete(socketId);
    console.log(`[User Left] ${user.name} left room ${roomId}`);

    if (room.host === socketId && room.users.size > 0) {
      const newHost = Array.from(room.users.values())[0];
      newHost.role = 'host';
      room.host = newHost.socketId;
      console.log(`[Host Transfer] New host: ${newHost.name}`);
    }

    if (room.users.size === 0) {
      this._rooms.delete(roomId);
      console.log(`[Room Deleted] ${roomId} (empty)`);
    }

    return { roomId, user, room };
  }

  async setBirthdayPerson(roomId, socketId) {
    const room = this._rooms.get(roomId);
    if (!room) return { success: false, error: 'Room not found' };
    if (!room.users.has(socketId)) return { success: false, error: 'User not in room' };

    room.birthdayPerson = socketId;
    console.log(`[Birthday Person Set] ${room.users.get(socketId).name} in room ${roomId}`);
    return { success: true, room };
  }

  async blowCandle(roomId, socketId) {
    const room = this._rooms.get(roomId);
    if (!room) return { success: false, error: 'Room not found' };
    if (room.birthdayPerson !== socketId) return { success: false, error: 'Only birthday person can blow candles' };
    if (room.candlesBlown >= room.totalCandles) return { success: false, error: 'All candles already blown' };

    const maxBlows = room.totalCandles > 6 ? 3 : 2;
    const perBlow = Math.ceil(room.totalCandles / maxBlows);
    const remaining = room.totalCandles - room.candlesBlown;
    const blownThisTime = Math.min(perBlow, remaining);

    room.candlesBlown += blownThisTime;
    if (room.candlesBlown >= room.totalCandles) {
      room.candleBlown = true;
      console.log(`[All Candles Blown] by ${room.users.get(socketId).name} in room ${roomId}`);
    } else {
      console.log(`[Candle ${room.candlesBlown}/${room.totalCandles} Blown] in room ${roomId}`);
    }

    return { success: true, room, candlesBlown: room.candlesBlown, totalCandles: room.totalCandles, blownThisTime };
  }

  async resetCandle(roomId) {
    const room = this._rooms.get(roomId);
    if (!room) return { success: false, error: 'Room not found' };

    room.candleBlown = false;
    room.candlesBlown = 0;
    console.log(`[Candles Reset] in room ${roomId}`);
    return { success: true };
  }

  async getRoom(roomId) {
    return this._rooms.get(roomId) || null;
  }

  async _set(roomId, room) {
    this._rooms.set(roomId, room);
  }

  getRoomData(room) {
    if (!room) return null;
    return {
      id: room.id,
      host: room.host,
      birthdayName: room.birthdayName,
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
