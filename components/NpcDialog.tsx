
import React from 'react';
import { NPC } from '../game/entities/NPC';

interface Props {
    npc?: NPC;
    onClose: () => void;
    onOpenShop: () => void;
    onSaveRespawn: () => void;
}

const NpcDialog: React.FC<Props> = ({ npc, onClose, onOpenShop, onSaveRespawn }) => {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-slate-900 border-2 border-teal-600 rounded-xl p-6 max-w-lg w-full shadow-2xl relative overflow-hidden flex flex-col gap-6">
                
                {/* Header */}
                <div className="flex items-center gap-4 border-b border-slate-700 pb-4">
                    <div className="w-16 h-16 bg-slate-800 rounded-full border-2 border-teal-500 flex items-center justify-center shadow-lg">
                        <span className="text-2xl">🛡️</span>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-teal-400 uppercase tracking-widest">Base Guard</h2>
                        <p className="text-slate-400 text-sm">Security & Logistics Protocol</p>
                    </div>
                    <button onClick={onClose} className="ml-auto text-slate-500 hover:text-white font-bold text-xl">✕</button>
                </div>

                {/* Dialog Content */}
                <div className="bg-slate-950/50 p-4 rounded-lg border border-slate-800 text-slate-300 text-sm leading-relaxed">
                    <p>Status: All clear. Perimeter integrity at 100%. This zone is under my protection.</p>
                    <p className="mt-2 text-teal-400/80 font-mono text-xs">Ready to facilitate supply trades or checkpoint data synchronization.</p>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={onSaveRespawn}
                        className="py-4 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-white font-bold uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-95 shadow-lg flex flex-col items-center gap-1"
                    >
                        <span className="text-xl">💾</span>
                        <span>Sync Checkpoint</span>
                    </button>
                    
                    <button 
                        onClick={onOpenShop}
                        className="py-4 bg-teal-700 hover:bg-teal-600 border border-teal-500 rounded-lg text-white font-bold uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-95 shadow-lg flex flex-col items-center gap-1"
                    >
                        <span className="text-xl">🛒</span>
                        <span>Open Armory</span>
                    </button>
                </div>
                
                <div className="text-center">
                    <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-xs font-bold uppercase tracking-widest mt-2">
                        Back to Patrol
                    </button>
                </div>

            </div>
        </div>
    );
};

export default NpcDialog;
