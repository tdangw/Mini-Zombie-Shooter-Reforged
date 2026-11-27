
import React from 'react';
import DraggableWindow from './DraggableWindow';

interface Props {
    expCost: number;
    currentExp: number;
    onRevive: () => void;
    onGiveUp: () => void;
}

const ReviveWindow: React.FC<Props> = ({ expCost, currentExp, onRevive, onGiveUp }) => {
    // Center logic
    const width = 400;
    const height = 400; // Đã tăng từ 320 lên 400
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);

    return (
        <DraggableWindow
            title="CRITICAL FAILURE"
            onClose={() => {}} // No closing without choice
            width={`${width}px`}
            height={`${height}px`}
            initialPos={{ x: initialX, y: initialY }}
            className="border-red-600 shadow-[0_0_50px_rgba(220,38,38,0.5)] z-[100]"
        >
            <div className="bg-slate-900 p-6 flex flex-col h-full items-center text-center">
                <h1 className="text-4xl font-black text-red-500 mb-2 drop-shadow-[0_0_10px_rgba(220,38,38,0.8)] tracking-tighter uppercase animate-pulse">
                    YOU DIED
                </h1>
                <p className="text-slate-400 text-sm mb-6">Vital signs flatlined. Emergency protocol active.</p>

                <div className="w-full bg-black/40 p-4 rounded-xl border border-red-900/30 mb-6">
                    <div className="text-sm text-white font-bold mb-3 uppercase tracking-widest border-b border-red-900/30 pb-2">
                        Resuscitation Cost
                    </div>
                    <div className="flex justify-between items-center text-xs mb-2 px-2">
                        <span className="text-slate-400">Current EXP:</span>
                        <span className="text-yellow-400 font-mono">{Math.floor(currentExp)}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs px-2">
                        <span className="text-red-400">Penalty (5%):</span>
                        <span className="text-red-500 font-mono font-bold">-{Math.floor(expCost)}</span>
                    </div>
                </div>

                <div className="w-full flex gap-3 mt-auto">
                    <button 
                        onClick={onGiveUp} 
                        className="flex-1 py-3 rounded border border-slate-700 font-bold text-slate-500 hover:text-white hover:bg-slate-800 transition uppercase text-xs tracking-wider"
                    >
                        Spectate
                    </button>
                    <button 
                        onClick={onRevive} 
                        className="flex-1 py-3 rounded bg-red-600 hover:bg-red-500 font-bold text-white transition shadow-lg shadow-red-900/50 uppercase text-xs tracking-wider flex items-center justify-center gap-2 group animate-pulse"
                    >
                        <span>Respawn</span>
                        <span className="text-[10px] bg-black/30 px-1 rounded opacity-80">Home</span>
                    </button>
                </div>
            </div>
        </DraggableWindow>
    );
};

export default ReviveWindow;
