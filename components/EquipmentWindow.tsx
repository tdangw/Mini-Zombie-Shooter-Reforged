
import React, { useState, useMemo, useEffect } from 'react';
import { EquipmentSlot, ItemData, ItemCategory, InventorySlot, ItemStats, ItemRarity, GameStats } from '../types';
import DraggableWindow from './DraggableWindow';
import ItemIcon from './ItemIcon';
import ItemTooltip from './ItemTooltip';
import { ItemManager } from '../game/systems/ItemManager';

interface EquipmentWindowProps {
    equipment: EquipmentSlot[];
    inventory?: InventorySlot[]; 
    stats: GameStats;
    onClose: () => void;
    onDrop: (item: ItemData) => void;
    onUnequip: (slotId: string) => void;
    onUpgrade?: (slotId: string, materialId: string, stabilizers: number, catalysts: number) => { success: boolean, msg: string };
    onAwaken?: (slotId: string) => { success: boolean, msg: string };
    onSocket?: (slotId: string, gemItem: ItemData) => { success: boolean, msg: string };
    onUnsocket?: (slotId: string, socketIndex: number) => { success: boolean, msg: string };
    onCraft?: (i1: string|null, i2: string|null, c1: string|null, c2: string|null) => { success: boolean, msg: string, item?: ItemData };
    onAutoEquip?: () => void;
    onUnequipAll?: () => void;
    onRepair?: (slotId: string) => { success: boolean, msg: string };
}

const ShiningStar: React.FC<{ delay: number, left: string, top: string }> = ({ delay, left, top }) => (
    <div className="absolute animate-twinkle pointer-events-none z-20" style={{ left, top, animationDelay: `${delay}s` }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="#facc15" className="drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
    </div>
);

const RedDrop: React.FC<{ delay: number, left: string, top: string }> = ({ delay, left, top }) => (
    <div className="absolute animate-leak pointer-events-none z-20" style={{ left, top, animationDelay: `${delay}s` }}>
        <svg width="16" height="22" viewBox="0 0 24 24" fill="#ef4444" className="drop-shadow-[0_0_8px_rgba(220,38,38,0.6)]">
            <path d="M12,2 C12,2 4,10 4,16 C4,20.4 7.6,24 12,24 C16.4,24 20,20.4 20,16 C20,10 12,2 12,2 Z" />
        </svg>
    </div>
);

const EquipSlot: React.FC<{ 
    slot: EquipmentSlot, 
    onDrop: (item: ItemData) => void, 
    onUnequip: (id: string) => void, 
    onClick: (slot: EquipmentSlot) => void,
    onMouseEnter: (item: ItemData, rect: DOMRect) => void,
    onMouseLeave: () => void,
    isSelected: boolean,
    className?: string 
}> = ({ slot, onDrop, onUnequip, onClick, onMouseEnter, onMouseLeave, isSelected, className }) => {
    
    const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        try {
            const data = e.dataTransfer.getData('application/json');
            if (data) {
                const item = JSON.parse(data) as ItemData;
                if (item.equipmentSlot === slot.id) onDrop(item);
            }
        } catch(err) {}
    };
    
    const handleContextMenu = (e: React.MouseEvent) => { e.preventDefault(); if (slot.item) onUnequip(slot.id); };

    let borderColor = slot.item ? 'border-teal-500' : 'border-slate-700';
    if (slot.item?.starLevel) borderColor = 'border-yellow-400 shadow-[0_0_10px_#facc15]';
    else if (slot.item && (slot.item.upgradeLevel||0) >= 16) borderColor = 'border-orange-400 shadow-[0_0_5px_#fb923c]';
    
    if (slot.item && slot.item.currentDurability !== undefined && slot.item.currentDurability <= 0) {
        borderColor = 'border-red-600 shadow-[0_0_5px_#ef4444]';
    }

    return (
        <div 
            onClick={() => onClick(slot)}
            onDragOver={handleDragOver} onDrop={handleDrop} onContextMenu={handleContextMenu}
            onMouseEnter={(e) => slot.item && onMouseEnter(slot.item, e.currentTarget.getBoundingClientRect())}
            onMouseLeave={onMouseLeave}
            className={`
                relative w-14 h-14 border-2 rounded-lg flex flex-col items-center justify-center transition-all group shadow-lg z-10
                ${slot.item ? 'bg-slate-800 cursor-pointer' : 'bg-slate-900 border-dashed hover:border-slate-500'}
                ${isSelected ? 'border-white ring-2 ring-white/50' : borderColor}
                ${className}
            `}
        >
            <span className="text-[8px] text-slate-500 absolute top-0.5 uppercase font-bold tracking-wider pointer-events-none z-10">{slot.name}</span>
            {slot.item ? (
                <ItemIcon item={slot.item} size="w-8 h-8" />
            ) : ( <div className="text-xl text-slate-700 opacity-50 pointer-events-none">+</div> )}
        </div>
    );
};

