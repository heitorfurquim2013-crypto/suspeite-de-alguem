window.SHOOTER_3D = (function () {
  const FOV = Math.PI / 2.38;

  function castRay(MAP, floor, ox, oy, angle) {
    const T = MAP.TILE;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let mapX = Math.floor(ox / T);
    let mapY = Math.floor(oy / T);

    const deltaDistX = Math.abs(dx) < 1e-6 ? 1e30 : Math.abs(1 / dx);
    const deltaDistY = Math.abs(dy) < 1e-6 ? 1e30 : Math.abs(1 / dy);

    let stepX, stepY, sideDistX, sideDistY;
    if (dx < 0) {
      stepX = -1;
      sideDistX = (ox / T - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - ox / T) * deltaDistX;
    }
    if (dy < 0) {
      stepY = -1;
      sideDistY = (oy / T - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - oy / T) * deltaDistY;
    }

    let hit = false;
    let side = 0;
    let steps = 0;
    while (!hit && steps++ < 52) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      if (!MAP.isWalkableTile(mapX, mapY, floor)) hit = true;
    }

    const rawDistTiles = side === 0 ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY);
    const dist = Math.max(0.08, rawDistTiles) * T;
    let wallX = side === 0 ? (oy / T + rawDistTiles * dy) : (ox / T + rawDistTiles * dx);
    wallX -= Math.floor(wallX);
    return { dist, side, wallX, mapX, mapY };
  }

  // ===== TRUE FPS-PERSPECTIVE REALISTIC GLOCK 19 (CS:GO / VALORANT STYLE) =====
  function drawRealisticGlockFPS(ctx, recoil, muzzle, suitHex) {
    const slideBack = recoil * 28; // Top steel slide blows back toward player on shot!

    // Muzzle flash directly ahead of the barrel tip
    if (muzzle > 0) {
      ctx.save();
      ctx.translate(-34, -172);
      const mg = ctx.createRadialGradient(0, 0, 3, 0, 0, 54);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.35, '#ffe066');
      mg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Polymer Lower Frame & Ergonomic Grip (receding forward in 3D perspective!)
    ctx.fillStyle = '#1b1f27';
    ctx.strokeStyle = '#090b0f';
    ctx.lineWidth = 3;
    // Polymer grip going down into bottom-right hand
    ctx.beginPath();
    ctx.moveTo(2, -48);
    ctx.lineTo(44, -42);
    ctx.lineTo(68, 96);
    ctx.lineTo(14, 96);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Subtle stippled grip texture
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let gy = -24; gy <= 46; gy += 11) {
      ctx.fillRect(14 + gy * 0.22, gy, 24, 4);
    }

    // Polymer dust cover / lower frame extending toward muzzle
    ctx.fillStyle = '#202530';
    ctx.beginPath();
    ctx.moveTo(-42, -138); // front left bottom
    ctx.lineTo(-16, -138); // front right bottom
    ctx.lineTo(38, -50);   // rear right bottom
    ctx.lineTo(-4, -50);   // rear left bottom
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 2. Machined Steel Upper Slide (true 1-point perspective pointing forward!)
    ctx.save();
    ctx.translate(slideBack * 0.35, slideBack * 0.9);

    // Left visible vertical side of steel slide
    const sideGrad = ctx.createLinearGradient(-46, -162, 10, -68);
    sideGrad.addColorStop(0, '#3a4252');
    sideGrad.addColorStop(1, '#1f242e');
    ctx.fillStyle = sideGrad;
    ctx.strokeStyle = '#090b0f';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-44, -158); // front top-left
    ctx.lineTo(-44, -140); // front bottom-left
    ctx.lineTo(-4, -52);   // rear bottom-left
    ctx.lineTo(-4, -92);   // rear top-left
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Rear slide serrations on left side face (crisp angled grooves)
    ctx.strokeStyle = '#11141a';
    ctx.lineWidth = 2;
    for (let s = 0; s < 5; s++) {
      const t = 0.65 + s * 0.06;
      const xTop = -44 + (-4 - -44) * t;
      const yTop = -158 + (-92 - -158) * t;
      ctx.beginPath();
      ctx.moveTo(xTop, yTop + 4);
      ctx.lineTo(xTop, yTop + 26);
      ctx.stroke();
    }

    // Top flat machined face of slide (trapezoid receding smoothly!)
    const topGrad = ctx.createLinearGradient(-44, -160, 44, -84);
    topGrad.addColorStop(0, '#5a657a');
    topGrad.addColorStop(0.5, '#3d4657');
    topGrad.addColorStop(1, '#2b3240');
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.moveTo(-44, -158); // front top-left
    ctx.lineTo(-16, -158); // front top-right
    ctx.lineTo(44, -92);   // rear top-right
    ctx.lineTo(-4, -92);   // rear top-left
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Steel Barrel Hood / Ejection Port on top-right of slide
    ctx.fillStyle = '#9aa8bd';
    ctx.beginPath();
    ctx.moveTo(-22, -138);
    ctx.lineTo(-4, -138);
    ctx.lineTo(12, -118);
    ctx.lineTo(-8, -118);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Rear Slide Backplate (facing the player!)
    ctx.fillStyle = '#242a36';
    ctx.beginPath();
    ctx.moveTo(-4, -92);
    ctx.lineTo(44, -92);
    ctx.lineTo(42, -52);
    ctx.lineTo(-4, -52);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Subtle Glock backplate recess
    ctx.fillStyle = '#141820';
    ctx.fillRect(10, -82, 20, 22);

    // Front Sight Post (bright white dot at muzzle!)
    ctx.fillStyle = '#12161e';
    ctx.fillRect(-33, -165, 6, 8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-30, -162, 2.2, 0, Math.PI * 2); ctx.fill();

    // Iconic Glock Rear Iron Sight (with U-notch & two glowing green tritium dots!)
    ctx.fillStyle = '#10141c';
    ctx.strokeStyle = '#07090d';
    ctx.lineWidth = 2;
    ctx.fillRect(0, -104, 14, 12); ctx.strokeRect(0, -104, 14, 12);
    ctx.fillRect(26, -104, 14, 12); ctx.strokeRect(26, -104, 14, 12);
    ctx.fillStyle = '#50ef39';
    ctx.beginPath(); ctx.arc(7, -98, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(33, -98, 2.6, 0, Math.PI * 2); ctx.fill();

    // Ejecting golden brass shell casing on shot!
    if (recoil > 0.025) {
      const ep = 1 - recoil / 0.12;
      ctx.save();
      ctx.translate(18 + ep * 70, -125 - Math.sin(ep * Math.PI) * 38);
      ctx.rotate(ep * 6);
      ctx.fillStyle = '#f4c430';
      ctx.strokeStyle = '#6b4d08';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-6, -2.5, 12, 5);
      ctx.strokeRect(-6, -2.5, 12, 5);
      ctx.restore();
    }
    ctx.restore();

    // 3. Tactical Gloved Hands gripping cleanly at the bottom of the handle (no floating oval!)
    ctx.fillStyle = '#181c24';
    ctx.strokeStyle = '#07090d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(12, 24, 56, 48, 16);
    ctx.fill(); ctx.stroke();
    // Suit cuff stripe matching player's color
    ctx.fillStyle = suitHex || '#132ed1';
    ctx.beginPath();
    ctx.roundRect(22, 62, 52, 34, 10);
    ctx.fill(); ctx.stroke();
  }

  function drawWeaponViewmodel(ctx, w, h, state, time) {
    const me = state.me;
    if (!me || !me.alive) return;
    const wep = state.equippedWeapon || window.SHIP_DATA.WEAPONS[0];
    const recoil = Math.max(0, state.recoilTimer || 0);
    const muzzle = Math.max(0, state.muzzleTimer || 0);
    const reload = Math.max(0, state.reloadTimer || 0);

    const kickY = recoil * 34;
    const reloadDrop = reload > 0 ? Math.sin(Math.min(1, reload / (wep.reloadTime || 1.2)) * Math.PI) * 115 : 0;

    const baseX = w * 0.62;
    const baseY = h * 0.87 + kickY + reloadDrop;

    ctx.save();
    ctx.translate(baseX, baseY);

    if (wep.id === 'pistol') {
      drawRealisticGlockFPS(ctx, recoil, muzzle, me.color.hex);
      ctx.restore();
      return;
    }

    // Muzzle flash for other weapons
    if (muzzle > 0) {
      ctx.save();
      ctx.translate(-86, -142);
      const mg = ctx.createRadialGradient(0, 0, 4, 0, 0, 56);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.35, wep.id === 'minigun' ? '#38fedc' : '#ffe066');
      mg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#090c12';
    ctx.lineWidth = 3.5;

    if (wep.id === 'shotgun') {
      ctx.fillStyle = '#5c361d';
      ctx.beginPath();
      ctx.moveTo(-10, -35); ctx.lineTo(44, -18); ctx.lineTo(86, 110); ctx.lineTo(22, 110); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b323d';
      ctx.beginPath();
      ctx.moveTo(-125, -148); ctx.lineTo(-92, -158); ctx.lineTo(28, -44); ctx.lineTo(-10, -28); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7c4827';
      ctx.beginPath();
      ctx.moveTo(-76, -98); ctx.lineTo(-42, -108); ctx.lineTo(-8, -70); ctx.lineTo(-42, -58); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (wep.id === 'smg') {
      ctx.fillStyle = '#252d3b';
      ctx.beginPath();
      ctx.moveTo(-98, -124); ctx.lineTo(22, -64); ctx.lineTo(8, -14); ctx.lineTo(-104, -76); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38fedc';
      ctx.fillRect(-62, -96, 46, 7);
      ctx.fillStyle = '#141820';
      ctx.beginPath();
      ctx.moveTo(-48, -56); ctx.lineTo(-24, -44); ctx.lineTo(-44, 48); ctx.lineTo(-68, 38); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (wep.id === 'ak47') {
      ctx.fillStyle = '#8b4f24';
      ctx.beginPath();
      ctx.moveTo(-86, -118); ctx.lineTo(-24, -84); ctx.lineTo(-34, -56); ctx.lineTo(-96, -92); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#272c35';
      ctx.beginPath();
      ctx.moveTo(-132, -152); ctx.lineTo(30, -56); ctx.lineTo(14, -18); ctx.lineTo(-140, -122); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a35e28';
      ctx.beginPath();
      ctx.moveTo(-48, -54); ctx.lineTo(-22, -40); ctx.quadraticCurveTo(-24, 18, -56, 56); ctx.lineTo(-78, 42); ctx.quadraticCurveTo(-50, 10, -48, -54);
      ctx.fill(); ctx.stroke();
    } else if (wep.id === 'sniper') {
      ctx.fillStyle = '#224f35';
      ctx.beginPath();
      ctx.moveTo(-146, -158); ctx.lineTo(44, -52); ctx.lineTo(28, -12); ctx.lineTo(-152, -128); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#141820';
      ctx.beginPath();
      ctx.moveTo(-88, -156); ctx.lineTo(-12, -112); ctx.lineTo(-20, -90); ctx.lineTo(-96, -134); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5ecbff';
      ctx.beginPath(); ctx.ellipse(-16, -101, 10, 12, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#202836';
      ctx.beginPath();
      ctx.moveTo(-138, -156); ctx.lineTo(36, -62); ctx.lineTo(16, 4); ctx.lineTo(-154, -96); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#38fedc';
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(-134, -132 + i * 16);
        ctx.lineTo(-24, -72 + i * 16);
        ctx.stroke();
      }
      ctx.fillStyle = '#38fedc';
      ctx.beginPath(); ctx.arc(-44, -64, 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ===== ZERO-DIZZINESS 3D EXTRUDED ARENA CAMERA (THIRD-PERSON 3D BATTLEFIELD!) =====
  function renderThirdPerson3D(canvas, state, time) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const me = state.me;
    const MAP = window.ACTIVE_MAP;
    if (!me || !MAP) return;

    // Smooth camera centered on player (NO spinning horizon = 0% dizziness!)
    const targetCamX = me.x - w / 2;
    const targetCamY = me.y - h / 2;
    state.camX += (targetCamX - state.camX) * 0.14;
    state.camY += (targetCamY - state.camY) * 0.14;

    const T = MAP.TILE;
    // Outdoor grass & dirt terrain backdrop
    ctx.fillStyle = '#475738';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-state.camX, -state.camY);

    // Subtle battlefield terrain grid & dirt patches
    const c0 = Math.max(0, Math.floor(state.camX / T) - 1);
    const c1 = Math.min(MAP.COLS - 1, Math.ceil((state.camX + w) / T) + 1);
    const r0 = Math.max(0, Math.floor(state.camY / T) - 1);
    const r1 = Math.min(MAP.ROWS - 1, Math.ceil((state.camY + h) / T) + 2);

    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        if (MAP.isWalkableTile(gx, gy, 1)) {
          const dirt = ((gx * 7 + gy * 13) % 11) < 3;
          ctx.fillStyle = dirt ? '#5d533c' : (((gx + gy) % 2 === 0) ? '#4b5c3b' : '#455536');
          ctx.fillRect(gx * T, gy * T, T + 0.5, T + 0.5);
        }
      }
    }

    // Collect 3D extruded cover blocks + characters and depth-sort by Y for true 3D occlusion!
    const drawList = [];
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        if (!MAP.isWalkableTile(gx, gy, 1)) {
          const wt = MAP.getWallType ? MAP.getWallType(gx, gy) : 2;
          drawList.push({ kind: 'block', gx, gy, wt, sortY: (gy + 1) * T });
        }
      }
    }
    for (const p of state.players) {
      if (!p.alive) continue;
      drawList.push({ kind: 'player', p, sortY: p.y + 18 });
    }
    drawList.sort((a, b) => a.sortY - b.sortY);

    // Render 3D Extruded Battlefield Objects & Fighters!
    for (const item of drawList) {
      if (item.kind === 'block') {
        const x = item.gx * T, y = item.gy * T, wt = item.wt;
        let h3d = 24, topCol = '#7c8591', frontCol = '#535b66', trimCol = null;
        if (wt === 4) { // Sandbags
          h3d = 14; topCol = '#d6ba82'; frontCol = '#a68b56';
        } else if (wt === 3) { // Olive Ammo Crates
          h3d = 20; topCol = '#6b8248'; frontCol = '#4a5c30'; trimCol = '#d4b44a';
        } else if (wt === 5) { // Red Steel Shipping Containers
          h3d = 34; topCol = '#b84039'; frontCol = '#7d2621'; trimCol = '#521714';
        } else if (wt === 2) { // Concrete Bunkers
          h3d = 30; topCol = '#9aa1a8'; frontCol = '#686e75'; trimCol = '#e6be3a';
        } else { // Outer Perimeter Wall
          h3d = 36; topCol = '#525a66'; frontCol = '#313740';
        }
        // Soft 3D ground drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(x + 6, y + 6, T, T);
        // 3D Front Vertical Face
        ctx.fillStyle = frontCol;
        ctx.fillRect(x, y + T - h3d, T + 0.5, h3d);
        // 3D Elevated Roof Face
        ctx.fillStyle = topCol;
        ctx.fillRect(x, y - h3d, T + 0.5, T);
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y - h3d, T, T);
        if (trimCol) {
          ctx.fillStyle = trimCol;
          ctx.fillRect(x + 4, y + T - h3d + 4, T - 8, 4);
        }
      } else {
        const p = item.p;
        const faceDir = Math.cos(p.facing) >= 0 ? 1 : -1;
        ctx.save();
        ctx.translate(p.x, p.y);
        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath(); ctx.ellipse(0, 22, 18, 7.5, 0, 0, Math.PI * 2); ctx.fill();

        window.SHIP_RENDERER.drawCrewmateSprite(ctx, {
          hex: p.hitFlash > 0 ? '#ffffff' : p.color.hex,
          dark: p.hitFlash > 0 ? '#ff6b78' : p.color.dark,
          faceDir,
          moving: p.moving,
          walkPhase: p.walkPhase || 0,
          alive: true,
          hatId: p.hat ? p.hat.id : 'none',
          hasGlock: false,
          scale: 0.98
        });

        // Draw realistic oriented Weapon in character's hands (AK-47 rifle vs Glock pistol!)
        const isPrimaryRifle = p.isHuman && state.equippedWeapon && state.equippedWeapon.id !== 'pistol';
        ctx.save();
        ctx.rotate(p.facing);
        if (isPrimaryRifle) {
          // AK-47 / Long Rifle silhouette with wooden stock & handguard!
          ctx.fillStyle = '#7c431d';
          ctx.strokeStyle = '#07090d';
          ctx.lineWidth = 2;
          ctx.fillRect(6, -3.5, 11, 7); ctx.strokeRect(6, -3.5, 11, 7);
          ctx.fillStyle = '#202630';
          ctx.fillRect(15, -3.5, 22, 6); ctx.strokeRect(15, -3.5, 22, 6);
          ctx.fillStyle = '#a35e28';
          ctx.fillRect(21, -3, 7, 5);
        } else {
          // Glock 9mm pistol
          ctx.fillStyle = '#202630';
          ctx.strokeStyle = '#07090d';
          ctx.lineWidth = 2;
          ctx.fillRect(10, -4, 19, 7);
          ctx.strokeRect(10, -4, 19, 7);
          ctx.fillStyle = '#546075';
          ctx.fillRect(12, -3.5, 14, 3);
        }
        ctx.restore();

        // Crisp HP bar & Nameplate
        const hpFrac = Math.max(0, Math.min(1, (p.hp || 0) / (p.maxHp || 100)));
        const topY = (p.hat && p.hat.id !== 'none') ? -46 : -34;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(-21, topY - 14, 42, 6);
        ctx.fillStyle = hpFrac > 0.5 ? '#50ef39' : (hpFrac > 0.25 ? '#ffd166' : '#ff4d5a');
        ctx.fillRect(-20, topY - 13, 40 * hpFrac, 4);

        ctx.font = 'bold 12px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 3;
        ctx.strokeText(p.name, 0, topY - 18);
        ctx.fillStyle = p.isHuman ? '#6ef2a5' : '#ffffff';
        ctx.fillText(p.name, 0, topY - 18);
        ctx.restore();
      }
    }

    // Glowing shot tracer beams!
    for (const tr of (state.tracers || [])) {
      ctx.save();
      ctx.strokeStyle = tr.color || `rgba(255, 224, 102, ${Math.min(1, tr.life * 6)})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Soft damage border
    if (state.damageFlash > 0) {
      ctx.strokeStyle = `rgba(255, 65, 80, ${Math.min(0.65, state.damageFlash * 1.4)})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, w, h);
    }

    // Mouse reticle in 3D Third-Person mode
    if (state.mouseX || state.mouseY) {
      ctx.save();
      ctx.translate(state.mouseX, state.mouseY);
      ctx.strokeStyle = state.hitmarkerTimer > 0 ? '#ff4d5a' : '#6ef2a5';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-17, 0); ctx.lineTo(-7, 0);
      ctx.moveTo(7, 0); ctx.lineTo(17, 0);
      ctx.moveTo(0, -17); ctx.lineTo(0, -7);
      ctx.moveTo(0, 7); ctx.lineTo(0, 17);
      ctx.stroke();
      ctx.restore();
    }

    drawAmmoHudBar(ctx, w, h, state, false);
  }

  function drawAmmoHudBar(ctx, w, h, state, isFPS) {
    const wep = state.equippedWeapon || window.SHIP_DATA.WEAPONS[0];
    ctx.save();
    const hudW = 410, hudH = 56;
    const hx = (w - hudW) / 2, hy = h - 78;
    ctx.fillStyle = 'rgba(10, 18, 32, 0.9)';
    ctx.strokeStyle = '#f4cd74';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(hx, hy, hudW, hudH, 12);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffe58f';
    ctx.font = 'bold 14px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    const slotTag = wep.slot ? ` (${wep.slot})` : '';
    ctx.fillText(`${wep.icon} ${wep.name}${slotTag}`, hx + 14, hy + 22);

    ctx.fillStyle = state.reloadTimer > 0 ? '#ffd166' : '#6ef2a5';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    const ammoTxt = state.reloadTimer > 0 ? 'RECARREGANDO...' : `${state.ammoInMag}/${wep.mag}`;
    ctx.fillText(ammoTxt, hx + hudW - 14, hy + 24);

    ctx.fillStyle = '#9db4d0';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const hint = isFPS
      ? '[1] AK-47 Primária · [2] Glock Secundária · [B] Loja · [R] Recarregar · [C] Câmera'
      : '[1] AK-47 Primária · [2] Glock Secundária · [B] Loja · [R] Recarregar · [C] 1ª Pessoa';
    ctx.fillText(hint, w / 2, hy + 44);
    ctx.restore();
  }

  function render3D(canvas, state, time) {
    if (state.shooterCamMode !== 'fps') {
      renderThirdPerson3D(canvas, state, time);
      return;
    }

    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const me = state.me;
    const MAP = window.ACTIVE_MAP;
    if (!me || !MAP) return;

    const fl = me.floor || 1;
    const isBattlefield = MAP.MAP_ID === 'battlefield';
    const isHouse = MAP.MAP_ID === 'mansion';
    const zoomed = !!(state.sniperZoom && state.equippedWeapon && state.equippedWeapon.id === 'sniper');
    const curFov = zoomed ? FOV * 0.46 : FOV;
    const halfH = h * 0.5;

    // 1:1 instant zero-lag camera angle (eliminates input-lag motion sickness!)
    const viewAng = me.facing;

    if (isBattlefield) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, halfH);
      skyGrad.addColorStop(0, '#1e3c6e');
      skyGrad.addColorStop(0.55, '#597ea8');
      skyGrad.addColorStop(1, '#d99a5b');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, halfH);

      const skyOffset = ((-viewAng / (Math.PI * 2)) % 1 + 1) % 1;
      const sunX = ((skyOffset + 0.18) % 1) * (w * 1.8) - w * 0.4;
      const sunG = ctx.createRadialGradient(sunX, halfH * 0.56, 8, sunX, halfH * 0.56, 95);
      sunG.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
      sunG.addColorStop(0.35, 'rgba(255, 195, 110, 0.45)');
      sunG.addColorStop(1, 'rgba(255, 160, 80, 0)');
      ctx.fillStyle = sunG;
      ctx.beginPath(); ctx.arc(sunX, halfH * 0.56, 95, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#334154';
      ctx.beginPath();
      ctx.moveTo(0, halfH);
      for (let mx = 0; mx <= w + 40; mx += 32) {
        const angWorld = viewAng + (mx / w - 0.5) * curFov;
        const mh = 22 + Math.sin(angWorld * 3.0) * 16 + Math.cos(angWorld * 7.0) * 9;
        ctx.lineTo(mx, halfH - Math.max(6, mh));
      }
      ctx.lineTo(w, halfH);
      ctx.closePath();
      ctx.fill();

      const groundGrad = ctx.createLinearGradient(0, halfH, 0, h);
      groundGrad.addColorStop(0, '#465436');
      groundGrad.addColorStop(0.45, '#59633e');
      groundGrad.addColorStop(1, '#6b5c43');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, halfH, w, halfH);
    } else {
      const ceilGrad = ctx.createLinearGradient(0, 0, 0, halfH);
      ceilGrad.addColorStop(0, isHouse ? '#1e1829' : '#0f1e33');
      ceilGrad.addColorStop(1, isHouse ? '#322842' : '#1b314d');
      ctx.fillStyle = ceilGrad;
      ctx.fillRect(0, 0, w, halfH);
      const floorGrad = ctx.createLinearGradient(0, halfH, 0, h);
      floorGrad.addColorStop(0, isHouse ? '#2b201c' : '#182433');
      floorGrad.addColorStop(1, isHouse ? '#593e2e' : '#2f455e');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, halfH, w, halfH);
    }

    const numRays = Math.min(360, Math.max(200, Math.floor(w / 3)));
    const colW = w / numRays;
    const zBuf = new Float32Array(numRays);
    const projScale = (w * 0.5) / Math.tan(curFov * 0.5);
    const T = MAP.TILE;

    for (let i = 0; i < numRays; i++) {
      const camX = (2 * i / numRays) - 1;
      const rayAng = viewAng + Math.atan(camX * Math.tan(curFov * 0.5));
      const hit = castRay(MAP, fl, me.x, me.y, rayAng);
      const perpDist = Math.max(16, hit.dist * Math.cos(rayAng - viewAng));
      zBuf[i] = perpDist;

      const wType = (isBattlefield && MAP.getWallType) ? MAP.getWallType(hit.mapX, hit.mapY) : 0;
      const fog = Math.max(0.32, Math.min(1, 1 - perpDist / 1600));
      const sideMult = hit.side === 1 ? 0.82 : 1.0;

      let heightMult = 0.96, baseR = 115, baseG = 118, baseB = 122, stripeColor = null;
      if (wType === 4) {
        heightMult = 0.44;
        const bagBand = Math.sin(hit.wallX * Math.PI * 3) > 0 ? 1.0 : 0.9;
        baseR = 194 * bagBand; baseG = 166 * bagBand; baseB = 116 * bagBand;
      } else if (wType === 3) {
        heightMult = 0.62;
        const plank = (hit.wallX < 0.08 || hit.wallX > 0.92) ? 0.72 : 1.0;
        baseR = 92 * plank; baseG = 114 * plank; baseB = 64 * plank;
        stripeColor = `rgba(220, 190, 85, ${0.75 * fog})`;
      } else if (wType === 5) {
        heightMult = 0.92;
        const rib = Math.sin(hit.wallX * Math.PI * 10) > 0 ? 1.0 : 0.84;
        baseR = 172 * rib; baseG = 58 * rib; baseB = 52 * rib;
      } else if (wType === 2) {
        heightMult = 0.88;
        baseR = 138; baseG = 142; baseB = 146;
        stripeColor = `rgba(235, 190, 50, ${0.6 * fog})`;
      } else {
        heightMult = 0.78;
        baseR = 82; baseG = 88; baseB = 96;
      }

      const fullH = (T * 0.96 * projScale) / perpDist;
      const wallH = fullH * heightMult;
      const yBot = halfH + fullH * 0.5;
      const yTop = yBot - wallH;
      const lum = fog * sideMult;

      ctx.fillStyle = `rgb(${Math.round(baseR * lum)},${Math.round(baseG * lum)},${Math.round(baseB * lum)})`;
      ctx.fillRect(Math.floor(i * colW), yTop, Math.ceil(colW) + 1, wallH);
      if (stripeColor) {
        ctx.fillStyle = stripeColor;
        ctx.fillRect(Math.floor(i * colW), yTop + wallH * 0.18, Math.ceil(colW) + 1, Math.max(2, wallH * 0.1));
      }
      ctx.fillStyle = `rgba(20, 22, 26, ${0.35 * fog})`;
      ctx.fillRect(Math.floor(i * colW), yTop, Math.ceil(colW) + 1, Math.max(2, wallH * 0.04));
    }

    // 3D Enemies
    const sprites = [];
    for (const p of state.players) {
      if (p.isHuman || !p.alive || (p.floor || 1) !== fl) continue;
      const dx = p.x - me.x, dy = p.y - me.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 8) continue;
      let ang = Math.atan2(dy, dx) - viewAng;
      while (ang > Math.PI) ang -= Math.PI * 2;
      while (ang < -Math.PI) ang += Math.PI * 2;
      if (Math.abs(ang) > curFov * 0.85) continue;
      sprites.push({ p, dist, ang });
    }
    sprites.sort((a, b) => b.dist - a.dist);

    for (const sp of sprites) {
      const perp = Math.max(18, sp.dist * Math.cos(sp.ang));
      const screenX = w * 0.5 + Math.tan(sp.ang) * projScale;
      const spriteScale = Math.min(4.2, (projScale * 0.52) / perp);
      const halfWCols = Math.max(4, Math.round((22 * spriteScale) / colW));
      const rayIdx = Math.floor((screenX / w) * numRays);
      const c0 = Math.max(0, rayIdx - halfWCols);
      const c1 = Math.min(numRays - 1, rayIdx + halfWCols);
      if (c0 > c1) continue;
      let visible = false;
      for (let c = c0; c <= c1; c++) {
        if (perp < zBuf[c] + 34) { visible = true; break; }
      }
      if (!visible) continue;

      const feetY = halfH + (T * 0.44 * projScale) / perp;
      const drawY = feetY - 22 * spriteScale;

      ctx.save();
      ctx.translate(screenX, drawY);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(0, 22 * spriteScale, 18 * spriteScale, 6 * spriteScale, 0, 0, Math.PI * 2); ctx.fill();
      window.SHIP_RENDERER.drawCrewmateSprite(ctx, {
        hex: sp.p.hitFlash > 0 ? '#ffffff' : sp.p.color.hex,
        dark: sp.p.hitFlash > 0 ? '#ff6b78' : sp.p.color.dark,
        faceDir: sp.ang > 0 ? -1 : 1,
        moving: sp.p.moving,
        walkPhase: sp.p.walkPhase || 0,
        alive: true,
        hatId: sp.p.hat ? sp.p.hat.id : 'none',
        hasGlock: true,
        scale: spriteScale
      });
      const barW = Math.max(36, 44 * spriteScale * 0.72);
      const barH = Math.max(5, 6 * spriteScale * 0.6);
      const topY = -38 * spriteScale;
      const hpFrac = Math.max(0, Math.min(1, (sp.p.hp || 0) / (sp.p.maxHp || 100)));
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect(-barW / 2 - 1, topY - 1, barW + 2, barH + 2);
      ctx.fillStyle = hpFrac > 0.5 ? '#50ef39' : (hpFrac > 0.25 ? '#ffd166' : '#ff4d5a');
      ctx.fillRect(-barW / 2, topY, barW * hpFrac, barH);
      ctx.font = `bold ${Math.max(11, Math.min(18, Math.round(13 * spriteScale * 0.6)))}px Segoe UI, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.lineWidth = 3;
      ctx.strokeText(sp.p.name, 0, topY - 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sp.p.name, 0, topY - 6);
      ctx.restore();
    }

    if (zoomed) {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 10, 18, 0.88)';
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.36, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.strokeStyle = '#38fedc'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 260, h / 2); ctx.lineTo(w / 2 + 260, h / 2);
      ctx.moveTo(w / 2, h / 2 - 260); ctx.lineTo(w / 2, h / 2 + 260);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.36, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else {
      drawWeaponViewmodel(ctx, w, h, state, time);
    }

    // Center crosshair + hitmarker
    const spread = 8 + (state.recoilTimer || 0) * 45;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = '#6ef2a5'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-spread - 9, 0); ctx.lineTo(-spread, 0);
    ctx.moveTo(spread, 0); ctx.lineTo(spread + 9, 0);
    ctx.moveTo(0, -spread - 9); ctx.lineTo(0, -spread);
    ctx.moveTo(0, spread); ctx.lineTo(0, spread + 9);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill();
    if (state.hitmarkerTimer > 0) {
      ctx.strokeStyle = '#ff4d5a'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-11, -11); ctx.lineTo(-4, -4);
      ctx.moveTo(11, -11); ctx.lineTo(4, -4);
      ctx.moveTo(-11, 11); ctx.lineTo(-4, 4);
      ctx.moveTo(11, 11); ctx.lineTo(4, 4);
      ctx.stroke();
    }
    ctx.restore();

    if (state.damageFlash > 0) {
      ctx.strokeStyle = `rgba(255, 65, 80, ${Math.min(0.65, state.damageFlash * 1.4)})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, w, h);
    }

    drawAmmoHudBar(ctx, w, h, state, true);
  }

  return { render3D, castRay };
})();
