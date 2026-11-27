
import React from 'react';
import { Quest } from '../game/systems/QuestSystem';
import DraggableWindow from './DraggableWindow';
import { IconEye } from './Icons';

interface Props {
    activeQuest: Quest | null;
    isTracking: boolean;
    onToggleTracking: () => void;
    onClose: () => void;
    // In a real app we'd pass all quests, here we'll just mock display active ones if multiple existed
    // For now we assume activeQuest is the main one, but let's imagine we can list more.
}

const QuestWindow: React.FC<Props> = ({ activeQuest, isTracking, onToggleTracking, onClose }) => {
    
    // Helper to render a quest card
    const renderQuest = (q: Quest) => (
        <div key={q.id} className="bg-slate-800 border border-slate-700 rounded-lg p-3 relative mb-2">
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{q.title}</span>
                    <span className="text-[10px] text-yellow-500">{'★'.repeat(q.difficulty)}</span>
                </div>
                {activeQuest && activeQuest.id === q.id && (
                    <button 
                        onClick={onToggleTracking}
                        className={`p-1 rounded transition-colors ${isTracking ? 'text-yellow-400 bg-yellow-900/30' : 'text-slate-600 hover:text-slate-400'}`}
                        title={isTracking ? "Hide from HUD" : "Show on HUD"}
                    >
                        <IconEye className="w-5 h-5" />
                    </button>
                )}
            </div>
            
            <p className="text-slate-400 text-xs italic mb-3">{q.description}</p>
            
            <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-300 font-mono">
                    <span>Progress</span>
                    <span>{q.currentAmount} / {q.targetAmount}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-yellow-500 transition-all duration-500" 
                        style={{ width: `${Math.min(100, (q.currentAmount / q.targetAmount) * 100)}%` }}
                    ></div>
                </div>
            </div>
            
            <div className="mt-3 pt-2 border-t border-slate-700/50 flex gap-2 text-[10px]">
                {q.reward.gold && <span className="text-yellow-500 font-bold">+{q.reward.gold} Gold</span>}
                {q.reward.exp && <span className="text-purple-400 font-bold">+{q.reward.exp} EXP</span>}
                {q.reward.zp && <span className="text-pink-400 font-bold">+{q.reward.zp} ZP</span>}
                {q.reward.item && <span className="text-teal-400 font-bold">+Item Reward</span>}
            </div>
        </div>
    );

    return (
        <DraggableWindow 
            title="Mission Log" 
            onClose={onClose} 
            width="400px"
            initialPos={{ x: 100, y: 100 }}
        >
            <div className="bg-slate-900 p-4 min-h-[400px] flex flex-col gap-4 overflow-y-auto">
                
                {/* Story Quests */}
                <div>
                    <h3 className="text-teal-400 text-xs font-bold uppercase tracking-widest border-b border-slate-700 pb-2 mb-2">
                        Story Missions
                    </h3>
                    {activeQuest && activeQuest.category === 'Story' ? renderQuest(activeQuest) : (
                        <div className="text-slate-500 text-xs italic text-center py-2">No active story missions.</div>
                    )}
                </div>

                {/* Daily/Side Quests (Mockup logic since we pass single quest prop currently) */}
                <div>
                    <h3 className="text-blue-400 text-xs font-bold uppercase tracking-widest border-b border-slate-700 pb-2 mb-2">
                        Side Operations
                    </h3>
                    {activeQuest && activeQuest.category !== 'Story' ? renderQuest(activeQuest) : (
                        <div className="text-slate-500 text-xs italic text-center py-2">No active side operations.</div>
                    )}
                </div>

                {/* Hint about completed */}
                <div className="mt-auto opacity-50 text-center border-t border-slate-800 pt-2">
                    <div className="text-[10px] text-slate-600 italic">
                        Completed missions are archived automatically.
                    </div>
                </div>

            </div>
        </DraggableWindow>
    );
};

export default QuestWindow;
