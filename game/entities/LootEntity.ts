
import { Entity } from './Entity';
import { ItemData, ItemCategory, ItemRarity } from '../../types';
import { TAU } from '../../constants';
import { ItemRenderer } from '../renderers/ItemRenderer';
import { ItemManager } from '../systems/ItemManager';

export class LootEntity extends Entity {
  item: ItemData;
  floatOffset: number = 0;
  life: number = 60; 
  pickupDelay: number = 0; 
  
  constructor(x: number, y: number, item: ItemData, duration: number = 60) {
    super(x, y);
    this.radius = 12; 
    this.item = item;
    this.life = duration;
    this.floatOffset = Math.random() * TAU;
  }

  update(dt: number) {
    this.floatOffset += dt * 3;
    this.life -= dt;
    if (this.pickupDelay > 0) this.pickupDelay -= dt;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Hiệu ứng nhấp nháy khi sắp biến mất
    if (this.life < 5 && Math.floor(Date.now() / 200) % 2 === 0) return;

    const bob = Math.sin(this.floatOffset) * 3;
    const isEquipment = this.item.category === ItemCategory.EQUIPMENT;
    const rarity = this.item.rarity || ItemRarity.COMMON;
    
    // 1. Vẽ Hào Quang Độ Hiếm (Rarity Glow) dưới chân
    if (isEquipment && rarity !== ItemRarity.COMMON) {
        const rarityColor = ItemManager.getRarityColor(rarity);
        const pulse = 0.6 + Math.sin(this.floatOffset * 2) * 0.2;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 25);
        grad.addColorStop(0, rarityColor);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.globalAlpha = pulse * 0.4;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 25, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    // 2. Vẽ lõi vật phẩm bằng bộ engine tập trung
    // Kích thước 20px cho vật phẩm trên đất
    ItemRenderer.render(ctx, this.item, this.x, this.y + bob, 20);
  }
}
