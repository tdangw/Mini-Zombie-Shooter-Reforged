
import React, { useRef, useEffect, useState } from 'react';
import { ItemData, ItemCategory, ItemRarity } from '../types';
import { ItemManager } from '../game/systems/ItemManager';
import { ItemRenderer } from '../game/renderers/ItemRenderer';
import ItemIcon from './ItemIcon';

interface ItemTooltipProps {
    item: ItemData;
    rect: DOMRect;
}

/**
 * Biểu tượng nguyên tố vẽ bằng Code Canvas
 */
const ElementIcon: React.FC<{ type: 'fire' | 'ice' | 'shock' | 'poison', size: number }> = ({ type, size }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, size * 2, size * 2);
        ctx.save();
        ctx.translate(size, size);
        
        switch (type) {
            case 'fire': ItemRenderer.drawFire(ctx, size); break;
            case 'ice': ItemRenderer.drawIce(ctx, size); break;
            case 'shock': ItemRenderer.drawShock(ctx, size); break;
            case 'poison': ItemRenderer.drawPoison(ctx, size); break;
        }
        ctx.restore();
    }, [type, size]);

    return <canvas ref={canvasRef} width={size * 2} height={size * 2} className="inline-block" style={{ width: size, height: size }} />;
};

const ItemTooltip: React.FC<ItemTooltipProps> = ({ item, rect }) => {
    const [dims, setDims] = useState({ width: 0, height: 0 });
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (ref.current) {
            setDims({ width: ref.current.offsetWidth, height: ref.current.offsetHeight });
        }
    }, [item]);

    const gap = 4;
    let left = rect.right + gap;
    if (left + (dims.width || 270) > window.innerWidth) {
        left = rect.left - (dims.width || 270) - gap;
    }
    const isLow = rect.top > window.innerHeight * 0.6;
    const style: React.CSSProperties = { left: `${left}px` };
    if (isLow) style.bottom = `${window.innerHeight - rect.bottom}px`;
    else style.top = `${rect.top}px`;

    const displayStats = ItemManager.calculateItemStats(item);
    const rngStats = item.randomStats || {};
    const rarity = item.rarity || ItemRarity.COMMON;
    const isEquipment = item.category === ItemCategory.EQUIPMENT;
    
    // Logic Màu Sắc: Nếu là trang bị dùng màu theo Rarity, nếu là Material dùng màu đặc trưng của Item
    const nameColor = isEquipment ? ItemManager.getRarityColor(rarity) : (item.color || '#fff');
    
    const maxDur = item.maxDurability;
    const curDur = item.currentDurability;
    const hasDurability = maxDur !== undefined && curDur !== undefined;
    
    let conditionLabel = "Pristine";
    let conditionColor = "text-green-400";
    let penaltyDesc = "";

    if (hasDurability) {
        const pct = curDur! / maxDur!;
        if (pct <= 0) { conditionLabel = "Broken"; conditionColor = "text-red-600"; penaltyDesc = "Providing NO stats"; }
        else if (pct < 0.3) { conditionLabel = "Damaged"; conditionColor = "text-red-400"; penaltyDesc = "-40% Effectiveness"; }
        else if (pct < 0.7) { conditionLabel = "Worn"; conditionColor = "text-yellow-500"; penaltyDesc = "-15% Effectiveness"; }
    }

    let mainStatKey = '';
    let mainStatVal = 0;
    if (item.stats) {
        if (item.stats.damage) { mainStatKey = 'Damage'; mainStatVal = displayStats.damage || 0; }
        else if (item.stats.defense) { mainStatKey = 'Defense'; mainStatVal = displayStats.defense || 0; }
        else if (item.stats.hp) { mainStatKey = 'HP'; mainStatVal = displayStats.hp || 0; }
        else if (item.stats.speed) { mainStatKey = 'Speed'; mainStatVal = displayStats.speed || 0; }
        else if (item.stats.mp) { mainStatKey = 'MP'; mainStatVal = displayStats.mp || 0; }
    }
    const sellPrice = ItemManager.getSellPrice(item);

    const elementalNames: Record<string, string> = { fire: 'Fire', ice: 'Ice', shock: 'Shock', poison: 'Poison' };

    return (
        <div 
            ref={ref}
            className="fixed z-[100] bg-[#0f172a]/95 border border-slate-500 p-0 rounded-lg w-64 shadow-2xl pointer-events-none animate-in fade-in duration-100 overflow-hidden"
            style={{ ...style, borderColor: nameColor }}
        >
            <div className="p-3 border-b border-slate-700 bg-black/40">
                <div className="font-black text-sm uppercase tracking-wide mb-1" style={{ color: nameColor }}>
                    {item.name} {isEquipment && <span className="text-[10px] opacity-70">[{rarity}]</span>}
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{item.category === ItemCategory.EQUIPMENT ? item.equipmentSlot?.replace('_', ' ') : item.category}</span>
                    {item.isAwakened && <span className="text-yellow-400 font-black animate-pulse text-[10px]">{'★'.repeat(item.starLevel || 0)} AWAKENED</span>}
                </div>
            </div>
            
            <div className="p-3 space-y-3">
                {hasDurability && (
                    <div className="flex flex-col gap-1">
                        <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
                            <span>Condition: <span className={conditionColor}>{conditionLabel}</span></span>
                            <span className={curDur! <= 0 ? 'text-red-500' : (curDur! < maxDur!*0.7 ? 'text-yellow-500' : 'text-slate-300')}>
                                {Math.floor(curDur!)} / {maxDur}
                            </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                            <div 
                                className={`h-full ${curDur! <= 0 ? 'bg-red-600' : (curDur! < maxDur!*0.3 ? 'bg-red-500' : (curDur! < maxDur!*0.7 ? 'bg-yellow-500' : 'bg-green-500'))}`} 
                                style={{ width: `${(curDur! / maxDur!) * 100}%` }}
                            ></div>
                        </div>
                        {penaltyDesc && <span className={`${conditionColor} text-[9px] font-bold uppercase text-center bg-black/40 py-0.5 rounded`}>{penaltyDesc}</span>}
                    </div>
                )}

                {mainStatKey && (
                    <div className="flex justify-between items-end border-b border-slate-700 pb-2">
                        <span className="text-xs text-slate-400 font-bold uppercase">Main Stat</span>
                        <div className={`text-xl font-black leading-none ${curDur! > 0 ? 'text-white' : 'text-slate-600 line-through'}`}>
                            {mainStatVal} <span className="text-[10px] font-normal text-slate-500 no-underline">{mainStatKey}</span>
                        </div>
                    </div>
                )}

                <div className="flex flex-col gap-1">
                    <div className="text-slate-300 text-xs italic leading-tight">
                        {item.description}
                    </div>
                    {item.damageType && item.damageType !== 'physical' && (
                        <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[10px] bg-slate-800 border border-slate-700 px-2 py-0.5 rounded text-white font-bold flex items-center gap-1.5 shadow-sm">
                                <ElementIcon type={item.damageType as any} size={10} />
                                <span className="uppercase">{elementalNames[item.damageType]} Damage</span>
                            </span>
                            <span className="text-[10px] font-black text-yellow-400">
                                ({Math.round((item.effectChance || 0) * 100)}% Proc)
                            </span>
                        </div>
                    )}
                </div>
                
                {Object.keys(displayStats).length > 0 && (
                    <div className="bg-slate-900/50 p-2 rounded border border-slate-800">
                        <div className="text-[9px] text-slate-500 uppercase font-bold mb-1">Attributes</div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                            {Object.entries(displayStats).map(([k, v]) => {
                                if (!v) return null;
                                return (
                                    <div key={k} className="flex justify-between text-xs font-mono">
                                        <span className="text-slate-400 capitalize">{k}</span>
                                        <span className="text-green-400 font-bold">+{v}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
                
                {Object.keys(rngStats).length > 0 && (
                    <div className="mt-2 pt-1 border-t border-slate-700">
                        <span className="text-[9px] text-purple-400 font-bold uppercase block mb-1">Bonus Stats</span>
                        <div className="text-[10px] text-slate-300 flex flex-wrap gap-1">
                            {Object.entries(rngStats).map(([k, v]) => {
                                const val = v as number;
                                if (!val) return null;
                                return (
                                    <span key={k} className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
                                        {val > 0 ? '+' : ''}{val} {k}
                                    </span>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="border-t border-slate-800 pt-2 flex justify-between items-center text-xs">
                    <span className="text-slate-500">Sell Price</span>
                    <span className="text-yellow-500 font-bold">{sellPrice} G</span>
                </div>
            </div>
        </div>
    );
};

export default ItemTooltip;
