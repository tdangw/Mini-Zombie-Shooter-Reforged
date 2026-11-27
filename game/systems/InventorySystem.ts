
import { System } from '../core/System';
import { ItemData, ItemCategory } from '../../types';
import { ItemManager } from './ItemManager';
import { LootEntity } from '../entities/LootEntity';

export class InventorySystem extends System {
    
    init() {}

    update(dt: number) {}

    // --- LOGIC MOVED FROM GAME.TS ---

    buyItem(item: ItemData, quantity: number = 1): boolean { 
        if (!item.price) return false; 
        const totalCost = item.price * quantity; 
        if (this.game.player.currency >= totalCost) { 
            if (this.game.player.addItemToInventory(item, quantity)) { 
                this.game.player.currency -= totalCost; 
                this.game.questSystem.onCollect(item.id); 
                this.game.syncStats(); 
                return true; 
            } else { 
                this.game.showFloatingText("INVENTORY FULL", this.game.player.x, this.game.player.y - 60, '#ef4444'); 
            } 
        } 
        return false; 
    }
  
    sellItem(item: ItemData, quantity: number = 1): boolean { 
        const inv = this.game.player.inventory; 
        const slotIndex = inv.findIndex(s => s.item.id === item.id); 
        
        if (slotIndex !== -1) { 
            const slot = inv[slotIndex]; 
            const amountToSell = Math.min(slot.count, quantity); 
            // Use Dynamic Price Calculation
            const sellPrice = ItemManager.getSellPrice(item); 
            
            this.game.player.currency += sellPrice * amountToSell; 
            slot.count -= amountToSell; 
            
            this.addToBuyback(item, amountToSell, sellPrice);

            if (slot.count <= 0) { 
                inv.splice(slotIndex, 1); 
            } 
            
            this.game.syncStats(); 
            return true; 
        } 
        return false; 
    }
  
    addToBuyback(item: ItemData, count: number, price: number) {
        this.cleanupBuyback();
        const existing = this.game.stats.buybackItems.find(b => b.item.id === item.id && b.price === price);
        if (existing) {
            existing.count += count;
            existing.soldAt = Date.now(); 
        } else {
            this.game.stats.buybackItems.unshift({
                item: { ...item },
                count,
                price,
                soldAt: Date.now()
            });
        }
        if (this.game.stats.buybackItems.length > 50) {
            this.game.stats.buybackItems.pop();
        }
    }
  
    buyBackItem(entryIndex: number): boolean {
        if (entryIndex < 0 || entryIndex >= this.game.stats.buybackItems.length) return false;
        const entry = this.game.stats.buybackItems[entryIndex];
        const cost = Math.ceil(entry.price * 1.1); 
        
        if (this.game.player.currency >= cost) {
            if (this.game.player.addItemToInventory(entry.item, 1)) {
                this.game.player.currency -= cost;
                entry.count--;
                if (entry.count <= 0) {
                    this.game.stats.buybackItems.splice(entryIndex, 1);
                }
                this.game.syncStats();
                return true;
            } else {
                this.game.showFloatingText("INVENTORY FULL", this.game.player.x, this.game.player.y - 60, '#ef4444');
            }
        } else {
            this.game.showFloatingText("NOT ENOUGH GOLD", this.game.player.x, this.game.player.y - 60, '#ef4444');
        }
        return false;
    }
  
    cleanupBuyback() {
        const now = Date.now();
        const ONE_DAY_MS = 24 * 60 * 60 * 1000;
        this.game.stats.buybackItems = this.game.stats.buybackItems.filter(e => now - e.soldAt < ONE_DAY_MS);
    }

