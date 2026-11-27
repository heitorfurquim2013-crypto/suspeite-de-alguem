window.SHIP_DATA = (function () {
  const COLORS = [
    { id: 'vermelho', name: 'Vermelho', hex: '#c51111', dark: '#7a0838' },
    { id: 'azul',     name: 'Azul',     hex: '#132ed1', dark: '#09158e' },
    { id: 'verde',    name: 'Verde',    hex: '#117f2d', dark: '#0a4d2e' },
    { id: 'amarelo',  name: 'Amarelo',  hex: '#f5f557', dark: '#c38823' },
    { id: 'roxo',     name: 'Roxo',     hex: '#6b2fbb', dark: '#3b177c' },
    { id: 'laranja',  name: 'Laranja',  hex: '#ef7d0d', dark: '#b33e15' },
    { id: 'ciano',    name: 'Ciano',    hex: '#38fedc', dark: '#24a8be' },
    { id: 'rosa',     name: 'Rosa',     hex: '#ed54ba', dark: '#ab2bad' },
    { id: 'branco',   name: 'Branco',   hex: '#d6e0f0', dark: '#8394bf' },
    { id: 'marrom',   name: 'Marrom',   hex: '#71491e', dark: '#5e2615' },
    { id: 'preto',    name: 'Preto',    hex: '#3f474e', dark: '#1e1f26' },
    { id: 'lima',     name: 'Lima',     hex: '#50ef39', dark: '#15a742' },
    { id: 'coral',    name: 'Coral',    hex: '#d76464', dark: '#943c44' },
    { id: 'banana',   name: 'Banana',   hex: '#fffebe', dark: '#d2bc7a' },
    { id: 'vinho',    name: 'Vinho',    hex: '#6b2b3c', dark: '#3d1522' }
  ];

  const HATS = [
    { id: 'none',     name: 'Nenhum',     icon: '—',  price: 0 },
    { id: 'cap',      name: 'Quepe Capitão', icon: '👨‍✈️', price: 0 },
    { id: 'sailor',   name: 'Marinheiro', icon: '⚓', price: 60 },
    { id: 'pirate',   name: 'Pirata',     icon: '🏴‍☠️', price: 90 },
    { id: 'crown',    name: 'Coroa Real', icon: '👑', price: 140 },
    { id: 'detective',name: 'Boina Detetive', icon: '🕵️', price: 80 }
  ];

  // 14 AI Bots + 1 Human Player = 15 total (3 impostors + 12 crewmates!)
  const BOT_PROFILES = [
    { name: 'Comandante Bento', personality: 'analitico' },
    { name: 'Condessa Clara',   personality: 'observadora' },
    { name: 'Dr. Heitor',       personality: 'calmo' },
    { name: 'Chef Marcel',      personality: 'nervoso' },
    { name: 'Marina',           personality: 'direta' },
    { name: 'Sr. Otávio',       personality: 'desconfiado' },
    { name: 'Sofia',            personality: 'amigavel' },
    { name: 'Capitão Gael',     personality: 'ousado' },
    { name: 'Beatriz',          personality: 'esperta' },
    { name: 'Lucas',            personality: 'brincalhao' },
    { name: 'Rafael',           personality: 'analitico' },
    { name: 'Helena',           personality: 'observadora' },
    { name: 'Diego',            personality: 'ousado' },
    { name: 'Camila',           personality: 'direta' }
  ];

  const ROLES = {
    // --- INOCENTES (8) ---
    detetive: {
      id: 'detetive', team: 'crew', name: 'Detetive', icon: '🔍',
      abilityName: 'Pegadas', cooldown: 20, duration: 10,
      desc: 'Aperte F para revelar pegadas coloridas recentes pelo navio durante 10 segundos.'
    },
    medico: {
      id: 'medico', team: 'crew', name: 'Médico Legista', icon: '🩺',
      abilityName: 'Escudo', cooldown: 24, duration: 8,
      desc: 'Aperte F para ativar um escudo médico temporário (8s) e ver há quanto tempo um corpo caiu.'
    },
    engenheiro: {
      id: 'engenheiro', team: 'crew', name: 'Engenheiro Naval', icon: '🔧',
      abilityName: 'Reparo Turbo', cooldown: 22, duration: 7,
      desc: 'Pode usar Passagens Secretas (V) para atravessar o navio enorme rapidamente! F dá boost de velocidade.'
    },
    xerife: {
      id: 'xerife', team: 'crew', name: 'Xerife de Bordo', icon: '⭐',
      abilityName: 'Justiça', cooldown: 24, duration: 0,
      desc: 'Aperte F perto de um suspeito para neutralizá-lo! Cuidado: se errar e atingir um inocente, você perde o escudo e fica atordoado.'
    },
    vigia: {
      id: 'vigia', team: 'crew', name: 'Vigia do Convés', icon: '📡',
      abilityName: 'Sonar', cooldown: 18, duration: 8,
      desc: 'Aperte F para acionar o Sonar Naval e detectar onde há corpos ou jogadores próximos no minimapa.'
    },
    mecanico: {
      id: 'mecanico', team: 'crew', name: 'Oficial Chefe', icon: '🧭',
      abilityName: 'Sprint', cooldown: 16, duration: 6,
      desc: 'Aperte F para correr 45% mais rápido pelos corredores gigantes do transatlântico.'
    },
    guarda: {
      id: 'guarda', team: 'crew', name: 'Guarda Real', icon: '🛡️',
      abilityName: 'Lanterna+', cooldown: 18, duration: 9,
      desc: 'Aperte F para expandir sua visão mesmo durante apagões e intimidar impostores por perto.'
    },

    // --- IMPOSTORES (3) ---
    sombra: {
      id: 'sombra', team: 'impostor', name: 'Impostor Sombra', icon: '👤',
      abilityName: 'Invisível', cooldown: 24, duration: 7,
      desc: 'Aperte F para ficar quase invisível por 7 segundos e emboscar hóspedes sem ser visto.'
    },
    camaleao: {
      id: 'camaleao', team: 'impostor', name: 'Impostor Camaleão', icon: '🎭',
      abilityName: 'Disfarçar', cooldown: 25, duration: 11,
      desc: 'Aperte F para copiar a cor e o nome de um hóspede vivo por 11 segundos e incriminá-lo!'
    },
    sabotador: {
      id: 'sabotador', team: 'impostor', name: 'Impostor Pirata', icon: '☠️',
      abilityName: 'Fuga Rápida', cooldown: 18, duration: 6,
      desc: 'Aperte F para ganhar velocidade extrema após eliminar e fugir pelas passagens secretas (V).'
    },
    ovo: {
      id: 'ovo', team: 'impostor', name: 'Impostor Ovo', icon: '🥚',
      abilityName: 'Transformar', cooldown: 22, duration: 15,
      desc: 'Aperte F para escolher um tripulante vivo e se transformar nele dentro de um ovo transparente por 15 segundos!'
    }
  };

  const SHOP_ITEMS = [
    {
      id: 'glock',
      name: 'Glock 9mm',
      icon: '🔫',
      price: 100,
      desc: 'Libera a tecla G para atirar! Atingir um impostor o elimina; atingir um inocente apenas atordoa e alerta a tripulação (2 munições por partida).'
    },
    {
      id: 'boots',
      name: 'Botas Náuticas',
      icon: '👢',
      price: 80,
      desc: 'Aumenta sua velocidade de caminhada em +16% permanentemente no navio enorme.'
    },
    {
      id: 'lantern',
      name: 'Lanterna de Farol',
      icon: '🔦',
      price: 90,
      desc: 'Aumenta seu campo de visão em +25%, inclusive durante sabotagens de Apagão.'
    },
    {
      id: 'vest',
      name: 'Colete Reforçado',
      icon: '🦺',
      price: 120,
      desc: 'Bloqueia 1 ataque fatal de impostor por partida e avisa você na hora!'
    },
    {
      id: 'radar',
      name: 'Radar Portátil',
      icon: '🧭',
      price: 110,
      desc: 'Mostra no minimapa a seta da tarefa mais próxima e destaca passagens secretas.'
    }
  ];

  const GHOST_ROLES = {};
  const INFLUENCER_SYMBOLS = [];

  const WEAPONS = [
    { id: 'ak47',    slot: 'Primária',   name: 'Rifle AK-47',       icon: '🔥', price: 0,   dmg: 32, fireRate: 0.15, mag: 25, reloadTime: 1.3, pellets: 1, spread: 0.035,auto: true,  desc: 'Arma Primária gratuita! Alto poder de fogo automático em curta e longa distância.' },
    { id: 'pistol',  slot: 'Secundária', name: 'Pistola Glock 9mm', icon: '🔫', price: 0,   dmg: 24, fireRate: 0.28, mag: 12, reloadTime: 1.0, pellets: 1, spread: 0.02, auto: false, desc: 'Arma Secundária gratuita! Precisa, rápida e confiável.' },
    { id: 'shotgun', slot: 'Especial',   name: 'Escopeta 12',       icon: '💥', price: 120, dmg: 18, fireRate: 0.78, mag: 6,  reloadTime: 1.4, pellets: 5, spread: 0.14, auto: false, desc: 'Dispara 5 projéteis em leque — devastadora de perto!' },
    { id: 'smg',     slot: 'Especial',   name: 'Submetralhadora',   icon: '⚡', price: 160, dmg: 16, fireRate: 0.10, mag: 30, reloadTime: 1.2, pellets: 1, spread: 0.05, auto: true,  desc: 'Rajada automática super rápida para combates frenéticos!' },
    { id: 'sniper',  slot: 'Especial',   name: 'Sniper AWP',        icon: '🎯', price: 320, dmg: 95, fireRate: 1.05, mag: 5,  reloadTime: 1.6, pellets: 1, spread: 0.004,auto: false, desc: 'Quase elimina em 1 tiro! Clique Direito ativa a Mira Zoom em 1ª Pessoa.' },
    { id: 'minigun', slot: 'Especial',   name: 'Minigun Laser',     icon: '🚀', price: 450, dmg: 20, fireRate: 0.07, mag: 60, reloadTime: 1.8, pellets: 1, spread: 0.055,auto: true,  desc: 'Cadência absurda de plasma ciano — limpa qualquer corredor!' }
  ];

  const CREW_ROLE_IDS = ['detetive', 'medico', 'engenheiro', 'xerife', 'vigia', 'mecanico', 'guarda'];
  const IMPOSTOR_ROLE_IDS = ['sombra', 'camaleao', 'sabotador', 'ovo'];

  return { COLORS, HATS, BOT_PROFILES, ROLES, GHOST_ROLES, INFLUENCER_SYMBOLS, SHOP_ITEMS, WEAPONS, CREW_ROLE_IDS, IMPOSTOR_ROLE_IDS };
})();
