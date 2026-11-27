
import { Entity } from './Entity';
import { TAU } from '../../constants';
// Fix: Use character/Player to unify the Player class across the game systems
import { Player } from '../character/Player';
import { Zombie } from './Zombie';

// --- BASIC PARTICLES ---

export class Bullet extends Entity {
  angle: number;
  speed: number;
  life: number = 2.0;
  damage: number = 10;
  radius: number = 4;
  color: string;
  isEnemy: boolean = false;
  isCrit: boolean = false;
  pierce: number = 0;
  homing?: Entity;
  isHeal: boolean = false;
  
  // Elemental
  damageType?: 'physical' | 'fire' | 'ice' | 'shock' | 'poison';
  isPoison?: boolean;

  constructor(x: number, y: number, angle: number, speed: number, life: number, color: string) {
    super(x, y);
    this.angle = angle;
    this.speed = speed;
    this.life = life;
    this.color = color;
  }

  update(dt: number) {
    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;
    this.life -= dt;
    if (this.life <= 0) this.active = false;
    
    if (this.homing && this.homing.active) {
        const targetAngle = Math.atan2(this.homing.y - this.y, this.homing.x - this.x);
        const diff = targetAngle - this.angle;
        // Normalize angle difference
        let d = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.angle += d * 5 * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 5;
    
    ctx.beginPath();
    
    if (this.damageType === 'fire') {
        // Fire shape
        ctx.arc(0, 0, this.radius, 0, TAU);
        ctx.moveTo(0, -this.radius); ctx.lineTo(-this.radius*2, 0); ctx.lineTo(0, this.radius);
    } else if (this.damageType === 'poison' || this.isPoison) {
        // Globule shape
        ctx.ellipse(0, 0, this.radius * 1.5, this.radius, 0, 0, TAU);
    } else {
        // Standard bullet
        ctx.arc(0, 0, this.radius, 0, TAU);
        // Trail
        ctx.globalAlpha = 0.3;
        ctx.fillRect(-this.radius * 4, -this.radius/2, this.radius * 4, this.radius);
    }
    
    ctx.fill();
    ctx.restore();
  }
}

export class Spark extends Entity {
  vx: number;
  vy: number;
  life: number;
  color: string;
  
  constructor(x: number, y: number, color: string) {
    super(x, y);
    const angle = Math.random() * TAU;
    const speed = Math.random() * 100 + 50;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = 0.5 + Math.random() * 0.5;
    this.color = color;
  }

  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalAlpha = this.life;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, 2, 2);
    ctx.globalAlpha = 1.0;
  }
}

export class TextFloater extends Entity {
  text: string;
  life: number = 1.2; // Tăng thời gian sống một chút để dễ đọc
  color: string;
  offsetY: number = 0;
  fontSize: number;

  constructor(x: number, y: number, text: string, color: string, fontSize: number = 14) {
    super(x, y);
    this.text = text;
    this.color = color;
    this.fontSize = fontSize;
  }

  update(dt: number) {
    this.life -= dt;
    this.offsetY -= dt * 25; // Bay lên nhanh hơn một chút
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.life);
    ctx.fillStyle = this.color;
    ctx.font = `900 ${this.fontSize}px monospace`; // Font dày hơn
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3; // Viền đen dày hơn để tách biệt khỏi vụ nổ
    ctx.textAlign = 'center';
    ctx.strokeText(this.text, this.x, this.y + this.offsetY);
    ctx.fillText(this.text, this.x, this.y + this.offsetY);
    ctx.restore();
  }
}

// --- EFFECT ENTITIES ---

export class WarpEffect extends Entity {
  life: number = 0.8;
  maxLife: number = 0.8;
  target?: Entity;
  
