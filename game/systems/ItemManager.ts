
import { ItemData, ItemCategory, ItemStats, ItemRarity } from '../../types';
import { CONFIG } from '../../constants';

export class ItemManager {
    static EFFECT_CHANCE_BY_RARITY: Record<ItemRarity, number> = {
        [ItemRarity.COMMON]: 0.05,
        [ItemRarity.RARE]: 0.10,
        [ItemRarity.EPIC]: 0.15,
        [ItemRarity.LEGENDARY]: 0.20,
        [ItemRarity.MYTHICAL]: 0.25,
        [ItemRarity.DIVINE]: 0.30
    };

    static ITEMS: Record<string, ItemData> = {
        // --- VẬT PHẨM RƠI TỨC THÌ (KHÔNG BÁN TRONG SHOP) ---
        'orb_hp': { id: 'orb_hp', name: 'Vitality Stone', category: ItemCategory.INSTANT, color: CONFIG.COLORS.ITEM_HP, description: 'Restores small HP instantly on pickup.', value: 10, drawType: 'orb', lootWeight: 20, inShop: false },
        'orb_mp': { id: 'orb_mp', name: 'Energy Stone', category: ItemCategory.INSTANT, color: CONFIG.COLORS.ITEM_MP, description: 'Restores small MP instantly on pickup.', value: 5, drawType: 'orb', lootWeight: 20, inShop: false },
        'orb_exp': { id: 'orb_exp', name: 'Essence', category: ItemCategory.INSTANT, color: CONFIG.COLORS.ITEM_EXP, description: 'Grants small EXP boost.', value: 50, drawType: 'orb', lootWeight: 50, inShop: false },
        'gold_coin': { id: 'gold_coin', name: 'Gold Coin', category: ItemCategory.CURRENCY, color: '#FFD700', description: 'Currency dropped by enemies.', value: 1, drawType: 'coin', lootWeight: 30, inShop: false },

        // --- BÌNH THUỐC & TIÊU THỤ (BÁN TRONG SHOP) ---
        'potion_hp': { id: 'potion_hp', name: 'Health Potion', category: ItemCategory.CONSUMABLE, color: '#ef4444', description: 'Restores +60 HP.', value: 60, price: 100, sellPrice: 50, maxStack: 999, drawType: 'flask', inShop: true, lootWeight: 10 },
        'potion_mp': { id: 'potion_mp', name: 'Mana Potion', category: ItemCategory.CONSUMABLE, color: '#3b82f6', description: 'Restores +50 MP.', value: 50, price: 100, sellPrice: 50, maxStack: 999, drawType: 'flask', inShop: true, lootWeight: 10 },
        'potion_zp': { id: 'potion_zp', name: 'ZP Battery', category: ItemCategory.CONSUMABLE, color: '#a855f7', description: 'Restores +200 ZP for Ultimates.', value: 200, price: 500, sellPrice: 250, maxStack: 999, drawType: 'flask', inShop: true },
        'potion_exp': { id: 'potion_exp', name: 'EXP Vial', category: ItemCategory.CONSUMABLE, color: '#eab308', description: 'Grants a significant +500 EXP boost.', value: 500, price: 1500, sellPrice: 750, maxStack: 999, drawType: 'flask', inShop: true },
        'box_lucky': { id: 'box_lucky', name: 'Lucky Box', category: ItemCategory.CONSUMABLE, color: '#d946ef', description: 'Contains random rewards.', value: 0, price: 1000, sellPrice: 500, maxStack: 999, drawType: 'box', inShop: true, lootWeight: 2 },

        // --- THIẾT BỊ DỊCH CHUYỂN (BÁN TRONG SHOP) ---
        'device_warp': { id: 'device_warp', name: 'Warp Device', category: ItemCategory.CONSUMABLE, color: '#06b6d4', description: 'Warp to any unlocked zone from the map.', value: 0, price: 2000, sellPrice: 1000, maxStack: 999, drawType: 'device', inShop: true },
        'device_death_warp': { id: 'device_death_warp', name: 'Death Recall', category: ItemCategory.CONSUMABLE, color: '#ef4444', description: 'Warp back to your last death location.', value: 0, price: 5000, sellPrice: 2500, maxStack: 999, drawType: 'device', inShop: true },
        'device_npc_warp': { id: 'device_npc_warp', name: 'Home Signal', category: ItemCategory.CONSUMABLE, color: '#2dd4bf', description: 'Instantly warp back to Safe Haven.', value: 0, price: 800, sellPrice: 400, maxStack: 999, drawType: 'device', inShop: true },

        // --- NGUYÊN LIỆU (BÁN TRONG SHOP) ---
        'mat_scrap': { id: 'mat_scrap', name: 'Scrap Metal', category: ItemCategory.MATERIAL, color: '#9ca3af', description: 'Upgrades +1 to +4 (Common)', drawType: 'material', maxStack: 999, inShop: true, price: 100, lootWeight: 15 },
        'mat_fiber': { id: 'mat_fiber', name: 'Fiber Cloth', category: ItemCategory.MATERIAL, color: '#3b82f6', description: 'Upgrades +5 to +7 (Rare)', drawType: 'material', maxStack: 999, inShop: true, price: 500, lootWeight: 10 },
        'mat_gear': { id: 'mat_gear', name: 'Mechanical Gear', category: ItemCategory.MATERIAL, color: '#a855f7', description: 'Upgrades +8 to +9 (Epic)', drawType: 'material', maxStack: 999, inShop: true, price: 1500, lootWeight: 5 },
        'mat_alloy': { id: 'mat_alloy', name: 'Advanced Alloy', category: ItemCategory.MATERIAL, color: '#f97316', description: 'Upgrades +10 to +12 (Legendary)', drawType: 'material', maxStack: 999, inShop: true, price: 4000, lootWeight: 2 },
        'mat_plasma': { id: 'mat_plasma', name: 'Plasma Crystal', category: ItemCategory.MATERIAL, color: '#dc2626', description: 'Upgrades +13 to +15 (Mythical)', drawType: 'material', maxStack: 999, inShop: true, price: 15000, lootWeight: 1 },
        'mat_starlight': { id: 'mat_starlight', name: 'Starlight Fragment', category: ItemCategory.MATERIAL, color: '#facc15', description: 'Upgrades +16 to +20 (Divine)', drawType: 'material', maxStack: 999, inShop: true, price: 50000, lootWeight: 0.5 },
        'mat_void': { id: 'mat_void', name: 'Void Core', category: ItemCategory.MATERIAL, color: '#8b5cf6', description: 'Used for Awakening +20 items.', drawType: 'core', maxStack: 999, inShop: true, price: 100000, lootWeight: 0.1 },
        'mat_stabilizer': { id: 'mat_stabilizer', name: 'Stability Injector', category: ItemCategory.MATERIAL, color: '#4ade80', description: 'Prevents item downgrade on fail.', drawType: 'injector', maxStack: 999, inShop: true, price: 2500 },
        'mat_catalyst': { id: 'mat_catalyst', name: 'Resonance Catalyst', category: ItemCategory.MATERIAL, color: '#f87171', description: '+10% Success Rate in Forge.', drawType: 'catalyst', maxStack: 999, inShop: true, price: 5000 },

        // --- ĐÁ LINH HỒN (BÁN TRONG SHOP) ---
        'gem_ruby': { id: 'gem_ruby', name: 'Ruby', category: ItemCategory.SOULSTONE, color: '#ef4444', description: 'Socket Gem: Adds flat Health.', stats: { hp: 50 }, drawType: 'gem', maxStack: 999, inShop: true, price: 5000 },
        'gem_sapphire': { id: 'gem_sapphire', name: 'Sapphire', category: ItemCategory.SOULSTONE, color: '#3b82f6', description: 'Socket Gem: Adds flat Mana.', stats: { mp: 30 }, drawType: 'gem', maxStack: 999, inShop: true, price: 5000 },
        'gem_topaz': { id: 'gem_topaz', name: 'Topaz', category: ItemCategory.SOULSTONE, color: '#facc15', description: 'Socket Gem: Adds flat Defense.', stats: { defense: 10 }, drawType: 'gem', maxStack: 999, inShop: true, price: 5000 },
        'gem_amethyst': { id: 'gem_amethyst', name: 'Amethyst', category: ItemCategory.SOULSTONE, color: '#a855f7', description: 'Socket Gem: Adds flat Damage.', stats: { damage: 15 }, drawType: 'gem', maxStack: 999, inShop: true, price: 8000 },

        // --- TRANG BỊ CƠ BẢN ---
        'main_gun_basic': { id: 'main_gun_basic', name: 'Rusty MG', category: ItemCategory.EQUIPMENT, equipmentSlot: 'main_gun', color: '#92400e', description: 'Reliable entry-level machine gun.', stats: { damage: 5 }, price: 200, sellPrice: 100, maxStack: 1, drawType: 'gun', inShop: true, maxDurability: 300, currentDurability: 300 },
        'chassis_basic': { id: 'chassis_basic', name: 'Scrap Chassis', category: ItemCategory.EQUIPMENT, equipmentSlot: 'chassis', color: '#ef4444', description: 'Lightweight metal frame.', stats: { defense: 5 }, price: 200, sellPrice: 100, maxStack: 1, drawType: 'armor', inShop: true, maxDurability: 300, currentDurability: 300 },
        'engine_basic': { id: 'engine_basic', name: 'V4 Engine', category: ItemCategory.EQUIPMENT, equipmentSlot: 'engine', color: '#f97316', description: 'Standard industrial engine.', stats: { speed: 20 }, price: 300, sellPrice: 150, maxStack: 1, drawType: 'engine', inShop: true, maxDurability: 400, currentDurability: 400 },
        'radar_basic': { id: 'radar_basic', name: 'Scout Radar', category: ItemCategory.EQUIPMENT, equipmentSlot: 'radar', color: '#38bdf8', description: 'Enhances targeting systems (Crit Rate).', stats: { critRate: 5 }, price: 500, sellPrice: 250, maxStack: 1, drawType: 'radar', inShop: true, maxDurability: 400, currentDurability: 400 },
        'tires_basic': { id: 'tires_basic', name: 'Rubber Tires', category: ItemCategory.EQUIPMENT, equipmentSlot: 'tires', color: '#64748b', description: 'Standard wheels for rough terrain.', stats: { speed: 30 }, price: 400, sellPrice: 200, maxStack: 1, drawType: 'tire', inShop: true, maxDurability: 500, currentDurability: 500 },
        'chip_basic': { id: 'chip_basic', name: 'Logistics Chip', category: ItemCategory.EQUIPMENT, equipmentSlot: 'chip', color: '#22c55e', description: 'Optimizes weapon firing speed.', stats: { attackSpeed: 10 }, price: 800, sellPrice: 400, maxStack: 1, drawType: 'chip', inShop: true, maxDurability: 400, currentDurability: 400 },
        'aux_basic': { id: 'aux_basic', name: 'Aux Battery', category: ItemCategory.EQUIPMENT, equipmentSlot: 'aux', color: '#f43f5e', description: 'Emergency power backup for HP/DEF.', stats: { hp: 50, defense: 5 }, price: 600, sellPrice: 300, maxStack: 1, drawType: 'device', inShop: true, maxDurability: 500, currentDurability: 500 },

        // --- TRANG BỊ NGUYÊN TỐ (CAO CẤP) ---
        'main_gun_fire': { id: 'main_gun_fire', name: 'Inferno MG', category: ItemCategory.EQUIPMENT, equipmentSlot: 'main_gun', color: '#fb923c', description: 'Fires incendiary rounds that burn targets.', damageType: 'fire', stats: { damage: 18 }, rarity: ItemRarity.RARE, price: 3500, sellPrice: 1750, maxStack: 1, drawType: 'gun', inShop: true, maxDurability: 500, currentDurability: 500 },
        'main_gun_ice': { id: 'main_gun_ice', name: 'Glacial MG', category: ItemCategory.EQUIPMENT, equipmentSlot: 'main_gun', color: '#bae6fd', description: 'Fires cryo-shards that freeze hostiles.', damageType: 'ice', stats: { damage: 16 }, rarity: ItemRarity.RARE, price: 3500, sellPrice: 1750, maxStack: 1, drawType: 'gun', inShop: true, maxDurability: 500, currentDurability: 500 },
        'main_gun_shock': { id: 'main_gun_shock', name: 'Volt MG', category: ItemCategory.EQUIPMENT, equipmentSlot: 'main_gun', color: '#fef08a', description: 'Discharges electric bolts that stun enemies.', damageType: 'shock', stats: { damage: 14 }, rarity: ItemRarity.RARE, price: 3500, sellPrice: 1750, maxStack: 1, drawType: 'gun', inShop: true, maxDurability: 500, currentDurability: 500 },
        'main_gun_poison': { id: 'main_gun_poison', name: 'Toxic MG', category: ItemCategory.EQUIPMENT, equipmentSlot: 'main_gun', color: '#84cc16', description: 'Injects corrosive toxins into targets.', damageType: 'poison', stats: { damage: 15 }, rarity: ItemRarity.RARE, price: 3500, sellPrice: 1750, maxStack: 1, drawType: 'gun', inShop: true, maxDurability: 500, currentDurability: 500 },
        
        // --- TRANG BỊ HUYỀN THOẠI ---
        'main_gun_gold': { id: 'main_gun_gold', name: 'Golden Reaper', category: ItemCategory.EQUIPMENT, equipmentSlot: 'main_gun', color: '#facc15', description: 'Elite armament. Devastating power.', stats: { damage: 45, attackSpeed: 15, critRate: 5 }, rarity: ItemRarity.LEGENDARY, price: 25000, sellPrice: 12500, maxStack: 1, drawType: 'gun', inShop: true, maxDurability: 1000, currentDurability: 1000 },
        'chassis_heavy': { id: 'chassis_heavy', name: 'Titan Plate', category: ItemCategory.EQUIPMENT, equipmentSlot: 'chassis', color: '#475569', description: 'Heavy military-grade protection.', stats: { defense: 40, hp: 150 }, rarity: ItemRarity.EPIC, price: 8000, sellPrice: 4000, maxStack: 1, drawType: 'armor', inShop: true, maxDurability: 1200, currentDurability: 1200 },
    };

