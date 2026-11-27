window.BATTLEFIELD_MAP = (function () {
  const TILE = 40;
  const COLS = 52; // 2080 px wide open outdoor battlefield!
  const ROWS = 40; // 1600 px tall!
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;
  const MAP_ID = 'battlefield';
  const MAP_NAME = 'Campo de Batalha';
  const FLOORS_COUNT = 1;
  const ELEVATOR_DURATION = 1.0;

  // 1 = walkable open ground, 0 = blocked
  const grid = new Uint8Array(COLS * ROWS);
  // wallType: 2=concrete bunker, 3=ammo crate, 4=sandbags, 5=shipping container, 6=perimeter wall
  const wallType = new Uint8Array(COLS * ROWS);
  const roomGrid = new Int16Array(COLS * ROWS).fill(0);

  // Fill entire interior as WIDE OPEN walkable battlefield, with perimeter wall (type 6) on border!
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const idx = y * COLS + x;
      if (x <= 1 || y <= 1 || x >= COLS - 2 || y >= ROWS - 2) {
        grid[idx] = 0;
        wallType[idx] = 6;
      } else {
        grid[idx] = 1;
        wallType[idx] = 0;
      }
    }
  }

  function placeCover(x, y, w, h, type) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (xx > 1 && yy > 1 && xx < COLS - 2 && yy < ROWS - 2) {
          grid[yy * COLS + xx] = 0;
          wallType[yy * COLS + xx] = type;
        }
      }
    }
  }

  // ===== TACTICAL BATTLEFIELD COVER (3-LANE FPS ARENA) =====
  // 1. Central Shipping Containers (classic FPS arena centerpiece!)
  placeCover(22, 16, 4, 2, 5); // Red/Steel Container North-Center
  placeCover(26, 22, 4, 2, 5); // Container South-Center
  placeCover(16, 19, 2, 3, 5); // West-Center Container
  placeCover(34, 18, 2, 3, 5); // East-Center Container

  // 2. Concrete Bunkers (North & South flank cover with wide open lanes!)
  placeCover(12, 8,  6, 2, 2);
  placeCover(34, 8,  6, 2, 2);
  placeCover(12, 30, 6, 2, 2);
  placeCover(34, 30, 6, 2, 2);
  placeCover(23, 6,  6, 2, 2); // North Bunker Wall
  placeCover(23, 32, 6, 2, 2); // South Bunker Wall

  // 3. Sandbag Barricades (low tactical cover — you can see sky & mountains over them!)
  placeCover(8,  15, 2, 4, 4);
  placeCover(8,  22, 2, 4, 4);
  placeCover(42, 15, 2, 4, 4);
  placeCover(42, 22, 2, 4, 4);
  placeCover(20, 12, 3, 1, 4);
  placeCover(29, 12, 3, 1, 4);
  placeCover(20, 27, 3, 1, 4);
  placeCover(29, 27, 3, 1, 4);

  // 4. Military Ammo & Supply Crates scattered for quick cover!
  placeCover(15, 14, 2, 2, 3);
  placeCover(35, 14, 2, 2, 3);
  placeCover(15, 25, 2, 2, 3);
  placeCover(35, 25, 2, 2, 3);
  placeCover(25, 19, 2, 2, 3); // Center supply crate
  placeCover(6,  9,  2, 2, 3);
  placeCover(44, 9,  2, 2, 3);
  placeCover(6,  29, 2, 2, 3);
  placeCover(44, 29, 2, 2, 3);

  // Open battlefield zones for minimap & AI roaming
  const ROOMS = [
    { id: 'bf_west',   floor: 1, name: 'Base Oeste',          x: 2,  y: 12, w: 12, h: 16, theme: 'courtyard', open: true },
    { id: 'bf_north',  floor: 1, name: 'Trincheira Norte',    x: 14, y: 2,  w: 24, h: 10, theme: 'courtyard', open: true },
    { id: 'bf_center', floor: 1, name: 'Centro da Batalha',   x: 14, y: 12, w: 24, h: 16, theme: 'courtyard', open: true },
    { id: 'bf_south',  floor: 1, name: 'Trincheira Sul',      x: 14, y: 28, w: 24, h: 10, theme: 'courtyard', open: true },
    { id: 'bf_east',   floor: 1, name: 'Base Leste',          x: 38, y: 12, w: 12, h: 16, theme: 'courtyard', open: true }
  ];
  const ROOMS_BY_FLOOR = { 1: ROOMS };
  const HALLS_BY_FLOOR = { 1: [] };
  const DOORS_BY_FLOOR = { 1: [] };
  const PROPS_BY_FLOOR = { 1: [] };

  // 15 well-spaced tactical spawn points across the open battlefield!
  const SPAWN_POINTS = [
    { x: 5.5 * TILE,  y: 20.0 * TILE },
    { x: 10.5 * TILE, y: 12.0 * TILE },
    { x: 10.5 * TILE, y: 28.0 * TILE },
    { x: 19.0 * TILE, y: 5.0 * TILE  },
    { x: 33.0 * TILE, y: 5.0 * TILE  },
    { x: 19.0 * TILE, y: 35.0 * TILE },
    { x: 33.0 * TILE, y: 35.0 * TILE },
    { x: 46.5 * TILE, y: 20.0 * TILE },
    { x: 40.5 * TILE, y: 12.0 * TILE },
    { x: 40.5 * TILE, y: 28.0 * TILE },
    { x: 26.0 * TILE, y: 11.0 * TILE },
    { x: 26.0 * TILE, y: 29.0 * TILE },
    { x: 19.5 * TILE, y: 20.0 * TILE },
    { x: 31.5 * TILE, y: 20.0 * TILE },
    { x: 26.0 * TILE, y: 14.5 * TILE }
  ];

  const ELEVATORS = {};
  const EMERGENCY_BUTTON = { floor: 1, x: -9999, y: -9999, interactRadius: 0 };
  const CAMERA_CONSOLE = { floor: 1, x: -9999, y: -9999, interactRadius: 0 };
  const CAMERAS = [];
  const VENTS = [];
  const TASK_POOL = [];
  const SABOTAGE_POINTS = { lights: [], boiler: [], hull: [], comms: [] };

  function getGrid() { return grid; }
  function getWallType(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return 6;
    return wallType[gy * COLS + gx] || 6;
  }
  function getRoomsByFloor() { return ROOMS; }
  function getHallsByFloor() { return []; }
  function getDoorsByFloor() { return []; }
  function getPropsByFloor() { return []; }

  function isWalkableTile(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return false;
    return grid[gy * COLS + gx] === 1;
  }
  function isSolidAtPixel(px, py) {
    return !isWalkableTile(Math.floor(px / TILE), Math.floor(py / TILE));
  }
  function canStandAt(px, py, r) {
    return (
      !isSolidAtPixel(px - r, py - r) &&
      !isSolidAtPixel(px + r, py - r) &&
      !isSolidAtPixel(px - r, py + r) &&
      !isSolidAtPixel(px + r, py + r)
    );
  }
  function resolveMove(px, py, dx, dy, r) {
    let nx = px + dx, ny = py;
    if (!canStandAt(nx, ny, r)) nx = px;
    ny = py + dy;
    if (!canStandAt(nx, ny, r)) ny = py;
    return { x: nx, y: ny };
  }
  function getRoomAt(px, py) {
    const gx = Math.floor(px / TILE), gy = Math.floor(py / TILE);
    if (gx < 14) return 'Base Oeste';
    if (gx > 37) return 'Base Leste';
    if (gy < 12) return 'Trincheira Norte';
    if (gy > 27) return 'Trincheira Sul';
    return 'Centro da Batalha';
  }
  function hasLineOfSight(x1, y1, x2, y2) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist / 16));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (isSolidAtPixel(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
    }
    return true;
  }
  function findPath(sx, sy, ex, ey) {
    const sgx = Math.max(0, Math.min(COLS - 1, Math.floor(sx / TILE)));
    const sgy = Math.max(0, Math.min(ROWS - 1, Math.floor(sy / TILE)));
    let egx = Math.max(0, Math.min(COLS - 1, Math.floor(ex / TILE)));
    let egy = Math.max(0, Math.min(ROWS - 1, Math.floor(ey / TILE)));
    if (grid[egy * COLS + egx] !== 1) {
      let found = false;
      for (let rad = 1; rad <= 4 && !found; rad++) {
        for (let dy = -rad; dy <= rad && !found; dy++) {
          for (let dx = -rad; dx <= rad && !found; dx++) {
            const nx = egx + dx, ny = egy + dy;
            if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && grid[ny * COLS + nx] === 1) {
              egx = nx; egy = ny; found = true;
            }
          }
        }
      }
      if (!found) return [];
    }
    const startIdx = sgy * COLS + sgx, endIdx = egy * COLS + egx;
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
    while (hI.length && it++ < 2800) {
      const cur = pop();
      if (cur === endIdx) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % COLS, cy = (cur / COLS) | 0, bG = gScore[cur];
      for (let d = 0; d < 4; d++) {
        const nx = cx + dirs[d][0], ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const nIdx = ny * COLS + nx;
        if (closed[nIdx] || grid[nIdx] !== 1) continue;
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
    return raw;
  }

  function getRandomWalkableInRoom(room) {
    for (let t = 0; t < 40; t++) {
      const gx = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
      const gy = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
      if (isWalkableTile(gx, gy)) return { x: (gx + 0.5) * TILE, y: (gy + 0.5) * TILE };
    }
    return { x: 26 * TILE, y: 20 * TILE };
  }

  return {
    MAP_ID, MAP_NAME, FLOORS_COUNT, ELEVATOR_DURATION,
    TILE, COLS, ROWS, WORLD_W, WORLD_H,
    ROOMS, ROOMS_BY_FLOOR, ELEVATORS, EMERGENCY_BUTTON, CAMERA_CONSOLE,
    CAMERAS, VENTS, TASK_POOL, SABOTAGE_POINTS, SPAWN_POINTS,
    getGrid, getWallType, getRoomsByFloor, getHallsByFloor, getDoorsByFloor, getPropsByFloor,
    isWalkableTile, canStandAt, resolveMove, getRoomAt, hasLineOfSight,
    findPath, getRandomWalkableInRoom,
    lockNearbyDoors: () => {}, updateDoorLocks: () => {}, clearDoorLocks: () => {}
  };
})();
