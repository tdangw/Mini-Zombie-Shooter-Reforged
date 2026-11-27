
import { ZoneConfig } from './ZoneTypes';

export const Zone5: ZoneConfig = {
    id: 5,
    name: "Deep Grove",
    dangerLevel: 5,
    maxZombies: 200, // Hard cap set to 200
    spawnRate: 0.3,
    weather: 'fog', // Sương mù dày đặc
    biome: 'forest',
    
    worldWidth: 2800,
    worldHeight: 2800,
    
    spawnWeights: [
        { variant: 'runner', weight: 0.4, minTier: 2, maxActive: 50 }, // Chó chạy nhanh
        { variant: 'ghost', weight: 0.3, minTier: 2, maxActive: 20 },  // Quái tàng hình trong sương mù
        { variant: 'healer', weight: 0.2, minTier: 2, maxActive: 8 },  // Hồi máu cho đồng đội
        { variant: 'sniper', weight: 0.1, minTier: 2, maxActive: 5 }   // Bắn tỉa từ xa
    ],
    
    miniBossConfig: {
        interval: 35,
        variant: 'ghost' // Mini Boss here is a Ghost Leader
    },
    
    bossConfig: {
        interval: 60,
        variant: 'commando' // Boss đặc nhiệm rừng
    },
    
    npcs: [
        { variant: 'crate', x: 2500, y: 300 } // Một hòm đồ ẩn ở góc map
    ],

    decorations: [
        { x: 1400, y: 1400, type: 'tree', scale: 3 },
        { x: 1300, y: 1500, type: 'tree', scale: 2 },
        { x: 1500, y: 1300, type: 'tree', scale: 2 },
        
        { x: 500, y: 500, type: 'rock', scale: 2 },
        { x: 600, y: 500, type: 'rock', scale: 1.5 },
        { x: 500, y: 600, type: 'rock', scale: 1.5 },
        { x: 600, y: 600, type: 'rock', scale: 2 },
        
        { x: 200, y: 2000, type: 'tree', scale: 1.5 },
        { x: 2200, y: 2000, type: 'tree', scale: 1.8 },
        { x: 1000, y: 1000, type: 'grass', scale: 1 },
        { x: 1800, y: 800, type: 'flower', scale: 1 },
    ]
};
