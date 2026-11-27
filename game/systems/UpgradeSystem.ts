
import { Game } from '../Game';
import { ItemManager } from './ItemManager';
import { ItemCategory, ItemData, ItemRarity } from '../../types';

export interface UpgradeResult {
    success: boolean;
    msg: string;
    item?: ItemData;
}

export class UpgradeSystem {
    game: Game;

    constructor(game: Game) {
        this.game = game;
    }

    upgradeEquipment(slotId: string, materialId: string, stabilizers: number, catalysts: number): UpgradeResult {
        const slot = this.game.player.equipment.find(s => s.id === slotId);
        if (!slot || !slot.item) return { success: false, msg: "No item equipped" };
        
        const item = slot.item;
        const level = item.upgradeLevel || 0;
        
        if (level >= 20) return { success: false, msg: "Max Level Reached" };

        // Requirement Logic
        let requiredMat = '';
        let baseChance = 0;
        
        if (level < 4) { requiredMat = 'mat_scrap'; baseChance = 0.9; }       
        else if (level < 7) { requiredMat = 'mat_fiber'; baseChance = 0.8; }  
        else if (level < 9) { requiredMat = 'mat_gear'; baseChance = 0.7; }   
        else if (level < 12) { requiredMat = 'mat_alloy'; baseChance = 0.6; } 
        else if (level < 15) { requiredMat = 'mat_plasma'; baseChance = 0.5; } 
        else { requiredMat = 'mat_starlight'; baseChance = 0.4; }             
        
        if (requiredMat !== materialId) return { success: false, msg: "Incorrect Material" };
        
        // Consume Main Material
        if (!this.game.player.consumeItem(materialId, 1)) return { success: false, msg: "Missing Material" };
        
        // Consume Catalysts (up to 2 each)
        let actualCatalysts = 0;
        if (catalysts > 0) {
            if (this.game.player.consumeItem('mat_catalyst', catalysts)) {
                actualCatalysts = catalysts;
            } else if (this.game.player.consumeItem('mat_catalyst', 1)) {
                actualCatalysts = 1;
            }
        }
        
        // Check Stabilizer Availability
        let hasStabilizer = false;
        if (stabilizers > 0) {
            const stabSlot = this.game.player.inventory.find(s => s.item.id === 'mat_stabilizer');
            if (stabSlot && stabSlot.count >= 1) {
                hasStabilizer = true;
            }
        }
        
        // --- LUCKY SYSTEM LOGIC ---
        const luckyBonus = (this.game.stats.upgradeLuck || 0) / 100;
        let finalChance = baseChance + (actualCatalysts * 0.1) + luckyBonus;
        finalChance = Math.min(1.0, finalChance);
        
        const roll = Math.random();
        
        if (roll <= finalChance) {
            // Success
            item.upgradeLevel = level + 1;
            this.game.stats.upgradeLuck = 0; // RESET LUCKY ON SUCCESS
            this.game.player.recalculateStats();
            this.game.syncStats();
            this.game.showFloatingText("UPGRADE SUCCESS", this.game.player.x, this.game.player.y - 80, '#4ade80');
            this.game.shake += 5;
            return { success: true, msg: "UPGRADE SUCCESS!" };
        } else {
            // Failure
            this.game.stats.upgradeLuck = (this.game.stats.upgradeLuck || 0) + 1; // INCREASE LUCKY ON FAIL
            
            let msg = "FAILED (+1% Lucky)";
            let protected_ = false;

            if (hasStabilizer) {
                if (this.game.player.consumeItem('mat_stabilizer', 1)) {
                    protected_ = true;
                }
            }

            if (!protected_ && level > 4) {
                if (Math.random() < 0.5) {
                    item.upgradeLevel = Math.max(0, level - 1);
                    this.game.player.recalculateStats();
                    msg = "FAILED & DOWNGRADED (+1% Lucky)";
                }
            } else if (protected_) {
                msg = "FAILED (PROTECTED) (+1% Lucky)";
            }
            this.game.syncStats();
            return { success: false, msg };
        }
    }
    
