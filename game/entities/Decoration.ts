
import { Entity } from './Entity';
import { TAU } from '../../constants';
import { DecorationType } from '../zones/ZoneTypes';

export class Decoration extends Entity {
    type: DecorationType;
    scale: number;
    color: string;
    
    // Identity
    id?: string;
    name?: string;
    
    // Destructible Logic
    maxHp: number;
    hp: number;
    isDestructible: boolean;
    isDestroyed: boolean = false;
    respawnTimer: number = 0;
    
    // Configurable respawn time per type
    respawnDuration: number = 60.0;

    // For specialized rendering
    private seed: number;
    private debris: {x: number, y: number, r: number, angle: number}[] = [];

    constructor(
        x: number, 
        y: number, 
        type: DecorationType, 
        scale: number = 1, 
        isSolid: boolean = true, 
        hpMulti: number = 1, 
        customHp?: number,
        id?: string,
        name?: string,
        tint?: string
    ) {
        super(x, y);
        this.type = type;
        this.scale = scale;
        this.seed = Math.random();
        this.id = id;
        this.name = name;

        // Defaults
        this.isDestructible = true; 
        this.maxHp = 100;
        this.respawnDuration = 60;
        
        // Setup Collision & Stats based on type
        if (this.type === 'tree') {
            this.radius = 25 * scale; 
            this.color = '#064e3b';
            this.maxHp = 250;
            this.respawnDuration = 45; 
        } else if (this.type === 'rock') {
            this.radius = 20 * scale;
            this.color = '#334155';
            this.maxHp = 400; 
            this.respawnDuration = 120;
        } else if (this.type === 'rock_sq') { 
            this.radius = 22 * scale; 
            this.color = '#475569';
            this.maxHp = 500;
            this.respawnDuration = 120;
        } else if (this.type === 'wall') {
            this.radius = 32 * scale; 
            this.color = '#475569';
            this.maxHp = 500;
            this.respawnDuration = 90; 
        } else if (this.type === 'fence') {
            this.radius = 10 * scale; 
            this.color = '#78350f';
            this.maxHp = 80; 
            this.respawnDuration = 30;
        } else if (this.type === 'rubble') {
            this.radius = 15 * scale;
            this.color = '#1c1917';
            this.maxHp = 150; 
            this.respawnDuration = 60;
            this.generateDebris();
        } else if (this.type === 'flower' || this.type === 'grass') {
            this.radius = 0; 
            this.isDestructible = false;
            this.color = this.type === 'flower' ? '#ec4899' : '#14532d';
        } else if (this.type === 'pebble') {
            this.radius = 0;
            this.isDestructible = false;
            const colors = ['#78716c', '#57534e', '#64748b']; 
            this.color = colors[Math.floor(this.seed * colors.length)];
        }
        
        // OVERRIDE HP LOGIC
        if (customHp !== undefined) {
            this.maxHp = customHp;
        } else {
            this.maxHp *= hpMulti;
        }
        
        // OVERRIDE: If explicitly set to NOT solid
        if (isSolid === false) {
            this.radius = 0;
            this.isDestructible = false;
        } else if (this.type === 'rubble') {
            this.isDestructible = true;
        }
        
        // TINT OVERRIDE
        if (tint) {
            this.color = tint;
        }
        
        this.hp = this.maxHp;
    }
    
    generateDebris() {
        this.debris = [];
        const count = 5 + Math.floor(this.seed * 5);
        for(let i=0; i<count; i++) {
            const angle = Math.random() * TAU;
            const dist = Math.random() * 20;
            this.debris.push({
                x: Math.cos(angle) * dist,
                y: Math.sin(angle) * dist,
                r: 2 + Math.random() * 4,
                angle: Math.random() * TAU
            });
        }
    }

    takeDamage(amount: number) {
        if (!this.isDestructible || this.isDestroyed) return;
        
        this.hp -= amount;
        if (this.hp <= 0) {
            this.destroy();
        }
    }

