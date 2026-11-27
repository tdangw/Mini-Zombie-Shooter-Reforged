
import { CONFIG } from '../../constants';
import { AIBehavior, ChaseAI, RunnerAI, RangedAI, BossAI, HealerAI, SniperAI, BomberAI, EliteAI } from '../ai/EnemyAI';
import { ItemData } from '../../types';
import { LootManager } from './LootManager';

export type ZombieVariant = 'walker' | 'runner' | 'tank' | 'mini' | 'boss' | 'mutant' | 'healer' | 'ghost' | 'sniper' | 'bomber' | 'commando' | 'gravewalker' | 'bloodrunner' | 'ironclad' | 'apostle' | 'phantom' | 'overwatch' | 'demolisher' | 'vanguard';

export type ZombieRank = 'Normal' | 'Leader' | 'Elite' | 'Mini Boss' | 'World Boss';

export interface ZombieStats {
    displayName?: string; 
    hp: number;
    speed: number;
    damage: number;
    defense: number;
    color: string;
    radius: number;
    symbol: 'none' | 'triangle' | 'diamond' | 'star' | 'skull' | 'spider' | 'ghost' | 'crosshair' | 'bomb';
    score: number;
    aiType: 'chase' | 'runner' | 'ranged' | 'boss' | 'healer' | 'sniper' | 'bomber' | 'elite';
    rank: ZombieRank;
}

export const ZOMBIE_DATA: Record<ZombieVariant, ZombieStats> = {
    walker: { displayName: "Spider", hp: 30, speed: 70, damage: 10, defense: 0, color: CONFIG.COLORS.ZOMBIE, radius: 16, symbol: 'none', score: 10, aiType: 'chase', rank: 'Normal' },
    gravewalker: { displayName: "Gravel Spider", hp: 120, speed: 65, damage: 25, defense: 15, color: '#0f392b', radius: 22, symbol: 'skull', score: 30, aiType: 'chase', rank: 'Leader' },

    runner: { displayName: "Runner", hp: 20, speed: 120, damage: 8, defense: 0, color: '#a78bfa', radius: 14, symbol: 'triangle', score: 20, aiType: 'runner', rank: 'Normal' },
    bloodrunner: { displayName: "Bloodrunner", hp: 60, speed: 130, damage: 18, defense: 5, color: '#991b1b', radius: 18, symbol: 'triangle', score: 40, aiType: 'runner', rank: 'Leader' },

    tank: { displayName: "Tank", hp: 250, speed: 40, damage: 30, defense: 40, color: '#fbbf24', radius: 24, symbol: 'diamond', score: 30, aiType: 'chase', rank: 'Normal' },
    ironclad: { displayName: "Ironclad Tank", hp: 800, speed: 35, damage: 50, defense: 80, color: '#1e293b', radius: 30, symbol: 'diamond', score: 150, aiType: 'chase', rank: 'Leader' },

    healer: { displayName: "Healer", hp: 80, speed: 60, damage: 5, defense: 10, color: '#4ade80', radius: 18, symbol: 'star', score: 40, aiType: 'healer', rank: 'Normal' },
    apostle: { displayName: "Apostle", hp: 350, speed: 55, damage: 15, defense: 20, color: '#22c55e', radius: 22, symbol: 'star', score: 120, aiType: 'healer', rank: 'Leader' },

    ghost: { displayName: "Ghost", hp: 45, speed: 90, damage: 20, defense: 5, color: '#94a3b8', radius: 16, symbol: 'ghost', score: 50, aiType: 'chase', rank: 'Normal' },
    phantom: { displayName: "Phantom", hp: 200, speed: 110, damage: 40, defense: 0, color: '#7c3aed', radius: 18, symbol: 'ghost', score: 140, aiType: 'chase', rank: 'Leader' },

    sniper: { displayName: "Sniper", hp: 40, speed: 50, damage: 45, defense: 5, color: '#f87171', radius: 16, symbol: 'crosshair', score: 60, aiType: 'sniper', rank: 'Normal' }, 
    overwatch: { displayName: "Overwatch", hp: 180, speed: 45, damage: 120, defense: 20, color: '#ef4444', radius: 20, symbol: 'crosshair', score: 200, aiType: 'sniper', rank: 'Leader' },

    bomber: { displayName: "Bomber", hp: 35, speed: 80, damage: 60, defense: 0, color: '#ef4444', radius: 20, symbol: 'bomb', score: 40, aiType: 'bomber', rank: 'Normal' }, 
    demolisher: { displayName: "Demolisher", hp: 250, speed: 90, damage: 150, defense: 10, color: '#f97316', radius: 25, symbol: 'bomb', score: 130, aiType: 'bomber', rank: 'Leader' },

    commando: { displayName: "Commando", hp: 150, speed: 85, damage: 22, defense: 25, color: '#6366f1', radius: 18, symbol: 'star', score: 80, aiType: 'elite', rank: 'Elite' },
    vanguard: { displayName: "Vanguard", hp: 550, speed: 80, damage: 45, defense: 50, color: '#1e1b4b', radius: 22, symbol: 'star', score: 250, aiType: 'elite', rank: 'Elite' },

    mini: { displayName: "Sea Urchin", hp: 1200, speed: 60, damage: 50, defense: 50, color: '#ef4444', radius: 32, symbol: 'star', score: 500, aiType: 'boss', rank: 'Mini Boss' }, 
    mutant: { displayName: "Mutant Spider", hp: 8000, speed: 50, damage: 80, defense: 70, color: '#84cc16', radius: 50, symbol: 'spider', score: 4000, aiType: 'boss', rank: 'World Boss' }, 
    boss: { displayName: "Skull", hp: 25000, speed: 45, damage: 120, defense: 90, color: '#cbd5e1', radius: 65, symbol: 'skull', score: 5000, aiType: 'boss', rank: 'World Boss' }, 
};

