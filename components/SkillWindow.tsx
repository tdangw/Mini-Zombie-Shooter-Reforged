
import React, { useState, useRef } from 'react';
import { SkillInfo, SkillType } from '../types';
import DraggableWindow from './DraggableWindow';

interface SkillWindowProps {
    skills: SkillInfo[];
    skillPoints?: number;
    gold?: number;
    onUpgrade?: (skillId: SkillType) => void;
    onReset?: () => void;
    onClose: () => void;
}

const SkillIcon: React.FC<{ 
    skill: SkillInfo; 
    canUpgrade: boolean;
    onUpgradeClick: () => void;
    onMouseEnter: (skill: SkillInfo, rect: DOMRect) => void;
    onMouseLeave: () => void;
}> = ({ skill, canUpgrade, onUpgradeClick, onMouseEnter, onMouseLeave }) => {
    
    const iconRef = useRef<HTMLDivElement>(null);
    const isLocked = skill.level === 0;

    const handleDragStart = (e: React.DragEvent) => {
        if (isLocked) {
            e.preventDefault();
            return;
        }
        e.dataTransfer.setData('text/plain', skill.id);
        e.dataTransfer.effectAllowed = 'copy';
        e.stopPropagation();
        onMouseLeave();
    };

    const handleMouseEnter = () => {
        if (iconRef.current) {
            onMouseEnter(skill, iconRef.current.getBoundingClientRect());
        }
    };

    let colorClass = "text-slate-200 border-slate-600 bg-slate-800";
    if (!isLocked) {
        if (skill.type === 'attack') colorClass = "text-amber-200 border-amber-700 bg-amber-900/40";
        else if (skill.type === 'support') colorClass = "text-sky-200 border-sky-700 bg-sky-900/40";
        else if (skill.type === 'summon') colorClass = "text-purple-200 border-purple-700 bg-purple-900/40";
        else if (skill.type === 'ultimate') colorClass = "text-rose-200 border-rose-700 bg-rose-900/40";
    } else {
        colorClass = "text-slate-500 border-slate-700 bg-slate-900 opacity-70 grayscale";
    }

    return (
        <div className="relative group flex flex-col items-center">
            <div 
                ref={iconRef}
                draggable={!isLocked}
                onDragStart={handleDragStart}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={onMouseLeave}
                className={`
                    w-16 h-16 rounded-xl border-2 flex flex-col items-center justify-center relative
                    transition-all shadow-lg select-none
                    ${!isLocked ? 'cursor-grab active:cursor-grabbing hover:brightness-125 hover:-translate-y-1' : 'cursor-not-allowed'}
                    ${colorClass}
                `}
            >
                <span className="text-[10px] font-bold uppercase text-center leading-none px-1 pointer-events-none">
                    {skill.name}
                </span>
                
                <div className={`absolute -top-2 -right-2 text-[9px] font-bold px-1.5 rounded-full border 
                    ${isLocked ? 'bg-slate-800 text-slate-500 border-slate-600' : 'bg-black text-white border-white/20'}`}>
                    Lv.{skill.level}
                </div>
            </div>

            {canUpgrade && (
                 <button 
                    onClick={(e) => { e.stopPropagation(); onUpgradeClick(); }}
                    className="mt-1 w-16 h-6 rounded bg-green-600 hover:bg-green-500 text-white font-bold flex items-center justify-center shadow-lg text-[10px] uppercase tracking-wider transition-colors border-t border-white/20"
                    title={isLocked ? "Unlock Skill" : "Upgrade Skill"}
                 >
                     ▲ UP
                 </button>
            )}
             {!canUpgrade && skill.level >= skill.maxLevel && (
                 <div className="mt-1 w-16 h-6 flex items-center justify-center text-[9px] text-yellow-500 font-bold uppercase opacity-50 select-none">Max</div>
            )}
             {!canUpgrade && skill.level < skill.maxLevel && (
                 <div className="mt-1 w-16 h-6"></div>
             )}
        </div>
    );
};

