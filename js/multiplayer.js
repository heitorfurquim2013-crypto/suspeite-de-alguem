window.SHIP_NET = (function () {
  let socket = null;
  let online = false;
  let currentRoom = null;
  let publicRooms = [];
  let listeners = {};
  let lastMoveSent = 0;

  function emitLocal(ev, data) {
    (listeners[ev] || []).forEach(fn => {
      try { fn(data); } catch (e) { console.error(e); }
    });
  }

  function init() {
    if (typeof window.io !== 'function') {
      online = false;
      emitLocal('status', false);
      return;
    }
    try {
      socket = window.io({ reconnectionAttempts: 5, timeout: 4000 });
      socket.on('connect', () => {
        online = true;
        emitLocal('status', true);
        socket.emit('rooms:get');
      });
      socket.on('disconnect', () => {
        online = false;
        currentRoom = null;
        emitLocal('status', false);
      });
      socket.on('rooms:list', list => {
        publicRooms = Array.isArray(list) ? list : [];
        emitLocal('rooms:list', publicRooms);
      });
      socket.on('room:joined', room => {
        currentRoom = room;
        emitLocal('room:joined', room);
      });
      socket.on('room:state', room => {
        currentRoom = room;
        emitLocal('room:state', room);
      });
      socket.on('room:error', msg => emitLocal('room:error', msg));
      socket.on('match:start', data => emitLocal('match:start', data));
      socket.on('player:moved', data => emitLocal('player:moved', data));
      socket.on('game:killed', data => emitLocal('game:killed', data));
      socket.on('game:meeting', data => emitLocal('game:meeting', data));
      socket.on('meeting:chat', data => emitLocal('meeting:chat', data));
      socket.on('meeting:voteUpdate', data => emitLocal('meeting:voteUpdate', data));
      socket.on('game:sabotage', data => emitLocal('game:sabotage', data));
      socket.on('game:fixSabotage', data => emitLocal('game:fixSabotage', data));
    } catch (e) {
      online = false;
    }
  }

  return {
    init,
    on: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
    isOnline: () => online && socket && socket.connected,
    isInRoom: () => !!(online && socket && socket.connected && currentRoom),
    getId: () => (socket ? socket.id : null),
    getRoom: () => currentRoom,
    getPublicRooms: () => publicRooms,
    isHost: () => !!(currentRoom && socket && currentRoom.hostId === socket.id),
    refreshRooms: () => { if (socket && online) socket.emit('rooms:get'); },
    createRoom: opts => { if (socket && online) socket.emit('room:create', opts); },
    joinRoom: opts => { if (socket && online) socket.emit('room:join', opts); },
    leaveRoom: () => { currentRoom = null; if (socket && online) socket.emit('room:leave'); },
    switchMap: mapId => { if (socket && online) socket.emit('room:switchMap', mapId); },
    updateProfile: prof => { if (socket && online) socket.emit('room:updateProfile', prof); },
    startMatch: () => { if (socket && online) socket.emit('room:start'); },
    sendMove: data => {
      const now = performance.now();
      if (!socket || !online || !currentRoom || now - lastMoveSent < 45) return;
      lastMoveSent = now;
      socket.emit('player:move', data);
    },
    sendKill: payload => { if (socket && online && currentRoom) socket.emit('game:kill', payload); },
    sendMeeting: body => { if (socket && online && currentRoom) socket.emit('game:meeting', { body }); },
    sendChat: text => { if (socket && online && currentRoom) socket.emit('meeting:chat', text); },
    sendVote: targetId => { if (socket && online && currentRoom) socket.emit('meeting:vote', targetId); },
    sendSabotage: type => { if (socket && online && currentRoom) socket.emit('game:sabotage', type); },
    sendFixSabotage: pointId => { if (socket && online && currentRoom) socket.emit('game:fixSabotage', pointId); }
  };
})();