    awakenEquipment(slotId: string): UpgradeResult {
        const slot = this.game.player.equipment.find(s => s.id === slotId);
        if (!slot || !slot.item) return { success: false, msg: "No item equipped" };
        
        const item = slot.item;
        const star = item.starLevel || 0;
        
        if (star >= 5) return { success: false, msg: "Maximum Stars Reached" };
        if ((item.upgradeLevel || 0) < 20) return { success: false, msg: "Must be +20" };
        
        if (!this.game.player.consumeItem('mat_void', 1)) return { success: false, msg: "Missing Void Core" };
        
        const chance = 0.5 - (star * 0.1); 
        const roll = Math.random();
        
        if (roll < chance) {
            item.starLevel = star + 1;
            item.isAwakened = true; 
            item.upgradeLevel = 0; 
            item.sockets = item.starLevel; 
            if (!item.socketedItems) item.socketedItems = [];
            
            this.game.player.recalculateStats();
            this.game.syncStats();
            this.game.showFloatingText("AWAKENED!", this.game.player.x, this.game.player.y - 80, '#fef08a');
            this.game.shake += 20;
            this.game.spawnSparks(this.game.player.x, this.game.player.y, 50, '#facc15');
            return { success: true, msg: "AWAKENING SUCCESSFUL!" };
        } else {
            this.game.showFloatingText("AWAKENING FAILED", this.game.player.x, this.game.player.y - 80, '#ef4444');
            return { success: false, msg: "RITUAL FAILED (Core Lost)" };
        }
    }
    
    socketItem(slotId: string, gemItem: ItemData): UpgradeResult {
        const slot = this.game.player.equipment.find(s => s.id === slotId);
        if (!slot || !slot.item) return { success: false, msg: "No item" };
        if (!slot.item.isAwakened) return { success: false, msg: "Not Awakened" };
        if (!slot.item.sockets || !slot.item.socketedItems) return { success: false, msg: "No Sockets" };
        
        if (slot.item.socketedItems.length >= slot.item.sockets) return { success: false, msg: "Sockets Full" };
        
        if (this.game.player.consumeItem(gemItem.id, 1)) {
            slot.item.socketedItems.push(gemItem);
            this.game.player.recalculateStats();
            this.game.syncStats();
            return { success: true, msg: "Socketed!" };
        }
        return { success: false, msg: "Gem Missing" };
    }

    unsocketItem(slotId: string, socketIndex: number): UpgradeResult {
        const slot = this.game.player.equipment.find(s => s.id === slotId);
        if (!slot || !slot.item) return { success: false, msg: "No item" };
        if (!slot.item.socketedItems || slot.item.socketedItems.length <= socketIndex) return { success: false, msg: "Empty Socket" };

        const gem = slot.item.socketedItems[socketIndex];
        
        if (this.game.player.addItemToInventory(gem, 1)) {
            slot.item.socketedItems.splice(socketIndex, 1);
            this.game.player.recalculateStats();
            this.game.syncStats();
            return { success: true, msg: "Gem Removed" };
        }
        return { success: false, msg: "Inventory Full" };
    }
    