    static getItem(id: string): ItemData | null {
        if (this.ITEMS[id]) {
            const item = { ...this.ITEMS[id] };
            if (item.category === ItemCategory.EQUIPMENT) {
                if(!item.rarity) item.rarity = ItemRarity.COMMON;
                if(item.maxDurability === undefined) {
                    item.maxDurability = 400;
                    item.currentDurability = 400;
                }
                item.effectChance = this.EFFECT_CHANCE_BY_RARITY[item.rarity];
            }
            return item;
        }
        return null; 
    }

    static getAllItems(): ItemData[] {
        return Object.values(this.ITEMS).map(item => {
            const copy = { ...item };
            if (copy.category === ItemCategory.EQUIPMENT) {
                if (!copy.rarity) copy.rarity = ItemRarity.COMMON;
                if (copy.maxDurability === undefined) {
                    copy.maxDurability = 400;
                    copy.currentDurability = 400;
                }
                copy.effectChance = this.EFFECT_CHANCE_BY_RARITY[copy.rarity];
            }
            return copy;
        });
    }

    static getRarityMultiplier(rarity: ItemRarity): number {
        switch (rarity) {
            case ItemRarity.COMMON: return 1.0;
            case ItemRarity.RARE: return 1.25;
            case ItemRarity.EPIC: return 1.6;
            case ItemRarity.LEGENDARY: return 2.2;
            case ItemRarity.MYTHICAL: return 3.0;
            case ItemRarity.DIVINE: return 4.5;
            default: return 1.0;
        }
    }

