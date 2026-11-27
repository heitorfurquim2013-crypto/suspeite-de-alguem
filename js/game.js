window.SHIP_GAME = (function () {
  const DATA = window.SHIP_DATA;
  let MAP = window.SHIP_MAP;
  window.ACTIVE_MAP = MAP;
  const AUDIO = window.SHIP_AUDIO;
  const AI = window.SHIP_AI;
  const RENDER = window.SHIP_RENDERER;
  const MINI = window.SHIP_MINIGAMES;
  const NET = window.SHIP_NET || {
    init: () => {}, on: () => {}, isOnline: () => false, isInRoom: () => false,
    getId: () => null, getRoom: () => null, getPublicRooms: () => [], isHost: () => true,
    refreshRooms: () => {}, createRoom: () => {}, joinRoom: () => {}, leaveRoom: () => {},
    switchMap: () => {}, updateProfile: () => {}, startMatch: () => {},
    sendMove: () => {}, sendKill: () => {}, sendMeeting: () => {},
    sendChat: () => {}, sendVote: () => {}, sendSabotage: () => {}, sendFixSabotage: () => {}
  };

  const canvas = document.getElementById('gameCanvas');
  const minimapCanvas = document.getElementById('minimapCanvas');
  const fullMapCanvas = document.getElementById('fullMapCanvas');
  const camCanvas = document.getElementById('camCanvas');

  const state = {
    phase: 'title', // title | splash | playing | meeting | ejection | gameover
    gameMode: 'deduction', // 'deduction' | 'shooter'
    elapsed: 0,
    camX: 2400,
    camY: 1200,
    coins: 120,
    playerName: 'JOGADOR',
    selectedColorId: 'azul',
    selectedHatId: 'cap',
    ownedHats: new Set(['none', 'cap']),
    ownedItems: new Set(),
    ownedWeapons: new Set(['ak47', 'pistol']),
    equippedWeapon: DATA.WEAPONS[0],
    ammoInMag: 25,
    reloadTimer: 0,
    recoilTimer: 0,
    muzzleTimer: 0,
    hitmarkerTimer: 0,
    damageFlash: 0,
    sniperZoom: false,
    shooterCamMode: 'tpp', // 'tpp' (Zero-dizziness 3D Extruded Arena) | 'fps' (1st-Person 3D)
    players: [],
    me: null,
    myTasks: [],
    bodies: [],
    footprints: [],
    tracers: [],
    bullets: [],
    shooterKills: 0,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    floatTexts: [],
    ghostSymbols: [],
    influencerBarOpen: false,
    sabotage: null,
    sabotageGlobalCd: 15,
    emergencyMeetingsLeft: 2,
    emergencyCd: 12,
    meeting: null,
    activeCamIdx: 0,
    camModalOpen: false,
    fullMapOpen: false,
    keys: {},
    drag: { active: false, startX: 0, startY: 0, dx: 0, dy: 0 },
    debug: { open: false, revealRoles: false, fullLight: false, showNodes: false },
    stepTimer: 0,
    lobbyFilterMap: 'ship',
    lobbyFilterImp: '3',
    lobbyRooms: [],
    lobbyLoadingTimer: null,
    activeMapId: 'ship',
    selectedRoomHost: 'SS Virado',
    selectedRoomCode: 'NV0001',
    matchImpostorCount: 3,
    waitingPlayers: [],
    waitPendingBots: [],
    waitJoinTimer: 0,
    waitCountdown: null,
    selectedRoleId: null,
    isRollingRole: false,
    elevatorRide: null,
    fullMapFloor: 1
  };

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function toast(msg, duration = 3.2) {
    const el = document.getElementById('statusToast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), duration * 1000);
  }

  function addFloatText(x, y, text, color = '#ffe08a') {
    state.floatTexts.push({ x, y, text, color, life: 2.0 });
  }

  // ==================== LOBBY / ROOM BROWSER + BOLINHAS LOADER ====================
  const LOBBY_HOST_POOL = [
    'Chary', 'mewtwo', 'Player', 'Deuce', 'ARHAM',
    'Comandante', 'SSViradoBR', 'CapitãoGael', 'MarinaVIP', 'NavioReal', 'MistérioBR'
  ];

  const SVG_SHIP_BADGE = `<svg viewBox="0 0 40 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 17 C6 11, 14 7, 25 8 C32 9, 36 13, 37 16 C34 20, 26 22, 16 21 C9 20, 6 19, 5 17 Z" fill="#c92434" stroke="#22080a" stroke-width="2"/>
    <path d="M11 12 L27 12 L24 16 L10 16 Z" fill="#f05a67" opacity="0.65"/>
    <circle cx="29" cy="14" r="2.2" fill="#e6f7ff"/>
  </svg>`;

  const SVG_IMP_ICON = `<svg width="26" height="26" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="15" cy="17" r="9" stroke="#fff" stroke-width="2.2" fill="#0d0f14"/>
    <path d="M23 15 L29 17.5 L23 20 Z" fill="#ff9f1c" stroke="#fff" stroke-width="1.6"/>
    <circle cx="18.5" cy="14.5" r="2.2" fill="#ff3b4e"/>
  </svg>`;

  const SVG_CREW_ICON = `<svg width="36" height="26" viewBox="0 0 44 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10" cy="18" r="6" stroke="#fff" stroke-width="1.9" fill="#0b0d12"/>
    <circle cx="34" cy="18" r="6" stroke="#fff" stroke-width="1.9" fill="#0b0d12"/>
    <circle cx="22" cy="16" r="8" stroke="#fff" stroke-width="2.2" fill="#0d1016"/>
    <path d="M29 14 L34 16 L29 18 Z" fill="#ff9f1c"/>
    <circle cx="25" cy="14" r="1.8" fill="#ffffff"/>
  </svg>`;

  function makeRoomCode(usedSet) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let tries = 0; tries < 50; tries++) {
      let code = '';
      for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
      if (!usedSet.has(code)) {
        usedSet.add(code);
        return code;
      }
    }
    return 'NV' + String(Math.floor(1000 + Math.random() * 9000));
  }

  function setActiveMap(mapId) {
    if (mapId === 'battlefield' && window.BATTLEFIELD_MAP) {
      state.activeMapId = 'battlefield';
      MAP = window.BATTLEFIELD_MAP;
      window.ACTIVE_MAP = MAP;
      state.fullMapFloor = 1;
      return;
    }
    state.activeMapId = mapId === 'mansion' ? 'mansion' : 'ship';
    MAP = state.activeMapId === 'mansion' ? window.MANSION_MAP : window.SHIP_MAP;
    window.ACTIVE_MAP = MAP;
    state.fullMapFloor = 1;
    const isM = state.activeMapId === 'mansion';

    // Update ALL map-specific UI titles & buttons immediately!
    const startBtn = document.getElementById('btnStartMatch');
    if (startBtn) startBtn.textContent = isM ? '🏠 Entrar na Casa (2 Andares)' : '🚢 Começar Partida no SS Virado';
    const camTitle = document.getElementById('camModalTitle');
    if (camTitle) camTitle.textContent = isM ? '📹 Câmeras de Segurança — A Casa (2 Andares)' : '📹 Câmeras de Segurança — SS Virado (2 Andares)';
    const sabTitle = document.getElementById('sabModalTitle');
    if (sabTitle) sabTitle.textContent = isM ? '💣 Sabotagem — A Casa' : '💣 Sabotagem — SS Virado';

    // Refresh Debug teleport dropdown with active map's rooms
    const sel = document.getElementById('dbgTeleportRoom');
    if (sel) {
      sel.innerHTML = '';
      MAP.ROOMS.forEach((r, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = `${r.floor || 1}º · ${r.name}`;
        sel.appendChild(opt);
      });
    }
    buildFullMapFloorButtons();
  }

  const SVG_MANSION_BADGE = `<svg viewBox="0 0 40 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 23 V12 L13 7 L20 11 L27 7 L34 12 V23 H6 Z" fill="#6b2fbb" stroke="#180a29" stroke-width="2"/>
    <path d="M17 23 V15 H23 V23" fill="#f4c430"/>
    <rect x="10" y="14" width="4" height="4" fill="#ffe58f"/>
    <rect x="26" y="14" width="4" height="4" fill="#ffe58f"/>
  </svg>`;

  function generateLobbyRooms() {
    const names = LOBBY_HOST_POOL.slice();
    const top = names.slice(0, 5);
    const rest = names.slice(5).sort(() => Math.random() - 0.5);
    const all = top.concat(rest).slice(0, 8);
    const usedCodes = new Set();
    state.lobbyRooms = all.map((host, idx) => {
      const impCount = state.lobbyFilterImp === 'any'
        ? [1, 2, 3][idx % 3]
        : Number(state.lobbyFilterImp);
      const mapId = state.lobbyFilterMap === 'all'
        ? (idx % 2 === 0 ? 'mansion' : 'ship')
        : state.lobbyFilterMap;
      const players = Math.max(4, Math.min(14, 14 - idx - Math.floor(Math.random() * 2)));
      const code = makeRoomCode(usedCodes);
      return {
        id: `room_${idx}_${Date.now()}`,
        code,
        host,
        mapId,
        impostors: impCount,
        players,
        maxPlayers: 15,
        loading: false
      };
    });
  }

  function renderLobbyRooms() {
    const list = document.getElementById('lobbyRoomsList');
    list.innerHTML = '';
    const isAnyLoading = state.lobbyRooms.some(r => r.loading);

    // When connected to the REAL Global Online Server, show ONLY real online rooms (ZERO fake bot rooms!)
    if (NET.isOnline()) {
      const liveRooms = NET.getPublicRooms().filter(r => {
        const mapOk = state.lobbyFilterMap === 'all' || r.mapId === state.lobbyFilterMap;
        const impOk = state.lobbyFilterImp === 'any' || Number(state.lobbyFilterImp) === Number(r.impostors);
        return mapOk && impOk;
      });
      if (liveRooms.length === 0) {
        list.innerHTML = `
          <div style="text-align:center;padding:38px 20px;color:#dce8f8">
            <div style="font-size:34px;margin-bottom:8px">🌍🐦</div>
            <strong style="font-size:17px;color:#6ef2a5">Servidor Online Global Conectado!</strong>
            <p style="margin-top:8px;color:#a8bfd9;font-size:14px">Nenhuma sala pública aberta agora. Clique em <b>➕ Criar Sala Online</b> abaixo para criar uma sala 100% com jogadores reais (sem IAs)!</p>
          </div>
        `;
        return;
      }
      liveRooms.forEach(room => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = `lobbyRow_${room.code}`;
        btn.className = 'lobby-room-row';
        const isMansion = room.mapId === 'mansion';
        btn.innerHTML = `
          <div class="lobby-room-left">
            <div class="room-badge-wrap">
              <div class="room-orb">${isMansion ? SVG_MANSION_BADGE : SVG_SHIP_BADGE}</div>
            </div>
            <div class="room-host-wrap">
              <div class="room-meta-pills">
                <span class="room-code-pill" style="background:#0f3d26;border-color:#50ef39;color:#6ef2a5">🌐 ONLINE</span>
                <span class="room-code-pill">ID: ${room.code}</span>
                <span class="room-map-pill ${isMansion ? 'mansion' : ''}">${isMansion ? '🏠 A Casa (2 Andares)' : '🚢 SS Virado (2 Andares)'}</span>
              </div>
            </div>
          </div>
          <div class="lobby-room-right">
            <span class="room-imp-stat">${room.impostors} ${SVG_IMP_ICON}</span>
            <span class="room-players-stat">${room.players}/${room.maxPlayers} ${SVG_CREW_ICON}</span>
          </div>
        `;
        btn.onclick = () => {
          AUDIO.click();
          NET.joinRoom({
            code: room.code,
            name: state.playerName,
            colorId: state.selectedColorId,
            hatId: state.selectedHatId
          });
        };
        list.appendChild(btn);
      });
      return;
    }

    // Offline / Local mode fallback (bots)
    state.lobbyRooms.forEach(room => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `lobbyRow_${room.code}`;
      btn.className = 'lobby-room-row' + (room.loading ? ' loading' : '');
      btn.disabled = isAnyLoading && !room.loading;
      const isMansion = room.mapId === 'mansion';
      btn.innerHTML = `
        <div class="lobby-room-left">
          <div class="room-badge-wrap">
            <div class="room-orb">${isMansion ? SVG_MANSION_BADGE : SVG_SHIP_BADGE}</div>
            <div class="room-bolinhas" aria-hidden="true">
              <span class="room-bolinha rb-1"></span>
              <span class="room-bolinha rb-2"></span>
              <span class="room-bolinha rb-3"></span>
            </div>
          </div>
          <div class="room-host-wrap">
            <div class="room-meta-pills">
              <span class="room-code-pill">ID: ${room.code}</span>
              <span class="room-map-pill ${isMansion ? 'mansion' : ''}">${isMansion ? '🏠 A Casa (2 Andares)' : '🚢 SS Virado (2 Andares)'}</span>
            </div>
          </div>
        </div>
        <div class="lobby-room-right">
          <span class="room-imp-stat">${room.impostors} ${SVG_IMP_ICON}</span>
          <span class="room-players-stat">${room.players}/${room.maxPlayers} ${SVG_CREW_ICON}</span>
        </div>
      `;
      btn.onclick = () => joinLobbyRoom(room);
      list.appendChild(btn);
    });
  }

  function openSearchRoomModal() {
    if (state.lobbyRooms.some(r => r.loading)) return;
    AUDIO.click();
    const inp = document.getElementById('inputRoomCode');
    const err = document.getElementById('searchRoomError');
    inp.value = '';
    err.classList.add('hidden');
    document.getElementById('searchRoomModal').classList.remove('hidden');
    setTimeout(() => inp.focus(), 40);
  }

  function handleSearchRoomSubmit(e) {
    e.preventDefault();
    const inp = document.getElementById('inputRoomCode');
    const err = document.getElementById('searchRoomError');
    const typed = (inp.value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

    if (!typed) {
      AUDIO.alarm();
      err.textContent = 'Digite o ID da sala para buscar a partida.';
      err.classList.remove('hidden');
      return;
    }

    const found = state.lobbyRooms.find(r => r.code.toUpperCase() === typed);
    if (!found) {
      if (NET.isOnline()) {
        err.classList.add('hidden');
        document.getElementById('searchRoomModal').classList.add('hidden');
        NET.joinRoom({ code: typed, name: state.playerName, colorId: state.selectedColorId, hatId: state.selectedHatId });
        return;
      }
      AUDIO.alarm();
      err.textContent = `Nenhuma sala encontrada com o ID "${typed}". Confira o ID na lista de salas!`;
      err.classList.remove('hidden');
      return;
    }

    err.classList.add('hidden');
    document.getElementById('searchRoomModal').classList.add('hidden');
    joinLobbyRoom(found);
    // Scroll matching room into view so player sees the neon-green highlight + 3 bolinhas spinning!
    const rowEl = document.getElementById(`lobbyRow_${found.code}`);
    if (rowEl) rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function openLobbyBrowser() {
    AUDIO.click();
    if (state.lobbyLoadingTimer) {
      clearTimeout(state.lobbyLoadingTimer);
      state.lobbyLoadingTimer = null;
    }
    document.getElementById('titleScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('searchRoomModal').classList.add('hidden');
    document.getElementById('lobbyLoadingBar').classList.add('hidden');
    document.getElementById('lobbyBrowserScreen').classList.remove('hidden');
    state.phase = 'lobby';
    generateLobbyRooms();
    renderLobbyRooms();
  }

  function joinLobbyRoom(room) {
    if (state.lobbyRooms.some(r => r.loading)) return;
    AUDIO.click();
    room.loading = true;
    room.players = Math.min(room.maxPlayers, room.players + 1);
    renderLobbyRooms();

    const bar = document.getElementById('lobbyLoadingBar');
    const titleEl = document.getElementById('lobbyLoadingTitle');
    const subEl = document.getElementById('lobbyLoadingSub');
    const isMansion = room.mapId === 'mansion';
    titleEl.textContent = `Entrando na sala (ID: ${room.code})...`;
    subEl.textContent = isMansion
      ? `Conectando à Casa (2 andares · 14 áreas · ${room.impostors} impostor${room.impostors > 1 ? 'es' : ''})...`
      : `Conectando ao SS Virado (2 andares · 30 áreas · ${room.impostors} impostor${room.impostors > 1 ? 'es' : ''})...`;
    bar.classList.remove('hidden');

    const step1 = setTimeout(() => {
      if (state.phase === 'lobby') {
        AUDIO.chat();
        subEl.textContent = isMansion
          ? 'Carregando 2 andares e escada em espiral de A Casa...'
          : 'Sincronizando 15 hóspedes e 30 áreas do SS Virado...';
      }
    }, 850);

    const step2 = setTimeout(() => {
      if (state.phase === 'lobby') {
        AUDIO.chat();
        subEl.textContent = 'Preparando elevador e tubos de ventilação...';
      }
    }, 1600);

    state.lobbyLoadingTimer = setTimeout(() => {
      clearTimeout(step1);
      clearTimeout(step2);
      state.lobbyLoadingTimer = null;
      document.getElementById('lobbyBrowserScreen').classList.add('hidden');
      bar.classList.add('hidden');
      setActiveMap(room.mapId || 'ship');
      enterWaitingRoom(room);
    }, 2350);
  }

  // ==================== WAITING ROOM (SALA DE ESPERA) ====================
  function enterWaitingRoom(room) {
    AUDIO.foghorn();
    state.matchImpostorCount = Math.max(1, Math.min(3, room.impostors || 3));
    state.selectedRoomHost = room.host || 'SS Virado';
    state.selectedRoomCode = room.code || 'NV0001';
    state.playerName = (document.getElementById('inputPlayerName').value || 'JOGADOR').trim().slice(0, 18) || 'JOGADOR';

    const humanColor = DATA.COLORS.find(c => c.id === state.selectedColorId) || DATA.COLORS[1];
    const humanHat = DATA.HATS.find(h => h.id === state.selectedHatId) || DATA.HATS[0];
    const otherColors = DATA.COLORS.filter(c => c.id !== humanColor.id).sort(() => Math.random() - 0.5);

    const meWait = {
      id: 'human',
      isHuman: true,
      name: state.playerName,
      color: humanColor,
      hat: humanHat,
      x: 430, y: 290,
      facing: 0,
      moving: false,
      walkPhase: 0
    };

    const allBots = DATA.BOT_PROFILES.map((bp, i) => ({
      id: `bot_${i}`,
      isHuman: false,
      name: bp.name,
      personality: bp.personality,
      color: otherColors[i],
      hat: Math.random() < 0.45 ? DATA.HATS[1 + Math.floor(Math.random() * (DATA.HATS.length - 1))] : DATA.HATS[0],
      x: 150 + Math.random() * 560,
      y: 165 + Math.random() * 250,
      tx: 150 + Math.random() * 560,
      ty: 165 + Math.random() * 250,
      waitTimer: 0.6 + Math.random() * 2.4,
      facing: Math.random() < 0.5 ? 0 : Math.PI,
      moving: false,
      walkPhase: 0
    }));

    const initialBotCount = Math.max(4, Math.min(14, (room.players || 10) - 1));
    state.waitingPlayers = [meWait, ...allBots.slice(0, initialBotCount)];
    state.waitPendingBots = allBots.slice(initialBotCount);
    state.waitJoinTimer = 0.85;
    state.waitCountdown = state.waitPendingBots.length === 0 ? 5.0 : null;

    const wrn = document.getElementById('waitRoomName');
    if (wrn) wrn.textContent = '';
    document.getElementById('waitRoomCode').textContent = state.selectedRoomCode;
    document.getElementById('waitImpCount').textContent = `🗡️ ${state.matchImpostorCount} Impostor${state.matchImpostorCount > 1 ? 'es' : ''}`;
    const startBtn = document.getElementById('btnWaitStartNow');
    if (startBtn) {
      startBtn.classList.remove('hidden');
      startBtn.disabled = false;
      startBtn.style.opacity = '';
      startBtn.style.cursor = '';
      startBtn.textContent = '▶️ Iniciar Partida';
    }
    const switchBtn = document.getElementById('btnWaitSwitchMap');
    if (switchBtn) switchBtn.classList.remove('hidden');
    const waitHint = document.querySelector('#waitingHud .waiting-hint');
    if (waitHint) waitHint.innerHTML = 'Ande livremente pela sala (WASD / Setas / Arraste) · <b>E</b> nos terminais';
    updateWaitingHud();

    document.getElementById('waitingHud').classList.remove('hidden');
    state.phase = 'waiting';
  }

  function updateWaitingHud() {
    const count = state.waitingPlayers.length;
    document.getElementById('waitPlayerCount').textContent = `👥 ${count}/15`;
    const banner = document.getElementById('waitCountdownBanner');
    if (state.waitCountdown !== null) {
      banner.classList.remove('hidden');
      document.getElementById('waitCountdownNum').textContent = String(Math.max(1, Math.ceil(state.waitCountdown)));
    } else {
      banner.classList.add('hidden');
    }
  }

  function updateWaitingRoom(dt) {
    const me = state.waitingPlayers.find(p => p.isHuman);
    if (me) {
      let ix = 0, iy = 0;
      if (state.keys['w'] || state.keys['arrowup']) iy -= 1;
      if (state.keys['s'] || state.keys['arrowdown']) iy += 1;
      if (state.keys['a'] || state.keys['arrowleft']) ix -= 1;
      if (state.keys['d'] || state.keys['arrowright']) ix += 1;
      if (ix === 0 && iy === 0 && state.drag.active) {
        ix = state.drag.dx; iy = state.drag.dy;
      }
      const len = Math.hypot(ix, iy);
      if (len > 0.05) {
        ix /= len; iy /= len;
        me.x = Math.max(85, Math.min(775, me.x + ix * 225 * dt));
        me.y = Math.max(132, Math.min(455, me.y + iy * 225 * dt));
        me.facing = Math.atan2(iy, ix);
        me.moving = true;
        me.walkPhase += dt * 10;
        state.stepTimer -= dt;
        if (state.stepTimer <= 0) {
          AUDIO.step();
          state.stepTimer = 0.28;
        }
      } else {
        me.moving = false;
      }
    }

    // Bots wander gently in boarding lounge
    for (const b of state.waitingPlayers) {
      if (b.isHuman) continue;
      if (b.waitTimer > 0) {
        b.waitTimer -= dt;
        b.moving = false;
        continue;
      }
      const dx = b.tx - b.x;
      const dy = b.ty - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 10) {
        b.waitTimer = 1.4 + Math.random() * 2.8;
        b.tx = 105 + Math.random() * 650;
        b.ty = 155 + Math.random() * 285;
        b.moving = false;
      } else {
        const spd = 125 * dt;
        b.x += (dx / d) * Math.min(d, spd);
        b.y += (dy / d) * Math.min(d, spd);
        b.facing = Math.atan2(dy, dx);
        b.moving = true;
        b.walkPhase += dt * 8.5;
      }
    }

    // Gradually bring remaining guests into the waiting room until 11/11!
    if (state.waitPendingBots.length > 0) {
      state.waitJoinTimer -= dt;
      if (state.waitJoinTimer <= 0) {
        const newcomer = state.waitPendingBots.shift();
        newcomer.x = 430 + (Math.random() - 0.5) * 80;
        newcomer.y = 430;
        state.waitingPlayers.push(newcomer);
        AUDIO.chat();
        state.waitJoinTimer = 0.85 + Math.random() * 0.75;
        if (state.waitPendingBots.length === 0) {
          state.waitCountdown = 5.0;
        }
        updateWaitingHud();
      }
    } else if (state.waitCountdown !== null) {
      const prevSec = Math.ceil(state.waitCountdown);
      state.waitCountdown -= dt;
      const curSec = Math.ceil(state.waitCountdown);
      if (curSec !== prevSec && curSec > 0) AUDIO.click();
      updateWaitingHud();
      if (state.waitCountdown <= 0) {
        openRoleSelectionScreen();
      }
    }
  }

  function handleWaitingInteract() {
    const me = state.waitingPlayers.find(p => p.isHuman);
    if (!me) return;
    if (Math.hypot(me.x - 165, me.y - 118) < 95) {
      openWardrobe();
    } else if (Math.hypot(me.x - (860 - 165), me.y - 118) < 95) {
      openShop();
    }
  }

  // ==================== ROLE ASSIGNMENT (SILENT IN CODE -> DIRECT TO REVEAL!) ====================
  function openRoleSelectionScreen() {
    closeAllSideModals();
    document.getElementById('waitingHud').classList.add('hidden');

    // Silently assign role in code: balanced 50% Impostor / 50% Crewmate!
    const pickImp = Math.random() < 0.5;

    const pool = pickImp ? DATA.IMPOSTOR_ROLE_IDS : DATA.CREW_ROLE_IDS;
    const finalRoleId = pool[Math.floor(Math.random() * pool.length)];

    startNewMatch(state.matchImpostorCount, state.selectedRoomHost, state.selectedRoomCode, finalRoleId);
  }

  // ==================== 3D SHOOTER MODE + WEAPON SHOP ====================
  function openWeaponShop() {
    if (document.pointerLockElement) document.exitPointerLock();
    AUDIO.click();
    renderWeaponShop();
    document.getElementById('weaponShopModal').classList.remove('hidden');
  }

  function equipWeapon(wepId) {
    const wep = DATA.WEAPONS.find(w => w.id === wepId);
    if (!wep || !state.ownedWeapons.has(wep.id)) return false;
    state.equippedWeapon = wep;
    state.ammoInMag = wep.mag;
    state.reloadTimer = 0;
    state.sniperZoom = false;
    AUDIO.click();
    toast(`${wep.icon} Arma equipada: ${wep.name}!`, 2.2);
    updateHUD();
    return true;
  }

  function renderWeaponShop() {
    const balEl = document.getElementById('weaponShopCoins');
    if (balEl) balEl.textContent = state.coins;
    const grid = document.getElementById('weaponShopGrid');
    if (!grid) return;
    grid.innerHTML = '';
    DATA.WEAPONS.forEach((wep, idx) => {
      const owned = state.ownedWeapons.has(wep.id);
      const eq = state.equippedWeapon && state.equippedWeapon.id === wep.id;
      const card = document.createElement('div');
      card.className = 'shop-item' + (eq ? ' owned' : '');
      card.innerHTML = `
        <div class="shop-item-top">
          <span>[${idx + 1}] ${wep.icon} ${wep.name} <small style="color:#5ecbff">(${wep.slot || 'Especial'})</small></span>
          <span style="color:#ffe08a">${owned ? (eq ? '✓ Equipada' : '✓ Grátis/Sua') : `🪙 ${wep.price}`}</span>
        </div>
        <p>${wep.desc}<br/><small style="color:#9ff7d4">Dano: ${wep.dmg}${wep.pellets > 1 ? `×${wep.pellets}` : ''} · Pente: ${wep.mag} · ${wep.auto ? 'Automática' : 'Semi'}</small></p>
        <button class="${eq ? 'btn-secondary' : 'btn-primary'}" ${eq ? 'disabled' : ''}>
          ${eq ? 'Equipada' : (owned ? 'Equipar' : `Comprar (🪙 ${wep.price})`)}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (owned) {
          equipWeapon(wep.id);
          renderWeaponShop();
          return;
        }
        if (state.coins < wep.price) {
          AUDIO.alarm();
          toast(`Moedas insuficientes! Elimine inimigos para ganhar +45 🪙 cada.`);
          return;
        }
        state.coins -= wep.price;
        state.ownedWeapons.add(wep.id);
        AUDIO.taskDone();
        equipWeapon(wep.id);
        renderWeaponShop();
      };
      grid.appendChild(card);
    });
  }

  function startReload() {
    const wep = state.equippedWeapon || DATA.WEAPONS[0];
    if (state.reloadTimer > 0 || state.ammoInMag >= wep.mag) return;
    state.reloadTimer = wep.reloadTime || 1.1;
    state.sniperZoom = false;
    AUDIO.vent();
  }

  function startShooterMatch() {
    AUDIO.click();
    state.gameMode = 'shooter';
    setActiveMap('battlefield');
    MAP.clearDoorLocks();
    state.playerName = (document.getElementById('inputPlayerName').value || 'JOGADOR').trim().slice(0, 18) || 'JOGADOR';
    state.elapsed = 0;
    state.bodies = [];
    state.footprints = [];
    state.tracers = [];
    state.bullets = [];
    state.floatTexts = [];
    state.ghostSymbols = [];
    state.sabotage = null;
    state.meeting = null;
    state.shooterKills = 0;
    state.myTasks = [];
    state.camModalOpen = false;
    state.fullMapOpen = false;
    state.recoilTimer = 0;
    state.muzzleTimer = 0;
    state.hitmarkerTimer = 0;
    state.damageFlash = 0;
    state.reloadTimer = 0;
    state.sniperZoom = false;
    if (!state.equippedWeapon) state.equippedWeapon = DATA.WEAPONS[0];
    state.ammoInMag = state.equippedWeapon.mag;

    const shooterRole = {
      id: 'atirador', team: 'shooter', name: 'Atirador 3D', icon: '🔫',
      abilityName: 'Dash', cooldown: 3.5, duration: 0.35,
      desc: 'Clique na tela p/ Mira 3D! Atire (Clique/Espaço), R Recarrega, B Loja de Armas, F Dash.'
    };
    const humanColor = DATA.COLORS.find(c => c.id === state.selectedColorId) || DATA.COLORS[1];
    const humanHat = DATA.HATS.find(h => h.id === state.selectedHatId) || DATA.HATS[0];
    const otherColors = DATA.COLORS.filter(c => c.id !== humanColor.id).sort(() => Math.random() - 0.5);

    const sp0 = MAP.SPAWN_POINTS[0];

    const me = {
      id: 'human', isHuman: true, name: state.playerName,
      color: humanColor, hat: humanHat, team: 'shooter', role: shooterRole,
      floor: 1, x: sp0.x, y: sp0.y, radius: 14, speed: 240,
      facing: 0, moving: false, walkPhase: 0, alive: true,
      hp: 100, maxHp: 100, fireCd: 0, abilityCd: 0, abilityActive: 0, dashActive: 0,
      kills: 0, inVent: false, stunTimer: 0, lastRoom: ''
    };
    const players = [me];

    DATA.BOT_PROFILES.forEach((bp, i) => {
      const sp = MAP.SPAWN_POINTS[(i + 1) % MAP.SPAWN_POINTS.length];
      players.push({
        id: `bot_${i}`, isHuman: false, name: bp.name, personality: bp.personality,
        color: otherColors[i],
        hat: Math.random() < 0.45 ? DATA.HATS[1 + Math.floor(Math.random() * (DATA.HATS.length - 1))] : DATA.HATS[0],
        team: 'shooter', role: shooterRole,
        floor: 1, x: sp.x, y: sp.y, radius: 14, speed: 155 + Math.random() * 25,
        facing: 0, moving: false, walkPhase: 0, alive: true,
        hp: 100, maxHp: 100, fireCd: 1.5 + Math.random() * 1.4, hitFlash: 0, abilityCd: 0, dashActive: 0,
        kills: 0, inVent: false, stunTimer: 0, path: [], waitTimer: 0.4 + Math.random(), lastRoom: ''
      });
    });

    state.players = players;
    state.me = me;
    state.camX = me.x - canvas.width / 2;
    state.camY = me.y - canvas.height / 2;

    closeAllSideModals();
    document.getElementById('titleScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('lobbyBrowserScreen').classList.add('hidden');
    document.getElementById('roleSplash').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    state.phase = 'playing';
    AUDIO.foghorn();
    updateHUD();
    toast(`🔫 MODO DE TIRO 3D (${MAP.MAP_NAME})! Clique na tela p/ mirar em 3D · [B] Loja de Armas · [R] Recarregar · [F] Dash!`, 5.5);
  }

  function fireHumanShooter() {
    const me = state.me;
    if (state.gameMode !== 'shooter' || state.phase !== 'playing' || !me || !me.alive) return;
    if (state.reloadTimer > 0 || me.fireCd > 0) return;
    const wep = state.equippedWeapon || DATA.WEAPONS[0];
    if (state.ammoInMag <= 0) {
      startReload();
      return;
    }

    me.fireCd = wep.fireRate;
    state.ammoInMag--;
    state.recoilTimer = wep.id === 'shotgun' || wep.id === 'sniper' ? 0.22 : 0.12;
    state.muzzleTimer = 0.065;
    if (wep.id === 'minigun') AUDIO.killLaser();
    else AUDIO.gunshot();

    const fl = me.floor || 1;
    let aimBase = me.facing;
    if (state.shooterCamMode !== 'fps' && (state.mouseX || state.mouseY)) {
      const wx = state.mouseX + state.camX;
      const wy = state.mouseY + state.camY;
      aimBase = Math.atan2(wy - me.y, wx - me.x);
      me.facing = aimBase;
    }
    let landedAny = false;
    for (let pel = 0; pel < (wep.pellets || 1); pel++) {
      const ang = aimBase + (Math.random() - 0.5) * (wep.spread || 0.02);
      const wallHit = window.SHOOTER_3D.castRay(MAP, fl, me.x, me.y, ang);
      const maxD = wallHit.dist;
      const rdx = Math.cos(ang), rdy = Math.sin(ang);

      let bestBot = null, bestDist = maxD;
      for (const p of state.players) {
        if (p.isHuman || !p.alive || (p.floor || 1) !== fl) continue;
        const dx = p.x - me.x, dy = p.y - me.y;
        const proj = dx * rdx + dy * rdy;
        if (proj <= 8 || proj >= bestDist) continue;
        const perp = Math.abs(dx * (-rdy) + dy * rdx);
        if (perp <= 26) {
          bestDist = proj;
          bestBot = p;
        }
      }

      // Draw crisp glowing bullet tracer beam in 3D Third-Person view!
      const endD = bestBot ? bestDist : maxD;
      state.tracers.push({
        x1: me.x + rdx * 22,
        y1: me.y + rdy * 22,
        x2: me.x + rdx * endD,
        y2: me.y + rdy * endD,
        color: wep.id === 'minigun' ? '#38fedc' : '#ffe066',
        life: 0.14
      });

      if (bestBot) {
        landedAny = true;
        bestBot.hp = Math.max(0, (bestBot.hp || 100) - wep.dmg);
        bestBot.hitFlash = 0.14;
        if (bestBot.hp <= 0) {
          bestBot.alive = false;
          bestBot.moving = false;
          bestBot.respawnTimer = 4.0;
          AUDIO.kill();
          me.kills = (me.kills || 0) + 1;
          state.shooterKills++;
          state.coins += 45;
          me.hp = Math.min(me.maxHp || 100, (me.hp || 100) + 30);
          if (state.shooterKills % 10 === 0) {
            state.coins += 100;
            toast(`🔥 SEQUÊNCIA DE ${state.shooterKills} ELIMINAÇÕES! Bônus +100 🪙!`, 4);
          } else {
            toast(`🎯 Eliminou ${bestBot.name}! +45 🪙 · +30 HP (Respawn em 4s)`, 2.8);
          }
        }
      }
    }

    if (landedAny) {
      state.hitmarkerTimer = 0.16;
      AUDIO.click();
    }
    if (state.ammoInMag <= 0) startReload();
    updateHUD();
  }

  function endShooterGame(won) {
    if (state.phase === 'gameover') return;
    if (document.pointerLockElement) document.exitPointerLock();
    state.phase = 'gameover';
    closeAllSideModals();
    document.getElementById('hud').classList.add('hidden');
    const aliveNow = state.players.filter(p => p.alive).length;
    const rank = won ? 1 : (aliveNow + 1);
    const reward = won ? 180 : (35 + state.shooterKills * 20);
    state.coins += reward;

    const banner = document.getElementById('goBanner');
    banner.textContent = won ? '🏆 VITÓRIA NO MODO DE TIRO 3D!' : `☠️ ELIMINADO (#${rank} DE 15)`;
    banner.className = 'go-banner' + (won ? '' : ' impostor');
    document.getElementById('goReason').textContent = won
      ? `Você derrotou todos os rivais em ${MAP.MAP_NAME} com ${state.shooterKills} eliminações!`
      : `Você fez ${state.shooterKills} eliminações nesta partida 3D.`;
    document.getElementById('goReward').textContent = `Recompensa: +${reward} 🪙 (Total: ${state.coins} 🪙)`;

    const roster = document.getElementById('goRoster');
    roster.innerHTML = '';
    state.players.slice().sort((a, b) => (b.kills || 0) - (a.kills || 0)).forEach(p => {
      const el = document.createElement('div');
      el.className = 'go-roster-item';
      el.innerHTML = `
        <span class="avatar-dot" style="background:${p.color.hex};width:22px;height:22px"></span>
        <div>
          <strong style="color:${p.isHuman ? '#6ef2a5' : '#eef3fa'}">${p.name}</strong><br/>
          <small>🎯 ${p.kills || 0} elim. · ${p.alive ? 'Vivo' : 'Eliminado'}</small>
        </div>
      `;
      roster.appendChild(el);
    });
    document.getElementById('gameOverScreen').classList.remove('hidden');
  }

  function updateShooterMode(dt) {
    const me = state.me;
    if (state.recoilTimer > 0) state.recoilTimer = Math.max(0, state.recoilTimer - dt);
    if (state.muzzleTimer > 0) state.muzzleTimer = Math.max(0, state.muzzleTimer - dt);
    if (state.hitmarkerTimer > 0) state.hitmarkerTimer = Math.max(0, state.hitmarkerTimer - dt);
    if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt);

    if (state.reloadTimer > 0) {
      state.reloadTimer -= dt;
      if (state.reloadTimer <= 0) {
        state.reloadTimer = 0;
        const wep = state.equippedWeapon || DATA.WEAPONS[0];
        state.ammoInMag = wep.mag;
        AUDIO.click();
      }
    }

    if (me && me.alive) {
      if (me.fireCd > 0) me.fireCd -= dt;
      if (me.dashActive > 0) me.dashActive -= dt;
      // Gentle, smooth keyboard rotation (no dizzying snap!)
      if (state.keys['arrowleft'] || state.keys['q']) me.facing -= 1.65 * dt;
      if (state.keys['arrowright']) me.facing += 1.65 * dt;
      if (state.mouseDown && state.equippedWeapon && state.equippedWeapon.auto) {
        fireHumanShooter();
      }
    }

    // Update 14 Shooter AI bots (roam, chase, shoot & RESPAWN automatically!)
    for (const bot of state.players) {
      if (bot.isHuman) continue;
      if (!bot.alive) {
        if (bot.respawnTimer > 0) {
          bot.respawnTimer -= dt;
          if (bot.respawnTimer <= 0) {
            // Respawn at a safe spawn point away from the human player!
            const farSpawns = MAP.SPAWN_POINTS.filter(sp => !me || Math.hypot(sp.x - me.x, sp.y - me.y) > 260);
            const pool = farSpawns.length ? farSpawns : MAP.SPAWN_POINTS;
            const sp = pool[Math.floor(Math.random() * pool.length)];
            bot.x = sp.x;
            bot.y = sp.y;
            bot.floor = 1;
            bot.hp = bot.maxHp || 100;
            bot.alive = true;
            bot.hitFlash = 0;
            bot.fireCd = 1.6;
            bot.path = [];
            bot.waitTimer = 0.3;
          }
        }
        continue;
      }
      if (bot.fireCd > 0) bot.fireCd -= dt;
      if (bot.hitFlash > 0) bot.hitFlash = Math.max(0, bot.hitFlash - dt);
      const fl = bot.floor || 1;

      let target = null, bestD = 430;
      for (const o of state.players) {
        if (o.id === bot.id || !o.alive || (o.floor || 1) !== fl) continue;
        const d = Math.hypot(o.x - bot.x, o.y - bot.y);
        if (d < bestD && MAP.hasLineOfSight(bot.x, bot.y, o.x, o.y, fl)) {
          bestD = d; target = o;
        }
      }

      if (target && bot.fireCd <= 0) {
        bot.fireCd = 1.25 + Math.random() * 0.85;
        if (target.isHuman) {
          if (me.dashActive <= 0 && Math.random() < 0.58) {
            me.hp = Math.max(0, me.hp - 14);
            state.damageFlash = 0.42;
            AUDIO.gunshot();
            if (me.hp <= 0) {
              me.alive = false;
              endShooterGame(false);
              return;
            }
          }
        } else {
          // Gentle bot-vs-bot skirmish so CPUs don't vanish off-screen before you fight them!
          if (Math.random() < 0.25) {
            target.hp = Math.max(10, (target.hp || 100) - 10);
            target.hitFlash = 0.14;
          }
        }
      }

      if (!bot.path || bot.path.length === 0) {
        if (bot.waitTimer > 0) { bot.waitTimer -= dt; bot.moving = false; continue; }
        const rList = MAP.getRoomsByFloor(fl);
        const destRoom = rList[Math.floor(Math.random() * rList.length)];
        const pt = MAP.getRandomWalkableInRoom(destRoom);
        bot.path = MAP.findPath(bot.x, bot.y, pt.x, pt.y, fl);
        bot.waitTimer = 0.5 + Math.random() * 0.9;
      } else {
        const wp = bot.path[0];
        const dx = wp.x - bot.x, dy = wp.y - bot.y;
        const d = Math.hypot(dx, dy);
        if (d < 12) {
          bot.path.shift();
        } else {
          const spd = bot.speed * dt;
          const pos = MAP.resolveMove(bot.x, bot.y, (dx / d) * Math.min(d, spd), (dy / d) * Math.min(d, spd), bot.radius, fl);
          bot.x = pos.x; bot.y = pos.y;
          bot.facing = Math.atan2(dy, dx);
          bot.moving = true;
          bot.walkPhase += dt * 9;
        }
      }
    }
  }

  // ==================== MATCH SETUP ====================
  function startNewMatch(impostorCount = 3, roomHost = 'SS Virado', roomCode = 'NV0001', chosenRoleId = null) {
    state.gameMode = 'deduction';
    state.bullets = [];
    AUDIO.click();
    MAP.clearDoorLocks();
    state.matchImpostorCount = Math.max(1, Math.min(3, impostorCount || 3));
    state.selectedRoomHost = roomHost || 'SS Virado';
    state.selectedRoomCode = roomCode || 'NV0001';
    state.playerName = (document.getElementById('inputPlayerName').value || 'JOGADOR').trim().slice(0, 18) || 'JOGADOR';

    state.elapsed = 0;
    state.bodies = [];
    state.footprints = [];
    state.tracers = [];
    state.floatTexts = [];
    state.ghostSymbols = [];
    state.influencerBarOpen = false;
    state.sabotage = null;
    state.sabotageGlobalCd = 16;
    state.emergencyMeetingsLeft = 2;
    state.emergencyCd = 10;
    state.meeting = null;
    state.camModalOpen = false;
    state.fullMapOpen = false;

    // Preserve colors & hats from Waiting Room if present!
    const waitMe = state.waitingPlayers.find(p => p.isHuman);
    const humanColor = (waitMe && waitMe.color) || DATA.COLORS.find(c => c.id === state.selectedColorId) || DATA.COLORS[1];
    const humanHat = (waitMe && waitMe.hat) || DATA.HATS.find(h => h.id === state.selectedHatId) || DATA.HATS[0];
    const allWaitBots = [...state.waitingPlayers.filter(p => !p.isHuman), ...state.waitPendingBots];
    const otherColors = DATA.COLORS.filter(c => c.id !== humanColor.id).sort(() => Math.random() - 0.5);

    // Decide teams: 11 players = matchImpostorCount (1..3) impostors + rest crew!
    const crewRoles = DATA.CREW_ROLE_IDS.filter(id => id !== chosenRoleId).sort(() => Math.random() - 0.5);
    const impRoles = DATA.IMPOSTOR_ROLE_IDS.filter(id => id !== chosenRoleId).sort(() => Math.random() - 0.5);
    const nextCrewRole = () => DATA.ROLES[crewRoles.pop() || DATA.CREW_ROLE_IDS[Math.floor(Math.random() * DATA.CREW_ROLE_IDS.length)]];
    const nextImpRole = () => DATA.ROLES[impRoles.pop() || DATA.IMPOSTOR_ROLE_IDS[Math.floor(Math.random() * DATA.IMPOSTOR_ROLE_IDS.length)]];

    let humanRole;
    if (chosenRoleId && DATA.ROLES[chosenRoleId]) {
      humanRole = DATA.ROLES[chosenRoleId];
    } else {
      const humanIsImp = Math.random() < 0.5;
      humanRole = humanIsImp ? nextImpRole() : nextCrewRole();
    }

    const humanIsImp = humanRole.team === 'impostor';
    const botImpNeeded = Math.max(0, state.matchImpostorCount - (humanIsImp ? 1 : 0));
    const botIndices = DATA.BOT_PROFILES.map((_, idx) => idx).sort(() => Math.random() - 0.5);
    const impBotSet = new Set(botIndices.slice(0, botImpNeeded));

    const players = [];
    const sp0 = MAP.SPAWN_POINTS[0];

    const me = {
      id: 'human',
      isHuman: true,
      name: state.playerName,
      color: humanColor,
      hat: humanHat,
      team: humanRole.team,
      role: humanRole,
      floor: 1,
      x: sp0.x, y: sp0.y,
      radius: 15,
      speed: state.ownedItems.has('boots') ? 268 : 230,
      facing: 0,
      moving: false,
      walkPhase: 0,
      alive: true,
      ghostRole: null,
      angelShield: 0,
      activeSymbol: null,
      inVent: false,
      currentVentId: null,
      killCd: 12,
      abilityCd: 6,
      abilityActive: 0,
      glockAmmo: 2,
      glockCd: 0,
      hasVestActive: state.ownedItems.has('vest'),
      invisible: false,
      disguiseHex: null,
      disguiseName: null,
      disguiseColor: null,
      stunTimer: 0,
      lastRoom: 'Sala de Jantar',
      memory: { sightings: {} }
    };
    players.push(me);

    DATA.BOT_PROFILES.forEach((bp, i) => {
      const isImp = impBotSet.has(i);
      const role = isImp ? nextImpRole() : nextCrewRole();
      const sp = MAP.SPAWN_POINTS[(i + 1) % MAP.SPAWN_POINTS.length];
      const wb = allWaitBots.find(b => b.id === `bot_${i}`);
      const botColor = (wb && wb.color) || otherColors[i];
      const botHat = (wb && wb.hat) || (Math.random() < 0.45 ? DATA.HATS[1 + Math.floor(Math.random() * (DATA.HATS.length - 1))] : DATA.HATS[0]);
      players.push({
        id: `bot_${i}`,
        isHuman: false,
        name: bp.name,
        personality: bp.personality,
        color: botColor,
        hat: botHat,
        team: role.team,
        role: role,
        floor: 1,
        x: sp.x, y: sp.y,
        radius: 15,
        speed: 192 + Math.random() * 22,
        facing: 0,
        moving: false,
        walkPhase: 0,
        alive: true,
        inVent: false,
        killCd: 18 + Math.random() * 10,
        abilityCd: 15,
        abilityActive: 0,
        ventCd: 10,
        hasVestActive: false,
        invisible: false,
        stunTimer: 0,
        path: [],
        waitTimer: 1 + Math.random() * 2,
        lastRoom: 'Sala de Jantar',
        memory: { sightings: {}, suspectId: null }
      });
    });

    state.players = players;
    state.me = me;
    state.camX = me.x - canvas.width / 2;
    state.camY = me.y - canvas.height / 2;

    // Pick 8 diverse tasks spread across ALL floors of the active map!
    const picked = [];
    const totalF = MAP.FLOORS_COUNT || 2;
    if (totalF >= 5) {
      // Mansion: at least 1 task per floor (5 floors) + 3 more random across the mansion!
      for (let f = 1; f <= totalF; f++) {
        const pool = MAP.TASK_POOL.filter(t => (t.floor || 1) === f).sort(() => Math.random() - 0.5);
        if (pool.length) picked.push(pool[0]);
      }
      const pickedIds = new Set(picked.map(t => t.id));
      const extras = MAP.TASK_POOL.filter(t => !pickedIds.has(t.id)).sort(() => Math.random() - 0.5).slice(0, 8 - picked.length);
      state.myTasks = [...picked, ...extras].map(t => ({ ...t, done: false }));
    } else {
      const f1Tasks = MAP.TASK_POOL.filter(t => (t.floor || 1) === 1).sort(() => Math.random() - 0.5).slice(0, 6);
      const f2Tasks = MAP.TASK_POOL.filter(t => t.floor === 2).sort(() => Math.random() - 0.5).slice(0, 2);
      state.myTasks = [...f1Tasks, ...f2Tasks].map(t => ({ ...t, done: false }));
    }

    // Show authentic Among Us IMPOSTOR / TRIPULANTE (15-player V-formation) Reveal Screen!
    document.getElementById('titleScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    const splash = document.getElementById('roleSplash');
    const rc = document.getElementById('roleRevealCanvas');
    if (rc) RENDER.renderRoleReveal(rc, state);

    document.getElementById('splashRoleName').textContent = `${me.role.icon} Seu Papel: ${me.role.name} (Tecla F: ${me.role.abilityName})`;
    document.getElementById('splashRoleDesc').textContent = me.role.desc;

    splash.classList.remove('hidden');
    state.phase = 'splash';
    AUDIO.foghorn();
    updateHUD();
  }

  function beginPlaying() {
    AUDIO.foghorn();
    document.getElementById('roleSplash').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    state.phase = 'playing';
    updateHUD();
    toast(
      MAP.MAP_ID === 'mansion'
        ? '🏠 Bem-vindo à Casa! Use a 🌀 Escada em Espiral no Hall Central para subir e descer entre o 1º e 2º Andar!'
        : '🚢 Bem-vindo ao SS Virado! São 30 áreas em 2 andares — use o 🛗 Elevador no Corredor Norte!',
      5.5
    );
  }

  // ==================== ELEVATOR (2 ANDARES NO NAVIO · 5 ANDARES / 7s NA MANSÃO!) ====================
  const MANSION_FLOOR_DESC = {
    1: 'Térreo Nobre, Sala de Jantar, Baile e Jardins',
    2: 'Ala dos Hóspedes, Quartos, Teatro e Banho Termal',
    3: 'Laboratório de Alquimia, Cofre Secreto e Enfermaria',
    4: 'Sótão, Caldeiras, Gerador Tesla e Torre do Sino',
    5: 'Cobertura Real, Heliponto, Observatório e Trono'
  };

  function openElevatorModal(fromFloor) {
    AUDIO.click();
    const wrap = document.getElementById('elevatorFloorButtons');
    wrap.innerHTML = '';
    const totalF = MAP.FLOORS_COUNT || 5;
    for (let f = totalF; f >= 1; f--) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'elev-floor-btn';
      const isHere = f === fromFloor;
      btn.disabled = isHere;
      const arrow = isHere ? '📍' : (f > fromFloor ? '▲' : '▼');
      btn.innerHTML = `
        <div>
          <div>${arrow} ${f}º Andar ${isHere ? '(Você está aqui)' : ''}</div>
          <small>${MANSION_FLOOR_DESC[f] || ''}</small>
        </div>
        <span>${isHere ? 'ATUAL' : '7s →'}</span>
      `;
      btn.onclick = () => {
        document.getElementById('elevatorModal').classList.add('hidden');
        startElevatorRide({ floor: fromFloor, targetFloor: f });
      };
      wrap.appendChild(btn);
    }
    document.getElementById('elevatorModal').classList.remove('hidden');
  }

  function startElevatorRide(elev) {
    if (state.phase !== 'playing' || !state.me) return;
    // Spiral Staircase in A Casa: crisp immediate climb up/down between 1º and 2º Andar!
    if (elev.isSpiralStair) {
      closeAllSideModals();
      const me = state.me;
      const toF = elev.targetFloor || (me.floor === 1 ? 2 : 1);
      const dest = MAP.ELEVATORS[toF];
      me.floor = toF;
      me.x = dest.x;
      me.y = dest.y + 52;
      state.camX = me.x - canvas.width / 2;
      state.camY = me.y - canvas.height / 2;
      state.fullMapFloor = toF;
      AUDIO.step();
      setTimeout(() => AUDIO.step(), 110);
      setTimeout(() => AUDIO.step(), 220);
      updateHUD();
      toast(toF === 2 ? '🌀 Você subiu a Escada em Espiral para o 2º Andar!' : '🌀 Você desceu a Escada em Espiral para o 1º Andar!', 3);
      return;
    }
    if (elev.multiFloor && !elev.targetFloor) {
      openElevatorModal(elev.floor);
      return;
    }
    closeAllSideModals();
    state.phase = 'elevator';
    const dur = MAP.MAP_ID === 'mansion' ? (MAP.ELEVATOR_DURATION || 7.0) : 5.8;
    const cab = { w: 540, h: 340, minX: 46, maxX: 494, minY: 138, maxY: 300 };

    // Board the human player + 5 to 7 living bots (total 6-8 players inside the spacious elevator!)
    for (const p of state.players) p.inElevator = false;
    const me = state.me;
    me.inElevator = true;
    me.ex = cab.w / 2;
    me.ey = cab.maxY - 26;

    const livingBots = state.players
      .filter(p => !p.isHuman && p.alive && !p.inVent)
      .sort((a, b) => {
        const sameA = (a.floor || 1) === elev.floor ? 0 : 1;
        const sameB = (b.floor || 1) === elev.floor ? 0 : 1;
        if (sameA !== sameB) return sameA - sameB;
        return Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y);
      });

    const boardCount = Math.min(livingBots.length, 5 + Math.floor(Math.random() * 3)); // 5..7 bots -> 6..8 total!
    const passengers = [me];
    for (let i = 0; i < boardCount; i++) {
      const b = livingBots[i];
      b.inElevator = true;
      const col = i % 4;
      const row = Math.floor(i / 4);
      b.ex = 92 + col * 115 + (Math.random() - 0.5) * 28;
      b.ey = 166 + row * 68 + (Math.random() - 0.5) * 18;
      b.etx = cab.minX + 20 + Math.random() * (cab.maxX - cab.minX - 40);
      b.ety = cab.minY + 12 + Math.random() * (cab.maxY - cab.minY - 24);
      b.eWaitTimer = 0.4 + Math.random() * 1.4;
      passengers.push(b);
    }

    state.elevatorRide = {
      fromFloor: elev.floor,
      toFloor: elev.targetFloor,
      elapsed: 0,
      duration: dur,
      dingPlayed: false,
      cab,
      passengers,
      bodyReportDelay: 2.0
    };
    AUDIO.elevatorHum(elev.targetFloor > elev.floor);
    toast(`🛗 Elevador em movimento com ${passengers.length} pessoas! Você pode andar, usar habilidades, eliminar (Q) ou reportar (R)!`, 4.2);
  }

  function updateElevatorRide(dt) {
    const ride = state.elevatorRide;
    if (!ride) return;
    ride.elapsed += dt;
    state.elapsed += dt;
    const cab = ride.cab;
    const me = state.me;

    if (state.sabotageGlobalCd > 0) state.sabotageGlobalCd -= dt;
    if (state.emergencyCd > 0) state.emergencyCd -= dt;

    // Human movement & cooldowns inside moving elevator!
    if (me) {
      if (me.killCd > 0) me.killCd -= dt;
      if (me.abilityCd > 0) me.abilityCd -= dt;
      if (me.glockCd > 0) me.glockCd -= dt;
      if (me.stunTimer > 0) me.stunTimer -= dt;
      if (me.abilityActive > 0) {
        me.abilityActive -= dt;
        if (me.abilityActive <= 0) {
          me.invisible = false;
          if (me.role.id === 'ovo' && me.disguiseHex) {
            startEggMorph(me, null);
          } else {
            me.disguiseHex = null;
            me.disguiseName = null;
            me.disguiseColor = null;
            me.disguiseHat = null;
          }
        }
      }
      updateEggMorph(me, dt);

      if (me.stunTimer <= 0) {
        let ix = 0, iy = 0;
        if (state.keys['w'] || state.keys['arrowup']) iy -= 1;
        if (state.keys['s'] || state.keys['arrowdown']) iy += 1;
        if (state.keys['a'] || state.keys['arrowleft']) ix -= 1;
        if (state.keys['d'] || state.keys['arrowright']) ix += 1;
        if (ix === 0 && iy === 0 && state.drag.active) {
          ix = state.drag.dx; iy = state.drag.dy;
        }
        const len = Math.hypot(ix, iy);
        if (len > 0.05) {
          ix /= len; iy /= len;
          const spd = 210 * (me.alive ? 1 : 1.2);
          me.ex = Math.max(cab.minX, Math.min(cab.maxX, me.ex + ix * spd * dt));
          me.ey = Math.max(cab.minY, Math.min(cab.maxY, me.ey + iy * spd * dt));
          me.facing = Math.atan2(iy, ix);
          me.moving = true;
          me.walkPhase += dt * 10;
          state.stepTimer -= dt;
          if (state.stepTimer <= 0 && me.alive) {
            AUDIO.step();
            state.stepTimer = 0.28;
          }
        } else {
          me.moving = false;
        }
      }
    }

    // Bots walk around inside the elevator cabin (and bot impostors can strike!)
    for (const p of ride.passengers) {
      if (p.angelShield > 0) p.angelShield = Math.max(0, p.angelShield - dt);
      if (p.activeSymbol) {
        p.activeSymbol.life -= dt;
        if (p.activeSymbol.life <= 0) p.activeSymbol = null;
      }
      if (p.isHuman || !p.alive) continue;
      if (p.killCd > 0) p.killCd -= dt;
      if (p.stunTimer > 0) { p.stunTimer -= dt; p.moving = false; continue; }

      if (p.eWaitTimer > 0) {
        p.eWaitTimer -= dt;
        p.moving = false;
      } else {
        const dx = p.etx - p.ex;
        const dy = p.ety - p.ey;
        const d = Math.hypot(dx, dy);
        if (d < 8) {
          p.eWaitTimer = 0.8 + Math.random() * 1.8;
          p.etx = cab.minX + 18 + Math.random() * (cab.maxX - cab.minX - 36);
          p.ety = cab.minY + 12 + Math.random() * (cab.maxY - cab.minY - 24);
          p.moving = false;
        } else {
          const spd = 115 * dt;
          p.ex += (dx / d) * Math.min(d, spd);
          p.ey += (dy / d) * Math.min(d, spd);
          p.facing = Math.atan2(dy, dx);
          p.moving = true;
          p.walkPhase += dt * 8.5;
        }
      }

      // Bot impostor opportunistic kill inside elevator!
      if (p.team === 'impostor' && p.killCd <= 0 && Math.random() < dt * 0.22) {
        const prey = nearestPlayer(p, 85, o => o.team === 'crew');
        if (prey) {
          performKill(p, prey);
          p.killCd = 22;
          if (state.phase !== 'elevator') return;
        }
      }
    }

    // Floating texts & tracers update
    for (let i = state.tracers.length - 1; i >= 0; i--) {
      state.tracers[i].life -= dt;
      if (state.tracers[i].life <= 0) state.tracers.splice(i, 1);
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      state.floatTexts[i].y -= dt * 24;
      state.floatTexts[i].life -= dt;
      if (state.floatTexts[i].life <= 0) state.floatTexts.splice(i, 1);
    }

    updateDynamicActionButtons();

    if (!ride.dingPlayed && ride.elapsed >= ride.duration * 0.88) {
      ride.dingPlayed = true;
      AUDIO.elevatorDing();
    }
    if (ride.elapsed >= ride.duration) {
      const dest = MAP.ELEVATORS[ride.toFloor];
      // Exit all passengers onto destination floor!
      ride.passengers.forEach((p, idx) => {
        p.inElevator = false;
        p.floor = ride.toFloor;
        const ang = (idx / Math.max(1, ride.passengers.length)) * Math.PI * 2;
        const spread = idx === 0 ? 0 : 28 + (idx % 2) * 18;
        p.x = dest.x + Math.cos(ang) * spread;
        p.y = dest.y + (ride.toFloor === 1 ? 36 : 48) + Math.sin(ang) * (spread * 0.5);
        p.path = [];
      });
      // Carry any unreported elevator bodies onto the destination floor!
      state.bodies.forEach(b => {
        if (b.inElevator) {
          b.inElevator = false;
          b.floor = ride.toFloor;
          b.x = dest.x + (Math.random() - 0.5) * 44;
          b.y = dest.y + (ride.toFloor === 1 ? 38 : 48);
          b.room = MAP.getRoomAt(b.x, b.y, ride.toFloor);
        }
      });
      state.camX = me.x - canvas.width / 2;
      state.camY = me.y - canvas.height / 2;
      state.fullMapFloor = me.floor;
      state.elevatorRide = null;
      state.phase = 'playing';
      updateHUD();
      toast(`🛗 Você chegou ao ${me.floor}º Andar (${MAP.MAP_NAME})!`, 3.5);
    }
  }

  // ==================== ACTIONS & ABILITIES ====================
  function nearestPlayer(from, maxDist, filterFn) {
    if (state.phase === 'elevator' && from.inElevator) {
      let best = null, bestD = maxDist;
      for (const p of state.players) {
        if (p.id === from.id || !p.alive || !p.inElevator) continue;
        if (filterFn && !filterFn(p)) continue;
        const d = Math.hypot(p.ex - from.ex, p.ey - from.ey);
        if (d < bestD) { bestD = d; best = p; }
      }
      return best;
    }
    const fl = from.floor || 1;
    let best = null, bestD = maxDist;
    for (const p of state.players) {
      if (p.id === from.id || !p.alive || (p.floor || 1) !== fl) continue;
      if (filterFn && !filterFn(p)) continue;
      const d = Math.hypot(p.x - from.x, p.y - from.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function nearestBody(from, maxDist) {
    if (state.phase === 'elevator' && from.inElevator) {
      let best = null, bestD = maxDist;
      for (const b of state.bodies) {
        if (b.reported || !b.inElevator) continue;
        const d = Math.hypot(b.ex - from.ex, b.ey - from.ey);
        if (d < bestD) { bestD = d; best = b; }
      }
      return best;
    }
    const fl = from.floor || 1;
    let best = null, bestD = maxDist;
    for (const b of state.bodies) {
      if (b.reported || b.inElevator || (b.floor || 1) !== fl) continue;
      const d = Math.hypot(b.x - from.x, b.y - from.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  function nearestVent(from, maxDist) {
    const fl = from.floor || 1;
    let best = null, bestD = maxDist;
    for (const v of MAP.VENTS) {
      if ((v.floor || 1) !== fl) continue;
      const d = Math.hypot(v.x - from.x, v.y - from.y);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  function findInteractable() {
    const me = state.me;
    if (!me) return null;
    const fl = me.floor || 1;

    // 0. Panoramic Elevator OR Spiral Staircase (both maps, alive or ghost!)
    const elev = MAP.ELEVATORS[fl];
    if (elev && Math.hypot(elev.x - me.x, elev.y - me.y) < elev.interactRadius) {
      const lbl = elev.isSpiralStair
        ? (fl === 1 ? 'Subir Escada' : 'Descer Escada')
        : (elev.multiFloor ? 'Elevador' : (fl === 1 ? 'Subir 2º' : 'Descer 1º'));
      return { kind: 'elevator', data: elev, label: lbl };
    }

    // In Shooter Mode, only Elevator / Spiral Stairs are interactable (no meetings/tasks!)
    if (state.gameMode === 'shooter') return null;

    // 1. Sabotage fix point (alive only, same floor)
    if (me.alive && state.sabotage) {
      for (const pt of state.sabotage.points) {
        if (!pt.fixed && (pt.floor || 1) === fl && Math.hypot(pt.x - me.x, pt.y - me.y) < 92) {
          return { kind: 'sabotage', data: pt, label: `Consertar` };
        }
      }
    }

    // 2. Emergency Button on Dining Table (Floor 1, alive only)
    if (me.alive && fl === 1 && Math.hypot(MAP.EMERGENCY_BUTTON.x - me.x, MAP.EMERGENCY_BUTTON.y - me.y) < MAP.EMERGENCY_BUTTON.interactRadius) {
      return { kind: 'emergency', label: `Reunião (${state.emergencyMeetingsLeft})` };
    }

    // 3. Security Cameras Terminal (Floor 1)
    if (me.alive && fl === 1 && Math.hypot(MAP.CAMERA_CONSOLE.x - me.x, MAP.CAMERA_CONSOLE.y - me.y) < MAP.CAMERA_CONSOLE.interactRadius) {
      return { kind: 'cameras', label: 'Câmeras' };
    }

    // 4. Tasks on same floor (Crew alive OR ghost!)
    if (me.team === 'crew') {
      for (const t of state.myTasks) {
        if (!t.done && (t.floor || 1) === fl && Math.hypot(t.x - me.x, t.y - me.y) < 84) {
          return { kind: 'task', data: t, label: 'Tarefa' };
        }
      }
    }
    return null;
  }

  function handleUse() {
    if (state.phase !== 'playing') return;
    const inter = findInteractable();
    if (!inter) return;

    if (inter.kind === 'elevator') {
      startElevatorRide(inter.data);
    } else if (inter.kind === 'sabotage') {
      MINI.openTaskMinigame({ title: `Reparar: ${inter.data.label}`, room: inter.data.room, type: 'wires' }, () => {
        fixSabotagePoint(inter.data.id, state.me);
      });
    } else if (inter.kind === 'emergency') {
      if (state.emergencyMeetingsLeft <= 0) {
        toast('Você já usou as 2 reuniões de emergência desta partida!');
        return;
      }
      if (state.emergencyCd > 0) {
        toast(`Aguarde ${Math.ceil(state.emergencyCd)}s para chamar outra reunião.`);
        return;
      }
      if (state.sabotage) {
        toast('Resolva a sabotagem ativa antes de apertar o botão de emergência!');
        return;
      }
      state.emergencyMeetingsLeft--;
      triggerMeeting(state.me, null);
    } else if (inter.kind === 'cameras') {
      openCameraModal();
    } else if (inter.kind === 'task') {
      MINI.openTaskMinigame(inter.data, () => {
        inter.data.done = true;
        state.coins += 20;
        addFloatText(state.me.x, state.me.y - 30, '+20 🪙 Tarefa Concluída!', '#6ef2a5');
        updateHUD();
        checkWinConditions();
      });
    }
  }

  function handleReport() {
    if ((state.phase !== 'playing' && state.phase !== 'elevator') || !state.me.alive) return;
    const body = nearestBody(state.me, 145);
    if (!body) return;
    triggerMeeting(state.me, body);
  }

  function assignGhostRole(player) {
    if (!player) return;
    player.ghostRole = null;
    if (player.isHuman) updateHUD();
  }

  function renderInfluencerBar() {
    const row = document.getElementById('influencerSymbolsRow');
    if (!row) return;
    row.innerHTML = '';
    DATA.INFLUENCER_SYMBOLS.forEach((sym, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'influencer-sym-btn';
      btn.style.borderColor = sym.color;
      btn.innerHTML = `
        <span class="influencer-sym-emoji">${sym.emoji}</span>
        <span class="influencer-sym-lbl">${sym.label}</span>
        <span class="influencer-sym-key">[${idx + 1}]</span>
      `;
      btn.onclick = () => sendInfluencerSymbol(sym.id);
      row.appendChild(btn);
    });
  }

  function sendInfluencerSymbol(symbolId) {
    const me = state.me;
    if ((state.phase !== 'playing' && state.phase !== 'elevator') || !me || me.alive || !me.ghostRole || me.ghostRole.id !== 'influencer') return;
    if (me.abilityCd > 0) {
      toast(`✨ Aguarde ${Math.ceil(me.abilityCd)}s para enviar outro símbolo.`);
      return;
    }
    const sym = DATA.INFLUENCER_SYMBOLS.find(s => s.id === symbolId) || DATA.INFLUENCER_SYMBOLS[0];
    const fl = me.floor || 1;
    // Pick nearest living crewmate on same floor (prefer within 480px, else any living crewmate on floor)
    const target = nearestPlayer(me, 480, p => p.team === 'crew') || nearestPlayer(me, 9999, p => p.team === 'crew');
    me.abilityCd = me.ghostRole.cooldown;
    AUDIO.influencerSymbol();

    if (target) {
      target.activeSymbol = {
        emoji: sym.emoji,
        label: sym.label,
        color: sym.color,
        life: me.ghostRole.duration,
        maxLife: me.ghostRole.duration
      };
      if (sym.id === 'danger' || sym.id === 'run') {
        target.waitTimer = 0; // Crewmate AI reacts immediately and moves!
      }
      toast(`✨ Símbolo ${sym.emoji} "${sym.label}" enviado para ${target.name}!`, 3.2);
    } else {
      state.ghostSymbols.push({
        x: me.x,
        y: me.y - 26,
        floor: fl,
        emoji: sym.emoji,
        label: sym.label,
        color: sym.color,
        life: me.ghostRole.duration,
        maxLife: me.ghostRole.duration
      });
      toast(`✨ Símbolo ${sym.emoji} "${sym.label}" enviado neste andar!`, 3.2);
    }
  }

  function performKill(killer, victim) {
    if (!victim.alive) return;
    // Check Guardian Angel shield first!
    if (victim.angelShield > 0) {
      victim.angelShield = 0;
      AUDIO.shield();
      addFloatText(victim.x, victim.y - 38, '👼 ANJO BLOQUEOU O ATAQUE!', '#ffe680');
      toast(`👼 O Escudo do Anjo da Guarda protegeu ${victim.name}!`, 4);
      killer.killCd = 14;
      return;
    }
    // Check vest or doctor shield!
    if (victim.hasVestActive || (victim.role.id === 'medico' && victim.abilityActive > 0)) {
      victim.hasVestActive = false;
      AUDIO.shield();
      addFloatText(victim.x, victim.y - 34, '🛡️ ATAQUE BLOQUEADO!', '#6ef2a5');
      if (victim.isHuman) toast('🛡️ Seu Colete/Escudo bloqueou um ataque de impostor!');
      killer.killCd = 14;
      return;
    }

    victim.alive = false;
    victim.moving = false;
    assignGhostRole(victim);
    AUDIO.kill();

    const inElev = state.phase === 'elevator' && victim.inElevator;
    state.bodies.push({
      victimId: victim.id,
      victimName: victim.name,
      color: victim.color,
      floor: victim.floor || 1,
      x: victim.x,
      y: victim.y,
      inElevator: inElev,
      ex: victim.ex || 270,
      ey: victim.ey || 220,
      room: inElev ? 'Elevador' : MAP.getRoomAt(victim.x, victim.y, victim.floor || 1),
      time: state.elapsed,
      reported: false
    });

    if (killer.isHuman) {
      if (inElev) {
        killer.ex = victim.ex;
        killer.ey = victim.ey;
      } else {
        killer.x = victim.x;
        killer.y = victim.y;
      }
      state.coins += 25;
      addFloatText(inElev ? victim.ex : victim.x, (inElev ? victim.ey : victim.y) - 30, `☠️ ${victim.name} eliminado!`, '#ff6b78');
    } else if (victim.isHuman) {
      playDeathAnimation(killer, victim);
    }

    checkWinConditions();
  }

  let nextDebugDeathIdx = 0;
  function playDeathAnimation(killer, victim, forcedKind = null) {
    closeAllSideModals();
    const kind = forcedKind !== null ? (forcedKind % 5) : Math.floor(Math.random() * 5);
    const screen = document.getElementById('deathAnimScreen');
    const c = document.getElementById('deathAnimCanvas');
    const badge = document.getElementById('deathAnimBadge');
    const title = document.getElementById('deathAnimTitle');
    const sub = document.getElementById('deathAnimSub');

    badge.textContent = `☠️ ${RENDER.DEATH_ANIM_NAMES[kind]}`;
    title.textContent = `ELIMINADO POR ${killer.name.toUpperCase()}!`;
    sub.textContent = victim.alive
      ? 'Prévia de Animação de Morte (Modo Debug)'
      : (victim.ghostRole
        ? `Você virou ${victim.ghostRole.icon} ${victim.ghostRole.name.toUpperCase()}! ${victim.ghostRole.desc}`
        : 'Você agora é um Fantasma — ainda pode concluir suas tarefas pelo mapa!');

    screen.classList.remove('hidden');

    // Play matching kill sound effect!
    if (kind === 0) AUDIO.killTongue();
    else if (kind === 1) AUDIO.gunshot();
    else if (kind === 2) AUDIO.killSlash();
    else if (kind === 3) AUDIO.killLaser();
    else AUDIO.killSlam();

    const startTs = performance.now();
    const durMs = 2700;
    const animObj = { killer, victim, kind };

    function stepAnim(now) {
      const p = (now - startTs) / durMs;
      RENDER.renderDeathCutscene(c, animObj, p);
      if (p < 1) {
        requestAnimationFrame(stepAnim);
      } else {
        screen.classList.add('hidden');
        if (!victim.alive) {
          if (victim.ghostRole) {
            toast(`${victim.ghostRole.icon} Você virou ${victim.ghostRole.name}! ${victim.ghostRole.desc}`, 6);
          } else {
            toast('👻 Você agora é um fantasma e ainda pode concluir suas tarefas!', 4.5);
          }
        }
        updateHUD();
      }
    }
    requestAnimationFrame(stepAnim);
  }

  function handleKill() {
    const me = state.me;
    if ((state.phase !== 'playing' && state.phase !== 'elevator') || !me.alive || me.team !== 'impostor' || me.killCd > 0) return;
    const target = nearestPlayer(me, 105, p => p.team === 'crew');
    if (!target) return;
    performKill(me, target);
    me.killCd = 20;
  }

  function openOvoModal() {
    const me = state.me;
    if (!me || !me.alive || me.role.id !== 'ovo') return;
    const grid = document.getElementById('ovoTargetsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const targets = state.players.filter(p => p.alive && !p.isHuman && p.team === 'crew');
    if (!targets.length) {
      toast('🥚 Não há tripulantes vivos para copiar!');
      return;
    }
    targets.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ovo-target-btn';
      btn.innerHTML = `
        <span class="ovo-color-dot" style="background:${t.color.hex}"></span>
        <div>
          <strong style="font-size:13.5px">${escapeHtml(t.name)}</strong><br/>
          <small style="color:#9db4d0">${t.color.name}</small>
        </div>
      `;
      btn.onclick = () => {
        document.getElementById('ovoModal').classList.add('hidden');
        startEggMorph(me, t);
      };
      grid.appendChild(btn);
    });
    document.getElementById('ovoModal').classList.remove('hidden');
  }

  function startEggMorph(player, target) {
    if (!player) return;
    AUDIO.eggMorph();
    const isRevert = !target;
    player.eggMorph = {
      elapsed: 0,
      duration: isRevert ? 0.9 : 1.15,
      isRevert,
      targetHex: target ? target.color.hex : null,
      targetName: target ? target.name : null,
      targetColor: target ? target.color.name : null,
      targetHat: target ? target.hat : null,
      switched: false
    };
    if (!isRevert) {
      player.abilityActive = player.role.duration || 15;
      player.abilityCd = player.role.cooldown || 22;
      if (player.isHuman) {
        toast(`🥚 Transformando-se em ${target.name} (${target.color.name}) por ${player.role.duration}s!`, 4);
      }
    } else {
      player.abilityActive = 0;
      if (player.isHuman) {
        toast('🥚 Voltando à sua forma original...', 2.5);
      }
    }
  }

  function updateEggMorph(p, dt) {
    if (!p || !p.eggMorph) return;
    const em = p.eggMorph;
    em.elapsed += dt;
    if (!em.switched && em.elapsed >= em.duration * 0.55) {
      em.switched = true;
      if (em.isRevert) {
        p.disguiseHex = null;
        p.disguiseName = null;
        p.disguiseColor = null;
        p.disguiseHat = null;
      } else {
        p.disguiseHex = em.targetHex;
        p.disguiseName = em.targetName;
        p.disguiseColor = em.targetColor;
        p.disguiseHat = em.targetHat;
      }
    }
    if (em.elapsed >= em.duration) {
      p.eggMorph = null;
    }
  }

  function handleAbility() {
    const me = state.me;
    if ((state.phase !== 'playing' && state.phase !== 'elevator') || !me) return;

    // Ghost Abilities: Anjo da Guarda (Proteger) OR Influencer (Símbolos)
    if (!me.alive) {
      if (!me.ghostRole) return;
      if (me.ghostRole.id === 'anjo') {
        if (me.abilityCd > 0) return;
        const target = nearestPlayer(me, 260, p => p.team === 'crew') || nearestPlayer(me, 260);
        if (!target) {
          toast('👼 Aproxime-se de um tripulante vivo para ativar o Escudo Angelical!');
          return;
        }
        target.angelShield = me.ghostRole.duration;
        me.abilityCd = me.ghostRole.cooldown;
        AUDIO.shield();
        addFloatText(target.x, target.y - 38, '👼 ESCUDO ANGELICAL!', '#ffe680');
        toast(`👼 Você protegeu ${target.name} com o Escudo Angelical por ${me.ghostRole.duration}s!`, 4);
      } else if (me.ghostRole.id === 'influencer') {
        AUDIO.click();
        state.influencerBarOpen = !state.influencerBarOpen;
        if (state.influencerBarOpen) renderInfluencerBar();
        updateHUD();
      }
      return;
    }

    if (me.abilityCd > 0) return;
    if (state.gameMode === 'shooter') {
      me.dashActive = 0.35;
      me.abilityActive = 0.35;
      me.abilityCd = 3.5;
      AUDIO.ability();
      addFloatText(me.x, me.y - 30, '⚡ DASH!', '#5ecbff');
      return;
    }
    const r = me.role;
    AUDIO.ability();

    if (r.id === 'detetive') {
      me.abilityActive = r.duration;
      me.abilityCd = r.cooldown;
      toast('🔍 Pegadas recentes reveladas pelo navio por 10s!');
    } else if (r.id === 'medico') {
      me.abilityActive = r.duration;
      me.abilityCd = r.cooldown;
      toast('🩺 Escudo Médico ativado por 8s!');
    } else if (r.id === 'engenheiro' || r.id === 'mecanico' || r.id === 'sabotador') {
      me.abilityActive = r.duration;
      me.abilityCd = r.cooldown;
      toast(`⚡ Velocidade turbinada por ${r.duration}s!`);
    } else if (r.id === 'vigia') {
      me.abilityActive = r.duration;
      me.abilityCd = r.cooldown;
      toast('📡 Sonar ativado! Veja posições no minimapa e na planta (M) por 8s!');
    } else if (r.id === 'guarda') {
      me.abilityActive = r.duration;
      me.abilityCd = r.cooldown;
      toast('🛡️ Lanterna Real ativada! Visão ampliada por 9s!');
    } else if (r.id === 'xerife') {
      const target = nearestPlayer(me, 130);
      if (!target) { toast('Aproxime-se de um suspeito para usar Justiça!'); return; }
      me.abilityCd = r.cooldown;
      if (target.team === 'impostor') {
        performKill(me, target);
        toast(`⭐ Justiça feita! ${target.name} era IMPOSTOR!`);
      } else {
        me.stunTimer = 4;
        toast(`⚠️ ${target.name} era INOCENTE! Você ficou atordoado por 4s!`, 4);
      }
    } else if (r.id === 'sombra') {
      me.invisible = true;
      me.abilityActive = r.duration;
      me.abilityCd = r.cooldown;
      toast('👤 Você ficou quase invisível por 7s!');
    } else if (r.id === 'camaleao') {
      const aliveCrew = state.players.filter(p => p.alive && !p.isHuman && p.team === 'crew');
      if (!aliveCrew.length) return;
      const copy = aliveCrew[Math.floor(Math.random() * aliveCrew.length)];
      me.disguiseHex = copy.color.hex;
      me.disguiseName = copy.name;
      me.disguiseColor = copy.color.name;
      me.abilityActive = r.duration;
      me.abilityCd = r.cooldown;
      toast(`🎭 Disfarçado como ${copy.name} (${copy.color.name}) por ${r.duration}s!`);
    } else if (r.id === 'ovo') {
      if (me.disguiseHex) {
        startEggMorph(me, null);
      } else {
        openOvoModal();
      }
    }
  }

  function handleVent() {
    const me = state.me;
    if (state.phase !== 'playing' || !me.alive) return;
    if (me.team !== 'impostor' && me.role.id !== 'engenheiro') {
      toast('Apenas Impostores e o Engenheiro Naval podem usar os tubos de ventilação (V).');
      return;
    }

    document.getElementById('ventOverlay').classList.add('hidden');
    if (me.inVent) {
      me.inVent = false;
      state.ventArrowHit = null;
      AUDIO.vent();
      return;
    }

    const v = nearestVent(me, 95);
    if (!v) {
      toast('Fique perto de um tubo de ventilação para entrar (V).');
      return;
    }
    me.inVent = true;
    me.currentVentId = v.id;
    me.x = v.x;
    me.y = v.y;
    AUDIO.vent();
    toast('🕳️ Clique na seta para ir ao próximo tubo, ou aperte V para sair!', 3);
  }

  function tryClickVentArrow(clientX, clientY) {
    if (state.phase !== 'playing' || !state.me || !state.me.inVent || !state.ventArrowHit) return false;
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);
    const hit = state.ventArrowHit;
    if (Math.hypot(x - hit.x, y - hit.y) <= hit.r) {
      const dest = hit.targetVent;
      state.me.x = dest.x;
      state.me.y = dest.y;
      state.me.floor = dest.floor || 1;
      state.me.currentVentId = dest.id;
      AUDIO.vent();
      return true;
    }
    return false;
  }

  function handleGlock() {
    const me = state.me;
    if ((state.phase !== 'playing' && state.phase !== 'elevator') || !me.alive) return;
    if (!state.ownedItems.has('glock')) {
      toast('Compre a Glock 9mm na Loja (🛒) para atirar com G!');
      return;
    }
    if (me.glockAmmo <= 0) { toast('🔫 Sem munição na Glock nesta partida!'); return; }
    if (me.glockCd > 0) return;

    me.glockAmmo--;
    me.glockCd = 5;
    AUDIO.gunshot();

    if (state.phase === 'elevator' && me.inElevator) {
      const hit = nearestPlayer(me, 320);
      if (hit) {
        if (hit.team === 'impostor' || me.team === 'impostor') {
          performKill(me, hit);
          toast(`🔫 Acertou ${hit.name} no elevador! (${me.glockAmmo} balas restantes)`);
        } else {
          hit.stunTimer = 5;
          toast(`🔫 Você acertou ${hit.name}, que é INOCENTE! Ele foi atordoado. (${me.glockAmmo} balas)`);
        }
      } else {
        toast(`🔫 Disparo perdido no elevador! (${me.glockAmmo} balas restantes)`);
      }
      updateHUD();
      return;
    }

    // Shoot toward nearest visible target in range on SAME floor
    const fl = me.floor || 1;
    const range = 340;
    let hit = null, bestD = range;
    for (const p of state.players) {
      if (p.id === me.id || !p.alive || (p.floor || 1) !== fl) continue;
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      if (d < bestD && MAP.hasLineOfSight(me.x, me.y, p.x, p.y, fl)) {
        bestD = d; hit = p;
      }
    }

    if (hit) {
      state.tracers.push({ x1: me.x, y1: me.y, x2: hit.x, y2: hit.y, life: 0.25 });
      if (hit.team === 'impostor' || me.team === 'impostor') {
        performKill(me, hit);
        toast(`🔫 Acertou ${hit.name}! (${me.glockAmmo} balas restantes)`);
      } else {
        hit.stunTimer = 5;
        toast(`🔫 Você acertou ${hit.name}, que é INOCENTE! Ele foi atordoado. (${me.glockAmmo} balas)`);
      }
    } else {
      const tx = me.x + Math.cos(me.facing) * 260;
      const ty = me.y + Math.sin(me.facing) * 260;
      state.tracers.push({ x1: me.x, y1: me.y, x2: tx, y2: ty, life: 0.25 });
      toast(`🔫 Disparo perdido! (${me.glockAmmo} balas restantes)`);
    }
    updateHUD();
  }

  // ==================== SABOTAGE ====================
  function startSabotage(type, triggerBy) {
    if (type === 'doors') {
      MAP.lockNearbyDoors(triggerBy.x, triggerBy.y);
      AUDIO.vent();
      if (triggerBy.isHuman) toast('🚪 Comportas próximas trancadas por 12 segundos!');
      state.sabotageGlobalCd = 18;
      return;
    }
    if (state.sabotage) return;

    const pts = (MAP.SABOTAGE_POINTS[type] || []).map(p => ({ ...p, fixed: false }));
    const isCritical = (type === 'boiler' || type === 'hull');
    const locList = pts.map(p => p.room).join(' e ');
    const names = {
      lights: `APAGÃO ELÉTRICO — Conserte em ${locList}!`,
      boiler: `SOBRECARGA NA CALDEIRA — Estabilize ${locList}!`,
      hull:   `VAZAMENTO CRÍTICO — Resolva em ${locList}!`,
      comms:  `COMUNICAÇÕES SABOTADAS — Restaure em ${locList}!`
    };
    state.sabotage = {
      type,
      label: names[type],
      timer: isCritical ? 55 : null,
      points: pts
    };
    state.sabotageGlobalCd = 28;
    AUDIO.alarm();
    updateHUD();
  }

  function fixSabotagePoint(pointId, fixer) {
    if (!state.sabotage) return;
    const pt = state.sabotage.points.find(p => p.id === pointId);
    if (pt) pt.fixed = true;
    if (state.sabotage.points.every(p => p.fixed)) {
      state.sabotage = null;
      AUDIO.taskDone();
      toast(`✅ Sabotagem resolvida por ${fixer.name}!`);
      if (fixer.isHuman) state.coins += 20;
      updateHUD();
    } else {
      toast(`🔧 1/2 válvulas estabilizada! Falta a outra!`);
    }
  }

  // ==================== MEETING & VOTING ====================
  function triggerMeeting(caller, body) {
    if (state.gameMode === 'shooter') return;
    if (state.phase !== 'playing' && state.phase !== 'elevator') return;
    if (state.elevatorRide) {
      state.elevatorRide = null;
      state.players.forEach(p => { p.inElevator = false; });
      state.bodies.forEach(b => { b.inElevator = false; });
    }
    state.phase = 'meeting';
    MAP.clearDoorLocks();
    if (state.me.inVent) {
      state.me.inVent = false;
      document.getElementById('ventOverlay').classList.add('hidden');
    }
    closeAllSideModals();
    AUDIO.foghorn();

    // Mark all current bodies reported
    state.bodies.forEach(b => b.reported = true);

    const meeting = {
      caller,
      body,
      timer: state.me && state.me.alive ? 75 : 14,
      votes: {}, // voterId -> targetId | 'skip'
      myVoted: false,
      ended: false,
      preferSkip: false,
      playerAccusedId: null
    };
    state.meeting = meeting;

    const reasonEl = document.getElementById('meetingReason');
    if (body) {
      const age = Math.max(1, Math.round(state.elapsed - body.time));
      const extra = (state.me.role.id === 'medico') ? ` · Legista: caiu há ~${age}s` : '';
      reasonEl.textContent = `☠️ ${caller.name} reportou o corpo de ${body.victimName} (${body.color.name}) em ${body.room}!${extra}`;
    } else {
      reasonEl.textContent = `🚨 ${caller.name} pressionou o botão vermelho na Sala de Jantar!`;
    }

    const logEl = document.getElementById('meetingChatLog');
    logEl.innerHTML = '';
    appendChat(null, body
      ? `Corpo encontrado em ${body.room}. Discuta no chat abaixo — os hóspedes respondem às suas perguntas e acusações!`
      : `Reunião de emergência na Sala de Jantar! Converse no chat ou vote em um suspeito.`, 'system');

    renderMeetingPlayers();
    renderQuickChats();
    document.getElementById('meetingModal').classList.remove('hidden');

    // Staggered opening AI chat
    const openers = AI.generateOpeningChatter(state, meeting);
    openers.forEach((m, idx) => {
      setTimeout(() => {
        if (state.phase === 'meeting' && state.meeting === meeting) {
          appendChat(m.author, m.text);
          AUDIO.chat();
        }
      }, 900 + idx * 1400);
    });
  }

  function appendChat(author, text, extraClass = '') {
    const log = document.getElementById('meetingChatLog');
    const div = document.createElement('div');
    div.className = `chat-msg ${extraClass}`;
    if (author) {
      div.innerHTML = `<span class="chat-author" style="color:${author.color.hex}">${author.name} (${author.color.name}):</span> ${escapeHtml(text)}`;
    } else {
      div.textContent = text;
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderQuickChats() {
    const row = document.getElementById('quickChatRow');
    row.innerHTML = '';
    const chips = [
      'Onde vocês estavam?',
      `Eu estava em ${state.me.lastRoom}!`,
      'Melhor dar Skip agora.',
      'Alguém viu algo perto do corpo?'
    ];
    chips.forEach(text => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quick-chip';
      b.textContent = text;
      b.onclick = () => sendPlayerChat(text);
      row.appendChild(b);
    });
  }

  function sendPlayerChat(text) {
    if (state.phase !== 'meeting' || !state.meeting || !state.me.alive) return;
    const clean = text.trim();
    if (!clean) return;
    appendChat(state.me, clean, 'me');
    AUDIO.chat();
    if (NET.isInRoom()) NET.sendChat(clean);

    const replies = AI.respondToPlayerChat(state, state.meeting, clean);
    replies.forEach((r, i) => {
      setTimeout(() => {
        if (state.phase === 'meeting' && state.meeting) {
          appendChat(r.author, r.text);
          AUDIO.chat();
        }
      }, 750 + i * 1100);
    });
  }

  function renderMeetingPlayers() {
    const grid = document.getElementById('meetingPlayersGrid');
    const meeting = state.meeting;
    grid.innerHTML = '';

    for (const p of state.players) {
      const card = document.createElement('div');
      const selected = meeting.votes[state.me.id] === p.id;
      card.className = `vote-card ${!p.alive ? 'dead' : ''} ${selected ? 'selected' : ''}`;

      const voters = Object.entries(meeting.votes).filter(([, t]) => t === p.id);
      const pips = voters.map(([vid]) => {
        const vp = state.players.find(x => x.id === vid);
        return `<span class="vote-pip" style="background:${vp ? vp.color.hex : '#fff'}"></span>`;
      }).join('');

      const canVote = state.me.alive && !meeting.myVoted && p.alive;
      card.innerHTML = `
        <div class="vote-card-left">
          <canvas class="vote-portrait" width="42" height="44" style="flex-shrink:0"></canvas>
          <div>
            <div class="vote-name">${p.name} ${p.isHuman ? '(Você)' : ''}</div>
            <div class="vote-meta">${p.color.name} · ${p.alive ? 'Vivo' : '☠️ Eliminado'}</div>
            <div class="vote-tally">${pips}</div>
          </div>
        </div>
        <button class="vote-btn" ${canVote ? '' : 'disabled'}>Votar</button>
      `;
      const pCanvas = card.querySelector('.vote-portrait');
      const pctx = pCanvas.getContext('2d');
      pctx.save();
      pctx.translate(21, 27);
      RENDER.drawCrewmateSprite(pctx, {
        hex: p.color.hex,
        dark: p.color.dark,
        faceDir: 1,
        moving: false,
        alive: p.alive,
        hatId: p.hat ? p.hat.id : 'none',
        scale: 0.62
      });
      pctx.restore();
      card.querySelector('.vote-btn').onclick = () => castMyVote(p.id);
      grid.appendChild(card);
    }

    document.getElementById('btnSkipVote').disabled = !state.me.alive || meeting.myVoted;
  }

  function castMyVote(targetId) {
    if (!state.meeting || state.meeting.myVoted || !state.me.alive) return;
    state.meeting.votes[state.me.id] = targetId;
    state.meeting.myVoted = true;
    AUDIO.click();
    AI.computeBotVotes(state, state.meeting);
    renderMeetingPlayers();
    setTimeout(() => finalizeMeeting(), 1600);
  }

  function finalizeMeeting() {
    const meeting = state.meeting;
    if (!meeting || meeting.ended) return;
    meeting.ended = true;
    AI.computeBotVotes(state, meeting);
    renderMeetingPlayers();

    // Tally votes
    const counts = {};
    Object.values(meeting.votes).forEach(v => { counts[v] = (counts[v] || 0) + 1; });
    let topId = 'skip', topCount = 0, tie = false;
    for (const [id, c] of Object.entries(counts)) {
      if (c > topCount) { topCount = c; topId = id; tie = false; }
      else if (c === topCount) { tie = true; }
    }

    const ejected = (!tie && topId !== 'skip') ? state.players.find(p => p.id === topId) : null;
    if (ejected) {
      ejected.alive = false;
      assignGhostRole(ejected);
    }

    document.getElementById('meetingModal').classList.add('hidden');
    playEjection(ejected, tie);
  }

  function playEjection(ejected, tie) {
    state.phase = 'ejection';
    const screen = document.getElementById('ejectionScreen');
    const txt = document.getElementById('ejectionText');
    const sub = document.getElementById('ejectionSub');
    const c = document.getElementById('ejectionCanvas');
    const ctx = c.getContext('2d');
    screen.classList.remove('hidden');

    const isMansion = MAP.MAP_ID === 'mansion';
    const remImp = state.players.filter(p => p.alive && p.team === 'impostor').length;

    if (!ejected) {
      txt.textContent = isMansion
        ? (tie ? 'Empate na votação! Ninguém foi chutado para a rua.' : 'Votação pulada! Ninguém foi chutado para a rua.')
        : (tie ? 'Empate na votação! Ninguém foi lançado ao mar.' : 'Votação pulada! Ninguém foi lançado ao mar.');
      sub.textContent = isMansion
        ? `Ainda restam ${remImp} impostor(es) dentro da Casa.`
        : `Ainda restam ${remImp} impostor(es) a bordo do SS Virado.`;
    } else {
      txt.textContent = isMansion
        ? `${ejected.name} (${ejected.color.name}) foi chutado porta afora na rua!`
        : `${ejected.name} (${ejected.color.name}) foi lançado ao mar!`;
      sub.textContent = ejected.team === 'impostor'
        ? `✅ Ele ERA um Impostor (${ejected.role.name})! Restam ${remImp} impostor(es).`
        : `❌ Ele NÃO era um Impostor (${ejected.role.name}). Restam ${remImp} impostor(es).`;
    }

    // Pick a living crewmate to kick the ejected player out of the Mansion!
    const kicker = state.players.find(p => p.alive && (!ejected || p.id !== ejected.id)) || state.me;
    let kickSoundPlayed = false;
    let t = 0;

    const anim = setInterval(() => {
      t += 0.04;

      if (isMansion) {
        // ===== MANSION EJECTION: CREWMATE KICKS EJECTED OUT THE FRONT DOOR INTO THE STREET! =====
        // 1. Night sky
        const sky = ctx.createLinearGradient(0, 0, 0, 178);
        sky.addColorStop(0, '#070b18');
        sky.addColorStop(1, '#18213d');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, c.width, c.height);

        // Stars & crescent moon
        ctx.fillStyle = '#e8f1ff';
        const stars = [[210, 26], [265, 44], [320, 20], [410, 35], [475, 18], [555, 52], [380, 62], [240, 74]];
        for (const [sx, sy] of stars) ctx.fillRect(sx, sy, 2, 2);
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath(); ctx.arc(520, 42, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0c1224';
        ctx.beginPath(); ctx.arc(528, 37, 15, 0, Math.PI * 2); ctx.fill();

        // Iron garden fence in background
        ctx.strokeStyle = '#1b2030';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(145, 134); ctx.lineTo(600, 134);
        ctx.moveTo(145, 152); ctx.lineTo(600, 152);
        for (let fx = 160; fx < 600; fx += 18) {
          ctx.moveTo(fx, 126); ctx.lineTo(fx, 160);
        }
        ctx.stroke();

        // Sidewalk & Dark Street with dashed yellow road lines
        ctx.fillStyle = '#474c5c';
        ctx.fillRect(0, 158, c.width, 22);
        ctx.fillStyle = '#2d313d';
        ctx.fillRect(0, 178, c.width, 62);
        ctx.fillStyle = '#1d2029';
        ctx.fillRect(0, 180, c.width, 58);
        ctx.fillStyle = '#e6c24a';
        for (let rx = 20; rx < c.width; rx += 64) {
          ctx.fillRect(rx, 208, 34, 5);
        }

        // Street lamp at x=360
        ctx.fillStyle = '#141822';
        ctx.fillRect(356, 72, 6, 92);
        ctx.fillRect(346, 68, 26, 6);
        const lampGlow = ctx.createRadialGradient(359, 80, 4, 359, 145, 95);
        lampGlow.addColorStop(0, 'rgba(255, 228, 130, 0.42)');
        lampGlow.addColorStop(1, 'rgba(255, 228, 130, 0)');
        ctx.fillStyle = lampGlow;
        ctx.beginPath();
        ctx.moveTo(350, 74); ctx.lineTo(368, 74); ctx.lineTo(435, 200); ctx.lineTo(285, 200);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff0a6';
        ctx.beginPath(); ctx.arc(359, 78, 7, 0, Math.PI * 2); ctx.fill();

        // Mansion left stone facade
        ctx.fillStyle = '#2c2538';
        ctx.fillRect(0, 18, 144, 150);
        ctx.fillStyle = '#1e1928';
        ctx.fillRect(0, 10, 154, 14); // Roof overhang
        // Warm upper mansion window
        ctx.fillStyle = '#ffd573';
        ctx.fillRect(28, 42, 34, 32);
        ctx.strokeStyle = '#1a1523';
        ctx.lineWidth = 3;
        ctx.strokeRect(28, 42, 34, 32);
        ctx.beginPath(); ctx.moveTo(45, 42); ctx.lineTo(45, 74); ctx.moveTo(28, 58); ctx.lineTo(62, 58); ctx.stroke();

        // Grand Mansion Front Doorway + warm interior glow spilling out
        const doorOpen = Math.min(1, t / 0.45);
        ctx.fillStyle = '#ffcf70';
        ctx.fillRect(88, 92, 52, 74);
        ctx.fillStyle = 'rgba(255, 212, 118, 0.24)';
        ctx.beginPath();
        ctx.moveTo(140, 166); ctx.lineTo(225, 178); ctx.lineTo(225, 160); ctx.lineTo(140, 92);
        ctx.closePath();
        ctx.fill();

        // Swinging wooden door leaf
        ctx.fillStyle = '#5c331c';
        ctx.strokeStyle = '#241208';
        ctx.lineWidth = 2.5;
        const doorW = Math.max(8, 48 * (1 - doorOpen * 0.78));
        ctx.fillRect(88, 92, doorW, 74);
        ctx.strokeRect(88, 92, doorW, 74);
        // Stone entry step
        ctx.fillStyle = '#62687a';
        ctx.fillRect(136, 158, 28, 10);

        if (ejected) {
          const kickAt = 0.72;
          if (t >= kickAt && !kickSoundPlayed) {
            kickSoundPlayed = true;
            AUDIO.killSlam();
          }

          // Kicker crewmate at the Mansion doorway!
          const kickProg = Math.max(0, Math.min(1, (t - 0.45) / 0.35));
          const isKicking = t >= 0.62 && t <= 1.28;
          const kx = 114 + (isKicking ? 16 : kickProg * 8);
          const ky = 144;

          ctx.save();
          ctx.translate(kx, ky);
          ctx.rotate(isKicking ? -0.18 : (t > 0.45 && t < 0.62 ? -0.12 : 0));
          RENDER.drawCrewmateSprite(ctx, {
            hex: kicker ? kicker.color.hex : '#132ed1',
            dark: kicker ? kicker.color.dark : '#09158e',
            faceDir: 1,
            moving: false,
            alive: true,
            hatId: (kicker && kicker.hat) ? kicker.hat.id : 'none',
            scale: 0.98
          });
          // Extended kicking leg!
          if (isKicking) {
            ctx.fillStyle = kicker ? kicker.color.hex : '#132ed1';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(22, 10, 14, 7, -0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();

          // Comic POW! impact burst right at the kick moment!
          if (t >= kickAt && t < kickAt + 0.34) {
            const p = (t - kickAt) / 0.34;
            ctx.save();
            ctx.translate(158, 146);
            ctx.scale(0.8 + p * 0.7, 0.8 + p * 0.7);
            ctx.globalAlpha = 1 - p;
            ctx.fillStyle = '#ffdf4d';
            ctx.strokeStyle = '#ff4b2b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i < 12; i++) {
              const ang = (i * Math.PI) / 6;
              const rad = i % 2 === 0 ? 22 : 10;
              const bx = Math.cos(ang) * rad;
              const by = Math.sin(ang) * rad;
              if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Ejected player flying out the door & bouncing down the street!
          let px = 166;
          let py = 148;
          let rot = 0;
          if (t < kickAt) {
            // Nervous jitter before the kick
            px = 164 + Math.sin(t * 45) * 2;
            py = 148;
          } else {
            const ft = t - kickAt;
            if (ft < 1.35) {
              // Big launch arc out the doorway!
              const u = ft / 1.35;
              px = 166 + ft * 165;
              py = 148 - Math.sin(u * Math.PI) * 86 + u * 44;
              rot = ft * 7.8;
            } else if (ft < 2.15) {
              // Bounce on the asphalt street + dust puff!
              const u = (ft - 1.35) / 0.8;
              px = 166 + 1.35 * 165 + (ft - 1.35) * 110;
              py = 192 - Math.sin(u * Math.PI) * 38;
              rot = 1.35 * 7.8 + (ft - 1.35) * 5.2;
              if (u < 0.45) {
                ctx.fillStyle = `rgba(210, 215, 228, ${0.65 * (1 - u / 0.45)})`;
                ctx.beginPath(); ctx.arc(388 - u * 18, 206, 8 + u * 22, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(402 + u * 16, 208, 6 + u * 18, 0, Math.PI * 2); ctx.fill();
              }
            } else {
              // Skid to a halt on the street!
              const s = ft - 2.15;
              px = Math.min(548, 166 + 1.35 * 165 + 0.8 * 110 + s * 42);
              py = 194;
              rot = Math.PI / 2;
              if (s < 0.55) {
                ctx.fillStyle = `rgba(200, 205, 220, ${0.5 * (1 - s / 0.55)})`;
                ctx.beginPath(); ctx.arc(px - 22, 208, 9 + s * 14, 0, Math.PI * 2); ctx.fill();
              }
            }
          }

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          RENDER.drawCrewmateSprite(ctx, {
            hex: ejected.color.hex,
            dark: ejected.color.dark,
            faceDir: 1,
            moving: false,
            alive: true,
            hatId: ejected.hat ? ejected.hat.id : 'none',
            scale: 0.98
          });
          ctx.restore();
        }
      } else {
        // ===== SS VIRADO EJECTION: TUMBLING INTO DARK OCEAN WAVES =====
        ctx.fillStyle = '#061529';
        ctx.fillRect(0, 0, c.width, c.height);
        // Ocean waves
        ctx.fillStyle = '#0c2c52';
        ctx.fillRect(0, 160, c.width, 80);
        ctx.strokeStyle = '#6ec8f5';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x < c.width; x += 20) {
          ctx.lineTo(x, 160 + Math.sin(x * 0.05 + t * 5) * 6);
        }
        ctx.stroke();

        if (ejected) {
          const px = 80 + t * 145;
          const py = 54 + t * t * 36;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * 4);
          RENDER.drawCrewmateSprite(ctx, {
            hex: ejected.color.hex,
            dark: ejected.color.dark,
            faceDir: 1,
            moving: false,
            alive: true,
            hatId: ejected.hat ? ejected.hat.id : 'none',
            scale: 1.05
          });
          ctx.restore();
        }
      }
    }, 30);

    setTimeout(() => {
      clearInterval(anim);
      screen.classList.add('hidden');
      // Respawn everyone alive around the Grand Dining Table on 1º Andar!
      state.players.forEach((p, idx) => {
        if (!p.alive) return;
        const sp = MAP.SPAWN_POINTS[idx % MAP.SPAWN_POINTS.length];
        p.floor = 1;
        p.x = sp.x; p.y = sp.y;
        p.path = [];
        p.wantElevator = false;
        p.killCd = Math.max(p.killCd, 12);
      });
      state.emergencyCd = 15;
      if (!checkWinConditions()) {
        state.phase = 'playing';
        updateHUD();
      }
    }, 3600);
  }

  // ==================== WIN / LOSS CHECK ====================
  function checkWinConditions() {
    if (state.phase === 'gameover') return true;
    const aliveCrew = state.players.filter(p => p.alive && p.team === 'crew').length;
    const aliveImp = state.players.filter(p => p.alive && p.team === 'impostor').length;
    const doneTasks = state.myTasks.filter(t => t.done).length;

    if (aliveImp === 0) {
      endGame('crew', 'Todos os impostores foram neutralizados ou expulsos do navio!');
      return true;
    }
    if (state.me.team === 'crew' && doneTasks >= 8) {
      endGame('crew', 'Todas as 8 tarefas do SS Virado foram concluídas com sucesso!');
      return true;
    }
    if (aliveImp >= aliveCrew) {
      endGame('impostor', 'Os impostores assumiram o controle do transatlântico!');
      return true;
    }
    return false;
  }

  function endGame(winnerTeam, reason) {
    state.phase = 'gameover';
    closeAllSideModals();
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('meetingModal').classList.add('hidden');
    document.getElementById('ejectionScreen').classList.add('hidden');

    const won = state.me.team === winnerTeam;
    const reward = won ? 100 : 35;
    state.coins += reward;

    const banner = document.getElementById('goBanner');
    banner.textContent = winnerTeam === 'crew' ? '⚓ VITÓRIA DOS INOCENTES!' : '☠️ VITÓRIA DOS IMPOSTORES!';
    banner.className = 'go-banner' + (winnerTeam === 'impostor' ? ' impostor' : '');
    document.getElementById('goReason').textContent = reason;
    document.getElementById('goReward').textContent = `${won ? '🏆 Você venceu!' : 'Fim da viagem!'} Recompensa: +${reward} 🪙 (Total: ${state.coins} 🪙)`;

    const roster = document.getElementById('goRoster');
    roster.innerHTML = '';
    state.players.forEach(p => {
      const el = document.createElement('div');
      el.className = 'go-roster-item';
      el.innerHTML = `
        <span class="avatar-dot" style="background:${p.color.hex};width:22px;height:22px"></span>
        <div>
          <strong style="color:${p.team === 'impostor' ? '#ff6b78' : '#9ff7d4'}">${p.name}</strong><br/>
          <small>${p.role.icon} ${p.role.name} · ${p.alive ? 'Vivo' : 'Eliminado'}</small>
        </div>
      `;
      roster.appendChild(el);
    });

    document.getElementById('gameOverScreen').classList.remove('hidden');
  }

  // ==================== WARDROBE, SHOP, BAG, CAMERAS, MAP ====================
  function openWardrobe() {
    AUDIO.click();
    renderWardrobe();
    document.getElementById('wardrobeModal').classList.remove('hidden');
  }

  function renderWardrobe() {
    const colorGrid = document.getElementById('colorGrid');
    const hatGrid = document.getElementById('hatGrid');
    const curColor = DATA.COLORS.find(c => c.id === state.selectedColorId) || DATA.COLORS[1];
    const curHat = DATA.HATS.find(h => h.id === state.selectedHatId) || DATA.HATS[0];

    document.getElementById('wardrobeColorName').textContent = curColor.name;
    document.getElementById('wardrobeHatName').textContent = `Chapéu: ${curHat.name}`;

    // Preview canvas (using authentic Among Us Crewmate vector sprite!)
    const pCanvas = document.getElementById('wardrobeCanvas');
    const pctx = pCanvas.getContext('2d');
    pctx.clearRect(0, 0, 120, 120);
    pctx.save();
    pctx.translate(60, 72);
    RENDER.drawCrewmateSprite(pctx, {
      hex: curColor.hex,
      dark: curColor.dark,
      faceDir: 1,
      moving: false,
      alive: true,
      hatId: curHat.id,
      hasGlock: state.ownedItems.has('glock'),
      scale: 1.55
    });
    pctx.restore();

    colorGrid.innerHTML = '';
    DATA.COLORS.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'color-swatch' + (c.id === state.selectedColorId ? ' active' : '');
      btn.innerHTML = `<span class="color-ball" style="background:${c.hex}"></span>${c.name}`;
      btn.onclick = () => {
        AUDIO.click();
        // Exact spec: "Se outro hóspede já estiver com ela, vocês trocam."
        if (state.phase === 'waiting' && state.waitingPlayers.length > 0) {
          const wMe = state.waitingPlayers.find(p => p.isHuman);
          if (wMe) {
            const oldC = wMe.color;
            const holder = [...state.waitingPlayers, ...state.waitPendingBots].find(p => !p.isHuman && p.color.id === c.id);
            if (holder) holder.color = oldC;
            wMe.color = c;
          }
        }
        if (state.me && state.players.length > 0) {
          const oldColor = state.me.color;
          const holder = state.players.find(p => !p.isHuman && p.color.id === c.id);
          if (holder) {
            holder.color = oldColor;
            toast(`🧥 Você trocou de cor com ${holder.name}!`);
          }
          state.me.color = c;
        }
        state.selectedColorId = c.id;
        renderWardrobe();
      };
      colorGrid.appendChild(btn);
    });

    hatGrid.innerHTML = '';
    DATA.HATS.forEach(h => {
      const owned = state.ownedHats.has(h.id);
      const btn = document.createElement('button');
      btn.className = 'hat-btn' + (h.id === state.selectedHatId ? ' active' : '');
      btn.textContent = owned ? `${h.icon} ${h.name}` : `${h.icon} ${h.name} (🪙${h.price})`;
      btn.onclick = () => {
        if (!owned) {
          if (state.coins < h.price) { toast(`Moedas insuficientes! Precisa de ${h.price} 🪙.`); return; }
          state.coins -= h.price;
          state.ownedHats.add(h.id);
          AUDIO.taskDone();
        } else {
          AUDIO.click();
        }
        state.selectedHatId = h.id;
        if (state.me) state.me.hat = h;
        const wMeHat = state.waitingPlayers.find(p => p.isHuman);
        if (wMeHat) wMeHat.hat = h;
        updateHUD();
        renderWardrobe();
      };
      hatGrid.appendChild(btn);
    });
  }

  function openShop() {
    AUDIO.click();
    renderShop();
    document.getElementById('shopModal').classList.remove('hidden');
  }

  function renderShop() {
    document.getElementById('shopCoins').textContent = state.coins;
    const grid = document.getElementById('shopGrid');
    grid.innerHTML = '';
    DATA.SHOP_ITEMS.forEach(item => {
      const owned = state.ownedItems.has(item.id);
      const card = document.createElement('div');
      card.className = 'shop-item' + (owned ? ' owned' : '');
      card.innerHTML = `
        <div class="shop-item-top">
          <span>${item.icon} ${item.name}</span>
          <span style="color:#ffe08a">${owned ? '✓' : `🪙 ${item.price}`}</span>
        </div>
        <p>${item.desc}</p>
        <button class="${owned ? 'btn-secondary' : 'btn-primary'}" ${owned ? 'disabled' : ''}>
          ${owned ? 'Equipado' : `Comprar (🪙 ${item.price})`}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (state.coins < item.price) {
          AUDIO.alarm();
          toast(`Moedas insuficientes! Faça tarefas para ganhar +20 🪙 cada.`);
          return;
        }
        state.coins -= item.price;
        state.ownedItems.add(item.id);
        AUDIO.taskDone();
        if (state.me) {
          if (item.id === 'boots') state.me.speed = 268;
          if (item.id === 'vest') state.me.hasVestActive = true;
          if (item.id === 'glock') state.me.glockAmmo = 2;
        }
        toast(`🛒 Comprou ${item.name}!`);
        updateHUD();
        renderShop();
      };
      grid.appendChild(card);
    });
  }

  function openBag() {
    if (!state.me) return;
    AUDIO.click();
    const me = state.me;
    document.getElementById('bagRoleInfo').innerHTML = `
      <strong style="font-size:16px;color:#f4cd74">${me.role.icon} ${me.role.name}</strong>
      <span style="margin-left:8px;color:${me.team === 'impostor' ? '#ff6b78' : '#6ef2a5'}">(${me.team === 'impostor' ? 'IMPOSTOR' : 'INOCENTE'})</span>
      <p style="margin-top:6px;color:#dce8f8">${me.role.desc}</p>
    `;

    const itemsEl = document.getElementById('bagItemsList');
    itemsEl.innerHTML = '';
    if (state.ownedItems.size === 0) {
      itemsEl.innerHTML = '<div class="bag-row">Nenhum equipamento comprado ainda. Visite a 🛒 Loja!</div>';
    } else {
      DATA.SHOP_ITEMS.filter(i => state.ownedItems.has(i.id)).forEach(i => {
        const extra = i.id === 'glock' ? `Munição: ${me.glockAmmo}/2 (Tecla G)` : 'Ativo';
        itemsEl.innerHTML += `<div class="bag-row"><span>${i.icon} ${i.name}</span><span style="color:#6ef2a5">${extra}</span></div>`;
      });
    }

    const tasksEl = document.getElementById('bagTasksList');
    tasksEl.innerHTML = '';
    state.myTasks.forEach(t => {
      tasksEl.innerHTML += `<div class="bag-row" style="opacity:${t.done ? 0.55 : 1}"><span>${t.done ? '✅' : '🟡'} ${t.title}</span><small style="color:#98aec9">${t.room}</small></div>`;
    });

    document.getElementById('bagModal').classList.remove('hidden');
  }

  function openCameraModal() {
    AUDIO.click();
    state.camModalOpen = true;
    const btns = document.getElementById('camButtons');
    btns.innerHTML = '';
    MAP.CAMERAS.forEach((c, idx) => {
      const b = document.createElement('button');
      b.className = 'btn-secondary';
      b.textContent = c.name;
      b.onclick = () => {
        state.activeCamIdx = idx;
        AUDIO.click();
        document.getElementById('camOverlayLabel').textContent = `● REC — ${c.name}`;
      };
      btns.appendChild(b);
    });
    document.getElementById('camOverlayLabel').textContent = `● REC — ${MAP.CAMERAS[state.activeCamIdx].name}`;
    document.getElementById('camModal').classList.remove('hidden');
  }

  function buildFullMapFloorButtons() {
    const wrap = document.getElementById('fullMapFloorBtns');
    const title = document.getElementById('fullMapTitle');
    if (!wrap) return;
    const totalF = MAP.FLOORS_COUNT || 2;
    if (title) title.textContent = `🗺️ Planta Completa — ${MAP.MAP_NAME} (${MAP.ROOMS.length} Áreas · ${totalF} Andares)`;
    wrap.innerHTML = '';
    for (let f = 1; f <= totalF; f++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.floor = f;
      b.style.padding = '6px 11px';
      b.style.fontSize = '12.5px';
      b.className = state.fullMapFloor === f ? 'btn-primary' : 'btn-secondary';
      b.textContent = `${f}º Andar`;
      b.onclick = () => { AUDIO.click(); setFullMapFloor(f); };
      wrap.appendChild(b);
    }
  }

  function setFullMapFloor(fl) {
    state.fullMapFloor = fl;
    document.querySelectorAll('#fullMapFloorBtns button').forEach(b => {
      b.className = Number(b.dataset.floor) === fl ? 'btn-primary' : 'btn-secondary';
    });
  }

  function toggleFullMap() {
    if (state.phase !== 'playing') return;
    const modal = document.getElementById('fullMapModal');
    state.fullMapOpen = !state.fullMapOpen;
    if (state.fullMapOpen && state.me) {
      state.fullMapFloor = state.me.floor || 1;
      buildFullMapFloorButtons();
    }
    modal.classList.toggle('hidden', !state.fullMapOpen);
    AUDIO.click();
  }

  function closeAllSideModals() {
    ['sabotageModal', 'wardrobeModal', 'shopModal', 'weaponShopModal', 'bagModal', 'taskModal', 'camModal', 'fullMapModal', 'howToPlayModal', 'settingsModal', 'elevatorModal', 'ovoModal'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    state.camModalOpen = false;
    state.fullMapOpen = false;
  }

  // ==================== HUD UPDATE ====================
  function updateHUD() {
    const me = state.me;
    if (!me) return;

    if (state.gameMode === 'shooter') {
      const aliveCnt = state.players.filter(p => p.alive).length;
      const hp = Math.max(0, Math.round(me.hp || 0));
      document.getElementById('taskCountLabel').textContent = `❤️ Vida: ${hp}/100 HP`;
      document.getElementById('taskBarFill').style.width = `${hp}%`;
      document.getElementById('coinsAmount').textContent = state.coins;
      const miniList = document.getElementById('taskMiniList');
      miniList.innerHTML =
        `<div class="task-mini-item" style="color:#6ef2a5;font-weight:700">🎯 Eliminações: ${state.shooterKills}</div>` +
        `<div class="task-mini-item" style="color:#ffd166">👥 Sobreviventes: ${aliveCnt}/15</div>` +
        `<div class="task-mini-item" style="color:#b8d0eb">🖱️ Clique / Espaço: Atirar · F: Dash</div>`;
      const roleBadge = document.getElementById('roleHudBadge');
      roleBadge.textContent = '🔫 MODO DE TIRO';
      roleBadge.className = 'role-badge impostor';
      document.getElementById('actAbilityLabel').textContent = 'Dash';
      const actAbilityBtn = document.getElementById('actAbility');
      if (actAbilityBtn) {
        actAbilityBtn.classList.remove('hidden');
        const ic = actAbilityBtn.querySelector('.act-icon');
        if (ic) ic.textContent = '⚡';
      }
      document.getElementById('actReport').classList.add('hidden');
      document.getElementById('actKill').classList.add('hidden');
      document.getElementById('actSabotage').classList.add('hidden');
      document.getElementById('actVent').classList.add('hidden');
      const glockBtn = document.getElementById('actGlock');
      if (glockBtn) {
        glockBtn.classList.remove('hidden');
        const lbl = glockBtn.querySelector('.act-label');
        if (lbl) lbl.textContent = 'Atirar';
      }
      document.getElementById('sabotageBanner').classList.add('hidden');
      return;
    }

    const done = state.myTasks.filter(t => t.done).length;
    document.getElementById('taskCountLabel').textContent = `Tarefas ${done}/8`;
    document.getElementById('taskBarFill').style.width = `${(done / 8) * 100}%`;
    document.getElementById('coinsAmount').textContent = state.coins;

    const miniList = document.getElementById('taskMiniList');
    miniList.innerHTML = '';
    if (me.team === 'impostor') {
      miniList.innerHTML = '<div class="task-mini-item" style="color:#ff9aa4">🗡️ Elimine hóspedes (Q) ou sabote o navio (X) sem ser descoberto!</div>';
    } else {
      state.myTasks.forEach(t => {
        const div = document.createElement('div');
        div.className = 'task-mini-item' + (t.done ? ' done' : '');
        div.textContent = `${t.done ? '✓' : '•'} ${t.title} (${t.room})`;
        miniList.appendChild(div);
      });
    }

    const roleBadge = document.getElementById('roleHudBadge');
    const actAbilityBtn = document.getElementById('actAbility');
    const actAbilityIcon = actAbilityBtn ? actAbilityBtn.querySelector('.act-icon') : null;
    if (!me.alive && me.ghostRole) {
      roleBadge.textContent = `${me.ghostRole.icon} ${me.ghostRole.name} (Fantasma)`;
      roleBadge.className = 'role-badge ' + (me.ghostRole.id === 'anjo' ? 'angel' : 'influencer');
      document.getElementById('actAbilityLabel').textContent = me.ghostRole.abilityName;
      if (actAbilityIcon) actAbilityIcon.textContent = me.ghostRole.icon;
      if (actAbilityBtn) actAbilityBtn.classList.remove('hidden');
    } else {
      roleBadge.textContent = `${me.role.icon} ${me.role.name}${me.alive ? '' : ' (Fantasma)'}`;
      roleBadge.className = 'role-badge' + (me.team === 'impostor' ? ' impostor' : '');
      document.getElementById('actAbilityLabel').textContent = me.role.abilityName;
      if (actAbilityIcon) actAbilityIcon.textContent = '✨';
      if (actAbilityBtn) actAbilityBtn.classList.toggle('hidden', !me.alive);
    }

    // Ghosts CANNOT report bodies! Hide Report button completely when dead.
    document.getElementById('actReport').classList.toggle('hidden', !me.alive);

    // Show/hide role-specific buttons
    document.getElementById('actKill').classList.toggle('hidden', !me.alive || me.team !== 'impostor');
    document.getElementById('actSabotage').classList.toggle('hidden', me.team !== 'impostor');
    document.getElementById('actVent').classList.toggle('hidden', !me.alive || (me.team !== 'impostor' && me.role.id !== 'engenheiro'));
    document.getElementById('actGlock').classList.toggle('hidden', !me.alive || !state.ownedItems.has('glock'));

    // Influencer Symbol Bar visibility
    const infBar = document.getElementById('influencerBar');
    if (infBar) {
      const showInf = !me.alive && me.ghostRole && me.ghostRole.id === 'influencer' && state.influencerBarOpen;
      infBar.classList.toggle('hidden', !showInf);
    }

    // Sabotage banner
    const sabBan = document.getElementById('sabotageBanner');
    if (state.sabotage) {
      sabBan.classList.remove('hidden');
      document.getElementById('sabotageText').textContent = state.sabotage.label;
      document.getElementById('sabotageTimer').textContent = state.sabotage.timer !== null ? `${Math.ceil(state.sabotage.timer)}s` : 'ATIVO';
    } else {
      sabBan.classList.add('hidden');
    }
  }

  function updateDynamicActionButtons() {
    const me = state.me;
    if (!me) return;

    const fl = me.floor || 1;
    const totalF = MAP.FLOORS_COUNT || 2;
    const mapIco = MAP.MAP_ID === 'mansion' ? '🏰' : '⚓';
    if (state.phase === 'elevator' && state.elevatorRide) {
      const ride = state.elevatorRide;
      const aliveCount = ride.passengers.filter(p => p.alive).length;
      document.getElementById('roomNameBadge').textContent = `🛗 Elevador (${aliveCount} pessoas) · ${ride.fromFloor}º → ${ride.toFloor}º Andar`;
    } else {
      document.getElementById('roomNameBadge').textContent = `${mapIco} ${MAP.getRoomAt(me.x, me.y, fl)} [${fl}º/${totalF} Andar] · ID: ${state.selectedRoomCode}`;
    }

    const inter = state.phase === 'playing' ? findInteractable() : null;
    const useBtn = document.getElementById('actUse');
    useBtn.disabled = !inter;
    useBtn.querySelector('.act-label').textContent = inter ? inter.label : 'Usar';

    const body = me.alive ? nearestBody(me, 145) : null;
    document.getElementById('actReport').disabled = !body;

    // Cooldowns
    const setCd = (elId, val) => {
      const el = document.getElementById(elId);
      if (val > 0.1) { el.textContent = Math.ceil(val); el.classList.remove('hidden'); }
      else el.classList.add('hidden');
    };
    setCd('cdAbility', me.abilityCd);
    setCd('cdKill', me.killCd);
    setCd('cdSabotage', state.sabotageGlobalCd);
    setCd('cdGlock', me.glockCd);

    if (me.team === 'impostor') {
      const prey = me.alive && me.killCd <= 0 ? nearestPlayer(me, 105, p => p.team === 'crew') : null;
      document.getElementById('actKill').disabled = !prey;
    }

    if (state.sabotage && state.sabotage.timer !== null) {
      document.getElementById('sabotageTimer').textContent = `${Math.ceil(state.sabotage.timer)}s`;
    }
  }

  // ==================== DEBUG PANEL (F2) ====================
  function setupDebug() {
    const sel = document.getElementById('dbgTeleportRoom');
    MAP.ROOMS.forEach((r, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = r.name;
      sel.appendChild(opt);
    });
    sel.onchange = () => {
      const r = MAP.ROOMS[Number(sel.value)];
      if (r && state.me) {
        const pt = MAP.getRandomWalkableInRoom(r);
        state.me.floor = r.floor || 1;
        state.me.x = pt.x; state.me.y = pt.y;
        toast(`🛠️ Teletransportado para ${r.name} (${state.me.floor}º Andar)`);
      }
    };
    document.getElementById('dbgRevealRoles').onchange = e => { state.debug.revealRoles = e.target.checked; };
    document.getElementById('dbgFullLight').onchange = e => { state.debug.fullLight = e.target.checked; };
    document.getElementById('dbgShowNodes').onchange = e => { state.debug.showNodes = e.target.checked; };
    document.getElementById('dbgAddCoins').onclick = () => { state.coins += 200; updateHUD(); };
    document.getElementById('dbgFinishTask').onclick = () => {
      const t = state.myTasks.find(x => !x.done);
      if (t) { t.done = true; AUDIO.taskDone(); updateHUD(); checkWinConditions(); }
    };
    document.getElementById('dbgForceMeeting').onclick = () => {
      if (state.phase === 'playing') triggerMeeting(state.me, null);
    };
    document.getElementById('dbgKillNearest').onclick = () => {
      if (state.phase !== 'playing') return;
      const p = nearestPlayer(state.me, 5000);
      if (p) performKill(state.me, p);
    };
    document.getElementById('dbgTestDeath').onclick = () => {
      if (!state.me) return;
      const imp = state.players.find(p => !p.isHuman && p.team === 'impostor') || state.players.find(p => !p.isHuman);
      if (imp) {
        playDeathAnimation(imp, state.me, nextDebugDeathIdx);
        nextDebugDeathIdx = (nextDebugDeathIdx + 1) % 5;
      }
    };
    document.getElementById('dbgBecomeOvo').onclick = () => {
      if (!state.me || (state.phase !== 'playing' && state.phase !== 'elevator')) return;
      state.me.alive = true;
      state.me.ghostRole = null;
      state.me.team = 'impostor';
      state.me.role = DATA.ROLES.ovo;
      state.me.abilityCd = 0;
      state.me.killCd = 0;
      updateHUD();
      toast('🥚 Modo Debug: Você agora é o Impostor Ovo! Aperte F para se transformar em um tripulante!', 4.5);
    };
    document.getElementById('btnCloseDebug').onclick = () => {
      state.debug.open = false;
      document.getElementById('debugPanel').classList.add('hidden');
    };
  }

  // ==================== INPUT BINDINGS ====================
  window.addEventListener('keydown', e => {
    // Allow typing freely in inputs
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    if (e.key === 'F2') {
      e.preventDefault();
      state.debug.open = !state.debug.open;
      document.getElementById('debugPanel').classList.toggle('hidden', !state.debug.open);
      return;
    }

    const k = e.key.toLowerCase();
    state.keys[k] = true;

    if (state.phase === 'waiting') {
      if (k === 'e') handleWaitingInteract();
      else if (k === 'escape') closeAllSideModals();
      return;
    }

    if (state.phase === 'playing' && state.gameMode === 'shooter') {
      if (k === 'e') handleUse();
      else if (k === 'f') handleAbility();
      else if (k === 'r') startReload();
      else if (k === 'b') openWeaponShop();
      else if (k === 'c') {
        state.shooterCamMode = state.shooterCamMode === 'fps' ? 'tpp' : 'fps';
        if (state.shooterCamMode !== 'fps' && document.pointerLockElement) document.exitPointerLock();
        AUDIO.click();
        toast(state.shooterCamMode === 'fps' ? '🎥 Câmera 3D Primeira Pessoa (Glock 19)' : '🎥 Câmera 3D Estável (Sem Tontura)', 2.8);
      }
      else if (k >= '1' && k <= '6') {
        const w = DATA.WEAPONS[Number(k) - 1];
        if (w) {
          if (!equipWeapon(w.id)) openWeaponShop();
        }
      }
      else if (k === ' ' || k === 'g') { e.preventDefault(); fireHumanShooter(); }
      else if (k === 'm' || k === 'tab') { e.preventDefault(); toggleFullMap(); }
      else if (k === 'escape') closeAllSideModals();
      return;
    }

    if (state.phase !== 'playing' && state.phase !== 'elevator') return;
    if (k === 'e' && state.phase === 'playing') handleUse();
    else if (k === 'r') handleReport();
    else if (k === 'q') handleKill();
    else if (k === 'f') handleAbility();
    else if (k === 'v' && state.phase === 'playing') handleVent();
    else if (k === 'g') handleGlock();
    else if (k >= '1' && k <= '6' && state.me && !state.me.alive && state.me.ghostRole && state.me.ghostRole.id === 'influencer') {
      const sym = DATA.INFLUENCER_SYMBOLS[Number(k) - 1];
      if (sym) sendInfluencerSymbol(sym.id);
    }
    else if ((k === 'm' || k === 'tab') && state.phase === 'playing') { e.preventDefault(); toggleFullMap(); }
    else if (k === 'x' && state.phase === 'playing' && state.me && state.me.team === 'impostor') {
      document.getElementById('sabotageModal').classList.remove('hidden');
    } else if (k === 'escape') {
      closeAllSideModals();
    }
  });

  window.addEventListener('keyup', e => {
    state.keys[e.key.toLowerCase()] = false;
  });

  // Mouse & Touch Drag to move! ("WASD, setas ou arraste na tela")
  function startDrag(cx, cy) {
    if (state.phase !== 'playing' && state.phase !== 'waiting' && state.phase !== 'elevator') return;
    state.drag.active = true;
    state.drag.startX = cx;
    state.drag.startY = cy;
    state.drag.dx = 0;
    state.drag.dy = 0;
  }
  function moveDrag(cx, cy) {
    if (!state.drag.active) return;
    const dx = cx - state.drag.startX;
    const dy = cy - state.drag.startY;
    const len = Math.hypot(dx, dy);
    if (len > 12) {
      state.drag.dx = dx / len;
      state.drag.dy = dy / len;
    } else {
      state.drag.dx = 0;
      state.drag.dy = 0;
    }
  }
  function endDrag() {
    state.drag.active = false;
    state.drag.dx = 0;
    state.drag.dy = 0;
  }

  canvas.addEventListener('contextmenu', e => {
    if (state.phase === 'playing' && state.gameMode === 'shooter') e.preventDefault();
  });
  canvas.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    state.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (state.phase === 'playing' && state.gameMode === 'shooter') {
      if (e.button === 2) {
        if (state.equippedWeapon && state.equippedWeapon.id === 'sniper' && state.shooterCamMode === 'fps') state.sniperZoom = !state.sniperZoom;
        return;
      }
      // Lock pointer ONLY in First-Person mode (never in Zero-Dizziness 3D Third-Person mode!)
      if (state.shooterCamMode === 'fps' && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        try { canvas.requestPointerLock(); } catch (err) {}
      }
      state.mouseDown = true;
      fireHumanShooter();
      return;
    }
    if (tryClickVentArrow(e.clientX, e.clientY)) return;
    startDrag(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    state.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (state.phase === 'playing' && state.gameMode === 'shooter' && state.me && state.me.alive) {
      if (state.shooterCamMode === 'fps' && document.pointerLockElement === canvas) {
        const sens = state.sniperZoom ? 0.0007 : 0.0013;
        const delta = Math.max(-0.07, Math.min(0.07, (e.movementX || 0) * sens));
        state.me.facing += delta;
        return;
      } else if (state.shooterCamMode !== 'fps') {
        state.me.facing = Math.atan2((state.mouseY + state.camY) - state.me.y, (state.mouseX + state.camX) - state.me.x);
      }
    }
    moveDrag(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => { state.mouseDown = false; endDrag(); });
  canvas.addEventListener('touchstart', e => {
    if (e.touches[0]) {
      if (tryClickVentArrow(e.touches[0].clientX, e.touches[0].clientY)) return;
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });
  window.addEventListener('touchmove', e => { if (e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  window.addEventListener('touchend', endDrag);

  // Wire up UI buttons
  document.querySelectorAll('#titleModePicker .au-mode-chip').forEach(btn => {
    btn.onclick = () => {
      AUDIO.click();
      state.gameMode = btn.getAttribute('data-mode') === 'shooter' ? 'shooter' : 'deduction';
      document.querySelectorAll('#titleModePicker .au-mode-chip').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-mode') === state.gameMode);
      });
      const playBtn = document.getElementById('btnPlay');
      if (playBtn) playBtn.textContent = state.gameMode === 'shooter' ? '🔫 JOGAR TIRO' : 'ONLINE';
    };
  });
  document.getElementById('btnPlay').onclick = () => {
    if (state.gameMode === 'shooter') startShooterMatch();
    else openLobbyBrowser();
  };
  document.getElementById('btnStartMatch').onclick = beginPlaying;
  document.getElementById('btnPlayAgain').onclick = () => {
    if (state.gameMode === 'shooter') startShooterMatch();
    else openLobbyBrowser();
  };
  document.getElementById('btnLobbyBack').onclick = () => {
    if (state.lobbyLoadingTimer) {
      clearTimeout(state.lobbyLoadingTimer);
      state.lobbyLoadingTimer = null;
    }
    document.getElementById('searchRoomModal').classList.add('hidden');
    document.getElementById('lobbyBrowserScreen').classList.add('hidden');
    document.getElementById('titleScreen').classList.remove('hidden');
    state.phase = 'title';
  };
  document.getElementById('btnSearchMatch').onclick = openSearchRoomModal;
  document.getElementById('searchRoomForm').onsubmit = handleSearchRoomSubmit;
  document.getElementById('inputRoomCode').addEventListener('input', e => {
    e.target.value = e.target.value.toUpperCase();
    document.getElementById('searchRoomError').classList.add('hidden');
  });
  document.querySelectorAll('.modal-close-inline').forEach(btn => {
    btn.onclick = () => {
      document.getElementById(btn.getAttribute('data-close')).classList.add('hidden');
    };
  });
  document.getElementById('btnRefreshRooms').onclick = () => {
    if (state.lobbyRooms.some(r => r.loading)) return;
    AUDIO.click();
    generateLobbyRooms();
    renderLobbyRooms();
  };
  function syncMapFilterUI(mapChoice) {
    state.lobbyFilterMap = mapChoice;
    document.querySelectorAll('#lobbyMapFilters .lobby-map-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-map') === mapChoice);
    });
    const isM = mapChoice === 'mansion';
    document.querySelectorAll('#titleMapPicker .au-map-chip').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-map') === (isM ? 'mansion' : 'ship'));
    });
    // Keep main game logo as "SUSPEITE DE ALGUÉM" and live-update subtitle for selected map!
    const logoTxt = document.getElementById('auLogoText');
    const logoSub = document.getElementById('auLogoSub');
    if (logoTxt) logoTxt.textContent = 'SUSPEITE DE ALGUÉM';
    if (logoSub) logoSub.textContent = isM
      ? '🏠 A CASA · 14 ÁREAS · 2 ANDARES · 15 JOGADORES'
      : '🚢 SS VIRADO · 30 ÁREAS · 2 ANDARES · 15 JOGADORES';
    const tag = document.getElementById('lobbyMapTag');
    if (tag) {
      if (isM) tag.textContent = '🏠 Mapa: A Casa (2 Andares · 14 Áreas) · 15 Jogadores';
      else if (mapChoice === 'ship') tag.textContent = '🚢 Mapa: SS Virado (2 Andares · 30 Áreas) · 15 Jogadores';
      else tag.textContent = '🌐 Mostrando SS Virado (2 Andares) e A Casa (2 Andares) · 15 Jogadores';
    }
  }

  document.querySelectorAll('#titleMapPicker .au-map-chip').forEach(btn => {
    btn.onclick = () => {
      AUDIO.click();
      syncMapFilterUI(btn.getAttribute('data-map'));
    };
  });
  document.querySelectorAll('#lobbyMapFilters .lobby-map-btn').forEach(btn => {
    btn.onclick = () => {
      if (state.lobbyRooms.some(r => r.loading)) return;
      AUDIO.click();
      syncMapFilterUI(btn.getAttribute('data-map'));
      generateLobbyRooms();
      renderLobbyRooms();
    };
  });
  document.querySelectorAll('#lobbyImpFilters .lobby-imp-btn').forEach(btn => {
    btn.onclick = () => {
      if (state.lobbyRooms.some(r => r.loading)) return;
      AUDIO.click();
      state.lobbyFilterImp = btn.getAttribute('data-imp');
      document.querySelectorAll('#lobbyImpFilters .lobby-imp-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      generateLobbyRooms();
      renderLobbyRooms();
    };
  });
  document.getElementById('btnBackTitle').onclick = () => {
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('titleScreen').classList.remove('hidden');
    state.phase = 'title';
  };
  document.getElementById('btnOpenWardrobe').onclick = openWardrobe;
  document.getElementById('btnWardrobeHud').onclick = openWardrobe;
  document.getElementById('btnWaitWardrobe').onclick = openWardrobe;
  document.getElementById('btnOpenShop').onclick = () => {
    if (state.gameMode === 'shooter') openWeaponShop();
    else openShop();
  };
  document.getElementById('btnShopHud').onclick = () => {
    if (state.gameMode === 'shooter') openWeaponShop();
    else openShop();
  };
  document.getElementById('btnWaitShop').onclick = openShop;
  document.getElementById('btnHowToPlay').onclick = () => {
    AUDIO.click();
    document.getElementById('howToPlayModal').classList.remove('hidden');
  };
  // Load saved player name from localStorage on startup!
  try {
    const savedName = localStorage.getItem('suspeite_player_name');
    if (savedName && savedName.trim()) {
      state.playerName = savedName.trim().slice(0, 18);
      const inp = document.getElementById('inputPlayerName');
      if (inp) inp.value = state.playerName;
    }
  } catch (e) {}

  function savePlayerName() {
    const inp = document.getElementById('inputPlayerName');
    const clean = ((inp && inp.value) || 'JOGADOR').trim().slice(0, 18) || 'JOGADOR';
    state.playerName = clean;
    if (inp) inp.value = clean;
    try { localStorage.setItem('suspeite_player_name', clean); } catch (e) {}
    if (state.me) state.me.name = clean;
    const wMe = state.waitingPlayers.find(p => p.isHuman);
    if (wMe) wMe.name = clean;
    AUDIO.taskDone();
    const fb = document.getElementById('saveNameFeedback');
    if (fb) {
      fb.textContent = `✅ Nome "${clean}" salvo!`;
      fb.classList.remove('hidden');
      clearTimeout(savePlayerName._t);
      savePlayerName._t = setTimeout(() => fb.classList.add('hidden'), 2400);
    }
    toast(`💾 Nome salvo: ${clean}`, 2.5);
  }

  document.getElementById('btnSaveName').onclick = savePlayerName;
  document.getElementById('inputPlayerName').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); savePlayerName(); }
  });

  document.getElementById('btnOpenSettings').onclick = () => {
    AUDIO.click();
    const fb = document.getElementById('saveNameFeedback');
    if (fb) fb.classList.add('hidden');
    document.getElementById('settingsModal').classList.remove('hidden');
  };
  document.getElementById('btnSettingsMute').onclick = () => {
    const m = AUDIO.toggleMute();
    document.getElementById('btnSettingsMute').textContent = m ? '🔇 Som: Desligado' : '🔊 Som: Ligado';
    document.getElementById('btnMute').textContent = m ? '🔇' : '🔊';
  };
  document.getElementById('btnWaitLeave').onclick = () => {
    if (NET.isInRoom()) NET.leaveRoom();
    closeAllSideModals();
    document.getElementById('waitingHud').classList.add('hidden');
    openLobbyBrowser();
  };
  document.getElementById('btnWaitSwitchMap').onclick = () => {
    AUDIO.click();
    const nextMap = state.activeMapId === 'mansion' ? 'ship' : 'mansion';
    if (NET.isInRoom()) {
      if (!NET.isHost()) { toast('Apenas o dono da sala pode trocar o mapa!'); return; }
      NET.switchMap(nextMap);
    }
    setActiveMap(nextMap);
    syncMapFilterUI(nextMap);
    toast(nextMap === 'mansion'
      ? '🏠 Mapa alterado para A Casa (2 Andares · 14 Áreas)!'
      : '🚢 Mapa alterado para SS Virado (2 Andares · 30 Áreas)!', 3.5);
  };
  document.getElementById('btnWaitStartNow').onclick = () => {
    AUDIO.click();
    if (NET.isInRoom()) {
      if (!NET.isHost()) { toast('Aguardando o dono da sala iniciar!'); return; }
      if (state.waitingPlayers.length < 5) {
        toast(`👥 É necessário no mínimo 5 jogadores para iniciar (${state.waitingPlayers.length}/5)!`, 3.5);
        return;
      }
      NET.startMatch();
      return;
    }
    openRoleSelectionScreen();
  };
  document.getElementById('btnPlayerBag').onclick = openBag;
  document.getElementById('minimapWrap').onclick = toggleFullMap;
  document.getElementById('btnMute').onclick = () => {
    const m = AUDIO.toggleMute();
    document.getElementById('btnMute').textContent = m ? '🔇' : '🔊';
  };
  document.getElementById('btnMenuHud').onclick = () => {
    closeAllSideModals();
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('titleScreen').classList.remove('hidden');
    state.phase = 'title';
  };

  document.getElementById('actUse').onclick = handleUse;
  document.getElementById('actReport').onclick = handleReport;
  document.getElementById('actAbility').onclick = handleAbility;
  document.getElementById('actVent').onclick = handleVent;
  document.getElementById('btnVentExit').onclick = handleVent;
  document.getElementById('actKill').onclick = handleKill;
  document.getElementById('actGlock').onclick = () => {
    if (state.gameMode === 'shooter') fireHumanShooter();
    else handleGlock();
  };
  document.getElementById('actSabotage').onclick = () => {
    if (state.sabotageGlobalCd > 0) { toast(`Aguarde ${Math.ceil(state.sabotageGlobalCd)}s para sabotar.`); return; }
    document.getElementById('sabotageModal').classList.remove('hidden');
  };

  document.querySelectorAll('.sab-option').forEach(btn => {
    btn.onclick = () => {
      const sab = btn.getAttribute('data-sab');
      document.getElementById('sabotageModal').classList.add('hidden');
      startSabotage(sab, state.me);
    };
  });

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-close');
      document.getElementById(id).classList.add('hidden');
      if (id === 'camModal') state.camModalOpen = false;
      if (id === 'fullMapModal') state.fullMapOpen = false;
    };
  });

  document.getElementById('meetingChatForm').onsubmit = e => {
    e.preventDefault();
    const inp = document.getElementById('meetingChatInput');
    sendPlayerChat(inp.value);
    inp.value = '';
  };
  document.getElementById('btnSkipVote').onclick = () => castMyVote('skip');

  setupDebug();

  // ==================== MAIN GAME LOOP ====================
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const timeSec = ts / 1000;

    if (state.phase === 'playing') {
      state.elapsed += dt;
      MAP.updateDoorLocks(dt);
      if (state.sabotageGlobalCd > 0) state.sabotageGlobalCd -= dt;
      if (state.emergencyCd > 0) state.emergencyCd -= dt;

      // Update sabotage countdown
      if (state.sabotage && state.sabotage.timer !== null) {
        state.sabotage.timer -= dt;
        if (state.sabotage.timer <= 0) {
          endGame('impostor', state.sabotage.type === 'boiler'
            ? 'As caldeiras explodiram e o SS Virado naufragou!'
            : 'O casco inundou completamente e o navio afundou!');
        }
      }

      // Human player movement & cooldowns
      const me = state.me;
      if (me) {
        if (me.killCd > 0) me.killCd -= dt;
        if (me.abilityCd > 0) me.abilityCd -= dt;
        if (me.glockCd > 0) me.glockCd -= dt;
        if (me.stunTimer > 0) me.stunTimer -= dt;
        if (me.abilityActive > 0) {
          me.abilityActive -= dt;
          if (me.abilityActive <= 0) {
            me.invisible = false;
            if (me.role.id === 'ovo' && me.disguiseHex) {
              startEggMorph(me, null);
            } else {
              me.disguiseHex = null;
              me.disguiseName = null;
              me.disguiseColor = null;
              me.disguiseHat = null;
            }
          }
        }
        updateEggMorph(me, dt);

        if (!me.inVent && me.stunTimer <= 0) {
          let ix = 0, iy = 0;
          if (state.gameMode === 'shooter' && state.shooterCamMode === 'fps') {
            // True 3D First-Person WASD movement (W/S forward/back, A/D strafe!)
            let fwd = 0, strafe = 0;
            if (state.keys['w'] || state.keys['arrowup']) fwd += 1;
            if (state.keys['s'] || state.keys['arrowdown']) fwd -= 1;
            if (state.keys['d']) strafe += 1;
            if (state.keys['a']) strafe -= 1;
            ix = Math.cos(me.facing) * fwd - Math.sin(me.facing) * strafe;
            iy = Math.sin(me.facing) * fwd + Math.cos(me.facing) * strafe;
          } else {
            if (state.keys['w'] || state.keys['arrowup']) iy -= 1;
            if (state.keys['s'] || state.keys['arrowdown']) iy += 1;
            if (state.keys['a'] || state.keys['arrowleft']) ix -= 1;
            if (state.keys['d'] || state.keys['arrowright']) ix += 1;
            if (ix === 0 && iy === 0 && state.drag.active) {
              ix = state.drag.dx; iy = state.drag.dy;
            }
          }
          const len = Math.hypot(ix, iy);
          if (len > 0.05) {
            ix /= len; iy /= len;
            const boost = (me.dashActive > 0) ? 2.15 : ((me.abilityActive > 0 && ['engenheiro', 'mecanico', 'sabotador'].includes(me.role.id)) ? 1.45 : 1.0);
            const spd = me.speed * boost * (me.alive ? 1 : 1.25);
            const mx = ix * spd * dt;
            const my = iy * spd * dt;
            const fl = me.floor || 1;
            if (me.alive) {
              const pos = MAP.resolveMove(me.x, me.y, mx, my, me.radius, fl);
              me.x = pos.x; me.y = pos.y;
            } else {
              me.x = Math.max(240, Math.min(MAP.WORLD_W - 240, me.x + mx));
              me.y = Math.max(240, Math.min(MAP.WORLD_H - 240, me.y + my));
            }
            if (state.gameMode !== 'shooter') me.facing = Math.atan2(iy, ix);
            me.moving = true;
            me.walkPhase += dt * 10;
            state.stepTimer -= dt;
            if (state.stepTimer <= 0 && me.alive) {
              AUDIO.step();
              state.stepTimer = 0.28;
            }
          } else {
            me.moving = false;
          }
        }
        me.lastRoom = MAP.getRoomAt(me.x, me.y, me.floor || 1);
      }

      // AI bots update (Shooter Mode vs Deduction Mode — ZERO bots when in an online multiplayer room!)
      if (state.gameMode === 'shooter') {
        updateShooterMode(dt);
        if (state.phase === 'playing') updateHUD();
      } else if (!NET.isInRoom()) {
        AI.updateBots(state, dt);
      }

      // Leave footprints periodically for Detective ability!
      if (Math.random() < dt * 16) {
        for (const p of state.players) {
          if (p.alive && p.moving && !p.inVent) {
            state.footprints.push({ floor: p.floor || 1, x: p.x, y: p.y + 10, angle: p.facing, colorHex: p.color.hex, life: 12 });
          }
        }
        if (state.footprints.length > 260) state.footprints.splice(0, state.footprints.length - 260);
      }
      for (let i = state.footprints.length - 1; i >= 0; i--) {
        state.footprints[i].life -= dt;
        if (state.footprints[i].life <= 0) state.footprints.splice(i, 1);
      }
      for (let i = state.tracers.length - 1; i >= 0; i--) {
        state.tracers[i].life -= dt;
        if (state.tracers[i].life <= 0) state.tracers.splice(i, 1);
      }
      for (let i = state.floatTexts.length - 1; i >= 0; i--) {
        state.floatTexts[i].y -= dt * 24;
        state.floatTexts[i].life -= dt;
        if (state.floatTexts[i].life <= 0) state.floatTexts.splice(i, 1);
      }
      // Update Guardian Angel shields & Influencer symbols
      for (const p of state.players) {
        if (p.angelShield > 0) p.angelShield = Math.max(0, p.angelShield - dt);
        if (p.activeSymbol) {
          p.activeSymbol.life -= dt;
          if (p.activeSymbol.life <= 0) p.activeSymbol = null;
        }
      }
      for (let i = state.ghostSymbols.length - 1; i >= 0; i--) {
        state.ghostSymbols[i].life -= dt;
        if (state.ghostSymbols[i].life <= 0) state.ghostSymbols.splice(i, 1);
      }

      updateDynamicActionButtons();

      // Debug stats readout
      if (state.debug.open && me) {
        const aliveCrew = state.players.filter(p => p.alive && p.team === 'crew').length;
        const aliveImp = state.players.filter(p => p.alive && p.team === 'impostor').length;
        document.getElementById('dbgStats').innerHTML =
          `Andar: ${me.floor || 1}º/${MAP.FLOORS_COUNT || 2} | Pos: ${Math.round(me.x)}, ${Math.round(me.y)}<br/>` +
          `Sala: ${me.lastRoom}<br/>` +
          `Vivos: ${aliveCrew} Inoc. | ${aliveImp} Imp.<br/>` +
          `${MAP.MAP_NAME}: ${MAP.ROOMS.length} áreas`;
      }
    } else if (state.phase === 'elevator') {
      updateElevatorRide(dt);
    } else if (state.phase === 'waiting') {
      updateWaitingRoom(dt);
    } else if (state.phase === 'meeting' && state.meeting && !state.meeting.ended) {
      state.meeting.timer -= dt;
      document.getElementById('meetingTimer').textContent = `${Math.max(0, Math.ceil(state.meeting.timer))}s`;
      if (state.meeting.timer <= 0) finalizeMeeting();
    }

    // Render world & maps
    if (state.phase === 'title') {
      RENDER.renderTitleSpace(canvas, timeSec);
    } else if (state.phase === 'waiting') {
      RENDER.renderWaitingRoom(canvas, state, timeSec);
    } else if (state.phase === 'elevator') {
      RENDER.renderElevatorRide(canvas, state, timeSec);
    } else if (state.gameMode === 'shooter' && window.SHOOTER_3D) {
      window.SHOOTER_3D.render3D(canvas, state, timeSec);
    } else {
      RENDER.renderMain(canvas, state, timeSec);
    }
    if (state.phase === 'playing') {
      RENDER.renderBlueprint(minimapCanvas, state, false);
      if (state.fullMapOpen) RENDER.renderBlueprint(fullMapCanvas, state, true, state.fullMapFloor);
      if (state.camModalOpen) RENDER.renderSecurityCam(camCanvas, state, state.activeCamIdx, timeSec);
    }

    requestAnimationFrame(loop);
  }
  // ==================== GLOBAL ONLINE MULTIPLAYER WIRING (NODE + SOCKET.IO) ====================
  function syncOnlineWaitingRoom(room) {
    if (!room) return;
    setActiveMap(room.mapId || 'ship');
    state.matchImpostorCount = room.impostors || 3;
    state.selectedRoomCode = room.code;
    const myId = NET.getId();

    state.waitingPlayers = room.players.map(rp => ({
      id: rp.id,
      isHuman: rp.id === myId,
      isRemote: rp.id !== myId,
      name: rp.name,
      color: DATA.COLORS.find(c => c.id === rp.colorId) || DATA.COLORS[0],
      hat: DATA.HATS.find(h => h.id === rp.hatId) || DATA.HATS[0],
      x: rp.x || 430,
      y: rp.y || 290,
      facing: rp.facing || 0,
      moving: !!rp.moving,
      walkPhase: rp.walkPhase || 0
    }));
    state.waitPendingBots = [];
    state.waitCountdown = null;

    document.getElementById('lobbyBrowserScreen').classList.add('hidden');
    document.getElementById('searchRoomModal').classList.add('hidden');
    document.getElementById('waitingHud').classList.remove('hidden');
    document.getElementById('waitRoomCode').textContent = room.code;
    document.getElementById('waitImpCount').textContent = `🗡️ ${room.impostors} Impostor${room.impostors > 1 ? 'es' : ''}`;
    const isHost = NET.isHost();
    const playerCount = room.players.length;
    const canStart = isHost && playerCount >= 5;
    const startBtn = document.getElementById('btnWaitStartNow');
    if (startBtn) {
      startBtn.classList.toggle('hidden', !isHost);
      startBtn.disabled = !canStart;
      startBtn.style.opacity = canStart ? '' : '0.55';
      startBtn.style.cursor = canStart ? '' : 'not-allowed';
      startBtn.textContent = canStart
        ? '▶️ Iniciar Partida Online'
        : `🔒 Mín. 5 jogadores (${playerCount}/5)`;
    }
    const switchBtn = document.getElementById('btnWaitSwitchMap');
    if (switchBtn) {
      switchBtn.classList.toggle('hidden', !isHost);
    }
    const waitHint = document.querySelector('#waitingHud .waiting-hint');
    if (waitHint) {
      waitHint.innerHTML = isHost
        ? 'Ande livremente pela sala (WASD / Setas / Arraste) · <b>E</b> nos terminais'
        : '⏳ Aguardando o <b>Host</b> iniciar a partida... · Ande livremente pela sala (WASD / Setas)';
    }
    updateWaitingHud();
    state.phase = 'waiting';
  }

  const btnCreateOnline = document.getElementById('btnCreateOnlineRoom');
  if (btnCreateOnline) {
    btnCreateOnline.onclick = () => {
      if (!NET.isOnline()) {
        toast('🌐 Para criar salas online globais, abra o jogo pelo link publicado no Render.com!', 4.5);
        return;
      }
      AUDIO.click();
      NET.createRoom({
        mapId: state.lobbyFilterMap === 'mansion' ? 'mansion' : 'ship',
        impostors: state.lobbyFilterImp === 'any' ? 3 : Number(state.lobbyFilterImp),
        name: state.playerName,
        colorId: state.selectedColorId,
        hatId: state.selectedHatId
      });
    };
  }

  NET.on('status', isOn => {
    const badge = document.getElementById('lobbyNetBadge');
    if (badge) {
      badge.textContent = isOn ? '🌐 ONLINE GLOBAL' : '🖥️ Modo Local (Bots)';
      badge.style.borderColor = isOn ? '#50ef39' : '';
      badge.style.color = isOn ? '#6ef2a5' : '';
    }
    if (state.phase === 'lobby') renderLobbyRooms();
  });

  NET.on('rooms:list', () => {
    if (state.phase === 'lobby') renderLobbyRooms();
  });

  NET.on('room:joined', room => {
    AUDIO.foghorn();
    syncOnlineWaitingRoom(room);
    toast(`🌐 Sala Online criada/conectada! Compartilhe o ID: ${room.code}`, 5);
  });

  NET.on('room:state', room => {
    if (state.phase === 'waiting') syncOnlineWaitingRoom(room);
  });

  NET.on('room:error', msg => {
    AUDIO.alarm();
    toast(`⚠️ ${msg}`, 4);
  });

  NET.on('match:start', ({ room, assignments }) => {
    if (!room || !assignments) return;
    setActiveMap(room.mapId || 'ship');
    const myId = NET.getId();
    const myAssign = assignments[myId];
    startNewMatch(room.impostors || 3, 'Online', room.code, myAssign ? myAssign.roleId : null);

    // 100% REAL HUMAN PLAYERS ONLY — remove all AI bots from online rooms!
    const me = state.me;
    me.id = myId;
    const onlinePlayers = [me];
    const remotes = room.players.filter(rp => rp.id !== myId);
    remotes.forEach((rp, idx) => {
      const sp = MAP.SPAWN_POINTS[(idx + 1) % MAP.SPAWN_POINTS.length];
      const a = assignments[rp.id] || { team: 'crew', roleId: 'detetive' };
      const roleObj = DATA.ROLES[a.roleId] || DATA.ROLES.detetive;
      onlinePlayers.push({
        id: rp.id,
        isHuman: false,
        isRemote: true,
        name: rp.name,
        color: DATA.COLORS.find(c => c.id === rp.colorId) || DATA.COLORS[(idx + 2) % DATA.COLORS.length],
        hat: DATA.HATS.find(h => h.id === rp.hatId) || DATA.HATS[0],
        team: a.team || roleObj.team,
        role: roleObj,
        floor: 1,
        x: sp.x, y: sp.y,
        radius: 15, speed: 230, facing: 0, moving: false, walkPhase: 0,
        alive: true, inVent: false, stunTimer: 0,
        lastRoom: 'Sala de Jantar', memory: { sightings: {} }
      });
    });
    state.players = onlinePlayers;
    // Re-render role reveal canvas with ONLY the real online players!
    const rc = document.getElementById('roleRevealCanvas');
    if (rc) RENDER.renderRoleReveal(rc, state);
    updateHUD();
  });

  NET.on('player:moved', d => {
    if (state.phase === 'waiting') {
      const wp = state.waitingPlayers.find(p => p.id === d.id);
      if (wp) { wp.x = d.x; wp.y = d.y; wp.facing = d.facing; wp.moving = d.moving; wp.walkPhase = d.walkPhase; }
    } else if (state.phase === 'playing') {
      const p = state.players.find(x => x.id === d.id);
      if (p) {
        p.x = d.x; p.y = d.y; p.floor = d.floor || 1;
        p.facing = d.facing; p.moving = d.moving; p.walkPhase = d.walkPhase;
        p.inVent = !!d.inVent; p.disguiseHex = d.disguiseHex || null; p.disguiseName = d.disguiseName || null;
      }
    }
  });

  NET.on('meeting:chat', ({ senderId, text }) => {
    if (state.phase !== 'meeting' || senderId === NET.getId()) return;
    const author = state.players.find(p => p.id === senderId);
    if (author) {
      appendChat(author, text);
      AUDIO.chat();
    }
  });

  // Broadcast local player movement automatically when in an online room
  setInterval(() => {
    if (!NET.isInRoom()) return;
    if (state.phase === 'waiting') {
      const wMe = state.waitingPlayers.find(p => p.isHuman);
      if (wMe) NET.sendMove({ x: wMe.x, y: wMe.y, floor: 1, facing: wMe.facing, moving: wMe.moving, walkPhase: wMe.walkPhase });
    } else if (state.phase === 'playing' && state.me) {
      const m = state.me;
      NET.sendMove({ x: m.x, y: m.y, floor: m.floor || 1, facing: m.facing, moving: m.moving, walkPhase: m.walkPhase, inVent: m.inVent, disguiseHex: m.disguiseHex, disguiseName: m.disguiseName });
    }
  }, 60);

  NET.init();

  requestAnimationFrame(loop);

  return {
    state,
    triggerMeeting,
    performKill,
    startSabotage,
    fixSabotagePoint
  };
})();