    destroy() {
        this.isDestroyed = true;
        this.hp = 0;
        this.respawnTimer = this.respawnDuration;
        const oldRad = this.radius;
        this.radius = 0; 
        (this as any)._originalRadius = oldRad;
        this.generateDebris();
        
        // Note: Event logic for quests will be handled in CollisionSystem when damage occurs or checked elsewhere
    }

    respawn() {
        this.isDestroyed = false;
        this.hp = this.maxHp;
        this.radius = (this as any)._originalRadius || 20;
    }

    update(dt: number) {
        if (this.isDestroyed) {
            this.respawnTimer -= dt;
            if (this.respawnTimer <= 0) {
                this.respawn();
            }
        }
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);

        if (this.hp < this.maxHp * 0.3 && !this.isDestroyed && this.isDestructible) {
            ctx.translate((Math.random()-0.5)*2, (Math.random()-0.5)*2);
        }

        if (this.isDestroyed || this.type === 'rubble') {
            this.drawRubble(ctx);
            if (this.isDestroyed && this.respawnTimer > 0) {
                ctx.fillStyle = '#475569'; ctx.fillRect(-15, -20, 30, 2);
                ctx.fillStyle = '#10b981'; const pct = 1 - (this.respawnTimer / this.respawnDuration); ctx.fillRect(-15, -20, 30 * pct, 2);
            } 
        } else {
            if (this.type === 'tree') this.drawTree(ctx);
            else if (this.type === 'rock') this.drawRock(ctx);
            else if (this.type === 'rock_sq') this.drawSquareRock(ctx);
            else if (this.type === 'grass') this.drawGrass(ctx);
            else if (this.type === 'wall') this.drawWall(ctx);
            else if (this.type === 'fence') this.drawFence(ctx);
            else if (this.type === 'flower') this.drawFlower(ctx);
            else if (this.type === 'pebble') this.drawPebble(ctx);
            
            // Draw HP bar ONLY if Destructible AND damaged
            if (this.isDestructible && this.hp < this.maxHp) {
                const yPos = -this.radius - 8;
                ctx.fillStyle = '#ef4444'; ctx.fillRect(-15, yPos, 30, 1);
                ctx.fillStyle = '#22c55e'; ctx.fillRect(-15, yPos, 30 * (this.hp / this.maxHp), 1);
            }
        }
        