export const ZOMBIE_SKILLS: Record<ZombieVariant, { name: string, desc: string }[]> = {
    walker: [{ name: "Leg Sting", desc: "Quick strikes with multiple legs on contact." }],
    gravewalker: [{ name: "Web Weave", desc: "Reinforced chitin shell. Commands a swarm." }],
    runner: [{ name: "Sprint", desc: "Periodically dashes towards target." }],
    bloodrunner: [{ name: "Bloodlust", desc: "Faster and deals more damage." }],
    tank: [{ name: "Crush", desc: "High HP and Defense." }],
    ironclad: [{ name: "Heavy Volley", desc: "Fires twin projectiles while advancing." }],
    healer: [{ name: "Mend", desc: "Heals injured allies nearby." }],
    apostle: [{ name: "Holy Pulse", desc: "Continuous healing aura." }],
    ghost: [{ name: "Phase", desc: "Semi-transparent. Difficult to detect." }],
    phantom: [{ name: "Shadow Strike", desc: "Briefly becomes invisible and strikes harder." }],
    sniper: [{ name: "Lock-on", desc: "Long range laser aim." }],
    overwatch: [{ name: "Tri-Beam", desc: "Tracks and snipes with advanced scope." }],
    bomber: [{ name: "Kamikaze", desc: "Explodes on death or contact." }],
    demolisher: [{ name: "Cluster Bomb", desc: "Massive blast radius." }],
    commando: [{ name: "Burst Fire", desc: "Shoots tactical bullets." }],
    vanguard: [{ name: "Energy Core", desc: "Fires plasma rounds." }],
    mini: [{ name: "Spike Aura", desc: "Rolling attack that deals area damage." }],
    mutant: [{ name: "Poison Bomb", desc: "Lobs AoE poison grenades." }],
    boss: [{ name: "Death Stare", desc: "Fires wide spread shot from eyes." }]
};

export class ZombieManager {
    static getVariant(tier: number): ZombieVariant {
        if (tier === 0) return 'boss';
        if (tier === 1) return 'mini';
        return 'walker';
    }
    static getStats(variant: ZombieVariant): ZombieStats { return ZOMBIE_DATA[variant]; }
    static getAllVariants(): ZombieVariant[] { return Object.keys(ZOMBIE_DATA) as ZombieVariant[]; }
    static getSkills(variant: ZombieVariant): { name: string, desc: string }[] { return ZOMBIE_SKILLS[variant] || []; }
    static getLootTier(variant: ZombieVariant): number {
        const rank = ZOMBIE_DATA[variant].rank;
        if (rank === 'World Boss') return 0;
        if (rank === 'Mini Boss' || rank === 'Elite') return 1;
        return 2;
    }
    static getPotentialDrops(variant: ZombieVariant): ItemData[] {
        const tier = this.getLootTier(variant);
        return LootManager.getPoolByTier(tier);
    }
    static getBehavior(aiType: string): AIBehavior {
        switch (aiType) {
            case 'runner': return new RunnerAI();
            case 'ranged': return new RangedAI();
            case 'boss': return new BossAI();
            case 'healer': return new HealerAI();
            case 'sniper': return new SniperAI();
            case 'bomber': return new BomberAI();
            case 'elite': return new EliteAI();
            case 'chase': default: return new ChaseAI();
        }
    }
}