const SkillWindow: React.FC<SkillWindowProps> = ({ skills, skillPoints = 0, gold = 0, onUpgrade, onReset, onClose }) => {
    const [activeTab, setActiveTab] = useState<'attack' | 'support' | 'summon' | 'ultimate'>('attack');
    const [hoveredSkill, setHoveredSkill] = useState<SkillInfo | null>(null);
    const [tooltipPos, setTooltipPos] = useState<{ x: number, y: number } | null>(null);
    
    const [confirmSkill, setConfirmSkill] = useState<SkillInfo | null>(null);
    const [confirmReset, setConfirmReset] = useState(false);

    // Centering Logic
    const width = 540;
    const height = 500;
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);

    const filteredSkills = skills.filter(s => s.type === activeTab);
    
    // Calculate if reset is possible (are there any invested points?)
    let investedPoints = 0;
    skills.forEach(s => {
        if (s.id === SkillType.BEAM) investedPoints += Math.max(0, s.level - 1);
        else investedPoints += s.level;
    });
    const canReset = investedPoints > 0;

    const handleHoverSkill = (skill: SkillInfo, rect: DOMRect) => {
        setHoveredSkill(skill);
        setTooltipPos({ x: rect.right + 10, y: rect.top });
    };

    const handleUpgradeConfirm = () => {
        if (confirmSkill && onUpgrade) {
            onUpgrade(confirmSkill.id);
            setConfirmSkill(null);
        }
    };
    
    const handleResetConfirm = () => {
        if (onReset) {
            onReset();
            setConfirmReset(false);
        }
    };

    return (
        <>
            <DraggableWindow
                title="Skill Book"
                onClose={onClose}
                width={`${width}px`}
                height={`${height}px`}
                initialPos={{ x: initialX, y: initialY }}
            >
                <div className="bg-slate-900 px-4 py-2 flex items-center justify-between border-b border-slate-800">
                    <div className="flex gap-2">
                        <button 
                            onClick={() => setConfirmReset(true)}
                            disabled={!canReset || gold < 1000}
                            className={`text-[10px] border px-2 py-1 rounded transition-colors
                                ${canReset && gold >= 1000 
                                    ? 'bg-slate-800 border-slate-600 text-slate-400 hover:text-white hover:border-red-500 hover:bg-slate-700' 
                                    : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'}`}
                        >
                            ↺ Reset Skills
                        </button>
                    </div>
                    
                    <div className="flex gap-4">
                        {/* Gold display removed as requested */}
                        <div className="flex items-center gap-2 bg-slate-800 px-3 py-1 rounded-full border border-slate-700 shadow-inner">
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Skill Points</span>
                            <span className="font-mono text-yellow-400 font-black text-sm">{skillPoints}</span>
                        </div>
                    </div>
                </div>

                <div className="flex bg-slate-950 border-b border-slate-700 shrink-0">
                    {(['attack', 'support', 'summon', 'ultimate'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`
                                flex-1 py-3 text-[11px] font-bold uppercase tracking-wider transition-all
                                ${activeTab === tab 
                                    ? 'bg-slate-800 text-white border-b-2 border-teal-500 shadow-[inset_0_-10px_20px_rgba(0,0,0,0.2)]' 
                                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900'}
                            `}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                <div className="flex-1 p-6 bg-slate-900/50 overflow-y-auto relative">
                    <div className="grid grid-cols-4 gap-x-4 gap-y-6 justify-items-center">
                        {filteredSkills.map(skill => (
                            <SkillIcon 
                                key={skill.id} 
                                skill={skill} 
                                canUpgrade={skillPoints > 0 && skill.level < skill.maxLevel}
                                onUpgradeClick={() => setConfirmSkill(skill)}
                                onMouseEnter={handleHoverSkill}
                                onMouseLeave={() => setHoveredSkill(null)}
                            />
                        ))}
                    </div>
                    {filteredSkills.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-slate-600 italic gap-2">
                            <span>No skills unlocked in this category.</span>
                        </div>
                    )}
                    
                    {confirmSkill && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 backdrop-blur-[2px] animate-in fade-in duration-200">
                            <div className="bg-slate-900 border-2 border-slate-600 rounded-xl p-6 max-w-[280px] w-full text-center shadow-2xl scale-100 animate-in zoom-in-95">
                                <h3 className="text-white font-bold text-lg mb-2">
                                    {confirmSkill.level === 0 ? "Unlock Skill?" : "Upgrade Skill?"}
                                </h3>
                                <div className="bg-slate-800 p-3 rounded mb-4 border border-slate-700">
                                    <span className="text-teal-300 font-bold uppercase block mb-1">{confirmSkill.name}</span>
                                    <div className="text-slate-400 text-xs flex justify-center items-center gap-2">
                                        <span className="bg-slate-900 px-2 rounded">Lv.{confirmSkill.level}</span>
                                        <span className="text-slate-600">➜</span> 
                                        <span className="bg-slate-900 px-2 rounded text-white">Lv.{confirmSkill.level + 1}</span>
                                    </div>
                                </div>
                                <div className="text-xs text-yellow-500 mb-4 font-bold">Cost: 1 Skill Point</div>
                                <div className="flex gap-3">
                                    <button 
                                        onClick={() => setConfirmSkill(null)}
                                        className="flex-1 py-2 rounded border border-slate-600 text-slate-300 hover:bg-slate-800 transition text-xs uppercase font-bold"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleUpgradeConfirm}
                                        className="flex-1 py-2 rounded bg-green-600 text-white font-bold hover:bg-green-500 shadow-lg transition text-xs uppercase"
                                    >
                                        Confirm
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {confirmReset && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 backdrop-blur-[2px] animate-in fade-in duration-200">
                            <div className="bg-slate-900 border-2 border-red-900 rounded-xl p-6 max-w-[280px] w-full text-center shadow-2xl scale-100 animate-in zoom-in-95">
                                <h3 className="text-red-400 font-bold text-lg mb-2">Reset All Skills?</h3>
                                <p className="text-slate-400 text-xs mb-4">
                                    All points will be refunded. Hotbar slots may be cleared.
                                </p>
                                <div className="text-xs text-yellow-500 mb-4 font-bold border border-yellow-500/30 bg-yellow-500/10 p-2 rounded">
                                    Cost: 1000 Gold
                                    {gold < 1000 && <span className="block text-red-500 mt-1">(Not enough gold)</span>}
                                </div>
                                <div className="flex gap-3">
                                    <button 
                                        onClick={() => setConfirmReset(false)}
                                        className="flex-1 py-2 rounded border border-slate-600 text-slate-300 hover:bg-slate-800 transition text-xs uppercase font-bold"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleResetConfirm}
                                        disabled={gold < 1000}
                                        className={`flex-1 py-2 rounded font-bold transition text-xs uppercase shadow-lg
                                            ${gold >= 1000 ? 'bg-red-600 text-white hover:bg-red-500' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}
                                        `}
                                    >
                                        Reset
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-slate-950 p-2 border-t border-slate-700 text-center shrink-0">
                    <p className="text-[10px] text-slate-400">
                        Drag unlocked icons to the <span className="text-teal-400 font-bold">Left Hotbar</span> to equip.
                    </p>
                </div>
            </DraggableWindow>

            {hoveredSkill && tooltipPos && !confirmSkill && !confirmReset && (
                <div 
                    style={{ left: tooltipPos.x, top: tooltipPos.y }}
                    className="fixed z-50 w-52 bg-slate-950 border border-slate-500 p-3 rounded-lg text-left shadow-2xl pointer-events-none"
                >
                    <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-white text-sm">{hoveredSkill.name}</span>
                        <span className="text-[9px] uppercase bg-slate-800 text-slate-400 px-1 rounded">{hoveredSkill.type}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 leading-tight mb-2">{hoveredSkill.description}</div>
                    
                    {hoveredSkill.level > 0 ? (
                        <div className="text-[10px] text-green-400 mb-2 font-bold">
                            Level {hoveredSkill.level} (Power: {Math.round((1 + (hoveredSkill.level - 1) * 0.2) * 100)}%)
                        </div>
                    ) : (
                        <div className="text-[10px] text-red-400 mb-2 font-bold italic">
                            LOCKED - Upgrade to Unlock
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-1 text-[10px] font-mono border-t border-slate-800 pt-2">
                        {hoveredSkill.zpCost && hoveredSkill.zpCost > 0 ? (
                            <span className="text-purple-400">ZP: {hoveredSkill.zpCost}</span>
                        ) : (
                            <span className="text-blue-400">MP: {hoveredSkill.manaCost}</span>
                        )}
                        
                        <span className="text-teal-400 text-right">CD: {hoveredSkill.cooldown}s</span>
                        
                        {hoveredSkill.baseDamage && (
                            <span className="text-red-400">
                                Dmg: {Math.round(hoveredSkill.baseDamage * (1 + (Math.max(1, hoveredSkill.level) - 1) * 0.2))}
                            </span>
                        )}
                        
                        {hoveredSkill.targetType && (
                             <span className="text-slate-400 text-right col-span-2 mt-1 border-t border-slate-800 pt-1">Target: {hoveredSkill.targetType}</span>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default SkillWindow;