const SupportSlot: React.FC<{
    itemId?: string;
    itemData?: ItemData | null;
    active: boolean;
    inventory: InventorySlot[];
    onDrop: (item?: ItemData) => void;
    onClear: () => void;
    onMouseEnter: (item: ItemData, rect: DOMRect) => void;
    onMouseLeave: () => void;
    label?: string;
    glowColor?: string;
}> = ({ itemId, itemData, active, inventory, onDrop, onClear, onMouseEnter, onMouseLeave, label, glowColor = 'border-teal-500' }) => {
    
    const displayData = itemData ? itemData : (itemId ? (inventory.find(s => s.item.id === itemId)?.item || ItemManager.getItem(itemId)) : null);
    const count = itemId ? (inventory.find(s => s.item.id === itemId)?.count || 0) : 0;

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault(); e.stopPropagation();
        try {
            const data = e.dataTransfer.getData('application/json');
            if (data) {
                const item = JSON.parse(data) as ItemData;
                if (itemId && item.id === itemId) onDrop();
                else if (!itemId && item.category === ItemCategory.MATERIAL) onDrop(item);
            }
        } catch(err) {}
    };

    return (
        <div className="flex flex-col items-center gap-1">
            {label && <span className="text-[8px] uppercase text-slate-500 font-bold whitespace-nowrap">{label}</span>}
            <div 
                className={`w-14 h-14 rounded border-2 flex flex-col items-center justify-center relative cursor-pointer transition-all
                    ${active ? `bg-slate-800 ${glowColor} shadow-[0_0_10px_rgba(0,0,0,0.3)]` : 'bg-slate-950 border-dashed border-slate-700'}
                `}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={active ? onClear : undefined}
                onMouseEnter={(e) => displayData && onMouseEnter(displayData, e.currentTarget.getBoundingClientRect())}
                onMouseLeave={onMouseLeave}
                title={active ? "Click to remove" : "Drag item here"}
            >
                {active && displayData ? (
                    <>
                        <ItemIcon item={displayData} size="w-8 h-8" />
                        {itemId && <div className="absolute top-0 right-0 bg-black/80 text-[8px] px-1 text-white rounded-bl">{count}</div>}
                    </>
                ) : (
                    <div className="text-slate-700 text-xl font-bold">+</div>
                )}
            </div>
        </div>
    );
}