        // Draw Name (If present and not destroyed)
        if (this.name && !this.isDestroyed) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.shadowColor = '#000';
            ctx.shadowBlur = 4;
            // Draw slightly above HP bar if present, or radius
            const labelY = -this.radius - (this.hp < this.maxHp ? 12 : 5);
            ctx.fillText(this.name, 0, labelY);
            ctx.shadowBlur = 0;
        }

        ctx.restore();
    }

    private drawPebble(ctx: CanvasRenderingContext2D) {
        // Organic, somewhat round/rhombus shape
        // Use seed to rotate and slightly distort
        
        // 1. Shadow (offset Y)
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        // Slightly flatter ellipse for shadow
        ctx.ellipse(1, 2, 4, 2.5, this.seed * TAU, 0, TAU);
        ctx.fill();

        // 2. Main Stone Body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        // Rotate the pebble based on seed for variety
        ctx.rotate(this.seed * TAU); 
        
        if (this.seed > 0.5) {
            // Variant A: Rounded Rhombus / Distorted Circle
            const r = 3.5;
            ctx.ellipse(0, 0, r + 1, r, 0, 0, TAU);
        } else {
            // Variant B: More angular/rhombus-like
            ctx.moveTo(0, -3);
            ctx.quadraticCurveTo(3, 0, 0, 3);
            ctx.quadraticCurveTo(-3, 0, 0, -3);
        }
        ctx.fill();

        // 3. Highlight (Top-Left) to give volume
        ctx.rotate(-(this.seed * TAU)); // Reset rotation for light source consistency
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.ellipse(-1.5, -1.5, 1.5, 1, Math.PI / 4, 0, TAU);
        ctx.fill();
    }

    private drawWall(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = '#334155'; ctx.fillRect(-32, -32, 64, 64);
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 4; ctx.strokeRect(-32, -32, 64, 64);
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(32, 0); ctx.moveTo(0, -32); ctx.lineTo(0, 32); ctx.stroke();
    }

    private drawFence(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = '#78350f'; ctx.fillRect(-4, -10, 8, 20); ctx.fillRect(-16, -6, 32, 4); ctx.fillRect(-16, 2, 32, 4);
    }

    private drawFlower(ctx: CanvasRenderingContext2D) {
        ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, 0); ctx.stroke();
        ctx.fillStyle = this.seed > 0.5 ? '#f472b6' : '#a78bfa';
        for(let i=0; i<5; i++) { const angle = (i / 5) * TAU; ctx.beginPath(); ctx.arc(Math.cos(angle)*4, Math.sin(angle)*4, 3, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill();
    }

    private drawTree(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(5, 5, 20, 0, TAU); ctx.fill();
        const t = Date.now() / 1000; const sway = Math.sin(t + this.seed * 10) * 3;
        ctx.fillStyle = '#065f46'; ctx.beginPath(); ctx.arc(0, 0, 35, 0, TAU); ctx.fill();
        ctx.fillStyle = '#059669'; ctx.beginPath(); ctx.arc(sway * 0.5, -15, 25, 0, TAU); ctx.fill();
        ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.arc(sway, -25, 15, 0, TAU); ctx.fill();
    }

    private drawRock(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(5, 5, 20, 15, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = this.color; ctx.beginPath();
        ctx.moveTo(-20, 0); ctx.lineTo(-10, -15); ctx.lineTo(10, -20); ctx.lineTo(20, -5); ctx.lineTo(15, 15); ctx.lineTo(-15, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.arc(-5, -5, 5, 0, TAU); ctx.fill();
    }
    
    private drawSquareRock(ctx: CanvasRenderingContext2D) {
        const s = 22; // Half-width
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-s+5, -s+5, s*2, s*2); // Shadow
        
        ctx.fillStyle = this.color;
        // Blocky shape with slight irregularities
        ctx.beginPath();
        ctx.moveTo(-s, -s + 2);
        ctx.lineTo(s - 2, -s);
        ctx.lineTo(s, s - 3);
        ctx.lineTo(-s + 3, s);
        ctx.closePath();
        ctx.fill();
        
        // Surface cracks
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-s+5, -s+5); ctx.lineTo(-5, 5);
        ctx.stroke();
        
        // Moss
        ctx.fillStyle = 'rgba(20, 83, 45, 0.6)';
        ctx.beginPath(); ctx.arc(-s+8, s-8, 6, 0, TAU); ctx.fill();
    }

    private drawRubble(ctx: CanvasRenderingContext2D) {
        if (this.radius > 0) { 
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.beginPath(); ctx.ellipse(0, 0, 25, 15, 0, 0, TAU); ctx.fill();
        }

        for (const piece of this.debris) {
            ctx.save();
            ctx.translate(piece.x, piece.y);
            ctx.rotate(piece.angle);
            ctx.fillStyle = '#57534e';
            ctx.beginPath(); ctx.moveTo(-piece.r, -piece.r); ctx.lineTo(piece.r, 0); ctx.lineTo(-piece.r, piece.r); ctx.fill();
            ctx.fillStyle = '#78716c'; ctx.fillRect(-piece.r/2, -piece.r/2, piece.r, piece.r/2);
            ctx.restore();
        }
    }

    private drawGrass(ctx: CanvasRenderingContext2D) {
        const t = Date.now() / 800;
        const sway = Math.sin(t + this.seed * 20) * 4;
        ctx.strokeStyle = this.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway, -5, sway * 1.5, -10);
        ctx.moveTo(4, 2); ctx.quadraticCurveTo(4 + sway, -3, 4 + sway * 1.5, -8);
        ctx.stroke();
    }
}
