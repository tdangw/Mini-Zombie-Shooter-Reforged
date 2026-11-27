
import { Zombie } from '../entities/Zombie';
import { TAU } from '../../constants';

type RenderFn = (ctx: CanvasRenderingContext2D, zombie: Zombie) => void;

export class ZombieRenderer {
    
    private static readonly renderers: Record<string, RenderFn> = {
        'walker': (ctx, z) => ZombieRenderer.drawStandard(ctx, z, false),
        'gravewalker': (ctx, z) => ZombieRenderer.drawStandard(ctx, z, true), 
        'runner': (ctx, z) => ZombieRenderer.drawRunner(ctx, z, false), 
        'bloodrunner': (ctx, z) => ZombieRenderer.drawRunner(ctx, z, true), 
        'tank': (ctx, z) => ZombieRenderer.drawTank(ctx, z, false),     
        'ironclad': (ctx, z) => ZombieRenderer.drawTank(ctx, z, true), 
        'healer': (ctx, z) => ZombieRenderer.drawHealer(ctx, z, false),
        'apostle': (ctx, z) => ZombieRenderer.drawHealer(ctx, z, true),
        'ghost': (ctx, z) => ZombieRenderer.drawGhost(ctx, z, false),
        'phantom': (ctx, z) => ZombieRenderer.drawGhost(ctx, z, true),
        'sniper': (ctx, z) => ZombieRenderer.drawSniper(ctx, z, false),
        'overwatch': (ctx, z) => ZombieRenderer.drawSniper(ctx, z, true),
        'bomber': (ctx, z) => ZombieRenderer.drawBomb(ctx, z, false),
        'demolisher': (ctx, z) => ZombieRenderer.drawBomb(ctx, z, true),
        'commando': (ctx, z) => ZombieRenderer.drawElite(ctx, z, false),
        'vanguard': (ctx, z) => ZombieRenderer.drawElite(ctx, z, true),
        'mini': (ctx, z) => ZombieRenderer.drawSeaUrchin(ctx, z),
        'boss': (ctx, z) => ZombieRenderer.drawSkullBoss(ctx, z),
        'mutant': (ctx, z) => ZombieRenderer.drawSpiderBoss(ctx, z),
    };

    static render(ctx: CanvasRenderingContext2D, zombie: Zombie) {
        const renderer = this.renderers[zombie.variant] || ((ctx, z) => this.drawStandard(ctx, z, false));
        ctx.save();
        ctx.translate(zombie.x, zombie.y);
        
        const isHeavy = ['tank', 'ironclad', 'commando', 'vanguard', 'bomber', 'demolisher', 'sniper', 'overwatch', 'mutant', 'boss'].includes(zombie.variant);
        if (!zombie.isBoss && !isHeavy && zombie.stun <= 0 && zombie.freezeTime <= 0) {
            const bounce = Math.sin(zombie.animTimer);
            ctx.scale(1 + (bounce * 0.05), 1 - (bounce * 0.05));
        }

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); 
        ctx.ellipse(0, zombie.radius * 0.8, zombie.radius, zombie.radius * 0.4, 0, 0, TAU); 
        ctx.fill();

        ctx.rotate(zombie.angle);
        renderer(ctx, zombie);
        ctx.restore();
        
