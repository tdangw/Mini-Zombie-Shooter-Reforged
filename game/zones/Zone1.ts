
import { ZoneConfig, DecorationConfig } from './ZoneTypes';
import { ZoneManager } from '../systems/ZoneManager';

interface Point { x: number, y: number, r: number }

const generateZone1Decorations = (): DecorationConfig[] => {
    const decorations: DecorationConfig[] = [];
    const solidObjects: Point[] = []; 
    
    const width = 3000;
    const height = 2000;
    
    // --- 1. XÁC ĐỊNH TỌA ĐỘ CÁC CỔNG (Dựa trên MapSystem) ---
    const portals: {x: number, y: number}[] = [
        { x: 80 + 20, y: height / 2 },          // West (Z-0)
        { x: width - 40 + 20, y: height / 2 },  // East
        { x: width / 2, y: 20 },               // North
        { x: width / 2, y: height - 20 },      // South
        { x: 450 + 60, y: 20 },                // NW
        { x: width - 350 + 60, y: 20 },        // NE
        { x: 350 + 60, y: height - 20 },       // SW
        { x: width - 650 + 60, y: height - 20 } // SE
    ];

    // --- 2. DEFINING THE PATH (Winding upward look) ---
    const pathPoints: {x: number, y: number}[] = [];
    const p0 = { x: 200, y: 0 }; 
    const p1 = { x: width * 0.2, y: height * 0.7 }; 
    const p2 = { x: width * 0.6, y: height * 0.9 }; 
    const p3 = { x: width, y: height - 200 }; 

    const steps = 120;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        const uuu = uu * u;
        const ttt = tt * t;

        const x = uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
        const y = uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y;
        pathPoints.push({x, y});
        
        // Né tất cả các portal khi vẽ đường đi
        const isNearPortal = portals.some(p => Math.hypot(x - p.x, y - p.y) < 200);
        if (isNearPortal) continue;
        
        decorations.push({
            x: x + (Math.random() - 0.5) * 100,
            y: y + (Math.random() - 0.5) * 80,
            type: 'pebble', 
            scale: 0.9 + Math.random() * 0.8, 
            isSolid: false
        });
    }

    const distToPath = (x: number, y: number) => {
        let minDist = Infinity;
        for(let i=0; i<pathPoints.length; i+=5) {
            const p = pathPoints[i];
            const d = Math.hypot(x - p.x, y - p.y);
            if (d < minDist) minDist = d;
        }
        return minDist;
    };

    const isOverlapping = (x: number, y: number, radius: number) => {
        // Tránh sát mép bản đồ
        if (x < 50 || x > width - 50 || y < 50 || y > height - 50) return true;
        
        // --- QUAN TRỌNG: Kiểm tra né TẤT CẢ các cổng dịch chuyển ---
        const SAFE_RADIUS = 250; // Bán kính vùng an toàn quanh Portal
        if (portals.some(p => Math.hypot(x - p.x, y - p.y) < SAFE_RADIUS)) return true;

        // Tránh chồng lấp vật thể cứng khác
        for (const obj of solidObjects) {
            if (Math.hypot(x - obj.x, y - obj.y) < obj.r + radius) return true; 
        }
        return false;
    };

    const addSolid = (x: number, y: number, type: any, scale: number, hpMulti: number = 1, customHp?: number, id?: string, name?: string, tint?: string) => {
        let r = 20 * scale; 
        if (type === 'tree') r = 30 * scale;
        if (type === 'rock' || type === 'rock_sq') r = 25 * scale;
        if (!isOverlapping(x, y, r)) {
            decorations.push({ x, y, type, scale, isSolid: true, healthMultiplier: hpMulti, customHp, id, name, tint });
            solidObjects.push({ x, y, r: r * 0.8 }); 
            return true;
        }
        return false;
    };

    // --- 3. LEFT WALL BLOCKER (Cải tiến để không chặn cổng Tây) ---
    for (let ly = 0; ly < height; ly += 80) {
        // Né cổng Tây (Z-0) xa hơn
        if (Math.abs(ly - height / 2) < 250) continue;
        addSolid(30 + Math.random() * 40, ly, 'tree', 1.5);
    }

    // --- 4. THE MYSTERY CAVE ---
    const caveX = 2400; const caveY = 400; const caveRadius = 250;
    const CAVE_ROCK_HP = 25000; const CAVE_TREE_HP = 15000; 

    for(let i=0; i<60; i++) {
        const r = Math.sqrt(Math.random()) * caveRadius;
        const theta = Math.random() * 2 * Math.PI;
        const dx = caveX + r * Math.cos(theta);
        const dy = caveY + r * Math.sin(theta);
        // Kiểm tra né Portal trước khi đặt sỏi quanh hang
        if (!portals.some(p => Math.hypot(dx - p.x, dy - p.y) < 150)) {
            decorations.push({ x: dx, y: dy, type: 'pebble', scale: 1.3, isSolid: false });
        }
    }
    for(let i=0; i<10; i++) {
        const theta = (i / 10) * 2 * Math.PI;
        if (Math.abs(theta - Math.PI/2) < 1.0) continue; 
        const rx = caveX + caveRadius * Math.cos(theta);
        const ry = caveY + caveRadius * Math.sin(theta);
        if (i === 0) addSolid(rx, ry, 'rock_sq', 3.5, 1, CAVE_ROCK_HP * 2, 'quest_seal_rock', 'Ancient Seal', '#ef4444');
        else {
            addSolid(rx, ry, 'rock', 2.8, 1, CAVE_ROCK_HP); 
            addSolid(rx + (Math.random()-0.5)*50, ry - 60, 'tree', 1.8, 1, CAVE_TREE_HP);
        }
    }
    addSolid(caveX - 50, caveY - 50, 'rock_sq', 2.0, 1, CAVE_ROCK_HP);

    // --- 5. GARDENS ---
    const grassX = 1800, grassY = 1200, grassW = 600, grassH = 400;
    for(let i=0; i<80; i++) {
        const px = grassX + Math.random() * grassW;
        const py = grassY + Math.random() * grassH;
        // Kiểm tra né Portal
        if (distToPath(px, py) > 80 && !portals.some(p => Math.hypot(px - p.x, py - p.y) < 150)) {
            decorations.push({ x: px, y: py, type: 'grass', scale: 0.8 + Math.random() * 0.7, isSolid: false });
        }
    }

    // --- 6. FILL THE REST ---
    for (let i = 0; i < 200; i++) {
        const x = Math.random() * width; const y = Math.random() * height;
        const d = distToPath(x, y);
        if (d < 100 || x < 150 || Math.hypot(x - caveX, y - caveY) < caveRadius + 80) continue; 
        if (x > grassX && x < grassX+grassW && y > grassY && y < grassY+grassH) continue;

        if (d > 100 && d < 200) {
            if (Math.random() < 0.7) {
                if (!portals.some(p => Math.hypot(x - p.x, y - p.y) < 150)) {
                    decorations.push({ x, y, type: 'grass', scale: 0.8, isSolid: false });
                }
            }
            else addSolid(x, y, 'tree', 0.8);
        } else {
            const r = Math.random();
            if (r < 0.05) addSolid(x, y, 'rock', 1.0);
            else if (r < 0.25) addSolid(x, y, 'tree', 1.0 + Math.random() * 0.6);
            else if (r < 0.4) {
                if (!portals.some(p => Math.hypot(x - p.x, y - p.y) < 150)) {
                    decorations.push({ x, y, type: 'grass', scale: 1, isSolid: false });
                }
            }
        }
    }
    return decorations;
};

export const Zone1: ZoneConfig = {
    id: 1,
    name: "The Outskirts",
    dangerLevel: 1,
    maxZombies: 200,
    spawnRate: 0.5,
    weather: 'rain',
    biome: 'forest',
    dynamicWeather: true,
    worldWidth: 3000,
    worldHeight: 2000,
    spawnWeights: [
        { variant: 'walker', weight: 0.6, minTier: 2 },
        { variant: 'runner', weight: 0.4, minTier: 2 },
    ],
    bossConfig: {
        interval: 15, 
        variant: 'boss',
        spawnX: 2400,
        spawnY: 400
    },
    npcs: [{ variant: 'scout', x: 200, y: 1000 }],
    decorations: generateZone1Decorations()
};
