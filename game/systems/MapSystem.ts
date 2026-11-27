
import { Game } from '../Game';
import { CONFIG, TAU } from '../../constants';
import { ZoneManager, Direction8 } from './ZoneManager';

export class MapSystem {
  game: Game;
  
  readonly PORTAL_THICKNESS = 40;
  readonly PORTAL_LENGTH = 120;
  
  // New: Offset for the West Portal to avoid left-side UI
  readonly WEST_PORTAL_OFFSET = 80; 

  constructor(game: Game) {
    this.game = game;
  }

  update(dt: number) {
    if (this.game.portalTriggered) return;
    if (this.game.isSpectating) return; // Disable portal trigger while spectating

    const player = this.game.player;
    const w = this.game.worldWidth;
    const h = this.game.worldHeight;
    const thick = this.PORTAL_THICKNESS;
    const len = this.PORTAL_LENGTH;
    const wOffset = this.WEST_PORTAL_OFFSET;
    
    const neighbors = ZoneManager.getNeighbors8(this.game.mapLevel);

    // --- COLLISION CHECKS ---

    // 1. CARDINALS (Center of walls)
    // North
    if (neighbors.N !== null && player.y < thick && Math.abs(player.x - w/2) < len) {
        this.triggerPortal(neighbors.N);
    }
    // South
    if (neighbors.S !== null && player.y > h - thick && Math.abs(player.x - w/2) < len) {
        this.triggerPortal(neighbors.S);
    }
    // West (Moved Inwards)
    if (neighbors.W !== null && player.x < wOffset + thick && player.x > wOffset - 20 && Math.abs(player.y - h/2) < len) {
        this.triggerPortal(neighbors.W);
    }
    // East
    if (neighbors.E !== null && player.x > w - thick && Math.abs(player.y - h/2) < len) {
        this.triggerPortal(neighbors.E);
    }
    
    // 2. CORNERS (UI Adjusted Positions)
    const nwCenter = 450 + (len / 2);
    if (neighbors.NW !== null && player.y < thick && Math.abs(player.x - nwCenter) < len) {
        this.triggerPortal(neighbors.NW);
    }

    const neCenter = w - 350 + (len / 2);
    if (neighbors.NE !== null && player.y < thick && Math.abs(player.x - neCenter) < len) {
        this.triggerPortal(neighbors.NE);
    }

    const swCenter = 350 + (len / 2);
    if (neighbors.SW !== null && player.y > h - thick && Math.abs(player.x - swCenter) < len) {
        this.triggerPortal(neighbors.SW);
    }

    const seCenter = w - 650 + (len / 2);
    if (neighbors.SE !== null && player.y > h - thick && Math.abs(player.x - seCenter) < len) {
        this.triggerPortal(neighbors.SE);
    }
  }
  
  private triggerPortal(targetId: number) {
      this.game.portalTriggered = true;
      if (this.game.onPortalEnter) this.game.onPortalEnter(targetId);
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.game.mapLevel === 0) {
        this.drawLabInterior(ctx);
    } else {
        const camera = this.game.camera;
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1; 
        const gridSize = 100;
        const startX = Math.floor(camera.x / gridSize) * gridSize; 
        const startY = Math.floor(camera.y / gridSize) * gridSize;
        ctx.beginPath();
        for(let x = startX; x < camera.x + this.game.canvas.width; x+=gridSize) { 
           ctx.moveTo(x, camera.y); ctx.lineTo(x, camera.y + this.game.canvas.height); 
        }
        for(let y = startY; y < camera.y + this.game.canvas.height; y+=gridSize) { 
           ctx.moveTo(camera.x, y); ctx.lineTo(camera.x + this.game.canvas.width, y); 
        }
        ctx.stroke();
    }

    const neighbors = ZoneManager.getNeighbors8(this.game.mapLevel);
    const w = this.game.worldWidth;
    const h = this.game.worldHeight;
    const len = this.PORTAL_LENGTH;
    const thick = this.PORTAL_THICKNESS;
    const wOffset = this.WEST_PORTAL_OFFSET;

    if (neighbors.N !== null) this.drawRectPortal(ctx, w/2 - len/2, 0, len, thick, `Z-${neighbors.N}`, '#ef4444');
    if (neighbors.S !== null) this.drawRectPortal(ctx, w/2 - len/2, h - thick, len, thick, `Z-${neighbors.S}`, '#3b82f6');
    if (neighbors.W !== null) this.drawRectPortal(ctx, wOffset, h/2 - len/2, thick, len, `Z-${neighbors.W}`, '#ef4444');
    if (neighbors.E !== null) this.drawRectPortal(ctx, w - thick, h/2 - len/2, thick, len, `Z-${neighbors.E}`, '#3b82f6');

