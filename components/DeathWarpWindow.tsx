
import React, { useMemo } from 'react';
import { ZoneManager } from '../game/systems/ZoneManager';

interface Props {
    deathLocation: { x: number, y: number, zone: number };
    onConfirm: () => void;
    onCancel: () => void;
}

const DeathWarpWindow: React.FC<Props> = ({ deathLocation, onConfirm, onCancel }) => {
    
    // Fetch zone details
    const targetConfig = useMemo(() => {
        return ZoneManager.getZoneConfig(deathLocation.zone);
    }, [deathLocation.zone]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-slate-900 border-2 border-red-500 rounded-xl p-6 max-w-sm w-full text-center shadow-2xl relative overflow-hidden">
                
                <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
                
                <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-widest flex items-center justify-center gap-2">
                    <span className="text-red-500 text-3xl">⚠</span> Death Warp
                </h2>
                <p className="text-[10px] text-red-400 font-bold uppercase tracking-wide mb-6">Emergency Teleport Protocol</p>
                
                <div className="bg-slate-950 p-4 rounded border border-slate-700 mb-6 text-sm text-slate-300 text-left space-y-3 relative overflow-hidden">
                    {/* Animated Warning Stripes Background */}
                    <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #ef4444, #ef4444 10px, transparent 10px, transparent 20px)' }}></div>

                    <div className="flex justify-between border-b border-slate-800 pb-2 relative z-10">
                        <span className="text-slate-500 font-bold uppercase text-xs">Destination Zone</span>
                        <span className="font-mono font-bold text-white">
                            {targetConfig ? targetConfig.name : `Zone ${deathLocation.zone}`}
                        </span>
                    </div>
                    
                    <div className="flex justify-between border-b border-slate-800 pb-2 relative z-10">
                        <span className="text-slate-500 font-bold uppercase text-xs">Coordinates</span>
                        <span className="font-mono font-bold text-teal-400">
                            X: {Math.round(deathLocation.x)} | Y: {Math.round(deathLocation.y)}
                        </span>
                    </div>
                    
                    <div className="bg-blue-900/20 border border-blue-500/30 p-2 rounded flex items-center gap-2 relative z-10">
                        <span className="text-xl">🛡</span>
                        <div>
                            <span className="text-blue-400 font-bold text-xs uppercase block">Safety System</span>
                            <span className="text-blue-200 text-[10px]">Grants 5s Invulnerability on arrival.</span>
                        </div>
                    </div>
                </div>
                
                <div className="flex gap-4">
                    <button onClick={onCancel} className="flex-1 py-3 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-bold text-slate-300 transition uppercase text-xs tracking-wider">
                        Cancel
                    </button>
                    <button 
                        onClick={onConfirm} 
                        className="flex-1 py-3 rounded font-bold text-white transition shadow-lg uppercase text-xs tracking-wider flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 shadow-red-900/50"
                    >
                        <span>WARP NOW</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeathWarpWindow;
