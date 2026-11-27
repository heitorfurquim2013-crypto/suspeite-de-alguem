window.MANSION_MAP = (function () {
  const TILE = 40;
  const COLS = 64; // 2560 px wide (casa compacta e aconchegante!)
  const ROWS = 42; // 1680 px tall!
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;
  const MAP_ID = 'mansion';
  const MAP_NAME = 'A Casa';
  const FLOORS_COUNT = 2;
  const ELEVATOR_DURATION = 1.4; // Subida rápida pela Escada em Espiral!
  const IS_SPIRAL_STAIRS = true;

  const grids = {};
  const roomGrids = {};
  for (let f = 1; f <= 2; f++) {
    grids[f] = new Uint8Array(COLS * ROWS);
    roomGrids[f] = new Int16Array(COLS * ROWS).fill(-1);
  }

  // ==================== 1º ANDAR — A CASA (7 ÁREAS) ====================
  // Cozinha (com Despensa dentro e porta para o Fundo fora da Cozinha),
  // Sala de Estar, Sala de Jantar, Lavabo e Hall da Escada em Espiral!
  const ROOMS_BY_FLOOR = {
    1: [
      { id: 'c1_estar',    floor: 1, name: 'Sala de Estar',    x: 8,  y: 12, w: 14, h: 16, theme: 'wood_brass'              },
      { id: 'c1_lavabo',   floor: 1, name: 'Lavabo',           x: 8,  y: 29, w: 8,  h: 7,  theme: 'medbay'                  },
      { id: 'c1_hall',     floor: 1, name: 'Hall da Escada',   x: 23, y: 15, w: 8,  h: 13, theme: 'checker'                 },
      { id: 'c1_jantar',   floor: 1, name: 'Sala de Jantar',   x: 23, y: 29, w: 16, h: 9,  theme: 'carpet_red'              },
      { id: 'c1_cozinha',  floor: 1, name: 'Cozinha',          x: 33, y: 12, w: 13, h: 14, theme: 'tile_kitchen'            },
      { id: 'c1_despensa', floor: 1, name: 'Despensa',         x: 33, y: 6,  w: 10, h: 5,  theme: 'cargo'                   },
      { id: 'c1_fundos',   floor: 1, name: 'Fundos da Casa',   x: 48, y: 10, w: 10, h: 18, theme: 'courtyard', open: true   }
    ],

    // ==================== 2º ANDAR — A CASA (7 ÁREAS) ====================
    // Escada em Espiral, Quarto de Casal (com Sacada e Suíte),
    // Quarto de Hóspedes (com DUAS camas), Escritório e Banheiro de Hóspedes!
    2: [
      { id: 'c2_hall',      floor: 2, name: 'Hall Superior (2º)',       x: 23, y: 15, w: 10, h: 13, theme: 'wood_brass'           },
      { id: 'c2_casal',     floor: 2, name: 'Quarto de Casal (2º)',     x: 8,  y: 12, w: 13, h: 14, theme: 'carpet_red'           },
      { id: 'c2_sacada',    floor: 2, name: 'Sacada (2º)',              x: 8,  y: 6,  w: 13, h: 5,  theme: 'teak',     open: true },
      { id: 'c2_suite',     floor: 2, name: 'Suíte (2º)',               x: 8,  y: 28, w: 11, h: 8,  theme: 'pool_deck'            },
      { id: 'c2_hospedes',  floor: 2, name: 'Quarto de Hóspedes (2º)',  x: 35, y: 10, w: 15, h: 12, theme: 'royal_blue'           },
      { id: 'c2_escritorio',floor: 2, name: 'Escritório (2º)',          x: 35, y: 24, w: 15, h: 11, theme: 'library'              },
      { id: 'c2_banheiro',  floor: 2, name: 'Banheiro de Hóspedes (2º)',x: 23, y: 30, w: 10, h: 7,  theme: 'medbay'               }
    ]
  };

  const HALLS_BY_FLOOR = {
    1: [],
    2: []
  };

  const DOORS_BY_FLOOR = {
    1: [
      { x: 21, y: 19, w: 3, h: 4, lockGroup: 'west'   }, // Sala de Estar <-> Hall da Escada
      { x: 11, y: 27, w: 3, h: 3                      }, // Sala de Estar <-> Lavabo
      { x: 25, y: 27, w: 4, h: 3, lockGroup: 'center' }, // Hall da Escada <-> Sala de Jantar
      { x: 30, y: 18, w: 4, h: 4, lockGroup: 'center' }, // Hall da Escada <-> Cozinha
      { x: 35, y: 25, w: 3, h: 5, lockGroup: 'east'   }, // Sala de Jantar <-> Cozinha
      { x: 37, y: 10, w: 3, h: 3                      }, // Cozinha <-> Despensa (dentro da cozinha!)
      { x: 45, y: 17, w: 4, h: 4, lockGroup: 'east'   }  // Cozinha <-> Fundos (porta fora da cozinha!)
    ],
    2: [
      { x: 20, y: 18, w: 4, h: 4 }, // Hall Superior <-> Quarto de Casal
      { x: 13, y: 10, w: 3, h: 3 }, // Quarto de Casal <-> Sacada
      { x: 12, y: 25, w: 3, h: 4 }, // Quarto de Casal <-> Suíte
      { x: 32, y: 16, w: 4, h: 4 }, // Hall Superior <-> Quarto de Hóspedes
      { x: 32, y: 24, w: 4, h: 4 }, // Hall Superior <-> Escritório
      { x: 26, y: 27, w: 4, h: 4 }  // Hall Superior <-> Banheiro de Hóspedes
    ]
  };

  const PROPS_BY_FLOOR = {
    1: [
      // Sala de Estar (sofás e mesa de centro)
      { x: 10, y: 14, w: 4, h: 2, kind: 'crate' },
      { x: 10, y: 22, w: 4, h: 2, kind: 'crate' },
      { x: 16, y: 16, w: 3, h: 2, kind: 'console' },
      // Lavabo (pia)
      { x: 9,  y: 33, w: 3, h: 2, kind: 'console' },
      // Sala de Jantar (mesa central com botão de emergência!)
      { x: 27, y: 32, w: 8, h: 3, kind: 'dining_table' },
      // Cozinha (bancada e ilha)
      { x: 34, y: 14, w: 2, h: 6, kind: 'stove' },
      { x: 41, y: 14, w: 3, h: 2, kind: 'counter' },
      // Despensa (prateleiras)
      { x: 34, y: 7,  w: 2, h: 2, kind: 'crate' },
      { x: 40, y: 7,  w: 2, h: 2, kind: 'crate' },
      // Fundos (jardim / fonte)
      { x: 52, y: 14, w: 4, h: 4, kind: 'fountain' }
    ],
    2: [
      // Quarto de Casal (cama de casal grande!)
      { x: 10, y: 16, w: 5, h: 4, kind: 'bed' },
      // Sacada (espreguiçadeira)
      { x: 17, y: 7,  w: 3, h: 2, kind: 'sunbed' },
      // Suíte (banheira)
      { x: 10, y: 31, w: 4, h: 3, kind: 'pool' },
      // Quarto de Hóspedes — DUAS CAMAS!
      { x: 37, y: 12, w: 4, h: 3, kind: 'bed' },
      { x: 44, y: 12, w: 4, h: 3, kind: 'bed' },
      // Escritório (mesa de trabalho + estantes)
      { x: 39, y: 28, w: 5, h: 2, kind: 'console' },
      { x: 46, y: 26, w: 2, h: 5, kind: 'bookshelf' },
      // Banheiro de Hóspedes (bancada/pia)
      { x: 25, y: 34, w: 4, h: 2, kind: 'console' }
    ]
  };

  const ROOMS = [...ROOMS_BY_FLOOR[1], ...ROOMS_BY_FLOOR[2]];

  function carveRect(grid, rGrid, x, y, w, h, roomIndex = -1) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (xx >= 0 && yy >= 0 && xx < COLS && yy < ROWS) {
          grid[yy * COLS + xx] = 1;
          if (roomIndex >= 0) rGrid[yy * COLS + xx] = roomIndex;
        }
      }
    }
  }
  function blockRect(grid, x, y, w, h) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (xx >= 0 && yy >= 0 && xx < COLS && yy < ROWS) {
          grid[yy * COLS + xx] = 0;
        }
      }
    }
  }

  // Carve rooms, doors, and props for both floors
  for (let f = 1; f <= 2; f++) {
    const g = grids[f];
    const rg = roomGrids[f];
    ROOMS_BY_FLOOR[f].forEach(r => {
      const globalIdx = ROOMS.indexOf(r);
      carveRect(g, rg, r.x, r.y, r.w, r.h, globalIdx);
    });
    DOORS_BY_FLOOR[f].forEach(d => carveRect(g, rg, d.x, d.y, d.w, d.h, -1));
    PROPS_BY_FLOOR[f].forEach(p => blockRect(g, p.x, p.y, p.w, p.h));
  }

  // Spiral Staircase (Escada em Espiral) in the center Hall connecting 1º <-> 2º Andar!
  const ELEVATORS = {
    1: { floor: 1, x: 27.0 * TILE, y: 20.5 * TILE, interactRadius: 82, targetFloor: 2, multiFloor: false, isSpiralStair: true },
    2: { floor: 2, x: 27.0 * TILE, y: 20.5 * TILE, interactRadius: 82, targetFloor: 1, multiFloor: false, isSpiralStair: true }
  };

  // Emergency button on the Dining Table in Sala de Jantar (1º Andar)
  const EMERGENCY_BUTTON = { floor: 1, x: 31.0 * TILE, y: 33.5 * TILE, interactRadius: 110 };

  // Security Camera Console in Sala de Estar (1º Andar)
  const CAMERA_CONSOLE = { floor: 1, x: 17.5 * TILE, y: 19.2 * TILE, interactRadius: 82 };

  const CAMERAS = [
    { id: 'hc1', floor: 1, name: 'CAM 01 · Hall da Escada (1º)', x: 27.0 * TILE, y: 21.0 * TILE },
    { id: 'hc2', floor: 1, name: 'CAM 02 · Cozinha & Fundos',    x: 42.0 * TILE, y: 19.0 * TILE },
    { id: 'hc3', floor: 2, name: 'CAM 03 · Hall Superior (2º)',  x: 27.5 * TILE, y: 21.0 * TILE },
    { id: 'hc4', floor: 2, name: 'CAM 04 · Quarto de Casal (2º)',x: 15.0 * TILE, y: 19.0 * TILE }
  ];

  // Connected vents across both floors of A Casa!
  const VENTS = [
    { id: 'cv1_lavabo',   floor: 1, name: 'Lavabo (1º)',              x: 14.0 * TILE, y: 34.0 * TILE, links: ['cv1_despensa', 'cv2_suite'] },
    { id: 'cv1_despensa', floor: 1, name: 'Despensa (1º)',            x: 38.0 * TILE, y: 8.5 * TILE,  links: ['cv1_lavabo', 'cv1_fundos', 'cv2_hospedes'] },
    { id: 'cv1_fundos',   floor: 1, name: 'Fundos (1º)',              x: 55.5 * TILE, y: 24.5 * TILE, links: ['cv1_despensa', 'cv2_escritorio'] },
    { id: 'cv2_suite',    floor: 2, name: 'Suíte (2º)',               x: 16.5 * TILE, y: 33.5 * TILE, links: ['cv1_lavabo', 'cv2_sacada', 'cv2_banheiro'] },
    { id: 'cv2_sacada',   floor: 2, name: 'Sacada (2º)',              x: 10.5 * TILE, y: 8.5 * TILE,  links: ['cv2_suite', 'cv2_hospedes'] },
    { id: 'cv2_hospedes', floor: 2, name: 'Quarto de Hóspedes (2º)',  x: 48.0 * TILE, y: 19.5 * TILE, links: ['cv1_despensa', 'cv2_sacada', 'cv2_escritorio'] },
    { id: 'cv2_escritorio',floor:2, name: 'Escritório (2º)',          x: 43.0 * TILE, y: 33.0 * TILE, links: ['cv1_fundos', 'cv2_hospedes', 'cv2_banheiro'] },
    { id: 'cv2_banheiro', floor: 2, name: 'Banheiro Hóspedes (2º)',   x: 30.5 * TILE, y: 32.0 * TILE, links: ['cv2_suite', 'cv2_escritorio'] }
  ];

  // Tasks distributed across ALL rooms of both floors!
  const TASK_POOL = [
    // 1º Andar
    { id: 'ct1_estar',    floor: 1, title: 'Sintonizar TV da Sala',      room: 'Sala de Estar',   type: 'wires',    x: 13.5 * TILE, y: 18.0 * TILE },
    { id: 'ct1_lavabo',   floor: 1, title: 'Limpar Espelho do Lavabo',   room: 'Lavabo',          type: 'hold',     x: 13.5 * TILE, y: 31.0 * TILE },
    { id: 'ct1_cozinha',  floor: 1, title: 'Preparar Jantar na Cozinha', room: 'Cozinha',         type: 'sequence', x: 37.5 * TILE, y: 17.0 * TILE },
    { id: 'ct1_despensa', floor: 1, title: 'Organizar Mantimentos',      room: 'Despensa',        type: 'keypad',   x: 38.0 * TILE, y: 9.0 * TILE  },
    { id: 'ct1_fundos',   floor: 1, title: 'Regar Jardim dos Fundos',    room: 'Fundos da Casa',  type: 'hold',     x: 50.5 * TILE, y: 22.0 * TILE },
    { id: 'ct1_jantar',   floor: 1, title: 'Arrumar Mesa de Jantar',     room: 'Sala de Jantar',  type: 'slider',   x: 37.0 * TILE, y: 34.0 * TILE },

    // 2º Andar
    { id: 'ct2_casal',    floor: 2, title: 'Arrumar Quarto de Casal',    room: 'Quarto de Casal (2º)',     type: 'slider',   x: 17.5 * TILE, y: 15.0 * TILE },
    { id: 'ct2_sacada',   floor: 2, title: 'Acender Luzes da Sacada',    room: 'Sacada (2º)',              type: 'wires',    x: 14.0 * TILE, y: 8.5 * TILE  },
    { id: 'ct2_suite',    floor: 2, title: 'Regular Água da Suíte',      room: 'Suíte (2º)',               type: 'slider',   x: 16.0 * TILE, y: 31.0 * TILE },
    { id: 'ct2_hospedes', floor: 2, title: 'Trocar Lençóis (2 Camas)',   room: 'Quarto de Hóspedes (2º)',  type: 'hold',     x: 42.5 * TILE, y: 18.0 * TILE },
    { id: 'ct2_escrit',   floor: 2, title: 'Enviar Relatório no PC',     room: 'Escritório (2º)',          type: 'keypad',   x: 41.5 * TILE, y: 26.5 * TILE },
    { id: 'ct2_banheiro', floor: 2, title: 'Desentupir Pia Hóspedes',    room: 'Banheiro de Hóspedes (2º)',type: 'sequence', x: 27.0 * TILE, y: 32.0 * TILE }
  ];

  // Sabotages on Floor 1 & Floor 2!
  const SABOTAGE_POINTS = {
    lights: [{ id: 'cfix_lights', floor: 1, label: 'Quadro de Luz (Despensa)',    room: 'Despensa',       x: 41.5 * TILE, y: 9.5 * TILE  }],
    boiler: [
      { id: 'cfix_boil1', floor: 1, label: 'Vazamento Gás (Cozinha)',             room: 'Cozinha',        x: 37.5 * TILE, y: 23.0 * TILE },
      { id: 'cfix_boil2', floor: 2, label: 'Aquecedor (Banheiro 2º)',             room: 'Banheiro de Hóspedes (2º)', x: 29.5 * TILE, y: 34.5 * TILE }
    ],
    hull:   [{ id: 'cfix_hull',   floor: 1, label: 'Registro de Água (Fundos)',   room: 'Fundos da Casa', x: 54.0 * TILE, y: 21.5 * TILE }],
    comms:  [{ id: 'cfix_comms',  floor: 2, label: 'Roteador Wi-Fi (Escritório)', room: 'Escritório (2º)',x: 37.5 * TILE, y: 32.5 * TILE }]
  };

  // 15 Spawn points ringing the Dining Table in Sala de Jantar (1º Andar)
  const SPAWN_POINTS = [
    { x: 25.0 * TILE, y: 30.5 * TILE },
    { x: 27.0 * TILE, y: 30.5 * TILE },
    { x: 29.0 * TILE, y: 30.5 * TILE },
    { x: 31.0 * TILE, y: 30.5 * TILE },
    { x: 33.0 * TILE, y: 30.5 * TILE },
    { x: 35.0 * TILE, y: 30.5 * TILE },
    { x: 37.0 * TILE, y: 31.5 * TILE },
    { x: 37.0 * TILE, y: 33.5 * TILE },
    { x: 37.0 * TILE, y: 35.5 * TILE },
    { x: 35.0 * TILE, y: 36.5 * TILE },
    { x: 33.0 * TILE, y: 36.5 * TILE },
    { x: 31.0 * TILE, y: 36.5 * TILE },
    { x: 29.0 * TILE, y: 36.5 * TILE },
    { x: 27.0 * TILE, y: 36.5 * TILE },
    { x: 25.0 * TILE, y: 34.0 * TILE }
  ];

  function getGrid(floor = 1) { return grids[floor] || grids[1]; }
  function getRoomGrid(floor = 1) { return roomGrids[floor] || roomGrids[1]; }
  function getRoomsByFloor(floor = 1) { return ROOMS_BY_FLOOR[floor] || ROOMS_BY_FLOOR[1]; }
  function getHallsByFloor(floor = 1) { return HALLS_BY_FLOOR[floor] || HALLS_BY_FLOOR[1]; }
  function getDoorsByFloor(floor = 1) { return DOORS_BY_FLOOR[floor] || DOORS_BY_FLOOR[1]; }
  function getPropsByFloor(floor = 1) { return PROPS_BY_FLOOR[floor] || PROPS_BY_FLOOR[1]; }

  let activeDoorLocks = [];
  function lockNearbyDoors(px, py) {
    const gx = Math.floor(px / TILE), gy = Math.floor(py / TILE);
    const cands = DOORS_BY_FLOOR[1].filter(d => d.lockGroup).map(d => ({
      d, dist: Math.hypot((d.x + d.w / 2) - gx, (d.y + d.h / 2) - gy)
    })).sort((a, b) => a.dist - b.dist).slice(0, 2);
    const cells = [];
    for (const c of cands) {
      for (let yy = c.d.y; yy < c.d.y + c.d.h; yy++) {
        for (let xx = c.d.x; xx < c.d.x + c.d.w; xx++) {
          const idx = yy * COLS + xx;
          if (grids[1][idx] === 1) { grids[1][idx] = 2; cells.push(idx); }
        }
      }
    }
    if (cells.length) activeDoorLocks.push({ cells, timer: 12 });
  }
  function updateDoorLocks(dt) {
    for (let i = activeDoorLocks.length - 1; i >= 0; i--) {
      activeDoorLocks[i].timer -= dt;
      if (activeDoorLocks[i].timer <= 0) {
        for (const idx of activeDoorLocks[i].cells) if (grids[1][idx] === 2) grids[1][idx] = 1;
        activeDoorLocks.splice(i, 1);
      }
    }
  }
  function clearDoorLocks() {
    for (const lock of activeDoorLocks) for (const idx of lock.cells) if (grids[1][idx] === 2) grids[1][idx] = 1;
    activeDoorLocks = [];
  }

  function isWalkableTile(gx, gy, floor = 1) {
    if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return false;
    return getGrid(floor)[gy * COLS + gx] === 1;
  }
  function isSolidAtPixel(px, py, floor = 1) {
    return !isWalkableTile(Math.floor(px / TILE), Math.floor(py / TILE), floor);
  }
  function canStandAt(px, py, r, floor = 1) {
    return (
      !isSolidAtPixel(px - r, py - r, floor) &&
      !isSolidAtPixel(px + r, py - r, floor) &&
      !isSolidAtPixel(px - r, py + r, floor) &&
      !isSolidAtPixel(px + r, py + r, floor)
    );
  }
  function resolveMove(px, py, dx, dy, r, floor = 1) {
    let nx = px + dx, ny = py;
    if (!canStandAt(nx, ny, r, floor)) nx = px;
    ny = py + dy;
    if (!canStandAt(nx, ny, r, floor)) ny = py;
    return { x: nx, y: ny };
  }
  function getRoomAt(px, py, floor = 1) {
    const gx = Math.floor(px / TILE), gy = Math.floor(py / TILE);
    if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return 'A Casa';
    const idx = getRoomGrid(floor)[gy * COLS + gx];
    if (idx >= 0 && ROOMS[idx]) return ROOMS[idx].name;
    return floor === 1 ? 'Hall da Escada' : 'Hall Superior (2º)';
  }
  function hasLineOfSight(x1, y1, x2, y2, floor = 1) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist / 16));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (isSolidAtPixel(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, floor)) return false;
    }
    return true;
  }

  function findPath(sx, sy, ex, ey, floor = 1) {
    const g = getGrid(floor);
    const sgx = Math.max(0, Math.min(COLS - 1, Math.floor(sx / TILE)));
    const sgy = Math.max(0, Math.min(ROWS - 1, Math.floor(sy / TILE)));
    let egx = Math.max(0, Math.min(COLS - 1, Math.floor(ex / TILE)));
    let egy = Math.max(0, Math.min(ROWS - 1, Math.floor(ey / TILE)));
    if (g[egy * COLS + egx] !== 1) {
      let found = false;
      for (let rad = 1; rad <= 4 && !found; rad++) {
        for (let dy = -rad; dy <= rad && !found; dy++) {
          for (let dx = -rad; dx <= rad && !found; dx++) {
            const nx = egx + dx, ny = egy + dy;
            if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && g[ny * COLS + nx] === 1) {
              egx = nx; egy = ny; found = true;
            }
          }
        }
      }
      if (!found) return [];
    }
    const startIdx = sgy * COLS + sgx;
    const endIdx = egy * COLS + egx;
    if (startIdx === endIdx) return [{ x: ex, y: ey }];

    const total = COLS * ROWS;
    const gScore = new Float32Array(total).fill(1e9);
    const parent = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const hI = [], hF = [];
    const push = (idx, fVal) => {
      hI.push(idx); hF.push(fVal);
      let i = hI.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (hF[p] <= hF[i]) break;
        [hI[p], hI[i]] = [hI[i], hI[p]]; [hF[p], hF[i]] = [hF[i], hF[p]]; i = p;
      }
    };
    const pop = () => {
      const top = hI[0], lI = hI.pop(), lF = hF.pop();
      if (hI.length) {
        hI[0] = lI; hF[0] = lF; let i = 0, n = hI.length;
        while (true) {
          let l = (i << 1) + 1, r = l + 1, sm = i;
          if (l < n && hF[l] < hF[sm]) sm = l;
          if (r < n && hF[r] < hF[sm]) sm = r;
          if (sm === i) break;
          [hI[i], hI[sm]] = [hI[sm], hI[i]]; [hF[i], hF[sm]] = [hF[sm], hF[i]]; i = sm;
        }
      }
      return top;
    };
    gScore[startIdx] = 0;
    push(startIdx, Math.abs(egx - sgx) + Math.abs(egy - sgy));
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    let it = 0;
    while (hI.length && it++ < 3600) {
      const cur = pop();
      if (cur === endIdx) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % COLS, cy = (cur / COLS) | 0, bG = gScore[cur];
      for (let d = 0; d < 4; d++) {
        const nx = cx + dirs[d][0], ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const nIdx = ny * COLS + nx;
        if (closed[nIdx] || g[nIdx] !== 1) continue;
        const ng = bG + 1;
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng; parent[nIdx] = cur;
          push(nIdx, ng + Math.abs(egx - nx) + Math.abs(egy - ny));
        }
      }
    }
    if (parent[endIdx] === -1) return [];
    const raw = [];
    let cur = endIdx;
    while (cur !== -1 && cur !== startIdx) {
      raw.push({ x: (cur % COLS + 0.5) * TILE, y: (((cur / COLS) | 0) + 0.5) * TILE });
      cur = parent[cur];
    }
    raw.reverse();
    if (raw.length <= 2) return raw;
    const smooth = [raw[0]];
    for (let i = 1; i < raw.length - 1; i++) {
      const p = raw[i - 1], c = raw[i], n = raw[i + 1];
      if ((c.x - p.x) !== (n.x - c.x) || (c.y - p.y) !== (n.y - c.y)) smooth.push(c);
    }
    smooth.push(raw[raw.length - 1]);
    return smooth;
  }

  function getRandomWalkableInRoom(room) {
    const fl = room.floor || 1;
    for (let t = 0; t < 40; t++) {
      const gx = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
      const gy = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
      if (isWalkableTile(gx, gy, fl)) return { x: (gx + 0.5) * TILE, y: (gy + 0.5) * TILE };
    }
    return { x: (room.x + room.w / 2) * TILE, y: (room.y + room.h / 2) * TILE };
  }

  return {
    MAP_ID, MAP_NAME, FLOORS_COUNT, ELEVATOR_DURATION, IS_SPIRAL_STAIRS,
    TILE, COLS, ROWS, WORLD_W, WORLD_H,
    ROOMS, ROOMS_BY_FLOOR, ELEVATORS, EMERGENCY_BUTTON, CAMERA_CONSOLE,
    CAMERAS, VENTS, TASK_POOL, SABOTAGE_POINTS, SPAWN_POINTS,
    getGrid, getRoomsByFloor, getHallsByFloor, getDoorsByFloor, getPropsByFloor,
    isWalkableTile, canStandAt, resolveMove, getRoomAt, hasLineOfSight,
    findPath, getRandomWalkableInRoom, lockNearbyDoors, updateDoorLocks, clearDoorLocks
  };
})();
