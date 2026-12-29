// Main Game Controller for ROGUE UNIT // Defence Shutdown
(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const { Player, Laser, Enemy, Turret, SecurityCamera, BossRobot, EnergyCell, Particle, dist, circleRectCollide } = window.Entities;

  const screens = {
    title: document.getElementById('title-screen'),
    pause: document.getElementById('pause-screen'),
    level: document.getElementById('level-screen'),
    gameover: document.getElementById('gameover-screen'),
    victory: document.getElementById('victory-screen'),
    hack: document.getElementById('hack-modal')
  };

  let state = 'title'; // title, playing, paused, hacking, levelComplete, gameover, victory
  let currentLevelIdx = 0;
  let levelData = null;
  let player = null;
  let enemies = [];
  let turrets = [];
  let cameras = [];
  let boss = null;
  let lasers = [];
  let particles = [];
  let energyCells = [];
  let obstacles = [];
  let movingBarriers = [];
  let electricTraps = [];
  let accessCards = [];
  let doors = [];
  let terminals = [];
  let waves = [];

  let alertActive = false;
  let alertTimer = 0;
  let waveBannerTimer = 0;
  let hackedNodesCount = 0;
  let kills = 0;
  let lastTime = 0;

  const keys = {};
  const mouse = { x: 600, y: 360, down: false };

  // Hacking state
  let activeTerminal = null;
  let hackSeq = [];
  let hackIndex = 0;
  const HACK_KEYS = ['W', 'A', 'S', 'D', 'E', 'Q'];

  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    if (name && screens[name]) screens[name].classList.add('active');
  }

  function loadLevel(idx) {
    currentLevelIdx = idx;
    const template = window.LEVELS[idx];
    levelData = template;
    player = new Player(template.playerStart.x, template.playerStart.y);

    obstacles = template.obstacles.map(o => ({ ...o }));
    movingBarriers = (template.movingBarriers || []).map(b => ({ ...b }));
    electricTraps = (template.electricTraps || []).map(t => ({ ...t }));
    accessCards = (template.accessCards || []).map(c => ({ ...c, collected: false }));
    doors = template.doors.map(d => ({ ...d }));
    terminals = template.terminals.map(t => ({ ...t, hacked: false }));
    cameras = template.cameras.map(c => new SecurityCamera(c.x, c.y, c.angle, c.sweep, c.speed, c.range));
    turrets = template.turrets.map(t => new Turret(t.x, t.y, t.range, t.fireRate));
    enemies = template.enemies.map(e => new Enemy(e.x, e.y, e.type));
    energyCells = template.energyCells.map(c => new EnergyCell(c.x, c.y));
    boss = template.boss ? new BossRobot(template.boss.x, template.boss.y, template.boss.hp) : null;
    waves = template.waves.map(w => ({ ...w, triggered: false }));

    lasers = [];
    particles = [];
    alertActive = false;
    alertTimer = 0;
    hackedNodesCount = 0;
    state = 'playing';
    showScreen(null);
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      particles.push(new Particle(x, y, color));
    }
  }

  function triggerAlert() {
    if (!alertActive) {
      window.sound.alarm();
    }
    alertActive = true;
    alertTimer = 10;
    for (const w of waves) {
      if (w.trigger === 'alert' && !w.triggered) {
        w.triggered = true;
        waveBannerTimer = 3.0;
        w.enemies.forEach(e => enemies.push(new Enemy(e.x, e.y, e.type)));
      }
    }
  }

  function startHacking(term) {
    if (term.requiresBossDead && boss && boss.hp > 0) {
      return; // Cannot hack master terminal until boss is destroyed
    }
    activeTerminal = term;
    hackSeq = [];
    const len = levelData.isControlRoom ? 6 : 4;
    for (let i = 0; i < len; i++) {
      hackSeq.push(HACK_KEYS[Math.floor(Math.random() * HACK_KEYS.length)]);
    }
    hackIndex = 0;
    state = 'hacking';
    document.getElementById('hack-target-name').textContent = term.label;
    renderHackUI();
    showScreen('hack');
  }

  function renderHackUI() {
    const container = document.getElementById('hack-sequence');
    container.innerHTML = '';
    hackSeq.forEach((k, i) => {
      const div = document.createElement('div');
      div.className = 'hack-key' + (i < hackIndex ? ' done' : i === hackIndex ? ' active' : '');
      div.textContent = k;
      div.addEventListener('click', () => processHackInput(k));
      container.appendChild(div);
    });
    const pct = (hackIndex / hackSeq.length) * 100;
    document.getElementById('hack-progress-fill').style.width = `${pct}%`;
  }

  function processHackInput(keyChar) {
    if (state !== 'hacking') return;
    const expected = hackSeq[hackIndex];
    if (keyChar.toUpperCase() === expected) {
      hackIndex++;
      window.sound.hackKey();
      renderHackUI();
      if (hackIndex >= hackSeq.length) {
        completeHack();
      }
    } else {
      hackIndex = 0;
      window.sound.hit();
      const seqEl = document.getElementById('hack-sequence');
      seqEl.style.transform = 'translateX(6px)';
      setTimeout(() => { seqEl.style.transform = ''; }, 90);
      renderHackUI();
    }
  }

  function completeHack() {
    activeTerminal.hacked = true;
    hackedNodesCount++;
    window.sound.hackSuccess();
    showScreen(null);
    state = 'playing';

    if (activeTerminal.unlocks === 'victory') {
      alertActive = false;
      turrets = [];
      cameras = [];
      enemies = [];
      state = 'victory';
      window.sound.victory();
      document.getElementById('victory-stats').textContent =
        `Central AI Core neutralized. Enemies destroyed: ${kills}. All facility defences are offline.`;
      showScreen('victory');
      return;
    }

    // Unlock matching door
    for (const d of doors) {
      if (d.id === activeTerminal.unlocks) {
        const req = d.requiredNodes || 1;
        if (hackedNodesCount >= req) {
          d.locked = false;
          window.sound.doorUnlock();
        }
      }
    }
    activeTerminal = null;
  }

  function useEMP() {
    if (player.energy < 25) return;
    player.energy -= 25;
    player.empAnim = 0.4;
    window.sound.emp();
    enemies.forEach(e => {
      if (dist(player.x, player.y, e.x, e.y) < 190) {
        e.stunTimer = 3.5;
        e.hp -= 15;
      }
    });
    turrets.forEach(t => {
      if (dist(player.x, player.y, t.x, t.y) < 190) {
        t.stunTimer = 4.0;
      }
    });
    cameras.forEach(c => {
      if (dist(player.x, player.y, c.x, c.y) < 210) {
        c.disabledTimer = 6.0;
      }
    });
    if (boss && dist(player.x, player.y, boss.x, boss.y) < 210) {
      boss.stunTimer = 1.5;
      boss.hp -= 20;
    }
  }

  function useDash() {
    if (player.energy < 15 || player.dashCooldown > 0) return;
    player.energy -= 15;
    player.dashTimer = 0.22;
    player.dashCooldown = 0.6;
    spawnParticles(player.x, player.y, '#00e5ff', 8);
    window.sound.dash();
  }

  function useShield() {
    if (player.energy < 30 || player.shieldTimer > 0) return;
    player.energy -= 30;
    player.shieldTimer = 4.5;
    window.sound.shield();
  }

  function update(dt) {
    if (state !== 'playing') return;

    player.update(dt, keys, mouse, obstacles.concat(movingBarriers), doors);

    // Update moving barriers & electric traps
    for (const b of movingBarriers) {
      b.y += b.speed * b.dir * dt;
      if (b.y <= b.minY) { b.y = b.minY; b.dir = 1; }
      if (b.y >= b.maxY) { b.y = b.maxY; b.dir = -1; }
    }
    for (const trap of electricTraps) {
      trap.timer += dt;
      trap.active = Math.floor(trap.timer / 2.2) % 2 === 0;
      if (trap.active && circleRectCollide(player.x, player.y, player.radius, trap)) {
        if (player.takeDamage(12)) {
          window.sound.hit();
          spawnParticles(player.x, player.y, '#ffbe0b', 6);
        }
      }
    }

    // Fire player laser
    if (mouse.down && player.fireCooldown <= 0) {
      player.fireCooldown = 0.16;
      player.muzzleFlash = 0.06;
      lasers.push(new Laser(
        player.x + Math.cos(player.angle) * 20,
        player.y + Math.sin(player.angle) * 20,
        player.angle,
        560,
        20,
        true
      ));
      window.sound.laser();
    }

    // Access cards
    for (const card of accessCards) {
      if (!card.collected && dist(player.x, player.y, card.x, card.y) < player.radius + 14) {
        card.collected = true;
        window.sound.pickup();
        spawnParticles(card.x, card.y, '#ffd60a', 10);
      }
    }

    // Energy cells
    for (const c of energyCells) {
      if (!c.collected && dist(player.x, player.y, c.x, c.y) < player.radius + c.radius + 4) {
        c.collected = true;
        player.energy = Math.min(player.maxEnergy, player.energy + 35);
        player.hp = Math.min(player.maxHp, player.hp + 15);
        window.sound.pickup();
        spawnParticles(c.x, c.y, '#38ef7d', 8);
      }
    }

    // Cameras
    let detected = false;
    for (const cam of cameras) {
      if (cam.update(dt, player)) detected = true;
    }
    if (detected) triggerAlert();
    if (alertActive) {
      alertTimer -= dt;
      if (alertTimer <= 0) alertActive = false;
    }
    if (waveBannerTimer > 0) waveBannerTimer -= dt;

    // Enemies & Turrets
    enemies.forEach(e => e.update(dt, player, alertActive, obstacles, doors, lasers));
    turrets.forEach(t => t.update(dt, player, lasers));

    // Boss
    if (boss && boss.hp > 0) {
      boss.update(dt, player, lasers);
      if (boss.hp < boss.maxHp * 0.5) {
        for (const w of waves) {
          if (w.trigger === 'bossHalf' && !w.triggered) {
            w.triggered = true;
            w.enemies.forEach(e => enemies.push(new Enemy(e.x, e.y, e.type)));
          }
        }
      }
    }

    // Lasers
    for (const l of lasers) {
      l.update(dt, obstacles, doors);
      if (!l.alive) continue;

      if (l.fromPlayer) {
        for (const e of enemies) {
          if (dist(l.x, l.y, e.x, e.y) < l.radius + e.radius) {
            e.hp -= l.damage;
            l.alive = false;
            window.sound.hit();
            spawnParticles(l.x, l.y, '#ff9f1c', 5);
            break;
          }
        }
        if (l.alive) {
          for (const t of turrets) {
            if (dist(l.x, l.y, t.x, t.y) < l.radius + t.radius) {
              t.hp -= l.damage;
              l.alive = false;
              window.sound.hit();
              spawnParticles(l.x, l.y, '#ffbe0b', 5);
              break;
            }
          }
        }
        if (l.alive && boss && boss.hp > 0 && dist(l.x, l.y, boss.x, boss.y) < l.radius + boss.radius) {
          boss.hp = Math.max(0, boss.hp - l.damage);
          l.alive = false;
          window.sound.hit();
          spawnParticles(l.x, l.y, '#ff006e', 6);
          if (boss.hp <= 0) {
            window.sound.explosion();
            spawnParticles(boss.x, boss.y, '#ffbe0b', 35);
            kills++;
          }
        }
      } else {
        if (dist(l.x, l.y, player.x, player.y) < l.radius + player.radius) {
          if (player.takeDamage(l.damage)) {
            window.sound.hit();
            spawnParticles(player.x, player.y, '#00e5ff', 6);
          }
          l.alive = false;
        }
      }
    }

    // Cleanup dead entities
    lasers = lasers.filter(l => l.alive);
    enemies = enemies.filter(e => {
      if (e.hp <= 0) {
        kills++;
        window.sound.explosion();
        spawnParticles(e.x, e.y, e.color, 14);
        return false;
      }
      return true;
    });
    turrets = turrets.filter(t => {
      if (t.hp <= 0) {
        kills++;
        window.sound.explosion();
        spawnParticles(t.x, t.y, '#ffbe0b', 14);
        return false;
      }
      return true;
    });

    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => p.life > 0);

    // Check player death
    if (player.hp <= 0) {
      state = 'gameover';
      window.sound.explosion();
      showScreen('gameover');
      return;
    }

    // Check exit door
    for (const d of doors) {
      if (!d.locked && circleRectCollide(player.x, player.y, player.radius + 4, d)) {
        state = 'levelComplete';
        window.sound.victory();
        document.getElementById('level-complete-title').textContent = `${levelData.name} CLEARED`;
        document.getElementById('level-complete-stats').textContent =
          `Hull Integrity: ${Math.ceil(player.hp)}% | Enemies Neutralized: ${kills}`;
        showScreen('level');
        return;
      }
    }
  }

  function drawLabEnvironment() {
    ctx.fillStyle = levelData.isControlRoom ? '#0d0916' : '#0a121e';
    ctx.fillRect(0, 0, 1200, 720);

    // Lab floor grid
    ctx.strokeStyle = levelData.isControlRoom ? 'rgba(180, 40, 110, 0.14)' : 'rgba(0, 180, 216, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 24; x < 1176; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 696);
      ctx.stroke();
    }
    for (let y = 24; y < 696; y += 48) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(1176, y);
      ctx.stroke();
    }

    // Lab floor sector watermark & conduit lines
    ctx.fillStyle = 'rgba(0, 229, 255, 0.05)';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SECTOR 0${levelData.id}`, 600, 375);

    if (levelData.isControlRoom) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 0, 110, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(1090, 360, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer Lab Walls
    ctx.strokeStyle = alertActive ? '#ff4d6d' : '#1e3a5f';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 1160, 680);

    // Obstacles
    for (const o of obstacles) {
      ctx.fillStyle = o.type === 'wall' ? '#16263b' : '#1f334d';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = '#335c85';
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    }

    // Moving barriers
    for (const b of movingBarriers) {
      ctx.fillStyle = '#2d1b3d';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#f72585';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }

    // Electric traps
    for (const trap of electricTraps) {
      ctx.fillStyle = trap.active ? 'rgba(255, 190, 11, 0.28)' : 'rgba(100, 116, 139, 0.15)';
      ctx.fillRect(trap.x, trap.y, trap.w, trap.h);
      ctx.strokeStyle = trap.active ? '#ffbe0b' : '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(trap.x, trap.y, trap.w, trap.h);
    }

    // Access cards
    for (const card of accessCards) {
      if (card.collected) continue;
      ctx.save();
      ctx.fillStyle = '#ffd60a';
      ctx.fillRect(card.x - 10, card.y - 7, 20, 14);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(card.x - 10, card.y - 7, 20, 14);
      ctx.restore();
    }

    // Doors
    for (const d of doors) {
      ctx.fillStyle = d.locked ? 'rgba(255, 77, 109, 0.35)' : 'rgba(56, 239, 125, 0.35)';
      ctx.fillRect(d.x, d.y, d.w, d.h);
      ctx.strokeStyle = d.locked ? '#ff4d6d' : '#38ef7d';
      ctx.lineWidth = 3;
      ctx.strokeRect(d.x, d.y, d.w, d.h);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.locked ? 'LOCKED' : 'EXIT', d.x + d.w / 2, d.y + d.h / 2 + 4);
    }

    // Terminals
    for (const t of terminals) {
      ctx.save();
      ctx.fillStyle = t.hacked ? '#38ef7d' : '#00e5ff';
      ctx.fillRect(t.x - 14, t.y - 14, 28, 28);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x - 14, t.y - 14, 28, 28);

      if (!t.hacked && dist(player.x, player.y, t.x, t.y) < 55) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        const msg = t.requiresBossDead && boss && boss.hp > 0 ? 'DESTROY BOSS FIRST' : 'PRESS [E] TO HACK';
        ctx.fillText(msg, t.x, t.y - 22);
      }
      ctx.restore();
    }
  }

  function drawHUD(dt) {
    // Flashing security alert border
    if (alertActive && Math.floor(Date.now() / 250) % 2 === 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.45)';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 1186, 706);
      ctx.restore();
    }

    if (waveBannerTimer > 0) {
      ctx.fillStyle = 'rgba(255, 77, 109, 0.9)';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WARNING: ENEMY REINFORCEMENT WAVE INBOUND', 600, 108);
    }

    // Top-left: Health & Energy
    ctx.fillStyle = 'rgba(8, 14, 24, 0.8)';
    ctx.fillRect(32, 32, 260, 74);
    ctx.strokeStyle = '#23456b';
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 32, 260, 74);

    ctx.fillStyle = '#e2f1ff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HULL: ${Math.ceil(player.hp)} / ${player.maxHp}   |   KILLS: ${kills}`, 44, 52);
    ctx.fillStyle = '#1b2838';
    ctx.fillRect(44, 58, 236, 10);
    const lowHpPulse = player.hp <= 30 && Math.floor(Date.now() / 200) % 2 === 0;
    ctx.fillStyle = player.hp > 30 ? '#00e5ff' : (lowHpPulse ? '#ff8fa3' : '#ff4d6d');
    ctx.fillRect(44, 58, 236 * (player.hp / player.maxHp), 10);

    ctx.fillStyle = '#e2f1ff';
    ctx.fillText(`ENERGY: ${Math.floor(player.energy)} / ${player.maxEnergy}`, 44, 84);
    ctx.fillStyle = '#1b2838';
    ctx.fillRect(44, 90, 236, 8);
    ctx.fillStyle = '#38ef7d';
    ctx.fillRect(44, 90, 236 * (player.energy / player.maxEnergy), 8);

    // Top-right: Sector & Objectives
    ctx.fillStyle = 'rgba(8, 14, 24, 0.8)';
    ctx.fillRect(850, 32, 318, 92);
    ctx.strokeStyle = alertActive ? '#ff4d6d' : '#23456b';
    ctx.strokeRect(850, 32, 318, 92);

    ctx.fillStyle = alertActive ? '#ff4d6d' : '#00e5ff';
    ctx.font = 'bold 12px sans-serif';
    const totalNodes = terminals.length;
    ctx.fillText(
      alertActive ? '!! SECURITY ALERT ACTIVE !!' : `${levelData.name} (${hackedNodesCount}/${totalNodes})`,
      862,
      52
    );

    ctx.fillStyle = '#b8d0e8';
    ctx.font = '11px sans-serif';
    levelData.objectives.forEach((obj, i) => {
      ctx.fillText(`• ${obj}`, 862, 72 + i * 16);
    });

    // Boss HP Bar
    if (boss && boss.hp > 0) {
      ctx.fillStyle = 'rgba(8, 14, 24, 0.85)';
      ctx.fillRect(380, 32, 440, 36);
      ctx.strokeStyle = '#ff006e';
      ctx.strokeRect(380, 32, 440, 36);
      ctx.fillStyle = '#ff4d6d';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BOSS // AEGIS-OMEGA (${Math.ceil(boss.hp)} HP)`, 600, 48);
      ctx.fillStyle = '#1b2838';
      ctx.fillRect(396, 54, 408, 8);
      ctx.fillStyle = '#ff006e';
      ctx.fillRect(396, 54, 408 * (boss.hp / boss.maxHp), 8);
    }

    // Bottom-left: Abilities bar
    ctx.fillStyle = 'rgba(8, 14, 24, 0.8)';
    ctx.fillRect(32, 656, 360, 32);
    ctx.fillStyle = '#9ab8d4';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('[Q] EMP (25E)   [SHIFT] DASH (15E)   [R] SHIELD (30E)   [E] HACK', 44, 676);
  }

  function render(dt) {
    if (!levelData) return;
    drawLabEnvironment();
    energyCells.forEach(c => c.draw(ctx, dt));
    cameras.forEach(c => c.draw(ctx, alertActive));
    turrets.forEach(t => t.draw(ctx));
    enemies.forEach(e => e.draw(ctx));
    if (boss && boss.hp > 0) boss.draw(ctx);
    lasers.forEach(l => l.draw(ctx));
    player.draw(ctx);
    particles.forEach(p => p.draw(ctx));
    drawHUD(dt);
  }

  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0.016);
    lastTime = timestamp;
    update(dt);
    render(dt);
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;

    if (state === 'hacking') {
      if (e.code === 'Escape') {
        state = 'playing';
        showScreen(null);
      } else if (e.key && e.key.length === 1) {
        processHackInput(e.key);
      }
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state === 'playing') {
        state = 'paused';
        showScreen('pause');
      } else if (state === 'paused') {
        state = 'playing';
        showScreen(null);
      }
    }

    if (e.code === 'KeyM') {
      window.sound.toggleMute();
    }

    if (state === 'playing') {
      if (e.code === 'KeyQ') useEMP();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') useDash();
      if (e.code === 'KeyR') useShield();
      if (e.code === 'KeyE') {
        for (const t of terminals) {
          if (!t.hacked && dist(player.x, player.y, t.x, t.y) < 55) {
            startHacking(t);
            break;
          }
        }
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 1200;
    mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
  });

  canvas.addEventListener('mousedown', () => {
    mouse.down = true;
    window.sound.init();
  });

  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  // UI Buttons
  document.getElementById('btn-start').addEventListener('click', () => {
    kills = 0;
    window.sound.init();
    window.sound.startMusic();
    loadLevel(0);
  });
  document.getElementById('btn-resume').addEventListener('click', () => {
    state = 'playing';
    showScreen(null);
  });
  document.getElementById('btn-restart-pause').addEventListener('click', () => loadLevel(currentLevelIdx));
  document.getElementById('btn-menu-pause').addEventListener('click', () => {
    state = 'title';
    showScreen('title');
  });
  document.getElementById('btn-next-level').addEventListener('click', () => loadLevel(currentLevelIdx + 1));
  document.getElementById('btn-retry').addEventListener('click', () => loadLevel(currentLevelIdx));
  document.getElementById('btn-menu-gameover').addEventListener('click', () => {
    state = 'title';
    showScreen('title');
  });
  document.getElementById('btn-play-again').addEventListener('click', () => {
    kills = 0;
    loadLevel(0);
  });
  document.getElementById('btn-hack-cancel').addEventListener('click', () => {
    state = 'playing';
    showScreen(null);
  });

  requestAnimationFrame(loop);
})();
