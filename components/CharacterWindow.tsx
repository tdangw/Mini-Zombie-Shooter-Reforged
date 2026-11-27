
import React, { useState } from 'react';
import { GameStats } from '../types';
import DraggableWindow from './DraggableWindow';

interface CharacterWindowProps {
    stats: GameStats;
    onApplyStats?: (allocations: { hp: number, mp: number, atk: number, def: number }) => void;
    onResetStats?: () => void;
    onClose: () => void;
}

interface StatRowProps {
    label: string;
    currentValue: number | string;
    pendingValue: number;
    projectedValue: number | string;
    type: 'hp' | 'mp' | 'atk' | 'def';
    colorClass: string;
    unit?: string;
    canIncrease: boolean;
    canDecrease: boolean;
    onIncrease: (type: 'hp' | 'mp' | 'atk' | 'def') => void;
    onDecrease: (type: 'hp' | 'mp' | 'atk' | 'def') => void;
}

const StatRow: React.FC<StatRowProps> = ({ 
    label, 
    currentValue, 
    pendingValue, 
    projectedValue, 
    type, 
    colorClass,
    unit = "",
    canIncrease,
    canDecrease,
    onIncrease,
    onDecrease
}) => {
    return (
        <div className="flex flex-col bg-slate-800/50 p-2 rounded border border-slate-700 h-full justify-between">
            <div className="flex justify-between items-center mb-1">
                <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">{label}</span>
            </div>
            
            <div className={`font-mono font-bold text-lg ${colorClass} leading-none mb-2 flex items-center`}>
                <span>{currentValue} {unit}</span>
                {pendingValue > 0 && (
                    <span className="text-white text-xs ml-2 opacity-80 flex items-center">
                        <span>→</span> <span className="text-green-400 ml-1">{projectedValue}</span>
                        <span className="text-[10px] text-green-400 font-bold ml-2 bg-green-900/30 px-1 rounded border border-green-800">+{pendingValue}</span>
                    </span>
                )}
            </div>
            
            <div className="flex items-center gap-1 mt-auto">
                <button 
                    onClick={() => onDecrease(type)}
                    disabled={!canDecrease}
                    className={`flex-1 h-6 rounded font-bold text-xs shadow transition-colors flex items-center justify-center border-b-2
                        ${canDecrease 
                            ? 'bg-slate-700 text-slate-300 border-slate-900 hover:bg-slate-600' 
                            : 'bg-slate-800 text-slate-600 border-slate-800 cursor-not-allowed'}
                        `}
                >
                    -
                </button>
                <button 
                    onClick={() => onIncrease(type)}
                    disabled={!canIncrease}
                    className={`flex-1 h-6 rounded font-bold text-xs shadow transition-colors flex items-center justify-center border-b-2
                        ${canIncrease 
                            ? 'bg-slate-700 text-white border-slate-900 hover:bg-slate-600 hover:text-green-400' 
                            : 'bg-slate-800 text-slate-600 border-slate-800 cursor-not-allowed'}
                        `}
                >
                    +
                </button>
            </div>
        </div>
    );
};

