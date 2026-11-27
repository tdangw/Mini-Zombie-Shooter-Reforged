
import React, { useState } from 'react';
import { GameStats, SkillInfo, SkillType, InventorySlot } from '../types';
import { IconBackpack, IconBook, IconCharacter, IconArmor, IconMenu, IconMap, IconQuest, IconSkull } from './Icons';
import { Quest } from '../game/systems/QuestSystem';
import ItemIcon from './ItemIcon';

interface HUDProps {
  stats: GameStats;
  skills: SkillInfo[];
  hotbar: (SkillType | null)[];
  inventory?: InventorySlot[];
  quickSlots: (string | null)[];
  autoAim: boolean;
  activeQuest?: Quest | null;
  forecast?: string | null; // NEW
  isQuestTracked: boolean;
  onToggleAuto: () => void;
  onSkillDrop: (slotIndex: number, skillId: string) => void;
  onSkillClick: (skillId: SkillType) => void;
  onSkillRemove: (slotIndex: number) => void; 
  onQuickSlotDrop: (slotIndex: number, itemId: string) => void;
  onQuickSlotRemove: (slotIndex: number) => void;
  onQuickSlotClick: (slotIndex: number) => void;
  
  onToggleInventory: () => void;
  onToggleCharacter: () => void;
  onToggleSkills: () => void;
  onToggleEquipment: () => void;
  onToggleMenu: () => void;
  onToggleMap: () => void;
  onToggleQuests: () => void;
  onToggleBestiary: () => void; // New prop
}

const QuickItemSlot: React.FC<{
    slotIndex: number;
    itemId: string | null;
    inventory: InventorySlot[];
    onDrop: (idx: number, id: string) => void;
    onRemove: (idx: number) => void;
    onClick: (idx: number) => void;
}> = ({ slotIndex, itemId, inventory, onDrop, onRemove, onClick }) => {
    
    const invSlot = itemId ? inventory.find(s => s.item.id === itemId) : null;
    const count = invSlot ? invSlot.count : 0;
    const itemData = invSlot ? invSlot.item : null;
    
    const keyLabel = ['Q', 'E', 'R', 'F'][slotIndex];

    const handleDragOver = (e: React.DragEvent) => { 
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        
        let id = e.dataTransfer.getData('text/plain');
        if (!id) {
             try {
                const json = e.dataTransfer.getData('application/json');
                if (json) {
                    const obj = JSON.parse(json);
                    id = obj.id;
                }
             } catch(err) {
                 console.error("Drop failed parsing JSON", err);
             }
        }

        if (id) {
            onDrop(slotIndex, id);
        }
    };
    
    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        onRemove(slotIndex);
    };

    return (
        <div 
            className={`
                group relative w-12 h-12 flex items-center justify-center shrink-0 border border-slate-700 rounded-md
                ${itemData ? 'bg-slate-800 cursor-pointer hover:bg-slate-700' : 'bg-slate-900/80 border-dashed opacity-80'}
            `}
            onDragOver={handleDragOver} 
            onDrop={handleDrop} 
            onClick={() => itemData && onClick(slotIndex)}
            onContextMenu={handleContextMenu}
            title={itemData ? `${itemData.name} (Right-click to remove)` : "Drag consumable here"}
        >
            <span className="absolute top-0.5 left-1 text-[9px] font-bold text-white drop-shadow-md opacity-70 pointer-events-none">{keyLabel}</span>
            
            {itemData ? (
                <>
                    <div className="pointer-events-none mt-1">
                        <ItemIcon item={itemData} size="w-7 h-7" />
                    </div>

                    <div className="absolute bottom-0 right-0 text-[9px] font-mono text-white bg-black/60 px-1 leading-none pointer-events-none rounded-tl-md">
                        {count}
                    </div>
                </>
            ) : (
                <span className="text-[9px] text-slate-600 font-bold uppercase pointer-events-none">Empty</span>
            )}
        </div>
    );
};