    static getRarityColor(rarity: ItemRarity): string {
        switch (rarity) {
            case ItemRarity.COMMON: return '#9ca3af';
            case ItemRarity.RARE: return '#3b82f6';
            case ItemRarity.EPIC: return '#a855f7';
            case ItemRarity.LEGENDARY: return '#f97316';
            case ItemRarity.MYTHICAL: return '#dc2626';
            case ItemRarity.DIVINE: return '#facc15';
            default: return '#fff';
        }
    }
    
    static getScrapResult(item: ItemData): { id: string, amount: number } {
        if (item.category !== ItemCategory.EQUIPMENT) return { id: 'mat_scrap', amount: 1 };
        const rarity = item.rarity || ItemRarity.COMMON;
        let id = 'mat_scrap';
        switch (rarity) {
            case ItemRarity.COMMON: id = 'mat_scrap'; break;
            case ItemRarity.RARE: id = 'mat_fiber'; break;
            case ItemRarity.EPIC: id = 'mat_gear'; break;
            case ItemRarity.LEGENDARY: id = 'mat_alloy'; break;
            case ItemRarity.MYTHICAL: id = 'mat_plasma'; break;
            case ItemRarity.DIVINE: id = 'mat_starlight'; break;
        }
        const level = item.upgradeLevel || 0;
        const star = item.starLevel || 0;
        const baseAmt = Math.floor(1 + Math.random() * 3);
        const amount = baseAmt + level + (star * 5);
        return { id, amount };
    }
    
