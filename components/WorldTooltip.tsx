
import React from 'react';
import { Zombie } from '../game/entities/Zombie';
import { Decoration } from '../game/entities/Decoration';
import { LootEntity } from '../game/entities/LootEntity';
import { ZOMBIE_DATA } from '../game/systems/ZombieManager';
import { ItemManager } from '../game/systems/ItemManager';
import { ItemCategory, ItemRarity } from '../types';

interface Props {
    entity: Zombie | Decoration | LootEntity;
}

const WorldTooltip: React.FC<Props> = ({ entity }) => {
    let title = "";
    let subTitle = "";
    let borderColor = "#475569";
    let stats: { label: string; value: string | number; color: string }[] = [];

    if (entity instanceof Zombie) {
        const data = ZOMBIE_DATA[entity.variant];
        title = data.displayName || entity.variant.toUpperCase();
        subTitle = `${data.rank} • LV.1`;
        borderColor = entity.isBoss ? "#ef4444" : "#2dd4bf";
        stats = [
            { label: "HP", value: `${Math.floor(entity.hp)}/${entity.maxHp}`, color: "text-red-400" },
            { label: "ATK", value: entity.damage, color: "text-orange-400" },
            { label: "SPD", value: entity.speed, color: "text-blue-400" }
        ];
    } else if (entity instanceof LootEntity) {
        title = entity.item.name;
        const rarity = entity.item.rarity || ItemRarity.COMMON;
        const isEquip = entity.item.category === ItemCategory.EQUIPMENT;
        subTitle = isEquip ? rarity : entity.item.category;
        borderColor = isEquip ? ItemManager.getRarityColor(rarity) : (entity.item.color || "#fff");
        
        if (isEquip) {
            const itemStats = ItemManager.calculateItemStats(entity.item);
            if (itemStats.damage) stats.push({ label: "DMG", value: `+${itemStats.damage}`, color: "text-red-400" });
            if (itemStats.defense) stats.push({ label: "DEF", value: `+${itemStats.defense}`, color: "text-yellow-400" });
        } else if (entity.item.value) {
            stats.push({ label: "Value", value: entity.item.value, color: "text-teal-400" });
        }
    } else if (entity instanceof Decoration) {
        title = entity.name || entity.type.toUpperCase();
        subTitle = "Environmental Object";
        borderColor = entity.color || "#475569";
        if (entity.isDestructible) {
            stats.push({ label: "Integrity", value: `${Math.floor((entity.hp / entity.maxHp) * 100)}%`, color: "text-slate-300" });
        } else {
            stats.push({ label: "Status", value: "Indestructible", color: "text-slate-500" });
        }
    }

    return (
        <div 
            className="absolute bottom-14 right-1 z-50 w-56 bg-slate-900/90 backdrop-blur-md border rounded-xl p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200 overflow-hidden"
            style={{ borderColor: `${borderColor}aa` }}
        >
            {/* Header Area */}
            <div className="flex flex-col mb-3">
                <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-0.5`} style={{ color: borderColor }}>
                    Scanner Identified
                </div>
                <h3 className="text-sm font-black text-white uppercase tracking-tight leading-none truncate">
                    {title}
                </h3>
                <div className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                    {subTitle}
                </div>
            </div>

            {/* Stats Area */}
            {stats.length > 0 && (
                <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-3">
                    {stats.map((s, idx) => (
                        <div key={idx} className="flex justify-between items-center text-[10px] font-mono">
                            <span className="text-slate-500 font-bold uppercase">{s.label}</span>
                            <span className={`${s.color} font-black`}>{s.value}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Footer Decorative Line */}
            <div className="mt-3 flex items-center gap-2 opacity-30">
                <div className="h-0.5 flex-1 bg-slate-700"></div>
                <div className="w-1 h-1 rounded-full bg-slate-700"></div>
                <div className="h-0.5 flex-1 bg-slate-700"></div>
            </div>
        </div>
    );
};

export default WorldTooltip;
