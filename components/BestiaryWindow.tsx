
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import DraggableWindow from './DraggableWindow';
import { ZombieManager, ZombieVariant, ZOMBIE_DATA } from '../game/systems/ZombieManager';
import { ZoneManager } from '../game/systems/ZoneManager';
import { Zombie } from '../game/entities/Zombie';
import ItemIcon from './ItemIcon';
import { ItemManager } from '../game/systems/ItemManager';
import { ItemData, ItemCategory, ItemRarity } from '../types';
import ItemTooltip from './ItemTooltip';

interface Props {
    onClose: () => void;
}

const BestiaryWindow: React.FC<Props> = ({ onClose }) => {
    const [selectedVariant, setSelectedVariant] = useState<ZombieVariant>('walker');
    const [hoveredLoot, setHoveredLoot] = useState<{ item: ItemData, rect: DOMRect } | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    
    const width = 800;
    const height = 600;
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);

    const variants = ZombieManager.getAllVariants();
    
    useEffect(() => {
        if (!canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;
        let animationFrameId: number;
        const zombie = new Zombie(70, 70, 1, false, 2, selectedVariant);
        zombie.isBoss = ['boss', 'mutant', 'mini'].includes(selectedVariant);
        
        const render = () => {
            ctx.clearRect(0, 0, 140, 140);
            zombie.animTimer += 0.05; 
            zombie.update(0.016, zombie, {} as any); 
            zombie.x = 70; zombie.y = 70;
            zombie.draw(ctx);
            animationFrameId = requestAnimationFrame(render);
        };
        render();
        return () => cancelAnimationFrame(animationFrameId);
    }, [selectedVariant]);

    const stats = ZOMBIE_DATA[selectedVariant];
    const skills = ZombieManager.getSkills(selectedVariant);
    const locations = ZoneManager.getZonesForEnemy(selectedVariant);
    const displayName = stats.displayName || selectedVariant.toUpperCase();
    
    const potentialLoot = useMemo(() => {
        return ZombieManager.getPotentialDrops(selectedVariant);
    }, [selectedVariant]);

    const getRankStyles = (rank: string) => {
        switch(rank) {
            case 'World Boss': return 'text-red-500 border-red-900/50 bg-red-950/30';
            case 'Mini Boss': return 'text-orange-500 border-orange-900/50 bg-orange-950/30';
            case 'Elite': return 'text-purple-400 border-purple-900/50 bg-purple-950/30';
            case 'Leader': return 'text-teal-400 border-teal-900/50 bg-teal-950/30';
            default: return 'text-slate-500 border-slate-800 bg-slate-900/50';
        }
    };

    return (
        <DraggableWindow title="Bestiary Database" onClose={onClose} width={`${width}px`} height={`${height}px`} initialPos={{ x: initialX, y: initialY }}>
            <div className="flex h-full bg-[#0b0f14] text-slate-200">
                <div className="w-40 border-r border-slate-800 bg-[#080c11] flex flex-col shrink-0">
                    <div className="p-3 border-b border-slate-800 text-[9px] font-black text-slate-600 uppercase tracking-widest">Nodes</div>
                    <div className="flex-1 overflow-y-auto p-1 space-y-0.5 custom-scrollbar">
                        {variants.map(v => (
                            <button key={v} onClick={() => setSelectedVariant(v)} 
                                className={`w-full text-left px-3 py-1.5 rounded text-[10px] font-bold uppercase transition-all
                                ${selectedVariant === v ? 'bg-teal-900/20 text-teal-400 border-l-2 border-teal-500' : 'text-slate-600 hover:text-slate-400'}`}>
                                <span className="truncate">{ZOMBIE_DATA[v].displayName || v}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="px-6 py-3 border-b border-slate-800/50 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-4">
                            <h2 className="text-lg font-black text-white uppercase tracking-tighter leading-none">{displayName}</h2>
                            <span className={`px-2 py-0.5 rounded border text-[8px] font-black uppercase tracking-widest ${getRankStyles(stats.rank)}`}>{stats.rank}</span>
                            <span className="text-[8px] text-slate-600 font-bold uppercase tracking-widest border-l border-slate-800 pl-4">Protocol: <span className="text-teal-500 ml-1">{stats.aiType}</span></span>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                        <div className="flex gap-6 items-start mb-6">
                            <div className="w-[140px] h-[140px] bg-slate-950/80 rounded border border-slate-800 flex items-center justify-center relative overflow-hidden shrink-0">
                                <canvas ref={canvasRef} width={140} height={140} />
                            </div>
                            <div className="flex-1 grid grid-cols-1 gap-1">
                                {[{ label: 'HP', val: stats.hp, color: 'text-red-500' }, { label: 'DMG', val: stats.damage, color: 'text-orange-500' }, { label: 'DEF', val: stats.defense, color: 'text-yellow-500' }, { label: 'SPD', val: stats.speed, color: 'text-blue-400' }].map((s, i) => (
                                    <div key={i} className="bg-slate-900/30 border border-slate-800/40 p-2 px-4 rounded flex items-center justify-between hover:bg-slate-800/40 transition-colors">
                                        <span className="text-[10px] font-black text-slate-500 tracking-widest">{s.label}</span>
                                        <span className={`text-base font-black font-mono ${s.color}`}>{s.val}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-6">
                            <div>
                                <h3 className="text-teal-600 text-[9px] font-black uppercase tracking-[0.2em] border-b border-teal-900/20 pb-1 mb-3">Capabilities</h3>
                                <div className="space-y-3">
                                    {skills.map((s, i) => (
                                        <div key={i} className="flex gap-2 items-start">
                                            <div className="w-1 h-1 bg-teal-500 rounded-full mt-1.5"></div>
                                            <div>
                                                <div className="text-[10px] font-black text-slate-300 uppercase">{s.name}</div>
                                                <div className="text-[9px] text-slate-600 leading-tight mt-0.5">{s.desc}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <h3 className="text-blue-600 text-[9px] font-black uppercase tracking-[0.2em] border-b border-blue-900/20 pb-1 mb-3">Registry</h3>
                                <div className="flex flex-wrap gap-1">
                                    {locations.map(id => <div key={id} className="bg-slate-900/60 text-blue-400 px-2 py-0.5 rounded border border-slate-800 text-[9px] font-bold">{id === 0 ? "BASE" : `Z-${id}`}</div>)}
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-yellow-600 text-[9px] font-black uppercase tracking-[0.2em] border-b border-yellow-900/20 pb-1 mb-3">Potential Drops</h3>
                            <div className="grid grid-cols-4 gap-2">
                                {potentialLoot.map((item, i) => (
                                    <div key={i} className="bg-slate-900/30 border border-slate-800/40 rounded p-2 flex items-center gap-2 cursor-help hover:bg-slate-800/50"
                                        onMouseEnter={(e) => setHoveredLoot({ item, rect: e.currentTarget.getBoundingClientRect() })}
                                        onMouseLeave={() => setHoveredLoot(null)}>
                                        <div className="w-8 h-8 bg-slate-950 rounded flex items-center justify-center shrink-0"><ItemIcon item={item} size="w-5 h-5" /></div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-[9px] font-bold truncate uppercase" style={{ color: ItemManager.getRarityColor(item.rarity || ItemRarity.COMMON) }}>{item.name}</div>
                                            <div className="text-[7px] text-slate-700 uppercase">Analysis Data</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {hoveredLoot && <ItemTooltip item={hoveredLoot.item} rect={hoveredLoot.rect} />}
        </DraggableWindow>
    );
};

export default BestiaryWindow;
