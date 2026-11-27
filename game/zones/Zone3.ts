
import { ZoneConfig } from './ZoneTypes';

export const Zone3: ZoneConfig = {
    id: 3,
    name: "Root Tunnels",
    dangerLevel: 3,
    maxZombies: 200, // Hard cap set to 200
    spawnRate: 0.3,
    weather: 'rain',
    biome: 'forest',
    
    worldWidth: 2500,
    worldHeight: 2500,
    
    spawnWeights: [
        { variant: 'runner', weight: 0.6, minTier: 2, maxActive: 40 }, 
        { variant: 'tank', weight: 0.2, minTier: 2, maxActive: 5 },
        { variant: 'healer', weight: 0.2, minTier: 2, maxActive: 3 } 
    ],
    
    miniBossConfig: {
        interval: 40,
        variant: 'mini' 
    },
    
    bossConfig: {
        interval: 60,
        variant: 'mini' // Zone 3 main boss is currently also Sea Urchin (placeholder)
    },
    
    npcs: [
        { variant: 'scout', x: 1250, y: 1250 } 
    ],

    decorations: [
        { x: 500, y: 500, type: 'tree', scale: 2 },
        { x: 2000, y: 2000, type: 'tree', scale: 2 },
        { x: 1250, y: 500, type: 'rock', scale: 1.5 },
        { x: 500, y: 2000, type: 'rock', scale: 1.5 },
        { x: 1100, y: 1100, type: 'fence', scale: 1 },
        { x: 1400, y: 1100, type: 'fence', scale: 1 },
        { x: 1100, y: 1400, type: 'fence', scale: 1 },
        { x: 1400, y: 1400, type: 'fence', scale: 1 },
    ]
};