    useItem(item: ItemData) {
        if (!this.game.player.checkCanUseItem(item)) return;

        if (item.category === ItemCategory.INSTANT) {
            if (item.id === 'orb_hp') this.game.player.hp = Math.min(this.game.player.computedMaxHp, this.game.player.hp + (item.value || 1));
            if (item.id === 'orb_mp') this.game.player.mp = Math.min(this.game.player.computedMaxMp, this.game.player.mp + (item.value || 1));
            if (item.id === 'orb_exp') this.game.player.gainExp(item.value || 1);
            
            // UPDATED: Buffs now add 15 seconds (capped at 60s stack)
            if (item.id === 'buff_dmg') this.game.player.damageBuffTime = Math.min(60, this.game.player.damageBuffTime + 15);
            if (item.id === 'buff_def') this.game.player.defenseBuffTime = Math.min(60, this.game.player.defenseBuffTime + 15);
            if (item.id === 'buff_spd') this.game.player.speedBuffTime = Math.min(60, this.game.player.speedBuffTime + 15);
            
        } else if (item.category === ItemCategory.CONSUMABLE) {
            if (item.id.includes('potion_hp')) { 
                this.game.player.hp = Math.min(this.game.player.computedMaxHp, this.game.player.hp + (item.value || 50)); 
                this.game.showFloatingText("HEAL", this.game.player.x, this.game.player.y - 40, '#ef4444'); 
            }
            if (item.id.includes('potion_mp')) { 
                this.game.player.mp = Math.min(this.game.player.computedMaxMp, this.game.player.mp + (item.value || 50)); 
                this.game.showFloatingText("MANA", this.game.player.x, this.game.player.y - 40, '#3b82f6'); 
            }
            if (item.id === 'potion_zp') { 
                this.game.player.addZp(item.value || 100); 
                this.game.showFloatingText("ZP", this.game.player.x, this.game.player.y - 40, '#a855f7'); 
            }
            if (item.id === 'potion_exp') { 
                const levels = this.game.player.gainExp(item.value || 100); 
                if (levels > 0) this.game.spawnLevelUpEffect(); 
                this.game.showFloatingText("EXP", this.game.player.x, this.game.player.y - 40, '#facc15'); 
            }
            if (item.id === 'box_lucky') this.openLuckyBox();
        } else if (item.category === ItemCategory.CURRENCY) { 
            this.game.player.currency += (item.value || 1); 
        }
    }

    openLuckyBox() { 
        const roll = Math.random(); 
        let reward = "Nothing"; 
        let color = "#fff"; 
        
        if (roll < 0.3) { 
            const gold = 500 + Math.floor(Math.random() * 500); 
            this.game.player.currency += gold; 
            reward = `${gold} Gold`; 
            color = "#facc15"; 
        } else if (roll < 0.6) { 
            const xp = 500; 
            this.game.player.gainExp(xp); 
            reward = `${xp} EXP`; 
            color = "#3b82f6"; 
        } else if (roll < 0.8) { 
            const zp = 200; 
            this.game.player.addZp(zp); 
            reward = `${zp} ZP`; 
            color = "#a855f7"; 
        } else if (roll < 0.95) { 
            const mat = ItemManager.getItem('mat_scrap'); 
            if (mat) { 
                this.game.player.addItemToInventory(mat, 5); 
                reward = "5x Scrap Metal"; 
                color = '#9ca3af'; 
            } 
        } else { 
            const item = ItemManager.getItem('main_gun_gold') || ItemManager.getItem('potion_hp_lrg'); 
            if (item) { 
                this.game.player.addItemToInventory(item, 1); 
                reward = item.name; 
                color = item.color; 
            } 
        } 
        this.game.showFloatingText(reward, this.game.player.x, this.game.player.y - 50, color); 
        this.game.spawnSparks(this.game.player.x, this.game.player.y - 50, 20, color); 
    }

    unlockInventoryPage(): boolean { 
        if (this.game.player.unlockedPages >= 5) return false; 
        const cost = [0, 0, 1000, 2000, 5000, 10000][this.game.player.unlockedPages + 1]; 
        if (this.game.player.currency >= cost) { 
            this.game.player.currency -= cost; 
            this.game.player.unlockedPages++; 
            this.game.syncStats(); 
            this.game.showFloatingText("BACKPACK UPGRADED", this.game.player.x, this.game.player.y - 60, '#2dd4bf'); 
            return true; 
        } 
        return false; 
    }

    playerDropItem(item: ItemData) { 
        if (this.game.player.consumeItem(item.id, 1)) { 
            const l = new LootEntity(this.game.player.x + (Math.random()-0.5)*40, this.game.player.y + (Math.random()-0.5)*40, item); 
            l.pickupDelay = 3.0; 
            this.game.entityManager.loot.push(l); 
            this.game.syncStats(); 
        } 
    }
    
    playerScrapItem(item: ItemData, amount: number) {
        const result = this.game.player.scrapItem(item.id, amount);
        if (result) {
            this.game.showFloatingText(`+${result.value} ${result.name}`, this.game.player.x, this.game.player.y - 60, '#fcd34d');
            this.game.spawnSparks(this.game.player.x, this.game.player.y - 60, 10, '#fcd34d');
            this.game.syncStats();
        }
    }
}
