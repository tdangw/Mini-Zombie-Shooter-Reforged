
import { Entity } from './Entity';
// Fix: Use character/Player to unify the Player class across the game systems
import { Player } from '../character/Player';
import { Zombie } from './Zombie';
import { CONFIG, TAU } from '../../constants';
import { Spark } from './Particles';

// --- BOMB (V) ---
export class BombProjectile extends Entity {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  life: number;
  maxLife: number;
  arcHeight: number = 150;
  bombType: 'explosive' | 'poison';
  
  constructor(x: number, y: number, targetX: number, targetY: number, type: 'explosive' | 'poison' = 'explosive') {
    super(x, y);
    this.startX = x;
    this.startY = y;
    this.targetX = targetX;
    this.targetY = targetY;
    this.maxLife = 0.6; // Flight time
    this.life = this.maxLife;
    this.bombType = type;
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) {
      this.active = false;
    }
  }

  // Helper to generate visual trails that Game can pick up
  getTrailPosition(): {x: number, y: number} | null {
    if (Math.random() < 0.5) {
       const progress = 1 - (this.life / this.maxLife);
       const curX = this.startX + (this.targetX - this.startX) * progress;
       const curY = this.startY + (this.targetY - this.startY) * progress;
       const height = Math.sin(progress * Math.PI) * this.arcHeight;
       return { x: curX, y: curY - height };
    }
    return null;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const progress = 1 - (this.life / this.maxLife); // 0 to 1
    
    // Linear interpolation for X/Y
    const curX = this.startX + (this.targetX - this.startX) * progress;
    const curY = this.startY + (this.targetY - this.startY) * progress;

    // Arc for height (Z-axis visual)
    const height = Math.sin(progress * Math.PI) * this.arcHeight;

    // Shadow on ground
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(curX, curY, 6, 3, 0, 0, TAU);
    ctx.fill();

    // Bomb body
    ctx.fillStyle = this.bombType === 'poison' ? '#84cc16' : '#fb923c'; // Green or Orange
    ctx.beginPath();
    ctx.arc(curX, curY - height, 6, 0, TAU);
    ctx.fill();

    // Little fuse spark
    if (this.bombType === 'explosive' && Math.random() < 0.3) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(curX, curY - height - 2, 2, 2);
    }
    
    // Target marker
    if (progress < 0.95) {
      ctx.strokeStyle = this.bombType === 'poison' ? 'rgba(132, 204, 22, 0.5)' : 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      // Radius depends on type logic, here visualized roughly
      const rad = this.bombType === 'poison' ? 180 : 260; 
      ctx.arc(this.targetX, this.targetY, rad, 0, TAU); 
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

// --- MEDIC DRONE (Z) ---
export class MedicDrone extends Entity {
  life: number = 12;
  healCooldown: number = 0;
  maxHealCooldown: number = 1.5;
  timeAlive: number = 0; // Track time for orbit
  player: Player;
  isHealing: boolean = false; // For visual

  constructor(x: number, y: number, player: Player) {
    super(x, y);
    this.player = player;
  }

  update(dt: number) {
    const player = this.player;
    this.life -= dt;
    this.timeAlive += dt;
    this.isHealing = false;
    
    if (this.life <= 0) {
      this.active = false;
      return;
    }

    const tx = player.x + Math.cos(this.timeAlive * 2) * 40;
    const ty = player.y + Math.sin(this.timeAlive * 2.5) * 30 - 20;
    
    // Smooth follow
    this.x += (tx - this.x) * 4 * dt;
    this.y += (ty - this.y) * 4 * dt;

    if (this.healCooldown > 0) {
      this.healCooldown -= dt;
    }
  }

  triggerHeal() {
    this.healCooldown = this.maxHealCooldown;
    this.isHealing = true;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const bob = Math.sin(this.timeAlive * 5) * 5;
    
    // Visual Beam (Only when healing)
    if (this.isHealing) {
      ctx.save();
      ctx.strokeStyle = CONFIG.COLORS.GOOD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y + bob);
      ctx.lineTo(this.player.x, this.player.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y + bob);
    
    // Body
    ctx.fillStyle = CONFIG.COLORS.GOOD;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.fill();

    // Cross
    ctx.strokeStyle = '#bbf7d0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
    ctx.moveTo(0, -10); ctx.lineTo(0, 10);
    ctx.stroke();
    
    ctx.restore();
  }
}

// --- SENTRY TURRET (X) ---
export class SentryTurret extends Entity {
  life: number = 10;
  fireCooldown: number = 0;
  rateOfFire: number = 0.15;
  angle: number = 0;
  range: number = 320;
  zombies: Zombie[];

  constructor(x: number, y: number, zombies: Zombie[]) {
    super(x, y);
    this.radius = 12;
    this.zombies = zombies;
  }

  update(dt: number) {
    const zombies = this.zombies;
    this.life -= dt;
    this.fireCooldown -= dt;
    
    if (this.life <= 0) {
      this.active = false;
      return;
    }

    // Aim logic
    let closest: Zombie | null = null;
    let minDist = this.range * this.range;

    for (const z of zombies) {
      if (!z.active) continue;
      const dx = z.x - this.x;
      const dy = z.y - this.y;
      const distSq = dx*dx + dy*dy;
      if (distSq < minDist) {
        minDist = distSq;
        closest = z;
      }
    }

    if (closest) {
      this.angle = Math.atan2(closest.y - this.y, closest.x - this.x);
    } else {
      this.angle += dt; // Idle spin
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // Base
    ctx.fillStyle = '#334';
    ctx.fillRect(-12, -12, 24, 24);
    
    // Rotating Head
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fill();

    ctx.rotate(this.angle);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, -4, 20, 8);
    
    ctx.restore();

    // Range Circle (faint)
    ctx.strokeStyle = '#fbbf24';
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.range, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1.0;
  }
}

// --- DECOY (New Skill 6) ---
export class Decoy extends Entity {
  life: number = 6.0;
  
  constructor(x: number, y: number) {
    super(x,y);
    this.radius = 16;
  }
  
  update(dt: number) {
    this.life -= dt;
    if(this.life <= 0) this.active = false;
  }
  
  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    
    ctx.globalAlpha = 0.6 + Math.sin(Date.now() * 0.01) * 0.2;
    ctx.fillStyle = '#ec4899'; // Pink
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, TAU);
    ctx.fill();
    
    // Fake eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-5, -4, 4, 0, TAU);
    ctx.arc(5, -4, 4, 0, TAU);
    ctx.fill();
    
    // Smile
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI);
    ctx.stroke();
    
    ctx.restore();
  }
}
