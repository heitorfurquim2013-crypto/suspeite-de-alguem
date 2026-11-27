const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 8765;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

// Serve static game files with no-cache headers
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});
app.use(express.static(path.join(__dirname)));

const COLORS = [
  'vermelho', 'azul', 'verde', 'amarelo', 'roxo', 'laranja', 'ciano',
  'rosa', 'branco', 'marrom', 'preto', 'lima', 'coral', 'banana', 'vinho'
];
const CREW_ROLES = ['detetive', 'medico', 'engenheiro', 'xerife', 'vigia', 'mecanico', 'guarda'];
const IMP_ROLES = ['sombra', 'camaleao', 'sabotador', 'ovo'];

const rooms = new Map();

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let t = 0; t < 60; t++) {
    let c = '';
    for (let i = 0; i < 6; i++) c += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(c)) return c;
  }
  return 'BR' + Math.floor(1000 + Math.random() * 9000);
}

function publicRoomsSummary() {
  const list = [];
  for (const r of rooms.values()) {
    if (r.phase === 'waiting' && r.players.size > 0 && r.players.size < r.maxPlayers) {
      list.push({
        code: r.code,
        mapId: r.mapId,
        impostors: r.impostors,
        players: r.players.size,
        maxPlayers: r.maxPlayers,
        online: true
      });
    }
  }
  return list;
}

function broadcastRoomsList() {
  io.emit('rooms:list', publicRoomsSummary());
}

function serializeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    mapId: room.mapId,
    impostors: room.impostors,
    maxPlayers: room.maxPlayers,
    phase: room.phase,
    players: Array.from(room.players.values())
  };
}

function pickFreeColor(room, preferred) {
  const used = new Set(Array.from(room.players.values()).map(p => p.colorId));
  if (preferred && !used.has(preferred)) return preferred;
  return COLORS.find(c => !used.has(c)) || COLORS[0];
}

function leaveCurrentRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;

  room.players.delete(socket.id);
  if (room.players.size === 0) {
    rooms.delete(code);
  } else {
    if (room.hostId === socket.id) {
      room.hostId = room.players.keys().next().value;
    }
    io.to(code).emit('room:state', serializeRoom(room));
  }
  broadcastRoomsList();
}

