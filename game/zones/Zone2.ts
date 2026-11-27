
import { ZoneConfig, DecorationConfig } from './ZoneTypes';

const generateZone2Decorations = (): DecorationConfig[] => {
    const width = 3000;
    const height = 2000;
    
    // Tọa độ các Portal để né
    const portals = [
        { x: 80 + 20, y: height / 2 },
        { x: width - 40 + 20, y: height / 2 },
        { x: width / 2, y: 20 },
        { x: width / 2, y: height - 20 }
    ];

    const rawDecorations: DecorationConfig[] = [
        { x: 500, y: 500, type: 'rubble', scale: 2 },
        { x: 620, y: 530, type: 'rubble', scale: 1.8 },
        { x: 750, y: 500, type: 'rubble', scale: 2 },
        { x: 2000, y: 1000, type: 'rock', scale: 2.5 },
        { x: 2150, y: 1150, type: 'rubble', scale: 1.5 },
        { x: 1200, y: 800, type: 'wall', scale: 1 },
        { x: 1280, y: 800, type: 'rubble', scale: 1.2 },
        { x: 1360, y: 800, type: 'wall', scale: 1 },
        { x: 300, y: 1500, type: 'rock', scale: 1.5 },
        { x: 2500, y: 400, type: 'fence', scale: 1 },
        { x: 2540, y: 400, type: 'fence', scale: 1 },
    ];

    // Lọc bỏ những vật thể vô tình đè lên Portal
    return rawDecorations.filter(d => {
        return !portals.some(p => Math.hypot(d.x - p.x, d.y - p.y) < 200);
    });
};

export const Zone2: ZoneConfig = {
    id: 2,
    name: "Industrial Sector",
    dangerLevel: 2,
    maxZombies: 200, 
    spawnRate: 0.4,
    weather: 'storm', 
    biome: 'industrial',
    worldWidth: 3000,
    worldHeight: 2000,
    spawnWeights: [
        { variant: 'walker', weight: 0.4, minTier: 2 }, 
        { variant: 'runner', weight: 0.3, minTier: 2, maxActive: 30 }, 
        { variant: 'tank', weight: 0.3, minTier: 2, maxActive: 10 }, 
    ],
    miniBossConfig: {
        interval: 25,
        variant: 'mini'
    },
    bossConfig: {
        interval: 30,
        variant: 'mutant'
    },
    npcs: [
        { variant: 'scout', x: 1500, y: 1800 }
    ],
    decorations: generateZone2Decorations()
};