    craftItem(item1Id: string | null, item2Id: string | null, cat1Id: string | null, cat2Id: string | null): UpgradeResult {
        if (!item1Id || !item2Id) return { success: false, msg: "Need 2 Equipment" };
        
        const i1 = this.game.player.inventory.find(s => s.item.id === item1Id)?.item;
        const i2 = this.game.player.inventory.find(s => s.item.id === item2Id)?.item;
        
        if (!i1 || !i2) return { success: false, msg: "Items not found" };
        if (i1.category !== ItemCategory.EQUIPMENT || i2.category !== ItemCategory.EQUIPMENT) return { success: false, msg: "Only Equipment" };
        
        let forceType: 'fire' | 'ice' | 'shock' | 'poison' | null = null;
        if (cat1Id === cat2Id && cat1Id !== null) {
            if (cat1Id === 'gem_ruby') forceType = 'fire';
            if (cat1Id === 'gem_sapphire') forceType = 'ice';
            if (cat1Id === 'gem_amethyst') forceType = 'shock';
            if (cat1Id === 'gem_topaz') forceType = 'poison';
        }

        this.game.player.consumeItem(item1Id, 1);
        this.game.player.consumeItem(item2Id, 1);
        if (cat1Id) this.game.player.consumeItem(cat1Id, 1);
        if (cat2Id) this.game.player.consumeItem(cat2Id, 1);
        
        const luck = this.game.stats.craftingLuck;
        const baseChance = 0.3; 
        const roll = Math.random();
        
        if (roll < baseChance + (luck / 100)) {
            const allItems = ItemManager.getAllItems().filter(i => i.category === ItemCategory.EQUIPMENT);
            const baseResult = allItems[Math.floor(Math.random() * allItems.length)];
            
            let tier = 2; 
            if (Math.random() < 0.2 + (luck/200)) tier = 1; 
            if (Math.random() < 0.05 + (luck/500)) tier = 0; 
            
            const result = ItemManager.generateLootItem(baseResult, tier); 
            
            if (forceType && result.equipmentSlot === 'main_gun') {
                result.damageType = forceType;
                if (forceType === 'fire') { result.name = `Blazing ${result.name}`; result.color = '#fb923c'; }
                if (forceType === 'ice') { result.name = `Glacial ${result.name}`; result.color = '#bae6fd'; }
                if (forceType === 'shock') { result.name = `Volt ${result.name}`; result.color = '#fef08a'; }
                if (forceType === 'poison') { result.name = `Toxic ${result.name}`; result.color = '#84cc16'; }
                result.effectChance = ItemManager.EFFECT_CHANCE_BY_RARITY[result.rarity || ItemRarity.COMMON];
            }
            
            this.game.player.addItemToInventory(result, 1);
            this.game.stats.craftingLuck = 0; 
            this.game.syncStats();
            this.game.spawnSparks(this.game.player.x, this.game.player.y, 20, '#4ade80');
            this.game.showFloatingText(`CRAFT SUCCESS! [${result.rarity}]`, this.game.player.x, this.game.player.y - 60, '#4ade80');
            return { success: true, msg: "Craft Success!", item: result };
        } else {
            this.game.stats.craftingLuck += 1; 
            this.game.syncStats();
            this.game.showFloatingText("CRAFT FAILED", this.game.player.x, this.game.player.y - 60, '#ef4444');
            return { success: false, msg: "Craft Failed (Luck +1%)" };
        }
    }
    
    repairEquipment(slotId: string): UpgradeResult {
        const slot = this.game.player.equipment.find(s => s.id === slotId);
        if (!slot || !slot.item) return { success: false, msg: "No item to repair" };
        const item = slot.item;
        if (item.currentDurability === undefined || item.maxDurability === undefined) return { success: false, msg: "Item unbreakable" };
        if (item.currentDurability >= item.maxDurability) return { success: false, msg: "Already pristine" };
        const missing = item.maxDurability - item.currentDurability;
        const rarityMult = ItemManager.getRarityMultiplier(item.rarity || ItemRarity.COMMON);
        const levelMult = 1 + ((item.upgradeLevel || 0) * 0.1);
        const costPerPoint = Math.ceil(5 * rarityMult * levelMult);
        const totalCost = missing * costPerPoint;
        if (this.game.player.currency >= totalCost) {
            this.game.player.currency -= totalCost;
            item.currentDurability = item.maxDurability;
            this.game.player.recalculateStats();
            this.game.syncStats();
            this.game.showFloatingText("REPAIRED", this.game.player.x, this.game.player.y - 60, '#3b82f6');
            return { success: true, msg: "Repaired Successfully" };
        } else {
            this.game.showFloatingText("NOT ENOUGH GOLD", this.game.player.x, this.game.player.y - 60, '#ef4444');
            return { success: false, msg: `Need ${totalCost} Gold` };
        }
    }
}
