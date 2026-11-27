window.SHIP_RENDERER = (function () {
  const THEME_COLORS = {
    teak:         { base: '#6e4c2e', line: '#573a21' },
    steel:        { base: '#344150', line: '#26313d' },
    industrial:   { base: '#2c3540', line: '#1f262e' },
    furnace:      { base: '#3d2824', line: '#2a1a17' },
    royal_blue:   { base: '#1e3557', line: '#162742' },
    tile_kitchen: { base: '#d9dfe6', line: '#b8c3cf' },
    cargo:        { base: '#4a3d31', line: '#362c23' },
    pool_deck:    { base: '#c4b18d', line: '#a69370' },
    carpet_red:   { base: '#6e1d2a', line: '#52131d' },
    wood_dark:    { base: '#4f3828', line: '#3b281c' },
    library:      { base: '#4a2b20', line: '#361d14' },
    checker:      { base: '#d8d4c8', line: '#29303b' },
    casino:       { base: '#194a36', line: '#113627' },
    medbay:       { base: '#cddbe3', line: '#a7bcc9' },
    tech:         { base: '#212d3d', line: '#161f2b' },
    vault:        { base: '#383d46', line: '#272b33' },
    wood_brass:   { base: '#593d27', line: '#402a1a' },
    bridge:       { base: '#22334a', line: '#162436' },
    helipad:      { base: '#2b313a', line: '#20252c' },
    courtyard:    { base: '#3d454d', line: '#2d333b' },
    greenhouse:   { base: '#1d4d37', line: '#143828' }
  };

  function getActiveMap() {
    return window.ACTIVE_MAP || window.SHIP_MAP;
  }

  function drawMansionGrounds(ctx, camX, camY, viewW, viewH, time) {
    // Moonlit gothic forest night backdrop around the Giant Mansion
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, '#070b14');
    grad.addColorStop(0.5, '#0c171c');
    grad.addColorStop(1, '#060c0f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle gothic forest pine silhouettes & drifting fireflies
    const stepX = 180, stepY = 140;
    const startX = Math.floor(camX / stepX) * stepX;
    const startY = Math.floor(camY / stepY) * stepY;
    for (let wy = startY - stepY; wy < camY + viewH + stepY; wy += stepY) {
      for (let wx = startX - stepX; wx < camX + viewW + stepX; wx += stepX) {
        const sx = wx - camX + ((wy * 37) % 60);
        const sy = wy - camY;
        ctx.fillStyle = 'rgba(18, 42, 34, 0.45)';
        ctx.beginPath();
        ctx.arc(sx, sy, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(195, 245, 160, ${0.15 + Math.abs(Math.sin(time * 1.6 + wx * 0.02)) * 0.35})`;
        ctx.beginPath();
        ctx.arc(sx + Math.sin(time + wy) * 14, sy + Math.cos(time + wx) * 10, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawOcean(ctx, camX, camY, viewW, viewH, time) {
    // Deep ocean backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, '#041224');
    grad.addColorStop(0.5, '#071d38');
    grad.addColorStop(1, '#04101f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Animated wave crests scrolling west (ship sails East!)
    ctx.strokeStyle = 'rgba(92, 168, 232, 0.14)';
    ctx.lineWidth = 2;
    const waveStepX = 160;
    const waveStepY = 90;
    const drift = (time * 55) % waveStepX;
    const startX = Math.floor((camX + drift) / waveStepX) * waveStepX - drift;
    const startY = Math.floor(camY / waveStepY) * waveStepY;

    ctx.beginPath();
    for (let wy = startY - waveStepY; wy < camY + viewH + waveStepY; wy += waveStepY) {
      for (let wx = startX - waveStepX; wx < camX + viewW + waveStepX; wx += waveStepX) {
        const sx = wx - camX;
        const sy = wy - camY + Math.sin(time * 1.4 + wx * 0.01) * 5;
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + 40, sy - 9, sx + 80, sy);
      }
    }
    ctx.stroke();

    // Ship wake foam behind Stern & Bow spray
    ctx.save();
    ctx.translate(-camX, -camY);

    // Stern wake trails
    for (let i = 0; i < 6; i++) {
      const spread = (i - 2.5) * 140;
      const offset = (time * 90 + i * 70) % 420;
      ctx.strokeStyle = `rgba(175, 228, 255, ${0.22 - offset / 2200})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(270 - offset, 1300 + spread);
      ctx.lineTo(140 - offset, 1300 + spread * 1.2);
      ctx.stroke();
    }

    // Bow foam V-wave cutting the sea
    const bowX = 130.5 * 40;
    const bowY = 32.5 * 40;
    const pulse = Math.sin(time * 4) * 10;
    ctx.strokeStyle = 'rgba(215, 244, 255, 0.34)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(bowX + 18, bowY);
    ctx.quadraticCurveTo(bowX - 180, bowY - 220 - pulse, bowX - 520, bowY - 520);
    ctx.moveTo(bowX + 18, bowY);
    ctx.quadraticCurveTo(bowX - 180, bowY + 220 + pulse, bowX - 520, bowY + 520);
    ctx.stroke();

    ctx.restore();
  }

  function drawShipHull(ctx, time, floor = 1) {
    const MAP = getActiveMap();
    const T = MAP.TILE;
    const isMansion = MAP.MAP_ID === 'mansion';

    ctx.save();
    if (isMansion) {
      // Grand Gothic Giant Mansion architectural perimeter!
      ctx.fillStyle = '#181c26';
      ctx.strokeStyle = floor === 5 ? '#f4cd74' : '#9c8353';
      ctx.lineWidth = 9;
      if (floor === 1) {
        roundRect(ctx, 9.2 * T, 9.2 * T, 110.6 * T, 45.6 * T, 24);
      } else if (floor === 2) {
        roundRect(ctx, 15.2 * T, 9.2 * T, 93.6 * T, 45.6 * T, 24);
      } else {
        roundRect(ctx, 21.2 * T, 9.2 * T, 85.6 * T, 45.6 * T, 24);
      }
      ctx.fill();
      ctx.stroke();
    } else if (floor === 1) {
      // 1º Andar outer hull silhouette
      ctx.fillStyle = '#1b2636';
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(6.3 * T, 16 * T);
      ctx.quadraticCurveTo(6.3 * T, 12.5 * T, 11 * T, 12.2 * T);
      ctx.lineTo(17.5 * T, 12.2 * T);
      ctx.lineTo(17.5 * T, 6.2 * T);
      ctx.lineTo(106.5 * T, 6.2 * T);
      ctx.lineTo(118 * T, 17 * T);
      ctx.lineTo(130.8 * T, 32.5 * T);
      ctx.lineTo(118 * T, 48 * T);
      ctx.lineTo(106.5 * T, 58.8 * T);
      ctx.lineTo(17.5 * T, 58.8 * T);
      ctx.lineTo(17.5 * T, 52.8 * T);
      ctx.lineTo(11 * T, 52.8 * T);
      ctx.quadraticCurveTo(6.3 * T, 52.5 * T, 6.3 * T, 49 * T);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let bx = 24; bx <= 98; bx += 14) {
        drawLifeboat(ctx, bx * T, 5.4 * T);
        drawLifeboat(ctx, bx * T, 59.6 * T);
      }
    } else {
      // 2º Andar (Convés Superior) superstructure silhouette floating over main deck!
      // Dimmed shadow of lower hull beneath so you feel elevated high above the ocean!
      ctx.fillStyle = 'rgba(12, 22, 36, 0.72)';
      ctx.strokeStyle = 'rgba(212, 166, 74, 0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(7 * T, 13 * T);
      ctx.lineTo(106 * T, 7 * T);
      ctx.lineTo(130 * T, 32.5 * T);
      ctx.lineTo(106 * T, 58 * T);
      ctx.lineTo(7 * T, 52 * T);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper deck bright brass-trimmed superstructure
      ctx.fillStyle = '#20324a';
      ctx.strokeStyle = '#f4cd74';
      ctx.lineWidth = 8;
      roundRect(ctx, 23.2 * T, 12.2 * T, 78.6 * T, 39.6 * T, 30);
      ctx.fill();
      ctx.stroke();
    }

    // Corridors for active floor
    const halls = MAP.getHallsByFloor(floor);
    ctx.fillStyle = '#2d3b4e';
    for (const h of halls) {
      ctx.fillRect(h.x * T, h.y * T, h.w * T, h.h * T);
      ctx.fillStyle = 'rgba(212, 166, 74, 0.16)';
      if (h.w > h.h) ctx.fillRect(h.x * T, (h.y + 1) * T, h.w * T, T);
      else ctx.fillRect((h.x + 1.1) * T, h.y * T, Math.max(0.8, h.w - 2.2) * T, h.h * T);
      ctx.fillStyle = '#2d3b4e';
    }

    // Rooms for active floor
    const rooms = MAP.getRoomsByFloor(floor);
    for (const r of rooms) {
      const rx = r.x * T, ry = r.y * T, rw = r.w * T, rh = r.h * T;
      const th = THEME_COLORS[r.theme] || THEME_COLORS.teak;

      ctx.save();
      if (r.id === 'proa') {
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(130.2 * T, 32.5 * T);
        ctx.lineTo(rx, ry + rh);
        ctx.closePath();
        ctx.clip();
      }

      ctx.fillStyle = th.base;
      ctx.fillRect(rx, ry, rw, rh);

      if (r.theme === 'checker') {
        ctx.fillStyle = th.line;
        for (let ty = 0; ty < r.h; ty++) {
          for (let tx = 0; tx < r.w; tx++) {
            if ((tx + ty) % 2 === 0) ctx.fillRect(rx + tx * T, ry + ty * T, T, T);
          }
        }
      } else if (r.theme === 'helipad') {
        // Giant glowing yellow Helipad "H" + perimeter beacons!
        const cx = rx + rw / 2, cy = ry + rh / 2;
        ctx.strokeStyle = '#f4c430';
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(cx, cy, 175, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#f4c430';
        ctx.fillRect(cx - 56, cy - 82, 22, 164);
        ctx.fillRect(cx + 34, cy - 82, 22, 164);
        ctx.fillRect(cx - 56, cy - 11, 112, 22);
        const blink = 0.4 + Math.abs(Math.sin(time * 4)) * 0.6;
        ctx.fillStyle = `rgba(255, 92, 92, ${blink})`;
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * 205, cy + Math.sin(ang) * 205, 8, 0, Math.PI * 2); ctx.fill();
        }
      } else if (r.theme === 'teak' || r.theme === 'wood_dark' || r.theme === 'wood_brass') {
        ctx.strokeStyle = th.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let py = ry; py < ry + rh; py += 16) {
          ctx.moveTo(rx, py); ctx.lineTo(rx + rw, py);
        }
        ctx.stroke();
      } else {
        ctx.strokeStyle = th.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = rx; gx <= rx + rw; gx += T) { ctx.moveTo(gx, ry); ctx.lineTo(gx, ry + rh); }
        for (let gy = ry; gy <= ry + rh; gy += T) { ctx.moveTo(rx, gy); ctx.lineTo(rx + rw, gy); }
        ctx.stroke();
      }

      ctx.strokeStyle = r.open ? 'rgba(212, 166, 74, 0.55)' : '#101824';
      ctx.lineWidth = 5;
      ctx.strokeRect(rx + 2, ry + 2, rw - 4, rh - 4);
      ctx.restore();
    }

    // Doorways
    const doors = MAP.getDoorsByFloor(floor);
    const activeGrid = MAP.getGrid(floor);
    for (const d of doors) {
      const idx = d.y * MAP.COLS + d.x;
      const locked = activeGrid[idx] === 2;
      ctx.fillStyle = locked ? '#7d1924' : '#3a4b61';
      ctx.fillRect(d.x * T, d.y * T, d.w * T, d.h * T);
      if (locked) {
        ctx.strokeStyle = '#ff6b78';
        ctx.lineWidth = 3;
        ctx.strokeRect(d.x * T + 2, d.y * T + 2, d.w * T - 4, d.h * T - 4);
      }
    }

    // Solid props for active floor
    for (const p of MAP.getPropsByFloor(floor)) {
      drawProp(ctx, p, T, time);
    }

    // Draw the Panoramic Elevator OR Spiral Staircase (Escada em Espiral in A Casa)!
    const elev = MAP.ELEVATORS[floor];
    if (elev) {
      const pulse = 0.72 + Math.sin(time * 4) * 0.25;
      ctx.save();
      if (elev.isSpiralStair) {
        // Gorgeous circular Spiral Staircase (Escada em Espiral)
        const r = 44;
        ctx.fillStyle = '#23160f';
        ctx.strokeStyle = `rgba(244, 205, 116, ${pulse})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(elev.x, elev.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 12 radial wooden steps spiraling around center brass pole
        const steps = 12;
        for (let i = 0; i < steps; i++) {
          const a0 = (i / steps) * Math.PI * 2;
          const a1 = ((i + 1) / steps) * Math.PI * 2;
          const shade = 115 + Math.round((i / steps) * 75);
          ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.66)}, ${Math.round(shade * 0.4)})`;
          ctx.strokeStyle = '#1b1008';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(elev.x, elev.y);
          ctx.arc(elev.x, elev.y, r - 4, a0, a1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        // Center golden brass column
        ctx.fillStyle = '#f4cd74';
        ctx.strokeStyle = '#1a1208';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(elev.x, elev.y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Label above spiral stairs
        ctx.fillStyle = '#ffe58f';
        ctx.strokeStyle = '#07111f';
        ctx.lineWidth = 3;
        ctx.font = 'bold 12px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        const lbl = floor === 1 ? '🌀 ESCADA EM ESPIRAL (▲ 2º ANDAR)' : '🌀 ESCADA EM ESPIRAL (▼ 1º ANDAR)';
        ctx.strokeText(lbl, elev.x, elev.y - 52);
        ctx.fillText(lbl, elev.x, elev.y - 52);
      } else {
        ctx.fillStyle = '#182b42';
        ctx.strokeStyle = `rgba(244, 205, 116, ${pulse})`;
        ctx.lineWidth = 4;
        roundRect(ctx, elev.x - 38, elev.y - 28, 76, 56, 10);
        ctx.fill(); ctx.stroke();
        // Elevator split brass doors
        ctx.fillStyle = '#b88a35';
        ctx.fillRect(elev.x - 28, elev.y - 18, 26, 36);
        ctx.fillRect(elev.x + 2, elev.y - 18, 26, 36);
        ctx.strokeStyle = '#181209';
        ctx.lineWidth = 2;
        ctx.strokeRect(elev.x - 28, elev.y - 18, 26, 36);
        ctx.strokeRect(elev.x + 2, elev.y - 18, 26, 36);
        // Label above
        ctx.fillStyle = '#ffe58f';
        ctx.strokeStyle = '#07111f';
        ctx.lineWidth = 3;
        ctx.font = 'bold 12px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        const lbl = floor === 1 ? '🛗 ELEVADOR (▲ 2º ANDAR)' : '🛗 ELEVADOR (▼ 1º ANDAR)';
        ctx.strokeText(lbl, elev.x, elev.y - 34);
        ctx.fillText(lbl, elev.x, elev.y - 34);
      }
      ctx.restore();
    }

    // Camera Console in Security (Floor 1)
    if (floor === 1) {
      const cc = MAP.CAMERA_CONSOLE;
      ctx.fillStyle = '#0f2538';
      ctx.strokeStyle = '#2ec4b6';
      ctx.lineWidth = 3;
      ctx.fillRect(cc.x - 32, cc.y - 20, 64, 40);
      ctx.strokeRect(cc.x - 32, cc.y - 20, 64, 40);
      ctx.fillStyle = '#6ef2a5';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('📹 CFTV', cc.x, cc.y + 4);
    }

    // (Room floor text labels intentionally omitted for clean room interiors)
    ctx.restore();
  }

  function drawLifeboat(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#e8edf2';
    ctx.strokeStyle = '#c4532d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 36, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawProp(ctx, p, T, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    ctx.save();

    if (p.kind === 'dining_table') {
      // Grand Mahogany Banquet Table + RED EMERGENCY BUTTON!
      ctx.fillStyle = '#5a2619';
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 5;
      roundRect(ctx, x, y, w, h, 26);
      ctx.fill();
      ctx.stroke();
      // Velvet runner
      ctx.fillStyle = '#8f1d2c';
      ctx.fillRect(x + 24, y + h * 0.35, w - 48, h * 0.3);
      // Red Emergency Button in dead center!
      const bx = x + w / 2, by = y + h / 2;
      ctx.fillStyle = '#d8dee8';
      ctx.beginPath(); ctx.arc(bx, by, 28, 0, Math.PI * 2); ctx.fill();
      const glow = 0.65 + Math.sin(time * 4) * 0.25;
      ctx.fillStyle = `rgba(235, 36, 52, ${glow})`;
      ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText('REUNIÃO', bx, by + 40);
    } else if (p.kind === 'pool') {
      // Shimmering animated Deck Pool!
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#1ab5d6');
      grad.addColorStop(1, '#1082a8');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#eaf4fa';
      ctx.lineWidth = 6;
      roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const wy = y + 28 + i * 44;
        const shift = Math.sin(time * 2.5 + i) * 16;
        ctx.beginPath();
        ctx.moveTo(x + 22 + shift, wy);
        ctx.lineTo(x + w - 22 + shift, wy);
        ctx.stroke();
      }
    } else if (p.kind === 'turbine') {
      ctx.fillStyle = '#4f5d6b';
      ctx.strokeStyle = '#9aa8b8';
      ctx.lineWidth = 3;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      const pistonY = y + 20 + ((Math.sin(time * 8 + x) + 1) * 0.5) * (h - 56);
      ctx.fillStyle = '#f4a261';
      ctx.fillRect(x + 14, pistonY, w - 28, 16);
    } else if (p.kind === 'boiler') {
      ctx.fillStyle = '#332422';
      ctx.strokeStyle = '#c46d3b';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, w, h, 12);
      ctx.fill(); ctx.stroke();
      const fire = 0.7 + Math.sin(time * 10 + x) * 0.25;
      ctx.fillStyle = `rgba(255, 110, 30, ${fire})`;
      ctx.fillRect(x + 18, y + h * 0.3, w - 36, h * 0.4);
    } else if (p.kind === 'generator') {
      ctx.fillStyle = '#25384a';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#2ec4b6';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 22 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'piano') {
      ctx.fillStyle = '#12151c';
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, w, h, 24);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(x + 12, y + h - 22, w - 24, 14);
    } else if (p.kind === 'roulette') {
      ctx.fillStyle = '#0d5e37';
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 4;
      roundRect(ctx, x, y, w, h, 18);
      ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(x + w * 0.35, y + h / 2);
      ctx.rotate(time * 1.4);
      ctx.fillStyle = '#a32626';
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'gold') {
      ctx.fillStyle = '#2c2f36';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#f4c430';
      ctx.strokeStyle = '#a67f0d';
      ctx.lineWidth = 2;
      for (let gx = x + 10; gx < x + w - 24; gx += 34) {
        for (let gy = y + 10; gy < y + h - 18; gy += 22) {
          ctx.fillRect(gx, gy, 28, 16);
          ctx.strokeRect(gx, gy, 28, 16);
        }
      }
    } else if (p.kind === 'helm') {
      ctx.fillStyle = '#3d2817';
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, w, h, 12);
      ctx.fill(); ctx.stroke();
      // Ship steering wheel
      const cx = x + w / 2, cy = y + h / 2;
      ctx.strokeStyle = '#e5b857';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4 + Math.sin(time * 0.7) * 0.25;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * 32, cy + Math.sin(ang) * 32);
        ctx.stroke();
      }
    } else if (p.kind === 'funnel') {
      // Giant red-and-black cruise smokestack puffing gentle steam!
      const cx = x + w / 2, cy = y + h / 2;
      ctx.fillStyle = '#1a1f29';
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c42b38';
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0c1017';
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.2, 0, Math.PI * 2); ctx.fill();
      // Drifting steam puff
      const drift = (time * 28) % 60;
      ctx.fillStyle = `rgba(220, 235, 248, ${0.32 - drift / 220})`;
      ctx.beginPath(); ctx.arc(cx - drift, cy - drift * 0.35, 16 + drift * 0.35, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'telescope') {
      const cx = x + w / 2, cy = y + h / 2;
      ctx.fillStyle = '#1c2b40';
      ctx.strokeStyle = '#6ec8f5';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(time * 0.5) * 0.6);
      ctx.fillStyle = '#e5b857';
      ctx.strokeStyle = '#12151c';
      ctx.lineWidth = 2.5;
      roundRect(ctx, -10, -44, 20, 70, 6);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'sunbed') {
      ctx.fillStyle = '#e8f4fa';
      ctx.strokeStyle = '#2ec4b6';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, w, h, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(x + 8, y + 8, 26, h - 16);
    } else if (p.kind === 'bed' || p.kind === 'bunk' || p.kind === 'medbed') {
      ctx.fillStyle = p.kind === 'medbed' ? '#e8f1f5' : (p.kind === 'bed' ? '#7a1f36' : '#325275');
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, w, h, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 8, y + 8, 26, h - 16);
    } else {
      ctx.fillStyle = '#5c402c';
      ctx.strokeStyle = '#2e1e13';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, w, h, 8);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawInteractiveStations(ctx, state, time, floor = 1) {
    const MAP = getActiveMap();
    const me = state.me;
    const canSeeVents = me && (me.team === 'impostor' || me.role.id === 'engenheiro' || state.ownedItems.has('radar') || state.debug.showNodes);

    // 1. Connected Ventilation Ducts (draw subtle glowing pipe lines when in vent or radar/debug!)
    if (canSeeVents && (me.inVent || state.debug.showNodes || state.ownedItems.has('radar'))) {
      ctx.save();
      ctx.strokeStyle = me.inVent ? 'rgba(183, 141, 255, 0.72)' : 'rgba(183, 141, 255, 0.25)';
      ctx.lineWidth = me.inVent ? 6 : 3;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -time * 36;
      for (const v of MAP.VENTS) {
        if ((v.floor || 1) !== floor) continue;
        for (const tid of (v.links || [])) {
          const target = MAP.VENTS.find(o => o.id === tid);
          if (!target || (target.floor || 1) !== floor || v.id > target.id) continue;
          ctx.beginPath();
          ctx.moveTo(v.x, v.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Vent Grates on current floor
    for (const v of MAP.VENTS) {
      if ((v.floor || 1) !== floor) continue;
      const hasVertical = (v.links || []).some(tid => {
        const o = MAP.VENTS.find(x => x.id === tid);
        return o && (o.floor || 1) !== floor;
      });
      ctx.save();
      ctx.fillStyle = '#1e2733';
      ctx.strokeStyle = canSeeVents ? (hasVertical ? '#2ec4b6' : '#b78dff') : '#58677a';
      ctx.lineWidth = canSeeVents ? 3 : 2;
      roundRect(ctx, v.x - 18, v.y - 14, 36, 28, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#0c1117';
      ctx.lineWidth = 2;
      for (let sy = v.y - 7; sy <= v.y + 7; sy += 7) {
        ctx.beginPath(); ctx.moveTo(v.x - 12, sy); ctx.lineTo(v.x + 12, sy); ctx.stroke();
      }
      if (canSeeVents && hasVertical) {
        ctx.fillStyle = '#6ef2a5';
        ctx.font = 'bold 10px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('↕ ANDAR', v.x, v.y - 18);
      }
      ctx.restore();
    }

    // 2. Player's assigned 8 Tasks on current floor
    const commsDown = state.sabotage && state.sabotage.type === 'comms';
    if (!commsDown) {
      for (const t of state.myTasks) {
        if (t.done || (t.floor || 1) !== floor) continue;
        const pulse = 1 + Math.sin(time * 5) * 0.16;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.fillStyle = 'rgba(244, 205, 116, 0.24)';
        ctx.beginPath(); ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f4cd74';
        ctx.strokeStyle = '#1d1404';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1d1404';
        ctx.font = 'bold 13px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('!', 0, 5);
        ctx.restore();
      }
    }

    // 3. Active Sabotage Fix Points on current floor
    if (state.sabotage) {
      for (const pt of state.sabotage.points) {
        if (pt.fixed || (pt.floor || 1) !== floor) continue;
        const pulse = 1 + Math.sin(time * 9) * 0.22;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.fillStyle = 'rgba(255, 65, 80, 0.35)';
        ctx.beginPath(); ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff3b4e';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', 0, 4);
        ctx.restore();
      }
    }
  }

  function drawFootprints(ctx, state, floor = 1) {
    const me = state.me;
    const show = state.debug.showNodes || (me && me.role.id === 'detetive' && me.abilityActive > 0);
    if (!show) return;
    for (const fp of state.footprints) {
      if ((fp.floor || 1) !== floor) continue;
      const alpha = Math.max(0, Math.min(0.85, fp.life / 12));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fp.colorHex;
      ctx.beginPath();
      ctx.ellipse(fp.x, fp.y, 6, 4, fp.angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Hand-drawn vector hats (no blurry emojis!) matching classic Among Us style
  function drawVectorHat(ctx, hatId) {
    if (!hatId || hatId === 'none') return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0b0e14';
    ctx.lineWidth = 2.6;

    if (hatId === 'cap') {
      // Quepe de Capitão (Naval Captain's Peaked Cap)
      // Black glossy visor brim
      ctx.fillStyle = '#151922';
      ctx.beginPath();
      ctx.ellipse(6, -22, 13, 4.5, 0.14, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // White crown
      ctx.fillStyle = '#f2f5fa';
      ctx.beginPath();
      ctx.moveTo(-13, -24);
      ctx.quadraticCurveTo(-17, -34, -4, -36);
      ctx.quadraticCurveTo(10, -37, 17, -30);
      ctx.quadraticCurveTo(15, -24, 10, -23);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Navy band
      ctx.fillStyle = '#172a4a';
      ctx.beginPath();
      ctx.moveTo(-12.5, -25);
      ctx.quadraticCurveTo(0, -22.5, 11.5, -24.5);
      ctx.lineTo(12, -21.5);
      ctx.quadraticCurveTo(0, -19.5, -12, -22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Gold captain emblem
      ctx.fillStyle = '#f4c430';
      ctx.beginPath();
      ctx.arc(3, -29, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatId === 'sailor') {
      // Chapéu de Marinheiro clássico
      ctx.fillStyle = '#eef3fa';
      ctx.beginPath();
      ctx.moveTo(-13, -23);
      ctx.quadraticCurveTo(-11, -35, 1, -35);
      ctx.quadraticCurveTo(13, -35, 14, -23);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Rolled white brim
      ctx.fillStyle = '#d7e2f0';
      ctx.beginPath();
      ctx.ellipse(0.5, -23, 14.5, 4.2, -0.04, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Navy blue stripe
      ctx.strokeStyle = '#184b94';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-11, -26.5);
      ctx.quadraticCurveTo(0, -24.5, 12, -26.5);
      ctx.stroke();
    } else if (hatId === 'pirate') {
      // Chapéu Pirata Bicorne com caveirinha e borda dourada
      ctx.fillStyle = '#20242e';
      ctx.beginPath();
      ctx.moveTo(-19, -22);
      ctx.quadraticCurveTo(-12, -39, 1, -38);
      ctx.quadraticCurveTo(14, -39, 20, -21);
      ctx.quadraticCurveTo(2, -19, -19, -22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Gold trim
      ctx.strokeStyle = '#f4c430';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-16, -24);
      ctx.quadraticCurveTo(1, -36, 17, -23);
      ctx.stroke();
      // Tiny skull
      ctx.fillStyle = '#f4f6fa';
      ctx.beginPath(); ctx.arc(2, -29, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#12151c';
      ctx.fillRect(0.4, -29.8, 1.3, 1.3);
      ctx.fillRect(2.7, -29.8, 1.3, 1.3);
    } else if (hatId === 'crown') {
      // Coroa Real Dourada com joias
      ctx.fillStyle = '#f4c430';
      ctx.beginPath();
      ctx.moveTo(-12, -22);
      ctx.lineTo(-14, -35);
      ctx.lineTo(-5, -28);
      ctx.lineTo(1, -38);
      ctx.lineTo(7, -28);
      ctx.lineTo(15, -35);
      ctx.lineTo(13, -22);
      ctx.quadraticCurveTo(0, -20, -12, -22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Jewels
      ctx.fillStyle = '#e63946';
      ctx.beginPath(); ctx.arc(1, -26, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b7de9';
      ctx.beginPath(); ctx.arc(-7, -25.5, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8.5, -25.5, 2, 0, Math.PI * 2); ctx.fill();
    } else if (hatId === 'detective') {
      // Boina Sherlock Detetive
      ctx.fillStyle = '#8b5e34';
      // Front & rear brims
      ctx.beginPath();
      ctx.ellipse(10, -22.5, 9, 3.3, 0.16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-10, -22.5, 8, 3.2, -0.16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Dome
      ctx.fillStyle = '#a47148';
      ctx.beginPath();
      ctx.arc(0, -22, 12.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Dark ribbon
      ctx.strokeStyle = '#3d2514';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-11, -24.5);
      ctx.quadraticCurveTo(0, -22.5, 11, -24.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Original Detailed Sparrow Sprite (Pardal de várias cores!) — inspired by real sparrow anatomy:
  // colored crown cap, white cheek + dark ear spot, black throat bib, streaked wing with white wing bar, conical beak & sleek tail!
  function drawCrewmateSprite(ctx, opts) {
    const colorHex = opts.hex || '#c51111';
    const colorDark = opts.dark || '#7a0838';
    const faceDir = opts.faceDir || 1; // 1 = right, -1 = left
    const moving = !!opts.moving;
    const walkPhase = opts.walkPhase || 0;
    const alive = opts.alive !== false;
    const hatId = opts.hatId || 'none';
    const hasGlock = !!opts.hasGlock;
    const scale = opts.scale || 1;

    const swing = moving ? Math.sin(walkPhase) : 0;
    const legA = swing * 4.8;
    const legB = -swing * 4.8;
    const liftA = moving ? Math.max(0, -swing) * 3.5 : 0;
    const liftB = moving ? Math.max(0, swing) * 3.5 : 0;
    const bodyBob = moving ? Math.abs(Math.sin(walkPhase)) * -2.2 : 0;
    const wingFlap = moving ? Math.sin(walkPhase * 1.4) * 0.16 : (alive ? 0 : Math.sin(performance.now() * 0.008) * 0.25);

    ctx.save();
    ctx.scale(scale * faceDir, scale);
    ctx.translate(0, bodyBob);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const OUTLINE = '#0e1117';

    // 1. Slender pinkish-tan Sparrow legs & toes (only when alive!)
    if (alive) {
      const drawLeg = (lx, ly) => {
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(lx, 11); ctx.lineTo(lx - 1, ly);
        ctx.lineTo(lx + 6, ly + 1.5);
        ctx.moveTo(lx - 1, ly); ctx.lineTo(lx - 5, ly + 1.5);
        ctx.stroke();

        ctx.strokeStyle = '#d49a6a';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(lx, 11); ctx.lineTo(lx - 1, ly);
        ctx.lineTo(lx + 5.5, ly + 1.5);
        ctx.moveTo(lx - 1, ly); ctx.lineTo(lx - 4.5, ly + 1.5);
        ctx.stroke();
      };
      drawLeg(-4 + legB * 0.55, 20.5 - liftB);
      drawLeg(4 + legA * 0.55, 20.5 - liftA);
    }

    // 2. Sleek angled Sparrow tail extending back-downward (just like real sparrow!)
    ctx.save();
    ctx.rotate(moving ? Math.sin(walkPhase) * 0.08 : 0);
    ctx.fillStyle = colorDark;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-11, 3);
    ctx.lineTo(-28, 12);
    ctx.lineTo(-26, 16);
    ctx.lineTo(-9, 11);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Tail feather stripe
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13, 6); ctx.lineTo(-25, 13);
    ctx.stroke();
    ctx.restore();

    // 3. Plump Sparrow Body + Smooth Rounded Head using Path2D!
    const bodyPath = new Path2D();
    if (alive) {
      bodyPath.moveTo(2, -24);
      // Smooth rounded sparrow head & chest
      bodyPath.bezierCurveTo(13, -24, 18, -16, 17, -7);
      bodyPath.bezierCurveTo(17, 4, 12, 14, 1, 15);
      // Soft puffed belly sweeping back into tail base
      bodyPath.bezierCurveTo(-10, 16, -18, 9, -18, -1);
      bodyPath.bezierCurveTo(-18, -12, -10, -24, 2, -24);
      bodyPath.closePath();
    } else {
      const wave = Math.sin(walkPhase * 0.7) * 3;
      bodyPath.moveTo(2, -24);
      bodyPath.bezierCurveTo(13, -24, 18, -16, 17, -5);
      bodyPath.lineTo(15, 12);
      bodyPath.quadraticCurveTo(8, 18 + wave, 1, 13);
      bodyPath.quadraticCurveTo(-5, 19 - wave, -11, 13);
      bodyPath.quadraticCurveTo(-17, 16 + wave, -17, 2);
      bodyPath.bezierCurveTo(-18, -12, -10, -24, 2, -24);
      bodyPath.closePath();
    }

    // Soft light-gray/cream sparrow breast base!
    ctx.fillStyle = '#ddd6ca';
    ctx.fill(bodyPath);

    ctx.save();
    ctx.clip(bodyPath);
    // Soft warm shading along bottom belly
    ctx.fillStyle = '#b8afa2';
    ctx.beginPath();
    ctx.ellipse(-2, 14, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iconic Sparrow Colored Crown Cap (top of head & nape in player's vibrant color!)
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.ellipse(2, -20, 17, 10, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Darker feather shading on crown back
    ctx.fillStyle = colorDark;
    ctx.beginPath();
    ctx.ellipse(-7, -15, 12, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Crisp White Sparrow Cheek Patch!
    ctx.fillStyle = '#f4f2ee';
    ctx.beginPath();
    ctx.ellipse(6.5, -10.5, 8.5, 5.2, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Signature Sparrow Black Ear Spot on the white cheek!
    ctx.fillStyle = '#181a1f';
    ctx.beginPath();
    ctx.ellipse(3.2, -9.8, 3.1, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Signature Sparrow Black Throat Bib under the beak!
    ctx.fillStyle = '#15171c';
    ctx.beginPath();
    ctx.moveTo(13, -10);
    ctx.quadraticCurveTo(18, -5, 14, 0);
    ctx.quadraticCurveTo(10, -3, 10.5, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Crisp outer outline around the sparrow body
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke(bodyPath);

    // 4. Short, Stout Conical Dark Sparrow Beak (exact match to photo!)
    ctx.fillStyle = '#2a2e38';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(15, -15.5);
    ctx.quadraticCurveTo(22, -14, 24.5, -11);
    ctx.quadraticCurveTo(21, -8.5, 15, -9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Subtle beak highlight
    ctx.fillStyle = '#5c6578';
    ctx.beginPath();
    ctx.ellipse(18.5, -13, 2.5, 1, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // 5. Glossy Dark Sparrow Eye with subtle pale eye-ring & crisp white catchlight!
    ctx.fillStyle = '#101319';
    ctx.strokeStyle = '#e8e4dc';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(10.5, -14.2, 3.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(11.4, -15.2, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 6. Layered Streaked Folded Sparrow Wing with Iconic WHITE WING BAR!
    ctx.save();
    ctx.translate(-3, -2);
    ctx.rotate(wingFlap);
    ctx.fillStyle = colorDark;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.quadraticCurveTo(-15, -6, -1, -7);
    ctx.quadraticCurveTo(8, -5, 7, 3);
    ctx.quadraticCurveTo(1, 11, -14, 7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Vibrant colored wing feather streaks
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, 4); ctx.lineTo(3, 0);
    ctx.moveTo(-8, 7); ctx.lineTo(4, 3.5);
    ctx.moveTo(-11, 0.5); ctx.lineTo(1, -2.5);
    ctx.stroke();

    // Iconic Crisp White Sparrow Wing Bar across shoulder!
    ctx.strokeStyle = '#f5f3ef';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, -4.5);
    ctx.lineTo(3, -3.2);
    ctx.stroke();
    ctx.restore();

    // 7. Vector Hat cleanly fitted onto sparrow's crown
    drawVectorHat(ctx, hatId);

    // 8. Crisp Glock 9mm held in front if equipped
    if (hasGlock && alive) {
      ctx.save();
      ctx.fillStyle = '#252b36';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.2;
      roundRect(ctx, 11, 1, 15, 6, 1.5);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12, 6.5);
      ctx.lineTo(16.5, 6.5);
      ctx.lineTo(15, 13.5);
      ctx.lineTo(10.5, 13.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // Helper: Draw an original knocked-out Sparrow surrounded by scattered colorful feathers!
  function drawFallenBirdBody(ctx, color, scale = 1) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Soft dark ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scattered colorful sparrow feathers around the body!
    const feathers = [
      [-22, 6, -0.5, color.hex],
      [21, 8, 0.6, color.hex],
      [-14, 16, 0.3, color.dark],
      [15, -7, -0.4, '#f4f2ee'],
      [-18, -9, 0.8, color.dark]
    ];
    for (const [fx, fy, fa, fc] of feathers) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(fa);
      ctx.fillStyle = fc;
      ctx.strokeStyle = '#0b0e14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Knocked-out sparrow lying on its side!
    ctx.save();
    ctx.translate(0, 3);
    ctx.rotate(-1.32);
    ctx.fillStyle = '#ddd6ca';
    ctx.strokeStyle = '#0b0e14';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Colored crown & wing
    ctx.fillStyle = color.hex;
    ctx.beginPath();
    ctx.ellipse(0, -10, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color.dark;
    ctx.beginPath();
    ctx.ellipse(-4, 2, 8, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Dark conical sparrow beak
    ctx.fillStyle = '#2a2e38';
    ctx.beginPath();
    ctx.moveTo(11, -10); ctx.lineTo(19, -7); ctx.lineTo(11, -4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Cartoon "X" knocked-out eye!
    ctx.strokeStyle = '#0b0e14';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(4, -11); ctx.lineTo(9, -6);
    ctx.moveTo(9, -11); ctx.lineTo(4, -6);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawBodies(ctx, state, floor = 1) {
    for (const b of state.bodies) {
      if (b.reported || (b.floor || 1) !== floor) continue;
      ctx.save();
      ctx.translate(b.x, b.y);
      drawFallenBirdBody(ctx, b.color, 1.0);

      // Victim nameplate
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(`☠️ ${b.victimName}`, 0, -22);
      ctx.fillStyle = '#ffd6da';
      ctx.fillText(`☠️ ${b.victimName}`, 0, -22);
      ctx.restore();
    }
  }

  // Translucent glowing Egg shell animation for Impostor Ovo transformation!
  function drawEggMorphOverlay(ctx, p) {
    if (!p || !p.eggMorph) return;
    const em = p.eggMorph;
    const prog = Math.max(0, Math.min(1, em.elapsed / em.duration));
    ctx.save();
    ctx.translate(0, -4);

    if (prog < 0.74) {
      // Forming & wobbling transparent egg around character!
      const grow = Math.min(1, prog / 0.22);
      const wobble = Math.sin(prog * 38) * 0.09 * (prog > 0.2 ? 1 : 0);
      ctx.scale(grow, grow);
      ctx.rotate(wobble);

      // Authentic smooth egg silhouette (narrower top, rounder base)
      const eggPath = new Path2D();
      eggPath.moveTo(0, -37);
      eggPath.bezierCurveTo(21, -37, 29, -8, 28, 12);
      eggPath.bezierCurveTo(27, 29, 15, 36, 0, 36);
      eggPath.bezierCurveTo(-15, 36, -27, 29, -28, 12);
      eggPath.bezierCurveTo(-29, -8, -21, -37, 0, -37);
      eggPath.closePath();

      // Translucent glass-like egg fill (character visible right through it!)
      const grad = ctx.createRadialGradient(-9, -14, 4, 0, 2, 42);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
      grad.addColorStop(0.55, 'rgba(218, 240, 255, 0.26)');
      grad.addColorStop(1, 'rgba(180, 215, 245, 0.42)');
      ctx.fillStyle = grad;
      ctx.fill(eggPath);

      // Subtle tint of target color inside the transparent shell
      if (em.targetHex) {
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = em.targetHex;
        ctx.fill(eggPath);
        ctx.restore();
      }

      // Crisp glossy highlight on upper-left of transparent egg
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-10, -14, 5.5, 11.5, 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Luminous shell outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 2.8;
      ctx.stroke(eggPath);

      // Cracking lines right before the egg pops open!
      if (prog > 0.48) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-22, -2); ctx.lineTo(-10, 6); ctx.lineTo(-2, -4);
        ctx.lineTo(8, 7); ctx.lineTo(18, -3); ctx.lineTo(25, 4);
        ctx.stroke();
      }
    } else {
      // Eggshell bursting open into translucent floating shards!
      const u = (prog - 0.74) / 0.26;
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + u * 26, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 + 0.3;
        const dist = 16 + u * 34;
        const sx = Math.cos(ang) * dist;
        const sy = Math.sin(ang) * dist;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + u * 2.4);
        ctx.fillStyle = 'rgba(240, 250, 255, 0.65)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, -4); ctx.lineTo(7, -1); ctx.lineTo(1, 6); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawCharacter(ctx, p, state, isGhostView) {
    if (!p.alive && !p.isHuman) return;
    if (p.inVent) return;

    // Invisibility check (Impostor Sombra)
    let alpha = 1;
    if (!p.alive) alpha = 0.52;
    else if (p.invisible && p.abilityActive > 0) {
      alpha = (p.isHuman || (state.me && state.me.team === 'impostor') || state.debug.revealRoles) ? 0.34 : 0.04;
    }
    if (alpha <= 0.05 && !p.isHuman) return;

    // Resolve disguised color cleanly (with matching shadow tone!)
    let displayColor = p.color;
    if (p.disguiseHex) {
      const matched = window.SHIP_DATA.COLORS.find(c => c.hex === p.disguiseHex);
      displayColor = matched || { hex: p.disguiseHex, dark: '#303440' };
    }
    const displayName = p.disguiseName || p.name;
    const faceDir = Math.cos(p.facing) >= 0 ? 1 : -1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);

    // Soft oval ground shadow beneath feet
    if (p.alive) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 18, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shield aura (Médico / Colete)
    if ((p.role.id === 'medico' && p.abilityActive > 0) || p.hasVestActive) {
      ctx.strokeStyle = 'rgba(110, 242, 165, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -1, 30, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Guardian Angel Protective Dome (Escudo Angelical)
    if (p.alive && p.angelShield > 0) {
      const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 232, 125, 0.18)';
      ctx.beginPath();
      ctx.arc(0, -2, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe680';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, -2, 34 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(125, 249, 255, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -2, 39 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ghost role visual aura (Anjo da Guarda halo OR Influencer neon sparkles)
    if (!p.alive && p.ghostRole) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      if (p.ghostRole.id === 'anjo') {
        const bob = Math.sin(performance.now() * 0.005) * 2.5;
        ctx.strokeStyle = '#ffe680';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -37 + bob, 14, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.ghostRole.id === 'influencer') {
        const t = performance.now() * 0.004;
        ctx.strokeStyle = 'rgba(255, 119, 200, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, -2, 31, t, t + Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw the authentic Among Us Crewmate sprite!
    const activeHat = p.disguiseHat || p.hat;
    drawCrewmateSprite(ctx, {
      hex: displayColor.hex,
      dark: displayColor.dark,
      faceDir,
      moving: p.moving,
      walkPhase: p.walkPhase,
      alive: p.alive,
      hatId: activeHat ? activeHat.id : 'none',
      hasGlock: (state.gameMode === 'shooter' && p.alive) || (p.isHuman && state.ownedItems.has('glock') && p.alive),
      scale: 0.96
    });

    // Shooter Mode HP bar above every living player!
    if (state.gameMode === 'shooter' && p.alive) {
      const hpFrac = Math.max(0, Math.min(1, (p.hp || 0) / (p.maxHp || 100)));
      const bw = 42, bh = 6, by = (activeHat && activeHat.id !== 'none') ? -59 : -47;
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(-bw / 2 - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = hpFrac > 0.5 ? '#50ef39' : (hpFrac > 0.25 ? '#ffd166' : '#ff4d5a');
      ctx.fillRect(-bw / 2, by, bw * hpFrac, bh);
    }

    // Translucent Egg morph animation overlay (Impostor Ovo)!
    if (p.eggMorph) drawEggMorphOverlay(ctx, p);

    // Stun badge
    const topY = (p.hat && p.hat.id !== 'none') ? -46 : -34;
    if (p.stunTimer > 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText('💫 ATORDOADO', 0, topY - 15);
      ctx.fillText('💫 ATORDOADO', 0, topY - 15);
    }

    // Crisp Nameplate (never overlaps hat!)
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const isAllyImp = state.me && state.me.team === 'impostor' && p.team === 'impostor';
    const reveal = state.debug.revealRoles || isAllyImp;
    ctx.fillStyle = reveal && p.team === 'impostor' ? '#ff5c6c' : '#ffffff';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.lineWidth = 3.5;
    const tag = state.debug.revealRoles ? `${displayName} [${p.role.name}]` : displayName;
    ctx.strokeText(tag, 0, topY);
    ctx.fillText(tag, 0, topY);

    // Floating Influencer Symbol Bubble above living crewmate!
    if (p.alive && p.activeSymbol) {
      const sym = p.activeSymbol;
      const bob = Math.sin(performance.now() * 0.008) * 4;
      const fade = Math.min(1, sym.life * 1.4);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(0, topY - 38 + bob);
      // Glowing circular bubble
      ctx.fillStyle = 'rgba(16, 12, 30, 0.92)';
      ctx.strokeStyle = sym.color || '#ff77c8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Emoji
      ctx.font = '19px Segoe UI Emoji, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym.emoji, 0, 1);
      // Tiny label pill below emoji
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2.8;
      ctx.strokeText(sym.label, 0, 28);
      ctx.fillStyle = sym.color || '#fff';
      ctx.fillText(sym.label, 0, 28);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawTracers(ctx, state) {
    for (const tr of state.tracers) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 102, ${tr.life * 4})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLightingMask(ctx, state, viewW, viewH, camX, camY) {
    const me = state.me;
    if (!me || !me.alive || state.debug.fullLight || state.gameMode === 'shooter') return;

    const lightsOut = state.sabotage && state.sabotage.type === 'lights';
    let radius = 430;
    if (me.team === 'impostor') radius = 520;
    else {
      if (lightsOut) radius = 195;
      if (state.ownedItems.has('lantern')) radius *= 1.25;
      if (me.role.id === 'guarda' && me.abilityActive > 0) radius *= 1.45;
    }

    const px = me.x - camX;
    const py = me.y - camY;

    const grad = ctx.createRadialGradient(px, py, radius * 0.45, px, py, radius);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.72, lightsOut && me.team === 'crew' ? 'rgba(3, 7, 15, 0.82)' : 'rgba(4, 10, 20, 0.45)');
    grad.addColorStop(1, lightsOut && me.team === 'crew' ? 'rgba(2, 5, 12, 0.96)' : 'rgba(4, 10, 20, 0.78)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function renderMain(canvas, state, time) {
    const ctx = canvas.getContext('2d');
    const viewW = canvas.width;
    const viewH = canvas.height;
    const me = state.me;

    // Smooth camera follow
    const targetCamX = me ? me.x - viewW / 2 : 2400;
    const targetCamY = me ? me.y - viewH / 2 : 1200;
    state.camX += (targetCamX - state.camX) * 0.16;
    state.camY += (targetCamY - state.camY) * 0.16;

    const curFloor = (me && me.floor) ? me.floor : 1;
    const MAP = getActiveMap();
    if (MAP.MAP_ID === 'mansion') drawMansionGrounds(ctx, state.camX, state.camY, viewW, viewH, time);
    else drawOcean(ctx, state.camX, state.camY, viewW, viewH, time);

    ctx.save();
    ctx.translate(-state.camX, -state.camY);

    drawShipHull(ctx, time, curFloor);
    drawInteractiveStations(ctx, state, time, curFloor);
    drawFootprints(ctx, state, curFloor);
    drawBodies(ctx, state, curFloor);

    // Draw characters on SAME floor sorted by Y
    const sorted = state.players.filter(p => (p.floor || 1) === curFloor).sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      drawCharacter(ctx, p, state, !me.alive);
    }

    drawTracers(ctx, state);

    // Shooter Mode flying bullets with glowing trail!
    if (state.gameMode === 'shooter' && state.bullets && state.bullets.length) {
      for (const b of state.bullets) {
        if ((b.floor || 1) !== curFloor) continue;
        ctx.save();
        ctx.strokeStyle = b.color || '#ffe066';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Standalone Influencer Ghost Symbols floating on current floor
    for (const sym of (state.ghostSymbols || [])) {
      if ((sym.floor || 1) !== curFloor) continue;
      const bob = Math.sin(time * 6) * 5;
      const fade = Math.min(1, sym.life * 1.4);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(sym.x, sym.y + bob);
      ctx.fillStyle = 'rgba(16, 12, 30, 0.92)';
      ctx.strokeStyle = sym.color || '#ff77c8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '22px Segoe UI Emoji, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym.emoji, 0, 1);
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(sym.label, 0, 32);
      ctx.fillStyle = sym.color || '#fff';
      ctx.fillText(sym.label, 0, 32);
      ctx.restore();
    }

    // Floating feedback labels
    for (const ft of state.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life);
      ctx.font = 'bold 14px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color || '#ffe08a';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    drawLightingMask(ctx, state, viewW, viewH, state.camX, state.camY);

    // Red sabotage screen edge pulse + SINGLE DIRECTIONAL SABOTAGE ARROW!
    if (state.sabotage) {
      if (state.sabotage.type === 'boiler' || state.sabotage.type === 'hull') {
        const a = 0.08 + Math.abs(Math.sin(time * 4)) * 0.15;
        ctx.fillStyle = `rgba(220, 20, 35, ${a})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }
      drawSabotageArrows(ctx, state, viewW, viewH, time);
    }

    // Single clickable directional arrow on canvas when inside a ventilation duct!
    drawVentArrow(ctx, state, viewW, viewH, time);
  }

  // Single clickable glowing arrow on screen when inside a Vent (click arrow -> jump to next vent!)
  function drawVentArrow(ctx, state, viewW, viewH, time) {
    const me = state.me;
    if (!me || !me.inVent) {
      state.ventArrowHit = null;
      return;
    }
    const map = getActiveMap();
    const vents = map.VENTS;
    const curIdx = vents.findIndex(v => v.id === me.currentVentId);
    if (curIdx < 0 || vents.length < 2) {
      state.ventArrowHit = null;
      return;
    }
    const curVent = vents[curIdx];
    const nextVent = vents[(curIdx + 1) % vents.length];

    const vx = curVent.x - state.camX;
    const vy = curVent.y - state.camY;
    const changesFloor = (nextVent.floor || 1) !== (curVent.floor || 1);
    const ang = changesFloor
      ? ((nextVent.floor || 1) > (curVent.floor || 1) ? -Math.PI / 2 : Math.PI / 2)
      : Math.atan2(nextVent.y - curVent.y, nextVent.x - curVent.x);

    const ax = Math.max(76, Math.min(viewW - 76, vx + Math.cos(ang) * 96));
    const ay = Math.max(96, Math.min(viewH - 96, vy + Math.sin(ang) * 96));
    const pulse = 1 + Math.sin(time * 7) * 0.1;

    state.ventArrowHit = { x: ax, y: ay, r: 46, targetVent: nextVent };

    ctx.save();
    ctx.translate(ax, ay);

    // Clickable glowing circular button
    ctx.fillStyle = 'rgba(130, 74, 240, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(24, 16, 46, 0.92)';
    ctx.strokeStyle = '#c89eff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp white/purple arrow pointing to destination
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-7, -11);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Small hint badge below arrow
    const lbl = changesFloor ? `Ir (${nextVent.floor}º Andar)` : 'Clique p/ ir';
    ctx.font = 'bold 11.5px Segoe UI, sans-serif';
    const tw = ctx.measureText(lbl).width;
    ctx.fillStyle = 'rgba(12, 10, 24, 0.9)';
    ctx.strokeStyle = '#c89eff';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -tw / 2 - 7, 30, tw + 14, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#efe5ff';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, 0, 44);

    ctx.restore();
  }

  // Pulsing directional arrows pointing to active Sabotage (or to Elevator if sabotage is on another floor!)
  function drawSabotageArrows(ctx, state, viewW, viewH, time) {
    const me = state.me;
    const sab = state.sabotage;
    if (!me || !sab) return;
    const map = getActiveMap();
    const myFloor = me.floor || 1;
    const unfixed = sab.points.filter(p => !p.fixed);
    if (!unfixed.length) return;

    const px = me.x - state.camX;
    const py = me.y - state.camY;
    const pulse = 1 + Math.sin(time * 8) * 0.14;
    const isUrgent = sab.type === 'boiler' || sab.type === 'hull';
    const arrowColor = isUrgent ? '#ff3b4e' : '#ffba38';
    const glowColor = isUrgent ? 'rgba(255, 59, 78, 0.55)' : 'rgba(255, 186, 56, 0.5)';

    // Pick ONLY ONE closest target so there is strictly ONE sabotage arrow on screen!
    let bestTarget = null;
    let bestDist = Infinity;

    for (const pt of unfixed) {
      const ptFloor = pt.floor || 1;
      if (ptFloor === myFloor) {
        const dPx = Math.hypot(pt.x - me.x, pt.y - me.y);
        if (dPx > 125 && dPx < bestDist) {
          bestDist = dPx;
          bestTarget = {
            wx: pt.x, wy: pt.y,
            label: `⚠️ ${pt.label} · ${Math.round(dPx / 40)}m`
          };
        }
      }
    }

    if (!bestTarget) {
      const otherFloorPt = unfixed.find(p => (p.floor || 1) !== myFloor);
      if (otherFloorPt) {
        const elev = map.ELEVATORS[myFloor];
        if (elev) {
          const dPx = Math.hypot(elev.x - me.x, elev.y - me.y);
          bestTarget = {
            wx: elev.x, wy: elev.y,
            label: `🛗 ELEVADOR → ${otherFloorPt.floor || 1}º ANDAR (${Math.round(dPx / 40)}m)`
          };
        }
      }
    }

    const targets = bestTarget ? [bestTarget] : [];

    targets.forEach((tg, idx) => {
      const ang = Math.atan2(tg.wy - me.y, tg.wx - me.x);
      const orbitR = 136 + idx * 24;
      const ax = Math.max(70, Math.min(viewW - 70, px + Math.cos(ang) * orbitR));
      const ay = Math.max(95, Math.min(viewH - 95, py + Math.sin(ang) * orbitR));

      ctx.save();
      ctx.translate(ax, ay);

      // Pulsing halo
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rotated chunky Among Us-style chevron arrow!
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = arrowColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-10, -14);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Crisp room/floor pill label right below the arrow
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      const tw = ctx.measureText(tg.label).width;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
      ctx.strokeStyle = arrowColor;
      ctx.lineWidth = 1.8;
      roundRect(ctx, -tw / 2 - 8, 22, tw + 16, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(tg.label, 0, 37);

      ctx.restore();
    });
  }

  function renderBlueprint(canvas, state, fullMode, overrideFloor = null) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const map = getActiveMap();
    const isMansion = map.MAP_ID === 'mansion';
    const sx = w / map.WORLD_W;
    const sy = h / map.WORLD_H;
    const me = state.me;
    const floor = overrideFloor || (me ? (me.floor || 1) : 1);

    ctx.fillStyle = isMansion ? '#0c0f17' : '#061529';
    ctx.fillRect(0, 0, w, h);

    const commsDown = state.sabotage && state.sabotage.type === 'comms' && !state.debug.fullLight;
    if (commsDown && !fullMode) {
      ctx.fillStyle = '#ff6b78';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('📡 SINAL INTERROMPIDO', w / 2, h / 2);
      return;
    }

    // Hull or Mansion silhouette
    ctx.fillStyle = isMansion ? '#1c202c' : '#152942';
    ctx.strokeStyle = floor > 1 && !isMansion ? 'rgba(212, 166, 74, 0.35)' : '#d4a64a';
    ctx.lineWidth = fullMode ? 2.5 : 1.2;
    if (isMansion) {
      roundRect(ctx, 9 * map.TILE * sx, 9 * map.TILE * sy, 111 * map.TILE * sx, 46 * map.TILE * sy, 8);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(6.5 * map.TILE * sx, 13 * map.TILE * sy);
      ctx.lineTo(106 * map.TILE * sx, 6.5 * map.TILE * sy);
      ctx.lineTo(130.5 * map.TILE * sx, 32.5 * map.TILE * sy);
      ctx.lineTo(106 * map.TILE * sx, 58.5 * map.TILE * sy);
      ctx.lineTo(6.5 * map.TILE * sx, 52 * map.TILE * sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Rooms on viewed floor
    const rooms = map.getRoomsByFloor(floor);
    for (const r of rooms) {
      ctx.fillStyle = (r.id === 'jantar' || r.id === 'f2_hall_elev')
        ? 'rgba(212, 166, 74, 0.36)'
        : (floor === 2 ? 'rgba(46, 196, 182, 0.32)' : 'rgba(62, 112, 166, 0.35)');
      ctx.strokeStyle = 'rgba(180, 215, 248, 0.4)';
      ctx.lineWidth = 1;
      ctx.fillRect(r.x * map.TILE * sx, r.y * map.TILE * sy, r.w * map.TILE * sx, r.h * map.TILE * sy);
      ctx.strokeRect(r.x * map.TILE * sx, r.y * map.TILE * sy, r.w * map.TILE * sx, r.h * map.TILE * sy);
    }

    // Elevator marker on blueprint
    const elev = map.ELEVATORS[floor];
    if (elev) {
      ctx.fillStyle = '#ffe08a';
      ctx.strokeStyle = '#07111f';
      ctx.lineWidth = 1.5;
      ctx.fillRect(elev.x * sx - (fullMode ? 8 : 4), elev.y * sy - (fullMode ? 8 : 4), fullMode ? 16 : 8, fullMode ? 16 : 8);
      ctx.strokeRect(elev.x * sx - (fullMode ? 8 : 4), elev.y * sy - (fullMode ? 8 : 4), fullMode ? 16 : 8, fullMode ? 16 : 8);
      if (fullMode) {
        ctx.fillStyle = '#ffe08a';
        ctx.font = 'bold 10px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🛗 ELEVADOR', elev.x * sx, elev.y * sy - 11);
      }
    }

    // Linked Ventilation Ducts (tubos ligados uns aos outros!)
    const showVents = me && (me.team === 'impostor' || me.role.id === 'engenheiro' || state.ownedItems.has('radar') || state.debug.showNodes);
    if (showVents) {
      ctx.save();
      ctx.strokeStyle = 'rgba(183, 141, 255, 0.85)';
      ctx.lineWidth = fullMode ? 2.6 : 1.3;
      ctx.setLineDash(fullMode ? [6, 4] : [3, 2]);
      for (const v of map.VENTS) {
        if ((v.floor || 1) !== floor) continue;
        for (const tid of (v.links || [])) {
          const t = map.VENTS.find(x => x.id === tid);
          if (!t || (t.floor || 1) !== floor || v.id > t.id) continue;
          ctx.beginPath();
          ctx.moveTo(v.x * sx, v.y * sy);
          ctx.lineTo(t.x * sx, t.y * sy);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      for (const v of map.VENTS) {
        if ((v.floor || 1) !== floor) continue;
        const vertical = (v.links || []).some(tid => {
          const o = map.VENTS.find(x => x.id === tid);
          return o && (o.floor || 1) !== floor;
        });
        ctx.fillStyle = vertical ? '#2ec4b6' : '#b78dff';
        ctx.fillRect(v.x * sx - (fullMode ? 4.5 : 2.8), v.y * sy - (fullMode ? 4.5 : 2.8), fullMode ? 9 : 5.6, fullMode ? 9 : 5.6);
      }
      ctx.restore();
    }

    // Tasks on viewed floor
    if (!commsDown) {
      for (const t of state.myTasks) {
        if (t.done || (t.floor || 1) !== floor) continue;
        ctx.fillStyle = '#f4cd74';
        ctx.beginPath();
        ctx.arc(t.x * sx, t.y * sy, fullMode ? 6 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sabotage targets on viewed floor
    if (state.sabotage) {
      for (const pt of state.sabotage.points) {
        if (pt.fixed || (pt.floor || 1) !== floor) continue;
        ctx.fillStyle = '#ff3b4e';
        ctx.beginPath();
        ctx.arc(pt.x * sx, pt.y * sy, fullMode ? 8 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Vigia Sonar OR Debug reveals players/bodies on viewed floor
    const sonarOn = (me && me.role.id === 'vigia' && me.abilityActive > 0) || state.debug.revealRoles;
    if (sonarOn) {
      for (const p of state.players) {
        if (!p.alive || p.isHuman || (p.floor || 1) !== floor) continue;
        ctx.fillStyle = state.debug.revealRoles && p.team === 'impostor' ? '#ff4d5a' : '#79b8ff';
        ctx.beginPath();
        ctx.arc(p.x * sx, p.y * sy, fullMode ? 5 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const b of state.bodies) {
        if (b.reported || (b.floor || 1) !== floor) continue;
        ctx.fillStyle = '#ff3b4e';
        ctx.fillRect(b.x * sx - 4, b.y * sy - 4, 8, 8);
      }
    }

    // Player dot (if on viewed floor)
    if (me && (me.floor || 1) === floor) {
      ctx.fillStyle = '#6ef2a5';
      ctx.strokeStyle = '#061529';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(me.x * sx, me.y * sy, fullMode ? 7 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Floor indicator pill in corner of minimap
    ctx.fillStyle = 'rgba(6, 15, 28, 0.82)';
    ctx.fillRect(4, 4, fullMode ? 195 : 86, fullMode ? 24 : 16);
    ctx.fillStyle = floor > 1 ? '#6ef2a5' : '#f4cd74';
    ctx.font = fullMode ? 'bold 13px Segoe UI' : 'bold 10px Segoe UI';
    ctx.textAlign = 'left';
    const totalF = map.FLOORS_COUNT || 2;
    ctx.fillText(fullMode ? `${floor}º ANDAR (DE ${totalF})` : `${floor}º/${totalF} ANDAR`, 8, fullMode ? 20 : 15);
  }

  function renderSecurityCam(canvas, state, camIdx, time) {
    const map = getActiveMap();
    const cam = map.CAMERAS[camIdx] || map.CAMERAS[0];
    const camFloor = cam.floor || 1;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const savedX = state.camX, savedY = state.camY;
    const cx = cam.x - w / 2, cy = cam.y - h / 2;

    if (map.MAP_ID === 'mansion') drawMansionGrounds(ctx, cx, cy, w, h, time);
    else drawOcean(ctx, cx, cy, w, h, time);
    ctx.save();
    ctx.translate(-cx, -cy);
    drawShipHull(ctx, time, camFloor);
    drawBodies(ctx, state, camFloor);
    for (const p of state.players) {
      if ((p.floor || 1) === camFloor) drawCharacter(ctx, p, state, false);
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(20, 70, 55, 0.14)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

    state.camX = savedX;
    state.camY = savedY;
  }

  // ==================== NORMAL-SPEED ANIMATED ELEVATOR RIDE ====================
  function renderElevatorRide(canvas, state, time) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const elev = state.elevatorRide;
    if (!elev) return;

    // Smooth ease-in-out progress (0..1 over ~3.4 seconds — steady normal pace!)
    const raw = Math.max(0, Math.min(1, elev.elapsed / elev.duration));
    // First 12% doors close, middle 76% smooth normal ride, final 12% doors open!
    const moveT = raw < 0.12 ? 0 : (raw > 0.88 ? 1 : (raw - 0.12) / 0.76);
    const eased = moveT < 0.5 ? 2 * moveT * moveT : 1 - Math.pow(-2 * moveT + 2, 2) / 2;
    const goingUp = elev.toFloor > elev.fromFloor;
    const travelPx = eased * 720;
    const scrollY = goingUp ? travelPx : (720 - travelPx);

    // Dark shaft backdrop
    ctx.fillStyle = '#07111f';
    ctx.fillRect(0, 0, w, h);

    const shaftW = 360;
    const sx = (w - shaftW) / 2;

    // Steel shaft interior with passing deck girders & glowing portholes scrolling at normal speed!
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, 0, shaftW, h);
    ctx.clip();

    ctx.fillStyle = '#0e1d30';
    ctx.fillRect(sx, 0, shaftW, h);

    // Passing structural beams & deck plates
    for (let gy = -240; gy < h + 900; gy += 110) {
      const py = ((gy + scrollY) % (h + 220)) - 110;
      ctx.fillStyle = '#1b2c42';
      ctx.fillRect(sx, py, shaftW, 18);
      ctx.fillStyle = '#2d4460';
      ctx.fillRect(sx, py + 18, shaftW, 4);
      // Glowing shaft wall sconce light
      ctx.fillStyle = 'rgba(244, 205, 116, 0.32)';
      ctx.beginPath(); ctx.arc(sx + 26, py + 55, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + shaftW - 26, py + 55, 8, 0, Math.PI * 2); ctx.fill();
    }

    // Moving steel elevator cables
    ctx.strokeStyle = '#6c7c91';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 6]);
    ctx.lineDashOffset = goingUp ? -scrollY : scrollY;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 48, 0); ctx.lineTo(w / 2 - 48, h / 2 - 110);
    ctx.moveTo(w / 2 + 48, 0); ctx.lineTo(w / 2 + 48, h / 2 - 110);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Brass rails bordering the shaft
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 6;
    ctx.strokeRect(sx, -4, shaftW, h + 8);

    // Ornate SS Virado Elevator Cabin in center!
    const cab = elev.cab || { w: 540, h: 340, minX: 46, maxX: 494, minY: 138, maxY: 300 };
    const cabW = cab.w, cabH = cab.h;
    const cx = (w - cabW) / 2;
    const cy = (h - cabH) / 2 + 12 + Math.sin(time * 7) * (moveT > 0 && moveT < 1 ? 1.2 : 0);

    // Spacious Cabin interior (fits 6-10 players walking freely!)
    ctx.fillStyle = '#381e17';
    ctx.strokeStyle = '#f4cd74';
    ctx.lineWidth = 6;
    roundRect(ctx, cx, cy, cabW, cabH, 18);
    ctx.fill(); ctx.stroke();

    // Back panoramic window inside cabin
    ctx.fillStyle = '#09223f';
    roundRect(ctx, cx + 32, cy + 20, cabW - 64, 90, 10);
    ctx.fill();
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Stars/shaft lights moving outside panoramic glass window
    ctx.fillStyle = 'rgba(200, 235, 255, 0.6)';
    for (let i = 0; i < 12; i++) {
      const starX = cx + 50 + i * 38;
      const starY = cy + 32 + ((i * 29 + scrollY * 0.18) % 66);
      ctx.beginPath(); ctx.arc(starX, starY, 2, 0, Math.PI * 2); ctx.fill();
    }

    // Spacious walkable crimson velvet floor inside cabin
    ctx.fillStyle = '#681c28';
    roundRect(ctx, cx + 10, cy + 116, cabW - 20, cabH - 126, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 205, 116, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle carpet runner & capacity badge
    ctx.fillStyle = 'rgba(244, 205, 116, 0.08)';
    roundRect(ctx, cx + 28, cy + 132, cabW - 56, cabH - 158, 8);
    ctx.fill();
    const passCount = (elev.passengers || []).filter(p => p.alive).length;
    ctx.fillStyle = 'rgba(244, 205, 116, 0.55)';
    ctx.font = 'bold 11px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(`ELEVADOR PANORÂMICO · ${passCount} PASSAGEIROS A BORDO (ANDAR LIVRE · Q ELIMINAR · R REPORTAR)`, cx + cabW / 2, cy + cabH - 14);

    // Draw knocked-out bird bodies inside the moving elevator!
    ctx.save();
    ctx.translate(cx, cy);
    for (const b of (state.bodies || [])) {
      if (b.reported || !b.inElevator) continue;
      ctx.save();
      ctx.translate(b.ex, b.ey);
      drawFallenBirdBody(ctx, b.color, 1.0);
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 3;
      ctx.strokeText(`☠️ ${b.victimName}`, 0, -22);
      ctx.fillStyle = '#ffd6da';
      ctx.fillText(`☠️ ${b.victimName}`, 0, -22);
      ctx.restore();
    }

    // Draw ALL passengers walking inside the elevator sorted by Y!
    const passengers = (elev.passengers || []).slice().sort((a, b) => (a.ey || 0) - (b.ey || 0));
    const me = state.me;
    for (const p of passengers) {
      if (!p.alive && !p.isHuman) continue;
      const faceDir = Math.cos(p.facing || 0) >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(p.ex, p.ey);
      ctx.globalAlpha = p.alive ? 1 : 0.55;
      if (p.alive) {
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        ctx.beginPath(); ctx.ellipse(0, 22, 18, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Guardian Angel shield inside elevator
      if (p.alive && p.angelShield > 0) {
        ctx.strokeStyle = '#ffe680';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -2, 33, 0, Math.PI * 2); ctx.stroke();
      }
      const elevHat = p.disguiseHat || p.hat;
      drawCrewmateSprite(ctx, {
        hex: p.disguiseHex || p.color.hex,
        dark: p.color.dark,
        faceDir,
        moving: p.moving,
        walkPhase: p.walkPhase || 0,
        alive: p.alive,
        hatId: elevHat ? elevHat.id : 'none',
        hasGlock: p.isHuman && state.ownedItems.has('glock') && p.alive,
        scale: 0.96
      });
      if (p.eggMorph) drawEggMorphOverlay(ctx, p);
      const topY = (p.hat && p.hat.id !== 'none') ? -46 : -34;
      ctx.font = 'bold 12.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.lineWidth = 3.5;
      const isAllyImp = me && me.team === 'impostor' && p.team === 'impostor';
      ctx.fillStyle = (isAllyImp || state.debug.revealRoles) && p.team === 'impostor' ? '#ff5c6c' : (p.isHuman ? '#6ef2a5' : '#ffffff');
      const nm = p.disguiseName || p.name;
      ctx.strokeText(nm, 0, topY);
      ctx.fillText(nm, 0, topY);
      // Influencer symbol above passenger inside elevator
      if (p.alive && p.activeSymbol) {
        ctx.font = '20px Segoe UI Emoji, Segoe UI, sans-serif';
        ctx.fillText(p.activeSymbol.emoji, 0, topY - 22);
      }
      ctx.restore();
    }

    // Floating texts inside cabin
    for (const ft of (state.floatTexts || [])) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life);
      ctx.font = 'bold 14px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color || '#ffe08a';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
    ctx.restore();

    // Subtle brass side door frames (never block view of passengers!)
    let doorClosed = 1;
    if (raw < 0.08) doorClosed = raw / 0.08;
    else if (raw > 0.92) doorClosed = 1 - (raw - 0.92) / 0.08;
    const edgeW = 14 * doorClosed;
    if (edgeW > 1) {
      ctx.fillStyle = 'rgba(184, 138, 53, 0.35)';
      ctx.strokeStyle = '#e5b857';
      ctx.lineWidth = 2;
      ctx.fillRect(cx + 8, cy + 8, edgeW, cabH - 16);
      ctx.strokeRect(cx + 8, cy + 8, edgeW, cabH - 16);
      ctx.fillRect(cx + cabW - 8 - edgeW, cy + 8, edgeW, cabH - 16);
      ctx.strokeRect(cx + cabW - 8 - edgeW, cy + 8, edgeW, cabH - 16);
    }

    // Classic semicircular brass floor dial above cabin (supports 2 floors on SS Virado OR 5 floors on A Mansão!)
    const map = getActiveMap();
    const totalF = map.FLOORS_COUNT || 2;
    const dialX = w / 2, dialY = cy - 26;
    const dialR = totalF > 2 ? 78 : 54;
    ctx.fillStyle = '#111d2e';
    ctx.strokeStyle = '#f4cd74';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(dialX, dialY, dialR, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Smooth current floor position (e.g., 1.0 -> 5.0 over 7 seconds!)
    const curFloorFloat = elev.fromFloor + (elev.toFloor - elev.fromFloor) * eased;
    const curFloorRound = Math.round(curFloorFloat);

    ctx.font = 'bold 13px Segoe UI';
    ctx.textAlign = 'center';
    for (let f = 1; f <= totalF; f++) {
      const frac = totalF === 1 ? 0.5 : (f - 1) / (totalF - 1);
      const a = Math.PI + 0.22 + frac * (Math.PI - 0.44);
      const lx = dialX + Math.cos(a) * (dialR - 17);
      const ly = dialY - 2 + Math.sin(a) * (dialR - 17);
      ctx.fillStyle = f === curFloorRound ? '#6ef2a5' : '#f4cd74';
      ctx.fillText(`${f}º`, lx, ly + 4);
    }

    // Moving brass needle sweeping smoothly across floors!
    const needleFrac = totalF === 1 ? 0.5 : (curFloorFloat - 1) / (totalF - 1);
    const angle = Math.PI + 0.22 + needleFrac * (Math.PI - 0.44);
    ctx.strokeStyle = '#ff4d5a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY - 4);
    ctx.lineTo(dialX + Math.cos(angle) * (dialR - 26), dialY - 4 + Math.sin(angle) * (dialR - 26));
    ctx.stroke();
    ctx.fillStyle = '#f4cd74';
    ctx.beginPath(); ctx.arc(dialX, dialY - 4, 6, 0, Math.PI * 2); ctx.fill();

    // Caption below cabin
    ctx.fillStyle = '#eef3fa';
    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const remSec = Math.max(0, elev.duration - elev.elapsed).toFixed(1);
    const statusLabel = raw > 0.88
      ? `🔔 Chegou ao ${elev.toFloor}º Andar!`
      : (goingUp
          ? `▲ Subindo: ${curFloorRound}º → ${elev.toFloor}º Andar (${remSec}s)...`
          : `▼ Descendo: ${curFloorRound}º → ${elev.toFloor}º Andar (${remSec}s)...`);
    ctx.fillText(statusLabel, w / 2, cy + cabH + 44);

    // Progress bar
    const barW = 280;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, w / 2 - barW / 2, cy + cabH + 62, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#f4cd74';
    roundRect(ctx, w / 2 - barW / 2, cy + cabH + 62, barW * eased, 10, 5);
    ctx.fill();
  }

  // Waiting Room (Cabine de Embarque pré-partida) renderer
  function renderWaitingRoom(canvas, state, time) {
    const ctx = canvas.getContext('2d');
    const viewW = canvas.width;
    const viewH = canvas.height;
    const RW = 860, RH = 500;
    const ox = (viewW - RW) / 2;
    const oy = (viewH - RH) / 2;

    // Animated starry ocean outside cabin
    drawOcean(ctx, time * 18, 0, viewW, viewH, time);

    ctx.save();
    ctx.translate(ox, oy);

    // Outer cabin hull frame
    ctx.fillStyle = '#142235';
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 7;
    roundRect(ctx, -12, -12, RW + 24, RH + 24, 28);
    ctx.fill();
    ctx.stroke();

    // Warm teak wood floor
    ctx.fillStyle = '#5c3f28';
    roundRect(ctx, 0, 0, RW, RH, 20);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#47301d';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < RH; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(RW, y); ctx.stroke();
    }

    // Top cabin bulkhead wall with ocean portholes!
    ctx.fillStyle = '#1b2c44';
    ctx.fillRect(0, 0, RW, 92);
    ctx.fillStyle = '#d4a64a';
    ctx.fillRect(0, 88, RW, 5);
    for (let px = 140; px <= RW - 140; px += 145) {
      ctx.fillStyle = '#071b33';
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(px, 44, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(130, 210, 255, 0.22)';
      ctx.beginPath(); ctx.arc(px - 6, 38, 10, 0, Math.PI * 2); ctx.fill();
    }

    // Royal carpet in center of boarding lounge
    ctx.fillStyle = '#1c3559';
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 4;
    roundRect(ctx, 130, 145, RW - 260, RH - 220, 18);
    ctx.fill();
    ctx.stroke();

    // Floor crest text
    const activeMap = getActiveMap();
    ctx.fillStyle = 'rgba(244, 205, 116, 0.28)';
    ctx.font = '900 24px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      activeMap.MAP_ID === 'mansion' ? 'A CASA (2 ANDARES) — SAGUÃO DE ESPERA' : 'SS VIRADO — CABINE DE EMBARQUE',
      RW / 2, RH / 2 + 12
    );
    ctx.font = '700 14px Segoe UI, sans-serif';
    ctx.fillText('AGUARDANDO INÍCIO DA PARTIDA...', RW / 2, RH / 2 + 36);

    // Interactive Wardrobe Kiosk (Left)
    const drawKiosk = (kx, ky, label, color, icon) => {
      ctx.fillStyle = '#0e1d30';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      roundRect(ctx, kx - 52, ky - 24, 104, 48, 10);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${icon} ${label}`, kx, ky + 4);
      ctx.fillStyle = color;
      ctx.font = 'bold 10px Segoe UI';
      ctx.fillText('[E] ABRIR', kx, ky + 19);
    };
    drawKiosk(165, 118, 'Guarda-roupa', '#6ef2a5', '🧥');
    drawKiosk(RW - 165, 118, 'Loja', '#f4cd74', '🛒');

    // Decorative luggage / benches on left & right walls
    ctx.fillStyle = '#6e232e';
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 24, 195, 34, 130, 8); ctx.fill(); ctx.stroke();
    roundRect(ctx, RW - 58, 195, 34, 130, 8); ctx.fill(); ctx.stroke();

    ctx.restore();

    // Draw waiting players sorted by Y!
    const list = (state.waitingPlayers || []).slice().sort((a, b) => a.y - b.y);
    for (const p of list) {
      const faceDir = Math.cos(p.facing) >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath(); ctx.ellipse(0, 22, 18, 7.5, 0, 0, Math.PI * 2); ctx.fill();

      drawCrewmateSprite(ctx, {
        hex: p.color.hex,
        dark: p.color.dark,
        faceDir,
        moving: p.moving,
        walkPhase: p.walkPhase,
        alive: true,
        hatId: p.hat ? p.hat.id : 'none',
        hasGlock: p.isHuman && state.ownedItems.has('glock'),
        scale: 1.0
      });

      // Nameplate
      const topY = (p.hat && p.hat.id !== 'none') ? -46 : -34;
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.lineWidth = 3.5;
      const nm = p.isHuman ? `${p.name} (Você)` : p.name;
      ctx.strokeText(nm, 0, topY);
      ctx.fillStyle = p.isHuman ? '#6ef2a5' : '#ffffff';
      ctx.fillText(nm, 0, topY);
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== CLASSIC AMONG US SPACE TITLE SCREEN ====================
  const hash01 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const TITLE_STARS = Array.from({ length: 85 }, (_, i) => ({
    x: hash01(i * 1.7 + 1),
    y: hash01(i * 3.1 + 19),
    r: 0.9 + hash01(i * 5.3) * 1.9,
    spd: 0.004 + hash01(i * 7.7) * 0.012
  }));

  const TITLE_FLOATERS = [
    { hex: '#38fedc', dark: '#24a8be', x: 0.19, y: 0.28, vx: 0.016, vy: 0.004, rot: 2.35, vrot: 0.22, scale: 1.85 },
    { hex: '#ef7d0d', dark: '#b33e15', x: 0.25, y: 0.24, vx: 0.018, vy: 0.005, rot: 2.95, vrot: -0.18, scale: 1.95 },
    { hex: '#c51111', dark: '#7a0838', x: 0.16, y: 0.72, vx: 0.014, vy: -0.003, rot: 2.15, vrot: 0.28, scale: 1.45 },
    { hex: '#3f474e', dark: '#1e1f26', x: 0.27, y: 0.60, vx: 0.011, vy: 0.002, rot: -1.1, vrot: -0.32, scale: 0.78 },
    { hex: '#132ed1', dark: '#09158e', x: 0.35, y: 0.73, vx: 0.013, vy: -0.004, rot: -2.2, vrot: 0.25, scale: 1.05 },
    { hex: '#71491e', dark: '#5e2615', x: 0.64, y: 0.56, vx: 0.015, vy: 0.003, rot: 0.75, vrot: -0.24, scale: 1.12 },
    { hex: '#117f2d', dark: '#0a4d2e', x: 0.84, y: 0.34, vx: 0.012, vy: 0.004, rot: 1.4, vrot: 0.20, scale: 0.92 }
  ];

  function renderTitleSpace(canvas, time) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    // Mysterious starry twilight sky backdrop (100% original Suspeite de Alguém look!)
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#070b18');
    sky.addColorStop(0.55, '#101b36');
    sky.addColorStop(1, '#1c2847');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Glowing golden moon in upper-right sky
    const moonX = w * 0.84, moonY = h * 0.2;
    const mg = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 110);
    mg.addColorStop(0, 'rgba(255, 240, 185, 0.45)');
    mg.addColorStop(1, 'rgba(255, 240, 185, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(moonX, moonY, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(moonX, moonY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e172e';
    ctx.beginPath(); ctx.arc(moonX + 12, moonY - 7, 30, 0, Math.PI * 2); ctx.fill();

    // Twinkling stars
    ctx.fillStyle = '#ffffff';
    for (const s of TITLE_STARS) {
      const sx = ((s.x + time * s.spd * 0.35) % 1) * w;
      const sy = s.y * h * 0.85;
      ctx.globalAlpha = 0.45 + Math.sin(time * 2 + s.x * 20) * 0.4;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Colorful birds gliding smoothly across the mysterious night sky!
    for (const f of TITLE_FLOATERS) {
      const fx = (((f.x + time * f.vx * 1.4) % 1.24) - 0.12) * w;
      const fy = (f.y * h) + Math.sin(time * 2.2 + f.x * 12) * 18;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(Math.sin(time * 2 + f.x * 8) * 0.08);
      drawCrewmateSprite(ctx, {
        hex: f.hex,
        dark: f.dark,
        faceDir: 1,
        moving: true,
        walkPhase: time * 7 + f.x * 10,
        alive: true,
        hatId: 'none',
        scale: f.scale * 0.9
      });
      ctx.restore();
    }
  }

  // ==================== 5 CINEMATIC AMONG US DEATH ANIMATIONS ====================
  const DEATH_ANIM_NAMES = [
    '1/5 · Língua Alienígena',
    '2/5 · Tiro de Pistola',
    '3/5 · Golpe Duplo de Faca',
    '4/5 · Raio Laser do Visor',
    '5/5 · Golpe Mortal'
  ];

  function renderDeathCutscene(canvas, anim, progress) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const t = Math.max(0, Math.min(1, progress)); // 0..1 over ~2.7s
    const k = anim.killer;
    const v = anim.victim;
    const kind = anim.kind % 5;

    // Screen shake right at impact!
    const impactWindow = (t > 0.42 && t < 0.72) ? (1 - (t - 0.42) / 0.3) : 0;
    const shakeX = impactWindow ? (Math.random() - 0.5) * 18 * impactWindow : 0;
    const shakeY = impactWindow ? (Math.random() - 0.5) * 14 * impactWindow : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Dramatic dark-crimson cinematic Among Us kill background!
    const bg = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.65);
    bg.addColorStop(0, t > 0.44 && t < 0.54 ? '#7a0e1b' : '#29070d');
    bg.addColorStop(1, '#070204');
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // Classic red diagonal speed/spotlight band behind the characters
    ctx.fillStyle = 'rgba(210, 24, 42, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.24);
    ctx.lineTo(w, h * 0.14);
    ctx.lineTo(w, h * 0.86);
    ctx.lineTo(0, h * 0.76);
    ctx.closePath();
    ctx.fill();

    // Floor shadow line
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, h * 0.74, w, h * 0.3);

    const floorY = h * 0.68;
    const killerBaseX = w * 0.30;
    const victimBaseX = w * 0.68;

    // Helper to draw fallen knocked-out bird with scattered feathers
    const drawFallenVictim = (vx, vy, scale = 1.9) => {
      ctx.save();
      ctx.translate(vx, vy);
      drawFallenBirdBody(ctx, v.color, scale);
      ctx.restore();
    };

    if (kind === 0) {
      // ===== ANIMATION 1: LÍNGUA ALIENÍGENA (Classic Among Us Tongue Piercer!) =====
      const openAmt = t < 0.25 ? 0 : Math.min(1, (t - 0.25) / 0.16);
      const tongueAmt = t < 0.36 ? 0 : (t < 0.55 ? (t - 0.36) / 0.19 : Math.max(0, 1 - (t - 0.72) / 0.18));
      const hit = t >= 0.48;

      // Victim on right (reels back on hit, then falls!)
      if (t < 0.76) {
        ctx.save();
        const knock = hit ? Math.min(48, (t - 0.48) * 210) : 0;
        ctx.translate(victimBaseX + knock, floorY - 40);
        ctx.rotate(hit ? Math.min(0.45, (t - 0.48) * 2.2) : 0);
        drawCrewmateSprite(ctx, { hex: v.color.hex, dark: v.color.dark, faceDir: -1, hatId: v.hat.id, scale: 2.35 });
        // Shattered visor crack on hit!
        if (hit) {
          ctx.strokeStyle = '#ff2a3c';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-36, -26); ctx.lineTo(-12, -16); ctx.lineTo(-28, -4);
          ctx.moveTo(-18, -32); ctx.lineTo(-12, -16); ctx.lineTo(4, -22);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        drawFallenVictim(victimBaseX + 46, floorY - 12, 2.1);
      }

      // Killer on left
      ctx.save();
      ctx.translate(killerBaseX, floorY - 40);
      drawCrewmateSprite(ctx, { hex: k.color.hex, dark: k.color.dark, faceDir: 1, hatId: k.hat.id, scale: 2.4 });
      // Jagged fanged alien mouth opening across torso!
      if (openAmt > 0.05) {
        ctx.fillStyle = '#2a0409';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(26, 2, 22 * openAmt, 30 * openAmt, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // Sharp white teeth!
        ctx.fillStyle = '#ffffff';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(14 + i * 7, -18 * openAmt);
          ctx.lineTo(18 + i * 7, -6 * openAmt);
          ctx.lineTo(22 + i * 7, -18 * openAmt);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(14 + i * 7, 22 * openAmt);
          ctx.lineTo(18 + i * 7, 10 * openAmt);
          ctx.lineTo(22 + i * 7, 22 * openAmt);
          ctx.fill();
        }
      }
      ctx.restore();

      // Long spiky crimson alien tongue shooting straight across!
      if (tongueAmt > 0.02) {
        const tx0 = killerBaseX + 34;
        const tx1 = tx0 + (victimBaseX - tx0 + 28) * Math.min(1, tongueAmt);
        const ty = floorY - 56;
        ctx.save();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx0, ty + 16); ctx.quadraticCurveTo((tx0 + tx1) / 2, ty - 18, tx1, ty); ctx.stroke();
        ctx.strokeStyle = '#e62e4d';
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(tx0, ty + 16); ctx.quadraticCurveTo((tx0 + tx1) / 2, ty - 18, tx1, ty); ctx.stroke();
        // Sharp pointed tip
        ctx.fillStyle = '#ff5978';
        ctx.beginPath();
        ctx.moveTo(tx1 + 18, ty - 4); ctx.lineTo(tx1 - 6, ty - 11); ctx.lineTo(tx1 - 6, ty + 10);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (kind === 1) {
      // ===== ANIMATION 2: TIRO DE PISTOLA (Classic Among Us Pistol Shot!) =====
      const aim = t >= 0.22;
      const fired = t >= 0.46;
      const knock = fired ? Math.min(110, (t - 0.46) * 280) : 0;

      // Victim blasted backward
      ctx.save();
      ctx.translate(victimBaseX + knock, floorY - 40 + (fired ? Math.min(34, (t - 0.46) * 90) : 0));
      ctx.rotate(fired ? Math.min(1.42, (t - 0.46) * 3.8) : 0);
      drawCrewmateSprite(ctx, { hex: v.color.hex, dark: v.color.dark, faceDir: -1, hatId: v.hat.id, scale: 2.35 });
      ctx.restore();

      // Killer holding pistol
      ctx.save();
      const recoil = (t > 0.46 && t < 0.6) ? -14 * (1 - (t - 0.46) / 0.14) : 0;
      ctx.translate(killerBaseX + recoil, floorY - 40);
      drawCrewmateSprite(ctx, { hex: k.color.hex, dark: k.color.dark, faceDir: 1, hatId: k.hat.id, scale: 2.4 });
      if (aim) {
        ctx.fillStyle = '#252b36';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3.5;
        roundRect(ctx, 32, -16, 46, 15, 3); ctx.fill(); ctx.stroke();
        ctx.fillRect(36, -2, 14, 22); ctx.strokeRect(36, -2, 14, 22);
      }
      ctx.restore();

      // Blazing golden muzzle flash + tracer!
      if (t >= 0.45 && t <= 0.62) {
        const flashAlpha = 1 - (t - 0.45) / 0.17;
        ctx.save();
        ctx.globalAlpha = flashAlpha;
        ctx.strokeStyle = '#ffe566';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(killerBaseX + 80, floorY - 48);
        ctx.lineTo(victimBaseX + knock, floorY - 48);
        ctx.stroke();
        ctx.fillStyle = '#fff5ad';
        ctx.beginPath(); ctx.arc(killerBaseX + 84, floorY - 48, 28 * flashAlpha, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (kind === 2) {
      // ===== ANIMATION 3: GOLPE DUPLO DE FACA (Double Knife Slash!) =====
      const dash = t < 0.25 ? 0 : Math.min(1, (t - 0.25) / 0.18);
      const kx = killerBaseX + dash * (victimBaseX - killerBaseX - 95);
      const sliced = t >= 0.56;

      if (!sliced) {
        ctx.save();
        ctx.translate(victimBaseX, floorY - 40);
        drawCrewmateSprite(ctx, { hex: v.color.hex, dark: v.color.dark, faceDir: -1, hatId: v.hat.id, scale: 2.35 });
        ctx.restore();
      } else {
        drawFallenVictim(victimBaseX + 14, floorY - 12, 2.2);
      }

      // Killer lunging with gleaming knife
      ctx.save();
      ctx.translate(kx, floorY - 40);
      drawCrewmateSprite(ctx, { hex: k.color.hex, dark: k.color.dark, faceDir: 1, hatId: k.hat.id, moving: dash < 1 && dash > 0, walkPhase: t * 25, scale: 2.4 });
      const knifeAng = t < 0.42 ? -0.7 : (t < 0.56 ? 0.9 : -0.3);
      ctx.save();
      ctx.translate(40, -10);
      ctx.rotate(knifeAng);
      ctx.fillStyle = '#dce6f2';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(44, -12); ctx.quadraticCurveTo(38, 6, 0, 6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a2518';
      ctx.fillRect(-16, -5, 16, 10); ctx.strokeRect(-16, -5, 16, 10);
      ctx.restore();
      ctx.restore();

      // Dramatic X-shaped glowing knife slash arcs!
      if (t >= 0.40 && t <= 0.72) {
        const a = 1 - Math.abs(t - 0.52) / 0.2;
        ctx.save();
        ctx.globalAlpha = Math.max(0, a);
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = '#ff2a40';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(victimBaseX - 65, floorY - 115); ctx.lineTo(victimBaseX + 75, floorY + 15);
        if (t >= 0.48) {
          ctx.moveTo(victimBaseX + 70, floorY - 110); ctx.lineTo(victimBaseX - 65, floorY + 18);
        }
        ctx.stroke();
        ctx.restore();
      }
    } else if (kind === 3) {
      // ===== ANIMATION 4: RAIO LASER DO VISOR (Visor Laser Beam!) =====
      const charging = t > 0.12 && t < 0.44;
      const beaming = t >= 0.44 && t < 0.80;
      const fried = t >= 0.74;

      if (!fried) {
        ctx.save();
        const vib = beaming ? (Math.random() - 0.5) * 14 : 0;
        ctx.translate(victimBaseX + vib, floorY - 40);
        drawCrewmateSprite(ctx, { hex: v.color.hex, dark: v.color.dark, faceDir: -1, hatId: v.hat.id, scale: 2.35 });
        ctx.restore();
      } else {
        drawFallenVictim(victimBaseX + 10, floorY - 12, 2.15);
      }

      ctx.save();
      ctx.translate(killerBaseX, floorY - 40);
      drawCrewmateSprite(ctx, { hex: k.color.hex, dark: k.color.dark, faceDir: 1, hatId: k.hat.id, scale: 2.4 });
      ctx.restore();

      const eyeX = killerBaseX + 34, eyeY = floorY - 68;
      if (charging) {
        const r = 8 + Math.sin(t * 45) * 6 + (t - 0.12) * 55;
        ctx.save();
        ctx.strokeStyle = '#ff3b4e';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(eyeX, eyeY, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(eyeX, eyeY, 10, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (beaming) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 35, 55, 0.75)';
        ctx.lineWidth = 34 + Math.sin(t * 70) * 6;
        ctx.beginPath(); ctx.moveTo(eyeX, eyeY); ctx.lineTo(w + 20, eyeY + 8); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(eyeX, eyeY); ctx.lineTo(w + 20, eyeY + 8); ctx.stroke();
        // Sparks bursting off victim!
        ctx.fillStyle = '#ffe566';
        for (let i = 0; i < 10; i++) {
          const ang = (i * 0.63 + t * 14);
          const dist = 25 + ((t * 220 + i * 23) % 75);
          ctx.beginPath(); ctx.arc(victimBaseX + Math.cos(ang) * dist, eyeY + Math.sin(ang) * dist, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    } else {
      // ===== ANIMATION 5: GOLPE MORTAL (Teleport Behind & Knockout Slam!) =====
      const teleported = t >= 0.28;
      const slammed = t >= 0.50;

      // Speed lines!
      if (t >= 0.25 && t <= 0.68) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 12; i++) {
          const ly = (i * 31 + t * 300) % h;
          ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
        }
      }

      // Victim slammed flat onto floor
      ctx.save();
      const vRot = slammed ? Math.min(1.57, (t - 0.50) * 9) : 0;
      const vY = slammed ? floorY - 40 + Math.min(48, (t - 0.50) * 260) : floorY - 40;
      ctx.translate(victimBaseX, vY);
      ctx.rotate(vRot);
      drawCrewmateSprite(ctx, { hex: v.color.hex, dark: v.color.dark, faceDir: -1, hatId: v.hat.id, scale: 2.35 });
      ctx.restore();

      // Killer flashes right behind victim and slams down!
      const kx = !teleported ? killerBaseX : (victimBaseX + 78);
      const ky = !teleported ? floorY - 40 : (slammed ? floorY - 40 : floorY - 95);
      ctx.save();
      ctx.translate(kx, ky);
      drawCrewmateSprite(ctx, { hex: k.color.hex, dark: k.color.dark, faceDir: teleported ? -1 : 1, hatId: k.hat.id, scale: 2.4 });
      ctx.restore();

      // Concentric shockwave impact ring on floor!
      if (slammed && t < 0.85) {
        const p = (t - 0.50) / 0.35;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = '#ff5c6c';
        ctx.lineWidth = 7 * (1 - p);
        ctx.beginPath(); ctx.ellipse(victimBaseX, floorY + 8, 30 + p * 170, 12 + p * 50, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // Impact crimson flash vignette
    if (t > 0.44 && t < 0.56) {
      ctx.fillStyle = `rgba(255, 45, 65, ${(1 - Math.abs(t - 0.50) / 0.06) * 0.32})`;
      ctx.fillRect(-20, -20, w + 40, h + 40);
    }

    ctx.restore();
  }

  // ==================== AUTHENTIC AMONG US ROLE REVEAL (IMPOSTOR / TRIPULANTE 15-PLAYER V) ====================
  function renderRoleReveal(canvas, state) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const me = state.me;
    if (!me) return;
    const isImp = me.team === 'impostor';

    // Pure pitch-black background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    // Signature horizontal radial spotlight band behind characters!
    const glow = ctx.createRadialGradient(w / 2, h * 0.62, 30, w / 2, h * 0.62, w * 0.48);
    if (isImp) {
      glow.addColorStop(0, 'rgba(205, 18, 28, 0.56)');
      glow.addColorStop(0.55, 'rgba(130, 8, 16, 0.25)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      glow.addColorStop(0, 'rgba(85, 220, 245, 0.44)');
      glow.addColorStop(0.55, 'rgba(32, 115, 150, 0.22)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = glow;
    ctx.fillRect(0, h * 0.26, w, h * 0.68);

    // Big iconic title at top!
    ctx.textAlign = 'center';
    ctx.font = '900 74px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillStyle = isImp ? '#ff1e27' : '#7cf4ff';
    ctx.shadowColor = isImp ? 'rgba(255, 20, 30, 0.55)' : 'rgba(124, 244, 255, 0.5)';
    ctx.shadowBlur = 18;
    ctx.fillText(isImp ? 'IMPOSTOR' : 'TRIPULANTE', w / 2, 86);
    ctx.shadowBlur = 0;

    if (!isImp) {
      // "Há 3 Impostores entre nós" (exact style of "There are 3 Impostors among us"!)
      const impCount = state.players.filter(p => p.team === 'impostor').length;
      const p1 = 'Há ';
      const p2 = `${impCount} Impostor${impCount > 1 ? 'es' : ''}`;
      const p3 = ' entre nós';
      ctx.font = '700 24px "Trebuchet MS", "Segoe UI", sans-serif';
      const w1 = ctx.measureText(p1).width;
      const w2 = ctx.measureText(p2).width;
      const w3 = ctx.measureText(p3).width;
      const startX = w / 2 - (w1 + w2 + w3) / 2;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p1, startX, 130);
      ctx.fillStyle = '#ff2936';
      ctx.fillText(p2, startX + w1, 130);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p3, startX + w1 + w2, 130);

      // Iconic 15-player V-FORMATION (back-to-front so YOU stand big & centered in front!)
      const others = state.players.filter(p => !p.isHuman);
      const slots = [];
      // Build 7 pairs (left & right wings from back rank 7 down to front rank 1)
      for (let rank = 7; rank >= 1; rank--) {
        const leftP = others[(rank - 1) * 2];
        const rightP = others[(rank - 1) * 2 + 1];
        const xOff = rank * 56;
        const yPos = 296 - rank * 8;
        const sc = 2.35 - rank * 0.16;
        const dim = Math.max(0.28, 1 - rank * 0.095);
        if (leftP) slots.push({ p: leftP, x: w / 2 - xOff, y: yPos, scale: sc, dim, face: 1 });
        if (rightP) slots.push({ p: rightP, x: w / 2 + xOff, y: yPos, scale: sc, dim, face: -1 });
      }
      // Finally YOU right in the dead center front!
      slots.push({ p: me, x: w / 2, y: 306, scale: 2.55, dim: 1, face: 1 });

      for (const s of slots) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = s.dim;
        drawCrewmateSprite(ctx, {
          hex: s.p.color.hex,
          dark: s.p.color.dark,
          faceDir: s.face,
          moving: false,
          alive: true,
          hatId: s.p.hat ? s.p.hat.id : 'none',
          scale: s.scale
        });
        ctx.restore();
      }
    } else {
      // IMPOSTOR reveal: YOU + fellow impostors side by side with names underneath!
      const imps = [me, ...state.players.filter(p => p.team === 'impostor' && !p.isHuman)];
      const spacing = 148;
      const baseX = w / 2 - ((imps.length - 1) * spacing) / 2;
      imps.forEach((imp, idx) => {
        const ix = baseX + idx * spacing;
        const iy = idx === 0 ? 295 : 284;
        const sc = idx === 0 ? 2.6 : 2.25;
        ctx.save();
        ctx.translate(ix, iy);
        drawCrewmateSprite(ctx, {
          hex: imp.color.hex,
          dark: imp.color.dark,
          faceDir: idx === 0 ? 1 : (ix < w / 2 ? 1 : -1),
          moving: false,
          alive: true,
          hatId: imp.hat ? imp.hat.id : 'none',
          scale: sc
        });
        ctx.font = 'bold 16px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        ctx.strokeText(imp.name, 0, 74);
        ctx.fillText(imp.name, 0, 74);
        ctx.restore();
      });
    }

    // Subtle dark gradient fade at bottom edge for dramatic cinema finish
    const fade = ctx.createLinearGradient(0, h - 75, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, h - 75, w, 75);
  }

  return { renderMain, renderBlueprint, renderSecurityCam, drawCrewmateSprite, renderWaitingRoom, renderElevatorRide, renderTitleSpace, renderDeathCutscene, DEATH_ANIM_NAMES, renderRoleReveal };
})();
