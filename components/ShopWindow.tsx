
import React, { useState, useMemo } from 'react';
import { ItemData, GameStats, BuybackEntry, ItemRarity, ItemCategory } from '../types';
import { ItemManager } from '../game/systems/ItemManager';
import DraggableWindow from './DraggableWindow';
import ItemIcon from './ItemIcon';
import ItemTooltip from './ItemTooltip';

interface Props {
    stats: GameStats;
    onBuy: (item: ItemData, qty: number) => boolean;
    onSell: (item: ItemData, qty: number) => boolean;
    onBuyBack: (index: number) => boolean;
    onClose: () => void;
}

const ShopGridSlot: React.FC<{
    item: ItemData;
    count?: number;
    price: number;
    currency: number;
    isBuyback?: boolean;
    onClick: () => void;
    onMouseEnter: (rect: DOMRect) => void;
    onMouseLeave: () => void;
}> = ({ item, count, price, currency, isBuyback, onClick, onMouseEnter, onMouseLeave }) => {
    const canAfford = currency >= price;
    const rarityColor = ItemManager.getRarityColor(item.rarity || ItemRarity.COMMON);

    return (
        <div className="flex flex-col gap-1 group">
            <div 
                className={`
                    relative w-full aspect-square bg-slate-800 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all
                    hover:bg-slate-700 hover:scale-[1.02] shadow-sm overflow-hidden
                `}
                style={{ borderColor: canAfford ? '#334155' : '#451a03' }} 
                onClick={onClick}
                onMouseEnter={(e) => onMouseEnter(e.currentTarget.getBoundingClientRect())}
                onMouseLeave={onMouseLeave}
            >
                <div className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-20 transition-opacity pointer-events-none" style={{ backgroundColor: rarityColor }}></div>
                <div className="flex flex-col items-center justify-center h-full w-full p-1 gap-1">
                    <div className="mt-1">
                        <ItemIcon item={item} size="w-8 h-8" />
                    </div>
                    <span className="text-[8px] text-center leading-none text-slate-300 font-bold line-clamp-2 w-full px-0.5">
                        {item.name}
                    </span>
                </div>
                {count !== undefined && count > 1 && (
                    <div className="absolute top-1 right-1 bg-black/80 text-white text-[8px] font-mono px-1 rounded border border-white/10 leading-none">
                        x{count}
                    </div>
                )}
                {isBuyback && (
                    <div className="absolute top-1 left-1 text-[7px] font-bold text-blue-400 uppercase bg-black/50 px-1 rounded">
                        BACK
                    </div>
                )}
            </div>

            <button 
                onClick={(e) => { e.stopPropagation(); onClick(); }}
                className={`
                    w-full py-1.5 rounded text-[10px] font-bold font-mono uppercase tracking-wide border flex items-center justify-center gap-1 transition-colors
                    ${canAfford 
                        ? 'bg-slate-900 border-slate-700 text-yellow-400 group-hover:bg-yellow-900/30 group-hover:border-yellow-700' 
                        : 'bg-red-900/20 border-red-900/50 text-red-400 cursor-not-allowed'}
                `}
            >
                <span>{price}</span>
                <span className="opacity-70">$</span>
            </button>
        </div>
    );
};