        this.drawStatusEffects(ctx, zombie);
        this.drawHealthBar(ctx, zombie);
    }

    private static drawStandard(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        const r = z.radius;
        ctx.fillStyle = z.color;
        ctx.beginPath(); ctx.moveTo(r, 0);
        for(let i=1; i<8; i++) {
            const a = (i/8) * TAU; const off = (i % 2 === 0) ? 0 : 2;
            ctx.lineTo(Math.cos(a) * (r - off), Math.sin(a) * (r - off));
        }
        ctx.closePath(); ctx.fill();
        
        if (isLeader) { 
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#1e293b';
            ctx.beginPath(); ctx.moveTo(-5, -r); ctx.lineTo(0, -r-8); ctx.lineTo(5, -r); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-5, r); ctx.lineTo(0, r+8); ctx.lineTo(5, r); ctx.fill();
        }

        ctx.fillStyle = isLeader ? '#ef4444' : '#fff';
        ctx.fillRect(r * 0.4, -r * 0.3, 4, 4);
        ctx.fillRect(r * 0.4, r * 0.3 - 4, 4, 4);
        
        ctx.fillStyle = z.color; 
        const wave = Math.sin(z.animTimer * 2) * 4;
        ctx.beginPath(); ctx.arc(r + 2, -10 + wave, 5, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(r + 2, 10 - wave, 5, 0, TAU); ctx.fill();
    }

    private static drawRunner(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        const r = z.radius;
        ctx.fillStyle = z.color;
        ctx.beginPath();
        ctx.moveTo(r * 1.8, 0); ctx.lineTo(-r, r); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r, -r);
        ctx.closePath(); ctx.fill();
        if (isLeader) { ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.ellipse(r * 0.5, -5, 4, 1.5, 0.2, 0, TAU); ctx.ellipse(r * 0.5, 5, 4, 1.5, -0.2, 0, TAU); ctx.fill();
        const move = Math.sin(z.animTimer * 5) * 6;
        ctx.fillStyle = z.color;
        ctx.beginPath(); ctx.arc(r * 0.5 + move, -r - 2, 4, 0, TAU); ctx.fill(); 
        ctx.beginPath(); ctx.arc(r * 0.5 - move, r + 2, 4, 0, TAU); ctx.fill();    
    }

    private static drawTank(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        const w = z.radius * 2.0; const h = z.radius * 1.6; const treadW = h * 0.25;
        ctx.fillStyle = isLeader ? '#020617' : '#1f2937';
        ctx.fillRect(-w/2, -h/2, w, treadW); ctx.fillRect(-w/2, h/2 - treadW, w, treadW);
        const wheelAngle = -z.animTimer * 5; 
        for(let i=0; i<4; i++) {
            const wx = -w/2 + (w/4)*i + w/8;
            this.drawWheel(ctx, wx, -h/2 + treadW/2, treadW*0.4, wheelAngle);
            this.drawWheel(ctx, wx, h/2 - treadW/2, treadW*0.4, wheelAngle);
        }
        ctx.fillStyle = isLeader ? '#1e293b' : '#3f6212';
        ctx.fillRect(-w*0.45, -h*0.4, w*0.9, h*0.8);
        ctx.fillStyle = isLeader ? '#334155' : '#4d7c0f';
        ctx.beginPath(); ctx.arc(0, 0, z.radius * 0.6, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
        
        ctx.fillStyle = isLeader ? '#0f172a' : '#365314';
        if (isLeader) {
            ctx.fillRect(0, -8, z.radius * 1.6, 6); ctx.fillRect(0, 2, z.radius * 1.6, 6);
        } else {
            ctx.fillRect(0, -4, z.radius * 1.5, 8); 
        }
    }

    private static drawHealer(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        const time = z.animTimer * 0.5;
        const breath = Math.sin(time * 1.2) * 0.04;
        const scale = 1 + breath;
        ctx.scale(scale, scale);
        const coreColor = isLeader ? '#facc15' : z.color;
        const glowColor = isLeader ? '#fef3c7' : '#86efac';
        const sporeColor = isLeader ? '#fbbf24' : '#bbf7d0';
        const auraColor = isLeader ? 'rgba(251, 191, 36, 0.4)' : 'rgba(74, 222, 128, 0.3)';
        ctx.save();
        ctx.rotate(time * 0.3);
        ctx.strokeStyle = auraColor;
        ctx.lineWidth = isLeader ? 3 : 2;
        if (isLeader) ctx.setLineDash([10, 5]);
        ctx.beginPath(); ctx.arc(0, 0, z.radius * 1.6 + (breath * 10), 0, TAU); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = coreColor;
        const w = z.radius * 0.7; const l = z.radius * 1.8;
        ctx.shadowBlur = 15; ctx.shadowColor = coreColor;
        ctx.beginPath(); ctx.ellipse(0, 0, w, l, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 0, l, w, 0, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = glowColor;
        ctx.beginPath(); ctx.arc(0, 0, w * 0.8, 0, TAU); ctx.fill();
        const sporeCount = isLeader ? 6 : 4;
        const orbitSpeed = isLeader ? 2 : 1.5;
        ctx.fillStyle = sporeColor;
        for(let i=0; i<sporeCount; i++) {
            const angle = (time * orbitSpeed) + (i * TAU / sporeCount);
            const dist = z.radius * 1.35;
            const sx = Math.cos(angle) * dist, sy = Math.sin(angle) * dist;
            ctx.beginPath(); ctx.arc(sx, sy, isLeader ? 4 : 3, 0, TAU); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx - 1, sy - 1, 1, 0, TAU); ctx.fill();
            ctx.fillStyle = sporeColor;
        }
    }

    private static drawSniper(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        const r = z.radius;
        const breath = Math.sin(z.animTimer * 1.5) * 2;
        const walk = Math.sin(z.animTimer * 3) * 3;
        ctx.fillStyle = z.color; 
        ctx.beginPath(); ctx.ellipse(0, 5 + breath, r * 0.8, r * 0.6, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
        ctx.beginPath(); 
        ctx.moveTo(-5, 10 + breath); ctx.lineTo(-10 - walk, r + breath); 
        ctx.moveTo(5, 10 + breath); ctx.lineTo(10 + walk, r + breath); 
        ctx.stroke();
        ctx.save(); 
        ctx.translate(0, -5 + breath);
        ctx.strokeStyle = isLeader ? '#ef4444' : '#334155'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.fill();
        ctx.rotate(z.animTimer * 0.5); 
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -r*0.6); ctx.lineTo(0, -3); ctx.moveTo(0, 3); ctx.lineTo(0, r*0.6);
        ctx.moveTo(-r*0.6, 0); ctx.lineTo(-3, 0); ctx.moveTo(3, 0); ctx.lineTo(r*0.6, 0); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#1e293b'; ctx.fillRect(5, -2 + breath, r * (isLeader ? 2.2 : 1.5), 4); 
        if (z.isAiming || z.variant === 'overwatch') { 
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)'; ctx.lineWidth = 1; ctx.setLineDash([5, 5]); 
            ctx.beginPath(); ctx.moveTo(r, breath); ctx.lineTo(600, breath); ctx.stroke(); ctx.setLineDash([]); 
        }
    }

    private static drawGhost(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        ctx.globalAlpha = isLeader ? 0.3 : 0.5;
        const shift = Math.sin(z.animTimer * 2) * 2;
        ctx.fillStyle = z.color;
        ctx.beginPath(); ctx.arc(shift, 0, z.radius, 0.2 * Math.PI, 1.8 * Math.PI);
        ctx.lineTo(-z.radius * 1.5, 0); ctx.fill();
        ctx.globalAlpha = 1.0; 
        ctx.fillStyle = isLeader ? '#fff' : '#000';
        ctx.beginPath(); ctx.arc(5 + shift, -5, 3, 0, TAU); ctx.arc(5 + shift, 5, 3, 0, TAU); ctx.fill();
    }

    private static drawBomb(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        const pulse = Math.abs(Math.sin(z.animTimer * 2));
        const walk = Math.sin(z.animTimer * 10) * 5;
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-10 - walk, z.radius); 
        ctx.moveTo(5, 0); ctx.lineTo(10 + walk, z.radius); ctx.stroke();
        if (z.isPriming) { ctx.fillStyle = `rgba(255, 100, 0, ${pulse * 0.6})`; ctx.beginPath(); ctx.arc(0, 0, z.radius + 20, 0, TAU); ctx.fill(); }
        ctx.fillStyle = z.isPriming ? (Math.floor(z.animTimer * 10)%2===0 ? '#ff0000' : z.color) : z.color;
        ctx.beginPath(); ctx.ellipse(0, 0, z.radius, z.radius * 0.9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(z.radius*0.4, -6, 5, 0, TAU); ctx.arc(z.radius*0.4, 6, 5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(z.radius*0.5, -6, 1.5, 0, TAU); ctx.arc(z.radius*0.5, 6, 1.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255, 255, 0, ${0.3 + pulse * 0.7})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-8,-8); ctx.lineTo(8,8); ctx.moveTo(8,-8); ctx.lineTo(-8,8); ctx.stroke();
    }

    private static drawElite(ctx: CanvasRenderingContext2D, z: Zombie, isLeader: boolean) {
        const march = Math.sin(z.animTimer * 5) * 3;
        ctx.fillStyle = z.color; ctx.beginPath(); ctx.arc(15, -5 + march, 4, 0, TAU); ctx.arc(0, 8 - march, 4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#111827'; ctx.fillRect(5, -2 + march, 22, 4); 
        ctx.fillStyle = isLeader ? '#312e81' : '#1e1b4b'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
        ctx.fillStyle = isLeader ? '#1e293b' : '#312e81'; ctx.fillRect(-10, -5, 20, 10);
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(2, 0, 12, 0, TAU); ctx.fill();
        ctx.fillStyle = isLeader ? '#facc15' : '#22c55e';
        ctx.shadowColor = ctx.fillStyle as string; ctx.shadowBlur = 5;
        ctx.beginPath(); ctx.arc(8, -4, 3, 0, TAU); ctx.arc(8, 4, 3, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
    }

    static drawSkullBoss(ctx: CanvasRenderingContext2D, z: Zombie) {
        const r = z.radius; const time = z.animTimer * 0.3; const bob = Math.sin(time * 3) * 12;
        ctx.translate(0, bob); ctx.rotate(-z.angle);
        const boneDist = r * 1.1, boneRock = Math.sin(time * 4) * 0.12; 
        const draw3DBone = (angle: number, rock: number) => {
            ctx.save(); ctx.rotate(angle + rock);
            const shaftGrad = ctx.createLinearGradient(0, -r*0.1, 0, r*0.1);
            shaftGrad.addColorStop(0, '#ffffff'); shaftGrad.addColorStop(0.5, '#d1d5db'); shaftGrad.addColorStop(1, '#9ca3af');
            ctx.fillStyle = shaftGrad; ctx.beginPath(); ctx.roundRect(-boneDist, -r*0.1, boneDist * 2, r*0.2, 5); ctx.fill();
            const ends = [-boneDist, boneDist];
            ends.forEach(ex => {
                const endGrad = ctx.createRadialGradient(ex, 0, 0, ex, 0, r*0.25);
                endGrad.addColorStop(0, '#ffffff'); endGrad.addColorStop(1, '#9ca3af');
                ctx.fillStyle = endGrad; ctx.beginPath(); ctx.arc(ex, -r*0.12, r*0.18, 0, TAU); ctx.fill();
                ctx.beginPath(); ctx.arc(ex, r*0.12, r*0.18, 0, TAU); ctx.fill();
            }); ctx.restore();
        };
        draw3DBone(Math.PI / 4, boneRock); draw3DBone(-Math.PI / 4, -boneRock);
        const skullGrad = ctx.createRadialGradient(0, -r*0.3, 0, 0, -r*0.3, r * 1.0);
        skullGrad.addColorStop(0, '#ffffff'); skullGrad.addColorStop(0.7, '#f1f5f9'); skullGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = skullGrad; ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.85, 0, TAU); ctx.fill();
        const jawOpen = Math.max(0, Math.sin(time * 6) * 15); ctx.save(); ctx.translate(0, jawOpen);
        ctx.fillStyle = '#f8fafc'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 4;
        for(let i=-2; i<=2; i++) { const tx = i * r * 0.18; ctx.beginPath(); ctx.roundRect(tx - 4, r * 0.35, 8, r * 0.2, 2); ctx.fill(); }
        const jawGrad = ctx.createLinearGradient(0, r*0.55, 0, r*0.8);
        jawGrad.addColorStop(0, '#e2e8f0'); jawGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = jawGrad; const jw = r * 0.55, jh = r * 0.75;
        ctx.beginPath(); ctx.moveTo(-jw, r * 0.55); ctx.lineTo(jw, r * 0.55); ctx.lineTo(jw * 0.8, jh); ctx.lineTo(-jw * 0.8, jh); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.25, r * 0.22, r * 0.28, 0.2, 0, TAU); ctx.ellipse(r * 0.32, -r * 0.25, r * 0.22, r * 0.28, -0.2, 0, TAU); ctx.fill();
        const eyePulse = 0.8 + Math.sin(time * 15) * 0.2; ctx.fillStyle = '#ff0000'; ctx.shadowBlur = 25 * eyePulse; ctx.shadowColor = '#f00';
        ctx.beginPath(); ctx.arc(-r * 0.32, -r * 0.25, 7 * eyePulse, 0, TAU); ctx.arc(r * 0.32, -r * 0.25, 7 * eyePulse, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.moveTo(0, r * 0.1); ctx.lineTo(-r * 0.08, r * 0.25); ctx.lineTo(r * 0.08, r * 0.25); ctx.closePath(); ctx.fill();
    }

    static drawSpiderBoss(ctx: CanvasRenderingContext2D, z: Zombie) {
        const r = z.radius;
        const time = z.animTimer * 0.2;
        for (let i = 0; i < 8; i++) {
            const side = i < 4 ? 1 : -1; const index = i % 4;
            const baseAngle = (index + 1) * (Math.PI / 5) * side;
            const legWalk = Math.sin(time * 10 + i) * 0.2;
            ctx.save(); ctx.rotate(baseAngle + legWalk);
            const femurGrad = ctx.createLinearGradient(0, 0, r * 1.2, 0);
            femurGrad.addColorStop(0, '#1a2e05'); femurGrad.addColorStop(1, '#4d7c0f');
            ctx.fillStyle = femurGrad; ctx.beginPath(); ctx.ellipse(r * 0.6, 0, r * 0.7, 5, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = '#1a2e05'; ctx.beginPath(); ctx.arc(r * 1.2, 0, 6, 0, TAU); ctx.fill();
            ctx.translate(r * 1.2, 0); ctx.rotate(0.8 * side + legWalk);
            const tibiaGrad = ctx.createLinearGradient(0, 0, r, 0);
            tibiaGrad.addColorStop(0, '#4d7c0f'); tibiaGrad.addColorStop(1, '#1a2e05');
            ctx.fillStyle = tibiaGrad; ctx.beginPath(); ctx.ellipse(r * 0.5, 0, r * 0.6, 3, 0, 0, TAU); ctx.fill();
            ctx.restore();
        }
        const abdGrad = ctx.createRadialGradient(-r * 0.4, 0, 0, -r * 0.4, 0, r * 1.2);
        abdGrad.addColorStop(0, '#65a30d'); abdGrad.addColorStop(0.7, '#365314'); abdGrad.addColorStop(1, '#1a2e05');
        ctx.fillStyle = abdGrad; ctx.beginPath(); ctx.ellipse(-r * 0.4, 0, r * 1.1, r * 0.9, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-r * 0.8, -r * 0.2); ctx.lineTo(-r * 0.4, -r * 0.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.3); ctx.lineTo(-r * 0.2, r * 0.6); ctx.stroke();
        const headGrad = ctx.createRadialGradient(r * 0.4, 0, 0, r * 0.4, 0, r * 0.8);
        headGrad.addColorStop(0, '#84cc16'); headGrad.addColorStop(1, '#1a2e05');
        ctx.fillStyle = headGrad; ctx.beginPath(); ctx.ellipse(r * 0.4, 0, r * 0.7, r * 0.6, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#052e16'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(r * 0.4, -r * 0.4); ctx.lineTo(r * 0.6, -r * 0.2); ctx.stroke();
        const eyePulse = 0.8 + Math.sin(time * 12) * 0.2; ctx.fillStyle = '#ff0000'; ctx.shadowColor = '#f00'; ctx.shadowBlur = 10 * eyePulse;
        const eyes = [ [r * 0.75, -r * 0.15, 5], [r * 0.75, r * 0.15, 5], [r * 0.65, -r * 0.3, 3.5], [r * 0.65, r * 0.3, 3.5], [r * 0.5, -r * 0.4, 2.5], [r * 0.5, r * 0.4, 2.5], [r * 0.85, -r * 0.05, 2], [r * 0.85, r * 0.05, 2] ];
        eyes.forEach(([ex, ey, erad]) => { ctx.beginPath(); ctx.arc(ex, ey, erad * eyePulse, 0, TAU); ctx.fill(); });
        ctx.shadowBlur = 0;
        const bite = Math.sin(time * 15) * 0.15; ctx.fillStyle = '#1a2e05';
        ctx.save(); ctx.translate(r * 0.85, -r * 0.1); ctx.rotate(-0.2 - bite); ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(r*0.4, -r*0.4, r*0.5, r*0.1); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(r * 0.85, r * 0.1); ctx.rotate(0.2 + bite); ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(r*0.4, r*0.4, r*0.5, -r*0.1); ctx.fill(); ctx.restore();
    }

    static drawSeaUrchin(ctx: CanvasRenderingContext2D, z: Zombie) {
        const t = z.animTimer * 0.8;
        ctx.save(); ctx.rotate(t); 
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); for(let i=0; i<24; i++) { const r = (i%2===0)?z.radius:z.radius*0.7; const a=(i/24)*TAU; ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r); } ctx.closePath(); ctx.fill();
        ctx.rotate(-t * 2); ctx.fillStyle = '#991b1b';
        ctx.beginPath(); for(let i=0; i<12; i++) { const r = (i%2===0)?z.radius*0.8:z.radius*0.5; const a=(i/12)*TAU; ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r); } ctx.closePath(); ctx.fill();
        ctx.restore();
        const eyeR = z.radius * 0.5;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, eyeR, 0, TAU); ctx.fill();
        const lookX = Math.cos(t) * 4; const lookY = Math.sin(t) * 4;
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(lookX, lookY, eyeR * 0.45, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lookX - 3, lookY - 3, 3, 0, TAU); ctx.fill();
    }

    private static drawWheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1f2937'; ctx.fillRect(-r, -1, r*2, 2); ctx.fillRect(-1, -r, 2, r*2);
        ctx.restore();
    }

    private static drawStatusEffects(ctx: CanvasRenderingContext2D, z: Zombie) {
        ctx.save();
        ctx.translate(z.x, z.y);
        const time = Date.now() / 1000;

        if (z.burnTime > 0) {
            const grad = ctx.createRadialGradient(0, 0, z.radius, 0, 0, z.radius * 2);
            grad.addColorStop(0, 'rgba(249, 115, 22, 0.4)');
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(0, 0, z.radius * 2, 0, TAU); ctx.fill();
            ctx.fillStyle = '#f97316';
            for (let i = 0; i < 6; i++) {
                const offX = Math.sin(time * 5 + i) * z.radius;
                const offY = -z.radius - ((time * 40 + i * 20) % 40);
                const size = 3 + Math.sin(time * 10 + i) * 1.5;
                ctx.beginPath(); ctx.arc(offX, offY, size, 0, TAU); ctx.fill();
            }
        }

        if (z.freezeTime > 0) {
            ctx.fillStyle = 'rgba(186, 230, 253, 0.4)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
            ctx.lineWidth = 2;
            const rBase = z.radius + 8;
            
            ctx.beginPath();
            for(let i=0; i<10; i++) {
                const angle = (i/10) * TAU;
                const r = rBase + (Math.sin(i * 3) * 5);
                ctx.lineTo(Math.cos(angle)*r, Math.sin(angle)*r);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.globalAlpha = 0.8;
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * TAU + (time * 0.2);
                ctx.save();
                ctx.rotate(angle);
                ctx.beginPath();
                const shardLen = rBase + 12;
                ctx.moveTo(rBase, -3);
                ctx.lineTo(shardLen, 0);
                ctx.lineTo(rBase, 3);
                ctx.closePath();
                ctx.fill();
                
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(rBase, 0);
                ctx.lineTo(shardLen, 0);
                ctx.stroke();
                ctx.restore();
            }
            
            ctx.fillStyle = '#fff';
            for(let i=0; i<10; i++) {
                const ra = (i * 123.45) % TAU;
                const rd = ((i * 67.89) % (rBase - 2));
                ctx.beginPath();
                ctx.arc(Math.cos(ra)*rd, Math.sin(ra)*rd, 1, 0, TAU);
                ctx.fill();
            }
            ctx.globalAlpha = 1.0;
        }

        if (z.shockTime > 0) {
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.5;
            ctx.shadowBlur = 15; ctx.shadowColor = '#facc15';
            const shockTimeSpeed = time * 0.2; 
            
            for (let i = 0; i < 5; i++) {
                const angle = (i / 5) * TAU + (shockTimeSpeed);
                const r1 = z.radius + 2;
                const r2 = z.radius + 12;
                
                ctx.beginPath();
                let curX = Math.cos(angle) * r1;
                let curY = Math.sin(angle) * r1;
                ctx.moveTo(curX, curY);
                
                for(let j=1; j<=3; j++) {
                    const segAngle = angle + (Math.random()-0.5) * 0.5;
                    const segR = r1 + (r2-r1) * (j/3);
                    curX = Math.cos(segAngle) * segR;
                    curY = Math.sin(segAngle) * segR;
                    ctx.lineTo(curX, curY);
                }
                ctx.stroke();
            }
            ctx.fillStyle = '#fff';
            for(let i=0; i<3; i++) {
                if(Math.random() > 0.5) {
                    const ra = Math.random()*TAU;
                    const rd = z.radius + Math.random()*10;
                    ctx.fillRect(Math.cos(ra)*rd, Math.sin(ra)*rd, 2, 2);
                }
            }
            ctx.shadowBlur = 0;
        }

        if (z.poisonTime > 0) {
            const orbitR = z.radius + 8;
            ctx.fillStyle = '#84cc16';
            for (let i = 0; i < 5; i++) {
                const angle = (time * 4) + (i * TAU / 5);
                const bx = Math.cos(angle) * orbitR;
                const by = Math.sin(angle) * orbitR;
                const bSize = 3 + Math.sin(time * 5 + i) * 2;
                ctx.globalAlpha = 0.7;
                ctx.beginPath(); ctx.arc(bx, by, bSize, 0, TAU); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.4;
                ctx.beginPath(); ctx.arc(bx - bSize*0.3, by - bSize*0.3, bSize*0.3, 0, TAU); ctx.fill();
                ctx.fillStyle = '#84cc16';
            }
            ctx.globalAlpha = 1.0;
        }

        ctx.restore();
    }

    private static drawHealthBar(ctx: CanvasRenderingContext2D, z: Zombie) {
        if (z.hp >= z.maxHp) return;
        ctx.save(); ctx.translate(z.x, z.y);
        const w = z.radius * 2; const y = -z.radius - 15;
        // Tỉ lệ máu tối thiểu là 0 để tránh thanh máu kéo dài khi sát thương cực lớn
        const hpPct = Math.max(0, z.hp / z.maxHp);
        ctx.fillStyle = '#1f2937'; ctx.fillRect(-w/2, y, w, 5);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(-w/2, y, w * hpPct, 5);
        ctx.restore();
    }
}
