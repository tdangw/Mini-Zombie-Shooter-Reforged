
import React, { useEffect, useRef, useState } from 'react';
import { Game } from './game/Game';
import { GameState, GameStats, SkillInfo, InventorySlot, SkillType, EquipmentSlot, VehicleType, ItemData, ItemCategory } from './types';
import HUD from './components/HUD';
import Menu from './components/Menu';
import Inventory from './components/Inventory';
import SkillWindow from './components/SkillWindow';
import CharacterWindow from './components/CharacterWindow';
import EquipmentWindow from './components/EquipmentWindow';
import MapTravelWindow from './components/MapTravelWindow';
import NpcDialog from './components/NpcDialog';
import ShopWindow from './components/ShopWindow';
import WorldMapWindow from './components/WorldMapWindow';
import QuestWindow from './components/QuestWindow';
import BestiaryWindow from './components/BestiaryWindow';
import DeathWarpWindow from './components/DeathWarpWindow';
import ReviveWindow from './components/ReviveWindow';
import ZombieInspector from './components/ZombieInspector';
import WorldTooltip from './components/WorldTooltip';
import { Quest } from './game/systems/QuestSystem';
import { CharacterSaveData } from './game/systems/SaveManager';
import { Zombie } from './game/entities/Zombie';
import { Decoration } from './game/entities/Decoration';
import { LootEntity } from './game/entities/LootEntity';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);

  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [isSpectating, setIsSpectating] = useState(false);
  const [showGameOverUI, setShowGameOverUI] = useState(false); 
  
  const [windows, setWindows] = useState({
      inventory: false,
      skills: false,
      character: false,
      equipment: false,
      map: false,
      menu: false,
      quests: false,
      bestiary: false
  });

  const [stats, setStats] = useState<GameStats>({ 
    name: "Hero", vehicleType: VehicleType.SPEEDSTER,
    score: 0, wave: 1, maxWaveReached: 1, hp: 60, maxHp: 60, mp: 30, maxMp: 30, zp: 0, maxZp: 10000, currency: 0, exp: 0, maxExp: 100, level: 1,
    damage: 0, defense: 0, speed: 0, critRate: 0, critDamage: 1.5, attackSpeed: 1.0, lifeSteal: 0, armorPen: 0, activeBuffs: [], skillPoints: 0, statPoints: 0, autoTimer: 0, unlockedPages: 1, craftingLuck: 0, upgradeLuck: 0, buybackItems: []
  });
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [isQuestTracked, setIsQuestTracked] = useState(true);
  const [forecast, setForecast] = useState<string | null>(null); 
  
  const [skills, setSkills] = useState<SkillInfo[]>([]);
  const [inventory, setInventory] = useState<InventorySlot[]>([]);
  const [equipment, setEquipment] = useState<EquipmentSlot[]>([]);
  const [hotbar, setHotbar] = useState<(SkillType|null)[]>([]);
  const [quickSlots, setQuickSlots] = useState<(string|null)[]>(new Array(4).fill(null));
  const [autoAim, setAutoAim] = useState(true);
  
  const [showTravelPopup, setShowTravelPopup] = useState(false);
  const [targetMapLevel, setTargetMapLevel] = useState(1);
  const [currentMapLevel, setCurrentMapLevel] = useState(1);
  
  const [isTeleporting, setIsTeleporting] = useState(false);
  const [deathWarpData, setDeathWarpData] = useState<{x: number, y: number, zone: number} | null>(null);
  const [inspectedEntity, setInspectedEntity] = useState<Zombie | Decoration | LootEntity | null>(null);
  
  // State quản lý Hover
  const [hoveredEntity, setHoveredEntity] = useState<Zombie | Decoration | LootEntity | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const game = new Game(
      canvasRef.current,
      (newStats, quest, forecastTxt) => {
          setStats(newStats);
          if (quest !== undefined) setActiveQuest(quest);
          if (forecastTxt !== undefined) setForecast(forecastTxt);
      }, 
      (newState) => {
          setGameState(newState);
          if (newState === GameState.PLAYING) {
              setIsSpectating(false); setShowGameOverUI(false);
          }
      },
      (targetLevel) => {
          setTargetMapLevel(targetLevel);
          setShowTravelPopup(true);
      },
      (entity) => {
          setInspectedEntity(entity);
      },
      (entity) => {
          // Callback nhận dữ liệu hover từ Game engine
          setHoveredEntity(entity);
      }
    );
    gameRef.current = game;
    setSkills(game.player.skills); setHotbar(game.player.hotbar);
    setQuickSlots(game.player.quickSlots); setEquipment(game.player.equipment);
    setAutoAim(game.autoAim);
    return () => { game.input.destroy(); };
  }, []);
  
  useEffect(() => {
      const interval = setInterval(() => { if (gameRef.current && gameState === GameState.PLAYING) gameRef.current.saveGame(); }, 30000); 
      const handleUnload = () => { if (gameRef.current && (gameState === GameState.PLAYING || gameState === GameState.PAUSED)) gameRef.current.saveGame(); };
      window.addEventListener('beforeunload', handleUnload);
      return () => { clearInterval(interval); window.removeEventListener('beforeunload', handleUnload); };
  }, [gameState]);

  useEffect(() => {
      if (gameState === GameState.GAME_OVER) {
          const timer = setTimeout(() => { setShowGameOverUI(true); }, 1000); 
          return () => clearTimeout(timer);
      } else setShowGameOverUI(false);
  }, [gameState]);

  useEffect(() => {
    const interval = setInterval(() => { if (gameRef.current && (gameState === GameState.PLAYING || gameState === GameState.GAME_OVER)) setSkills([...gameRef.current.player.skills]); }, 100);
    return () => clearInterval(interval);
  }, [gameState]);
  
  useEffect(() => {
      if(windows.inventory && gameRef.current) setInventory([...gameRef.current.player.inventory]);
      if(windows.equipment && gameRef.current) setEquipment([...gameRef.current.player.equipment]);
  }, [windows.inventory, windows.equipment]);

  const handleStartNew = (name: string, vehicle: VehicleType) => {
    gameRef.current?.startNewGame(name, vehicle);
    setCurrentMapLevel(1); refreshUiFromGame();
    setWindows({ inventory: false, skills: false, character: false, equipment: false, map: false, menu: false, quests: false, bestiary: false });
  };
  
  const handleLoadGame = (data: CharacterSaveData) => {
      gameRef.current?.loadGame(data);
      setCurrentMapLevel(data.position.mapLevel); refreshUiFromGame();
      setWindows({ inventory: false, skills: false, character: false, equipment: false, map: false, menu: false, quests: false, bestiary: false });
  };
  
  const handleForceSave = () => { if (gameRef.current && (gameState === GameState.PLAYING || gameState === GameState.PAUSED)) gameRef.current.saveGame(); };
  
  const refreshUiFromGame = () => {
      if (gameRef.current) {
        setInventory([...gameRef.current.player.inventory]);
        setEquipment([...gameRef.current.player.equipment]);
        setSkills([...gameRef.current.player.skills]);
        setHotbar([...gameRef.current.player.hotbar]);
        setQuickSlots([...gameRef.current.player.quickSlots]);
        setAutoAim(gameRef.current.autoAim);
      }
  };

  const handleResume = () => { if (gameRef.current) { gameRef.current.state = GameState.PLAYING; setGameState(GameState.PLAYING); } };
  const handleMenu = () => { 
      if (gameRef.current) { 
          gameRef.current.saveGame(); gameRef.current.state = GameState.MENU; setGameState(GameState.MENU); 
          setShowTravelPopup(false); setWindows({ inventory: false, skills: false, character: false, equipment: false, map: false, menu: false, quests: false, bestiary: false }); 
      } 
  };
  const handleToggleAuto = () => { if (gameRef.current) { gameRef.current.toggleAutoAim(); setAutoAim(gameRef.current.autoAim); } };
  const handleUseItem = (item: any) => {
      if(gameRef.current) {
          if (gameState === GameState.SHOP) { if (gameRef.current.sellItem(item, 1)) setInventory([...gameRef.current.player.inventory]); return; }
          if (item.id === 'device_warp') { setIsTeleporting(true); setWindows(prev => ({ ...prev, map: true, inventory: false })); return; }
          if (item.id === 'device_death_warp') { 
              const deathRecord = gameRef.current.stats.lastDeathPos; 
              if (deathRecord) { setDeathWarpData({ x: deathRecord.x, y: deathRecord.y, zone: deathRecord.mapLevel }); setWindows(prev => ({ ...prev, inventory: false })); } 
              else gameRef.current.showFloatingText("NO DEATH RECORD", gameRef.current.player.x, gameRef.current.player.y - 50, '#ef4444');
              return; 
          }
          if (item.id === 'device_npc_warp') { 
              gameRef.current.travelToMap(0); setCurrentMapLevel(0); 
              const guide = gameRef.current.entityManager.npcs.find(n => n.variant === 'guide'); 
              if (guide) { 
                  gameRef.current.player.x = guide.x + 60; gameRef.current.player.y = guide.y + 60; 
                  gameRef.current.spawnWarpEffect(gameRef.current.player.x, gameRef.current.player.y, gameRef.current.player);
              } 
              gameRef.current.player.consumeItem('device_npc_warp', 1); gameRef.current.player.shieldTime = 5.0; 
              gameRef.current.showFloatingText("WARP SHIELD", gameRef.current.player.x, gameRef.current.player.y - 60, '#38bdf8');
              setInventory([...gameRef.current.player.inventory]); setWindows(prev => ({ ...prev, inventory: false })); return; 
          }
          gameRef.current.useItem(item); 
          if (item.category === ItemCategory.INSTANT || item.category === ItemCategory.CONSUMABLE) { if(gameRef.current.player.checkCanUseItem(item)) gameRef.current.player.consumeItem(item.id, 1); }
          setInventory([...gameRef.current.player.inventory]); 
      }
  };
  const handleUnlockPage = () => { if (gameRef.current) gameRef.current.unlockInventoryPage(); };
  const handleEquipItem = (item: ItemData) => { if (gameRef.current) { gameRef.current.equipItem(item); setInventory([...gameRef.current.player.inventory]); setEquipment([...gameRef.current.player.equipment]); } };
  const handleUnequipItem = (slotId: string) => { if (gameRef.current) { gameRef.current.unequipItem(slotId); setInventory([...gameRef.current.player.inventory]); setEquipment([...gameRef.current.player.equipment]); } };
  const handleSortInventory = () => { if (gameRef.current) { gameRef.current.sortInventory(); setInventory([...gameRef.current.player.inventory]); } };
  const handleAutoEquip = () => { if (gameRef.current) { gameRef.current.autoEquip(); setInventory([...gameRef.current.player.inventory]); setEquipment([...gameRef.current.player.equipment]); } };
  const handleUnequipAll = () => { if (gameRef.current) { gameRef.current.unequipAll(); setInventory([...gameRef.current.player.inventory]); setEquipment([...gameRef.current.player.equipment]); } };
  const handleScrapItem = (item: ItemData, amount: number) => { if (gameRef.current) { gameRef.current.playerScrapItem(item, amount); setInventory([...gameRef.current.player.inventory]); } };
  const handleSplitItem = (fromIndex: number, amount: number) => { if (gameRef.current) { gameRef.current.playerSplitItem(fromIndex, amount); setInventory([...gameRef.current.player.inventory]); } }
  const handleMergeItem = (fromIndex: number, toIndex: number) => { if (gameRef.current) { gameRef.current.playerMergeItems(fromIndex, toIndex); setInventory([...gameRef.current.player.inventory]); } }
  const handleUpgradeItem = (slotId: string, matId: string, stabs: number, cats: number) => { if (gameRef.current) { const res = gameRef.current.upgradeEquipment(slotId, matId, stabs, cats); setEquipment([...gameRef.current.player.equipment]); setInventory([...gameRef.current.player.inventory]); return res; } return { success: false, msg: "Error" }; }
  const handleAwakenItem = (slotId: string) => { if (gameRef.current) { const res = gameRef.current.awakenEquipment(slotId); setEquipment([...gameRef.current.player.equipment]); setInventory([...gameRef.current.player.inventory]); return res; } return { success: false, msg: "Error" }; }
  const handleSocketItem = (slotId: string, gem: ItemData) => { if (gameRef.current) { const res = gameRef.current.socketItem(slotId, gem); setEquipment([...gameRef.current.player.equipment]); setInventory([...gameRef.current.player.inventory]); return res; } return { success: false, msg: "Error" }; }
  const handleUnsocketItem = (slotId: string, index: number) => { if (gameRef.current) { const res = gameRef.current.unsocketItem(slotId, index); setEquipment([...gameRef.current.player.equipment]); setInventory([...gameRef.current.player.inventory]); return res; } return { success: false, msg: "Error" }; }
  const handleCraftItem = (i1: string|null, i2: string|null, c1: string|null, c2: string|null) => { if (gameRef.current) { const res = gameRef.current.craftItem(i1, i2, c1, c2); setInventory([...gameRef.current.player.inventory]); return res; } return { success: false, msg: "Error" }; }
  const handleRepairItem = (slotId: string) => { if (gameRef.current) { const res = gameRef.current.repairEquipment(slotId); setEquipment([...gameRef.current.player.equipment]); return res; } return { success: false, msg: "Error" }; }
  const handleSkillClick = (id: SkillType) => { if(gameRef.current) gameRef.current.activateSkill(id); };
  const handleSkillDrop = (slotIndex: number, skillId: string) => { if (gameRef.current) { gameRef.current.player.assignSkillToSlot(slotIndex, skillId as SkillType); setHotbar([...gameRef.current.player.hotbar]); } };
  const handleSkillRemove = (slotIndex: number) => { if (gameRef.current) { gameRef.current.player.assignSkillToSlot(slotIndex, null); setHotbar([...gameRef.current.player.hotbar]); } };
  const handleSkillUpgrade = (skillId: SkillType) => { if (gameRef.current) { gameRef.current.upgradeSkill(skillId); setSkills([...gameRef.current.player.skills]); setStats({...gameRef.current.stats}); } };
  const handleApplyStatBatch = (allocations: { hp: number, mp: number, atk: number, def: number }) => { if (gameRef.current) gameRef.current.applyStatBatch(allocations); };
  const handleResetStats = () => { if (gameRef.current) gameRef.current.resetPlayerStats(); };
  const handleSkillReset = () => { if (gameRef.current) { if (gameRef.current.resetPlayerSkills()) { setSkills([...gameRef.current.player.skills]); setHotbar([...gameRef.current.player.hotbar]); setStats({...gameRef.current.stats}); } } };
  const handleQuickSlotDrop = (slotIndex: number, itemId: string) => { if (gameRef.current) { gameRef.current.player.assignItemToQuickSlot(slotIndex, itemId); setQuickSlots([...gameRef.current.player.quickSlots]); } };
  const handleQuickSlotRemove = (slotIndex: number) => { if (gameRef.current) { gameRef.current.player.assignItemToQuickSlot(slotIndex, null); setQuickSlots([...gameRef.current.player.quickSlots]); } };
  const handleQuickSlotUse = (slotIndex: number) => { if (gameRef.current) { const used = gameRef.current.activateQuickSlot(slotIndex); if (used) setInventory([...gameRef.current.player.inventory]); } };
  const handleTravelConfirm = () => { if (gameRef.current) { gameRef.current.travelToMap(targetMapLevel); setCurrentMapLevel(targetMapLevel); setShowTravelPopup(false); } };
  const handleTravelCancel = () => { if (gameRef.current) { gameRef.current.cancelTravel(); setShowTravelPopup(false); } };
  const handleWarpTravel = (zoneId: number) => { if (gameRef.current) { gameRef.current.travelToMap(zoneId); setCurrentMapLevel(zoneId); gameRef.current.player.shieldTime = 5.0; gameRef.current.showFloatingText("WARP SHIELD", gameRef.current.player.x, gameRef.current.player.y - 60, '#38bdf8'); gameRef.current.player.consumeItem('device_warp', 1); setInventory([...gameRef.current.player.inventory]); setIsTeleporting(false); setWindows(prev => ({ ...prev, map: false })); } }
  const handleConfirmDeathWarp = () => {
      if (!deathWarpData || !gameRef.current) return;
      gameRef.current.travelToMap(deathWarpData.zone); setCurrentMapLevel(deathWarpData.zone);
      gameRef.current.player.x = deathWarpData.x; gameRef.current.player.y = deathWarpData.y;
      gameRef.current.spawnWarpEffect(deathWarpData.x, deathWarpData.y, gameRef.current.player);
      gameRef.current.player.shieldTime = 5.0; gameRef.current.showFloatingText("WARPED TO DEATH SPOT", deathWarpData.x, deathWarpData.y - 50, '#ef4444');
      gameRef.current.player.consumeItem('device_death_warp', 1); setInventory([...gameRef.current.player.inventory]); setDeathWarpData(null);
  };
  const handleReviveConfirm = () => { if (gameRef.current) { gameRef.current.confirmRespawn(); setCurrentMapLevel(0); setIsSpectating(false); setShowGameOverUI(false); } }
  const handleSpectate = () => { if (gameRef.current) { gameRef.current.startSpectating(); setIsSpectating(true); setShowGameOverUI(true); } }
  const handleNpcClose = () => { if (gameRef.current) { gameRef.current.state = GameState.PLAYING; setGameState(GameState.PLAYING); } };
  const handleOpenShop = () => { if (gameRef.current) { gameRef.current.state = GameState.SHOP; setGameState(GameState.SHOP); } };
  const handleShopBuy = (item: ItemData, qty: number) => { if (gameRef.current) { const success = gameRef.current.buyItem(item, qty); if (success) setInventory([...gameRef.current.player.inventory]); return success; } return false; };
  const handleShopSell = (item: ItemData, qty: number) => { if (gameRef.current) { const success = gameRef.current.sellItem(item, qty); if (success) setInventory([...gameRef.current.player.inventory]); return success; } return false; };
  const handleShopBuyBack = (index: number) => { if (gameRef.current) { const success = gameRef.current.buyBackItem(index); if (success) setInventory([...gameRef.current.player.inventory]); return success; } return false; }
  const handleShopBuyback = (index: number) => { if (gameRef.current) { const success = gameRef.current.buyBackItem(index); if (success) setInventory([...gameRef.current.player.inventory]); return success; } return false; }
  const handleSaveRespawn = () => { if (gameRef.current) { gameRef.current.saveRespawnPoint(); handleNpcClose(); } };

  const toggleWindow = (name: keyof typeof windows) => {
      if (name === 'menu') { if (gameState === GameState.PAUSED) handleResume(); else { if (gameRef.current) gameRef.current.state = GameState.PAUSED; setGameState(GameState.PAUSED); } return; }
      if (name === 'map' && windows.map) setIsTeleporting(false);
      setWindows(prev => ({ ...prev, [name]: !prev[name] }));
  };
  const handleGlobalDragOver = (e: React.DragEvent) => { e.preventDefault(); };
  
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (gameState === GameState.PLAYING) {
          if (e.code === 'KeyQ') handleQuickSlotUse(0); if (e.code === 'KeyE') handleQuickSlotUse(1); if (e.code === 'KeyR') handleQuickSlotUse(2); if (e.code === 'KeyF') handleQuickSlotUse(3);
      }
      if (e.code === 'Escape') {
         if (gameState === GameState.GAME_OVER) { if (isSpectating) handleMenu(); return; }
         if (showTravelPopup) { handleTravelCancel(); return; }
         if (deathWarpData) { setDeathWarpData(null); return; }
         if (inspectedEntity) { setInspectedEntity(null); return; }
         if (gameState === GameState.NPC_DIALOG || gameState === GameState.SHOP) { handleNpcClose(); return; }
         const openWindows = Object.entries(windows).filter(([k, v]) => v && k !== 'menu');
         if (openWindows.length > 0) { const last = openWindows[openWindows.length-1][0] as keyof typeof windows; setWindows(prev => ({ ...prev, [last]: false })); if (last === 'map') setIsTeleporting(false); return; }
         if (gameState === GameState.PLAYING || gameState === GameState.PAUSED) toggleWindow('menu');
      }
      if (e.code === 'KeyB') toggleWindow('inventory'); if (e.code === 'KeyK') toggleWindow('skills'); if (e.code === 'KeyC') toggleWindow('character'); if (e.code === 'KeyV') toggleWindow('equipment'); if (e.code === 'KeyM') toggleWindow('map'); if (e.code === 'KeyT') toggleWindow('quests'); if (e.code === 'KeyH') toggleWindow('bestiary');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gameState, showTravelPopup, windows, deathWarpData, isSpectating, inspectedEntity]);

  return (
    <div id="game-container" className="relative w-screen h-screen bg-slate-950 overflow-hidden flex items-center justify-center" onDragOver={handleGlobalDragOver}>
      <div className="relative shadow-2xl shadow-black rounded-lg overflow-hidden border border-slate-800 pointer-events-none">
        <canvas ref={canvasRef} width={1280} height={720} className="block max-w-full max-h-screen pointer-events-auto" />
        
        {(gameState === GameState.PLAYING || gameState === GameState.PAUSED || gameState === GameState.SHOP || gameState === GameState.NPC_DIALOG || gameState === GameState.GAME_OVER) && (
          <div className="pointer-events-auto">
            <HUD stats={stats} skills={skills} hotbar={hotbar} inventory={inventory} quickSlots={quickSlots} autoAim={autoAim} activeQuest={activeQuest} forecast={forecast} isQuestTracked={isQuestTracked}
                onToggleAuto={handleToggleAuto} onSkillDrop={handleSkillDrop} onSkillClick={handleSkillClick} onSkillRemove={handleSkillRemove} onQuickSlotDrop={handleQuickSlotDrop} onQuickSlotRemove={handleQuickSlotRemove} onQuickSlotClick={handleQuickSlotUse}
                onToggleInventory={() => toggleWindow('inventory')} onToggleCharacter={() => toggleWindow('character')} onToggleSkills={() => toggleWindow('skills')} onToggleEquipment={() => toggleWindow('equipment')} onToggleMap={() => toggleWindow('map')} onToggleMenu={() => toggleWindow('menu')} onToggleQuests={() => toggleWindow('quests')} onToggleBestiary={() => toggleWindow('bestiary')} />
          </div>
        )}
        
        {/* Render World Tooltip Overlay */}
        {hoveredEntity && gameState === GameState.PLAYING && (
            <div className="pointer-events-none">
                <WorldTooltip entity={hoveredEntity} />
            </div>
        )}

        {windows.inventory && <div className="pointer-events-auto"><Inventory inventory={inventory} stats={stats} isShopOpen={gameState === GameState.SHOP} onUse={handleUseItem} onEquip={handleEquipItem} onUnlockPage={handleUnlockPage} onSort={handleSortInventory} onDrop={(item) => { }} onScrap={handleScrapItem} onSplit={handleSplitItem} onMerge={handleMergeItem} onClose={() => toggleWindow('inventory')} /></div>}
        {windows.skills && <div className="pointer-events-auto"><SkillWindow skills={skills} skillPoints={stats.skillPoints} gold={stats.currency} onUpgrade={handleSkillUpgrade} onReset={handleSkillReset} onClose={() => toggleWindow('skills')} /></div>}
        {windows.character && <div className="pointer-events-auto"><CharacterWindow stats={stats} onApplyStats={handleApplyStatBatch} onResetStats={handleResetStats} onClose={() => toggleWindow('character')} /></div>}
        {windows.equipment && <div className="pointer-events-auto"><EquipmentWindow stats={stats} equipment={equipment} inventory={inventory} onDrop={handleEquipItem} onUnequip={handleUnequipItem} onUpgrade={handleUpgradeItem} onAwaken={handleAwakenItem} onSocket={handleSocketItem} onUnsocket={handleUnsocketItem} onCraft={handleCraftItem} onRepair={handleRepairItem} onAutoEquip={handleAutoEquip} onUnequipAll={handleUnequipAll} onClose={() => toggleWindow('equipment')} /></div>}
        {windows.map && <div className="pointer-events-auto"><WorldMapWindow stats={stats} teleportMode={isTeleporting} onTravel={isTeleporting ? handleWarpTravel : undefined} onClose={() => toggleWindow('map')} /></div>}
        {windows.quests && <div className="pointer-events-auto"><QuestWindow activeQuest={activeQuest} isTracking={isQuestTracked} onToggleTracking={() => setIsQuestTracked(!isQuestTracked)} onClose={() => toggleWindow('quests')} /></div>}
        {windows.bestiary && <div className="pointer-events-auto"><BestiaryWindow onClose={() => toggleWindow('bestiary')} /></div>}

        {inspectedEntity && <div className="pointer-events-auto"><ZombieInspector entity={inspectedEntity} onClose={() => setInspectedEntity(null)} /></div>}

        {showTravelPopup && <div className="pointer-events-auto"><MapTravelWindow currentMapLevel={currentMapLevel} targetMapLevel={targetMapLevel} onConfirm={handleTravelConfirm} onCancel={handleTravelCancel} /></div>}
        {deathWarpData && <div className="pointer-events-auto"><DeathWarpWindow deathLocation={deathWarpData} onConfirm={handleConfirmDeathWarp} onCancel={() => setDeathWarpData(null)} /></div>}
        {gameState === GameState.GAME_OVER && showGameOverUI && (
            <>
                {!isSpectating && <div className="pointer-events-auto animate-in fade-in duration-500"><ReviveWindow expCost={Math.floor(stats.exp * 0.05)} currentExp={stats.exp} onRevive={handleReviveConfirm} onGiveUp={handleSpectate} /></div>}
                {isSpectating && <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-auto animate-in slide-in-from-top duration-300 z-[100]"><button onClick={() => { setIsSpectating(false); setShowGameOverUI(true); }} className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-6 rounded-full shadow-lg border border-red-400 uppercase tracking-widest text-sm animate-pulse">Open Respawn Menu</button></div>}
            </>
        )}
        {gameState === GameState.NPC_DIALOG && <div className="pointer-events-auto"><NpcDialog onClose={handleNpcClose} onOpenShop={handleOpenShop} onSaveRespawn={handleSaveRespawn} /></div>}
        {gameState === GameState.SHOP && <div className="pointer-events-auto"><ShopWindow stats={stats} onBuy={handleShopBuy} onSell={handleShopSell} onBuyBack={handleShopBuyback} onClose={handleNpcClose} /></div>}
        <div className="pointer-events-auto"><Menu state={gameState} stats={stats} onStart={handleStartNew} onLoad={handleLoadGame} onResume={handleResume} onMenu={handleMenu} onForceSave={handleForceSave} /></div>
      </div>
    </div>
  );
};

export default App;
