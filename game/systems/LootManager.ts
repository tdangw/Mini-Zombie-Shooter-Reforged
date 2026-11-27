
import { ItemData, ItemCategory, ItemRarity } from '../../types';
import { ItemManager } from './ItemManager';

export class LootManager {
    globalDropRate: number = 0.8;
    weightedItems: ItemData[] = [];
    totalWeight: number = 0;

    constructor() {
        this.buildWeightedPool();
    }
    
    buildWeightedPool() {
        const allItems = ItemManager.getAllItems();
        this.weightedItems = allItems.filter(item => item.lootWeight && item.lootWeight > 0);
        this.totalWeight = this.weightedItems.reduce((sum, item) => sum + (item.lootWeight || 0), 0);
    }

    static getPoolByTier(tier: number): ItemData[] {
        const allItems = ItemManager.getAllItems();
        if (tier === 0) {
            // Boss Pool
            const ids = ['main_gun_gold', 'chassis_heavy', 'device_warp', 'potion_zp', 'mat_void', 'mat_plasma', 'mat_starlight', 'gem_ruby', 'box_lucky'];
            return ids.map(id => ItemManager.getItem(id)!).filter(Boolean).map(i => {
                if (i.category === ItemCategory.EQUIPMENT) i.rarity = ItemRarity.LEGENDARY;
                return i;
            });
        } else if (tier === 1) {
            // Mini Boss Pool
            const ids = ['main_gun_plasma', 'chassis_std', 'device_warp', 'potion_exp', 'mat_gear', 'mat_alloy', 'gem_topaz', 'box_lucky'];
            return ids.map(id => ItemManager.getItem(id)!).filter(Boolean).map(i => {
                if (i.category === ItemCategory.EQUIPMENT) i.rarity = ItemRarity.EPIC;
                return i;
            });
        } else {
            // Common Pool
            return allItems.filter(item => item.lootWeight && item.lootWeight > 0).slice(0, 12).map(i => {
                const copy = { ...i };
                if (copy.category === ItemCategory.EQUIPMENT) copy.rarity = ItemRarity.COMMON;
                return copy;
            });
        }
    }

    getDrop(tier: number = 2): ItemData | null {
        let baseItem: ItemData | null = null;
        if (tier === 0) {
            const roll = Math.random();
            if (roll < 0.3) baseItem = ItemManager.getItem('main_gun_gold');
            else if (roll < 0.6) baseItem = ItemManager.getItem('chassis_heavy');
            else if (roll < 0.9) baseItem = ItemManager.getItem('device_warp'); 
            else baseItem = ItemManager.getItem('potion_zp');
        } else if (tier === 1) {
            const roll = Math.random();
            if (roll < 0.4) baseItem = ItemManager.getItem('main_gun_plasma');
            else if (roll < 0.7) baseItem = ItemManager.getItem('chassis_std');
            else if (roll < 0.8) baseItem = ItemManager.getItem('device_warp'); 
            else baseItem = ItemManager.getItem('potion_exp');
        } else {
            const globalRoll = Math.random();
            if (globalRoll <= this.globalDropRate) {
                if (this.totalWeight > 0) {
                    const roll = Math.random() * this.totalWeight;
                    let cumulative = 0;
                    for (const item of this.weightedItems) {
                        cumulative += (item.lootWeight || 0);
                        if (roll <= cumulative) {
                            baseItem = item;
                            break;
                        }
                    }
                }
                if (!baseItem) baseItem = ItemManager.getItem('orb_exp');
            }
        }

        if (baseItem) {
            return ItemManager.generateLootItem(baseItem, tier);
        }
        return null;
    }
}
