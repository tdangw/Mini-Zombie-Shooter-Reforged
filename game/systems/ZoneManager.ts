
import { CONFIG, TAU } from '../../constants';
import { Zombie } from '../entities/Zombie';
// Fix: Use character/Player to unify the Player class across the game systems
import { Player } from '../character/Player';
import { ZoneConfig, DecorationConfig, WeatherType, BiomeType } from '../zones/ZoneTypes';
import { ZoneHome } from '../zones/ZoneHome';
import { Zone1 } from '../zones/Zone1'; 
import { Zone2 } from '../zones/Zone2'; 
import { Zone3 } from '../zones/Zone3'; 
import { Zone4 } from '../zones/Zone4'; 
import { Zone5 } from '../zones/Zone5'; 
import { ZombieVariant } from './ZombieManager';
import { EntityManager } from './EntityManager';
import { LootEntity } from '../entities/LootEntity';
import { NPC } from '../entities/NPC';
import { Decoration } from '../entities/Decoration';
import { BombProjectile, MedicDrone, SentryTurret, Decoy } from '../entities/SkillEntities';
import { WorldMapData, MapNodeDef } from '../data/WorldMapData';

export type Direction8 = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

interface ZombiePackData {
    id: string; homeX: number; homeY: number; leaderVariant: ZombieVariant; minionVariant: ZombieVariant; dangerLevel: number; leaderId: string | null; 
}

interface ZoneSnapshot {
    packs: ZombiePackData[]; zombies: Zombie[]; loot: LootEntity[]; npcs: NPC[]; decorations: Decoration[]; bombs: BombProjectile[]; drones: MedicDrone[]; turrets: SentryTurret[]; decoys: Decoy[]; gameTime: number; bossTimer: number; miniBossTimer: number; isBossAlive: boolean; isMiniBossAlive: boolean; timestamp: number;
}

const BASE_TO_LEADER_MAPPING: Partial<Record<ZombieVariant, ZombieVariant>> = {
    'walker': 'gravewalker',
    'runner': 'bloodrunner',
    'tank': 'ironclad',
    'healer': 'apostle',
    'ghost': 'phantom',
    'sniper': 'overwatch',
    'bomber': 'demolisher',
    'commando': 'vanguard'
};

class ZombiePack {
    id: string; homeX: number; homeY: number; leaderVariant: ZombieVariant; minionVariant: ZombieVariant;
    totalCapacity: number = 11; activeMembers: Zombie[] = []; currentLeaderId: string | null = null; dangerLevel: number; respawnQueue: { timer: number, forceLeader: boolean }[] = [];
    constructor(x: number, y: number, leader: ZombieVariant, minion: ZombieVariant, danger: number, id?: string) {
        this.id = id || Math.random().toString(36).substr(2, 9); this.homeX = x; this.homeY = y; this.leaderVariant = leader; this.minionVariant = minion; this.dangerLevel = danger;
    }
    serialize(): ZombiePackData { return { id: this.id, homeX: this.homeX, homeY: this.homeY, leaderVariant: this.leaderVariant, minionVariant: this.minionVariant, dangerLevel: this.dangerLevel, leaderId: this.currentLeaderId }; }
    update(dt: number, entityManager: EntityManager, onSpawn: (z: Zombie) => void) {
        this.activeMembers = this.activeMembers.filter(z => z.active);
        if (this.currentLeaderId) { if (!this.activeMembers.some(z => z.uuid === this.currentLeaderId)) this.currentLeaderId = null; }
        for (let i = this.respawnQueue.length - 1; i >= 0; i--) { const item = this.respawnQueue[i]; item.timer -= dt; if (item.timer <= 0) { this.spawnMember(onSpawn, item.forceLeader); this.respawnQueue.splice(i, 1); } }
        const missing = this.totalCapacity - (this.activeMembers.length + this.respawnQueue.length);
        if (missing > 0) {
            const needsLeader = this.currentLeaderId === null && !this.respawnQueue.some(q => q.forceLeader);
            if (needsLeader) this.respawnQueue.push({ timer: 0.1, forceLeader: true }); else this.respawnQueue.push({ timer: 0.1 + Math.random() * 0.5, forceLeader: false });
        }
    }
    notifyDeath(zombie: Zombie) {
        this.activeMembers = this.activeMembers.filter(z => z !== zombie); if (zombie.uuid === this.currentLeaderId) this.currentLeaderId = null;
        if (zombie.isPackLeader) this.respawnQueue.push({ timer: 30.0, forceLeader: true }); else this.respawnQueue.push({ timer: 15.0, forceLeader: false });
    }
    private spawnMember(onSpawn: (z: Zombie) => void, forceLeader: boolean) {
        let variant = this.minionVariant; if (forceLeader) variant = this.leaderVariant;
        const angle = Math.random() * TAU; const dist = Math.random() * 80; const x = this.homeX + Math.cos(angle) * dist; const y = this.homeY + Math.sin(angle) * dist;
        const zombie = new Zombie(x, y, this.dangerLevel, false, 2, variant); zombie.packId = this.id; zombie.spawnX = this.homeX; zombie.spawnY = this.homeY;
        if (forceLeader) { zombie.isPackLeader = true; this.currentLeaderId = zombie.uuid; zombie.maxHp = Math.round(zombie.maxHp * 2.5); zombie.hp = zombie.maxHp; zombie.radius *= 1.2; zombie.score *= 3; }
        this.activeMembers.push(zombie); onSpawn(zombie);
    }
}

