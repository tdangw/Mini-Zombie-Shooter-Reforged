
import React, { useState, useEffect } from 'react';
import { InventorySlot, GameStats, ItemData, ItemCategory } from '../types';
import DraggableWindow from './DraggableWindow';
import ItemIcon from './ItemIcon';
import ItemTooltip from './ItemTooltip';
import { ItemManager } from '../game/systems/ItemManager';

interface InventoryProps {
    inventory: InventorySlot[];
    stats: GameStats;
    isShopOpen?: boolean;
    onUse: (item: ItemData) => void;
    onDrop: (item: ItemData) => void;
    onEquip?: (item: ItemData) => void;
    onUnlockPage?: () => void;
    onSort?: () => void;
    onScrap?: (item: ItemData, amount: number) => void;
    onSplit?: (fromIndex: number, amount: number) => void;
    onMerge?: (fromIndex: number, toIndex: number) => void;
    onClose: () => void;
}

const Inventory: React.FC<InventoryProps> = ({ inventory, stats, isShopOpen = false, onUse, onDrop, onEquip, onUnlockPage, onSort, onScrap, onSplit, onMerge, onClose }) => {
    const [contextMenu, setContextMenu] = useState<{ x: number, y: number, item: ItemData } | null>(null);
    const [hoveredItem, setHoveredItem] = useState<{ item: ItemData, rect: DOMRect } | null>(null);
    const [activePage, setActivePage] = useState(0);
    const [scrapConfirm, setScrapConfirm] = useState<{ item: ItemData, result: { id: string, amount: number } } | null>(null);
    const [splitPopup, setSplitPopup] = useState<{ fromIndex: number, item: ItemData, max: number, current: number } | null>(null);
    const [showUnlockConfirm, setShowUnlockConfirm] = useState(false);

    const SLOTS_PER_PAGE = 60; // 6x10 Grid
    const width = 450; 
    const height = 600; 
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);
    
    const unlockedIndex = (stats.unlockedPages || 1) - 1; 

    useEffect(() => {
        const handleClick = () => setContextMenu(null);
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);

    const handleRightClick = (e: React.MouseEvent, item: ItemData) => {
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY, item });
    };

    const handleDragStart = (e: React.DragEvent, item: ItemData, index: number) => {
        setHoveredItem(null); 
        e.dataTransfer.setData('application/json', JSON.stringify(item));
        e.dataTransfer.setData('text/plain', item.id);
        e.dataTransfer.setData('source_index', index.toString());
        e.dataTransfer.effectAllowed = 'copyMove';
    };
    
    const handleSlotDrop = (e: React.DragEvent, targetIndex: number) => {
        e.preventDefault();
        const sourceIndexStr = e.dataTransfer.getData('source_index');
        
        if (sourceIndexStr) {
            const sourceIndex = parseInt(sourceIndexStr);
            if (!isNaN(sourceIndex) && sourceIndex !== targetIndex) {
                const targetSlot = targetIndex < inventory.length ? inventory[targetIndex] : null;
                const sourceSlot = inventory[sourceIndex];
                
                if (!sourceSlot) return;

                if (targetSlot) {
                    // Dropped on existing item -> Try Merge
                    if (targetSlot.item.id === sourceSlot.item.id && (sourceSlot.item.maxStack || 0) > 1) {
                        onMerge && onMerge(sourceIndex, targetIndex);
                    }
                } else {
                    // Dropped on empty slot -> Try Split
                    if (sourceSlot.count > 1 && (sourceSlot.item.maxStack || 0) > 1) {
                        setSplitPopup({
                            fromIndex: sourceIndex,
                            item: sourceSlot.item,
                            max: sourceSlot.count - 1,
                            current: 1
                        });
                    }
                }
            }
        }
    }
    
    const handleScrapClick = () => {
        if (contextMenu) {
            const res = ItemManager.getScrapResult(contextMenu.item);
            setScrapConfirm({ item: contextMenu.item, result: res });
            setContextMenu(null);
        }
    };
    
    const confirmScrap = () => {
        if (scrapConfirm && onScrap) {
            onScrap(scrapConfirm.item, scrapConfirm.result.amount);
            setScrapConfirm(null);
        }
    };
    
    const confirmSplit = () => {
        if (splitPopup && onSplit) {
            onSplit(splitPopup.fromIndex, splitPopup.current);
            setSplitPopup(null);
        }
    }

    const handleConfirmUnlock = () => {
        if (onUnlockPage) {
            onUnlockPage();
            setShowUnlockConfirm(false);
        }
    };

    const slots = [];
    for(let i=0; i<SLOTS_PER_PAGE; i++) {
        const index = activePage * SLOTS_PER_PAGE + i;
        slots.push({
            slot: index < inventory.length ? inventory[index] : null,
            visualIndex: index
        });
    }

    const isLocked = activePage > unlockedIndex;
    // Trang có thể mua là trang ngay sau trang đã mở cuối cùng
    const canBuyThisPage = activePage === unlockedIndex + 1;
    const unlockCost = [0, 0, 1000, 2000, 5000, 10000][stats.unlockedPages + 1];
    
    const canUse = (item: ItemData) => {
        if (item.category === ItemCategory.EQUIPMENT) return false;
        if (item.category === ItemCategory.MATERIAL) return false;
        if (item.category === ItemCategory.SOULSTONE) return false;
        if (item.id === 'potion_hp' && stats.hp >= stats.maxHp) return false;
        if (item.id === 'potion_mp' && stats.mp >= stats.maxMp) return false;
        if (item.id === 'potion_zp' && stats.zp >= stats.maxZp) return false;
        return true;
    };

    // Use Dynamic Price
    const getSellPrice = (item: ItemData) => {
        return ItemManager.getSellPrice(item);
    };

    return (
        <>
            <DraggableWindow 
                title="Backpack" 
                onClose={onClose} 
                width={`${width}px`} 
                height={`${height}px`}
                initialPos={{ x: initialX, y: initialY }}
            >
                <div className="flex bg-slate-900 border-b border-slate-700 shrink-0">
                    {[0, 1, 2, 3, 4].map(idx => (
                        <button
                            key={idx}
                            onClick={() => setActivePage(idx)}
                            className={`
                                flex-1 py-2 text-[10px] font-bold uppercase tracking-wider border-r border-slate-700 transition-colors
                                ${activePage === idx ? 'bg-slate-800 text-white shadow-inner' : 'bg-slate-950 text-slate-600 hover:text-slate-400'}
                                ${idx > unlockedIndex ? 'opacity-70' : ''}
                            `}
                        >
                            {idx > unlockedIndex && <span className="mr-1">🔒</span>}
                            Page {idx + 1}
                        </button>
                    ))}
                </div>

                <div className="relative flex-1 bg-slate-900/30 overflow-hidden flex flex-col">
                    <div className={`p-4 overflow-y-auto flex-1 custom-scrollbar ${isLocked ? 'blur-sm pointer-events-none' : ''}`}>
                        <div className="grid grid-cols-6 gap-2">
                            {slots.map((entry, idx) => (
                                <div 
                                    key={idx} 
                                    className={`
                                        aspect-square bg-slate-800 border border-slate-600 rounded-lg flex flex-col items-center justify-center 
                                        shadow-sm relative shrink-0 transition-all
                                        ${entry.slot ? 'hover:bg-slate-700 hover:border-teal-500 cursor-grab active:cursor-grabbing group hover:shadow-md' : 'opacity-30 hover:opacity-50'}
                                    `}
                                    onContextMenu={(e) => entry.slot && handleRightClick(e, entry.slot.item)}
                                    draggable={!!entry.slot}
                                    onDragStart={(e) => entry.slot && handleDragStart(e, entry.slot.item, entry.visualIndex)}
                                    onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                                    onDrop={(e) => handleSlotDrop(e, entry.visualIndex)}
                                    onMouseEnter={(e) => entry.slot && setHoveredItem({ item: entry.slot.item, rect: e.currentTarget.getBoundingClientRect() })}
                                    onMouseLeave={() => setHoveredItem(null)}
                                >
                                    {entry.slot && (
                                        <>
                                            <ItemIcon item={entry.slot.item} size="w-8 h-8" />
                                            {(entry.slot.item.maxStack !== 1) && (
                                                <div className="absolute top-0.5 right-0.5 bg-black/80 text-white text-[8px] px-1 rounded font-mono border border-white/20 z-10 leading-none">
                                                    {entry.slot.count}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {isLocked && (
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[1px]">
                            {canBuyThisPage ? (
                                <>
                                    <h3 className="text-slate-300 font-bold mb-2 uppercase tracking-widest text-sm">Slot Locked</h3>
                                    <button 
                                        onClick={() => setShowUnlockConfirm(true)}
                                        disabled={stats.currency < (unlockCost || 999999)}
                                        className={`
                                            px-6 py-3 rounded font-bold uppercase tracking-wider shadow-xl border-2 transition-all
                                            ${stats.currency >= (unlockCost || 999999) 
                                                ? 'bg-teal-600 border-teal-500 text-white hover:bg-teal-500 hover:scale-105' 
                                                : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'}
                                        `}
                                    >
                                        Unlock ({unlockCost} G)
                                    </button>
                                </>
                            ) : (
                                <div className="text-center px-8">
                                    <h3 className="text-slate-400 font-bold mb-2 uppercase tracking-widest text-sm">Restricted</h3>
                                    <p className="text-[10px] text-slate-500 uppercase font-bold">Must unlock Page {unlockedIndex + 2} first</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Popup xác nhận Unlock Balo */}
                    {showUnlockConfirm && (
                        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 p-4">
                            <div className="bg-slate-900 border-2 border-teal-500 rounded-xl w-full max-w-[280px] shadow-2xl flex flex-col overflow-hidden">
                                <div className="bg-slate-950 p-4 border-b border-slate-800 text-center">
                                    <span className="text-2xl mb-2 block">🎒</span>
                                    <h3 className="text-teal-400 font-black text-sm uppercase tracking-widest">Expand Storage?</h3>
                                </div>
                                
                                <div className="p-5 bg-slate-900 text-center">
                                    <p className="text-xs text-slate-300 mb-4">
                                        Unlock <span className="text-white font-bold">Page {stats.unlockedPages + 1}</span> for 
                                        <span className="text-yellow-500 font-bold block text-lg mt-1">{unlockCost} Gold</span>
                                    </p>
                                    <div className="flex justify-between text-[9px] font-bold text-slate-500 uppercase border-t border-slate-800 pt-3">
                                        <span>Current Gold</span>
                                        <span className="text-slate-300">{stats.currency} G</span>
                                    </div>
                                </div>
                                
                                <div className="flex">
                                    <button 
                                        onClick={() => setShowUnlockConfirm(false)}
                                        className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-[10px] uppercase border-t border-r border-slate-700"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleConfirmUnlock}
                                        className="flex-1 py-3 bg-teal-700 hover:bg-teal-600 text-white font-bold text-[10px] uppercase border-t border-slate-700"
                                    >
                                        Confirm
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Improved Split Popup UI (Inside Window) */}
                    {splitPopup && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 p-4">
                            <div className="bg-slate-900 border-2 border-blue-600 rounded-xl w-full max-w-[280px] shadow-2xl flex flex-col overflow-hidden">
                                <div className="bg-slate-950 p-3 border-b border-slate-800 flex items-center gap-3">
                                    <div className="w-10 h-10 bg-slate-900 rounded border border-slate-700 flex items-center justify-center shrink-0">
                                        <ItemIcon item={splitPopup.item} size="w-8 h-8" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-blue-400 font-bold text-sm leading-none uppercase truncate">Split Stack</h3>
                                        <p className="text-[10px] text-slate-400 mt-1 truncate">{splitPopup.item.name}</p>
                                    </div>
                                </div>
                                
                                <div className="p-4 bg-slate-900 flex flex-col gap-3">
                                    <div className="flex items-center justify-center gap-2">
                                        <button 
                                            className="w-8 h-8 bg-slate-800 rounded hover:bg-slate-700 text-white font-bold border border-slate-700"
                                            onClick={() => setSplitPopup(prev => prev ? {...prev, current: Math.max(1, prev.current - 1)} : null)}
                                        >
                                            -
                                        </button>
                                        <input 
                                            type="number" 
                                            className="w-14 bg-black border border-slate-700 text-center text-white py-1.5 rounded font-mono text-sm"
                                            value={splitPopup.current}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value) || 1;
                                                setSplitPopup(prev => prev ? {...prev, current: Math.min(prev.max, Math.max(1, val))} : null);
                                            }}
                                        />
                                        <button 
                                            className="w-8 h-8 bg-slate-800 rounded hover:bg-slate-700 text-white font-bold border border-slate-700"
                                            onClick={() => setSplitPopup(prev => prev ? {...prev, current: Math.min(prev.max, prev.current + 1)} : null)}
                                        >
                                            +
                                        </button>
                                    </div>
                                    <div className="text-center text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                                        Max: {splitPopup.max}
                                    </div>
                                </div>
                                
                                <div className="flex">
                                    <button 
                                        onClick={() => setSplitPopup(null)}
                                        className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-[10px] uppercase border-t border-r border-slate-700"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={confirmSplit}
                                        className="flex-1 py-3 bg-blue-700 hover:bg-blue-600 text-white font-bold text-[10px] uppercase border-t border-slate-700"
                                    >
                                        Confirm
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                
                <div className="bg-slate-950 p-2 border-t border-slate-700 flex justify-between items-center text-[10px] shrink-0">
                    <div className="flex items-center gap-4">
                        <span className="text-yellow-500 font-mono font-bold text-sm">Gold: {stats.currency}</span>
                        {onSort && (
                            <button onClick={onSort} className="px-2 py-1 bg-slate-800 border border-slate-600 rounded hover:bg-slate-700 text-xs text-white">
                                ⟳ Sort
                            </button>
                        )}
                    </div>
                    <span className="text-slate-500">Right-Click for Actions</span>
                </div>
            </DraggableWindow>

            {contextMenu && (
                <div 
                    className="fixed bg-slate-900 border border-slate-600 rounded-md shadow-2xl z-[60] flex flex-col w-32 py-1 overflow-hidden"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                    onClick={(e) => e.stopPropagation()} 
                >
                    <div className="px-3 py-1 bg-slate-800 border-b border-slate-700 text-[10px] font-bold text-slate-400 uppercase truncate">
                        {contextMenu.item.name}
                    </div>
                    
                    {isShopOpen && (
                        <button className="px-3 py-2 text-left text-xs text-yellow-400 hover:bg-slate-700 font-bold" onClick={() => { onUse(contextMenu.item); setContextMenu(null); }}>
                            Sell ({getSellPrice(contextMenu.item)} G)
                        </button>
                    )}
                    
                    {!isShopOpen && contextMenu.item.category === ItemCategory.EQUIPMENT && (
                        <>
                            <button className="px-3 py-2 text-left text-xs text-green-400 hover:bg-slate-700 font-bold" onClick={() => { onEquip && onEquip(contextMenu.item); setContextMenu(null); }}>
                                Equip
                            </button>
                            <button className="px-3 py-2 text-left text-xs text-yellow-500 hover:bg-slate-700 font-bold" onClick={handleScrapClick}>
                                Scrap
                            </button>
                        </>
                    )}
                    
                    {!isShopOpen && contextMenu.item.category !== ItemCategory.EQUIPMENT && contextMenu.item.category !== ItemCategory.MATERIAL && contextMenu.item.category !== ItemCategory.SOULSTONE && (
                        <button 
                            className={`px-3 py-2 text-left text-xs font-bold ${canUse(contextMenu.item) ? 'text-white hover:bg-slate-700' : 'text-slate-600 cursor-not-allowed'}`} 
                            onClick={() => { if(canUse(contextMenu.item)) { onUse(contextMenu.item); setContextMenu(null); } }}
                        >
                            Use
                        </button>
                    )}
                    
                    <div className="h-px bg-slate-700 my-1"></div>
                    <button className="px-3 py-2 text-left text-xs text-red-400 hover:bg-slate-700" onClick={() => { onDrop(contextMenu.item); setContextMenu(null); }}>
                        Drop
                    </button>
                </div>
            )}
            
            {scrapConfirm && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
                    <div className="bg-slate-900 border-2 border-yellow-600 rounded-xl p-6 max-w-sm w-full text-center shadow-2xl relative">
                        <h3 className="text-white font-bold text-lg mb-2 uppercase tracking-wide">Scrap Equipment?</h3>
                        <p className="text-slate-400 text-xs mb-4">This action cannot be undone.</p>
                        
                        <div className="bg-slate-800 p-4 rounded-lg border border-slate-700 mb-6 flex flex-col gap-4">
                            <div className="flex items-center gap-4 bg-black/30 p-2 rounded">
                                <ItemIcon item={scrapConfirm.item} size="w-10 h-10" />
                                <div className="text-left">
                                    <div className="text-slate-200 font-bold text-sm">{scrapConfirm.item.name}</div>
                                    <div className="text-[10px] text-slate-500">Lv.{scrapConfirm.item.upgradeLevel || 0}</div>
                                </div>
                            </div>
                            
                            <div className="flex items-center justify-center">
                                <span className="text-slate-500 text-xl">⬇</span>
                            </div>
                            
                            <div className="flex items-center justify-center gap-3">
                                {(() => {
                                    const mat = ItemManager.getItem(scrapConfirm.result.id);
                                    return mat ? (
                                        <>
                                            <div className="relative">
                                                <ItemIcon item={mat} size="w-10 h-10" />
                                                <div className="absolute -bottom-2 -right-2 bg-black text-white text-xs font-bold px-1.5 py-0.5 rounded border border-white/20">
                                                    x{scrapConfirm.result.amount}
                                                </div>
                                            </div>
                                            <span className="text-yellow-400 font-bold">{mat.name}</span>
                                        </>
                                    ) : null;
                                })()}
                            </div>
                        </div>
                        
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setScrapConfirm(null)}
                                className="flex-1 py-3 rounded border border-slate-600 text-slate-300 hover:bg-slate-800 text-xs font-bold uppercase transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={confirmScrap}
                                className="flex-1 py-3 rounded bg-yellow-600 hover:bg-yellow-500 text-white font-bold text-xs uppercase shadow-lg transition-colors"
                            >
                                Confirm Scrap
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {hoveredItem && !contextMenu && !scrapConfirm && !splitPopup && !showUnlockConfirm && <ItemTooltip item={hoveredItem.item} rect={hoveredItem.rect} />}
        </>
    );
};

export default Inventory;