    static getSellPrice(item: ItemData): number {
        if (item.category !== ItemCategory.EQUIPMENT) {
            return item.sellPrice || Math.floor((item.price || 0) / 2);
        }
        const basePrice = item.price || 0;
        const rarityMult = this.getRarityMultiplier(item.rarity || ItemRarity.COMMON);
        const levelBonus = 1 + ((item.upgradeLevel || 0) * 0.15);
        const starBonus = 1 + ((item.starLevel || 0) * 0.5);
        let value = basePrice * rarityMult * levelBonus * starBonus;
        if (item.maxDurability && item.currentDurability !== undefined) {
            value *= (item.currentDurability / item.maxDurability);
        }
        return Math.floor(value * 0.4);
    }

    static generateLootItem(baseItem: ItemData, tier: number): ItemData {
        const newItem = { ...baseItem };
        if (newItem.category === ItemCategory.EQUIPMENT) {
            const roll = Math.random();
            let rarity = ItemRarity.COMMON;
            if (tier === 1) { 
                if (roll > 0.90) rarity = ItemRarity.LEGENDARY;
                else if (roll > 0.70) rarity = ItemRarity.EPIC;
                else if (roll > 0.30) rarity = ItemRarity.RARE;
            } else if (tier === 0) { 
                if (roll > 0.95) rarity = ItemRarity.DIVINE;
                else if (roll > 0.85) rarity = ItemRarity.MYTHICAL;
                else if (roll > 0.55) rarity = ItemRarity.LEGENDARY;
                else rarity = ItemRarity.EPIC;
            } else {
                if (roll > 0.995) rarity = ItemRarity.MYTHICAL;
                else if (roll > 0.97) rarity = ItemRarity.LEGENDARY;
                else if (roll > 0.90) rarity = ItemRarity.EPIC;
                else if (roll > 0.70) rarity = ItemRarity.RARE;
            }
            newItem.rarity = rarity;
            newItem.randomStats = {};
            newItem.effectChance = this.EFFECT_CHANCE_BY_RARITY[rarity];
            
            let durabilityBonus = 0;
            switch(rarity) {
                case ItemRarity.RARE: durabilityBonus = 150; break;
                case ItemRarity.EPIC: durabilityBonus = 300; break;
                case ItemRarity.LEGENDARY: durabilityBonus = 600; break;
                case ItemRarity.MYTHICAL: durabilityBonus = 1000; break;
                case ItemRarity.DIVINE: durabilityBonus = 2000; break;
            }
            newItem.maxDurability = 350 + durabilityBonus;
            newItem.currentDurability = newItem.maxDurability;

            const varRoll = -0.1 + Math.random() * 0.4;
            Object.keys(newItem.stats || {}).forEach(key => {
                const k = key as keyof ItemStats;
                const baseVal = newItem.stats![k] || 0;
                if (baseVal > 0) {
                    const variance = Math.floor(baseVal * varRoll);
                    if (variance !== 0) newItem.randomStats![k] = variance;
                }
            });
        }
        return newItem;
    }