io.on('connection', socket => {
  socket.emit('rooms:list', publicRoomsSummary());

  socket.on('rooms:get', () => {
    socket.emit('rooms:list', publicRoomsSummary());
  });

  socket.on('room:create', (payload = {}) => {
    leaveCurrentRoom(socket);
    const code = makeCode();
    const mapId = payload.mapId === 'mansion' ? 'mansion' : 'ship';
    const impostors = Math.max(1, Math.min(3, Number(payload.impostors) || 3));
    const room = {
      code,
      hostId: socket.id,
      mapId,
      impostors,
      maxPlayers: 15,
      phase: 'waiting',
      players: new Map(),
      votes: {}
    };
    const player = {
      id: socket.id,
      name: String(payload.name || 'JOGADOR').trim().slice(0, 18) || 'JOGADOR',
      colorId: pickFreeColor(room, payload.colorId),
      hatId: payload.hatId || 'cap',
      x: 430, y: 290, floor: 1, facing: 0, moving: false, walkPhase: 0,
      alive: true
    };
    room.players.set(socket.id, player);
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;

    socket.emit('room:joined', serializeRoom(room));
    broadcastRoomsList();
  });

  socket.on('room:join', (payload = {}) => {
    const code = String(payload.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      socket.emit('room:error', `Sala "${code}" não encontrada.`);
      return;
    }
    if (room.phase !== 'waiting') {
      socket.emit('room:error', `A sala "${code}" já iniciou a partida.`);
      return;
    }
    if (room.players.size >= room.maxPlayers) {
      socket.emit('room:error', `A sala "${code}" está cheia (15/15).`);
      return;
    }
    leaveCurrentRoom(socket);
    const player = {
      id: socket.id,
      name: String(payload.name || 'JOGADOR').trim().slice(0, 18) || 'JOGADOR',
      colorId: pickFreeColor(room, payload.colorId),
      hatId: payload.hatId || 'cap',
      x: 240 + Math.random() * 360,
      y: 200 + Math.random() * 200,
      floor: 1, facing: 0, moving: false, walkPhase: 0,
      alive: true
    };
    room.players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;

    socket.emit('room:joined', serializeRoom(room));
    io.to(code).emit('room:state', serializeRoom(room));
    broadcastRoomsList();
  });

  socket.on('room:leave', () => {
    leaveCurrentRoom(socket);
  });

  socket.on('room:switchMap', mapId => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return;
    room.mapId = mapId === 'mansion' ? 'mansion' : 'ship';
    io.to(room.code).emit('room:state', serializeRoom(room));
    broadcastRoomsList();
  });

  socket.on('room:updateProfile', (prof = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const p = room.players.get(socket.id);
    if (!p) return;
    if (prof.name) p.name = String(prof.name).trim().slice(0, 18) || p.name;
    if (prof.hatId) p.hatId = prof.hatId;
    if (prof.colorId && COLORS.includes(prof.colorId)) {
      const other = Array.from(room.players.values()).find(o => o.id !== socket.id && o.colorId === prof.colorId);
      if (other) other.colorId = p.colorId;
      p.colorId = prof.colorId;
    }
    io.to(room.code).emit('room:state', serializeRoom(room));
  });

  socket.on('room:start', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'waiting') return;
    room.phase = 'playing';
    room.votes = {};

    const plist = Array.from(room.players.values());
    const shuffled = plist.slice().sort(() => Math.random() - 0.5);
    const maxImp = Math.min(room.impostors, Math.max(1, Math.floor(plist.length / 2)));
    const impIds = new Set(shuffled.slice(0, maxImp).map(p => p.id));

    const assignments = {};
    for (const p of plist) {
      p.alive = true;
      const isImp = impIds.has(p.id);
      const pool = isImp ? IMP_ROLES : CREW_ROLES;
      assignments[p.id] = {
        team: isImp ? 'impostor' : 'crew',
        roleId: pool[Math.floor(Math.random() * pool.length)]
      };
    }

    io.to(room.code).emit('match:start', {
      room: serializeRoom(room),
      assignments
    });
    broadcastRoomsList();
  });

  socket.on('player:move', data => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const p = room.players.get(socket.id);
    if (!p) return;
    p.x = data.x; p.y = data.y;
    p.floor = data.floor || 1;
    p.facing = data.facing || 0;
    p.moving = !!data.moving;
    p.walkPhase = data.walkPhase || 0;
    p.inVent = !!data.inVent;
    p.disguiseHex = data.disguiseHex || null;
    p.disguiseName = data.disguiseName || null;
    socket.to(room.code).emit('player:moved', { id: socket.id, ...data });
  });

  socket.on('game:kill', payload => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const victim = room.players.get(payload.victimId);
    if (victim) victim.alive = false;
    io.to(room.code).emit('game:killed', {
      killerId: socket.id,
      victimId: payload.victimId,
      x: payload.x,
      y: payload.y,
      floor: payload.floor || 1
    });
  });

  socket.on('game:meeting', payload => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    room.votes = {};
    io.to(room.code).emit('game:meeting', {
      callerId: socket.id,
      body: payload && payload.body ? payload.body : null
    });
  });

  socket.on('meeting:chat', text => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const clean = String(text || '').trim().slice(0, 160);
    if (!clean) return;
    io.to(room.code).emit('meeting:chat', { senderId: socket.id, text: clean });
  });

  socket.on('meeting:vote', targetId => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    room.votes[socket.id] = targetId || 'skip';
    io.to(room.code).emit('meeting:voteUpdate', { votes: room.votes });
  });

  socket.on('game:sabotage', type => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    io.to(room.code).emit('game:sabotage', { type, byId: socket.id });
  });

  socket.on('game:fixSabotage', pointId => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    io.to(room.code).emit('game:fixSabotage', { pointId, byId: socket.id });
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Suspeite de Alguém Multiplayer Server listening on port ${PORT}`);
});
