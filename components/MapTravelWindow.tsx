
import React, { useMemo } from 'react';
import { ZoneManager } from '../game/systems/ZoneManager';
import { ZOMBIE_DATA } from '../game/systems/ZombieManager';

interface Props {
    currentMapLevel: number;
    targetMapLevel: number;
    onConfirm: () => void;
    onCancel: () => void;
}

const MapTravelWindow: React.FC<Props> = ({ currentMapLevel, targetMapLevel, onConfirm, onCancel }) => {
    const isNext = targetMapLevel > currentMapLevel;
    
    // Fetch target zone details
    const targetConfig = useMemo(() => {
        return ZoneManager.getZoneConfig(targetMapLevel);
    }, [targetMapLevel]);

    const enemyTypes = targetConfig?.spawnWeights.map(w => w.variant) || [];
    const uniqueEnemies = Array.from(new Set(enemyTypes)).map((v: string) => {
        const dName = ZOMBIE_DATA[v as keyof typeof ZOMBIE_DATA]?.displayName;
        return dName || v.charAt(0).toUpperCase() + v.slice(1);
    }).join(', ');
    
    const bossName = targetConfig?.bossConfig?.variant 
        ? (ZOMBIE_DATA[targetConfig.bossConfig.variant]?.displayName || targetConfig.bossConfig.variant.toUpperCase())
        : null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className={`bg-slate-900 border-2 ${isNext ? 'border-teal-500' : 'border-blue-500'} rounded-xl p-6 max-w-sm w-full text-center shadow-2xl relative overflow-hidden`}>
                
                <h2 className={`text-2xl font-bold ${isNext ? 'text-teal-400' : 'text-blue-400'} mb-2 uppercase tracking-widest`}>
                    {isNext ? 'Advance Zone' : 'Retreat Zone'}
                </h2>
                
                <h3 className="text-xl font-mono text-white mb-6">
                    {targetConfig ? targetConfig.name : `Zone ${targetMapLevel}`}
                </h3>
                
                <div className="bg-slate-950 p-4 rounded border border-slate-700 mb-8 text-sm text-slate-300 text-left space-y-3">
                    {targetConfig && (
                        <>
                            <div className="flex justify-between border-b border-slate-800 pb-2">
                                <span className="text-slate-500 font-bold uppercase text-xs">Danger Level</span>
                                <span className={`font-mono font-bold ${targetConfig.dangerLevel > 0 ? 'text-red-400' : 'text-green-400'}`}>
                                    {targetConfig.dangerLevel}
                                </span>
                            </div>
                            
                            {targetConfig.maxZombies > 0 && (
                                <div>
                                    <span className="text-slate-500 font-bold uppercase text-xs block mb-1">Hostiles</span>
                                    <span className="text-slate-300 text-xs">{uniqueEnemies || "Unknown"}</span>
                                </div>
                            )}
                            
                            {bossName && (
                                <div className="bg-red-900/20 border border-red-900/50 p-2 rounded flex items-center gap-2">
                                    <span className="text-xl">☠</span>
                                    <div>
                                        <span className="text-red-500 font-bold text-xs uppercase block">Boss Detected</span>
                                        <span className="text-red-300 text-xs font-bold">{bossName}</span>
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    {!isNext && (
                        <p className="text-blue-400 italic text-xs mt-2">
                            Returning to a safer area.
                        </p>
                    )}
                </div>
                
                <div className="flex gap-4">
                    <button onClick={onCancel} className="flex-1 py-3 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-bold text-slate-300 transition uppercase text-xs tracking-wider">
                        Cancel
                    </button>
                    <button 
                        onClick={onConfirm} 
                        className={`flex-1 py-3 rounded font-bold text-white transition shadow-lg uppercase text-xs tracking-wider flex items-center justify-center gap-2 group
                        ${isNext ? 'bg-teal-600 hover:bg-teal-500 shadow-teal-900/50' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/50'}`}
                    >
                        {isNext ? 'Travel' : 'Return'} <span className={`group-hover:${isNext ? 'translate-x-1' : '-translate-x-1'} transition-transform`}>{isNext ? '→' : '←'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MapTravelWindow;
