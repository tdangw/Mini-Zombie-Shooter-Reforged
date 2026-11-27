
import { GameStats, InventorySlot, EquipmentSlot, SkillInfo, SkillType, VehicleType } from '../../types';
import { Quest } from './QuestSystem';

// Defines what a single character save file looks like
export interface CharacterSaveData {
    id: string; // Unique ID (timestamp + random)
    name: string;
    vehicle: VehicleType;
    lastPlayed: number; // Timestamp
    
    // Position
    position: { x: number, y: number, mapLevel: number };
    
    // Stats
    stats: GameStats;
    // NEW: Persistent naked stats (including manual point allocations and level growth)
    baseStats: {
        hp: number;
        mp: number;
        atk: number;
        def: number;
    };
    
    // Inventory
    inventory: InventorySlot[];
    equipment: EquipmentSlot[];
    
    // Skills
    skills: { id: SkillType, level: number }[]; // Only save ID and Level to save space
    hotbar: (SkillType | null)[];
    quickSlots: (string | null)[];
    
    // Progression
    quests: {
        active: Quest[];
        completed: string[];
    };
    unlockedZones: number; // maxWaveReached
    
    // Environment
    weatherState?: {
        current: string;
        next: string;
        timer: number;
    };
}

export class SaveManager {
    private static STORAGE_KEY = 'mzs_reforged_saves';

    static getSaves(): CharacterSaveData[] {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            console.error("Failed to load saves", e);
            return [];
        }
    }

    static saveCharacter(data: CharacterSaveData) {
        const saves = this.getSaves();
        const index = saves.findIndex(s => s.id === data.id);
        
        data.lastPlayed = Date.now();
        
        if (index !== -1) {
            saves[index] = data; // Update existing
        } else {
            saves.push(data); // Add new
        }
        
        // Sort by last played (newest first)
        saves.sort((a, b) => b.lastPlayed - a.lastPlayed);
        
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(saves));
            console.log(`[SaveManager] Saved character ${data.name}`);
        } catch (e) {
            console.error("Failed to save to LocalStorage (Quota exceeded?)", e);
        }
    }

    static deleteCharacter(id: string) {
        let saves = this.getSaves();
        saves = saves.filter(s => s.id !== id);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(saves));
    }

    static createId(): string {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }
}