const HotbarSlot: React.FC<{ 
    slotIndex: number, 
    skillId: SkillType | null, 
    allSkills: SkillInfo[], 
    currentMp: number,
    currentZp: number,
    onDrop: (idx: number, id: string) => void,
    onSkillClick: (id: SkillType) => void,
    onSkillRemove: (idx: number) => void
}> = ({ slotIndex, skillId, allSkills, currentMp, currentZp, onDrop, onSkillClick, onSkillRemove }) => {
    
    const skill = skillId ? allSkills.find(s => s.id === skillId) : null;
    const hotKey = (slotIndex + 1) % 10;

    const handleDragOver = (e: React.DragEvent) => { 
        e.preventDefault(); 
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const droppedSkillId = e.dataTransfer.getData('text/plain');
        if (droppedSkillId) {
            onDrop(slotIndex, droppedSkillId);
        }
    };
    
    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        onSkillRemove(slotIndex);
    };

    let bgClass = "bg-slate-900/90"; let borderClass = "border-slate-700"; let textClass = "text-slate-400";
    if (skill) {
        if (skill.type === 'attack') { bgClass = "bg-amber-950/80"; borderClass = "border-amber-700"; textClass = "text-amber-200"; }
        else if (skill.type === 'support') { bgClass = "bg-sky-950/80"; borderClass = "border-sky-700"; textClass = "text-sky-200"; }
        else if (skill.type === 'summon') { bgClass = "bg-purple-950/80"; borderClass = "border-purple-700"; textClass = "text-purple-200"; }
        else if (skill.type === 'ultimate') { bgClass = "bg-rose-950/80"; borderClass = "border-rose-700"; textClass = "text-rose-200"; }
    }

    const isZpSkill = skill?.zpCost && skill.zpCost > 0;
    const cost = isZpSkill ? skill.zpCost : skill?.manaCost;
    const hasResource = isZpSkill ? (currentZp >= (cost || 0)) : (currentMp >= (cost || 0));

    return (
        <div 
            className={`
                group relative w-12 h-12 flex items-center justify-center shrink-0 border rounded-md mb-[2px]
                ${bgClass} ${borderClass} transition-all
                ${!skill ? 'border-dashed opacity-80' : 'cursor-pointer hover:brightness-110'}
                ${skill && !hasResource ? 'grayscale opacity-70' : ''}
            `}
            onDragOver={handleDragOver} 
            onDrop={handleDrop} 
            onClick={() => skill && onSkillClick(skill.id)}
            onContextMenu={handleContextMenu}
            title={skill ? "Right-click to remove" : "Drag skill here"}
        >
            <span className="absolute top-0.5 left-1 text-[9px] font-bold text-white drop-shadow-md opacity-70 pointer-events-none">{hotKey}</span>
            {skill ? (
                <>
                    <span className={`text-[9px] font-bold uppercase text-center leading-tight px-0.5 select-none pointer-events-none ${textClass}`}>{skill.name}</span>
                    {skill.cooldownLeft > 0 && (
                      <div className="absolute inset-0 bg-black/70 flex items-center justify-center backdrop-blur-[1px] pointer-events-none rounded-md">
                        <span className="font-bold text-white text-xs">{Math.ceil(skill.cooldownLeft)}</span>
                      </div>
                    )}
                    <div className="absolute left-full top-0 ml-1 w-48 bg-slate-950 border border-slate-600 p-3 rounded-lg shadow-2xl z-50 hidden group-hover:block pointer-events-none">
                        <div className="flex justify-between items-start mb-1">
                             <span className={`font-bold text-sm ${textClass}`}>{skill.name}</span>
                             <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded uppercase">{skill.type}</span>
                        </div>
                        <div className="text-[11px] text-slate-300 leading-tight mb-2">{skill.description}</div>
                        <div className="flex justify-between text-[10px] font-mono border-t border-slate-800 pt-2">
                            {isZpSkill ? (
                                <span className="text-purple-400">ZP: {cost}</span>
                            ) : (
                                <span className="text-blue-400">MP: {cost}</span>
                            )}
                            <span className="text-teal-400">CD: {skill.cooldown}s</span>
                        </div>
                    </div>
                    <div className="absolute bottom-0 right-0 text-[8px] bg-black/50 px-1 text-white pointer-events-none rounded-tl">Lv.{skill.level}</div>
                </>
            ) : ( <span className="text-[9px] text-slate-600 font-bold uppercase pointer-events-none">Empty</span> )}
        </div>
    );
};

