
import { Entity } from './Entity';
import { CONFIG, TAU } from '../../constants';

export class NPC extends Entity {
    name: string;
    interactRadius: number = 80;
    variant: 'guide' | 'drone' | 'crate' | 'terminal' | 'scout' | 'lyn';
    
    // Drone Movement
    baseX: number;
    baseY: number;
    moveTimer: number = 0;
    targetX: number;
    targetY: number;

    constructor(x: number, y: number, variant: 'guide' | 'drone' | 'crate' | 'terminal' | 'scout' | 'lyn' = 'guide') {
        super(x, y);
        this.radius = 20;
        this.variant = variant;
        this.name = variant === 'guide' ? "Guard" : (variant === 'scout' ? "Scout" : (variant === 'lyn' ? "Lyn" : ""));
        this.interactRadius = (variant === 'guide' || variant === 'scout' || variant === 'lyn') ? 80 : 0;
        
        this.baseX = x;
        this.baseY = y;
        this.targetX = x;
        this.targetY = y;
        
        if (variant === 'crate') this.radius = 25;
        if (variant === 'terminal') this.radius = 30;
        if (variant === 'lyn') this.radius = 18;
        if (variant === 'guide') this.radius = 22; // Cân đối kích thước
    }

    update(dt: number) {
        if (this.variant === 'drone') {
            this.moveTimer -= dt;
            if (this.moveTimer <= 0) {
                this.moveTimer = 2 + Math.random() * 3;
                const angle = Math.random() * TAU;
                const dist = Math.random() * 150;
                this.targetX = this.baseX + Math.cos(angle) * dist;
                this.targetY = this.baseY + Math.sin(angle) * dist;
            }
            
            const dx = this.targetX - this.x;
            const dy = this.targetY - this.y;
            const dist = Math.hypot(dx, dy);
            
            if (dist > 1) {
                const speed = 40;
                this.x += (dx / dist) * speed * dt;
                this.y += (dy / dist) * speed * dt;
            }
        }
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.translate(this.x, this.y);

        const time = Date.now() / 1000;

        if (this.variant === 'lyn') {
            const bob = Math.sin(time * 2) * 2;
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.beginPath(); ctx.ellipse(0, 20, 15, 6, 0, 0, TAU); ctx.fill();
            ctx.translate(0, bob);
            ctx.fillStyle = '#4b2c20'; ctx.beginPath(); ctx.roundRect(-10, -15, 20, 30, 5); ctx.fill();
            ctx.fillStyle = '#ffdbac'; ctx.fillRect(-5, 10, 4, 12); ctx.fillRect(1, 10, 4, 12);
            ctx.fillStyle = '#1e293b'; ctx.fillRect(-5, 20, 5, 3); ctx.fillRect(1, 20, 5, 3);
            ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.roundRect(-7, -5, 14, 12, 3); ctx.fill();
            ctx.fillStyle = '#ffdbac'; ctx.fillRect(-9, -2, 3, 10); ctx.fillRect(6, -2, 3, 10);
            ctx.fillStyle = '#db2777'; ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(8, 5); ctx.lineTo(11, 12); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ffdbac'; ctx.beginPath(); ctx.arc(0, -15, 10, 0, TAU); ctx.fill();
            ctx.fillStyle = '#000';
            if (Math.sin(time * 3) > 0.95) { ctx.fillRect(-5, -16, 3, 1); ctx.fillRect(2, -16, 3, 1); } 
            else { ctx.beginPath(); ctx.arc(-4, -16, 1.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(4, -16, 1.5, 0, TAU); ctx.fill(); }
            ctx.strokeStyle = '#be185d'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -12, 3, 0.2, Math.PI - 0.2); ctx.stroke();
            ctx.fillStyle = '#4b2c20'; ctx.beginPath(); ctx.arc(0, -18, 11, Math.PI, TAU); ctx.fill();
            ctx.fillRect(-11, -15, 3, 15); ctx.fillRect(8, -15, 3, 15);
            ctx.fillStyle = '#db2777'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText(this.name, 0, -32);
            ctx.restore(); ctx.save(); ctx.strokeStyle = '#db2777'; ctx.globalAlpha = 0.15 + Math.sin(Date.now() / 600) * 0.05; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(this.x, this.y, this.interactRadius, 0, TAU); ctx.stroke(); ctx.restore();

        } else if (this.variant === 'guide') {
            // Guard - Improved Mecha Design
            const bob = Math.sin(time * 3) * 4;
            const swing = Math.sin(time * 1.5) * 5;

            // 0. Launch Platform (Bệ phóng)
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 22, 35, 12, 0, 0, TAU); ctx.fill(); ctx.stroke();
            
            // Platform Light Pattern
            ctx.strokeStyle = '#2dd4bf';
            ctx.globalAlpha = 0.3 + Math.sin(time * 2) * 0.2;
            ctx.beginPath(); ctx.ellipse(0, 22, 25, 8, 0, 0, TAU); ctx.stroke();
            ctx.globalAlpha = 1.0;

            // 1. Jet Particles (Hiệu ứng phản lực khi lơ lửng)
            if (bob < 0) {
                ctx.fillStyle = '#2dd4bf';
                ctx.globalAlpha = 0.4;
                for(let i=0; i<3; i++) {
                    const px = -8 + (i * 8) + (Math.random() - 0.5) * 4;
                    const py = 20 + Math.random() * 10;
                    ctx.beginPath(); ctx.arc(px, py, 2, 0, TAU); ctx.fill();
                }
                ctx.globalAlpha = 1.0;
            }

            ctx.translate(0, bob);

            // 2. Detached Legs (Chân cơ khí lơ lửng)
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.roundRect(-11, 14, 6, 10, 2); // Trái
            ctx.roundRect(5, 14, 6, 10, 2);   // Phải
            ctx.fill();

            // 3. Torso (Thân Robot Armor)
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.roundRect(-14, -8, 28, 24, 6);
            ctx.fill();
            ctx.strokeStyle = '#2dd4bf';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // ENERGY CORE (Lõi ngực phát sáng)
            const corePulse = 0.6 + Math.sin(time * 5) * 0.4;
            ctx.shadowBlur = 12 * corePulse;
            ctx.shadowColor = '#2dd4bf';
            ctx.fillStyle = '#2dd4bf';
            ctx.beginPath(); ctx.arc(0, 2, 5, 0, TAU); ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(0, 2, 2, 0, TAU); ctx.fill();
            ctx.shadowBlur = 0;

            // 4. Detached Arms (Tay lơ lửng)
            ctx.fillStyle = '#475569';
            // Left Arm
            ctx.save();
            ctx.translate(-20, swing);
            ctx.rotate(Math.PI/12);
            ctx.beginPath(); ctx.roundRect(-3, 0, 6, 14, 2); ctx.fill();
            ctx.restore();
            // Right Arm
            ctx.save();
            ctx.translate(20, -swing);
            ctx.rotate(-Math.PI/12);
            ctx.beginPath(); ctx.roundRect(-3, 0, 6, 14, 2); ctx.fill();
            ctx.restore();

            // 5. Head (Đầu Digital)
            ctx.save();
            ctx.translate(0, -18);
            
            // Helmet frame
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(-16, -16, 32, 24, 5); ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1;
            ctx.stroke();

            // Digital Eyes
            const blink = Math.sin(time * 2.5) > 0.98;
            ctx.fillStyle = '#2dd4bf';
            if (blink) {
                ctx.fillRect(-10, -5, 20, 2);
            } else {
                ctx.beginPath();
                ctx.arc(-7, -4, 3.5, 0, TAU);
                ctx.arc(7, -4, 3.5, 0, TAU);
                ctx.fill();
                // Eye pupils (white dot)
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(-7, -4, 1, 0, TAU); ctx.arc(7, -4, 1, 0, TAU); ctx.fill();
            }

            // Antenna
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -28); ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(0, -28, 3, 0, TAU); ctx.fill();
            
