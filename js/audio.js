window.SHIP_AUDIO = (function () {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol = 0.12) {
    const c = ensure();
    if (!c) return;
    const bufferSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  return {
    isMuted: () => muted,
    toggleMute: () => { muted = !muted; return muted; },
    step: () => tone(110 + Math.random() * 35, 0.045, 'triangle', 0.03),
    click: () => tone(520, 0.06, 'sine', 0.09, 680),
    taskDone: () => {
      tone(523.25, 0.12, 'triangle', 0.14);
      setTimeout(() => tone(659.25, 0.12, 'triangle', 0.14), 100);
      setTimeout(() => tone(783.99, 0.24, 'triangle', 0.16), 200);
    },
    kill: () => {
      noise(0.18, 0.22);
      tone(210, 0.28, 'sawtooth', 0.18, 58);
    },
    gunshot: () => {
      // Realistic cinematic 9mm gunshot (sharp crack + deep sub-bass punch + metallic slide + room echo tail!)
      const c = ensure();
      if (!c) return;
      const now = c.currentTime;

      // 1. Instant supersonic crack (high-passed crisp noise burst)
      const crackLen = Math.floor(c.sampleRate * 0.045);
      const crackBuf = c.createBuffer(1, crackLen, c.sampleRate);
      const cd = crackBuf.getChannelData(0);
      for (let i = 0; i < crackLen; i++) cd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / crackLen, 2.2);
      const crackSrc = c.createBufferSource();
      crackSrc.buffer = crackBuf;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1400, now);
      const cg = c.createGain();
      cg.gain.setValueAtTime(0.42, now);
      crackSrc.connect(hp); hp.connect(cg); cg.connect(c.destination);
      crackSrc.start(now);

      // 2. Deep chesty gunpowder thump (145Hz -> 38Hz drop)
      const osc = c.createOscillator();
      const og = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      og.gain.setValueAtTime(0.45, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(og); og.connect(c.destination);
      osc.start(now); osc.stop(now + 0.17);

      // 3. Reverberant gunpowder tail (bandpass-filtered noise)
      const tailLen = Math.floor(c.sampleRate * 0.34);
      const tailBuf = c.createBuffer(1, tailLen, c.sampleRate);
      const td = tailBuf.getChannelData(0);
      for (let i = 0; i < tailLen; i++) td[i] = (Math.random() * 2 - 1) * Math.exp(-i / (tailLen * 0.28));
      const tailSrc = c.createBufferSource();
      tailSrc.buffer = tailBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(720, now);
      bp.Q.setValueAtTime(0.7, now);
      const tg = c.createGain();
      tg.gain.setValueAtTime(0.32, now);
      tailSrc.connect(bp); bp.connect(tg); tg.connect(c.destination);
      tailSrc.start(now);

      // 4. Crisp metallic Glock slide snap right after firing
      setTimeout(() => tone(1650, 0.028, 'square', 0.055, 920), 42);
    },
    vent: () => {
      tone(160, 0.14, 'square', 0.09, 90);
      setTimeout(() => tone(240, 0.12, 'triangle', 0.08, 130), 90);
    },
    ability: () => {
      tone(420, 0.18, 'sine', 0.13, 820);
    },
    foghorn: () => {
      // Deep iconic ocean liner horn for Emergency Meeting / Body Report!
      tone(110, 0.9, 'sawtooth', 0.16, 98);
      tone(146.8, 0.9, 'triangle', 0.14, 134);
    },
    alarm: () => {
      tone(740, 0.22, 'sawtooth', 0.1, 520);
    },
    chat: () => tone(640, 0.05, 'sine', 0.05, 760),
    shield: () => {
      tone(320, 0.2, 'sine', 0.14, 640);
      setTimeout(() => tone(640, 0.22, 'sine', 0.12, 960), 120);
    },
    influencerSymbol: () => {
      tone(587.33, 0.1, 'sine', 0.11, 783.99);
      setTimeout(() => tone(880, 0.14, 'triangle', 0.12, 1174.66), 85);
    },
    eggMorph: () => {
      tone(280, 0.22, 'sine', 0.13, 520);
      setTimeout(() => tone(420, 0.24, 'triangle', 0.12, 740), 180);
      setTimeout(() => { noise(0.09, 0.16); tone(660, 0.14, 'sine', 0.13, 980); }, 560);
    },
    elevatorHum: (goingUp) => {
      tone(goingUp ? 92 : 112, 2.6, 'triangle', 0.06, goingUp ? 118 : 88);
    },
    elevatorDing: () => {
      tone(880, 0.28, 'sine', 0.15);
      setTimeout(() => tone(1174.66, 0.45, 'sine', 0.14), 170);
    },
    killTongue: () => {
      tone(140, 0.18, 'sawtooth', 0.16, 460);
      setTimeout(() => { noise(0.16, 0.28); tone(190, 0.25, 'sawtooth', 0.18, 55); }, 180);
    },
    killSlash: () => {
      noise(0.1, 0.24); tone(780, 0.11, 'sawtooth', 0.12, 220);
      setTimeout(() => { noise(0.16, 0.3); tone(620, 0.18, 'sawtooth', 0.15, 95); }, 230);
    },
    killLaser: () => {
      tone(220, 0.38, 'sine', 0.12, 920);
      setTimeout(() => { noise(0.32, 0.26); tone(980, 0.42, 'sawtooth', 0.18, 160); }, 360);
    },
    killSlam: () => {
      tone(340, 0.14, 'triangle', 0.14, 140);
      setTimeout(() => { noise(0.24, 0.34); tone(120, 0.32, 'square', 0.2, 42); }, 260);
    }
  };
})();
