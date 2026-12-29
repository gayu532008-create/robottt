// Game Entities: Player (Rogue Robot), Enemies, Turrets, Cameras, Boss, Lasers, Particles, EnergyCells

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function circleRectCollide(cx, cy, cr, r) {
  const closestX = clamp(cx, r.x, r.x + r.w);
  const closestY = clamp(cy, r.y, r.y + r.h);
  return dist(cx, cy, closestX, closestY) < cr;
}

class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.speed = 220;
    this.angle = 0;
    this.hp = 100;
    this.maxHp = 100;
    this.energy = 60;
    this.maxEnergy = 100;
    this.fireCooldown = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.shieldTimer = 0;
    this.empAnim = 0;
    this.walkPhase = 0;
    this.invulnTimer = 0;
    this.muzzleFlash = 0;
  }

  update(dt, keys, mouse, obstacles, doors) {
    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

    const moving = dx !== 0 || dy !== 0;
    if (moving) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      this.walkPhase += dt * 12;
    }

    const currentSpeed = this.dashTimer > 0 ? this.speed * 2.5 : this.speed;
    const vx = dx * currentSpeed * dt;
    const vy = dy * currentSpeed * dt;

    // Move X with collision
    this.x = clamp(this.x + vx, 24 + this.radius, 1200 - 24 - this.radius);
    if (this.collides(obstacles, doors)) {
      this.x -= vx;
    }

    // Move Y with collision
    this.y = clamp(this.y + vy, 24 + this.radius, 720 - 24 - this.radius);
    if (this.collides(obstacles, doors)) {
      this.y -= vy;
    }

    this.angle = Math.atan2(mouse.y - this.y, mouse.x - this.x);

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.shieldTimer > 0) this.shieldTimer -= dt;
    if (this.empAnim > 0) this.empAnim -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.muzzleFlash > 0) this.muzzleFlash -= dt;

    // Passive energy trickle
    this.energy = Math.min(this.maxEnergy, this.energy + dt * 2.5);
  }

  collides(obstacles, doors) {
    for (const o of obstacles) {
      if (circleRectCollide(this.x, this.y, this.radius, o)) return true;
    }
    for (const d of doors) {
      if (d.locked && circleRectCollide(this.x, this.y, this.radius, d)) return true;
    }
    return false;
  }

  takeDamage(amount) {
    if (this.invulnTimer > 0) return false;
    if (this.shieldTimer > 0) {
      amount *= 0.25;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.2;
    return true;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // EMP ring animation
    if (this.empAnim > 0) {
      const p = 1 - this.empAnim / 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, 20 + p * 170, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 229, 255, ${1 - p})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Overcharge Shield
    if (this.shieldTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.rotate(this.angle);

    // Animated treads / thruster glow
    const treadOffset = Math.sin(this.walkPhase) * 2.5;
    ctx.fillStyle = '#1b2d42';
    ctx.fillRect(-15, -15 + treadOffset * 0.4, 26, 6);
    ctx.fillRect(-15, 9 - treadOffset * 0.4, 26, 6);

    // Thruster flame when dashing
    if (this.dashTimer > 0) {
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-28 - Math.random() * 8, 0);
      ctx.lineTo(-16, 6);
      ctx.closePath();
      ctx.fill();
    }

    // Rogue Robot Chassis
    ctx.fillStyle = this.invulnTimer > 0 ? '#ffffff' : '#00b4d8';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#90e0ef';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Shoulder armor plates & status LED
    ctx.fillStyle = '#023e8a';
    ctx.fillRect(-10, -14, 12, 5);
    ctx.fillRect(-10, 9, 12, 5);
    ctx.fillStyle = '#38ef7d';
    ctx.beginPath();
    ctx.arc(-8, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Visor
    ctx.fillStyle = '#03045e';
    ctx.fillRect(2, -7, 10, 14);
    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(6, -5, 4, 10);

    // Laser Cannon Barrel
    ctx.fillStyle = '#caf0f8';
    ctx.fillRect(10, -3, 14, 6);

    // Muzzle flash animation
    if (this.muzzleFlash > 0) {
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.arc(26, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

class Laser {
  constructor(x, y, angle, speed, damage, fromPlayer = true, color = null) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.damage = damage;
    this.fromPlayer = fromPlayer;
    this.radius = fromPlayer ? 4 : 5;
    this.color = color || (fromPlayer ? '#00f5d4' : '#ff4d6d');
    this.alive = true;
  }

  update(dt, obstacles, doors) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < 24 || this.x > 1176 || this.y < 24 || this.y > 696) {
      this.alive = false;
      return;
    }
    for (const o of obstacles) {
      if (circleRectCollide(this.x, this.y, this.radius, o)) {
        this.alive = false;
        return;
      }
    }
    for (const d of doors) {
      if (d.locked && circleRectCollide(this.x, this.y, this.radius, d)) {
        this.alive = false;
        return;
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Enemy {
  constructor(x, y, type = 'patrol') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.angle = 0;
    this.stunTimer = 0;
    this.fireCooldown = 0.6 + Math.random() * 0.8;
    this.patrolDir = Math.random() * Math.PI * 2;
    this.patrolTimer = 1.5;

    if (type === 'heavy') {
      this.radius = 20;
      this.hp = 90;
      this.maxHp = 90;
      this.speed = 65;
      this.color = '#ff6b35';
      this.fireRate = 1.2;
      this.damage = 16;
    } else if (type === 'drone') {
      this.radius = 13;
      this.hp = 35;
      this.maxHp = 35;
      this.speed = 135;
      this.color = '#f72585';
      this.fireRate = 0.95;
      this.damage = 10;
    } else {
      this.radius = 15;
      this.hp = 55;
      this.maxHp = 55;
      this.speed = 95;
      this.color = '#ff9f1c';
      this.fireRate = 1.3;
      this.damage = 12;
    }
  }

  update(dt, player, alertActive, obstacles, doors, lasers) {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }

    const d = dist(this.x, this.y, player.x, player.y);
    const seesPlayer = d < 320 || alertActive;

    if (seesPlayer) {
      this.angle = Math.atan2(player.y - this.y, player.x - this.x);
      if (d > 150) {
        const vx = Math.cos(this.angle) * this.speed * dt;
        const vy = Math.sin(this.angle) * this.speed * dt;
        this.x = clamp(this.x + vx, 24 + this.radius, 1176 - this.radius);
        if (this.collides(obstacles, doors)) this.x -= vx;
        this.y = clamp(this.y + vy, 24 + this.radius, 696 - this.radius);
        if (this.collides(obstacles, doors)) this.y -= vy;
      }

      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0 && d < 380) {
        this.fireCooldown = this.fireRate;
        const spread = this.type === 'heavy' ? [-0.14, 0.14] : [0];
        for (const offset of spread) {
          lasers.push(new Laser(
            this.x + Math.cos(this.angle + offset) * (this.radius + 4),
            this.y + Math.sin(this.angle + offset) * (this.radius + 4),
            this.angle + offset,
            this.type === 'drone' ? 430 : 360,
            this.damage,
            false
          ));
        }
        window.sound.enemyLaser();
      }
    } else {
      this.patrolTimer -= dt;
      if (this.patrolTimer <= 0) {
        this.patrolDir += (Math.random() - 0.5) * 2.2;
        this.patrolTimer = 1.5 + Math.random() * 1.5;
      }
      this.angle = this.patrolDir;
      const vx = Math.cos(this.patrolDir) * (this.speed * 0.5) * dt;
      const vy = Math.sin(this.patrolDir) * (this.speed * 0.5) * dt;
      this.x = clamp(this.x + vx, 24 + this.radius, 1176 - this.radius);
      if (this.collides(obstacles, doors)) {
        this.x -= vx;
        this.patrolDir += Math.PI * 0.7;
      }
      this.y = clamp(this.y + vy, 24 + this.radius, 696 - this.radius);
      if (this.collides(obstacles, doors)) {
        this.y -= vy;
        this.patrolDir += Math.PI * 0.7;
      }
    }
  }

  collides(obstacles, doors) {
    for (const o of obstacles) {
      if (circleRectCollide(this.x, this.y, this.radius, o)) return true;
    }
    for (const d of doors) {
      if (d.locked && circleRectCollide(this.x, this.y, this.radius, d)) return true;
    }
    return false;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.hp < this.maxHp * 0.5) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 190, 11, 0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.rotate(this.angle);

    ctx.fillStyle = this.stunTimer > 0 ? '#6c757d' : this.color;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d1e2c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Eye / gun
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -3, this.radius - 2, 6);
    ctx.restore();

    // HP bar
    if (this.hp < this.maxHp) {
      const w = this.radius * 2;
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(this.x - w / 2, this.y - this.radius - 10, w, 4);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(this.x - w / 2, this.y - this.radius - 10, w * (this.hp / this.maxHp), 4);
    }
  }
}

class Turret {
  constructor(x, y, range = 260, fireRate = 1.3) {
    this.x = x;
    this.y = y;
    this.range = range;
    this.fireRate = fireRate;
    this.fireCooldown = 0.5;
    this.angle = 0;
    this.hp = 70;
    this.maxHp = 70;
    this.radius = 16;
    this.stunTimer = 0;
  }

  update(dt, player, lasers) {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }
    const d = dist(this.x, this.y, player.x, player.y);
    if (d <= this.range) {
      this.angle = Math.atan2(player.y - this.y, player.x - this.x);
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0) {
        this.fireCooldown = this.fireRate;
        lasers.push(new Laser(
          this.x + Math.cos(this.angle) * 20,
          this.y + Math.sin(this.angle) * 20,
          this.angle,
          410,
          12,
          false,
          '#ffbe0b'
        ));
        window.sound.enemyLaser();
      }
    } else {
      this.angle += dt * 0.6;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = '#2b2d42';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.stunTimer > 0 ? '#00e5ff' : '#ffbe0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.rotate(this.angle);
    // Targeting laser sightline
    if (this.stunTimer <= 0) {
      ctx.strokeStyle = 'rgba(255, 190, 11, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(140, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffbe0b';
    ctx.fillRect(0, -4, 20, 8);
    ctx.restore();

    if (this.hp < this.maxHp) {
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(this.x - 16, this.y - 24, 32, 4);
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(this.x - 16, this.y - 24, 32 * (this.hp / this.maxHp), 4);
    }
  }
}

class SecurityCamera {
  constructor(x, y, baseAngle, sweep, speed, range) {
    this.x = x;
    this.y = y;
    this.baseAngle = baseAngle;
    this.sweep = sweep;
    this.speed = speed;
    this.range = range;
    this.time = Math.random() * 10;
    this.angle = baseAngle;
    this.disabledTimer = 0;
  }

  update(dt, player) {
    if (this.disabledTimer > 0) {
      this.disabledTimer -= dt;
      return false;
    }
    this.time += dt * this.speed;
    this.angle = this.baseAngle + Math.sin(this.time) * this.sweep;

    const d = dist(this.x, this.y, player.x, player.y);
    if (d < this.range) {
      const aToPlayer = Math.atan2(player.y - this.y, player.x - this.x);
      let diff = aToPlayer - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 0.35) {
        return true; // Detected!
      }
    }
    return false;
  }

  draw(ctx, alertActive) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.disabledTimer <= 0) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, this.range, this.angle - 0.35, this.angle + 0.35);
      ctx.closePath();
      ctx.fillStyle = alertActive ? 'rgba(255, 77, 109, 0.18)' : 'rgba(255, 214, 10, 0.11)';
      ctx.fill();
    }
    ctx.fillStyle = this.disabledTimer > 0 ? '#555' : '#ffd60a';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    if (this.disabledTimer <= 0) {
      ctx.fillStyle = alertActive ? '#ff4d6d' : '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.cos(this.angle) * 4, Math.sin(this.angle) * 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

class BossRobot {
  constructor(x, y, hp = 550) {
    this.x = x;
    this.y = y;
    this.radius = 34;
    this.hp = hp;
    this.maxHp = hp;
    this.angle = Math.PI;
    this.fireCooldown = 1.0;
    this.spiralAngle = 0;
    this.movePhase = 0;
    this.stunTimer = 0;
  }

  update(dt, player, lasers) {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }
    this.movePhase += dt * 1.4;
    this.y = 360 + Math.sin(this.movePhase) * 160;
    this.angle = Math.atan2(player.y - this.y, player.x - this.x);

    const rage = this.hp < this.maxHp * 0.5;
    this.fireCooldown -= dt;
    if (this.fireCooldown <= 0) {
      this.fireCooldown = rage ? 0.55 : 0.85;
      // Aimed 3-way burst
      for (let i = -1; i <= 1; i++) {
        lasers.push(new Laser(
          this.x + Math.cos(this.angle) * 34,
          this.y + Math.sin(this.angle) * 34,
          this.angle + i * 0.22,
          390,
          15,
          false,
          '#ff006e'
        ));
      }
      if (rage) {
        this.spiralAngle += 0.5;
        for (let k = 0; k < 4; k++) {
          lasers.push(new Laser(
            this.x,
            this.y,
            this.spiralAngle + (k * Math.PI) / 2,
            280,
            12,
            false,
            '#ffbe0b'
          ));
        }
      }
      window.sound.enemyLaser();
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.hp < this.maxHp * 0.5) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 190, 11, 0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.rotate(this.angle);

    // Outer armor
    ctx.fillStyle = this.stunTimer > 0 ? '#6c757d' : '#9b0036';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Core glow
    ctx.fillStyle = '#ffbe0b';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    // Twin cannons
    ctx.fillStyle = '#e2f1ff';
    ctx.fillRect(14, -18, 24, 8);
    ctx.fillRect(14, 10, 24, 8);

    ctx.restore();
  }
}

class EnergyCell {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 9;
    this.collected = false;
    this.pulse = Math.random() * Math.PI * 2;
  }

  draw(ctx, dt) {
    if (this.collected) return;
    this.pulse += dt * 4;
    const r = this.radius + Math.sin(this.pulse) * 2;
    ctx.save();
    ctx.fillStyle = '#38ef7d';
    ctx.shadowColor = '#38ef7d';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 140;
    this.vx = Math.cos(a) * s;
    this.vy = Math.sin(a) * s;
    this.life = 0.25 + Math.random() * 0.25;
    this.maxLife = this.life;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  draw(ctx) {
    ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x - 2, this.y - 2, 4, 4);
    ctx.globalAlpha = 1;
  }
}

window.Entities = {
  Player,
  Laser,
  Enemy,
  Turret,
  SecurityCamera,
  BossRobot,
  EnergyCell,
  Particle,
  dist,
  circleRectCollide
};