    static calculateItemStats(item: ItemData, overrideLevel?: number, overrideStar?: number): ItemStats {
        const emptyStats: ItemStats = { damage: 0, defense: 0, hp: 0, mp: 0, speed: 0, critRate: 0, critDamage: 0, attackSpeed: 0, lifeSteal: 0, armorPen: 0 };
        
        if (item.currentDurability !== undefined && item.currentDurability <= 0) {
            return emptyStats;
        }
        
        const baseStats = item.stats || {};
        const rngStats = item.randomStats || {};
        const level = overrideLevel !== undefined ? overrideLevel : (item.upgradeLevel || 0);
        const star = overrideStar !== undefined ? overrideStar : (item.starLevel || 0);
        const rarityMult = ItemManager.getRarityMultiplier(item.rarity || ItemRarity.COMMON);
        
        // --- CÔNG THỨC MỚI: EFFECTIVE LEVEL ---
        // Mỗi Sao (Awakening) được tính tương đương với 20 cấp cường hóa hoàn chỉnh.
        // Điều này đảm bảo khi Awakening (Level về 0, Star lên 1), sức mạnh không bị hụt.
        const effectiveLevel = (star * 20) + level;

        const stats: ItemStats = { ...emptyStats };
        
        // Stats chính (Damage, Defense, HP, MP): Tăng theo cấp số nhân lũy thừa
        const totalMult = Math.pow(1.15, effectiveLevel) * rarityMult;
        const calcExp = (base: number, rng: number) => Math.floor((base + rng) * totalMult);
        
        // Stats phụ (Speed, Crit, etc): Tăng theo cấp số cộng tuyến tính
        const calcLinear = (base: number, rng: number) => Math.floor(base + rng + (effectiveLevel * 1));

        if (baseStats.damage || rngStats.damage) stats.damage = calcExp(baseStats.damage || 0, rngStats.damage || 0);
        if (baseStats.defense || rngStats.defense) stats.defense = calcExp(baseStats.defense || 0, rngStats.defense || 0);
        if (baseStats.hp || rngStats.hp) stats.hp = calcExp(baseStats.hp || 0, rngStats.hp || 0);
        if (baseStats.mp || rngStats.mp) stats.mp = calcExp(baseStats.mp || 0, rngStats.mp || 0);
        if (baseStats.speed || rngStats.speed) stats.speed = calcLinear(baseStats.speed || 0, rngStats.speed || 0);
        if (baseStats.critRate || rngStats.critRate) stats.critRate = calcLinear(baseStats.critRate || 0, rngStats.critRate || 0);
        if (baseStats.critDamage || rngStats.critDamage) stats.critDamage = calcLinear(baseStats.critDamage || 0, rngStats.critDamage || 0);
        if (baseStats.attackSpeed || rngStats.attackSpeed) stats.attackSpeed = calcLinear(baseStats.attackSpeed || 0, rngStats.attackSpeed || 0);
        if (baseStats.lifeSteal || rngStats.lifeSteal) stats.lifeSteal = calcLinear(baseStats.lifeSteal || 0, rngStats.lifeSteal || 0);
        if (baseStats.armorPen || rngStats.armorPen) stats.armorPen = calcLinear(baseStats.armorPen || 0, rngStats.armorPen || 0);

        if (item.socketedItems) {
            item.socketedItems.forEach(gem => {
                if (gem.stats) {
                    Object.keys(gem.stats).forEach(k => {
                        const key = k as keyof ItemStats;
                        (stats[key] as number) += gem.stats![key] || 0;
                    });
                }
            });
        }
        
        if (item.currentDurability !== undefined && item.maxDurability !== undefined) {
            const pct = item.currentDurability / item.maxDurability;
            let penalty = 1.0;
            
            if (pct <= 0) penalty = 0;
            else if (pct < 0.3) penalty = 0.6; 
            else if (pct < 0.7) penalty = 0.85; 
            
            if (penalty < 1.0) {
                Object.keys(stats).forEach(k => {
                    const key = k as keyof ItemStats;
                    if (stats[key]) stats[key] = Math.floor(stats[key]! * penalty);
                });
            }
        }

        return stats;
    }
}
