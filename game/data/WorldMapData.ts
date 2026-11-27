
import { BiomeType, ZoneType } from '../zones/ZoneTypes';
import { ZombieVariant } from '../systems/ZombieManager';

export interface MapNodeDef {
    id: number;
    x: number; // Grid units
    y: number; // Grid units
    name: string;
    type: ZoneType;
    biome: BiomeType;
    dangerLevel: number;
    boss?: ZombieVariant;
    locked?: boolean;
    connections: number[];
}

const NODES: Record<number, MapNodeDef> = {};

const addNode = (node: MapNodeDef) => { NODES[node.id] = node; };

const connect = (id1: number, id2: number) => {
    if (NODES[id1] && !NODES[id1].connections.includes(id2)) NODES[id1].connections.push(id2);
    if (NODES[id2] && !NODES[id2].connections.includes(id1)) NODES[id2].connections.push(id1);
};

// --- THE CONSTELLATION LAYOUT ---

// 0. HOME (Center)
addNode({ id: 0, x: 0, y: 0, name: "Safe Haven", type: 'safe', biome: 'plains', dangerLevel: 0, connections: [] });

// 1. FOREST (The Serpent - Winding Path)
const forestNodes = [
    { id: 1, x: 2, y: 0, name: "Whispering Woods" },    // East
    { id: 2, x: 4, y: 0, name: "Mossy Clearing" },      // East
    { id: 3, x: 5, y: 1, name: "Root Tunnels" },        // South-East (Diagonal)
    { id: 4, x: 6, y: 1, name: "Spider Nest", boss: 'mini' }, // East
    { id: 5, x: 7, y: 0, name: "Deep Grove" },          // North-East (Diagonal up)
    { id: 6, x: 8, y: -1, name: "Elf Ruins" },          // North-East
    { id: 7, x: 9, y: -1, name: "Ancient Path" },       // East
    { id: 8, x: 10, y: 0, name: "Druid Circle", boss: 'mini' }, // South-East
    { id: 9, x: 10, y: 2, name: "Swamp Edge" },         // South
    { id: 10, x: 9, y: 3, name: "Murky Bog" },          // South-West
    { id: 11, x: 8, y: 3, name: "Witch Hut" },          // West
    { id: 12, x: 7, y: 2, name: "Elder Tree", boss: 'boss' } // North-West (Loopish)
];

forestNodes.forEach((n) => {
    // Đã sửa: dangerLevel = n.id
    addNode({ ...n, type: n.boss ? 'boss' : 'combat', biome: 'forest', dangerLevel: n.id, connections: [], boss: n.boss as any });
});
connect(0, 1);
for(let i=0; i<forestNodes.length-1; i++) connect(forestNodes[i].id, forestNodes[i+1].id);
connect(5, 12); 


// 2. FROST (The Hook - North)
const iceNodes = [
    { id: 13, x: 0, y: -2, name: "Frozen Lake" },       // North
    { id: 14, x: 0, y: -4, name: "Snowy Pass" },        // North
    { id: 15, x: -1, y: -5, name: "Ice Caves" },        // North-West
    { id: 16, x: -2, y: -6, name: "Glacial Wall", boss: 'mini' }, // North-West
    { id: 17, x: -3, y: -5, name: "Whiteout" },         // South-West
    { id: 18, x: -4, y: -4, name: "Frost Peak" },       // South-West
    { id: 19, x: -5, y: -5, name: "Crystal Spire" },    // North-West
    { id: 20, x: -5, y: -7, name: "Frozen Throne", boss: 'mini' }, // North
    { id: 21, x: -3, y: -8, name: "Blizzard Eye" },     // North-East
    { id: 22, x: -1, y: -8, name: "North Pole" },       // East
    { id: 23, x: 1, y: -7, name: "Deep Freeze" },       // South-East
    { id: 24, x: 2, y: -6, name: "Ice Titan's Lair", boss: 'boss' } // South-East
];

iceNodes.forEach((n) => {
    // Đã sửa: dangerLevel = n.id
    addNode({ ...n, type: n.boss ? 'boss' : 'combat', biome: 'snow', dangerLevel: n.id, connections: [], boss: n.boss as any });
});
connect(0, 13);
for(let i=0; i<iceNodes.length-1; i++) connect(iceNodes[i].id, iceNodes[i+1].id);


