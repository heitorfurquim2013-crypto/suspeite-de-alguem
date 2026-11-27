window.SHIP_AI = (function () {
  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  // Update all 10 AI bots during gameplay
  function updateBots(state, dt) {
    const map = window.ACTIVE_MAP || window.SHIP_MAP;
    const now = state.elapsed;

    for (const bot of state.players) {
      if (bot.isHuman || !bot.alive) continue;

      if (bot.stunTimer > 0) {
        bot.stunTimer -= dt;
        continue;
      }

      // Tick cooldowns
      if (bot.killCd > 0) bot.killCd -= dt;
      if (bot.abilityCd > 0) bot.abilityCd -= dt;
      if (bot.abilityActive > 0) bot.abilityActive -= dt;
      if (bot.ventCd > 0) bot.ventCd -= dt;

      // 1. Observe nearby players & bodies on SAME floor
      const fl = bot.floor || 1;
      const currentRoom = map.getRoomAt(bot.x, bot.y, fl);
      bot.lastRoom = currentRoom;

      for (const other of state.players) {
        if (other.id === bot.id || !other.alive || (other.floor || 1) !== fl) continue;
        const d = dist(bot, other);
        if (d < 340 && map.hasLineOfSight(bot.x, bot.y, other.x, other.y, fl)) {
          if (other.invisible && other.abilityActive > 0) continue;
          const seenColor = other.disguiseColor || other.color.name;
          const seenName = other.disguiseName || other.name;
          bot.memory.sightings[other.id] = {
            name: seenName,
            color: seenColor,
            room: map.getRoomAt(other.x, other.y, fl),
            time: now
          };
        }
      }

      // 2. Spot un-reported dead bodies on SAME floor!
      for (const body of state.bodies) {
        if (body.reported || (body.floor || 1) !== fl) continue;
        const d = dist(bot, body);
        if (d < 220 && map.hasLineOfSight(bot.x, bot.y, body.x, body.y, fl)) {
          if (bot.team === 'crew') {
            bot.reportDelay = (bot.reportDelay || 0) + dt;
            if (bot.reportDelay > 0.7) {
              bot.reportDelay = 0;
              window.SHIP_GAME.triggerMeeting(bot, body);
              return;
            }
          }
        }
      }

      // 3. Impostor AI behavior: hunt, kill, sabotage!
      if (bot.team === 'impostor') {
        if (!state.sabotage && state.sabotageGlobalCd <= 0 && Math.random() < dt * 0.022) {
          const choices = ['lights', 'boiler', 'hull', 'comms'];
          const pick = choices[Math.floor(Math.random() * choices.length)];
          window.SHIP_GAME.startSabotage(pick, bot);
        }

        if (bot.killCd <= 0) {
          let target = null;
          let witnesses = 0;
          for (const other of state.players) {
            if (other.id === bot.id || !other.alive || (other.floor || 1) !== fl) continue;
            const d = dist(bot, other);
            if (other.team === 'crew' && d < 88 && map.hasLineOfSight(bot.x, bot.y, other.x, other.y, fl)) {
              if (!target || d < dist(bot, target)) target = other;
            }
            if (other.team === 'crew' && d < 360 && map.hasLineOfSight(bot.x, bot.y, other.x, other.y, fl)) {
              witnesses++;
            }
          }
          const maxWitnesses = (state.sabotage && state.sabotage.type === 'lights') ? 2 : 1;
          if (target && witnesses <= maxWitnesses) {
            window.SHIP_GAME.performKill(bot, target);
            bot.killCd = 24 + Math.random() * 8;
            const floorRooms = map.getRoomsByFloor(fl);
            const farRoom = floorRooms[Math.floor(Math.random() * floorRooms.length)];
            const dest = map.getRandomWalkableInRoom(farRoom);
            bot.path = map.findPath(bot.x, bot.y, dest.x, dest.y, fl);
            bot.waitTimer = 0;
            continue;
          }
        }
      }

      // 4. Crew AI responds to critical sabotages (on Floor 1)!
      if (bot.team === 'crew' && fl === 1 && state.sabotage && !bot.fixingSab) {
        if ((state.sabotage.type === 'boiler' || state.sabotage.type === 'hull' || state.sabotage.type === 'lights') && Math.random() < dt * 0.35) {
          const pts = state.sabotage.points.filter(p => !p.fixed);
          if (pts.length > 0) {
            const p = pts[Math.floor(Math.random() * pts.length)];
            bot.fixingSab = p;
            bot.path = map.findPath(bot.x, bot.y, p.x, p.y, 1);
            bot.waitTimer = 0;
          }
        }
      }

      if (bot.fixingSab) {
        if (!state.sabotage || bot.fixingSab.fixed || fl !== 1) {
          bot.fixingSab = null;
        } else if (dist(bot, bot.fixingSab) < 70) {
          bot.waitTimer += dt;
          if (bot.waitTimer > 2.4) {
            window.SHIP_GAME.fixSabotagePoint(bot.fixingSab.id, bot);
            bot.fixingSab = null;
            bot.waitTimer = 0;
          }
          continue;
        }
      }

      // 4.5 Bots riding the elevator across floors (2 floors on SS Virado, 5 floors on A Mansão!)
      if (bot.wantElevator) {
        const elev = map.ELEVATORS[fl];
        if (elev && dist(bot, elev) < 62) {
          const totalFloors = map.FLOORS_COUNT || 2;
          let targetFl = elev.targetFloor;
          if (!targetFl) {
            const choices = [];
            for (let f = 1; f <= totalFloors; f++) if (f !== fl) choices.push(f);
            targetFl = choices[Math.floor(Math.random() * choices.length)] || 1;
          }
          bot.floor = targetFl;
          const destElev = map.ELEVATORS[bot.floor];
          bot.x = destElev.x;
          bot.y = destElev.y;
          bot.wantElevator = false;
          bot.path = [];
          bot.waitTimer = (map.ELEVATOR_DURATION || 3.4) * 0.6;
          continue;
        }
      }

      // 5. Follow A* path or pick a new room/task (or decide to take the elevator to the other floor!)
      if (bot.waitTimer > 0) {
        bot.waitTimer -= dt;
        bot.moving = false;
        continue;
      }

      if (!bot.path || bot.path.length === 0) {
        // 18% chance to ride elevator to the other floor so BOTH decks stay lively!
        if (Math.random() < 0.18) {
          const elev = map.ELEVATORS[fl];
          bot.wantElevator = true;
          bot.path = map.findPath(bot.x, bot.y, elev.x, elev.y, fl);
        } else {
          bot.wantElevator = false;
          let dest = null;
          const floorTasks = map.TASK_POOL.filter(t => (t.floor || 1) === fl);
          if (floorTasks.length && Math.random() < 0.65) {
            const task = floorTasks[Math.floor(Math.random() * floorTasks.length)];
            dest = { x: task.x, y: task.y };
          } else {
            const floorRooms = map.getRoomsByFloor(fl);
            const rm = floorRooms[Math.floor(Math.random() * floorRooms.length)];
            dest = map.getRandomWalkableInRoom(rm);
          }
          bot.path = map.findPath(bot.x, bot.y, dest.x, dest.y, fl);
        }
        if (!bot.path || bot.path.length === 0) {
          bot.waitTimer = 1.0;
          bot.wantElevator = false;
          continue;
        }
      }

      const wp = bot.path[0];
      const dx = wp.x - bot.x;
      const dy = wp.y - bot.y;
      const d = Math.hypot(dx, dy);

      if (d < 14) {
        bot.path.shift();
        if (bot.path.length === 0) {
          bot.waitTimer = 2.0 + Math.random() * 3.5;
          bot.moving = false;
        }
      } else {
        const speed = bot.speed * (bot.abilityActive > 0 ? 1.25 : 1.0);
        const step = Math.min(d, speed * dt);
        const mx = (dx / d) * step;
        const my = (dy / d) * step;
        const res = map.resolveMove(bot.x, bot.y, mx, my, bot.radius, fl);
        if (Math.hypot(res.x - bot.x, res.y - bot.y) < step * 0.25) {
          bot.stuckTimer = (bot.stuckTimer || 0) + dt;
          if (bot.stuckTimer > 1.2) {
            bot.path = [];
            bot.wantElevator = false;
            bot.stuckTimer = 0;
          }
        } else {
          bot.stuckTimer = 0;
        }
        bot.x = res.x;
        bot.y = res.y;
        bot.facing = Math.atan2(dy, dx);
        bot.moving = true;
        bot.walkPhase += dt * 9;
      }
    }
  }

  // ==================== INTERACTIVE MEETING CHAT AI ====================
  function normalize(str) {
    return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function findMentionedPlayer(text, players) {
    const norm = normalize(text);
    for (const p of players) {
      const cName = normalize(p.color.name);
      const pName = normalize(p.name);
      if (norm.includes(cName) || norm.includes(pName) || (pName.split(' ').length > 1 && norm.includes(pName.split(' ')[1]))) {
        return p;
      }
    }
    return null;
  }

  // Opening statements when a meeting starts
  function generateOpeningChatter(state, meeting) {
    const msgs = [];
    const aliveBots = state.players.filter(p => !p.isHuman && p.alive);
    const shuffled = aliveBots.slice().sort(() => Math.random() - 0.5);

    if (meeting.body) {
      const victim = state.players.find(p => p.id === meeting.body.victimId);
      const room = meeting.body.room;
      if (!meeting.caller.isHuman) {
        msgs.push({
          author: meeting.caller,
          text: `Achei o corpo de ${victim ? victim.name : 'alguém'} (${victim ? victim.color.name : '?'}) em ${room}! Quem estava por lá?`
        });
      }
      // Check if any alive bot saw a suspect near the body room recently
      for (const bot of shuffled.slice(0, 3)) {
        if (bot.id === meeting.caller.id) continue;
        let said = false;
        if (bot.team === 'crew') {
          for (const [sid, info] of Object.entries(bot.memory.sightings)) {
            const target = state.players.find(p => p.id === sid);
            if (target && target.alive && info.room === room && (state.elapsed - info.time) < 35) {
              msgs.push({
                author: bot,
                text: `Espere! Eu vi ${target.name} (${target.color.name}) saindo de ${room} agora há pouco!`
              });
              bot.memory.suspectId = target.id;
              said = true;
              break;
            }
          }
        }
        if (!said) {
          const fakeRooms = ['Sala de Jantar', 'Piscina do Convés', 'Biblioteca Náutica', 'Ponte de Comando', 'Cozinha do Navio'];
          const myLoc = bot.team === 'impostor' ? fakeRooms[Math.floor(Math.random() * fakeRooms.length)] : bot.lastRoom;
          msgs.push({
            author: bot,
            text: `Eu estava em ${myLoc} fazendo minhas tarefas. Esse navio é gigante!`
          });
        }
      }
    } else {
      // Emergency button pressed
      for (const bot of shuffled.slice(0, 2)) {
        msgs.push({
          author: bot,
          text: meeting.caller.isHuman
            ? `Por que você apertou o botão vermelho, ${meeting.caller.name}? Viu algo suspeito?`
            : `Estava em ${bot.lastRoom}. Alguma pista de quem são os impostores?`
        });
      }
    }
    return msgs;
  }

  // Respond directly to what the HUMAN player types in chat!
  function respondToPlayerChat(state, meeting, rawText) {
    const norm = normalize(rawText);
    const mentioned = findMentionedPlayer(rawText, state.players);
    const aliveBots = state.players.filter(p => !p.isHuman && p.alive);
    const responses = [];

    if (aliveBots.length === 0) return responses;

    const isQuestionWhere = norm.includes('onde') || norm.includes('aonde') || norm.includes('estava') || norm.includes('tava');
    const isAccuse = norm.includes('foi') || norm.includes('matou') || norm.includes('suspeit') || norm.includes('impostor') || norm.includes('vota') || norm.includes('vi o') || norm.includes('vi a') || norm.includes('tubo') || norm.includes('passagem') || norm.includes('mentindo');
    const isSkip = norm.includes('skip') || norm.includes('pula') || norm.includes('ninguem') || norm.includes('sem prova');
    const isInnocence = norm.includes('inocente') || norm.includes('confio') || norm.includes('comigo') || norm.includes('limpo');

    // Case 1: Player specifically addressed or accused a color/name
    if (mentioned && !mentioned.isHuman && mentioned.alive) {
      const targetBot = mentioned;
      if (isQuestionWhere) {
        const alibiRoom = targetBot.team === 'impostor'
          ? (window.ACTIVE_MAP || window.SHIP_MAP).ROOMS[Math.floor(Math.random() * (window.ACTIVE_MAP || window.SHIP_MAP).ROOMS.length)].name
          : targetBot.lastRoom;
        responses.push({
          author: targetBot,
          text: `Eu estava em ${alibiRoom}! Pode perguntar se alguém passou por lá.`
        });
      } else if (isAccuse) {
        // Mentioned bot defends itself!
        if (targetBot.team === 'impostor') {
          const def = [
            `Que absurdo! Eu estava em ${targetBot.lastRoom}, não fui eu! Você está tentando desviar a atenção?`,
            `Mentira! Eu nem cheguei perto de lá. Acho que quem acusa sem prova é suspeito...`,
            `Calma! Eu estava fazendo tarefa na Ponte de Comando. Não votem em mim à toa!`
          ];
          responses.push({ author: targetBot, text: def[Math.floor(Math.random() * def.length)] });
        } else {
          responses.push({
            author: targetBot,
            text: `Ei, eu sou inocente! Eu estava em ${targetBot.lastRoom} cumprindo minhas tarefas!`
          });
        }

        // Another bot chimes in and adjusts suspicion!
        const bystander = aliveBots.find(b => b.id !== targetBot.id);
        if (bystander) {
          if (bystander.team === 'impostor' && targetBot.team === 'impostor') {
            responses.push({
              author: bystander,
              text: `Hmm, não tenho certeza se foi ${targetBot.color.name}, talvez seja melhor pular.`
            });
          } else {
            bystander.memory.suspectId = targetBot.id;
            meeting.playerAccusedId = targetBot.id;
            responses.push({
              author: bystander,
              text: `Faz sentido! Se você viu ${targetBot.name} (${targetBot.color.name}) agir estranho, vou votar nele também.`
            });
          }
        }
      } else if (isInnocence) {
        responses.push({
          author: targetBot,
          text: `Obrigado por confirmar! Também confio em você, vamos focar nos outros.`
        });
      } else {
        responses.push({
          author: targetBot,
          text: `Sim? Eu estava andando por ${targetBot.lastRoom} antes da reunião.`
        });
      }
      return responses;
    }

    // Case 2: Player asked "onde" generally
    if (isQuestionWhere) {
      const speakers = aliveBots.slice().sort(() => Math.random() - 0.5).slice(0, 2);
      for (const b of speakers) {
        const rm = b.team === 'impostor'
          ? (window.ACTIVE_MAP || window.SHIP_MAP).ROOMS[Math.floor(Math.random() * (window.ACTIVE_MAP || window.SHIP_MAP).ROOMS.length)].name
          : b.lastRoom;
        responses.push({ author: b, text: `Eu estava em ${rm}.` });
      }
      return responses;
    }

    // Case 3: Player says Skip
    if (isSkip) {
      const b = aliveBots[Math.floor(Math.random() * aliveBots.length)];
      meeting.preferSkip = true;
      responses.push({
        author: b,
        text: `Concordo, melhor pular (Skip) agora do que jogar um inocente no mar!`
      });
      return responses;
    }

    // Case 4: General statement / alibi from player
    const responder = aliveBots[Math.floor(Math.random() * aliveBots.length)];
    const generic = [
      `Entendi! Vou ficar de olho em quem anda perto de ${responder.lastRoom}.`,
      `Anotado! Esse navio tem 22 áreas, é fácil os impostores se esconderem.`,
      `Beleza, vamos votar com cuidado — temos 3 impostores a bordo!`,
      `Boa informação! Se alguém viu mais alguma coisa, fale agora antes do tempo acabar.`
    ];
    responses.push({
      author: responder,
      text: generic[Math.floor(Math.random() * generic.length)]
    });
    return responses;
  }

  // Decide how AI bots cast their votes
  function computeBotVotes(state, meeting) {
    const aliveBots = state.players.filter(p => !p.isHuman && p.alive);
    const aliveAll = state.players.filter(p => p.alive);

    for (const bot of aliveBots) {
      if (meeting.votes[bot.id] !== undefined) continue;

      let choice = 'skip';
      if (meeting.preferSkip && Math.random() < 0.65) {
        choice = 'skip';
      } else if (bot.memory.suspectId && aliveAll.some(p => p.id === bot.memory.suspectId)) {
        choice = bot.memory.suspectId;
      } else if (meeting.playerAccusedId && meeting.playerAccusedId !== bot.id && Math.random() < 0.55) {
        // Impostors avoid voting for fellow impostor unless pressured
        const target = state.players.find(p => p.id === meeting.playerAccusedId);
        if (target && target.alive && !(bot.team === 'impostor' && target.team === 'impostor')) {
          choice = target.id;
        }
      } else if (meeting.body && Math.random() < 0.4) {
        const pool = aliveAll.filter(p => p.id !== bot.id && !(bot.team === 'impostor' && p.team === 'impostor'));
        if (pool.length) choice = pool[Math.floor(Math.random() * pool.length)].id;
      }
      meeting.votes[bot.id] = choice;
    }
  }

  return { updateBots, generateOpeningChatter, respondToPlayerChat, computeBotVotes };
})();
