
import { ItemData, ItemRarity } from '../../types';
import { TAU } from '../../constants';

export class ItemRenderer {
    /**
     * Vẽ lõi của vật phẩm lên context
     */
    static render(ctx: CanvasRenderingContext2D, item: ItemData, x: number, y: number, size: number) {
        ctx.save();
        ctx.translate(x, y);
        
        const scale = size / 24;
        ctx.scale(scale, scale);

        // Logic màu sắc: Nếu hỏng thì chuyển sang tông xám
        const isBroken = item.currentDurability !== undefined && item.currentDurability <= 0;
        const color = isBroken ? '#4b5563' : (item.color || '#fff');

        ctx.shadowBlur = isBroken ? 0 : 5;
        ctx.shadowColor = color;

        // Vẽ dựa trên drawType
        switch (item.drawType) {
            case 'flask': this.drawFlask(ctx, color); break;
            case 'gun': this.drawGun(ctx, color); break;
            case 'armor': this.drawArmor(ctx, color); break;
            case 'engine': this.drawEngine(ctx, color); break;
            case 'radar': this.drawRadar(ctx, color); break;
            case 'tire': this.drawTire(ctx, color); break;
            case 'chip': this.drawChip(ctx, color); break;
            case 'device': this.drawDevice(ctx, color); break;
            case 'material': this.drawMaterial(ctx, color); break;
            case 'gem': this.drawGem(ctx, color); break;
            case 'core': this.drawCore(ctx, color); break;
            case 'box': this.drawBox(ctx, color); break;
            case 'coin': this.drawCoin(ctx, color); break;
            case 'food': this.drawFood(ctx, color); break;
            case 'injector': this.drawInjector(ctx, color); break;
            case 'catalyst': this.drawCatalyst(ctx, color); break;
            default: this.drawOrb(ctx, color); break;
        }

        ctx.restore();
    }

    // --- ELEMENTAL ICON DRAWERS (REUSABLE) ---

    static drawFire(ctx: CanvasRenderingContext2D, size: number) {
        const s = size / 2;
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.bezierCurveTo(-s, s, -s, -s * 0.2, 0, -s);
        ctx.bezierCurveTo(s * 0.4, -s * 0.4, 0, 0, s * 0.6, s * 0.2);
        ctx.bezierCurveTo(s, s, 0, s, 0, s);
        ctx.fill();
        // Inner core
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, s * 0.4, s * 0.3, 0, TAU);
        ctx.fill();
    }

    static drawIce(ctx: CanvasRenderingContext2D, size: number) {
        const s = size / 2;
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = size * 0.15;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * TAU;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(angle) * s, Math.sin(angle) * s);
            ctx.stroke();
            // Small branches
            const bx = Math.cos(angle) * s * 0.6;
            const by = Math.sin(angle) * s * 0.6;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(angle + 0.8) * s * 0.3, by + Math.sin(angle + 0.8) * s * 0.3);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(angle - 0.8) * s * 0.3, by + Math.sin(angle - 0.8) * s * 0.3);
            ctx.stroke();
        }
    }

    static drawShock(ctx: CanvasRenderingContext2D, size: number) {
        const s = size / 2;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(s * 0.2, -s);
        ctx.lineTo(-s * 0.6, s * 0.1);
        ctx.lineTo(0, s * 0.1);
        ctx.lineTo(-s * 0.2, s);
        ctx.lineTo(s * 0.6, -s * 0.1);
        ctx.lineTo(0, -s * 0.1);
        ctx.closePath();
        ctx.fill();
    }

    static drawPoison(ctx: CanvasRenderingContext2D, size: number) {
        const s = size / 2;
        ctx.fillStyle = '#84cc16';
        // Main drop
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s, 0, s, s, 0, s);
        ctx.bezierCurveTo(-s, s, -s, 0, 0, -s);
        ctx.fill();
        // Bubbles
        ctx.fillStyle = '#bef264';
        ctx.beginPath();
        ctx.arc(-s * 0.3, s * 0.2, s * 0.2, 0, TAU);
        ctx.arc(s * 0.4, s * 0.5, s * 0.15, 0, TAU);
        ctx.fill();
    }

    // --- ITEM DRAWERS ---

    private static drawFlask(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = '#78350f'; ctx.fillRect(-3, -10, 6, 3); // Nút
        ctx.fillStyle = '#d1d5db'; ctx.fillRect(-2, -7, 4, 5);  // Cổ
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 2, 8, 0, TAU); ctx.fill(); // Thân
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(3, -1, 2, 0, TAU); ctx.fill(); // Phản chiếu
    }

    private static drawGun(ctx: CanvasRenderingContext2D, color: string) {
        ctx.rotate(-Math.PI / 4);
        ctx.fillStyle = color; ctx.fillRect(-4, -8, 8, 16);
        ctx.fillStyle = '#374151'; ctx.fillRect(-2, -12, 4, 4);
        ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
    }

    private static drawArmor(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -10); ctx.lineTo(9, -6); ctx.lineTo(7, 8); ctx.lineTo(0, 11);
        ctx.lineTo(-7, 8); ctx.lineTo(-9, -6); ctx.closePath(); ctx.fill();
    }

    private static drawMaterial(ctx: CanvasRenderingContext2D, color: string) {
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(-7, -7, 14, 14);
        ctx.fillStyle = color; ctx.globalAlpha = 0.3; ctx.fillRect(-7, -7, 14, 14); ctx.globalAlpha = 1;
    }

    private static drawGem(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -10); ctx.lineTo(8, -2); ctx.lineTo(0, 11); ctx.lineTo(-8, -2);
        ctx.closePath(); ctx.fill();
    }

    private static drawDevice(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(-6, -9, 12, 18, 2); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.strokeRect(-6, -9, 12, 18);
        ctx.fillStyle = '#06b6d4'; ctx.fillRect(-4, -7, 8, 8);
    }

    private static drawCoin(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#78350f'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 1);
    }

    private static drawCore(ctx: CanvasRenderingContext2D, color: string) {
        ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.stroke();
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
    }

    private static drawBox(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color; ctx.fillRect(-8, -8, 16, 16);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(-8, -8, 16, 16);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 1);
    }

    private static drawOrb(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    }

    private static drawEngine(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color; ctx.fillRect(-8, -6, 16, 12);
        ctx.fillStyle = '#4b5563'; ctx.fillRect(-11, -4, 3, 8); ctx.fillRect(8, -4, 3, 8);
    }

    private static drawRadar(ctx: CanvasRenderingContext2D, color: string) {
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6, -6); ctx.stroke();
    }

    private static drawTire(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.stroke();
    }

    private static drawChip(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color; ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeStyle = color; ctx.lineWidth = 1.5;
        for(let i=-5; i<=5; i+=5) {
            ctx.beginPath(); ctx.moveTo(-10, i); ctx.lineTo(-7, i); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(7, i); ctx.lineTo(10, i); ctx.stroke();
        }
    }

    private static drawFood(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 2, 7, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -8); ctx.stroke();
    }

    private static drawInjector(ctx: CanvasRenderingContext2D, color: string) {
        ctx.fillStyle = color; ctx.fillRect(-2, -6, 4, 12);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(-3, 6, 6, 2); ctx.fillRect(-1, -10, 2, 4);
    }

    private static drawCatalyst(ctx: CanvasRenderingContext2D, color: string) {
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(0, -10); ctx.lineTo(9, 8); ctx.lineTo(-9, 8); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 2, 3, 0, TAU); ctx.fill();
    }
}
