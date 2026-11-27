
import { VehicleType } from '../../types';

export interface CharacterBaseStats {
    speed: number;
    hp: number;
    mp: number;
    damage: number;
    defense: number;
    critRate: number;
    critDamage: number;
    attackSpeed: number;
}

export const CHARACTER_PRESETS: Record<VehicleType, CharacterBaseStats> = {
    [VehicleType.SPEEDSTER]: {
        speed: 200,
        hp: 30,
        mp: 25,
        damage: 8,
        defense: 0,
        critRate: 0.10, // Speedster có crit cao hơn
        critDamage: 1.5,
        attackSpeed: 1.2
    },
    [VehicleType.TANK]: {
        speed: 160,
        hp: 50,
        mp: 15,
        damage: 12,
        defense: 3,
        critRate: 0.05,
        critDamage: 1.5,
        attackSpeed: 1.0
    },
    [VehicleType.MECH]: {
        speed: 120,
        hp: 80,
        mp: 30,
        damage: 15,
        defense: 5,
        critRate: 0.05,
        critDamage: 1.5,
        attackSpeed: 0.8
    }
};

export const GROWTH_RATES = {
    hp: 5,
    mp: 2.5,
    damage: 0.5,
    defense: 0.5
};