const CharacterWindow: React.FC<CharacterWindowProps> = ({ stats, onApplyStats, onResetStats, onClose }) => {
    // Consistent size with Backpack/Equipment (450x600)
    const width = 450;
    const height = 600;
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);
    
    // Pending State
    const [pending, setPending] = useState({ hp: 0, mp: 0, atk: 0, def: 0 });
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    
    const availablePoints = stats.statPoints - (pending.hp + pending.mp + pending.atk + pending.def);
    
    const totalPointsPossible = 3 + (stats.level - 1) * 3;
    const investedPoints = totalPointsPossible - stats.statPoints;
    const canReset = investedPoints > 0;

    const handleIncrease = (type: 'hp' | 'mp' | 'atk' | 'def') => {
        if (availablePoints > 0) {
            setPending(prev => ({ ...prev, [type]: prev[type] + 1 }));
        }
    };

    const handleDecrease = (type: 'hp' | 'mp' | 'atk' | 'def') => {
        if (pending[type] > 0) {
            setPending(prev => ({ ...prev, [type]: prev[type] - 1 }));
        }
    };

    const handleUndo = () => {
        setPending({ hp: 0, mp: 0, atk: 0, def: 0 });
    };

    const handleApply = () => {
        if (onApplyStats) {
            onApplyStats(pending);
            setPending({ hp: 0, mp: 0, atk: 0, def: 0 });
        }
    };

    const handleReset = () => {
        if (onResetStats && canReset) {
            onResetStats();
            setShowResetConfirm(false);
        }
    };

    return (
        <DraggableWindow 
            title="Character Status" 
            onClose={onClose} 
            width={`${width}px`} 
            height={`${height}px`}
            initialPos={{ x: initialX, y: initialY }}
        >
            <div className="p-4 space-y-4 bg-slate-900/50 flex-1 flex flex-col relative overflow-y-auto">
                
                {/* Header: Level (Compact) & XP */}
                <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="flex flex-col items-center justify-center bg-slate-800 px-4 py-1 rounded border border-slate-700">
                        <span className="text-[9px] text-slate-500 font-bold uppercase">Level</span>
                        <span className="text-xl font-bold text-white leading-none">{stats.level}</span>
                    </div>
                    <div className="flex-1 flex flex-col gap-1">
                        <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                            <span>EXP</span>
                            <span>{stats.exp} / {stats.maxExp}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                            <div className="h-full bg-yellow-500" style={{ width: `${(stats.exp / stats.maxExp) * 100}%` }}></div>
                        </div>
                    </div>
                </div>
                
                {/* Stat Points Header */}
                <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                    <span className="text-slate-400 text-sm font-bold uppercase tracking-widest">Attributes</span>
                    <div className="flex items-center gap-2">
                        {onResetStats && (
                            <button 
                                onClick={() => setShowResetConfirm(true)}
                                disabled={!canReset || stats.currency < 1000}
                                title={!canReset ? "No points invested" : "Reset all stats for 1000 Gold"}
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase border rounded transition-colors
                                ${canReset && stats.currency >= 1000 
                                    ? 'bg-red-900/30 text-red-400 border-red-900 hover:bg-red-900/50 hover:text-white' 
                                    : 'bg-slate-800 text-slate-600 border-slate-800 cursor-not-allowed'}
                                `}
                            >
                                ↺ Reset Points
                            </button>
                        )}
                        <div className={`text-sm font-bold px-3 py-1 rounded border ${availablePoints > 0 ? 'bg-green-900/30 text-green-400 border-green-800' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>
                            Points: {availablePoints}
                        </div>
                    </div>
                </div>

                {/* Stats Grid - 2 Columns */}
                <div className="grid grid-cols-2 gap-3">
                    <StatRow 
                        label="Health" 
                        type="hp" 
                        currentValue={Math.round(stats.maxHp)} 
                        pendingValue={pending.hp} 
                        projectedValue={Math.round(stats.maxHp + pending.hp * 10)}
                        colorClass="text-green-500"
                        canIncrease={availablePoints > 0}
                        canDecrease={pending.hp > 0}
                        onIncrease={handleIncrease}
                        onDecrease={handleDecrease}
                    />
                    <StatRow 
                        label="Mana" 
                        type="mp" 
                        currentValue={Math.round(stats.maxMp)} 
                        pendingValue={pending.mp} 
                        projectedValue={Math.round(stats.maxMp + pending.mp * 5)}
                        colorClass="text-blue-500"
                        canIncrease={availablePoints > 0}
                        canDecrease={pending.mp > 0}
                        onIncrease={handleIncrease}
                        onDecrease={handleDecrease}
                    />
                    <StatRow 
                        label="Attack" 
                        type="atk" 
                        currentValue={stats.damage} 
                        pendingValue={pending.atk} 
                        projectedValue={stats.damage + pending.atk}
                        colorClass="text-red-500"
                        canIncrease={availablePoints > 0}
                        canDecrease={pending.atk > 0}
                        onIncrease={handleIncrease}
                        onDecrease={handleDecrease}
                    />
                    <StatRow 
                        label="Defense" 
                        type="def" 
                        currentValue={stats.defense} 
                        pendingValue={pending.def} 
                        projectedValue={stats.defense + pending.def}
                        colorClass="text-yellow-500"
                        canIncrease={availablePoints > 0}
                        canDecrease={pending.def > 0}
                        onIncrease={handleIncrease}
                        onDecrease={handleDecrease}
                    />
                </div>
                
                {/* Secondary Stats (Read Only) - 3 Rows now */}
                <div className="space-y-2 pt-2 border-t border-slate-700">
                     <div className="grid grid-cols-2 gap-3">
                         <div className="bg-slate-900/30 p-2 rounded flex justify-between items-center border border-slate-800">
                            <span className="text-[10px] text-slate-500 uppercase font-bold">Speed</span>
                            <span className="font-mono text-white font-bold">{Math.round(stats.speed)}</span>
                         </div>
                         <div className="bg-slate-900/30 p-2 rounded flex justify-between items-center border border-slate-800">
                            <span className="text-[10px] text-slate-500 uppercase font-bold">Crit Rate</span>
                            <span className="font-mono text-orange-400 font-bold">{Math.round(stats.critRate * 100)}%</span>
                         </div>
                     </div>
                     <div className="grid grid-cols-2 gap-3">
                         <div className="bg-slate-900/30 p-2 rounded flex justify-between items-center border border-slate-800">
                            <span className="text-[10px] text-slate-500 uppercase font-bold">Crit Dmg</span>
                            <span className="font-mono text-red-400 font-bold">{Math.round(stats.critDamage * 100)}%</span>
                         </div>
                         <div className="bg-slate-900/30 p-2 rounded flex justify-between items-center border border-slate-800">
                            <span className="text-[10px] text-slate-500 uppercase font-bold">Shoot</span>
                            <span className="font-mono text-teal-400 font-bold">{Math.round(stats.attackSpeed * 100)}%</span>
                         </div>
                     </div>
                     {/* New Stats Row */}
                     <div className="grid grid-cols-2 gap-3">
                         <div className="bg-slate-900/30 p-2 rounded flex justify-between items-center border border-slate-800">
                            <span className="text-[10px] text-slate-500 uppercase font-bold">Life Steal</span>
                            <span className="font-mono text-purple-400 font-bold">{Math.round((stats.lifeSteal || 0) * 100)}%</span>
                         </div>
                         <div className="bg-slate-900/30 p-2 rounded flex justify-between items-center border border-slate-800">
                            <span className="text-[10px] text-slate-500 uppercase font-bold">Armor Pen</span>
                            <span className="font-mono text-pink-400 font-bold">{Math.round((stats.armorPen || 0) * 100)}%</span>
                         </div>
                     </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex gap-3 mt-auto pt-2 border-t border-slate-700 sticky bottom-0 bg-slate-900/50 pb-2">
                    <button 
                        onClick={handleUndo}
                        disabled={pending.hp + pending.mp + pending.atk + pending.def === 0}
                        className={`flex-1 py-3 rounded text-xs font-bold uppercase tracking-wider transition-colors border
                            ${pending.hp + pending.mp + pending.atk + pending.def > 0
                                ? 'bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700' 
                                : 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'}
                        `}
                    >
                        Undo Pending
                    </button>
                    <button 
                        onClick={handleApply}
                        disabled={pending.hp + pending.mp + pending.atk + pending.def === 0}
                        className={`flex-1 py-3 rounded text-xs font-bold uppercase tracking-wider transition-colors border shadow-lg
                            ${pending.hp + pending.mp + pending.atk + pending.def > 0
                                ? 'bg-teal-600 text-white border-teal-500 hover:bg-teal-500 shadow-teal-900/20' 
                                : 'bg-slate-800 text-slate-600 border-slate-700 cursor-not-allowed'}
                        `}
                    >
                        Apply
                    </button>
                </div>

                {/* Reset Confirmation Modal */}
                {showResetConfirm && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 backdrop-blur-[2px] animate-in fade-in duration-200">
                        <div className="bg-slate-900 border-2 border-red-900 rounded-xl p-6 max-w-[280px] w-full text-center shadow-2xl scale-100 animate-in zoom-in-95">
                            <h3 className="text-red-400 font-bold text-lg mb-2">Reset Stats?</h3>
                            <p className="text-slate-400 text-xs mb-4">
                                All stats will revert to base values. Points will be refunded.
                            </p>
                            <div className="text-xs text-yellow-500 mb-4 font-bold border border-yellow-500/30 bg-yellow-500/10 p-2 rounded">
                                Cost: 1000 Gold
                                {stats.currency < 1000 && <span className="block text-red-500 mt-1">(Not enough gold)</span>}
                            </div>
                            <div className="flex gap-3">
                                <button 
                                    onClick={() => setShowResetConfirm(false)}
                                    className="flex-1 py-2 rounded border border-slate-600 text-slate-300 hover:bg-slate-800 transition text-xs uppercase font-bold"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleReset}
                                    disabled={stats.currency < 1000}
                                    className={`flex-1 py-2 rounded font-bold transition text-xs uppercase shadow-lg
                                        ${stats.currency >= 1000 ? 'bg-red-600 text-white hover:bg-red-500' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}
                                    `}
                                >
                                    Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </DraggableWindow>
    );
};

export default CharacterWindow;
