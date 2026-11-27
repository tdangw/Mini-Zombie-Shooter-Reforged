
import { ZombieVariant } from '../systems/ZombieManager';

export type WeatherType = 'clear' | 'rain' | 'storm' | 'snow' | 'fog' | 'acid_rain';
export type BiomeType = 'plains' | 'forest' | 'desert' | 'snow' | 'industrial' | 'volcano' | 'swamp';
export type ZoneType = 'safe' | 'combat' | 'boss' | 'quest' | 'treasure';

export type DecorationType = 'tree' | 'rock' | 'grass' | 'rubble' | 'wall' | 'fence' | 'flower' | 'pebble' | 'rock_sq';

export interface DecorationConfig {
    x: number;
    y: number;
    type: DecorationType;
    scale?: number;
    isSolid?: boolean;
    healthMultiplier?: number;
    customHp?: number;
    id?: string;
    name?: string;
    tint?: string;
}

export interface ZoneConfig {
    id: number;
    name: string;
    dangerLevel: number;
    maxZombies: number;
    spawnRate: number;
    gridX?: number;
    gridY?: number;
    worldWidth: number;
    worldHeight: number;
    weather: WeatherType;
    biome: BiomeType;
    dynamicWeather?: boolean;
    spawnWeights: {
        variant: ZombieVariant;
        weight: number;
        minTier: number;
        maxActive?: number;
    }[];
    bossConfig?: {
        interval: number;
        variant: ZombieVariant;
        spawnX?: number; // Tọa độ X cố định
        spawnY?: number; // Tọa độ Y cố định
    };
    miniBossConfig?: {
        interval: number;
        variant: ZombieVariant;
        spawnX?: number;
        spawnY?: number;
    };
    npcs?: {
        variant: 'guide' | 'drone' | 'crate' | 'terminal' | 'scout';
        x: number;
        y: number;
    }[];
    decorations?: DecorationConfig[];
}