  constructor(x: number, y: number, target?: Entity) {
    super(x, y);
    this.target = target;
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
    
    // Follow the target if exists
    if (this.target) {
        this.x = this.target.x;
        this.y = this.target.y;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const progress = 1 - (this.life / this.maxLife);
    const alpha = Math.max(0, this.life / this.maxLife);
    
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // 1. Expanding Ground Rings (Perspective flattened)
    ctx.save();
    ctx.scale(1, 0.4); 
    
    // Outer Ring
    ctx.beginPath();
    ctx.arc(0, 0, 10 + progress * 80, 0, TAU);
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`; // Cyan
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Inner filled circle fading out
    ctx.beginPath();
    ctx.arc(0, 0, 5 + progress * 40, 0, TAU);
    ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.2})`;
    ctx.fill();
    
    ctx.restore();

    // 2. Vertical Light Beam
    // Gradient fading from bottom up
    const beamHeight = 300;
    const beamWidth = 40 * (1 - progress * 0.5); // Shrinks slightly width-wise
    
    const grad = ctx.createLinearGradient(0, 0, 0, -beamHeight);
    grad.addColorStop(0, `rgba(56, 189, 248, ${alpha * 0.8})`); // Bright at feet
    grad.addColorStop(1, `rgba(56, 189, 248, 0)`); // Fade at top
    
    ctx.fillStyle = grad;
    ctx.globalCompositeOperation = 'screen'; // Make it glow
    ctx.fillRect(-beamWidth/2, -beamHeight, beamWidth, beamHeight);
    
    // 3. Upward floating particles
    if (this.life > 0.4) {
        ctx.fillStyle = '#fff';
        const pCount = 5;
        for(let i=0; i<pCount; i++) {
            const py = -Math.random() * beamHeight * progress;
            const px = (Math.random() - 0.5) * beamWidth;
            const size = Math.random() * 2;
            ctx.globalAlpha = alpha * Math.random();
            ctx.fillRect(px, py, size, size * 3); // Vertical streaks
        }
    }

    ctx.restore();
  }
}

export class ExplosionEffect extends Entity {
  maxRadius: number;
  life: number;
  maxLife: number;
  
  constructor(x: number, y: number, radius: number) {
    super(x, y);
    this.maxRadius = radius;
    this.maxLife = 0.5; // Lasts longer
    this.life = this.maxLife;
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const progress = 1 - (this.life / this.maxLife);
    const alpha = Math.max(0, this.life / this.maxLife);
    
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // Shockwave Ring
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 5 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, this.maxRadius * progress, 0, TAU);
    ctx.stroke();

    // Core Flash (White to Red)
    ctx.fillStyle = progress < 0.2 ? '#fff' : (progress < 0.5 ? '#facc15' : '#ef4444');
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(0, 0, this.maxRadius * 0.8 * Math.sin(progress * Math.PI), 0, TAU);
    ctx.fill();
    
    ctx.restore();
  }
}

export class PoisonCloud extends Entity {
  life: number = 5.0;
  radius: number = 80;
  damageTicker: number = 0;
  
  constructor(x: number, y: number) {
    super(x, y);
  }

  update(dt: number) {
    this.life -= dt;
    this.damageTicker -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = 0.4 * (this.life / 5.0);
    ctx.fillStyle = '#84cc16'; // Lime
    
    const count = 5;
    const time = Date.now() / 1000;
    
    for(let i=0; i<count; i++) {
        const angle = (i / count) * TAU + time;
        const dist = Math.sin(time * 2 + i) * 20;
        const r = this.radius * 0.6 + Math.cos(time + i) * 10;
        
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, r, 0, TAU);
        ctx.fill();
    }
    
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, TAU);
    ctx.strokeStyle = '#bef264';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    
    ctx.restore();
  }
}

export class FrostEffect extends Entity {
  range: number;
  life: number = 0.5;
  
  constructor(x: number, y: number, range: number, color: string = '#bae6fd') {
    super(x, y);
    this.range = range;
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = this.life / 0.5;
    ctx.save();
    ctx.globalAlpha = alpha * 0.3;
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.range, 0, TAU);
    ctx.fill();
    
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.range, 0, TAU);
    ctx.stroke();
    
    // Ice Crystals
    ctx.strokeStyle = '#fff';
    for(let i=0; i<8; i++) {
        const a = (i/8)*TAU;
        const r = this.range * 0.8;
        ctx.beginPath();
        ctx.moveTo(this.x + Math.cos(a)*r, this.y + Math.sin(a)*r);
        ctx.lineTo(this.x + Math.cos(a)*(r+10), this.y + Math.sin(a)*(r+10));
        ctx.stroke();
    }
    
    ctx.restore();
  }
}