const StatusBar: React.FC<{ 
    label: string, 
    value: number, 
    max: number, 
    color: string, 
    height?: string 
}> = ({ label, value, max, color, height = "h-4" }) => {
    // Ensure we never have NaN/Negative breaking styles
    const safeMax = Math.max(1, max || 1);
    const safeValue = Math.max(0, value || 0);
    const percent = Math.min(100, (safeValue / safeMax) * 100);
    
    return (
        <div className="flex items-center gap-1">
            <span className="text-[9px] font-bold text-slate-400 w-6 text-right">{label}</span>
            <div className={`relative ${height} w-32 bg-slate-900/80 border border-slate-700 overflow-hidden rounded-md`}>
                <div 
                    className={`h-full w-0 ${color}`} 
                    style={{ width: `${percent}%` }}
                ></div>
                <div className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white drop-shadow-md tracking-wider">
                    {Math.floor(safeValue)} / {Math.floor(safeMax)}
                </div>
            </div>
        </div>
    );
};

const MenuIconButton: React.FC<{ icon: React.ReactNode, label: string, tooltip: string, onClick: () => void }> = ({ icon, label, tooltip, onClick }) => (
    <div className="relative group pointer-events-auto">
        <button 
            onClick={onClick}
            className="relative w-12 h-12 bg-[#262626] border-2 border-[#525252] hover:bg-[#404040] hover:border-white hover:text-white text-gray-400 flex items-center justify-center transition-all shadow-md active:scale-95 rounded-md"
        >
            <div className="w-6 h-6">{icon}</div>
            <span className="absolute top-0.5 left-1 text-[9px] font-bold text-gray-500 group-hover:text-white transition-colors">{label}</span>
        </button>
        <div className="absolute bottom-full right-0 mb-2 px-2 py-1 bg-black/90 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-lg border border-slate-700 z-50">
            {tooltip}
        </div>
    </div>
);