export class ZoneManager {
  currentZone: ZoneConfig; gameTime: number = 0; bossTimer: number = 0; miniBossTimer: number = 0; isBossAlive: boolean = false; isMiniBossAlive: boolean = false; private _cachedTotalWeight: number = 0; private savedZones: Map<number, ZoneSnapshot> = new Map(); activePacks: ZombiePack[] = [];
  constructor() { this.currentZone = ZoneHome; this.reset(); }
  static getNeighbors8(id: number): Record<Direction8, number | null> {
      const current = WorldMapData.getNode(id); const neighbors: Record<Direction8, number | null> = { N: null, NE: null, E: null, SE: null, S: null, SW: null, W: null, NW: null };
      if (!current || !current.connections) return neighbors;
      current.connections.forEach(neighborId => {
          const neighbor = WorldMapData.getNode(neighborId); if (!neighbor) return;
          const deg = Math.atan2(neighbor.y - current.y, neighbor.x - current.x) * (180 / Math.PI);
          if (deg >= -22.5 && deg < 22.5) neighbors.E = neighborId; else if (deg >= 22.5 && deg < 67.5) neighbors.SE = neighborId; else if (deg >= 67.5 && deg < 112.5) neighbors.S = neighborId; else if (deg >= 112.5 && deg < 157.5) neighbors.SW = neighborId; else if (deg >= 157.5 || deg < -157.5) neighbors.W = neighborId; else if (deg >= -157.5 && deg < -112.5) neighbors.NW = neighborId; else if (deg >= -112.5 && deg < -67.5) neighbors.N = neighborId; else if (deg >= -67.5 && deg < -22.5) neighbors.NE = neighborId;
      });
      return neighbors;
  }
  static getZoneConfig(id: number): ZoneConfig {
      if (id === 0) return ZoneHome; if (id === 1) return { ...Zone1, ...ZoneManager.getMapOverrides(1) }; if (id === 2) return { ...Zone2, ...ZoneManager.getMapOverrides(2) }; if (id === 3) return { ...Zone3, ...ZoneManager.getMapOverrides(3) }; if (id === 4) return { ...Zone4, ...ZoneManager.getMapOverrides(4) }; if (id === 5) return { ...Zone5, ...ZoneManager.getMapOverrides(5) };
      const node = WorldMapData.getNode(id); if (node) return ZoneManager.generateFromNode(node);
      return ZoneManager.generateFromNode({ id, x:99, y:99, name: `Unknown Zone ${id}`, type: 'combat', biome: 'plains', dangerLevel: id, connections: [] });
  }
  static getMapOverrides(id: number): Partial<ZoneConfig> { const node = WorldMapData.getNode(id); return node ? { name: node.name, dangerLevel: node.dangerLevel, biome: node.biome } : {}; }
  static getZonesForEnemy(variant: ZombieVariant): number[] {
      const results: Set<number> = new Set(); const nodes = WorldMapData.getNodes(); const minionVariantsLedByThis: ZombieVariant[] = [];
      for (const [minion, leader] of Object.entries(BASE_TO_LEADER_MAPPING)) { if (leader === variant) minionVariantsLedByThis.push(minion as ZombieVariant); }
      Object.values(nodes).forEach(node => {
          const config = ZoneManager.getZoneConfig(node.id);
          if (config.bossConfig?.variant === variant || config.miniBossConfig?.variant === variant) { results.add(node.id); return; }
          if (config.spawnWeights?.some(spawn => spawn.variant === variant || minionVariantsLedByThis.includes(spawn.variant))) results.add(node.id);
      });
      return Array.from(results).sort((a, b) => a - b).slice(0, 16);
  }
  static getProceduralSpawnWeights(biome: BiomeType, danger: number, zoneId: number) {
      const weights = [{ variant: 'walker' as ZombieVariant, weight: 0.5, minTier: 2, maxActive: 100 }];
      switch (biome) {
          case 'forest': weights.push({ variant: 'runner' as ZombieVariant, weight: 0.4, minTier: 2, maxActive: 30 }); if (danger >= 3) weights.push({ variant: 'healer' as ZombieVariant, weight: 0.1, minTier: 2, maxActive: 5 }); break;
          case 'industrial': weights.push({ variant: 'tank' as ZombieVariant, weight: 0.3, minTier: 2, maxActive: 10 }); weights.push({ variant: 'bomber' as ZombieVariant, weight: 0.2, minTier: 2, maxActive: 10 }); break;
          case 'snow': weights.push({ variant: 'ghost' as ZombieVariant, weight: 0.3, minTier: 2, maxActive: 20 }); weights.push({ variant: 'sniper' as ZombieVariant, weight: 0.2, minTier: 2, maxActive: 8 }); break;
          case 'volcano': weights.push({ variant: 'tank' as ZombieVariant, weight: 0.3, minTier: 2, maxActive: 15 }); weights.push({ variant: 'bomber' as ZombieVariant, weight: 0.3, minTier: 2, maxActive: 20 }); weights.push({ variant: 'runner' as ZombieVariant, weight: 0.2, minTier: 2, maxActive: 30 }); break;
          case 'swamp': weights.push({ variant: 'ghost' as ZombieVariant, weight: 0.4, minTier: 2, maxActive: 25 }); weights.push({ variant: 'healer' as ZombieVariant, weight: 0.2, minTier: 2, maxActive: 8 }); break;
      }
      return weights;
  }
  static generateFromNode(node: MapNodeDef): ZoneConfig {
      const danger = node.dangerLevel; const w = node.type === 'boss' ? 1500 : 3000; const h = node.type === 'boss' ? 1500 : 2000;
      let weather: WeatherType = 'clear'; if (node.biome === 'forest') weather = Math.random() > 0.7 ? 'rain' : 'clear'; else if (node.biome === 'snow') weather = 'snow'; else if (node.biome === 'industrial') weather = Math.random() > 0.5 ? 'storm' : 'rain'; else if (node.biome === 'swamp') weather = 'acid_rain';
      const weights = ZoneManager.getProceduralSpawnWeights(node.biome, danger, node.id); const decorations: DecorationConfig[] = [];
      for(let i=0; i<(node.type === 'boss' ? 10 : 40); i++) {
          let type: any = 'rock'; if (node.biome === 'forest') type = Math.random() > 0.3 ? 'tree' : 'grass'; else if (node.biome === 'snow') type = Math.random() > 0.5 ? 'rock' : 'fence'; else if (node.biome === 'industrial') type = Math.random() > 0.5 ? 'wall' : 'rubble'; else if (node.biome === 'swamp') type = Math.random() > 0.5 ? 'tree' : 'grass';
          let dx = Math.random() * w, dy = Math.random() * h; if (Math.abs(dx - w/2) > 300 || Math.abs(dy - h/2) > 300) decorations.push({ x: dx, y: dy, type: type, scale: 1 + Math.random() * 0.5 });
      }
      return { id: node.id, name: node.name, dangerLevel: danger, maxZombies: 200, spawnRate: Math.max(0.2, 0.8 - (danger * 0.01)), worldWidth: w, worldHeight: h, weather, biome: node.biome, spawnWeights: weights, miniBossConfig: node.type === 'combat' && danger > 0 ? { interval: Math.max(30, 90 - danger), variant: 'mini' as ZombieVariant } : undefined, bossConfig: node.boss ? { interval: 10, variant: node.boss } : undefined, gridX: node.x, gridY: node.y, decorations, dynamicWeather: true };
  }
  reset() { this.gameTime = 0; this.bossTimer = 0; this.miniBossTimer = 0; this.isBossAlive = false; this.isMiniBossAlive = false; this.updateCachedWeight(); }
  clearSavedStates() { this.savedZones.clear(); }
  setZone(level: number) { this.currentZone = ZoneManager.getZoneConfig(level); this.updateCachedWeight(); this.activePacks = []; this.generatePacks(); this.isMiniBossAlive = false; this.isBossAlive = false; this.miniBossTimer = 0; this.bossTimer = 0; }
  private generatePacks() {
      if (this.activePacks.length > 0) return; const config = this.currentZone; if (config.maxZombies <= 0) return;
      for(let i=0; i<12; i++) {
          let cx = 100 + Math.random() * (config.worldWidth - 200), cy = 100 + Math.random() * (config.worldHeight - 200);
          if (Math.hypot(cx - config.worldWidth/2, cy - config.worldHeight/2) > 500) {
              const minionType = this.pickVariant(); if (!minionType) continue;
              this.activePacks.push(new ZombiePack(cx, cy, BASE_TO_LEADER_MAPPING[minionType] || minionType, minionType, config.dangerLevel));
          }
      }
  }
  saveZoneState(zoneId: number, em: EntityManager) { this.savedZones.set(zoneId, { packs: this.activePacks.map(p => p.serialize()), zombies: [...em.zombies], loot: [...em.loot], npcs: [...em.npcs], decorations: [...em.decorations], bombs: [...em.bombs], drones: [...em.drones], turrets: [...em.turrets], decoys: [...em.decoys], gameTime: this.gameTime, bossTimer: this.bossTimer, miniBossTimer: this.miniBossTimer, isBossAlive: this.isBossAlive, isMiniBossAlive: this.isMiniBossAlive, timestamp: Date.now() }); }
  loadZoneState(zoneId: number, em: EntityManager): boolean {
      const snap = this.savedZones.get(zoneId); if (!snap) { this.reset(); return false; }
      const delta = (Date.now() - snap.timestamp) / 1000; this.gameTime = snap.gameTime + delta; this.bossTimer = snap.bossTimer; this.miniBossTimer = snap.miniBossTimer; this.isBossAlive = snap.isBossAlive; this.isMiniBossAlive = snap.isMiniBossAlive;
      em.zombies = snap.zombies; em.npcs = snap.npcs; em.decorations = snap.decorations; em.bombs = snap.bombs; em.drones = snap.drones; em.turrets = snap.turrets; em.decoys = snap.decoys; em.loot = snap.loot.filter(l => (l.life -= delta) > 0);
      this.activePacks = snap.packs.map(d => { const p = new ZombiePack(d.homeX, d.homeY, d.leaderVariant, d.minionVariant, d.dangerLevel, d.id); p.currentLeaderId = d.leaderId; return p; });
      em.zombies.forEach(z => { if (!z.active || z.isBoss) return; const pack = this.activePacks.find(p => p.id === z.packId); if (pack) pack.activeMembers.push(z); });
      return true;
  }
  private updateCachedWeight() { this._cachedTotalWeight = this.currentZone.spawnWeights?.reduce((sum, w) => sum + w.weight, 0) || 0; }
  update(dt: number, currentZombies: Zombie[], player: Player, onSpawn: (z: Zombie) => void) {
    this.gameTime += dt; this.isBossAlive = currentZombies.some(z => z.active && z.tier === 0); this.isMiniBossAlive = currentZombies.some(z => z.active && z.tier === 1);
    if (!this.isMiniBossAlive && this.currentZone.miniBossConfig) this.miniBossTimer += dt; if (!this.isBossAlive && this.currentZone.bossConfig) this.bossTimer += dt;
    this.activePacks.forEach(pack => pack.update(dt, {} as any, onSpawn));
    
    // Logic Spawn Boss với tọa độ cố định
    if (this.currentZone.miniBossConfig && this.miniBossTimer >= this.currentZone.miniBossConfig.interval && !this.isMiniBossAlive) { 
        this.spawnZombieLogical(player, this.currentZone.dangerLevel, 1, onSpawn, this.currentZone.miniBossConfig);
        this.isMiniBossAlive = true; this.miniBossTimer = 0; 
    }
    if (this.currentZone.bossConfig && this.bossTimer >= this.currentZone.bossConfig.interval && !this.isBossAlive) { 
        this.spawnZombieLogical(player, this.currentZone.dangerLevel, 0, onSpawn, this.currentZone.bossConfig);
        this.isBossAlive = true; this.bossTimer = 0; 
    }
  }
  notifyZombieDeath(z: Zombie) { if (z.packId) this.activePacks.find(p => p.id === z.packId)?.notifyDeath(z); if (z.tier === 1) this.isMiniBossAlive = false; if (z.tier === 0) this.isBossAlive = false; }
  private pickVariant(): ZombieVariant | null {
        if (!this.currentZone.spawnWeights?.length) return null;
        let cumulative = 0; const roll = Math.random() * this._cachedTotalWeight;
        for (const w of this.currentZone.spawnWeights) { cumulative += w.weight; if (roll <= cumulative) return w.variant; }
        return this.currentZone.spawnWeights[0].variant;
  }
  onBossDeath() { this.isBossAlive = false; this.bossTimer = 0; }

  private spawnZombieLogical(player: Player, difficulty: number, tier: number, onSpawn: (z: Zombie) => void, config: { variant: ZombieVariant, spawnX?: number, spawnY?: number }) {
    let x, y;
    if (config.spawnX !== undefined && config.spawnY !== undefined) {
        // Spawn tại tọa độ cố định (vd: trong hang đá)
        x = config.spawnX;
        y = config.spawnY;
    } else {
        // Spawn ngẫu nhiên quanh người chơi
        x = player.x + Math.cos(Math.random()*TAU) * 600;
        y = player.y + Math.sin(Math.random()*TAU) * 600;
    }
    onSpawn(new Zombie(Math.max(50, Math.min(this.currentZone.worldWidth-50, x)), Math.max(50, Math.min(this.currentZone.worldHeight-50, y)), difficulty, tier < 2, tier, config.variant));
  }
}