const EquipmentWindow: React.FC<EquipmentWindowProps> = ({ equipment, inventory = [], stats, onClose, onDrop, onUnequip, onUpgrade, onAwaken, onSocket, onUnsocket, onCraft, onAutoEquip, onUnequipAll, onRepair }) => {
    const [hoveredItem, setHoveredItem] = useState<{ item: ItemData, rect: DOMRect } | null>(null);
    const [selectedSlot, setSelectedSlot] = useState<EquipmentSlot | null>(null);
    const [tab, setTab] = useState<'loadout' | 'upgrade' | 'crafting' | 'repair'>('loadout');
    
    const [supportSlots, setSupportSlots] = useState<boolean[]>([false, false, false]); 
    const [placedMaterial, setPlacedMaterial] = useState<ItemData | null>(null);
    
    const [voidCoreActive, setVoidCoreActive] = useState(false);
    const [isAwakening, setIsAwakening] = useState(false);
    const [ritualProgress, setRitualProgress] = useState(0);

    const [isProcessing, setIsProcessing] = useState(false);
    const [craftSlots, setCraftSlots] = useState<(ItemData|null)[]>([null, null, null, null]);
    const [popupMsg, setPopupMsg] = useState<{ txt: string, type: 'success'|'fail'|'neutral', oldName: string, newName: string } | null>(null);

    const getSlot = (id: string) => equipment.find(e => e.id === id)!;
    const formatName = (name: string, level: number) => level > 0 ? `${name} +${level}` : name;
    
    const width = 450; 
    const height = 600; 
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);

    const handleMouseEnter = (item: ItemData, rect: DOMRect) => setHoveredItem({ item, rect });
    const handleMouseLeave = () => setHoveredItem(null);
    
    const showPopup = (txt: string, type: 'success'|'fail'|'neutral', oldName: string, newName: string) => {
        setPopupMsg({ txt, type, oldName, newName });
        // Thời gian tồn tại được điều chỉnh thành 3 giây theo yêu cầu
        setTimeout(() => setPopupMsg(null), 3000); 
    };

    const handleUpgrade = () => {
        if (selectedSlot && selectedSlot.item && onUpgrade && placedMaterial && !isProcessing && !popupMsg) {
            const item = selectedSlot.item;
            const oldLvl = item.upgradeLevel || 0;
            const oldName = formatName(item.name, oldLvl);
            
            setIsProcessing(true);
            setTimeout(() => {
                const result = onUpgrade(selectedSlot.id, placedMaterial.id, supportSlots[0] ? 1 : 0, (supportSlots[1] ? 1 : 0) + (supportSlots[2] ? 1 : 0));
                const newLvl = selectedSlot.item?.upgradeLevel || 0;
                const newName = formatName(item.name, newLvl);
                
                showPopup(
                    result.success ? "UPGRADE SUCCESSFUL!" : "UPGRADE FAILED", 
                    result.success ? 'success' : 'fail',
                    oldName,
                    newName
                );
                setIsProcessing(false);
            }, 500); 
        }
    };
    
    const handleAwaken = () => {
        if (selectedSlot && selectedSlot.item && onAwaken && !isAwakening && !popupMsg) {
            setIsAwakening(true);
            setRitualProgress(0);
            const startTime = Date.now();
            const ritualDuration = 1500; 
            const timer = setInterval(() => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(100, (elapsed / ritualDuration) * 100);
                setRitualProgress(progress);
                if (elapsed >= ritualDuration) {
                    clearInterval(timer);
                    const item = selectedSlot.item!;
                    const oldName = formatName(item.name, item.upgradeLevel || 0) + ` (${item.starLevel || 0}★)`;
                    const result = onAwaken(selectedSlot.id);
                    const newName = formatName(item.name, item.upgradeLevel || 0) + ` (${item.starLevel || 0}★)`;
                    
                    showPopup(
                        result.success ? "ASCENSION SUCCESSFUL!" : "ASCENSION FAILED", 
                        result.success ? 'success' : 'fail',
                        oldName,
                        newName
                    );
                    if (result.success) setVoidCoreActive(false);
                    setIsAwakening(false);
                }
            }, 16);
        }
    }
    
    const handleCraft = () => {
        if (onCraft && !isProcessing && !popupMsg) {
            const detailsText = `${craftSlots[0]?.name} + ${craftSlots[1]?.name}`;
            setIsProcessing(true);
            setTimeout(() => {
                const result = onCraft(craftSlots[0]?.id || null, craftSlots[1]?.id || null, craftSlots[2]?.id || null, craftSlots[3]?.id || null);
                if (result.success) {
                    setCraftSlots([null, null, null, null]);
                    showPopup("CRAFTING SUCCESSFUL!", 'success', detailsText, result.item?.name || "New Item");
                } else {
                    showPopup("CRAFTING FAILED", 'fail', detailsText, "Scrap");
                }
                setIsProcessing(false);
            }, 500); 
        }
    }
    
    const handleRepair = (slotId: string) => {
        if (onRepair && !popupMsg) {
            const result = onRepair(slotId);
            showPopup(result.success ? "REPAIR COMPLETE" : "REPAIR FAILED", result.success ? 'success' : 'fail', "Equipment", "Restored");
        }
    }

    const handleSocketDrop = (e: React.DragEvent) => {
        if (popupMsg) return; // Khóa drop khi đang hiện popup
        e.preventDefault(); e.stopPropagation();
        if (!selectedSlot || !onSocket) return;
        try {
            const data = e.dataTransfer.getData('application/json');
            if (data) {
                const item = JSON.parse(data) as ItemData;
                if (item.category === 'SOULSTONE') {
                    const result = onSocket(selectedSlot.id, item);
                    showPopup(result.success ? "SOCKET SUCCESS" : "SOCKET FAILED", result.success ? 'success' : 'fail', "Slot", "Socketed");
                }
            }
        } catch(err) {}
    }
    
    const handleSocketClick = (socketIndex: number) => {
        if (selectedSlot && onUnsocket && !popupMsg) {
             const result = onUnsocket(selectedSlot.id, socketIndex);
             showPopup(result.success ? "REMOVAL SUCCESS" : "REMOVAL FAILED", result.success ? 'success' : 'fail', "Socket", "Empty");
        }
    }
    
    const handleVoidCoreDrop = (e: React.DragEvent) => {
        if (popupMsg) return;
        e.preventDefault(); e.stopPropagation();
        try {
            const data = e.dataTransfer.getData('application/json');
            if (data) {
                const item = JSON.parse(data) as ItemData;
                if (item.id === 'mat_void') setVoidCoreActive(true);
            }
        } catch(err) {}
    }
    
    const toggleSupportSlot = (idx: number, active: boolean) => {
        if (popupMsg) return;
        const newSlots = [...supportSlots];
        newSlots[idx] = active;
        setSupportSlots(newSlots);
    };

    const renderUpgradePanel = () => {
        if (!selectedSlot || !selectedSlot.item) return <div className="flex-1 flex flex-col items-center justify-center text-slate-500"><span className="text-4xl mb-2">⚒</span><p>Select an equipped item to upgrade.</p></div>;
        const item = selectedSlot.item;
        const level = item.upgradeLevel || 0;
        const star = item.starLevel || 0;
        const currentStats = ItemManager.calculateItemStats(item);
        const nextStats = ItemManager.calculateItemStats(item, level + 1, star); 
        const isMaxLevel = level >= 20;
        
        let reqMatId = 'mat_scrap';
        if (level >= 4) reqMatId = 'mat_fiber';
        if (level >= 7) reqMatId = 'mat_gear';
        if (level >= 9) reqMatId = 'mat_alloy';
        if (level >= 12) reqMatId = 'mat_plasma';
        if (level >= 15) reqMatId = 'mat_starlight';

        const reqMat = ItemManager.getItem(reqMatId);
        let baseChance = 0.9;
        if (level >= 4) baseChance = 0.8;
        if (level >= 7) baseChance = 0.7;
        if (level >= 9) baseChance = 0.6;
        if (level >= 12) baseChance = 0.5;
        if (level >= 15) baseChance = 0.4;
        
        const luckyBonus = stats.upgradeLuck || 0;
        const successRate = Math.min(100, Math.floor(baseChance * 100) + ((supportSlots[1]?1:0)+(supportSlots[2]?1:0)) * 10 + luckyBonus);
        const canForge = placedMaterial && placedMaterial.id === reqMatId && !isMaxLevel;

        return (
            <div className="flex-1 bg-slate-900/50 p-6 flex flex-col gap-4 overflow-y-auto custom-scrollbar relative">
                {isAwakening && (
                    <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-8 animate-in fade-in duration-300">
                        <div className="w-24 h-24 relative mb-6">
                            <div className="absolute inset-0 bg-purple-500 rounded-full blur-xl animate-pulse opacity-50"></div>
                            <div className="relative z-10 animate-[spin_3s_linear_infinite] w-full h-full">
                                <ItemIcon item={ItemManager.getItem('mat_void')!} size="w-24 h-24" />
                            </div>
                        </div>
                        <div className="text-purple-400 font-black text-xl tracking-[0.2em] mb-2 uppercase animate-pulse">Ritual in Progress</div>
                        <div className="w-full max-w-xs h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                            <div className="h-full bg-purple-500 shadow-[0_0_10px_#a855f7]" style={{ width: `${ritualProgress}%` }}></div>
                        </div>
                        <div className="mt-2 text-[10px] text-slate-500 font-mono tracking-widest">TRANSCENDING INTEGRITY: {Math.floor(ritualProgress)}%</div>
                    </div>
                )}

                {isProcessing && (
                    <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-8 animate-in fade-in duration-200">
                        <div className="w-16 h-16 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin mb-4 shadow-[0_0_15px_rgba(20,184,166,0.3)]"></div>
                        <div className="text-teal-400 font-black text-xs uppercase tracking-[0.3em] animate-pulse">Analyzing Integrity...</div>
                    </div>
                )}

                <div className="flex items-center gap-4 bg-slate-900 p-4 rounded-xl border border-slate-700 relative shrink-0" onMouseEnter={(e) => handleMouseEnter(item, e.currentTarget.getBoundingClientRect())} onMouseLeave={handleMouseLeave}>
                    <div className="w-16 h-16 bg-slate-800 rounded-lg flex items-center justify-center border-2 border-slate-600 shadow-lg relative"><ItemIcon item={item} size="w-10 h-10" /></div>
                    <div className="flex-1">
                        <h3 className="text-white font-bold text-lg leading-tight">{item.name}</h3>
                        <div className="flex flex-col gap-0.5 mt-2">
                            {Object.entries(currentStats).map(([k, v]) => {
                                if (!v || v <= 0) return null;
                                const nextVal = nextStats[k as keyof ItemStats] || 0;
                                const diff = nextVal - v;
                                return (<div key={k} className="flex items-center text-xs font-mono"><span className="text-slate-400 capitalize w-20">{k}:</span><span className="text-white font-bold">{v}</span>{!isMaxLevel && diff > 0 && <span className="text-green-400 font-bold ml-2">| +{diff}</span>}</div>);
                            })}
                        </div>
                    </div>
                </div>
                
                <div className="bg-slate-900 border-2 border-dashed border-slate-700 p-3 rounded flex flex-row items-center justify-between hover:bg-slate-800/50 transition-colors" onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }} onDrop={handleSocketDrop}>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Socket Soulstones</span>
                    <div className="flex gap-2">
                        {Array.from({length: 5}).map((_, i) => {
                            const isUnlocked = i < (item.sockets || 0);
                            const gem = isUnlocked ? item.socketedItems?.[i] : null;
                            return (<div key={i} className={`w-10 h-10 rounded-full border flex items-center justify-center relative shadow-inner ${isUnlocked ? 'bg-black border-slate-600 cursor-pointer hover:border-red-500' : 'bg-slate-950 border-slate-800 opacity-50 cursor-not-allowed'}`} onMouseEnter={(e) => gem && handleMouseEnter(gem, e.currentTarget.getBoundingClientRect())} onMouseLeave={handleMouseLeave} onClick={() => isUnlocked && gem && !popupMsg && handleSocketClick(i)} title={!isUnlocked ? "Locked" : (gem ? "Remove" : "Drop Gem")}>{gem ? <ItemIcon item={gem} size="w-6 h-6" /> : <span className={`text-lg ${isUnlocked ? 'text-slate-700' : 'text-slate-800'}`}>{isUnlocked ? '+' : '🔒'}</span>}</div>)
                        })}
                    </div>
                </div>
                
                {!isMaxLevel ? (
                    <>
                        <div className="flex items-center justify-start bg-slate-950/80 p-2.5 rounded border border-slate-700 text-xs shrink-0 shadow-inner gap-4 overflow-hidden">
                            <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-slate-400 font-bold uppercase text-[9px]">Success:</span>
                                <span className={`font-black ${successRate >= 80 ? 'text-green-400' : 'text-yellow-400'}`}>{successRate}%</span>
                            </div>
                            <div className="w-px h-4 bg-slate-800 shrink-0"></div>
                            <div className={`flex items-center gap-1.5 shrink-0 ${luckyBonus > 0 ? 'animate-pulse' : 'opacity-50'}`}>
                                <span className="text-pink-400 font-black text-[9px] uppercase">Lucky:</span>
                                <span className="text-white font-mono font-bold">+{luckyBonus}%</span>
                            </div>
                            <div className="w-px h-4 bg-slate-800 shrink-0"></div>
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                <span className="text-slate-500 font-bold uppercase text-[9px] shrink-0">Require:</span>
                                <span style={{ color: reqMat?.color }} className="font-black uppercase truncate whitespace-nowrap">{reqMat?.name || "???"}</span>
                            </div>
                        </div>
                        <div className="flex justify-between items-end gap-2 shrink-0 py-2">
                            <div className="flex gap-2">
                                <SupportSlot label="Material" glowColor="border-blue-500" active={!!placedMaterial} inventory={inventory} itemData={placedMaterial} onDrop={(i)=>!popupMsg && setPlacedMaterial(i || null)} onClear={()=>!popupMsg && setPlacedMaterial(null)} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} />
                                <SupportSlot label="Stabilizer" itemId="mat_stabilizer" active={supportSlots[0]} inventory={inventory} onDrop={()=>toggleSupportSlot(0, true)} onClear={()=>toggleSupportSlot(0, false)} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} />
                            </div>
                            <div className="flex gap-2">
                                <SupportSlot label="Catalyst 1" itemId="mat_catalyst" active={supportSlots[1]} inventory={inventory} glowColor="border-red-500" onDrop={()=>toggleSupportSlot(1, true)} onClear={()=>toggleSupportSlot(1, false)} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} />
                                <SupportSlot label="Catalyst 2" itemId="mat_catalyst" active={supportSlots[2]} inventory={inventory} glowColor="border-red-500" onDrop={()=>toggleSupportSlot(2, true)} onClear={()=>toggleSupportSlot(2, false)} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} />
                            </div>
                        </div>
                        <button onClick={handleUpgrade} disabled={!canForge || isProcessing || !!popupMsg} className={`w-full py-4 font-black rounded shadow-lg uppercase tracking-widest transition-all active:scale-95 shrink-0 border-b-4 ${canForge && !isProcessing && !popupMsg ? 'bg-teal-600 hover:bg-teal-500 text-white border-teal-800' : 'bg-slate-800 text-slate-600 border-slate-900 cursor-not-allowed'}`}>
                            {placedMaterial && placedMaterial.id !== reqMatId ? "Wrong Material" : (isProcessing ? "Processing..." : "Forge Upgrade")}
                        </button>
                    </>
                ) : (
                    <div className="mt-auto pt-4 border-t border-slate-700">
                        <div className="text-center mb-4"><span className="text-yellow-400 text-xs font-bold uppercase tracking-widest block mb-2">Max Level Reached</span><div className="flex justify-center items-center gap-4"><div className="h-px w-12 bg-purple-500/50"></div><span className="text-purple-400 font-black text-lg">AWAKENING RITUAL</span><div className="h-px w-12 bg-purple-500/50"></div></div></div>
                        <div className="flex justify-center mb-4">
                            <div className={`w-20 h-20 rounded-full border-2 flex items-center justify-center relative cursor-pointer transition-all ${voidCoreActive ? 'bg-purple-900/30 border-purple-400 shadow-[0_0_20px_#a855f7]' : 'bg-slate-900 border-dashed border-slate-600'}`} onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }} onDrop={handleVoidCoreDrop} onClick={() => !popupMsg && setVoidCoreActive(false)} title={voidCoreActive ? "Remove Core" : "Drop Void Core"}>
                                {voidCoreActive ? <ItemIcon item={ItemManager.getItem('mat_void')!} size="w-12 h-12" /> : <div className="flex flex-col items-center opacity-50"><ItemIcon item={ItemManager.getItem('mat_void')!} size="w-8 h-8 opacity-40 grayscale" /><span className="text-[8px] font-bold uppercase mt-1">Void Core</span></div>}
                            </div>
                        </div>
                        <button onClick={handleAwaken} disabled={star >= 5 || !voidCoreActive || isAwakening || !!popupMsg} className={`w-full py-4 bg-purple-600 text-white font-black uppercase tracking-widest shadow-[0_0_15px_rgba(147,51,234,0.5)] rounded transition-all active:scale-95 flex flex-col items-center justify-center ${star >= 5 || !voidCoreActive || isAwakening || !!popupMsg ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:bg-purple-500 animate-pulse'}`}>
                            <span>{isAwakening ? "TRANSCENDING..." : "AWAKEN"}</span>
                            <span className="text-[9px] font-normal opacity-80 mt-1">{voidCoreActive ? (isAwakening ? "DO NOT DISCONNECT" : "Ready to Ascend") : "Requires Void Core"}</span>
                        </button>
                    </div>
                )}
            </div>
        );
    }

    const renderCraftingPanel = () => {
        return (
            <div className="flex-1 bg-slate-900/50 p-6 flex flex-col items-center justify-center relative">
                {isProcessing && (
                    <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-8 animate-in fade-in duration-200">
                        <div className="w-16 h-16 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mb-4 shadow-[0_0_15px_rgba(168,85,247,0.3)]"></div>
                        <div className="text-purple-400 font-black text-xs uppercase tracking-[0.3em] animate-pulse">Fusing Molecules...</div>
                    </div>
                )}
                <div className="relative w-64 h-64"><svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20"><line x1="20%" y1="20%" x2="50%" y2="50%" stroke="white" strokeWidth="2"/><line x1="80%" y1="20%" x2="50%" y2="50%" stroke="white" strokeWidth="2"/><line x1="20%" y1="80%" x2="50%" y2="50%" stroke="white" strokeWidth="2"/><line x1="80%" y1="80%" x2="50%" y2="50%" stroke="white" strokeWidth="2"/></svg><div className="absolute top-0 left-0"><SupportSlot label="Main 1" active={!!craftSlots[0]} inventory={inventory} itemData={craftSlots[0]} onDrop={(i)=>!popupMsg && setCraftSlots(prev=>[i||null, prev[1], prev[2], prev[3]])} onClear={()=>!popupMsg && setCraftSlots(prev=>[null, prev[1], prev[2], prev[3]])} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} /></div><div className="absolute top-0 right-0"><SupportSlot label="Main 2" active={!!craftSlots[1]} inventory={inventory} itemData={craftSlots[1]} onDrop={(i)=>!popupMsg && setCraftSlots(prev=>[prev[0], i||null, prev[2], prev[3]])} onClear={()=>!popupMsg && setCraftSlots(prev=>[prev[0], null, prev[2], prev[3]])} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} /></div><div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10"><button onClick={handleCraft} disabled={!craftSlots[0] || !craftSlots[1] || isProcessing || !!popupMsg} className={`w-20 h-20 rounded-full border-4 flex flex-col items-center justify-center shadow-[0_0_20px_rgba(0,0,0,0.5)] transition-all active:scale-95 ${craftSlots[0] && craftSlots[1] && !isProcessing && !popupMsg ? 'bg-teal-600 border-teal-400 text-white hover:bg-teal-500' : 'bg-slate-800 border-slate-600 text-slate-500 cursor-not-allowed'}`}><span className="text-2xl font-black">⚙</span><span className="text-[10px] font-bold uppercase">Fuse</span></button></div><div className="absolute bottom-0 left-0"><SupportSlot label="Cat 1" active={!!craftSlots[2]} inventory={inventory} itemData={craftSlots[2]} onDrop={(i)=>!popupMsg && setCraftSlots(prev=>[prev[0], prev[1], i||null, prev[3]])} onClear={()=>!popupMsg && setCraftSlots(prev=>[prev[0], prev[1], null, prev[3]])} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} /></div><div className="absolute bottom-0 right-0"><SupportSlot label="Cat 2" active={!!craftSlots[3]} inventory={inventory} itemData={craftSlots[3]} onDrop={(i)=>!popupMsg && setCraftSlots(prev=>[prev[0], prev[1], prev[2], i||null])} onClear={()=>!popupMsg && setCraftSlots(prev=>[prev[0], prev[1], prev[2], null])} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} /></div></div>
            </div>
        );
    }
    
    const renderRepairPanel = () => {
        const damagedItems = equipment.filter(s => s.item && s.item.maxDurability && s.item.currentDurability !== undefined && s.item.currentDurability < s.item.maxDurability);
        return (
            <div className="flex-1 bg-slate-900/50 p-4 flex flex-col gap-4 overflow-y-auto custom-scrollbar">{damagedItems.length === 0 ? (<div className="flex-1 flex flex-col items-center justify-center text-slate-500"><span className="text-4xl mb-2">🛡</span><p>All equipment is in pristine condition.</p></div>) : (<div className="grid grid-cols-1 gap-2">{damagedItems.map(slot => { if (!slot.item) return null; const item = slot.item; const pct = (item.currentDurability || 0) / (item.maxDurability || 100); const cost = Math.ceil((item.maxDurability! - item.currentDurability!) * 5 * ItemManager.getRarityMultiplier(item.rarity || ItemRarity.COMMON) * (1 + (item.upgradeLevel || 0) * 0.1)); return (<div key={slot.id} className="bg-slate-900 border border-slate-700 p-2 rounded flex items-center justify-between"><div className="flex items-center gap-3"><EquipSlot slot={slot} onDrop={()=>{}} onUnequip={()=>{}} onClick={()=>{}} onMouseEnter={(i,r)=>handleMouseEnter(i,r)} onMouseLeave={handleMouseLeave} isSelected={false} className="w-10 h-10 border scale-90" /><div className="flex flex-col"><span className="text-xs font-bold text-white">{item.name}</span><div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden mt-1"><div className={`h-full ${pct < 0.2 ? 'bg-red-500' : (pct < 0.5 ? 'bg-yellow-500' : 'bg-green-500')}`} style={{ width: `${pct*100}%` }}></div></div></div></div><button onClick={() => handleRepair(slot.id)} disabled={!!popupMsg} className={`bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] px-3 py-2 rounded flex flex-col items-center min-w-[60px] ${popupMsg ? 'opacity-50 grayscale' : ''}`}><span>REPAIR</span><span className="text-yellow-300">{cost} G</span></button></div>); })}</div>)}<div className="mt-auto pt-4 border-t border-slate-700 text-center text-[10px] text-slate-500"><p>Broken items provide no stats. Damaged items have reduced effectiveness.</p></div></div>
        );
    }

    return (
        <DraggableWindow title="Engineering Bay" onClose={onClose} width={`${width}px`} height={`${height}px`} initialPos={{ x: initialX, y: initialY }}>
            {popupMsg && (
                <div className={`absolute inset-0 z-[100] flex items-center justify-center p-6 pointer-events-none animate-pop-in duration-300`}>
                    <div className={`
                        w-full max-w-[340px] rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col relative border-2 animate-shake-short
                        ${popupMsg.type === 'fail' ? 'bg-red-950/90 border-red-500/50' : 'bg-[#0b1220]/95 border-blue-500/50'}
                    `}>
                        {/* Dynamic Tech Background */}
                        <div className={`absolute inset-0 opacity-80 pointer-events-none ${popupMsg.type === 'fail' ? 'tech-fail-bg' : 'tech-success-bg'}`}></div>

                        {/* Full Popup Sweep Streak (Synced with timer) */}
                        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl z-30">
                            <div className={`absolute top-0 h-full w-1/2 blur-2xl animate-popup-sweep
                                ${popupMsg.type === 'fail' ? 'bg-gradient-to-r from-transparent via-red-500/20 to-transparent' : 'bg-gradient-to-r from-transparent via-white/40 to-transparent'}
                            `}></div>
                        </div>

                        <div className="p-6 flex flex-col items-center relative z-10 overflow-hidden">
                            
                            {/* Decorative Stars for Success */}
                            {popupMsg.type === 'success' && (
                                <>
                                    <ShiningStar delay={0} left="10%" top="15%" />
                                    <ShiningStar delay={0.4} left="85%" top="25%" />
                                    <ShiningStar delay={0.8} left="20%" top="70%" />
                                </>
                            )}

                            {/* Decorative Drops for Failure */}
                            {popupMsg.type === 'fail' && (
                                <>
                                    <RedDrop delay={0} left="15%" top="10%" />
                                    <RedDrop delay={0.3} left="80%" top="20%" />
                                    <RedDrop delay={0.6} left="25%" top="60%" />
                                </>
                            )}

                            {/* Result Text */}
                            <div className="relative group w-full text-center mb-2">
                                <h3 className={`
                                    text-xl font-black uppercase tracking-tight relative z-10 drop-shadow-lg
                                    ${popupMsg.type === 'success' ? 'text-teal-400 animate-success-flare' : 'text-red-400'}
                                `}>
                                    {popupMsg.txt}
                                </h3>
                            </div>

                            {/* Evolution Flow */}
                            <div className="flex items-center justify-center gap-3 w-full opacity-90">
                                <span className="text-[10px] text-slate-500 font-bold uppercase truncate max-w-[100px]">{popupMsg.oldName}</span>
                                <span className={`font-black text-xs shrink-0 italic ${popupMsg.type === 'fail' ? 'text-red-600' : 'text-slate-600'}`}>
                                    {popupMsg.type === 'fail' ? '▼' : '➜'}
                                </span>
                                <span className={`text-[11px] font-black uppercase truncate max-w-[120px] ${popupMsg.type === 'success' ? 'text-white' : 'text-red-500'}`}>{popupMsg.newName}</span>
                            </div>
                        </div>

                        {/* Bottom Timer Bar */}
                        <div className="mt-auto h-1 w-full bg-slate-900 overflow-hidden">
                            <div 
                                className={`h-full animate-timer-shrink ${popupMsg.type === 'success' ? 'bg-blue-500' : 'bg-red-700'}`}
                            ></div>
                        </div>
                    </div>
                </div>
            )}
            <div className="flex bg-slate-950 border-b border-slate-700 shrink-0">
                <button onClick={() => !popupMsg && setTab('loadout')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${tab === 'loadout' ? 'bg-slate-800 text-white border-b-2 border-teal-500' : 'text-slate-500 hover:text-white'}`}>Loadout</button>
                <button onClick={() => !popupMsg && setTab('upgrade')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${tab === 'upgrade' ? 'bg-slate-800 text-white border-b-2 border-yellow-500' : 'text-slate-500 hover:text-white'}`}>Upgrade</button>
                <button onClick={() => !popupMsg && setTab('crafting')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${tab === 'crafting' ? 'bg-slate-800 text-white border-b-2 border-purple-500' : 'text-slate-500 hover:text-white'}`}>Crafting</button>
                <button onClick={() => !popupMsg && setTab('repair')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${tab === 'repair' ? 'bg-slate-800 text-white border-b-2 border-blue-500' : 'text-slate-500 hover:text-white'}`}>Maintain</button>
            </div>
            {tab === 'loadout' && (<div className="flex-1 relative bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 to-slate-950 flex flex-col items-center justify-center p-4"><div className="relative w-64 h-96 border border-teal-500/20 bg-teal-900/10 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(20,184,166,0.1)] scale-110"><div className="w-32 h-64 bg-slate-800 border-2 border-slate-600 rounded-lg relative opacity-50"><div className="absolute top-10 left-2 right-2 h-16 bg-sky-900/50 border border-sky-700 rounded-sm"></div><div className="absolute top-32 left-4 right-4 h-20 bg-slate-700/50 border border-slate-600 rounded-sm"></div></div><div className="absolute top-4 left-1/2 -translate-x-1/2"><EquipSlot slot={getSlot('main_gun')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'main_gun'} /></div><div className="absolute bottom-4 left-1/2 -translate-x-1/2"><EquipSlot slot={getSlot('engine')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'engine'} /></div><div className="absolute left-[-40px] flex flex-col gap-10 top-1/2 -translate-y-1/2"><EquipSlot slot={getSlot('radar')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'radar'} /><EquipSlot slot={getSlot('chassis')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'chassis'} /><EquipSlot slot={getSlot('tires')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'tires'} /></div><div className="absolute right-[-40px] flex flex-col gap-10 top-1/2 -translate-y-1/2"><EquipSlot slot={getSlot('aux')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'aux'} /><EquipSlot slot={getSlot('core')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'core'} /><EquipSlot slot={getSlot('chip')} onDrop={onDrop} onUnequip={onUnequip} onClick={setSelectedSlot} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} isSelected={selectedSlot?.id === 'chip'} /></div></div></div>)}
            {tab === 'upgrade' && renderUpgradePanel()}
            {tab === 'crafting' && renderCraftingPanel()}
            {tab === 'repair' && renderRepairPanel()}
            <div className="p-3 bg-slate-950 border-t border-slate-700 flex justify-between items-center text-xs text-slate-500 shrink-0"><span>{tab === 'loadout' ? "Drag to Equip" : (tab === 'repair' ? "Fix Damaged Gear" : "Forge & Craft")}</span>{tab === 'loadout' && (<div className="flex gap-2"><button onClick={onAutoEquip} disabled={!!popupMsg} className={`px-3 py-1 bg-slate-800 border border-slate-600 rounded text-[10px] font-bold text-white hover:bg-teal-700 ${popupMsg ? 'opacity-50' : ''}`}>⚡ Auto Equip</button><button onClick={onUnequipAll} disabled={!!popupMsg} className={`px-3 py-1 bg-slate-800 border border-slate-600 rounded text-[10px] font-bold text-slate-400 hover:text-red-400 ${popupMsg ? 'opacity-50' : ''}`}>✕ Unequip All</button></div>)}</div>
            {hoveredItem && <ItemTooltip item={hoveredItem.item} rect={hoveredItem.rect} />}
        </DraggableWindow>
    );
};

export default EquipmentWindow;