// 3. INDUSTRIAL (The Grid - West)
const factoryNodes = [
    { id: 25, x: -2, y: 0, name: "Junkyard" },          // West
    { id: 26, x: -4, y: 0, name: "Scrap Heap" },        // West
    { id: 27, x: -5, y: 1, name: "Assembly Line" },     // South-West
    { id: 28, x: -6, y: 2, name: "Smeltery", boss: 'mini' }, // South-West
    { id: 29, x: -7, y: 1, name: "Power Plant" },       // North-West
    { id: 30, x: -8, y: 0, name: "Waste Disposal" },    // North-West
    { id: 31, x: -8, y: -2, name: "Toxic Sewers" },     // North
    { id: 32, x: -7, y: -3, name: "Mutant Vat", boss: 'mutant' }, // North-East
    { id: 33, x: -9, y: -3, name: "Control Room" },     // West
    { id: 34, x: -10, y: -1, name: "Server Farm" },     // South-West
    { id: 35, x: -10, y: 1, name: "The Core" },         // South
    { id: 36, x: -11, y: 3, name: "Omega Factory", boss: 'boss' } // South-West
];

factoryNodes.forEach((n) => {
    // Đã sửa: dangerLevel = n.id
    addNode({ ...n, type: n.boss ? 'boss' : 'combat', biome: 'industrial', dangerLevel: n.id, connections: [], boss: n.boss as any });
});
connect(0, 25);
for(let i=0; i<factoryNodes.length-1; i++) connect(factoryNodes[i].id, factoryNodes[i+1].id);


// 4. INFERNO (The Spike - South)
const fireNodes = [
    { id: 37, x: 0, y: 2, name: "Ash Lands" },          // South
    { id: 38, x: -1, y: 3, name: "Basalt Path" },       // South-West
    { id: 39, x: -2, y: 4, name: "Lava Flow" },         // South-West
    { id: 40, x: -1, y: 5, name: "Magma Chamber", boss: 'mini' }, // South-East
    { id: 41, x: 1, y: 5, name: "Obsidian Plain" },     // East
    { id: 42, x: 2, y: 4, name: "Fire Pits" },          // North-East
    { id: 43, x: 3, y: 3, name: "Burning Fields" },     // North-East
    { id: 44, x: 4, y: 4, name: "Dragon's Maw", boss: 'mini' }, // South-East
    { id: 45, x: 5, y: 5, name: "Cinder Cone" },        // South-East
    { id: 46, x: 4, y: 6, name: "Ember Valley" },       // South-West
    { id: 47, x: 2, y: 7, name: "Hell's Gate" },        // South-West
    { id: 48, x: 0, y: 7, name: "Volcano Core", boss: 'boss' } // West
];

fireNodes.forEach((n) => {
    // Đã sửa: dangerLevel = n.id
    addNode({ ...n, type: n.boss ? 'boss' : 'combat', biome: 'volcano', dangerLevel: n.id, connections: [], boss: n.boss as any });
});
connect(0, 37);
for(let i=0; i<fireNodes.length-1; i++) connect(fireNodes[i].id, fireNodes[i+1].id);


// 5. HIDDEN ZONES
addNode({ id: 49, x: 8, y: -6, name: "The Void", type: 'treasure', biome: 'swamp', dangerLevel: 80, connections: [], locked: true });
addNode({ id: 50, x: -8, y: -6, name: "Dev Room", type: 'quest', biome: 'industrial', dangerLevel: 99, connections: [], locked: true });
addNode({ id: 51, x: 9, y: 6, name: "Secret Garden", type: 'treasure', biome: 'forest', dangerLevel: 10, connections: [], locked: true });
addNode({ id: 52, x: -9, y: 6, name: "Testing Ground", type: 'combat', biome: 'plains', dangerLevel: 5, connections: [], locked: true });


export const WorldMapData = {
    getNodes: () => NODES,
    getNode: (id: number) => NODES[id],
    getNodeByGrid: (x: number, y: number) => Object.values(NODES).find(n => n.x === x && n.y === y)
};
