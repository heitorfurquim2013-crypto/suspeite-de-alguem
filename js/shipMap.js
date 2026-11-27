window.SHIP_MAP = (function () {
  const TILE = 40;
  const COLS = 135; // 5400 px wide!
  const ROWS = 65;  // 2600 px tall!
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;

  // Floor 1 & Floor 2 tile grids: 0 = wall/void, 1 = walkable floor, 2 = locked door, 3 = solid prop
  const grid1 = new Uint8Array(COLS * ROWS);
  const roomGrid1 = new Int16Array(COLS * ROWS).fill(-1);
  const grid2 = new Uint8Array(COLS * ROWS);
  const roomGrid2 = new Int16Array(COLS * ROWS).fill(-1);

  // ==================== 1º ANDAR (CONVÉS PRINCIPAL — 22 ÁREAS) ====================
  const ROOMS_F1 = [
    { id: 'popa',       floor: 1, name: 'Convés da Popa',       x: 7,   y: 14, w: 11, h: 37, theme: 'teak',     open: true  },
    { id: 'conves_n',   floor: 1, name: 'Convés Norte',         x: 18,  y: 7,  w: 88, h: 5,  theme: 'teak',     open: true  },
    { id: 'conves_s',   floor: 1, name: 'Convés Sul',           x: 18,  y: 53, w: 88, h: 5,  theme: 'teak',     open: true  },

    { id: 'maquinas',   floor: 1, name: 'Casa de Máquinas',     x: 19,  y: 13, w: 14, h: 11, theme: 'steel'                 },
    { id: 'gerador',    floor: 1, name: 'Gerador Elétrico',     x: 19,  y: 28, w: 14, h: 9,  theme: 'industrial'            },
    { id: 'caldeiras',  floor: 1, name: 'Sala das Caldeiras',   x: 19,  y: 42, w: 14, h: 10, theme: 'furnace'               },

    { id: 'cabines1',   floor: 1, name: 'Cabines 1ª Classe',    x: 37,  y: 13, w: 14, h: 11, theme: 'royal_blue'            },
    { id: 'cozinha',    floor: 1, name: 'Cozinha do Navio',     x: 37,  y: 28, w: 14, h: 9,  theme: 'tile_kitchen'          },
    { id: 'porao',      floor: 1, name: 'Porão de Carga',       x: 37,  y: 42, w: 14, h: 10, theme: 'cargo'                 },

    { id: 'piscina',    floor: 1, name: 'Piscina do Convés',    x: 55,  y: 13, w: 17, h: 11, theme: 'pool_deck', open: true },
    { id: 'jantar',     floor: 1, name: 'Sala de Jantar',       x: 55,  y: 27, w: 17, h: 11, theme: 'carpet_red'            },
    { id: 'tripulacao', floor: 1, name: 'Cabines da Tripulação',x: 55,  y: 42, w: 17, h: 10, theme: 'wood_dark'             },

    { id: 'biblioteca', floor: 1, name: 'Biblioteca Náutica',   x: 76,  y: 13, w: 14, h: 11, theme: 'library'               },
    { id: 'baile',      floor: 1, name: 'Salão de Baile',       x: 76,  y: 28, w: 14, h: 9,  theme: 'checker'               },
    { id: 'cassino',    floor: 1, name: 'Cassino & Bar',        x: 76,  y: 42, w: 14, h: 10, theme: 'casino'                },

    { id: 'enfermaria', floor: 1, name: 'Enfermaria',           x: 94,  y: 13, w: 12, h: 11, theme: 'medbay'                },
    { id: 'seguranca',  floor: 1, name: 'Sala de Segurança',    x: 94,  y: 28, w: 12, h: 9,  theme: 'tech'                  },
    { id: 'cofre',      floor: 1, name: 'Cofre do Navio',       x: 94,  y: 42, w: 12, h: 10, theme: 'vault'                 },

    { id: 'navegacao',  floor: 1, name: 'Sala de Navegação',    x: 107, y: 18, w: 10, h: 8,  theme: 'wood_brass'            },
    { id: 'ponte',      floor: 1, name: 'Ponte de Comando',     x: 107, y: 27, w: 13, h: 11, theme: 'bridge'                },
    { id: 'radio',      floor: 1, name: 'Rádio & Comunicações', x: 107, y: 39, w: 10, h: 8,  theme: 'tech'                  },
    { id: 'proa',       floor: 1, name: 'Proa do Navio',        x: 120, y: 27, w: 10, h: 11, theme: 'teak',     open: true  }
  ];

  const HALLS_F1 = [
    { name: 'Corredor Norte',     x: 19, y: 24, w: 87, h: 3 },
    { name: 'Corredor Sul',       x: 19, y: 38, w: 87, h: 3 },
    { name: 'Passagem Oeste',     x: 33, y: 12, w: 4,  h: 41 },
    { name: 'Passagem Central O', x: 51, y: 12, w: 4,  h: 41 },
    { name: 'Passagem Central L', x: 72, y: 12, w: 4,  h: 41 },
    { name: 'Passagem Leste',     x: 90, y: 12, w: 4,  h: 41 }
  ];

  const DOORS_F1 = [
    { x: 16, y: 14, w: 3, h: 3 },
    { x: 17, y: 11, w: 2, h: 4 },
    { x: 17, y: 50, w: 2, h: 4 },
    { x: 17, y: 17, w: 3, h: 3, lockGroup: 'aft' },
    { x: 17, y: 45, w: 3, h: 3, lockGroup: 'aft' },

    { x: 24, y: 11, w: 3, h: 3 },
    { x: 34, y: 11, w: 2, h: 2 },
    { x: 42, y: 11, w: 3, h: 3 },
    { x: 52, y: 11, w: 2, h: 2 },
    { x: 62, y: 11, w: 3, h: 3 },
    { x: 73, y: 11, w: 2, h: 2 },
    { x: 81, y: 11, w: 3, h: 3 },
    { x: 91, y: 11, w: 2, h: 2 },
    { x: 99, y: 11, w: 3, h: 3 },

    { x: 24, y: 51, w: 3, h: 3 },
    { x: 34, y: 52, w: 2, h: 2 },
    { x: 42, y: 51, w: 3, h: 3 },
    { x: 52, y: 52, w: 2, h: 2 },
    { x: 62, y: 51, w: 3, h: 3 },
    { x: 73, y: 52, w: 2, h: 2 },
    { x: 81, y: 51, w: 3, h: 3 },
    { x: 91, y: 52, w: 2, h: 2 },
    { x: 99, y: 51, w: 3, h: 3 },

    { x: 25, y: 23, w: 3, h: 2, lockGroup: 'engine' },
    { x: 25, y: 26, w: 3, h: 3, lockGroup: 'engine' },
    { x: 43, y: 23, w: 3, h: 2 },
    { x: 43, y: 26, w: 3, h: 3, lockGroup: 'mid' },
    { x: 62, y: 23, w: 3, h: 2 },
    { x: 62, y: 26, w: 3, h: 2, lockGroup: 'center' },
    { x: 82, y: 23, w: 3, h: 2 },
    { x: 82, y: 26, w: 3, h: 3, lockGroup: 'fwd' },
    { x: 99, y: 23, w: 3, h: 2 },
    { x: 99, y: 26, w: 3, h: 3, lockGroup: 'fwd' },

    { x: 25, y: 36, w: 3, h: 3, lockGroup: 'engine' },
    { x: 25, y: 40, w: 3, h: 3, lockGroup: 'engine' },
    { x: 43, y: 36, w: 3, h: 3, lockGroup: 'mid' },
    { x: 43, y: 40, w: 3, h: 3 },
    { x: 62, y: 37, w: 3, h: 2, lockGroup: 'center' },
    { x: 62, y: 40, w: 3, h: 3 },
    { x: 82, y: 36, w: 3, h: 3, lockGroup: 'fwd' },
    { x: 82, y: 40, w: 3, h: 3 },
    { x: 99, y: 36, w: 3, h: 3, lockGroup: 'fwd' },
    { x: 99, y: 40, w: 3, h: 3 },

    { x: 32, y: 17, w: 2, h: 3 },
    { x: 32, y: 31, w: 2, h: 3 },
    { x: 32, y: 45, w: 2, h: 3 },
    { x: 36, y: 17, w: 2, h: 3 },
    { x: 36, y: 31, w: 2, h: 3 },
    { x: 36, y: 45, w: 2, h: 3 },
    { x: 50, y: 17, w: 2, h: 3 },
    { x: 50, y: 31, w: 2, h: 3 },
    { x: 50, y: 45, w: 2, h: 3 },
    { x: 54, y: 17, w: 2, h: 3 },
    { x: 54, y: 31, w: 2, h: 3, lockGroup: 'center' },
    { x: 54, y: 45, w: 2, h: 3 },
    { x: 71, y: 17, w: 2, h: 3 },
    { x: 71, y: 31, w: 2, h: 3, lockGroup: 'center' },
    { x: 71, y: 45, w: 2, h: 3 },
    { x: 75, y: 17, w: 2, h: 3 },
    { x: 75, y: 31, w: 2, h: 3 },
    { x: 75, y: 45, w: 2, h: 3 },
    { x: 89, y: 17, w: 2, h: 3 },
    { x: 89, y: 31, w: 2, h: 3 },
    { x: 89, y: 45, w: 2, h: 3 },
    { x: 93, y: 17, w: 2, h: 3 },
    { x: 93, y: 31, w: 2, h: 3 },
    { x: 93, y: 45, w: 2, h: 3 },

    { x: 105, y: 24, w: 3, h: 2 },
    { x: 105, y: 31, w: 3, h: 3, lockGroup: 'bridge' },
    { x: 105, y: 39, w: 3, h: 2 },
    { x: 111, y: 25, w: 3, h: 3 },
    { x: 111, y: 37, w: 3, h: 3 },
    { x: 119, y: 31, w: 2, h: 3 }
  ];

  const SOLID_PROPS_F1 = [
    { id: 'dining_table', kind: 'dining_table', x: 60, y: 30, w: 7, h: 5 },
    { id: 'pool_water',   kind: 'pool',         x: 59, y: 16, w: 9, h: 5 },
    { id: 'turbine1',     kind: 'turbine',      x: 22, y: 16, w: 3, h: 4 },
    { id: 'turbine2',     kind: 'turbine',      x: 27, y: 16, w: 3, h: 4 },
    { id: 'boiler1',      kind: 'boiler',       x: 21, y: 45, w: 4, h: 3 },
    { id: 'boiler2',      kind: 'boiler',       x: 27, y: 45, w: 4, h: 3 },
    { id: 'gen_core',     kind: 'generator',    x: 24, y: 31, w: 4, h: 3 },
    { id: 'kitchen_isl',  kind: 'counter',      x: 41, y: 31, w: 5, h: 3 },
    { id: 'crate1',       kind: 'crates',       x: 40, y: 45, w: 3, h: 3 },
    { id: 'crate2',       kind: 'crates',       x: 45, y: 46, w: 3, h: 2 },
    { id: 'piano',        kind: 'piano',        x: 81, y: 31, w: 4, h: 3 },
    { id: 'shelf1',       kind: 'bookshelf',    x: 79, y: 16, w: 3, h: 4 },
    { id: 'shelf2',       kind: 'bookshelf',    x: 84, y: 16, w: 3, h: 4 },
    { id: 'roulette',     kind: 'roulette',     x: 79, y: 45, w: 4, h: 3 },
    { id: 'bar_counter',  kind: 'bar',          x: 85, y: 45, w: 3, h: 4 },
    { id: 'bed1',         kind: 'bed',          x: 39, y: 15, w: 3, h: 2 },
    { id: 'bed2',         kind: 'bed',          x: 45, y: 15, w: 3, h: 2 },
    { id: 'bunk1',        kind: 'bunk',         x: 58, y: 45, w: 3, h: 2 },
    { id: 'bunk2',        kind: 'bunk',         x: 65, y: 45, w: 3, h: 2 },
    { id: 'medbed1',      kind: 'medbed',       x: 96, y: 16, w: 3, h: 2 },
    { id: 'medbed2',      kind: 'medbed',       x: 101,y: 16, w: 3, h: 2 },
    { id: 'gold_pile',    kind: 'gold',         x: 98, y: 45, w: 4, h: 3 },
    { id: 'helm',         kind: 'helm',         x: 114,y: 31, w: 3, h: 3 },
    { id: 'chart_table',  kind: 'chart_table',  x: 110,y: 20, w: 4, h: 2 },
    { id: 'anchor',       kind: 'anchor',       x: 124,y: 31, w: 2, h: 3 }
  ];

  // ==================== 2º ANDAR (CONVÉS SUPERIOR — 8 ÁREAS!) ====================
  const ROOMS_F2 = [
    { id: 'f2_heliponto',  floor: 2, name: 'Heliponto (2º Andar)',             x: 24, y: 20, w: 18, h: 24, theme: 'helipad',   open: true },
    { id: 'f2_chamines',   floor: 2, name: 'Convés das Chaminés (2º Andar)',   x: 45, y: 16, w: 16, h: 14, theme: 'teak',      open: true },
    { id: 'f2_mirante_s',  floor: 2, name: 'Mirante do Sol (2º Andar)',        x: 45, y: 34, w: 16, h: 15, theme: 'pool_deck', open: true },
    { id: 'f2_hall_elev',  floor: 2, name: 'Hall do Elevador (2º Andar)',      x: 64, y: 24, w: 14, h: 16, theme: 'carpet_red'             },
    { id: 'f2_suite',      floor: 2, name: 'Suíte Presidencial (2º Andar)',    x: 64, y: 13, w: 18, h: 9,  theme: 'royal_blue'             },
    { id: 'f2_restaurante',floor: 2, name: 'Restaurante Panorâmico (2º Andar)',x: 64, y: 42, w: 18, h: 9,  theme: 'checker'                },
    { id: 'f2_observatorio',floor:2, name: 'Observatório Estelar (2º Andar)',  x: 85, y: 16, w: 16, h: 14, theme: 'tech'                   },
    { id: 'f2_torre',      floor: 2, name: 'Torre do Capitão (2º Andar)',      x: 85, y: 34, w: 16, h: 15, theme: 'bridge'                 }
  ];

  const HALLS_F2 = [
    { name: 'Galeria Superior Central', x: 42, y: 30, w: 43, h: 4 },
    { name: 'Passagem Superior Oeste',  x: 61, y: 16, w: 3,  h: 33 },
    { name: 'Passagem Superior Leste',  x: 82, y: 16, w: 3,  h: 33 }
  ];

  const DOORS_F2 = [
    { x: 41, y: 30, w: 3, h: 4 }, // Heliponto <-> Galeria Central
    { x: 52, y: 29, w: 3, h: 2 }, // Chamines <-> Galeria
    { x: 52, y: 33, w: 3, h: 2 }, // Mirante <-> Galeria
    { x: 60, y: 21, w: 2, h: 3 }, // Chamines <-> Passagem O
    { x: 60, y: 40, w: 2, h: 3 }, // Mirante <-> Passagem O
    { x: 63, y: 30, w: 2, h: 4 }, // Passagem O <-> Hall Elevador
    { x: 69, y: 21, w: 3, h: 4 }, // Suite <-> Hall Elevador
    { x: 69, y: 39, w: 3, h: 4 }, // Hall Elevador <-> Restaurante
    { x: 77, y: 30, w: 6, h: 4 }, // Hall Elevador <-> Passagem Leste
    { x: 81, y: 17, w: 2, h: 3 }, // Suite <-> Passagem L
    { x: 81, y: 44, w: 2, h: 3 }, // Restaurante <-> Passagem L
    { x: 84, y: 21, w: 2, h: 3 }, // Passagem L <-> Observatorio
    { x: 84, y: 39, w: 2, h: 3 }, // Passagem L <-> Torre
    { x: 91, y: 29, w: 3, h: 6 }  // Observatorio <-> Torre!
  ];

  const SOLID_PROPS_F2 = [
    { id: 'f2_funnel1',    kind: 'funnel',    x: 48, y: 19, w: 4, h: 4 },
    { id: 'f2_funnel2',    kind: 'funnel',    x: 54, y: 19, w: 4, h: 4 },
    { id: 'f2_royal_bed',  kind: 'bed',       x: 74, y: 15, w: 4, h: 3 },
    { id: 'f2_sky_bar',    kind: 'bar',       x: 74, y: 45, w: 5, h: 3 },
    { id: 'f2_telescope',  kind: 'telescope', x: 91, y: 20, w: 4, h: 4 },
    { id: 'f2_lookout',    kind: 'helm',      x: 91, y: 40, w: 4, h: 3 },
    { id: 'f2_sunbed1',    kind: 'sunbed',    x: 48, y: 38, w: 3, h: 2 },
    { id: 'f2_sunbed2',    kind: 'sunbed',    x: 54, y: 38, w: 3, h: 2 }
  ];

  // Build Floor 1 grid
  function setRect(targetGrid, targetRoomGrid, x, y, w, h, val, roomIdx, trimBow) {
    for (let gy = y; gy < y + h; gy++) {
      for (let gx = x; gx < x + w; gx++) {
        if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) continue;
        if (trimBow && gx >= 120) {
          const distFromTip = 130 - gx;
          const halfH = Math.max(1, Math.floor(distFromTip * 0.58));
          if (Math.abs(gy - 32) > halfH) continue;
        }
        const idx = gy * COLS + gx;
        targetGrid[idx] = val;
        if (roomIdx !== null) targetRoomGrid[idx] = roomIdx;
      }
    }
  }

  ROOMS_F1.forEach((r, idx) => setRect(grid1, roomGrid1, r.x, r.y, r.w, r.h, 1, idx, true));
  HALLS_F1.forEach(h => setRect(grid1, roomGrid1, h.x, h.y, h.w, h.h, 1, null, false));
  DOORS_F1.forEach(d => setRect(grid1, roomGrid1, d.x, d.y, d.w, d.h, 1, null, false));
  SOLID_PROPS_F1.forEach(p => setRect(grid1, roomGrid1, p.x, p.y, p.w, p.h, 3, null, false));
  for (let gy = 14; gy < 51; gy++) {
    for (let gx = 7; gx < 10; gx++) {
      if ((gy < 17 || gy > 47) && gx < 9) {
        grid1[gy * COLS + gx] = 0;
        roomGrid1[gy * COLS + gx] = -1;
      }
    }
  }

  // Build Floor 2 grid
  ROOMS_F2.forEach((r, idx) => setRect(grid2, roomGrid2, r.x, r.y, r.w, r.h, 1, idx, false));
  HALLS_F2.forEach(h => setRect(grid2, roomGrid2, h.x, h.y, h.w, h.h, 1, null, false));
  DOORS_F2.forEach(d => setRect(grid2, roomGrid2, d.x, d.y, d.w, d.h, 1, null, false));
  SOLID_PROPS_F2.forEach(p => setRect(grid2, roomGrid2, p.x, p.y, p.w, p.h, 3, null, false));

  // Combined room list (22 on Floor 1 + 8 on Floor 2 = 30 rooms!)
  const ROOMS = [...ROOMS_F1, ...ROOMS_F2];

  // Elevators linking 1º Andar <-> 2º Andar!
  // Positioned right beside Sala de Jantar (Corredor Norte, gx=68, gy=25) and Hall do Elevador (2º Andar, gx=71, gy=32)
  const ELEVATORS = {
    1: { floor: 1, targetFloor: 2, x: 68.5 * TILE, y: 25.5 * TILE, room: 'Corredor Norte (Elevador)', interactRadius: 86 },
    2: { floor: 2, targetFloor: 1, x: 71.0 * TILE, y: 32.0 * TILE, room: 'Hall do Elevador (2º Andar)', interactRadius: 92 }
  };

  // Emergency Meeting Button on the Dining Table in Sala de Jantar (Floor 1)
  const EMERGENCY_BUTTON = {
    floor: 1,
    x: 63.5 * TILE,
    y: 32.5 * TILE,
    interactRadius: 155,
    room: 'Sala de Jantar'
  };

  // Security Camera Terminal in Sala de Segurança (Floor 1)
  const CAMERA_CONSOLE = {
    floor: 1,
    x: 99.5 * TILE,
    y: 30.0 * TILE,
    interactRadius: 95,
    room: 'Sala de Segurança'
  };

  const CAMERAS = [
    { id: 'cam1', floor: 1, name: 'CAM 01 — Sala de Jantar (1º)',   x: 63.5 * TILE, y: 32.5 * TILE },
    { id: 'cam2', floor: 1, name: 'CAM 02 — Piscina & Elevador (1º)',x: 65.5 * TILE, y: 21.0 * TILE },
    { id: 'cam3', floor: 1, name: 'CAM 03 — Casa de Máquinas (1º)', x: 26.0 * TILE, y: 21.0 * TILE },
    { id: 'cam4', floor: 1, name: 'CAM 04 — Ponte de Comando (1º)', x: 113.0 * TILE,y: 32.5 * TILE },
    { id: 'cam5', floor: 2, name: 'CAM 05 — Hall Elevador (2º)',    x: 71.0 * TILE, y: 32.0 * TILE },
    { id: 'cam6', floor: 2, name: 'CAM 06 — Heliponto (2º)',        x: 33.0 * TILE, y: 32.0 * TILE }
  ];

  // ==================== TUBOS DE VENTILAÇÃO LIGADOS UNS AOS OUTROS ====================
  // Every vent connects directly to its neighbors via explicit `links` (forming real linked ducts across BOTH floors!)
  const VENTS = [
    // 1º Andar (12 tubos ligados em cadeia + cruzamentos!)
    { id: 'v_popa',  floor: 1, name: 'Convés da Popa',       x: 11.5 * TILE, y: 32.5 * TILE, links: ['v_maq', 'v_cald'] },
    { id: 'v_maq',   floor: 1, name: 'Casa de Máquinas',     x: 21.0 * TILE, y: 14.5 * TILE, links: ['v_popa', 'v_cab1', 'v_cald'] },
    { id: 'v_cald',  floor: 1, name: 'Sala das Caldeiras',   x: 21.0 * TILE, y: 50.0 * TILE, links: ['v_popa', 'v_maq', 'v_por'] },
    { id: 'v_cab1',  floor: 1, name: 'Cabines 1ª Classe',    x: 48.5 * TILE, y: 14.5 * TILE, links: ['v_maq', 'v_coz', 'v_bib'] },
    { id: 'v_coz',   floor: 1, name: 'Cozinha do Navio',     x: 38.5 * TILE, y: 35.0 * TILE, links: ['v_cab1', 'v_por', 'v_f2_cham'] },
    { id: 'v_por',   floor: 1, name: 'Porão de Carga',       x: 48.5 * TILE, y: 49.5 * TILE, links: ['v_cald', 'v_coz', 'v_cas'] },
    { id: 'v_bib',   floor: 1, name: 'Biblioteca Náutica',   x: 87.5 * TILE, y: 14.5 * TILE, links: ['v_cab1', 'v_enf', 'v_f2_obs'] },
    { id: 'v_cas',   floor: 1, name: 'Cassino & Bar',        x: 78.0 * TILE, y: 49.5 * TILE, links: ['v_por', 'v_cofre', 'v_f2_rest'] },
    { id: 'v_enf',   floor: 1, name: 'Enfermaria',           x: 103.5 * TILE,y: 14.5 * TILE, links: ['v_bib', 'v_nav'] },
    { id: 'v_cofre', floor: 1, name: 'Cofre do Navio',       x: 103.5 * TILE,y: 49.5 * TILE, links: ['v_cas', 'v_rad'] },
    { id: 'v_nav',   floor: 1, name: 'Sala de Navegação',    x: 114.5 * TILE,y: 19.5 * TILE, links: ['v_enf', 'v_rad'] },
    { id: 'v_rad',   floor: 1, name: 'Rádio & Comunicações', x: 114.5 * TILE,y: 45.0 * TILE, links: ['v_cofre', 'v_nav'] },

    // 2º Andar (4 tubos ligados entre si + dutos verticais descendo pro 1º Andar!)
    { id: 'v_f2_heli', floor: 2, name: 'Heliponto (2º)',             x: 27.5 * TILE, y: 32.0 * TILE, links: ['v_f2_cham', 'v_f2_rest'] },
    { id: 'v_f2_cham', floor: 2, name: 'Chaminés (2º)',              x: 47.0 * TILE, y: 27.5 * TILE, links: ['v_f2_heli', 'v_f2_obs', 'v_coz'] },
    { id: 'v_f2_obs',  floor: 2, name: 'Observatório (2º)',          x: 98.0 * TILE, y: 18.5 * TILE, links: ['v_f2_cham', 'v_f2_rest', 'v_bib'] },
    { id: 'v_f2_rest', floor: 2, name: 'Restaurante Panorâmico (2º)',x: 67.0 * TILE, y: 48.5 * TILE, links: ['v_f2_heli', 'v_f2_obs', 'v_cas'] }
  ];

  // Tasks across BOTH floors!
  const TASK_POOL = [
    // 1º Andar (16)
    { id: 't_wires',   floor: 1, title: 'Conectar Fios do Gerador',  room: 'Gerador Elétrico',     type: 'wires',   x: 21.5 * TILE, y: 30.0 * TILE },
    { id: 't_boiler',  floor: 1, title: 'Calibrar Pressão Caldeira', room: 'Sala das Caldeiras',   type: 'slider',  x: 25.5 * TILE, y: 43.5 * TILE },
    { id: 't_engine',  floor: 1, title: 'Lubrificar Pistões',        room: 'Casa de Máquinas',     type: 'hold',    x: 25.5 * TILE, y: 22.0 * TILE },
    { id: 't_cargo',   floor: 1, title: 'Conferir Manifesto Carga',  room: 'Porão de Carga',       type: 'keypad',  x: 39.0 * TILE, y: 43.5 * TILE },
    { id: 't_galley',  floor: 1, title: 'Preparar Jantar de Gala',   room: 'Cozinha do Navio',     type: 'sequence',x: 47.5 * TILE, y: 30.0 * TILE },
    { id: 't_cabins',  floor: 1, title: 'Revisar Chaves das Suítes', room: 'Cabines 1ª Classe',    type: 'keypad',  x: 43.0 * TILE, y: 20.5 * TILE },
    { id: 't_pool',    floor: 1, title: 'Purificar Filtro Piscina',  room: 'Piscina do Convés',    type: 'hold',    x: 63.5 * TILE, y: 14.5 * TILE },
    { id: 't_crew',    floor: 1, title: 'Organizar Diário de Bordo', room: 'Cabines da Tripulação',type: 'sequence',x: 62.5 * TILE, y: 49.5 * TILE },
    { id: 't_library', floor: 1, title: 'Catalogar Cartas Náuticas', room: 'Biblioteca Náutica',   type: 'wires',   x: 82.5 * TILE, y: 21.5 * TILE },
    { id: 't_ballroom',floor: 1, title: 'Afinar Piano de Cauda',     room: 'Salão de Baile',       type: 'slider',  x: 82.5 * TILE, y: 29.5 * TILE },
    { id: 't_casino',  floor: 1, title: 'Balancear Roleta Imperial', room: 'Cassino & Bar',        type: 'slider',  x: 81.0 * TILE, y: 43.5 * TILE },
    { id: 't_medbay',  floor: 1, title: 'Escanear Sinais Vitais',    room: 'Enfermaria',           type: 'hold',    x: 99.5 * TILE, y: 21.5 * TILE },
    { id: 't_vault',   floor: 1, title: 'Verificar Senha do Cofre',  room: 'Cofre do Navio',       type: 'keypad',  x: 100.0 * TILE,y: 43.5 * TILE },
    { id: 't_nav',     floor: 1, title: 'Alinhar Bússola Estelar',   room: 'Sala de Navegação',    type: 'slider',  x: 112.0 * TILE,y: 23.5 * TILE },
    { id: 't_radio',   floor: 1, title: 'Sintonizar Frequência SOS', room: 'Rádio & Comunicações', type: 'wires',   x: 111.5 * TILE,y: 44.5 * TILE },
    { id: 't_bridge',  floor: 1, title: 'Estabilizar Leme do Navio', room: 'Ponte de Comando',     type: 'hold',    x: 112.5 * TILE,y: 32.5 * TILE },
    { id: 't_bow',     floor: 1, title: 'Travar Corrente da Âncora', room: 'Proa do Navio',        type: 'sequence',x: 122.0 * TILE,y: 32.5 * TILE },
    { id: 't_stern',   floor: 1, title: 'Inspecionar Radar da Popa', room: 'Convés da Popa',       type: 'wires',   x: 13.0 * TILE, y: 24.0 * TILE },
    { id: 't_boats_n', floor: 1, title: 'Checar Botes Bombordo',     room: 'Convés Norte',         type: 'hold',    x: 63.5 * TILE, y: 8.5 * TILE },
    { id: 't_boats_s', floor: 1, title: 'Checar Botes Estibordo',    room: 'Convés Sul',           type: 'hold',    x: 63.5 * TILE, y: 56.0 * TILE },

    // 2º Andar (6 tarefas exclusivas no Convés Superior!)
    { id: 't_f2_heli',  floor: 2, title: 'Acender Farol Heliponto',    room: 'Heliponto (2º Andar)',             type: 'sequence', x: 33.0 * TILE, y: 24.5 * TILE },
    { id: 't_f2_smoke', floor: 2, title: 'Regular Vapor Chaminés',     room: 'Convés das Chaminés (2º Andar)',   type: 'slider',   x: 52.5 * TILE, y: 26.5 * TILE },
    { id: 't_f2_suite', floor: 2, title: 'Conferir Cofre Presidencial',room: 'Suíte Presidencial (2º Andar)',    type: 'keypad',   x: 67.5 * TILE, y: 16.5 * TILE },
    { id: 't_f2_cafe',  floor: 2, title: 'Servir Café Panorâmico',     room: 'Restaurante Panorâmico (2º Andar)',type: 'hold',     x: 70.5 * TILE, y: 46.5 * TILE },
    { id: 't_f2_stars', floor: 2, title: 'Calibrar Telescópio',        room: 'Observatório Estelar (2º Andar)',  type: 'slider',   x: 88.5 * TILE, y: 22.0 * TILE },
    { id: 't_f2_tower', floor: 2, title: 'Checar Radar da Torre',      room: 'Torre do Capitão (2º Andar)',      type: 'wires',    x: 96.5 * TILE, y: 38.0 * TILE }
  ];

  // Sabotage repair consoles (Floor 1)
  const SABOTAGE_POINTS = {
    lights: [{ id: 'fix_lights', floor: 1, label: 'Painel do Gerador', room: 'Gerador Elétrico',    x: 29.5 * TILE, y: 32.5 * TILE }],
    boiler: [
      { id: 'fix_boiler1', floor: 1, label: 'Válvula Caldeira', room: 'Sala das Caldeiras', x: 25.5 * TILE, y: 49.5 * TILE },
      { id: 'fix_boiler2', floor: 1, label: 'Válvula Máquinas', room: 'Casa de Máquinas',   x: 25.5 * TILE, y: 14.5 * TILE }
    ],
    hull:   [{ id: 'fix_hull',   floor: 1, label: 'Comporta do Casco', room: 'Porão de Carga',      x: 47.5 * TILE, y: 44.0 * TILE }],
    comms:  [{ id: 'fix_comms',  floor: 1, label: 'Antena de Rádio',   room: 'Rádio & Comunicações',x: 109.5 * TILE,y: 42.5 * TILE }]
  };

  const SPAWN_POINTS = [
    { x: 58.0 * TILE, y: 29.0 * TILE },
    { x: 60.0 * TILE, y: 28.5 * TILE },
    { x: 62.0 * TILE, y: 28.5 * TILE },
    { x: 64.5 * TILE, y: 28.5 * TILE },
    { x: 67.0 * TILE, y: 28.5 * TILE },
    { x: 69.0 * TILE, y: 29.5 * TILE },
    { x: 69.5 * TILE, y: 31.5 * TILE },
    { x: 69.5 * TILE, y: 33.5 * TILE },
    { x: 69.0 * TILE, y: 35.5 * TILE },
    { x: 67.0 * TILE, y: 36.2 * TILE },
    { x: 64.5 * TILE, y: 36.2 * TILE },
    { x: 62.0 * TILE, y: 36.2 * TILE },
    { x: 60.0 * TILE, y: 36.2 * TILE },
    { x: 58.0 * TILE, y: 35.2 * TILE },
    { x: 58.0 * TILE, y: 32.5 * TILE }
  ];

  function getGrid(floor = 1) { return floor === 2 ? grid2 : grid1; }
  function getRoomGrid(floor = 1) { return floor === 2 ? roomGrid2 : roomGrid1; }
  function getRoomsByFloor(floor = 1) { return floor === 2 ? ROOMS_F2 : ROOMS_F1; }
  function getHallsByFloor(floor = 1) { return floor === 2 ? HALLS_F2 : HALLS_F1; }
  function getDoorsByFloor(floor = 1) { return floor === 2 ? DOORS_F2 : DOORS_F1; }
  function getPropsByFloor(floor = 1) { return floor === 2 ? SOLID_PROPS_F2 : SOLID_PROPS_F1; }

  let activeDoorLocks = [];

  function lockNearbyDoors(px, py) {
    const gx = Math.floor(px / TILE);
    const gy = Math.floor(py / TILE);
    const candidates = DOORS_F1.filter(d => d.lockGroup).map(d => ({
      d,
      dist: Math.hypot((d.x + d.w / 2) - gx, (d.y + d.h / 2) - gy)
    })).sort((a, b) => a.dist - b.dist).slice(0, 4);

    const cells = [];
    for (const c of candidates) {
      for (let yy = c.d.y; yy < c.d.y + c.d.h; yy++) {
        for (let xx = c.d.x; xx < c.d.x + c.d.w; xx++) {
          const idx = yy * COLS + xx;
          if (grid1[idx] === 1) {
            grid1[idx] = 2;
            cells.push(idx);
          }
        }
      }
    }
    if (cells.length) activeDoorLocks.push({ cells, timer: 12 });
  }

  function updateDoorLocks(dt) {
    for (let i = activeDoorLocks.length - 1; i >= 0; i--) {
      activeDoorLocks[i].timer -= dt;
      if (activeDoorLocks[i].timer <= 0) {
        for (const idx of activeDoorLocks[i].cells) {
          if (grid1[idx] === 2) grid1[idx] = 1;
        }
        activeDoorLocks.splice(i, 1);
      }
    }
  }

  function clearDoorLocks() {
    for (const lock of activeDoorLocks) {
      for (const idx of lock.cells) {
        if (grid1[idx] === 2) grid1[idx] = 1;
      }
    }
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
    const pts = [
      [px - r, py - r], [px + r, py - r],
      [px - r, py + r], [px + r, py + r],
      [px, py - r], [px, py + r],
      [px - r, py], [px + r, py]
    ];
    for (let i = 0; i < pts.length; i++) {
      if (isSolidAtPixel(pts[i][0], pts[i][1], floor)) return false;
    }
    return true;
  }

  function resolveMove(x, y, dx, dy, radius, floor = 1) {
    let nx = x + dx;
    let ny = y;
    if (!canStandAt(nx, ny, radius, floor)) nx = x;
    ny = y + dy;
    if (!canStandAt(nx, ny, radius, floor)) ny = y;
    return { x: nx, y: ny };
  }

  function getRoomAt(px, py, floor = 1) {
    const gx = Math.floor(px / TILE);
    const gy = Math.floor(py / TILE);
    if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return 'Alto-Mar';
    const rg = getRoomGrid(floor);
    const rooms = getRoomsByFloor(floor);
    const ri = rg[gy * COLS + gx];
    if (ri >= 0 && rooms[ri]) return rooms[ri].name;
    for (const h of getHallsByFloor(floor)) {
      if (gx >= h.x && gx < h.x + h.w && gy >= h.y && gy < h.y + h.h) return h.name;
    }
    return floor === 2 ? 'Corredor Superior (2º Andar)' : 'Corredor do Navio';
  }

  function hasLineOfSight(x1, y1, x2, y2, floor = 1) {
    const g = getGrid(floor);
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist / 22));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const gx = Math.floor((x1 + (x2 - x1) * t) / TILE);
      const gy = Math.floor((y1 + (y2 - y1) * t) / TILE);
      if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return false;
      const v = g[gy * COLS + gx];
      if (v === 0 || v === 2) return false;
    }
    return true;
  }

  function findPath(sx, sy, ex, ey, floor = 1) {
    const g = getGrid(floor);
    const sgx = Math.max(0, Math.min(COLS - 1, Math.floor(sx / TILE)));
    const sgy = Math.max(0, Math.min(ROWS - 1, Math.floor(sy / TILE)));
    let egx = Math.max(0, Math.min(COLS - 1, Math.floor(ex / TILE)));
    let egy = Math.max(0, Math.min(ROWS - 1, Math.floor(ey / TILE)));

    if (!isWalkableTile(egx, egy, floor)) {
      let found = false;
      for (let rad = 1; rad <= 4 && !found; rad++) {
        for (let dy = -rad; dy <= rad && !found; dy++) {
          for (let dx = -rad; dx <= rad && !found; dx++) {
            if (isWalkableTile(egx + dx, egy + dy, floor)) {
              egx += dx; egy += dy; found = true;
            }
          }
        }
      }
      if (!found) return [];
    }

    const total = COLS * ROWS;
    const gScore = new Int32Array(total).fill(1e9);
    const parent = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const startIdx = sgy * COLS + sgx;
    const endIdx = egy * COLS + egx;
    if (startIdx === endIdx) return [{ x: ex, y: ey }];

    const heapIdx = [];
    const heapF = [];
    function push(idx, f) {
      heapIdx.push(idx); heapF.push(f);
      let i = heapIdx.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapF[p] <= heapF[i]) break;
        [heapIdx[p], heapIdx[i]] = [heapIdx[i], heapIdx[p]];
        [heapF[p], heapF[i]] = [heapF[i], heapF[p]];
        i = p;
      }
    }
    function pop() {
      const top = heapIdx[0];
      const lastI = heapIdx.pop();
      const lastF = heapF.pop();
      if (heapIdx.length > 0) {
        heapIdx[0] = lastI; heapF[0] = lastF;
        let i = 0;
        const n = heapIdx.length;
        while (true) {
          let l = (i << 1) + 1, r = l + 1, sm = i;
          if (l < n && heapF[l] < heapF[sm]) sm = l;
          if (r < n && heapF[r] < heapF[sm]) sm = r;
          if (sm === i) break;
          [heapIdx[i], heapIdx[sm]] = [heapIdx[sm], heapIdx[i]];
          [heapF[i], heapF[sm]] = [heapF[sm], heapF[i]];
          i = sm;
        }
      }
      return top;
    }

    gScore[startIdx] = 0;
    push(startIdx, Math.abs(egx - sgx) + Math.abs(egy - sgy));

    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    let iterations = 0;

    while (heapIdx.length > 0 && iterations++ < 4500) {
      const cur = pop();
      if (cur === endIdx) break;
      if (closed[cur]) continue;
      closed[cur] = 1;

      const cx = cur % COLS;
      const cy = (cur / COLS) | 0;
      const baseG = gScore[cur];

      for (let d = 0; d < 4; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const nIdx = ny * COLS + nx;
        if (closed[nIdx] || g[nIdx] !== 1) continue;
        const ng = baseG + 1;
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng;
          parent[nIdx] = cur;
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
      const prev = raw[i - 1], curr = raw[i], next = raw[i + 1];
      if ((curr.x - prev.x) !== (next.x - curr.x) || (curr.y - prev.y) !== (next.y - curr.y)) {
        smooth.push(curr);
      }
    }
    smooth.push(raw[raw.length - 1]);
    return smooth;
  }

  function getRandomWalkableInRoom(room) {
    const fl = room.floor || 1;
    for (let tries = 0; tries < 40; tries++) {
      const gx = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
      const gy = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
      if (isWalkableTile(gx, gy, fl)) {
        return { x: (gx + 0.5) * TILE, y: (gy + 0.5) * TILE };
      }
    }
    return { x: (room.x + room.w / 2) * TILE, y: (room.y + room.h / 2) * TILE };
  }

  return {
    MAP_ID: 'ship', MAP_NAME: 'SS Virado', FLOORS_COUNT: 2, ELEVATOR_DURATION: 3.4,
    TILE, COLS, ROWS, WORLD_W, WORLD_H,
    grid: grid1, grid1, grid2,
    ROOMS, ROOMS_F1, ROOMS_F2,
    HALLS: HALLS_F1, HALLS_F1, HALLS_F2,
    DOORS: DOORS_F1, DOORS_F1, DOORS_F2,
    SOLID_PROPS: SOLID_PROPS_F1, SOLID_PROPS_F1, SOLID_PROPS_F2,
    ELEVATORS, EMERGENCY_BUTTON, CAMERA_CONSOLE, CAMERAS, VENTS, TASK_POOL,
    SABOTAGE_POINTS, SPAWN_POINTS,
    getGrid, getRoomsByFloor, getHallsByFloor, getDoorsByFloor, getPropsByFloor,
    isWalkableTile, canStandAt, resolveMove, getRoomAt, hasLineOfSight,
    findPath, getRandomWalkableInRoom, lockNearbyDoors, updateDoorLocks, clearDoorLocks
  };
})();
