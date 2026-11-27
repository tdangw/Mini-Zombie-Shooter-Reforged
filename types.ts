
export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  INVENTORY = 'INVENTORY',
  SKILLS = 'SKILLS',
  CHARACTER = 'CHARACTER',
  EQUIPMENT = 'EQUIPMENT',
  NPC_DIALOG = 'NPC_DIALOG',
  SHOP = 'SHOP',
  MAP = 'MAP'
}

export enum VehicleType {
  SPEEDSTER = 'SPEEDSTER',
  TANK = 'TANK',
  MECH = 'MECH'
}

export interface Point {
  x: number;
  y: number;
}

export interface Vector extends Point {
  vx?: number;
  vy?: number;
}

export interface BuybackEntry {
    item: ItemData;
    count: number;
    price: number; // Unit sell price
    soldAt: number; // Timestamp
}

export interface GameStats {
  name: string;
  vehicleType: VehicleType;
  score: number;
  wave: number;
  maxWaveReached: number; // For World Map progression
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  // New Zombie Points
  zp: number;
  maxZp: number;
  
  exp: number;
  maxExp: number;
  level: number;
  currency: number;
  
  skillPoints: number; 
  statPoints: number; // New Stat Points
  
  damage: number;
  defense: number;
  speed: number;
  critRate: number;
  critDamage: number; // New: Multiplier (e.g. 1.5 = 150%)
  attackSpeed: number; // New: Multiplier (e.g. 1.0 = 100%)
  lifeSteal: number; // New: Percentage (e.g. 0.05 = 5%)
  armorPen: number; // New: Percentage (e.g. 0.2 = 20%)
  
  // 0.0 to 1.0 progress for Auto Aim MP consumption
  autoTimer: number;

  activeBuffs: { name: string, color: string, duration: number, description: string }[];
  
  unlockedPages: number; // Inventory pages
  
  // Track last death for teleport item
  lastDeathPos?: { x: number, y: number, mapLevel: number };
  
  // Crafting System
  craftingLuck: number; // Percentage bonus to crafting success
  upgradeLuck: number; // New: Pity bonus for equipment upgrades
  
  // Shop System
  buybackItems: BuybackEntry[]; // New

  // UI Positioning
  minimapHeight?: number;

  // Debug / Performance
  fps?: number;
  entityCount?: number;
  zombieCount?: number;
  showFps?: boolean;
}

export enum SkillType {
  // Row 1 (Tactical)
  BEAM = 'Photon',
  SHOCK = 'Shock',
  ARC = 'Arc',
  SHIELD = 'Shield',
  BOMB = 'Bomb',
  MEDIC = 'Medic',
  TURRET = 'Turret',
  
  // Row 2 (Advanced)
  DASH = 'Dash', 
  MISSILE = 'Missile',
  FROST_ORBIT = 'FrostOrb',
  FIREBALL = 'Fireball',
  BLACKHOLE = 'Gravity',
  CLEAVE = 'Cleave',
  STATIC = 'Static',
  FIRE_ORBIT = 'FireOrb',

  // Row 3 (Expert)
  SNIPE = 'Snipe',
  REFLECT = 'Reflect',
  VORTEX = 'Vortex',
  MULTISHOT = 'Multi',
  TIMESTOP = 'TimeStop',
  METEOR = 'Meteor',
  SUMMON = 'Skeleton'
}

export interface SkillInfo {
  id: SkillType;
  name: string;
  cooldown: number;
  cooldownLeft: number;
  manaCost: number;
  zpCost?: number; // New cost for Ultimates
  type: 'attack' | 'support' | 'summon' | 'ultimate';
  description: string;
  autoCast?: boolean;
  
  // UI Details
  baseDamage?: number;
  targetType?: string; // e.g. "AoE", "Single", "Buff"

  // Progression
  level: number; // 0 = Locked
  maxLevel: number;
}

export enum ItemCategory {
  INSTANT = 'INSTANT', 
  CONSUMABLE = 'CONSUMABLE',
  CURRENCY = 'CURRENCY',
  EQUIPMENT = 'EQUIPMENT',
  MATERIAL = 'MATERIAL',
  SOULSTONE = 'SOULSTONE' // New
}

export enum ItemRarity {
  COMMON = 'COMMON',
  RARE = 'RARE',
  EPIC = 'EPIC',
  LEGENDARY = 'LEGENDARY',
  MYTHICAL = 'MYTHICAL',
  DIVINE = 'DIVINE'
}

export interface ItemStats {
    damage?: number;
    defense?: number;
    hp?: number;
    mp?: number;
    speed?: number;
    // Fix: Added critRate to allow equipment to boost critical hit chance
    critRate?: number; // Integer percentage (e.g. 5 = +5%)
    critDamage?: number; // Integer percentage (e.g. 50 = +50%)
    attackSpeed?: number; // Integer percentage (e.g. 10 = +10%)
    lifeSteal?: number; // Integer percentage (e.g. 5 = 5%)
    armorPen?: number; // Integer percentage (e.g. 10 = 10%)
}

export interface ItemData {
  id: string;
  name: string;
  category: ItemCategory;
  color: string;
  description: string;
  price?: number;
  sellPrice?: number;
  maxStack?: number; // 1 for equipment, 999 for others
  effect?: (game: any) => void;
  value?: number; // For currency/xp/potions
  
  // Equipment Specifics
  equipmentSlot?: 'main_gun' | 'chassis' | 'engine' | 'radar' | 'tires' | 'core' | 'chip' | 'aux';
  stats?: ItemStats;
  randomStats?: ItemStats; // New: RNG Stats added on drop/craft
  rarity?: ItemRarity; // New: Rarity Tier
  upgradeLevel?: number; // Current upgrade level (+1, +2...)
  
  // Durability System
  currentDurability?: number;
  maxDurability?: number;
  
  // Awakening / Star System
  starLevel?: number; // 0 to 5 Stars
  isAwakened?: boolean; // Legacy flag, now computed from starLevel > 0
  sockets?: number; // Total Socket slots (Equal to starLevel)
  socketedItems?: ItemData[]; // Items currently in sockets

  // Visuals (Code Generated)
  drawType: 'circle' | 'rect' | 'flask' | 'box' | 'sword' | 'club' | 'armor' | 'food' | 'orb' | 'coin' | 'gun' | 'radar' | 'tire' | 'engine' | 'chip' | 'device' | 'material' | 'gem' | 'injector' | 'catalyst' | 'core'; 
  
  // Dynamic System Properties
  inShop?: boolean; // If true, automatically appears in Shop
  lootWeight?: number; // Relative weight for random drops. 0 or undefined = no random drop.
  
  // Elemental
  damageType?: 'physical' | 'fire' | 'ice' | 'shock' | 'poison';
  effectChance?: number; // Chance to proc damageType status (0.0 to 1.0)
}

export interface InventorySlot {
  item: ItemData;
  count: number;
}

export interface EquipmentSlot {
    id: string; 
    name: string;
    item: ItemData | null;
}
