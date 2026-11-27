
import { ZoneConfig } from './ZoneTypes';

export const Zone4: ZoneConfig = {
    id: 4,
    name: "Spider Nest",
    dangerLevel: 4,
    maxZombies: 200, // Hard cap set to 200
    spawnRate: 0.25, // Sinh quái nhanh
    weather: 'rain', // Mưa tạo cảm giác u ám
    biome: 'forest',
    
    // Map nhỏ hơn chút để tạo cảm giác chật chội
    worldWidth: 2200,
    worldHeight: 2200,
    
    spawnWeights: [
        { variant: 'runner', weight: 0.7, minTier: 2, maxActive: 120 }, 
        { variant: 'tank', weight: 0.2, minTier: 2, maxActive: 15 },
        { variant: 'healer', weight: 0.1, minTier: 2, maxActive: 10 } 
    ],
    
    miniBossConfig: {
        interval: 50,
        variant: 'mutant' // Mini Boss here is a Spider
    },
    
    bossConfig: {
        interval: 40, // Boss xuất hiện khá sớm
        variant: 'mutant' // Loại Boss Nhện (Mutant)
    },
    
    npcs: [
        { variant: 'crate', x: 1100, y: 1100 } // Hòm kho báu ở giữa hang ổ
    ],

    decorations: [
        { x: 800, y: 800, type: 'rock', scale: 2 },
        { x: 1400, y: 800, type: 'rock', scale: 2 },
        { x: 800, y: 1400, type: 'rock', scale: 2 },
        { x: 1400, y: 1400, type: 'rock', scale: 2 },
        
        { x: 1100, y: 700, type: 'rubble', scale: 1.5 },
        { x: 1100, y: 1500, type: 'rubble', scale: 1.5 },
        
        { x: 200, y: 200, type: 'tree', scale: 1.5 },
        { x: 2000, y: 200, type: 'tree', scale: 1.5 },
        { x: 200, y: 2000, type: 'tree', scale: 1.5 },
        { x: 2000, y: 2000, type: 'tree', scale: 1.5 },
        
        { x: 1000, y: 1000, type: 'grass', scale: 1 },
        { x: 1200, y: 1000, type: 'grass', scale: 1 },
        { x: 1000, y: 1200, type: 'grass', scale: 1 },
        { x: 1200, y: 1200, type: 'grass', scale: 1 },
    ]
};
