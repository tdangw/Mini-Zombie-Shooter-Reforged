
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Zombie } from '../game/entities/Zombie';
import { Decoration } from '../game/entities/Decoration';
import { LootEntity } from '../game/entities/LootEntity';
import { ZOMBIE_DATA, ZOMBIE_SKILLS, ZombieManager } from '../game/systems/ZombieManager';
import { ZombieRenderer } from '../game/renderers/ZombieRenderer';
import { ItemRenderer } from '../game/renderers/ItemRenderer';
import { ItemManager } from '../game/systems/ItemManager';
import DraggableWindow from './DraggableWindow';
import ItemIcon from './ItemIcon';
import ItemTooltip from './ItemTooltip';
import { ItemData, ItemRarity, ItemCategory } from '../types';

interface Props {
    entity: Zombie | Decoration | LootEntity;
    onClose: () => void;
}

const ZombieInspector: React.FC<Props> = ({ entity, onClose }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [hoveredLoot, setHoveredLoot] = useState<{ item: ItemData, rect: DOMRect } | null>(null);
    
    const [stats, setStats] = useState({
        hp: (entity instanceof Zombie || entity instanceof Decoration) ? entity.hp : 0,
        maxHp: (entity instanceof Zombie || entity instanceof Decoration) ? entity.maxHp : 0,
        speed: entity instanceof Zombie ? entity.speed : 0,
        active: entity instanceof Zombie ? entity.active : (entity instanceof LootEntity ? entity.active : !(entity as Decoration).isDestroyed),
        burn: entity instanceof Zombie ? entity.burnTime : 0,
        poison: entity instanceof Zombie ? entity.poisonTime : 0,
        freeze: entity instanceof Zombie ? entity.freezeTime : 0,
        shock: entity instanceof Zombie ? entity.shockTime : 0,
        isDestructible: entity instanceof Zombie || (entity instanceof Decoration && entity.isDestructible)
    });

    useEffect(() => {
        let animFrame: number;
        const updateLoop = () => {
            if (entity instanceof Zombie) {
                setStats({
                    hp: entity.hp,
                    maxHp: entity.maxHp,
                    speed: entity.speed,
                    active: entity.active,
                    burn: entity.burnTime,
                    poison: entity.poisonTime,
                    freeze: entity.freezeTime,
                    shock: entity.shockTime,
                    isDestructible: true
                });
            } else if (entity instanceof LootEntity) {
                setStats(s => ({ ...s, hp: 0, maxHp: 0, active: entity.active, isDestructible: false }));
            } else {
                setStats(s => ({ 
                    ...s, 
                    hp: entity.hp, 
                    maxHp: entity.maxHp, 
                    active: !(entity as Decoration).isDestroyed,
                    isDestructible: (entity as Decoration).isDestructible
                }));
            }

            if (canvasRef.current) {
                const ctx = canvasRef.current.getContext('2d');
                if (ctx) {
                    ctx.clearRect(0, 0, 120, 120);
                    ctx.save();
                    ctx.translate(60, 60);
                    if (entity instanceof Zombie) {
                        const virtualZ = Object.assign(Object.create(Object.getPrototypeOf(entity)), entity);
                        virtualZ.x = 0; virtualZ.y = 0;
                        virtualZ.angle = Math.PI / 2;
                        ZombieRenderer.render(ctx, virtualZ);
                    } else if (entity instanceof LootEntity) {
                        ItemRenderer.render(ctx, entity.item, 0, 0, 60);
                    } else {
                        const virtualD = Object.assign(Object.create(Object.getPrototypeOf(entity)), entity);
                        virtualD.x = 0; virtualD.y = 0;
                        virtualD.draw(ctx);
                    }
                    ctx.restore();
                }
            }
            animFrame = requestAnimationFrame(updateLoop);
        };
        updateLoop();
        return () => cancelAnimationFrame(animFrame);
    }, [entity]);

    const isZombie = entity instanceof Zombie;
    const isLoot = entity instanceof LootEntity;
    const variant = isZombie ? entity.variant : (isLoot ? 'item' : (entity as Decoration).type);
    
    let rank = 'Object';
    const isEquipment = isLoot && entity.item.category === ItemCategory.EQUIPMENT;

    if (isZombie) rank = ZOMBIE_DATA[entity.variant].rank;
    else if (isLoot) rank = isEquipment ? (entity.item.rarity || 'Common').toUpperCase() : entity.item.category.toUpperCase();
    else if (!(entity as Decoration).isDestructible) rank = 'ENVIRONMENT';

    let displayName = variant.toUpperCase();
    let nameColor = '#fff';

    if (isZombie) {
        displayName = ZOMBIE_DATA[entity.variant].displayName || variant.toUpperCase();
    } else if (isLoot) {
        displayName = entity.item.name;
        // Đồng bộ logic màu với Tooltip
        nameColor = isEquipment ? ItemManager.getRarityColor(entity.item.rarity || ItemRarity.COMMON) : (entity.item.color || '#fff');
    } else {
        displayName = (entity as Decoration).name || variant.toUpperCase();
    }

    const skills = isZombie ? (ZOMBIE_SKILLS[entity.variant] || []) : [];
    
    const potentialLoot = useMemo(() => {
        if (!isZombie) return [];
        return ZombieManager.getPotentialDrops(entity.variant);
    }, [isZombie, variant]);

    const getRankColorClass = () => {
        if (isLoot && !isEquipment) return 'text-slate-400';
        if (isLoot && isEquipment) return 'text-blue-400';
        if (!isZombie) return 'text-slate-400';
        switch(rank) {
            case 'World Boss': return 'text-red-500';
            case 'Mini Boss': return 'text-orange-500';
            case 'Elite': return 'text-purple-400';
            case 'Leader': return 'text-teal-400';
            default: return 'text-slate-400';
        }
    };

    const width = 320;
    const height = isZombie ? 620 : (isLoot ? 480 : 420);
    const initialX = window.innerWidth - width - 20;
    const initialY = 20;

    if (!stats.active && !isLoot) {
        return (
            <DraggableWindow title="SYSTEM LOG" onClose={onClose} width={`${width}px`} initialPos={{ x: initialX, y: initialY }}>
                <div className="p-8 bg-slate-900 text-center flex flex-col items-center gap-4">
                    <span className="text-4xl">💀</span>
                    <h3 className="text-red-500 font-black uppercase tracking-widest">Signal Lost</h3>
                    <p className="text-[10px] text-slate-500">Target terminated or structure collapsed.</p>
                    <button onClick={onClose} className="mt-4 px-6 py-2 bg-slate-800 rounded hover:bg-slate-700 text-white text-xs font-bold uppercase tracking-widest">Close</button>
                </div>
            </DraggableWindow>
        );
    }

    const itemStats = isLoot ? ItemManager.calculateItemStats(entity.item) : null;

    return (
        <>
            <DraggableWindow title={isLoot ? "Object Analysis" : "Biometric Analysis"} onClose={onClose} width={`${width}px`} height={`${height}px`} initialPos={{ x: initialX, y: initialY }} className={isLoot ? "border-blue-900/50" : "border-red-900/50"}>
                <div className="flex-1 bg-slate-950/90 p-5 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
                    <div className="flex flex-col items-center border-b border-slate-800 pb-4">
                        <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-2 ${getRankColorClass()}`}>
                            {rank} Detected
                        </div>
                        <div className="w-24 h-24 bg-slate-900/50 rounded-xl border border-slate-800 flex items-center justify-center relative mb-3 overflow-hidden">
                            <canvas ref={canvasRef} width={120} height={120} className="w-full h-full" />
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tighter italic text-center" style={{ color: nameColor }}>
                            {displayName} {isEquipment && <span className="text-[10px] opacity-70">[{entity.item.rarity}]</span>}
                        </h2>
                    </div>

                    {stats.isDestructible && (
                        <div className="flex flex-col gap-1.5">
                            <div className="flex justify-between items-end text-[9px] font-black text-slate-500 uppercase px-1">
                                <span>Structural Integrity</span>
                                <span className="text-red-400 font-mono text-xs">{Math.floor(stats.hp)} / {stats.maxHp}</span>
                            </div>
                            <div className="h-3 w-full bg-slate-900 border border-slate-800 rounded-full overflow-hidden p-0.5 shadow-inner">
                                <div className="h-full bg-gradient-to-r from-red-600 to-red-400 rounded-full transition-all duration-100" style={{ width: `${(stats.hp / stats.maxHp) * 100}%` }}></div>
                            </div>
                        </div>
                    )}

                    {!isLoot && stats.isDestructible && (
                        <div className="grid grid-cols-3 gap-2">
                            <div className="bg-slate-900/50 border border-slate-800 p-2 rounded flex flex-col items-center">
                                <span className="text-[7px] font-black text-slate-600 uppercase tracking-widest">Atk</span>
                                <span className="text-sm font-black text-orange-500 font-mono">{isZombie ? entity.damage : '--'}</span>
                            </div>
                            <div className="bg-slate-900/50 border border-slate-800 p-2 rounded flex flex-col items-center">
                                <span className="text-[7px] font-black text-slate-600 uppercase tracking-widest">Def</span>
                                <span className="text-sm font-black text-blue-400 font-mono">{isZombie ? (entity as Zombie).defense : '--'}</span>
                            </div>
                            <div className="bg-slate-900/50 border border-slate-800 p-2 rounded flex flex-col items-center">
                                <span className="text-[7px] font-black text-slate-600 uppercase tracking-widest">Spd</span>
                                <span className="text-sm font-black text-teal-400 font-mono">{stats.speed || '--'}</span>
                            </div>
                        </div>
                    )}

                    {!stats.isDestructible && !isLoot && (
                        <div className="bg-slate-900/50 p-3 rounded border border-slate-800 text-center">
                            <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Status: Stable</p>
                            <p className="text-[11px] text-slate-300 italic">"Indestructible environmental object. Part of the local ecosystem."</p>
                        </div>
                    )}

                    {isLoot && (
                        <div className="bg-slate-900/50 p-4 rounded border border-slate-800 flex flex-col gap-3">
                            <p className="text-xs text-slate-300 italic text-center">"{entity.item.description}"</p>
                            
                            {itemStats && Object.keys(itemStats).length > 0 && (
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                    {Object.entries(itemStats).map(([k, v]) => v ? (
                                        <div key={k} className="flex justify-between bg-black/30 p-2 rounded border border-slate-800/50">
                                            <span className="text-[9px] text-slate-500 uppercase font-bold">{k}</span>
                                            <span className="text-xs text-green-400 font-mono font-bold">+{v}</span>
                                        </div>
                                    ) : null)}
                                </div>
                            )}
                        </div>
                    )}

                    {isZombie && skills.length > 0 && (
                        <div>
                            <h3 className="text-[9px] font-black text-teal-600 uppercase tracking-[0.2em] mb-2 border-b border-teal-900/30 pb-1">Capabilities</h3>
                            <div className="space-y-2">
                                {skills.map((s, i) => (
                                    <div key={i} className="flex gap-2">
                                        <div className="w-1 h-1 bg-teal-500 rounded-full mt-1.5 shrink-0"></div>
                                        <div className="min-w-0">
                                            <div className="text-[9px] font-black text-slate-300 uppercase leading-none">{s.name}</div>
                                            <div className="text-[8px] text-slate-500 leading-tight mt-0.5 line-clamp-2">{s.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {isZombie && potentialLoot.length > 0 && (
                        <div>
                            <h3 className="text-[9px] font-black text-yellow-600 uppercase tracking-[0.2em] mb-2 border-b border-yellow-900/30 pb-1">Potential Spoils</h3>
                            <div className="grid grid-cols-5 gap-2">
                                {potentialLoot.map((item, i) => (
                                    <div key={i} className="aspect-square bg-slate-900 border border-slate-800 rounded flex items-center justify-center hover:border-teal-500 transition-colors cursor-help"
                                        onMouseEnter={(e) => setHoveredLoot({ item, rect: e.currentTarget.getBoundingClientRect() })}
                                        onMouseLeave={() => setHoveredLoot(null)}>
                                        <ItemIcon item={item} size="w-6 h-6" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-slate-900 text-center opacity-30">
                        <p className="text-[7px] text-slate-500 font-mono uppercase tracking-[0.3em]">Neural Link Established</p>
                    </div>
                </div>
            </DraggableWindow>
            {hoveredLoot && <ItemTooltip item={hoveredLoot.item} rect={hoveredLoot.rect} />}
        </>
    );
};

export default ZombieInspector;