            ctx.restore();

            // 6. Name Label
            ctx.fillStyle = '#2dd4bf';
            ctx.font = 'bold 13px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(this.name, 0, -60);
            
            // Interact Circle
            ctx.restore();
            ctx.save();
            ctx.strokeStyle = '#2dd4bf';
            ctx.globalAlpha = 0.2 + Math.sin(time * 4) * 0.1;
            ctx.setLineDash([5, 5]);
            ctx.beginPath(); ctx.arc(this.x, this.y, this.interactRadius, 0, TAU); ctx.stroke();
            ctx.restore();
            
        } else if (this.variant === 'scout') {
            ctx.fillStyle = '#3f6212'; ctx.beginPath(); ctx.arc(0, 0, this.radius, 0, TAU); ctx.fill();
            ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.arc(0, 0, this.radius - 2, Math.PI, TAU); ctx.fill();
            ctx.fillStyle = '#000'; ctx.fillRect(-10, -5, 20, 6);
            ctx.fillStyle = '#ef4444'; ctx.fillRect(-8, -4, 6, 4); ctx.fillRect(2, -4, 6, 4);
            ctx.fillStyle = '#84cc16'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText(this.name, 0, -this.radius - 15);
            ctx.restore(); ctx.save(); ctx.strokeStyle = '#84cc16'; ctx.globalAlpha = 0.2 + Math.sin(Date.now() / 500) * 0.1; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(this.x, this.y, this.interactRadius, 0, TAU); ctx.stroke(); ctx.restore();

        } else if (this.variant === 'crate') {
            const s = this.radius; ctx.fillStyle = '#78350f'; ctx.fillRect(-s/2, -s/2, s, s); ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2; ctx.strokeRect(-s/2, -s/2, s, s); ctx.beginPath(); ctx.moveTo(-s/2, -s/2); ctx.lineTo(s/2, s/2); ctx.moveTo(s/2, -s/2); ctx.lineTo(-s/2, s/2); ctx.stroke(); ctx.restore();
            
        } else if (this.variant === 'terminal') {
            ctx.fillStyle = '#1e293b'; ctx.fillRect(-20, -10, 40, 30); ctx.fillStyle = '#0f172a'; ctx.fillRect(-25, -25, 50, 35); ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.strokeRect(-25, -25, 50, 35); ctx.fillStyle = '#22c55e'; ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 200) * 0.2; ctx.fillRect(-22, -22, 44, 29); ctx.fillStyle = '#bbf7d0'; ctx.globalAlpha = 0.8; ctx.fillRect(-18, -18, 30, 2); ctx.fillRect(-18, -14, 20, 2); ctx.fillRect(-18, -10, 25, 2); ctx.restore();
            
        } else {
            const hover = Math.sin(Date.now() / 300) * 3; ctx.translate(0, hover); ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.ellipse(0, -5, 14, 2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill(); ctx.restore();
        }
    }
}