const ShopWindow: React.FC<Props> = ({ stats, onBuy, onSell, onBuyBack, onClose }) => {
    const [mode, setMode] = useState<'buy' | 'sell'>('buy');
    const [category, setCategory] = useState<'ALL' | 'GEAR' | 'RESOURCES' | 'SUPPLIES'>('ALL');
    const [buyPopup, setBuyPopup] = useState<{ item: ItemData, qty: number } | null>(null);
    const [sellPopup, setSellPopup] = useState<{ item: ItemData, qty: number, maxQty: number, unitPrice: number } | null>(null);
    const [buybackPopup, setBuybackPopup] = useState<{ entry: BuybackEntry, index: number } | null>(null);
    const [hoveredItem, setHoveredItem] = useState<{ item: ItemData, rect: DOMRect } | null>(null);
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    
    const shopItems = useMemo(() => {
        return ItemManager.getAllItems().filter(item => item.inShop).sort((a, b) => (a.price || 0) - (b.price || 0));
    }, []);

    const filteredItems = useMemo(() => {
        if (mode !== 'buy') return [];
        return shopItems.filter(item => {
            if (category === 'ALL') return true;
            if (category === 'GEAR') return item.category === ItemCategory.EQUIPMENT;
            if (category === 'RESOURCES') return item.category === ItemCategory.MATERIAL || item.category === ItemCategory.SOULSTONE;
            if (category === 'SUPPLIES') return item.category === ItemCategory.CONSUMABLE || item.category === ItemCategory.INSTANT;
            return true;
        });
    }, [shopItems, category, mode]);

    const width = 450; 
    const height = 600;
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);

    const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDraggingOver(true); };
    const handleDragLeave = () => { setIsDraggingOver(false); };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDraggingOver(false);
        try {
            const json = e.dataTransfer.getData('application/json');
            if (json) {
                const item = JSON.parse(json) as ItemData;
                setMode('sell');
                const sellPrice = ItemManager.getSellPrice(item);
                setSellPopup({ item, maxQty: 999, qty: 1, unitPrice: sellPrice });
            }
        } catch (err) {}
    };

    const renderBuyGrid = () => (
        <div className="grid grid-cols-4 gap-2 overflow-y-auto max-h-[480px] p-1 custom-scrollbar content-start">
            {filteredItems.map((item) => (
                <ShopGridSlot key={item.id} item={item} price={item.price || 0} currency={stats.currency} onClick={() => setBuyPopup({ item, qty: 1 })} onMouseEnter={(rect) => setHoveredItem({ item, rect })} onMouseLeave={() => setHoveredItem(null)} />
            ))}
            {filteredItems.length === 0 && <div className="col-span-4 text-center text-slate-500 text-xs py-10 italic">No items in this category.</div>}
        </div>
    );

    const renderSellGrid = () => {
        const hasItems = stats.buybackItems && stats.buybackItems.length > 0;
        return (
            <div className="h-full flex flex-col">
                {hasItems ? (
                    <div className="grid grid-cols-4 gap-2 overflow-y-auto max-h-[480px] p-1 custom-scrollbar content-start flex-1">
                        {stats.buybackItems.map((entry, idx) => (
                            <ShopGridSlot key={idx} item={entry.item} count={entry.count} price={Math.ceil(entry.price * 1.1)} currency={stats.currency} isBuyback={true} onClick={() => setBuybackPopup({ entry, index: idx })} onMouseEnter={(rect) => setHoveredItem({ item: entry.item, rect })} onMouseLeave={() => setHoveredItem(null)} />
                        ))}
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm text-center p-8 border-2 border-dashed border-slate-800 rounded-lg m-1">
                        <div className="text-4xl mb-4 opacity-20">🎒 ➔ 🛒</div>
                        <p className="font-bold mb-1">Backpack Empty (Buyback)</p>
                        <p className="text-xs text-slate-600">Drag items from your inventory here to sell.</p>
                    </div>
                )}
                <div className="text-[10px] text-center text-slate-500 pt-2 border-t border-slate-800 mt-2">Drag Items here to Sell • Click Items above to Reclaim</div>
            </div>
        );
    };

    return (
        <DraggableWindow title="Supply Depot" onClose={onClose} width={`${width}px`} height={`${height}px`} initialPos={{ x: initialX, y: initialY }}>
            <div className="flex bg-slate-950 border-b border-slate-700 shrink-0">
                <button onClick={() => setMode('buy')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${mode === 'buy' ? 'bg-teal-700 text-white shadow-inner' : 'bg-slate-900 text-slate-500 hover:text-white'}`}>Buy Supplies</button>
                <button onClick={() => setMode('sell')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${mode === 'sell' ? 'bg-blue-700 text-white shadow-inner' : 'bg-slate-900 text-slate-500 hover:text-white'}`}>Sell / Buyback</button>
            </div>
            {mode === 'buy' && (
                <div className="flex gap-1 p-2 bg-slate-900 border-b border-slate-800 shrink-0">
                    {['ALL', 'GEAR', 'RESOURCES', 'SUPPLIES'].map(cat => (
                        <button key={cat} onClick={() => setCategory(cat as any)} className={`flex-1 py-1.5 text-[9px] font-bold uppercase rounded transition-colors ${category === cat ? 'bg-slate-700 text-white shadow-inner border border-slate-500' : 'bg-slate-800 text-slate-500 border border-transparent hover:text-slate-300 hover:bg-slate-700/50'}`}>{cat}</button>
                    ))}
                </div>
            )}
            <div className={`p-4 bg-slate-900/90 flex-1 flex flex-col gap-2 relative transition-colors overflow-hidden ${isDraggingOver ? 'bg-blue-900/30 ring-2 ring-inset ring-blue-500' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
                {isDraggingOver && <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-20 pointer-events-none backdrop-blur-sm"><div className="bg-blue-600 px-8 py-4 rounded-xl shadow-2xl animate-bounce"><span className="text-xl font-black text-white uppercase tracking-widest">Release to Sell</span></div></div>}
                {mode === 'buy' ? renderBuyGrid() : renderSellGrid()}
                {buyPopup && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 animate-in fade-in duration-150">
                        <div className="bg-slate-900 border-2 border-teal-600 rounded-xl w-full max-w-xs shadow-2xl flex flex-col overflow-hidden">
                            <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center gap-4"><div className="w-14 h-14 bg-slate-900 rounded border border-slate-700 flex items-center justify-center shrink-0"><ItemIcon item={buyPopup.item} size="w-10 h-10" /></div><div><h3 className="text-teal-400 font-bold text-lg leading-none uppercase">{buyPopup.item.name}</h3><p className="text-[10px] text-slate-400 mt-1 italic leading-tight line-clamp-2">{buyPopup.item.description}</p></div></div>
                            <div className="p-6 bg-slate-900 flex flex-col gap-4"><div className="flex items-center justify-between bg-black/30 p-2 rounded border border-slate-800"><span className="text-xs text-slate-500 font-bold uppercase">Unit Price</span><span className="text-yellow-500 font-mono font-bold">{buyPopup.item.price} $</span></div>{(buyPopup.item.maxStack || 0) > 1 && ( <div className="flex items-center justify-center gap-3"><button className="w-10 h-10 bg-slate-800 rounded hover:bg-slate-700 text-white font-bold" onClick={() => setBuyPopup(p => p ? {...p, qty: Math.max(1, p.qty - 1)} : null)}>-</button><input className="w-16 bg-black border border-slate-700 text-center text-white py-2 rounded font-mono" value={buyPopup.qty} onChange={(e) => { const val = parseInt(e.target.value) || 1; setBuyPopup(p => p ? {...p, qty: Math.min(buyPopup.item.maxStack || 99, Math.max(1, val))} : null); }} /><button className="w-10 h-10 bg-slate-800 rounded hover:bg-slate-700 text-white font-bold" onClick={() => setBuyPopup(p => p ? {...p, qty: Math.min(buyPopup.item.maxStack || 99, p.qty + 1)} : null)}>+</button></div>)}<div className="text-center pt-2 border-t border-slate-800"><div className="text-xs text-slate-400 uppercase mb-1">Total Cost</div><div className={`text-2xl font-black ${stats.currency >= (buyPopup.item.price || 0) * buyPopup.qty ? 'text-white' : 'text-red-500'}`}>{(buyPopup.item.price || 0) * buyPopup.qty} $</div></div></div>
                            <div className="flex"><button onClick={() => setBuyPopup(null)} className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-xs uppercase border-t border-r border-slate-700">Cancel</button><button onClick={() => { onBuy(buyPopup.item, buyPopup.qty); setBuyPopup(null); }} disabled={stats.currency < (buyPopup.item.price || 0) * buyPopup.qty} className={`flex-1 py-4 font-bold text-xs uppercase border-t border-slate-700 ${stats.currency >= (buyPopup.item.price || 0) * buyPopup.qty ? 'bg-teal-700 hover:bg-teal-600 text-white shadow-[inset_0_0_20px_rgba(0,0,0,0.2)]' : 'bg-slate-900 text-slate-600 cursor-not-allowed'}`}>Confirm Buy</button></div>
                        </div>
                    </div>
                )}
                {buybackPopup && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 animate-in fade-in duration-150">
                        <div className="bg-slate-900 border-2 border-blue-500 rounded-xl w-full max-w-xs shadow-2xl flex flex-col overflow-hidden">
                            <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center gap-4"><div className="w-14 h-14 bg-slate-900 rounded border border-slate-700 flex items-center justify-center shrink-0 relative"><ItemIcon item={buybackPopup.entry.item} size="w-10 h-10" /><div className="absolute bottom-0 right-0 bg-black/80 text-white text-[9px] px-1 rounded-tl">{buybackPopup.entry.count}</div></div><div><h3 className="text-blue-400 font-bold text-lg leading-none uppercase">{buybackPopup.entry.item.name}</h3><p className="text-[10px] text-red-400 font-bold uppercase">RECLAIM ITEM (+10% Fee)</p></div></div>
                            <div className="p-6 bg-slate-900 flex flex-col gap-4 text-center">
                                <p className="text-xs text-slate-400">Buy back this item <span className="font-bold text-slate-200">until 24:00 today.</span></p>
                                <div className="text-center pt-2"><div className="text-xs text-slate-400 uppercase mb-1">Reclaim Cost</div><div className={`text-2xl font-black ${stats.currency >= Math.ceil(buybackPopup.entry.price * 1.1) ? 'text-white' : 'text-red-500'}`}>{Math.ceil(buybackPopup.entry.price * 1.1)} $</div></div>
                            </div>
                            <div className="flex"><button onClick={() => setBuybackPopup(null)} className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-xs uppercase border-t border-r border-slate-700">Cancel</button><button onClick={() => { onBuyBack(buybackPopup.index); setBuybackPopup(null); }} disabled={stats.currency < Math.ceil(buybackPopup.entry.price * 1.1)} className={`flex-1 py-4 font-bold text-xs uppercase border-t border-slate-700 ${stats.currency >= Math.ceil(buybackPopup.entry.price * 1.1) ? 'bg-blue-700 hover:bg-blue-600 text-white' : 'bg-slate-900 text-slate-600 cursor-not-allowed'}`}>Reclaim</button></div>
                        </div>
                    </div>
                )}
                {sellPopup && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 animate-in fade-in duration-150">
                        <div className="bg-slate-900 border-2 border-orange-500 rounded-xl w-full max-w-xs shadow-2xl flex flex-col overflow-hidden">
                            <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center gap-4"><div className="w-14 h-14 bg-slate-900 rounded border border-slate-700 flex items-center justify-center shrink-0"><ItemIcon item={sellPopup.item} size="w-10 h-10" /></div><div><h3 className="text-orange-400 font-bold text-lg leading-none uppercase">{sellPopup.item.name}</h3><p className="text-[10px] text-slate-400 mt-1">Selling Item</p></div></div>
                            <div className="p-6 bg-slate-900 flex flex-col gap-4"><div className="flex items-center justify-center gap-3"><button className="w-10 h-10 bg-slate-800 rounded hover:bg-slate-700 text-white font-bold" onClick={() => setSellPopup(p => p ? {...p, qty: Math.max(1, p.qty - 1)} : null)}>-</button><input className="w-16 bg-black border border-slate-700 text-center text-white py-2 rounded font-mono" value={sellPopup.qty} onChange={(e) => { const val = parseInt(e.target.value) || 1; setSellPopup(p => p ? {...p, qty: Math.min(sellPopup.maxQty, Math.max(1, val))} : null); }} /><button className="w-10 h-10 bg-slate-800 rounded hover:bg-slate-700 text-white font-bold" onClick={() => setSellPopup(p => p ? {...p, qty: Math.min(sellPopup.maxQty, p.qty + 1)} : null)}>+</button></div><div className="text-center pt-2 border-t border-slate-800"><div className="text-xs text-slate-400 uppercase mb-1">Total Payout</div><div className="text-2xl font-black text-green-400">+{sellPopup.unitPrice * sellPopup.qty} $</div></div></div>
                            <div className="flex"><button onClick={() => setSellPopup(null)} className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-xs uppercase border-t border-r border-slate-700">Cancel</button><button onClick={() => { onSell(sellPopup.item, sellPopup.qty); setSellPopup(null); }} className="flex-1 py-4 bg-orange-700 hover:bg-orange-600 text-white font-bold text-xs uppercase border-t border-slate-700 shadow-[inset_0_0_20px_rgba(0,0,0,0.2)]">Confirm Sell</button></div>
                        </div>
                    </div>
                )}
            </div>
            {hoveredItem && !buyPopup && !sellPopup && !buybackPopup && <ItemTooltip item={hoveredItem.item} rect={hoveredItem.rect} />}
        </DraggableWindow>
    );
};

export default ShopWindow;
