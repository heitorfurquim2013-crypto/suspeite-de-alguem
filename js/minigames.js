window.SHIP_MINIGAMES = (function () {
  let activeCleanup = null;

  function openTaskMinigame(task, onComplete) {
    const modal = document.getElementById('taskModal');
    const titleEl = document.getElementById('taskModalTitle');
    const subEl = document.getElementById('taskModalSubtitle');
    const bodyEl = document.getElementById('taskModalBody');

    if (activeCleanup) { activeCleanup(); activeCleanup = null; }

    titleEl.textContent = `🔧 ${task.title}`;
    subEl.textContent = `Local: ${task.room}`;
    bodyEl.innerHTML = '';
    modal.classList.remove('hidden');

    const finish = () => {
      if (activeCleanup) { activeCleanup(); activeCleanup = null; }
      window.SHIP_AUDIO.taskDone();
      modal.classList.add('hidden');
      onComplete();
    };

    const type = task.type || 'hold';

    if (type === 'wires') {
      buildWires(bodyEl, finish);
    } else if (type === 'slider') {
      buildSlider(bodyEl, finish);
    } else if (type === 'keypad') {
      buildKeypad(bodyEl, finish);
    } else if (type === 'sequence') {
      buildSequence(bodyEl, finish);
    } else {
      buildHold(bodyEl, finish);
    }
  }

  function buildWires(container, finish) {
    const colors = [
      { id: 'r', name: 'Vermelho', hex: '#e63946' },
      { id: 'b', name: 'Azul',     hex: '#2b7de9' },
      { id: 'y', name: 'Amarelo',  hex: '#f4c430' },
      { id: 'g', name: 'Verde',    hex: '#2bb673' }
    ];
    const left = colors.slice().sort(() => Math.random() - 0.5);
    const right = colors.slice().sort(() => Math.random() - 0.5);
    let selectedLeft = null;
    const matched = new Set();

    const hint = document.createElement('p');
    hint.style.marginBottom = '12px';
    hint.style.fontSize = '13px';
    hint.textContent = 'Clique em um fio à esquerda e conecte na mesma cor à direita:';
    container.appendChild(hint);

    const grid = document.createElement('div');
    grid.className = 'wire-grid';
    const colL = document.createElement('div'); colL.className = 'wire-col';
    const colR = document.createElement('div'); colR.className = 'wire-col';

    function render() {
      colL.innerHTML = '';
      colR.innerHTML = '';
      left.forEach(c => {
        const b = document.createElement('button');
        b.className = 'wire-node' + (matched.has(c.id) ? ' done' : '') + (selectedLeft === c.id ? ' selected' : '');
        b.style.background = c.hex;
        b.textContent = matched.has(c.id) ? `✓ ${c.name}` : c.name;
        b.disabled = matched.has(c.id);
        b.onclick = () => { selectedLeft = c.id; window.SHIP_AUDIO.click(); render(); };
        colL.appendChild(b);
      });
      right.forEach(c => {
        const b = document.createElement('button');
        b.className = 'wire-node' + (matched.has(c.id) ? ' done' : '');
        b.style.background = c.hex;
        b.textContent = matched.has(c.id) ? `✓ ${c.name}` : c.name;
        b.disabled = matched.has(c.id);
        b.onclick = () => {
          if (!selectedLeft) return;
          if (selectedLeft === c.id) {
            matched.add(c.id);
            selectedLeft = null;
            window.SHIP_AUDIO.click();
            render();
            if (matched.size === colors.length) setTimeout(finish, 260);
          } else {
            selectedLeft = null;
            window.SHIP_AUDIO.alarm();
            render();
          }
        };
        colR.appendChild(b);
      });
    }

    grid.appendChild(colL);
    grid.appendChild(colR);
    container.appendChild(grid);
    render();
  }

  function buildSlider(container, finish) {
    const target = 20 + Math.floor(Math.random() * 61);
    const box = document.createElement('div');
    box.className = 'slider-task-box';
    box.innerHTML = `
      <div style="font-size:14px">Alinhe o medidor exatamente em <b style="color:#f4cd74;font-size:20px">${target}°</b> (±3°)</div>
      <div id="sliderVal" style="font-size:28px;font-weight:800;color:#6ef2a5">50°</div>
      <input id="sliderInp" type="range" min="0" max="100" value="50" />
      <button id="sliderConfirm" class="btn-primary">Confirmar Calibração</button>
    `;
    container.appendChild(box);
    const inp = box.querySelector('#sliderInp');
    const valEl = box.querySelector('#sliderVal');
    inp.oninput = () => {
      const v = Number(inp.value);
      valEl.textContent = `${v}°`;
      valEl.style.color = Math.abs(v - target) <= 3 ? '#6ef2a5' : '#ff8c94';
    };
    box.querySelector('#sliderConfirm').onclick = () => {
      if (Math.abs(Number(inp.value) - target) <= 3) {
        finish();
      } else {
        window.SHIP_AUDIO.alarm();
      }
    };
  }

  function buildKeypad(container, finish) {
    let code = '';
    for (let i = 0; i < 4; i++) code += String(1 + Math.floor(Math.random() * 9));
    let typed = '';

    const top = document.createElement('div');
    top.innerHTML = `
      <div style="font-size:13px;color:#98aec9">Digite o código náutico:</div>
      <div style="font-size:26px;font-weight:900;letter-spacing:6px;color:#f4cd74;margin:4px 0">${code}</div>
      <div id="kpDisplay" style="font-size:22px;font-family:monospace;background:#0a1729;padding:8px;border-radius:8px;letter-spacing:8px;min-height:40px">____</div>
    `;
    container.appendChild(top);

    const grid = document.createElement('div');
    grid.className = 'keypad-grid';
    const disp = top.querySelector('#kpDisplay');

    for (let n = 1; n <= 9; n++) {
      const btn = document.createElement('button');
      btn.className = 'keypad-btn';
      btn.textContent = String(n);
      btn.onclick = () => {
        window.SHIP_AUDIO.click();
        typed += String(n);
        disp.textContent = typed.padEnd(4, '_');
        if (typed.length === 4) {
          if (typed === code) {
            disp.style.color = '#6ef2a5';
            setTimeout(finish, 220);
          } else {
            window.SHIP_AUDIO.alarm();
            disp.style.color = '#ff5c6c';
            setTimeout(() => {
              typed = '';
              disp.style.color = '#fff';
              disp.textContent = '____';
            }, 350);
          }
        }
      };
      grid.appendChild(btn);
    }
    container.appendChild(grid);
  }

  function buildSequence(container, finish) {
    const nums = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5);
    let nextExpected = 1;

    const p = document.createElement('p');
    p.style.fontSize = '13px';
    p.style.marginBottom = '10px';
    p.textContent = 'Clique nos botões em ordem crescente (1 até 6):';
    container.appendChild(p);

    const grid = document.createElement('div');
    grid.className = 'keypad-grid';
    nums.forEach(num => {
      const btn = document.createElement('button');
      btn.className = 'keypad-btn';
      btn.textContent = String(num);
      btn.onclick = () => {
        if (num === nextExpected) {
          window.SHIP_AUDIO.click();
          btn.style.background = '#1c7c54';
          btn.disabled = true;
          nextExpected++;
          if (nextExpected > 6) setTimeout(finish, 200);
        } else {
          window.SHIP_AUDIO.alarm();
        }
      };
      grid.appendChild(btn);
    });
    container.appendChild(grid);
  }

  function buildHold(container, finish) {
    let progress = 0;
    let holding = false;
    let rafId = null;

    container.innerHTML = `
      <p style="font-size:13px;margin-bottom:8px">Segure o botão abaixo até completar 100%:</p>
      <div class="hold-progress-bg"><div id="holdFill" class="hold-progress-fill"></div></div>
      <div id="holdPct" style="font-size:18px;font-weight:800;margin-bottom:12px">0%</div>
      <button id="holdBtn" class="btn-primary btn-big">⚙️ SEGURAR PARA EXECUTAR</button>
    `;
    const fill = container.querySelector('#holdFill');
    const pct = container.querySelector('#holdPct');
    const btn = container.querySelector('#holdBtn');

    const startHold = (e) => { e.preventDefault(); holding = true; };
    const endHold = () => { holding = false; };
    btn.addEventListener('mousedown', startHold);
    btn.addEventListener('touchstart', startHold);
    window.addEventListener('mouseup', endHold);
    window.addEventListener('touchend', endHold);

    function tick() {
      if (holding) {
        progress = Math.min(100, progress + 1.45);
        fill.style.width = `${progress}%`;
        pct.textContent = `${Math.floor(progress)}%`;
        if (progress >= 100) {
          finish();
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    activeCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mouseup', endHold);
      window.removeEventListener('touchend', endHold);
    };
  }

  return { openTaskMinigame };
})();
