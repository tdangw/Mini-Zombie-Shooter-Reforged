import { ItemStats, EquipmentSlot, ItemRarity } from '../../types';
import { ItemManager } from '../systems/ItemManager';

export class StatCalculator {
    /**
     * Tính toán tổng bonus từ tất cả trang bị đang mặc
     */
    static calculateEquipmentBonus(equipment: EquipmentSlot[]) {
        // Fix: Added critRate: 0 to bonus initialization to handle equipment crit bonuses
        const bonus: Required<ItemStats> = {
            damage: 0, defense: 0, hp: 0, mp: 0, speed: 0,
            critDamage: 0, attackSpeed: 0, lifeSteal: 0, armorPen: 0,
            critRate: 0
        };

        for (const slot of equipment) {
            if (slot.item) {
                const scaledStats = ItemManager.calculateItemStats(slot.item);
                Object.keys(scaledStats).forEach(key => {
                    const k = key as keyof ItemStats;
                    if (scaledStats[k]) {
                        (bonus[k] as number) += scaledStats[k]!;
                    }
                });
            }
        }
        return bonus;
    }

    /**
     * Tính toán chỉ số sau khi áp dụng Buff (Hybrid Scaling: Flat + Multiplier)
     */
    static applyBuffs(baseValue: number, flat: number, multi: number, active: boolean) {
        if (!active) return Math.round(baseValue);
        return Math.round((baseValue + flat) * multi);
    }
}