export class LightningEffect extends Entity {
  segments: {x: number, y: number}[];
  life: number = 0.2;
  
  constructor(source: {x: number, y: number}, targets: {x: number, y: number}[]) {
    super(source.x, source.y);
    this.segments = [source];
    targets.forEach(t => this.segments.push(t));
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.strokeStyle = `rgba(250, 204, 21, ${this.life / 0.2})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10;
    
    ctx.beginPath();
    let curr = this.segments[0];
    ctx.moveTo(curr.x, curr.y);
    
    for(let i=1; i<this.segments.length; i++) {
        const next = this.segments[i];
        // Midpoint displacement
        const midX = (curr.x + next.x) / 2 + (Math.random()-0.5)*30;
        const midY = (curr.y + next.y) / 2 + (Math.random()-0.5)*30;
        ctx.lineTo(midX, midY);
        ctx.lineTo(next.x, next.y);
        curr = next;
    }
    ctx.stroke();
    ctx.restore();
  }
}

export class LevelUpEffect extends Entity {
  target: Entity;
  life: number = 2.0;
  maxLife: number = 2.0;
  particles: {x: number, y: number, vx: number, vy: number, life: number, maxLife: number, color: string}[] = [];
  
  constructor(target: Entity) {
    super(target.x, target.y);
    this.target = target;
    
    // Spawn initial burst of particles (rising sparkles)
    for(let i=0; i<25; i++) {
        this.particles.push({
            x: (Math.random() - 0.5) * 50,
            y: 0,
            vx: (Math.random() - 0.5) * 60,
            vy: -100 - Math.random() * 150, // Upward velocity
            life: 1.0 + Math.random(),
            maxLife: 2.0,
            color: Math.random() > 0.6 ? '#fbbf24' : '#fff' // Gold or White
        });
    }
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
    
    // Follow the target
    this.x = this.target.x;
    this.y = this.target.y;
    
    // Update particles
    this.particles.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
    });
  }

  draw(ctx: CanvasRenderingContext2D) {
    const progress = 1 - (this.life / this.maxLife); // 0 to 1
    const alpha = Math.max(0, this.life / this.maxLife);
    
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // 1. Expanding Ground Rings
    ctx.save();
    ctx.scale(1, 0.4); // Flatten to look like ground
    ctx.beginPath();
    ctx.arc(0, 0, 20 + progress * 80, 0, TAU);
    ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
    ctx.lineWidth = 4 * alpha;
    ctx.stroke();
    // Inner ring
    ctx.beginPath();
    ctx.arc(0, 0, 10 + progress * 40, 0, TAU);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
    ctx.lineWidth = 2 * alpha;
    ctx.stroke();
    ctx.restore();

    // 2. Rising Pillar of Light
    const grad = ctx.createLinearGradient(0, 0, 0, -200);
    grad.addColorStop(0, `rgba(251, 191, 36, ${alpha * 0.4})`);
    grad.addColorStop(1, `rgba(251, 191, 36, 0)`);
    ctx.fillStyle = grad;
    // Tapering width as it goes up
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(30, 0);
    ctx.lineTo(10, -250);
    ctx.lineTo(-10, -250);
    ctx.fill();

    // 3. Floating Particles
    this.particles.forEach(p => {
        if (p.life > 0) {
            const pAlpha = p.life / p.maxLife;
            ctx.fillStyle = p.color;
            ctx.globalAlpha = pAlpha;
            // Draw diamond shape
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - 3);
            ctx.lineTo(p.x + 2, p.y);
            ctx.lineTo(p.x, p.y + 3);
            ctx.lineTo(p.x - 2, p.y);
            ctx.fill();
        }
    });

    // 4. Text
    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.font = '900 32px "Courier New", monospace';
    ctx.textAlign = 'center';
    
    // Float up logic for text
    const textY = -80 - (progress * 50);
    
    ctx.strokeText("LEVEL UP!", 0, textY);
    ctx.fillText("LEVEL UP!", 0, textY);
    
    ctx.restore();
  }
}

export class BlackHoleEffect extends Entity {
  life: number = 5.0;
  
  constructor(x: number, y: number) {
    super(x, y);
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // Accretion Disk
    const time = Date.now() / 200;
    ctx.rotate(time);
    
    ctx.fillStyle = '#7c3aed'; // Violet
    ctx.globalAlpha = 0.5;
    
    for(let i=0; i<3; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 60, 20, i * (Math.PI/3), 0, TAU);
        ctx.fill();
    }
    
    // Event Horizon
    ctx.fillStyle = '#000';
    ctx.globalAlpha = 1.0;
    ctx.shadowColor = '#8b5cf6';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TAU);
    ctx.fill();
    
    ctx.restore();
  }
}

export class OrbitEffect extends Entity {
  radius: number;
  life: number;
  angle: number = 0;
  speed: number;
  color: string;
  count: number;
  damageType: 'ice' | 'fire';

  constructor(x: number, y: number, radius: number, life: number, count: number, color: string, type: 'ice' | 'fire') {
    super(x, y);
    this.radius = radius;
    this.life = life;
    this.count = count;
    this.color = color;
    this.speed = 3;
    this.damageType = type;
  }

  update(dt: number) {
    this.life -= dt;
    this.angle += this.speed * dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    // Reduced blur for performance
    ctx.shadowBlur = 5;
    
    for(let i=0; i<this.count; i++) {
        const theta = this.angle + (i / this.count) * TAU;
        const px = this.x + Math.cos(theta) * this.radius;
        const py = this.y + Math.sin(theta) * this.radius;
        
        ctx.beginPath();
        if (this.damageType === 'ice') {
            // Shard shape
            ctx.moveTo(px + 8, py);
            ctx.lineTo(px, py - 12);
            ctx.lineTo(px - 8, py);
            ctx.lineTo(px, py + 12);
        } else {
            // Fireball shape
            ctx.arc(px, py, 10, 0, TAU);
        }
        ctx.fill();
    }
    ctx.restore();
  }
}

export class CleaveEffect extends Entity {
  angle: number;
  life: number = 0.2;
  maxLife: number = 0.2;
  range: number;

  constructor(x: number, y: number, angle: number, range: number) {
    super(x, y);
    this.angle = angle;
    this.range = range;
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = this.life / this.maxLife;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    
    ctx.fillStyle = `rgba(200, 255, 200, ${alpha * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, this.range, -Math.PI/3, Math.PI/3);
    ctx.fill();
    
    ctx.strokeStyle = `rgba(50, 255, 50, ${alpha})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, this.range, -Math.PI/3, Math.PI/3);
    ctx.stroke();
    
    ctx.restore();
  }
}

export class Shockwave extends Entity {
  maxRadius: number;
  life: number;
  maxLife: number;
  
  constructor(x: number, y: number, radius: number) {
    super(x, y);
    this.maxRadius = radius;
    this.maxLife = 0.4;
    this.life = this.maxLife;
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const progress = 1 - (this.life / this.maxLife);
    const r = this.maxRadius * progress;
    const alpha = 1 - progress;

    ctx.save();
    ctx.lineWidth = 8 * (1 - progress);
    ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`; // Yellow-ish
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

export class BeamEffect extends Entity {
  owner: Entity;
  angle: number;
  range: number;
  life: number = 0.5;
  width: number = 18;

  constructor(owner: Entity, angle: number, range: number) {
    super(owner.x, owner.y);
    this.owner = owner;
    this.angle = angle;
    this.range = range;
  }

  update(dt: number) {
    this.x = this.owner.x;
    this.y = this.owner.y;
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = Math.min(1, this.life * 4);
    ctx.save();
    ctx.globalAlpha = alpha;
    
    const x2 = this.x + Math.cos(this.angle) * this.range;
    const y2 = this.y + Math.sin(this.angle) * this.range;

    // Core
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = this.width * 0.3;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    
    // Glow
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = this.width;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    
    ctx.restore();
  }
}

export class GhostEffect extends Entity {
  sprite: { draw: (ctx: CanvasRenderingContext2D) => void };
  angle: number;
  life: number = 0.5;
  
  constructor(x: number, y: number, angle: number, sprite: any) {
    super(x, y);
    this.angle = angle;
    this.sprite = sprite;
  }

  update(dt: number) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.globalAlpha = this.life * 0.5;
    this.sprite.draw(ctx);
    ctx.restore();
  }
}