const HUD: React.FC<HUDProps> = ({ 
    stats, skills, hotbar, inventory = [], quickSlots, autoAim, activeQuest, forecast, isQuestTracked,
    onToggleAuto, onSkillDrop, onSkillClick, onSkillRemove, onQuickSlotDrop, onQuickSlotRemove, onQuickSlotClick,
    onToggleInventory, onToggleCharacter, onToggleSkills, onToggleEquipment, onToggleMenu, onToggleMap, onToggleQuests, onToggleBestiary
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [quickBarCollapsed, setQuickBarCollapsed] = useState(false);
  const [isMenuExpanded, setIsMenuExpanded] = useState(true);
  const [hoveredBuff, setHoveredBuff] = useState<{ name: string, desc: string, color: string, duration: number, rect: DOMRect } | null>(null);

  const arrowBtnStyle = "bg-[#262626] border border-[#525252] text-gray-400 hover:text-white hover:bg-[#404040] hover:border-[#737373] flex items-center justify-center text-xs font-bold transition-colors shadow-md pointer-events-auto rounded-md";
  
  const zoneLabel = stats.wave === 0 ? "HOME" : `ZONE ${stats.wave}`;

  // Difficulty Stars
  const stars = activeQuest ? "★".repeat(activeQuest.difficulty) : "";
  
  // Calculate dynamic top position for Map Info based on Minimap Height
  // Dịch chuyển lên cao hơn, sát với mép Mini Map bằng cách giảm giá trị cộng thêm
  const mapInfoTop = (stats.minimapHeight || 138) + 2;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
      
      {/* Top Left: Controls & Stats */}
      <div className="absolute top-0 left-0 flex pointer-events-auto items-start z-30 p-1">
        
        {/* Left Vertical Bar (Skills) */}
        <div className="flex flex-col">
            <button 
                onClick={onToggleAuto}
                className={`
                    w-12 h-12 border flex flex-col items-center justify-center transition-all backdrop-blur-sm group rounded-md mb-[2px] relative overflow-hidden
                    ${autoAim 
                        ? 'bg-teal-900/90 border-teal-600 text-teal-300' 
                        : 'bg-slate-900/90 border-slate-700 text-slate-500 hover:text-slate-300'}
                `}
                title="Toggle Auto Aim & Shoot (Costs 5MP every 10s)"
            >
                {autoAim && (
                   <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-50" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="46" fill="none" stroke="#2dd4bf" strokeWidth="6" strokeDasharray="289" strokeDashoffset={289 * (1 - (stats.autoTimer || 0))} transform="rotate(-90 50 50)" />
                   </svg>
                )}

                <div className={`w-2.5 h-2.5 rounded-full mb-0.5 z-10 ${autoAim ? 'bg-teal-400 animate-pulse' : 'bg-slate-600'}`}></div>
                <span className="text-[8px] font-bold uppercase z-10">Auto</span>
            </button>
            
            <div className="flex flex-col">
                {!isCollapsed && hotbar.map((skillId, idx) => (
                    <HotbarSlot 
                        key={idx} 
                        slotIndex={idx} 
                        skillId={skillId} 
                        allSkills={skills} 
                        currentMp={stats.mp} 
                        currentZp={stats.zp}
                        onDrop={onSkillDrop} 
                        onSkillClick={onSkillClick}
                        onSkillRemove={onSkillRemove} 
                    />
                ))}
                {isCollapsed && (
                    <HotbarSlot 
                        slotIndex={0} 
                        skillId={hotbar[0]} 
                        allSkills={skills} 
                        currentMp={stats.mp} 
                        currentZp={stats.zp}
                        onDrop={onSkillDrop} 
                        onSkillClick={onSkillClick}
                        onSkillRemove={onSkillRemove} 
                    />
                )}
            </div>
            
            <button onClick={() => setIsCollapsed(!isCollapsed)} className={`w-12 h-6 ${arrowBtnStyle}`}>
                {isCollapsed ? "▼" : "▲"}
            </button>
        </div>

        {/* Right Section: Stats & Quick Items */}
        <div className="flex flex-col ml-[2px]">
             
             {/* Row 1: Status Bars + Quick Items */}
             <div className="flex items-start">
                 
                 {/* Status Bars */}
                 <div className="flex flex-col gap-[2px] p-1 relative top-[-4px]">
                    <StatusBar label="HP" value={stats.hp} max={stats.maxHp} color="bg-red-600" />
                    <StatusBar label="MP" value={stats.mp} max={stats.maxMp} color="bg-blue-600" />
                    <StatusBar label="ZP" value={stats.zp} max={stats.maxZp} color="bg-purple-600" />
                    <StatusBar label="EXP" value={stats.exp} max={stats.maxExp} color="bg-yellow-500" />
                 </div>

                 {/* Quick Item Bar + Level Display */}
                 <div className="flex flex-col">
                     <div className="flex items-start">
                         <div className="flex gap-[1px]">
                             {quickSlots.map((itemId, idx) => {
                                 if (quickBarCollapsed && idx > 0) return null;
                                 return (
                                     <QuickItemSlot
                                         key={idx}
                                         slotIndex={idx}
                                         itemId={itemId}
                                         inventory={inventory}
                                         onDrop={onQuickSlotDrop}
                                         onRemove={onQuickSlotRemove}
                                         onClick={onQuickSlotClick}
                                     />
                                 );
                             })}
                         </div>

                         <button 
                            onClick={() => setQuickBarCollapsed(!quickBarCollapsed)} 
                            className={`w-6 h-12 ml-[2px] ${arrowBtnStyle}`}
                            title={quickBarCollapsed ? "Expand" : "Collapse"}
                         >
                             {quickBarCollapsed ? "▶" : "◀"}
                         </button>
                     </div>
                     
                     <div className="mt-[2px] ml-[2px] flex items-center justify-start bg-slate-900/90 border border-slate-700 rounded-md px-2 py-0.5 w-24 h-4 shrink-0">
                         <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Level {stats.level}</span>
                     </div>
                 </div>
             </div>

            {stats.activeBuffs && stats.activeBuffs.length > 0 && (
                <div className="flex flex-row gap-1 mt-1 pl-1">
                    {stats.activeBuffs.map((buff, idx) => (
                        <div 
                            key={idx} 
                            className="group relative w-10 h-10 bg-slate-900/80 border rounded-md flex flex-col items-center justify-center shadow transition-transform hover:scale-105 cursor-help"
                            style={{ borderColor: buff.color }}
                            onMouseEnter={(e) => setHoveredBuff({ 
                                name: buff.name, 
                                desc: buff.description, 
                                color: buff.color, 
                                duration: buff.duration,
                                rect: e.currentTarget.getBoundingClientRect()
                            })}
                            onMouseLeave={() => setHoveredBuff(null)}
                        >
                            <span className="text-[8px] font-bold text-white uppercase text-center leading-none truncate w-full px-0.5 pointer-events-none">{buff.name}</span>
                            <span className="text-[9px] font-mono text-slate-300 pointer-events-none">{Math.ceil(buff.duration)}s</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>
      
      {/* Top Center: Quest Objective (Only if tracked) */}
      {activeQuest && isQuestTracked && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 mt-2 z-20 pointer-events-none">
              <div className="bg-slate-950/80 border border-yellow-600/50 backdrop-blur-sm px-4 py-2 rounded-lg shadow-lg flex flex-col items-center">
                  <div className="text-white font-bold text-sm text-center flex items-center justify-center gap-2">
                      <span className="text-yellow-500 text-xs tracking-widest">{stars}</span>
                      <span>{activeQuest.title}</span>
                  </div>
                  <div className="text-slate-400 text-xs text-center mb-1">{activeQuest.description}</div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                      <div className="h-full bg-yellow-500 transition-all duration-500" style={{ width: `${Math.min(100, (activeQuest.currentAmount / activeQuest.targetAmount) * 100)}%` }}></div>
                  </div>
                  <div className="text-[9px] text-slate-500 mt-1 font-mono">
                      {activeQuest.currentAmount} / {activeQuest.targetAmount}
                  </div>
              </div>
          </div>
      )}

      {/* Top Right: Map Info & Weather Alert - Position Dynamic based on Minimap height */}
      <div 
        className="absolute right-0 z-20 pointer-events-none text-right pr-1 flex flex-col items-end gap-1 transition-all duration-300"
        style={{ top: `${mapInfoTop}px` }}
      >
          {forecast && (
              <div className="animate-pulse bg-red-900/80 border border-red-500 text-red-200 text-[10px] font-bold px-2 py-1 rounded uppercase shadow-lg">
                  {forecast}
              </div>
          )}
          <div className="text-xl font-black text-white drop-shadow-md tracking-tighter italic opacity-90">
              {zoneLabel}
          </div>
          {stats.wave > 0 && (
            <div className="text-[9px] font-bold text-teal-400 uppercase tracking-[0.2em] bg-black/60 px-2 py-0.5 rounded inline-block border border-teal-900/50">
                DANGER LEVEL {stats.wave}
            </div>
          )}
      </div>

      {/* Bottom Left: Chat Log */}
      <div className={`absolute bottom-0 left-0 w-80 pointer-events-auto bg-slate-950/80 border-t border-r border-slate-700 rounded-tr-lg flex flex-col overflow-hidden transition-all duration-300 ${showChat ? 'h-32' : 'h-6'}`}>
          {showChat && (
            <div className="flex-1 p-2 text-[10px] font-mono text-slate-400 overflow-y-auto flex flex-col gap-1 scrollbar-thin scrollbar-thumb-slate-700">
                <span className="text-yellow-400">[System]: Welcome to Zombie Shooter Reforged!</span>
                <span className="text-teal-400">[Guide]: Press 'K' to open Skills. Drag unlocked to Hotbar.</span>
                <span className="text-purple-400">[Guide]: Kill Zombies to gain ZP. Use ZP for Ultimate Skills!</span>
                <span className="text-slate-500">[Info]: Find portals at the map edge to travel.</span>
            </div>
          )}
           <div className="h-6 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between px-2 shrink-0">
              {showChat ? (
                  <input type="text" placeholder="Press Enter to chat..." className="bg-transparent text-[10px] text-white w-full outline-none placeholder:text-slate-600" />
              ) : (
                  <span className="text-[10px] font-bold text-slate-500 uppercase">System Log</span>
              )}
              <button onClick={() => setShowChat(!showChat)} className="text-slate-400 hover:text-white px-2 font-bold text-xs ml-2">
                  {showChat ? '▼' : '▲'}
              </button>
          </div>
      </div>

      {/* FPS Counter (Moved Above Menu) */}
      {stats.showFps && (
        <div className="absolute bottom-16 right-1 flex flex-col items-end gap-0.5 pointer-events-none z-40">
            <div className="bg-black/80 border border-slate-700 rounded px-2 py-1 flex flex-col items-end shadow-lg backdrop-blur-sm">
                <div className="flex items-center gap-3 text-[10px] font-mono">
                    <span className="text-slate-500 font-bold uppercase">FPS</span>
                    <span className={`${(stats.fps || 0) < 30 ? 'text-red-500' : 'text-green-400'} font-bold`}>{stats.fps}</span>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-mono">
                    <span className="text-slate-500 font-bold uppercase">Zombies</span>
                    <span className="text-red-400 font-bold">{stats.zombieCount}</span>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-mono">
                    <span className="text-slate-500 font-bold uppercase">Ents</span>
                    <span className="text-blue-400 font-bold">{stats.entityCount}</span>
                </div>
            </div>
        </div>
      )}

      {/* Bottom Right: Menu & Tools Toolbar */}
      <div className="absolute bottom-0 right-0 flex items-end gap-[1px] pointer-events-auto p-1">
        
        <button 
            onClick={() => setIsMenuExpanded(!isMenuExpanded)}
            className={`w-5 h-12 ${arrowBtnStyle}`}
            title={isMenuExpanded ? "Collapse" : "Expand"}
        >
            {isMenuExpanded ? "▶" : "◀"} 
        </button>

        {isMenuExpanded && (
            <>
                <MenuIconButton icon={<IconCharacter />} label="C" onClick={onToggleCharacter} tooltip="Character Info" />
                <MenuIconButton icon={<IconBackpack />} label="B" onClick={onToggleInventory} tooltip="Inventory" />
                <MenuIconButton icon={<IconArmor />} label="V" onClick={onToggleEquipment} tooltip="Equipment" />
                <MenuIconButton icon={<IconBook />} label="K" onClick={onToggleSkills} tooltip="Skills" />
                <MenuIconButton icon={<IconMap />} label="M" onClick={onToggleMap} tooltip="World Map" />
                <MenuIconButton icon={<IconQuest />} label="T" onClick={onToggleQuests} tooltip="Missions" />
                <MenuIconButton icon={<IconSkull />} label="H" onClick={onToggleBestiary} tooltip="Bestiary" />
            </>
        )}
        
        <button 
            onClick={onToggleMenu}
            className="h-12 px-6 bg-[#262626] border-2 border-[#525252] hover:bg-[#404040] hover:border-[#737373] hover:text-white text-gray-300 font-bold uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2 group rounded-md ml-[1px]"
        >
            <IconMenu className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors" />
            Menu
        </button>
      </div>

      {/* Buff Tooltip Overlay - MOVED TO CONTEXTUAL POSITION (BELOW-RIGHT OF ICON) */}
      {hoveredBuff && (
          <div 
            className="fixed pointer-events-none z-[100] bg-slate-900/95 border-2 px-4 py-3 rounded-xl shadow-[0_0_20px_rgba(0,0,0,0.5)] animate-in slide-in-from-top-1 fade-in duration-150 min-w-[180px]"
            style={{ 
                left: `${hoveredBuff.rect.left + 10}px`,
                top: `${hoveredBuff.rect.bottom + 8}px`,
                borderColor: hoveredBuff.color 
            }}
          >
              <div className="text-[11px] font-black uppercase mb-1 tracking-wider" style={{ color: hoveredBuff.color }}>{hoveredBuff.name} Status</div>
              <div className="text-[10px] text-slate-300 leading-tight mb-2">{hoveredBuff.desc}</div>
              <div className="flex justify-between items-center border-t border-slate-800 pt-2">
                  <span className="text-9px] text-slate-500 font-bold uppercase">Time Remaining</span>
                  <span className="text-[10px] font-mono text-white bg-black/40 px-2 rounded">{Math.ceil(hoveredBuff.duration)}s</span>
              </div>
          </div>
      )}

    </div>
  );
};

export default HUD;
