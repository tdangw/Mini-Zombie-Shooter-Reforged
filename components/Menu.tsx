
import React, { useState, useEffect } from 'react';
import { GameState, GameStats, VehicleType } from '../types';
import { SaveManager, CharacterSaveData } from '../game/systems/SaveManager';
import PilotPreview from './PilotPreview';

interface MenuProps {
  state: GameState;
  stats: GameStats;
  onStart: (name: string, vehicle: VehicleType) => void;
  onLoad: (data: CharacterSaveData) => void;
  onResume: () => void;
  onMenu: () => void; 
  onForceSave: () => void;
}

const Menu: React.FC<MenuProps> = ({ state, stats, onStart, onLoad, onResume, onMenu, onForceSave }) => {
  const [view, setView] = useState<'main' | 'settings' | 'help' | 'create' | 'select'>('main');
  const [charName, setCharName] = useState('Player');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>(VehicleType.SPEEDSTER);
  const [saves, setSaves] = useState<CharacterSaveData[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  
  const MAX_SLOTS = 5;

  useEffect(() => {
      setSaves(SaveManager.getSaves());
      if (state === GameState.MENU) {
          setView('main');
      }
  }, [state]); 

  const isMenuState = state === GameState.MENU || state === GameState.PAUSED;
  if (!isMenuState) return null;
  
  const handleStartNewGame = () => {
      if (saves.length >= MAX_SLOTS) {
          setView('select');
          return;
      }
      if (charName.trim().length === 0) return;
      onStart(charName, selectedVehicle);
  };
  
  const handleContinue = () => {
      const currentSaves = SaveManager.getSaves();
      if (currentSaves.length > 0) onLoad(currentSaves[0]);
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setDeleteConfirmId(id);
  };

  const executeDelete = () => {
      if (deleteConfirmId) {
          SaveManager.deleteCharacter(deleteConfirmId);
          setSaves(SaveManager.getSaves());
          setDeleteConfirmId(null);
      }
  };

  const renderDeletePopup = () => {
      if (!deleteConfirmId) return null;
      const target = saves.find(s => s.id === deleteConfirmId);
      return (
          <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-slate-900 border-2 border-red-600 p-6 rounded-xl w-80 text-center shadow-[0_0_50px_rgba(220,38,38,0.5)]">
                  <h3 className="text-xl font-black text-red-500 uppercase mb-4">Confirm Deletion</h3>
                  <p className="text-slate-300 text-sm mb-6">Are you sure you want to delete <span className="text-white font-bold">"{target?.name}"</span>? This cannot be undone.</p>
                  <div className="flex gap-3">
                      <button onClick={() => setDeleteConfirmId(null)} className="flex-1 py-3 bg-slate-800 text-white font-bold rounded uppercase text-xs">Cancel</button>
                      <button onClick={executeDelete} className="flex-1 py-3 bg-red-600 text-white font-bold rounded uppercase text-xs">Delete</button>
                  </div>
              </div>
          </div>
      );
  };

  const renderContent = () => {
    if (view === 'create') {
        return (
            <div className="text-left w-full max-w-2xl animate-in fade-in zoom-in duration-300 bg-slate-950/80 p-8 rounded-2xl border border-slate-800 shadow-2xl">
                <h2 className="text-3xl font-black text-teal-400 mb-6 text-center uppercase tracking-widest drop-shadow-md">New Pilot</h2>
                <div className="grid grid-cols-3 gap-4 mb-8">
                    {[
                        { id: VehicleType.SPEEDSTER, name: 'Speedster', color: 'border-yellow-500 text-yellow-400' },
                        { id: VehicleType.TANK, name: 'Tank', color: 'border-blue-500 text-blue-400' },
                        { id: VehicleType.MECH, name: 'Mech', color: 'border-purple-500 text-purple-400' }
                    ].map((cls) => (
                        <div key={cls.id} onClick={() => setSelectedVehicle(cls.id)} className={`cursor-pointer border-2 rounded-xl p-4 transition-all hover:scale-105 flex flex-col items-center bg-slate-900/90 ${selectedVehicle === cls.id ? `${cls.color} ring-2 ring-teal-500/50` : 'border-slate-700 text-slate-500'}`}>
                            <PilotPreview type={cls.id} size={64} />
                            <h3 className="font-bold uppercase text-xs mt-3">{cls.name}</h3>
                        </div>
                    ))}
                </div>
                <input type="text" value={charName} onChange={(e) => setCharName(e.target.value)} className="w-full bg-slate-950 border-2 border-slate-700 rounded p-3 text-white text-center text-xl mb-8 font-mono uppercase focus:border-teal-500 outline-none" />
                <div className="flex gap-4 justify-center">
                    <button onClick={() => setView('select')} className="px-8 py-3 rounded bg-slate-800 text-white font-bold uppercase text-xs">Back</button>
                    <button onClick={handleStartNewGame} className="px-12 py-3 rounded bg-teal-600 text-white font-bold uppercase text-xs shadow-lg shadow-teal-900/50">Initialize</button>
                </div>
            </div>
        );
    }

    if (view === 'select') {
        return (
            <div className="w-full max-w-lg animate-in fade-in zoom-in duration-300 relative bg-slate-950/80 p-8 rounded-2xl border border-slate-800 shadow-2xl">
                {renderDeletePopup()}
                <h2 className="text-2xl font-bold text-teal-400 uppercase tracking-widest mb-6 text-center">Select Pilot</h2>
                <div className="flex flex-col gap-2 mb-6 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                    {saves.map(save => (
                        <div key={save.id} onClick={() => onLoad(save)} className="bg-slate-900/90 border-l-4 border-teal-500 p-4 rounded hover:bg-slate-800 transition cursor-pointer flex justify-between items-center group">
                            <div className="flex items-center gap-4">
                                <PilotPreview type={save.vehicle} size={40} />
                                <div className="text-left">
                                    <div className="font-black text-white uppercase">{save.name}</div>
                                    <div className="text-[10px] text-slate-500 font-mono">Lv.{save.stats.level} | Zone {save.unlockedZones}</div>
                                </div>
                            </div>
                            <button onClick={(e) => handleDeleteClick(e, save.id)} className="opacity-0 group-hover:opacity-100 bg-red-900/50 text-red-400 hover:bg-red-600 hover:text-white p-2 rounded transition-all text-[10px] font-bold uppercase">Delete</button>
                        </div>
                    ))}
                    {saves.length === 0 && <div className="text-center text-slate-600 py-10 italic border-2 border-dashed border-slate-800 rounded">No data found</div>}
                </div>
                <div className="flex gap-3">
                    <button onClick={() => setView('main')} className="px-6 py-3 rounded bg-slate-800 text-white font-bold uppercase text-xs">Back</button>
                    {saves.length < MAX_SLOTS && <button onClick={() => setView('create')} className="flex-1 py-3 rounded bg-blue-600 text-white font-bold uppercase text-xs">+ New Pilot</button>}
                </div>
            </div>
        );
    }

    if (state === GameState.PAUSED) {
        return (
            <div className="flex flex-col gap-4 w-80 animate-in fade-in zoom-in duration-300">
                <h1 className="text-6xl font-black text-white mb-8 tracking-tighter italic text-center drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">PAUSED</h1>
                <button onClick={onResume} className="bg-teal-600 hover:bg-teal-500 text-white font-black py-5 rounded-lg transition shadow-xl uppercase tracking-widest text-lg border-b-4 border-teal-800 active:border-b-0 active:translate-y-1">Resume</button>
                <button onClick={() => { onForceSave(); setView('select'); }} className="bg-slate-800/90 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition border border-slate-600 uppercase tracking-widest text-xs">Switch Pilot</button>
                <button onClick={onMenu} className="bg-slate-950/90 hover:bg-red-900/40 text-slate-500 hover:text-red-400 font-bold py-3 rounded-lg transition border border-slate-800 uppercase tracking-widest text-xs">Save & Exit</button>
            </div>
        );
    }

    return (
      <div className="animate-in fade-in zoom-in duration-300 flex flex-col items-center">
        <h1 className="text-8xl font-black text-white mb-2 tracking-tighter italic drop-shadow-[0_0_35px_rgba(45,212,191,0.5)]">
            ZOMBIE <span className="text-teal-400">SHOOTER</span>
        </h1>
        <p className="text-slate-500 text-xs uppercase tracking-[1em] mb-20 pl-4 font-bold">REFORGED EDITION</p>
        
        <div className="flex flex-col gap-4 w-80">
          {saves.length > 0 ? (
              <button onClick={handleContinue} className="bg-teal-600 hover:bg-teal-500 text-white font-black py-6 rounded-xl transition shadow-2xl shadow-teal-900/40 uppercase tracking-widest text-xl border-b-4 border-teal-800 active:border-b-0 active:translate-y-1">
                Continue
              </button>
          ) : (
              <button onClick={() => setView('create')} className="bg-blue-600 hover:bg-blue-500 text-white font-black py-6 rounded-xl transition shadow-2xl shadow-blue-900/40 uppercase tracking-widest text-xl border-b-4 border-blue-800 active:border-b-0 active:translate-y-1 animate-pulse">
                New Game
              </button>
          )}

          <button onClick={() => setView('select')} className="bg-slate-800/60 hover:bg-slate-700 text-white font-bold py-4 rounded-xl transition border border-slate-600/50 uppercase tracking-widest text-xs backdrop-blur-sm">
            Pilot Selection
          </button>
        </div>
        
        <div className="mt-24 text-[10px] text-slate-500 font-mono uppercase tracking-[0.3em] font-bold">
            v1.2.9 • Living World Background Active
        </div>
      </div>
    );
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
      <div className="w-full flex flex-col items-center pointer-events-auto">
        {renderContent()}
      </div>
    </div>
  );
};

export default Menu;