    if (neighbors.NW !== null) this.drawRectPortal(ctx, 450, 0, len, thick, `Z-${neighbors.NW}`, '#a855f7');
    if (neighbors.NE !== null) this.drawRectPortal(ctx, w - 350, 0, len, thick, `Z-${neighbors.NE}`, '#a855f7');
    if (neighbors.SW !== null) this.drawRectPortal(ctx, 350, h - thick, len, thick, `Z-${neighbors.SW}`, '#a855f7');
    if (neighbors.SE !== null) this.drawRectPortal(ctx, w - 650, h - thick, len, thick, `Z-${neighbors.SE}`, '#a855f7');
  }

  drawRectPortal(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, color: string) {
      ctx.save();
      ctx.fillStyle = '#020617'; 
      ctx.shadowColor = color; 
      ctx.shadowBlur = 15;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      
      ctx.fillStyle = '#fff'; 
      ctx.font = 'bold 12px monospace'; 
      ctx.textAlign = 'center'; 
      ctx.textBaseline = 'middle';
      
      if (h > w) {
          ctx.translate(x + w/2, y + h/2);
          ctx.rotate(-Math.PI/2);
          ctx.fillText(label, 0, 0);
      } else {
          ctx.fillText(label, x + w/2, y + h/2);
      }
      ctx.restore();
  }

  drawWeatherIcon(ctx: CanvasRenderingContext2D, x: number, y: number, type: string) {
      ctx.save();
      ctx.translate(x, y);
      if (type === 'clear') {
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1;
          for(let i=0; i<8; i++) {
              const a = (i/8)*TAU;
              ctx.beginPath(); ctx.moveTo(Math.cos(a)*6, Math.sin(a)*6); ctx.lineTo(Math.cos(a)*8, Math.sin(a)*8); ctx.stroke();
          }
      } else if (type === 'rain' || type === 'acid_rain') {
          ctx.fillStyle = type === 'acid_rain' ? '#84cc16' : '#94a3b8';
          ctx.beginPath(); ctx.arc(-3, 1, 4, 0, TAU); ctx.arc(3, 1, 4, 0, TAU); ctx.arc(0, -2, 5, 0, TAU); ctx.fill();
          ctx.strokeStyle = type === 'acid_rain' ? '#bef264' : '#60a5fa';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(-3, 6); ctx.lineTo(-4, 9); ctx.moveTo(0, 6); ctx.lineTo(-1, 9); ctx.moveTo(3, 6); ctx.lineTo(2, 9); ctx.stroke();
      } else if (type === 'storm') {
          ctx.fillStyle = '#475569';
          ctx.beginPath(); ctx.arc(-3, 1, 4, 0, TAU); ctx.arc(3, 1, 4, 0, TAU); ctx.arc(0, -2, 5, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-2, 7); ctx.lineTo(2, 7); ctx.lineTo(-1, 11); ctx.stroke();
      } else if (type === 'snow') {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
          ctx.beginPath();
          for(let i=0; i<3; i++) {
              const a = (i/3) * Math.PI;
              ctx.moveTo(Math.cos(a)*5, Math.sin(a)*5); ctx.lineTo(Math.cos(a+Math.PI)*5, Math.sin(a+Math.PI)*5);
          }
          ctx.stroke();
      } else if (type === 'fog') {
          ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
          ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(6, -2); ctx.moveTo(-4, 2); ctx.lineTo(4, 2); ctx.stroke();
      }
      ctx.restore();
  }

  drawMiniMap(ctx: CanvasRenderingContext2D) {
      const w = 180;
      const h = w * (this.game.worldHeight / this.game.worldWidth);
      const margin = 0; 
      const x = this.game.canvas.width - w - margin;
      const y = margin;
      const footerH = 36; 

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);

      const sx = w / this.game.worldWidth;
      const sy = h / this.game.worldHeight;
      const neighbors = ZoneManager.getNeighbors8(this.game.mapLevel);

      ctx.fillStyle = '#3b82f6';
      
      // Fix: Dùng neighbors.X !== null thay vì if(neighbors.X) để vẽ ID 0
      if (neighbors.N !== null) ctx.fillRect(x + w/2 - 10, y, 20, 4);
      if (neighbors.S !== null) ctx.fillRect(x + w/2 - 10, y + h - 4, 20, 4);
      if (neighbors.W !== null) ctx.fillRect(x + (this.WEST_PORTAL_OFFSET * sx), y + h/2 - 10, 4, 20);
      if (neighbors.E !== null) ctx.fillRect(x + w - 4, y + h/2 - 10, 4, 20);
      
      if (neighbors.NW !== null) ctx.fillRect(x + 450 * sx, y, 15, 4);
      if (neighbors.NE !== null) ctx.fillRect(x + (this.game.worldWidth - 350) * sx, y, 15, 4);
      if (neighbors.SW !== null) ctx.fillRect(x + 350 * sx, y + h - 4, 15, 4);
      if (neighbors.SE !== null) ctx.fillRect(x + (this.game.worldWidth - 650) * sx, y + h - 4, 15, 4);
      
      for (const l of this.game.loot) {
          if (!l.active) continue;
          ctx.fillStyle = l.item.color || '#fbbf24';
          ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 1.5, 0, Math.PI * 2); ctx.fill();
      }

      for (const z of this.game.zombies) {
          if (!z.active) continue;
          if (z.isBoss) {
              ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x + z.x * sx, y + z.y * sy, 3, 0, Math.PI * 2); ctx.fill();
          } else {
              ctx.fillStyle = '#64748b'; ctx.fillRect(x + z.x * sx - 1, y + z.y * sy - 1, 2, 2);
          }
      }
      
      const px = x + this.game.player.x * sx;
      const py_player = y + this.game.player.y * sy;
      
      if (this.game.isSpectating) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
          ctx.beginPath(); ctx.arc(px, py_player, 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      } else {
          ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(px, py_player, 3, 0, Math.PI * 2); ctx.fill();
      }

      const cx = x + this.game.camera.x * sx;
      const cy = y + this.game.camera.y * sy;
      const cw = this.game.camera.w * sx;
      const ch = this.game.camera.h * sy;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(cx, cy, cw, ch);
      
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)'; ctx.fillRect(x, y + h, w, footerH); 
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const zoneName = this.game.mapLevel === 0 ? "HOME" : `Z-${this.game.mapLevel}`; 
      ctx.fillText(zoneName, x + 6, y + h + footerH/2);
      
      ctx.textAlign = 'right';
      if (this.game.environmentSystem) {
          const time = this.game.environmentSystem.getClockString();
          const weather = this.game.environmentSystem.weather.toUpperCase();
          const rawWeather = this.game.environmentSystem.weather;
          ctx.fillStyle = rawWeather === 'clear' ? '#facc15' : '#60a5fa';
          ctx.font = 'bold 10px monospace';
          this.drawWeatherIcon(ctx, x + w - 95, y + h + 10, rawWeather);
          ctx.fillText(`${weather} ${time}`, x + w - 6, y + h + 10);
      }
      ctx.fillStyle = '#94a3b8'; ctx.font = '10px monospace';
      ctx.fillText(`POS: ${Math.round(this.game.player.x)}, ${Math.round(this.game.player.y)}`, x + w - 6, y + h + 24);
      ctx.restore();
  }

  drawLabInterior(ctx: CanvasRenderingContext2D) {
      const w = this.game.worldWidth;
      const h = this.game.worldHeight;
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
      ctx.beginPath();
      const tileSize = 100;
      for(let x=0; x<=w; x+=tileSize) { ctx.moveTo(x,0); ctx.lineTo(x,h); }
      for(let y=0; y<=h; y+=tileSize) { ctx.moveTo(0,y); ctx.lineTo(w,y); }
      ctx.stroke();
      ctx.fillStyle = '#475569'; ctx.fillRect(100, 100, 80, 140);
      ctx.fillStyle = '#78350f'; ctx.fillRect(100, h - 200, 160, 80);
      ctx.fillStyle = '#000'; ctx.fillRect(w/2 - 120, 50, 240, 10); 
      this.drawMonitor(ctx, w/2 - 100, 20, '#0ea5e9');
      this.drawMonitor(ctx, w/2 + 20, 20, '#f59e0b');
  }
  
  drawMonitor(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(x, y, 80, 50);
      ctx.fillStyle = color; ctx.globalAlpha = 0.3 + Math.sin(Date.now() / 200) * 0.1;
      ctx.fillRect(x+4, y+4, 72, 42); ctx.globalAlpha = 1.0;
      ctx.strokeStyle = '#475569'; ctx.strokeRect(x, y, 80, 50);
  }
}
