
import { EquipmentSlot, ItemData, ItemStats, ItemRarity, ItemCategory } from '../../types';
import { ItemManager } from '../systems/ItemManager';
import { StatCalculator } from './StatCalculator';

export class EquipmentManager {
    static calculateTotalBonus(equipment: EquipmentSlot[]) {
        return StatCalculator.calculateEquipmentBonus(equipment);
    }

    static processWeaponDurability(equipment: EquipmentSlot[], amount: number): boolean {
        const slot = equipment.find(s => s.id === 'main_gun');
        if (slot && slot.item && slot.item.currentDurability !== undefined) {
            if (Math.random() < 0.01) {
                const oldPct = slot.item.currentDurability / slot.item.maxDurability!;
                slot.item.currentDurability = Math.max(0, slot.item.currentDurability - amount);
                const newPct = slot.item.currentDurability / slot.item.maxDurability!;
                return (oldPct > 0.7 && newPct <= 0.7) || (oldPct > 0.3 && newPct <= 0.3) || (oldPct > 0 && newPct <= 0);
            }
        }
        return false;
    }

    static processArmorDurability(equipment: EquipmentSlot[], amount: number): boolean {
        let changed = false;
        ['chassis', 'aux', 'tires'].forEach(id => {
            const slot = equipment.find(s => s.id === id);
            if (slot && slot.item && slot.item.currentDurability !== undefined) {
                if (Math.random() < 0.01) {
                    const oldPct = slot.item.currentDurability / slot.item.maxDurability!;
                    slot.item.currentDurability = Math.max(0, slot.item.currentDurability - amount);
                    const newPct = slot.item.currentDurability / slot.item.maxDurability!;
                    if ((oldPct > 0.7 && newPct <= 0.7) || (oldPct > 0.3 && newPct <= 0.3) || (oldPct > 0 && newPct <= 0)) {
                        changed = true;
                    }
                }
            }
        });
        return changed;
    }

    static equip(playerInventory: any[], playerEquipment: EquipmentSlot[], item: ItemData): { success: boolean, unequippedItem?: ItemData } {
        if (!item.equipmentSlot) return { success: false };
        const slotIndex = playerEquipment.findIndex(s => s.id === item.equipmentSlot);
        if (slotIndex === -1) return { success: false };

        const invIdx = playerInventory.findIndex(s => s.item === item);
        if (invIdx === -1) return { success: false };

        const currentEquip = playerEquipment[slotIndex].item;
        playerInventory.splice(invIdx, 1);
        playerEquipment[slotIndex].item = item;

        return { success: true, unequippedItem: currentEquip || undefined };
    }
}
