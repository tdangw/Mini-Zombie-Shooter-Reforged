
import { CONFIG, TAU } from '../constants';
import { GameState, GameStats, SkillType, ItemCategory, ItemData, VehicleType, ItemRarity, BuybackEntry } from '../types';
import { InputHandler } from './core/InputHandler';
import { Camera } from './core/Camera';
import { EventBus } from './core/EventBus';
import { System } from './core/System';
import { Player } from './character/Player';
import { Zombie } from './entities/Zombie';
import { Bullet, Spark, TextFloater, ExplosionEffect, FrostEffect, PoisonCloud, BlackHoleEffect, OrbitEffect, LevelUpEffect, WarpEffect } from './entities/Particles';
import { BombProjectile, MedicDrone, SentryTurret, Decoy } from './entities/SkillEntities';
import { LootEntity } from './entities/LootEntity';
import { Entity } from './entities/Entity';
import { ZoneManager } from './systems/ZoneManager';
import { LootManager } from './systems/LootManager';
import { SkillSystem } from './systems/SkillSystem';
import { MapSystem } from './systems/MapSystem';
import { EntityManager } from './systems/EntityManager';
import { CollisionSystem } from './systems/CollisionSystem';
import { LevelSystem } from './systems/LevelSystem';
import { QuestSystem, Quest } from './systems/QuestSystem';
import { EnvironmentSystem } from './systems/EnvironmentSystem';
import { UpgradeSystem } from './systems/UpgradeSystem';
import { InventorySystem } from './systems/InventorySystem'; 
import { NPC } from './entities/NPC';
import { ItemManager } from './systems/ItemManager';
import { Decoration } from './entities/Decoration';
import { WorldMapData } from './data/WorldMapData';
import { CharacterSaveData, SaveManager } from './systems/SaveManager';

interface MenuScene {
    scenery: { type: 'tree' | 'rock' | 'grass', x: number, y: number, size: number, color: string }[];
    pathPoints: { x: number, y: number }[];
    actors: (Player | Zombie)[];
}

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  input: InputHandler;
  camera: Camera;
  events: EventBus;
  
  worldWidth: number = CONFIG.WORLD_WIDTH;
  worldHeight: number = CONFIG.WORLD_HEIGHT;

  systems: System[] = [];
  
  zoneManager: ZoneManager;
  lootManager: LootManager;
  skillSystem: SkillSystem;
  mapSystem: MapSystem;
  entityManager: EntityManager;
  collisionSystem: CollisionSystem;
  questSystem: QuestSystem;
  environmentSystem: EnvironmentSystem;
  upgradeSystem: UpgradeSystem;
  inventorySystem: InventorySystem; 
  
  state: GameState = GameState.MENU;
  stats: GameStats = { 
      name: "Hero", vehicleType: VehicleType.SPEEDSTER,
      score: 0, wave: 1, maxWaveReached: 1, hp: 60, maxHp: 60, mp: 30, maxMp: 30, zp: 0, maxZp: 10000, 
      currency: 0, 
      exp: 0, maxExp: CONFIG.LEVEL_BASE_XP, level: 1,
      damage: 20, defense: 5, speed: CONFIG.PLAYER_SPEED, critRate: 0.05, critDamage: 1.5, attackSpeed: 1.0, lifeSteal: 0, armorPen: 0, activeBuffs: [], skillPoints: 0, statPoints: 3, autoTimer: 0, unlockedPages: 1,
      craftingLuck: 0, upgradeLuck: 0, buybackItems: [], fps: 0, entityCount: 0, zombieCount: 0, showFps: false, minimapHeight: 180
  };
  
  player: Player;
  saveId: string | null = null; 
  
  get zombies() { return this.entityManager.zombies; }
  get bullets() { return this.entityManager.bullets; }
  get bombs() { return this.entityManager.bombs; }
  get drones() { return this.entityManager.drones; }
  get turrets() { return this.entityManager.turrets; }
  get loot() { return this.entityManager.loot; }
  get effects() { return this.entityManager.effects; }
  get sparks() { return this.entityManager.sparks; }
  get orbits() { return this.entityManager.orbits; }
  get blackHoles() { return this.entityManager.blackHoles; }
  get npcs() { return this.entityManager.npcs; }
  get decorations() { return this.entityManager.decorations; }
  
  lastTime: number = 0;
  autoAim: boolean = false; 
  autoCostTimer: number = 0; 
  shake: number = 0;
  bloom: number = 0;
  timeScale: number = 1.0;
  
  fps: number = 0;
  showFps: boolean = false;
  
  mapLevel: number = 1; 
  portalTriggered: boolean = false;
  
  isSpectating: boolean = false;
  
  menuScene: MenuScene = { scenery: [], pathPoints: [], actors: [] };

  onStatsUpdate: (stats: GameStats, quest?: Quest | null, forecast?: string | null) => void;
  onStateChange: (state: GameState) => void;
  onPortalEnter?: (targetMapLevel: number) => void;
  onEntityInspect?: (entity: Zombie | Decoration | LootEntity | null) => void;
  onEntityHover?: (entity: Zombie | Decoration | LootEntity | null) => void;
  
  debugLogged: boolean = false;

  constructor(
      canvas: HTMLCanvasElement, 
      onStatsUpdate: (s: GameStats, q?: Quest | null, f?: string | null) => void, 
      onStateChange: (state: GameState) => void,
      onPortalEnter?: (targetMapLevel: number) => void,
      onEntityInspect?: (entity: Zombie | Decoration | LootEntity | null) => void,
      onEntityHover?: (entity: Zombie | Decoration | LootEntity | null) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.input = new InputHandler(canvas);
    this.camera = new Camera(CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    this.events = new EventBus();
    
    this.onStatsUpdate = onStatsUpdate;
    this.onStateChange = onStateChange;
    this.onPortalEnter = onPortalEnter;
    this.onEntityInspect = onEntityInspect;
    this.onEntityHover = onEntityHover;

    this.player = new Player(CONFIG.WORLD_WIDTH / 2, CONFIG.WORLD_HEIGHT / 2);

    this.zoneManager = new ZoneManager();
    this.lootManager = new LootManager();
    this.entityManager = new EntityManager(this);
    this.collisionSystem = new CollisionSystem(this);
    this.skillSystem = new SkillSystem(this);
    this.mapSystem = new MapSystem(this);
    this.questSystem = new QuestSystem(this);
    this.environmentSystem = new EnvironmentSystem(this);
    this.upgradeSystem = new UpgradeSystem(this);
    this.inventorySystem = new InventorySystem(this); 

    this.initMenuBackground();

    this.resize();
    window.addEventListener('resize', () => this.resize());
    
    this.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.handleRightClick(e);
    });

    requestAnimationFrame(this.loop.bind(this));
  }
  
  /**
   * Lấy thực thể tại tọa độ chuột.
   * isPrecision: Nếu true (giữ Ctrl), thuật toán sẽ ưu tiên tìm đối tượng gần nhất tuyệt đối
   * trong bán kính nhỏ, bỏ qua hệ thống tính điểm loại thực thể.
   */
  private getEntityAt(mx: number, my: number, isPrecision: boolean = false): Zombie | Decoration | LootEntity | NPC | null {
      const candidates: { entity: any, score: number }[] = [];
      // Chế độ chính xác (Precision) dùng bán kính nhỏ hơn nhưng nhạy hơn với vị trí click chuột
      const CLICK_THRESHOLD = isPrecision ? 40 : 80; 

      const addCandidate = (entity: any, basePriority: number, radBonus: number = 0) => {
          const dx = entity.x - mx;
          const dy = entity.y - my;
          const dist = Math.hypot(dx, dy);
          
          // Trong chế độ chính xác, bán kính nhận diện dựa sát vào kích thước thật của vật thể
          const checkRad = isPrecision 
            ? Math.max(CLICK_THRESHOLD, (entity.radius || 15) + 5)
            : Math.max(CLICK_THRESHOLD, (entity.radius || 0) + radBonus);
          
          if (dist < checkRad) {
              // Nếu là Precision Mode, Priority là như nhau (ưu tiên duy nhất khoảng cách)
              const priority = isPrecision ? 1 : basePriority;
              const score = (priority * 1000) - dist;
              candidates.push({ entity, score });
          }
      };

      // 1. Loot (Priority 10)
      for (const l of this.loot) if (l.active) addCandidate(l, 10, 40);

      // 2. NPC (Priority 9)
      for (const npc of this.npcs) addCandidate(npc, 9, 30);

      // 3. Boss (Priority 8)
      for (const z of this.zombies) {
          if (!z.active) continue;
          addCandidate(z, z.isBoss ? 8 : 7, 25);
      }

      // 4. Decoration (Priority 5 cho Cây/Đá, 4 cho Cỏ/Sỏi)
      for (const d of this.decorations) {
          if (d.isDestroyed) continue;
          let p = 5;
          let bonus = 15;
          if (d.type === 'tree') { 
              bonus = d.radius * 1.5; 
          } else if (d.radius === 0) { 
              p = 4;
              bonus = 35; 
          }
          addCandidate(d, p, bonus);
      }

      if (candidates.length === 0) return null;
      candidates.sort((a, b) => b.score - a.score);
      return candidates[0].entity;
  }

  private handleRightClick(e: MouseEvent) {
      if (this.state !== GameState.PLAYING) return;
      
      const r = this.canvas.getBoundingClientRect();
      const mx = (e.clientX - r.left) * (this.canvas.width / r.width) + this.camera.x;
      const my = (e.clientY - r.top) * (this.canvas.height / r.height) + this.camera.y;

      // Kiểm tra phím Ctrl để kích hoạt chế độ dò chính xác tuyệt đối
      const found = this.getEntityAt(mx, my, e.ctrlKey);
      
      if (found instanceof NPC) {
          if (this.onEntityInspect) this.onEntityInspect(null);
          return;
      }

      if (this.onEntityInspect) {
          this.onEntityInspect(found as any);
      }
  }

  addSystem(system: System) {
      system.init();
      this.systems.push(system);
  }
  
  initMenuBackground() {
      const w = CONFIG.CANVAS_WIDTH;
      const h = CONFIG.CANVAS_HEIGHT;
      this.menuScene.actors = [];
      this.menuScene.scenery = [];
      this.menuScene.pathPoints = [{ x: -50, y: h * 0.8 }, { x: w * 0.4, y: h * 0.9 }, { x: w * 0.6, y: h * 0.4 }, { x: w + 50, y: h * 0.3 }];
      
      for(let i=0; i<60; i++) {
          const typeRand = Math.random();
          let type: any = 'grass';
          let size = 2 + Math.random() * 3;
          let color = '#14532d'; 
          if (typeRand > 0.7) { type = 'tree'; size = 30 + Math.random() * 40; color = '#064e3b'; } 
          else if (typeRand > 0.5) { type = 'rock'; size = 15 + Math.random() * 20; color = '#334155'; }
          const x = Math.random() * w; const y = Math.random() * h;
          if (Math.abs(x - w/2) > 200 || Math.abs(y - h/2) > 100) this.menuScene.scenery.push({ type, x, y, size, color });
      }
      this.menuScene.scenery.sort((a, b) => a.y - b.y);
      
      const p1 = new Player(w * 0.25, h * 0.65); 
      p1.initializeClass("SPEEDY", VehicleType.SPEEDSTER); 
      p1.angle = -0.4; 
      this.menuScene.actors.push(p1);
      
      const p2 = new Player(w * 0.15, h * 0.75); 
      p2.initializeClass("HEAVY", VehicleType.TANK); 
      p2.angle = -0.3; 
      this.menuScene.actors.push(p2);
      
      const boss = new Zombie(w * 0.8, h * 0.4, 1, true, 0); 
      this.menuScene.actors.push(boss);
      
      const z1 = new Zombie(w * 0.7, h * 0.55, 1, false, 2, 'tank');
      const z2 = new Zombie(w * 0.85, h * 0.25, 1, false, 2, 'runner');
      this.menuScene.actors.push(z1, z2);
  }
  
  resize() { 
      this.canvas.width = CONFIG.CANVAS_WIDTH; 
      this.canvas.height = CONFIG.CANVAS_HEIGHT; 
  }
  
  startNewGame(name: string, vehicle: VehicleType) { 
      this.reset(name, vehicle); 
      this.saveId = SaveManager.createId(); 
      this.state = GameState.PLAYING; 
      this.onStateChange(this.state); 
      this.saveGame();
  }
  
  startSpectating() {
      this.isSpectating = true;
      this.player.shieldTime = 999999; 
      this.showFloatingText("SPECTATOR MODE", this.player.x, this.player.y - 80, '#fff');
  }
  
  loadGame(saveData: CharacterSaveData) {
      this.mapLevel = saveData.position.mapLevel;
      this.stats.maxWaveReached = saveData.unlockedZones;
      this.saveId = saveData.id;
      this.zoneManager.clearSavedStates();
      this.applyZoneConfig(this.mapLevel);
      this.entityManager.reset();
      this.portalTriggered = false;
      this.isSpectating = false; 
      this.player = new Player(saveData.position.x, saveData.position.y);
      this.player.initializeClass(saveData.name, saveData.vehicle);
      if (saveData.baseStats) {
          this.player.maxHp = saveData.baseStats.hp;
          this.player.maxMp = saveData.baseStats.mp;
          this.player._baseAtk = saveData.baseStats.atk;
          this.player._baseDef = saveData.baseStats.def;
      }
      this.player.level = saveData.stats.level;
      this.player.exp = saveData.stats.exp;
      this.player.maxExp = saveData.stats.maxExp;
      this.player.skillPoints = saveData.stats.skillPoints;
      this.player.statPoints = saveData.stats.statPoints;
      this.player.currency = saveData.stats.currency;
      this.player.zp = saveData.stats.zp;
      this.player.hp = saveData.stats.hp;
      this.player.mp = saveData.stats.mp;
      this.player.unlockedPages = saveData.stats.unlockedPages;
      this.player.inventory = saveData.inventory;
      this.player.equipment = saveData.equipment;
      this.player.quickSlots = saveData.quickSlots;
      saveData.skills.forEach(savedSkill => {
          const skill = this.player.skills.find(s => s.id === savedSkill.id);
          if (skill) skill.level = savedSkill.level;
      });
      this.player.hotbar = saveData.hotbar;
      this.player.recalculateStats();
      this.questSystem = new QuestSystem(this);
      this.questSystem.activeQuests = saveData.quests.active;
      this.questSystem.completedQuests = saveData.quests.completed;
      if (saveData.weatherState) {
          this.environmentSystem.setState(saveData.weatherState);
      }
      this.spawnZoneEntities();
      this.autoAim = false;
      this.autoCostTimer = 0;
      this.stats.craftingLuck = saveData.stats.craftingLuck;
      this.stats.upgradeLuck = saveData.stats.upgradeLuck || 0;
      this.stats.buybackItems = saveData.stats.buybackItems || [];
      this.syncStats();
      this.state = GameState.PLAYING;
      this.onStateChange(this.state);
      this.showFloatingText("GAME LOADED", this.player.x, this.player.y - 80, '#fff');
  }
  
  exportSaveData(): CharacterSaveData {
      return {
          id: this.saveId || SaveManager.createId(),
          name: this.player.name,
          vehicle: this.player.vehicleType,
          lastPlayed: Date.now(),
          position: { x: this.player.x, y: this.player.y, mapLevel: this.mapLevel },
          stats: { ...this.stats },
          baseStats: { hp: this.player.maxHp, mp: this.player.maxMp, atk: this.player._baseAtk, def: this.player._baseDef },
          inventory: this.player.inventory,
          equipment: this.player.equipment,
          skills: this.player.skills.map(s => ({ id: s.id, level: s.level })),
          hotbar: this.player.hotbar,
          quickSlots: this.player.quickSlots,
          quests: { active: this.questSystem.activeQuests, completed: this.questSystem.completedQuests },
          unlockedZones: this.stats.maxWaveReached,
          weatherState: this.environmentSystem.getState() 
      };
  }
  
  saveGame() {
      if (!this.player || this.state === GameState.MENU || this.state === GameState.GAME_OVER || this.isSpectating) return;
      const data = this.exportSaveData();
      SaveManager.saveCharacter(data);
  }
  
  reset(name?: string, vehicle?: VehicleType) {
    this.mapLevel = 0; 
    this.stats.maxWaveReached = 0; 
    this.saveId = null;
    this.isSpectating = false;
    this.zoneManager.clearSavedStates(); 
    this.applyZoneConfig(this.mapLevel);
    this.zoneManager.reset(); 
    this.portalTriggered = false;
    this.player = new Player(this.worldWidth / 2, this.worldHeight / 2);
    if (name && vehicle) this.player.initializeClass(name, vehicle);
    const hpPot = ItemManager.getItem('potion_hp');
    if (hpPot) this.player.addItemToInventory(hpPot, 3);
    this.entityManager.reset(); 
    this.spawnZoneEntities();
    this.questSystem = new QuestSystem(this);
    this.autoAim = false; 
    this.autoCostTimer = 0;
    this.stats.craftingLuck = 0;
    this.stats.upgradeLuck = 0;
    this.stats.buybackItems = [];
    this.syncStats(); 
    this.updateStats();
  }
  
  applyZoneConfig(level: number) { 
      this.zoneManager.setZone(level); 
      const zone = this.zoneManager.currentZone; 
      this.worldWidth = zone.worldWidth; 
      this.worldHeight = zone.worldHeight; 
      if (level > this.stats.maxWaveReached) this.stats.maxWaveReached = level;
      if (this.questSystem) this.questSystem.onZoneEnter(level);
  }
  
  spawnZoneEntities() { 
      const zone = this.zoneManager.currentZone; 
      if (this.mapLevel === 0) this.spawnHomeEntities(); 
      if (zone.npcs) {
          zone.npcs.forEach(npcData => this.entityManager.npcs.push(new NPC(npcData.x, npcData.y, npcData.variant)));
      }
      if (zone.decorations) {
          zone.decorations.forEach(d => {
              this.entityManager.decorations.push(
                  new Decoration(d.x, d.y, d.type, d.scale, d.isSolid, d.healthMultiplier, d.customHp, d.id, d.name, d.tint)
              );
          });
      }
  }
  
  spawnHomeEntities() { 
      this.entityManager.npcs.push(new NPC(this.worldWidth / 2, this.worldHeight / 2 - 150, 'guide')); 
      this.entityManager.npcs.push(new NPC(this.worldWidth / 2 - 200, this.worldHeight / 2 + 100, 'drone')); 
      this.entityManager.npcs.push(new NPC(this.worldWidth / 2 + 200, this.worldHeight / 2 + 100, 'drone')); 
      this.entityManager.npcs.push(new NPC(this.worldWidth / 2 - 250, this.worldHeight / 2 - 150, 'terminal')); 
      this.entityManager.npcs.push(new NPC(this.worldWidth / 2 + 250, this.worldHeight / 2 - 150, 'crate')); 
      // Thêm Lyn tại 250, 250
      this.entityManager.npcs.push(new NPC(250, 250, 'lyn'));
  }
  
  travelToMap(targetLevel: number) { 
      const fromLevel = this.mapLevel; 
      const fromNode = WorldMapData.getNode(fromLevel);
      const toNode = WorldMapData.getNode(targetLevel);
      this.saveGame();
      this.zoneManager.saveZoneState(fromLevel, this.entityManager);
      this.mapLevel = targetLevel; 
      this.applyZoneConfig(this.mapLevel); 
      this.entityManager.reset(); 
      this.portalTriggered = false;
      const loaded = this.zoneManager.loadZoneState(targetLevel, this.entityManager);
      if (!loaded) this.spawnZoneEntities(); 
      else this.showFloatingText("ZONE RELOADED", this.player.x, this.player.y - 80, '#a7f3d0');
      const w = this.worldWidth; 
      const h = this.worldHeight; 
      const offset = 120; 
      if (fromNode && toNode) {
          const dx = toNode.x - fromNode.x, dy = toNode.y - fromNode.y;
          const angle = Math.atan2(dy, dx); 
          const deg = angle * (180 / Math.PI);
          if (deg >= -22.5 && deg < 22.5) { this.player.x = offset; this.player.y = h/2; }
          else if (deg >= 22.5 && deg < 67.5) { this.player.x = 510; this.player.y = offset; }
          else if (deg >= 67.5 && deg < 112.5) { this.player.x = w/2; this.player.y = offset; }
          else if (deg >= 112.5 && deg < 157.5) { this.player.x = w - 290; this.player.y = offset; }
          else if (deg >= 157.5 || deg < -157.5) { this.player.x = w - offset; this.player.y = h/2; }
          else if (deg >= -157.5 && deg < -112.5) { this.player.x = w - 590; this.player.y = h - offset; }
          else if (deg >= -112.5 && deg < -67.5) { this.player.x = w/2; this.player.y = h - offset; }
          else if (deg >= -67.5 && deg < -22.5) { this.player.x = 410; this.player.y = h - offset; }
      } else { this.player.x = w / 2; this.player.y = h / 2; }
      this.spawnWarpEffect(this.player.x, this.player.y, this.player);
      this.player.shieldTime = 5.0;
      this.showFloatingText(this.zoneManager.currentZone.name.toUpperCase(), this.player.x, this.player.y - 80, '#fff');
      this.saveGame();
  }
  
  cancelTravel() { 
      const centerX = this.worldWidth / 2, centerY = this.worldHeight / 2; 
      const dx = centerX - this.player.x, dy = centerY - this.player.y; 
      const dist = Math.hypot(dx, dy) || 1; 
      this.player.x += (dx/dist) * 100; this.player.y += (dy/dist) * 100; 
      this.portalTriggered = false; 
  }
  
  saveRespawnPoint() { 
      this.saveGame(); 
      this.showFloatingText("PROGRESS SAVED", this.player.x, this.player.y - 50, '#14b8a6'); 
  }
  
  handlePlayerDeath() {
      if (this.isSpectating) return; 
      this.state = GameState.GAME_OVER; this.onStateChange(this.state); 
      this.shake += 10; this.bloom += 4.0;
      this.showFloatingText("CRITICAL FAILURE", this.player.x, this.player.y - 50, '#ef4444');
      this.entityManager.effects.push(new ExplosionEffect(this.player.x, this.player.y, 120));
      this.spawnSparks(this.player.x, this.player.y, 40, '#f97316');
      this.spawnSparks(this.player.x, this.player.y, 20, '#94a3b8');
      this.saveGame();
  }
  
  confirmRespawn() {
      this.stats.lastDeathPos = { x: this.player.x, y: this.player.y, mapLevel: this.mapLevel };
      const penalty = Math.floor(this.player.exp * 0.05); 
      this.player.exp = Math.max(0, this.player.exp - penalty); 
      if (Math.random() < 0.1) {
          const equippedSlots = this.player.equipment.filter(s => s.item !== null);
          if (equippedSlots.length > 0) {
              const randomIndex = Math.floor(Math.random() * equippedSlots.length);
              const slot = equippedSlots[randomIndex];
              if (slot.item) {
                  this.showFloatingText(`DROPPED ${slot.item.name}!`, this.player.x, this.player.y - 80, '#ef4444');
                  slot.item = null; this.player.recalculateStats();
              }
          }
      }
      this.zoneManager.saveZoneState(this.mapLevel, this.entityManager);
      this.mapLevel = 0; this.applyZoneConfig(0); this.entityManager.reset(); 
      if (!this.zoneManager.loadZoneState(0, this.entityManager)) this.spawnZoneEntities();
      this.player.x = this.worldWidth / 2; this.player.y = this.worldHeight / 2; 
      this.player.hp = this.player.computedMaxHp; this.player.mp = this.player.computedMaxMp; 
      this.player.shieldTime = 5.0; 
      this.spawnWarpEffect(this.player.x, this.player.y, this.player);
      this.showFloatingText("SYSTEM RESTORED", this.player.x, this.player.y - 60, '#38bdf8'); 
      this.showFloatingText(`-${penalty} EXP`, this.player.x, this.player.y - 40, '#f97316'); 
      this.isSpectating = false; this.state = GameState.PLAYING; this.onStateChange(this.state);
      this.saveGame();
  }
  
  spawnWarpEffect(x: number, y: number, target?: Entity) {
      this.entityManager.effects.push(new WarpEffect(x, y, target));
  }
  
  buyItem(item: ItemData, qty: number): boolean { return this.inventorySystem.buyItem(item, qty); }
  sellItem(item: ItemData, qty: number): boolean { return this.inventorySystem.sellItem(item, qty); }
  buyBackItem(index: number): boolean { return this.inventorySystem.buyBackItem(index); }
  useItem(item: ItemData) { this.inventorySystem.useItem(item); }
  unlockInventoryPage() { this.inventorySystem.unlockInventoryPage(); }
  playerScrapItem(item: ItemData, amount: number) { this.inventorySystem.playerScrapItem(item, amount); }
  
  sortInventory() { this.player.sortInventory(); this.syncStats(); }
  autoEquip() { this.player.autoEquip(); this.syncStats(); }
  unequipAll() { this.player.unequipAll(); this.syncStats(); }
  equipItem(item: ItemData) { this.player.equipItem(item); this.syncStats(); }
  unequipItem(slotId: string) { this.player.unequipItem(slotId); this.syncStats(); }
  playerSplitItem(fromIndex: number, amount: number) { if (this.player.splitInventoryItem(fromIndex, amount)) { this.syncStats(); } }
  playerMergeItems(fromIndex: number, toIndex: number) { if (this.player.mergeInventoryItem(fromIndex, toIndex)) { this.syncStats(); } }
  upgradeEquipment(slotId: string, materialId: string, stabilizers: number, catalysts: number) { return this.upgradeSystem.upgradeEquipment(slotId, materialId, stabilizers, catalysts); }
  awakenEquipment(slotId: string) { return this.upgradeSystem.awakenEquipment(slotId); }
  socketItem(slotId: string, gemItem: ItemData) { return this.upgradeSystem.socketItem(slotId, gemItem); }
  unsocketItem(slotId: string, socketIndex: number) { return this.upgradeSystem.unsocketItem(slotId, socketIndex); }
  craftItem(item1Id: string | null, item2Id: string | null, cat1Id: string | null, cat2Id: string | null) { return this.upgradeSystem.craftItem(item1Id, item2Id, cat1Id, cat2Id); }
  repairEquipment(slotId: string) { return this.upgradeSystem.repairEquipment(slotId); }
  activateSkill(skillId: SkillType, mx?: number, my?: number) { 
      if (this.isSpectating) return; 
      if (!mx || !my) { mx = this.input.mouse.x + this.camera.x; my = this.input.mouse.y + this.camera.y; } 
      this.skillSystem.cast(skillId, mx, my); this.syncStats(); 
  }
  upgradeSkill(skillId: SkillType) { this.player.upgradeSkill(skillId); this.syncStats(); }
  resetPlayerSkills() { 
      if (this.player.getInvestedSkillPoints() <= 0) return false; 
      const COST = 1000; 
      if (this.player.currency >= COST) { this.player.currency -= COST; this.player.resetSkills(); this.syncStats(); return true; } 
      return false; 
  }
  upgradePlayerStat(type: 'hp' | 'mp' | 'atk' | 'def') { this.player.upgradeStat(type); this.syncStats(); }
  applyStatBatch(allocations: { hp: number, mp: number, atk: number, def: number }) { 
      for(let i=0; i<allocations.hp; i++) this.player.upgradeStat('hp'); 
      for(let i=0; i<allocations.mp; i++) this.player.upgradeStat('mp'); 
      for(let i=0; i<allocations.atk; i++) this.player.upgradeStat('atk'); 
      for(let i=0; i<allocations.def; i++) this.player.upgradeStat('def'); 
      this.syncStats(); 
  }
  resetPlayerStats() { 
      if (this.player.getInvestedStatPoints() <= 0) return false; 
      const COST = 1000; 
      if (this.player.currency >= COST) { this.player.currency -= COST; this.player.resetStats(); this.syncStats(); return true; } 
      return false; 
  }
  activateQuickSlot(index: number): boolean { 
      if (this.isSpectating) return false;
      const itemId = this.player.quickSlots[index]; if (!itemId) return false; 
      const invSlot = this.player.inventory.find(s => s.item.id === itemId); 
      if (invSlot) { if(this.player.checkCanUseItem(invSlot.item)) { this.useItem(invSlot.item); this.player.consumeItem(itemId, 1); this.syncStats(); return true; } } 
      return false; 
  }
  syncStats() {
      this.stats.name = this.player.name; this.stats.vehicleType = this.player.vehicleType;
      this.stats.skillPoints = this.player.skillPoints; this.stats.statPoints = this.player.statPoints;
      this.stats.currency = this.player.currency; this.stats.level = this.player.level;
      this.stats.unlockedPages = this.player.unlockedPages;
      this.stats.maxHp = this.player.computedMaxHp; this.stats.maxMp = this.player.computedMaxMp;
      this.stats.damage = this.player.baseDamage; this.stats.defense = this.player.defense; 
      this.stats.speed = this.player.speed; this.stats.critRate = this.player.critRate;
      this.stats.critDamage = this.player.critDamage; this.stats.attackSpeed = this.player.attackSpeed;
      this.stats.lifeSteal = this.player.lifeSteal; this.stats.armorPen = this.player.armorPen;
      this.stats.hp = this.player.hp; this.stats.mp = this.player.mp; 
      this.stats.zp = this.player.zp; this.stats.exp = this.player.exp; 
      this.stats.maxExp = this.player.maxExp; this.stats.autoTimer = this.autoCostTimer / 10.0;
      this.stats.craftingLuck = this.stats.craftingLuck;
      this.stats.upgradeLuck = this.stats.upgradeLuck;
      this.stats.buybackItems = this.stats.buybackItems || [];
      const miniW = 180, miniH = miniW * (this.worldHeight / this.worldWidth), miniFooter = 36;
      this.stats.minimapHeight = miniH + miniFooter;
      this.stats.activeBuffs = [];
      if (this.player.damageBuffTime > 0) this.stats.activeBuffs.push({ name: 'Damage', color: CONFIG.COLORS.ITEM_BUFF_DMG, duration: this.player.damageBuffTime, description: '+25% & +15 DMG' });
      if (this.player.defenseBuffTime > 0) this.stats.activeBuffs.push({ name: 'Defense', color: CONFIG.COLORS.ITEM_BUFF_DEF, duration: this.player.defenseBuffTime, description: '+20% & +15 DEF' });
      if (this.player.speedBuffTime > 0) this.stats.activeBuffs.push({ name: 'Speed', color: CONFIG.COLORS.ITEM_BUFF_SPD, duration: this.player.speedBuffTime, description: '+15% & +50 SPD' });
      if (this.player.shieldTime > 0) this.stats.activeBuffs.push({ name: 'Shield', color: '#38bdf8', duration: this.player.shieldTime, description: 'Invulnerable' });
      if (this.player.burnTime > 0) this.stats.activeBuffs.push({ name: 'BURNING', color: '#f97316', duration: this.player.burnTime, description: 'Taking Fire Damage' });
      if (this.player.freezeTime > 0) this.stats.activeBuffs.push({ name: 'FROZEN', color: '#bae6fd', duration: this.player.freezeTime, description: 'Slowed' });
      if (this.player.shockTime > 0) this.stats.activeBuffs.push({ name: 'SHOCKED', color: '#fef08a', duration: this.player.shockTime, description: 'Stunned' });
      if (this.player.poisonTime > 0) this.stats.activeBuffs.push({ name: 'POISON', color: '#84cc16', duration: this.player.poisonTime, description: 'Taking Poison Damage' });
      this.stats.fps = this.fps;
      this.stats.entityCount = this.entityManager.zombies.length + this.entityManager.bullets.length + this.entityManager.loot.length + this.entityManager.effects.length + this.entityManager.sparks.length + this.entityManager.decorations.length;
      this.stats.zombieCount = this.entityManager.zombies.filter(z => z.active).length;
      this.stats.showFps = this.showFps;
      const forecast = this.environmentSystem ? this.environmentSystem.getForecast() : null;
      this.onStatsUpdate({...this.stats}, this.questSystem.getMainQuest(), forecast);
  }

  loop(timestamp: number) {
    const rawDt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    const dt = rawDt * this.timeScale;
    this.lastTime = timestamp;
    if (rawDt > 0) this.fps = Math.round(1 / rawDt);
    if (this.state === GameState.PLAYING || this.state === GameState.GAME_OVER) { this.update(dt); this.draw(); } 
    else if (this.state === GameState.MENU) this.drawMenuBackground(timestamp); 
    else this.draw(); 
    requestAnimationFrame(this.loop.bind(this));
  }
  
  drawMenuBackground(timestamp: number) {
      const w = this.canvas.width, h = this.canvas.height, t = timestamp / 1000; 
      this.ctx.fillStyle = CONFIG.COLORS.BG; this.ctx.fillRect(0, 0, w, h);
      this.ctx.save();
      const points = this.menuScene.pathPoints;
      if (points.length >= 4) {
          this.ctx.strokeStyle = '#1e293b'; this.ctx.lineWidth = 120; this.ctx.lineCap = 'round';
          this.ctx.beginPath(); this.ctx.moveTo(points[0].x, points[0].y);
          this.ctx.bezierCurveTo(points[1].x, points[1].y, points[2].x, points[2].y, points[3].x, points[3].y);
          this.ctx.stroke(); 
          this.ctx.strokeStyle = '#334155'; this.ctx.lineWidth = 100; this.ctx.stroke();
      }
      this.menuScene.scenery.forEach(s => {
          const sway = s.type === 'tree' ? Math.sin(t + s.x) * 2 : 0;
          this.ctx.fillStyle = s.color; this.ctx.beginPath();
          if (s.type === 'tree') this.ctx.arc(s.x + sway, s.y, s.size, 0, TAU);
          else if (s.type === 'rock') this.ctx.fillRect(s.x - s.size/2, s.y - s.size/2, s.size, s.size * 0.8);
          else this.ctx.arc(s.x, s.y, s.size, 0, TAU);
          this.ctx.fill(); 
          this.ctx.fillStyle = 'rgba(0,0,0,0.2)'; this.ctx.beginPath(); this.ctx.ellipse(s.x, s.y + s.size/2, s.size, s.size * 0.3, 0, 0, TAU); this.ctx.fill();
      });
      this.menuScene.actors.forEach(actor => { 
          const originalY = actor.y, hover = Math.sin(t * 2 + actor.x) * 5; actor.y += hover; actor.draw(this.ctx); actor.y = originalY; 
      });
      this.ctx.fillStyle = 'rgba(0,0,0,0.5)'; this.ctx.fillRect(0, 0, w, h); this.ctx.restore();
  }

  update(dt: number) {
    if (this.input.keys['Backquote']) { this.showFps = !this.showFps; this.input.keys['Backquote'] = false; }
    if (this.input.isDown('Escape')) { this.input.keys['Escape'] = false; this.state = GameState.PAUSED; this.onStateChange(this.state); return; }
    this.environmentSystem.update(dt);
    if (!this.isSpectating) this.inventorySystem.update(dt); 
    if (this.state === GameState.PLAYING || (this.state === GameState.GAME_OVER && this.isSpectating)) {
        if (this.input.keys['Space'] && !this.isSpectating) { this.activateSkill(SkillType.DASH); this.input.keys['Space'] = false; }
        if (this.autoAim && !this.isSpectating) {
            this.autoCostTimer += dt;
            if (this.autoCostTimer >= 10.0) {
                this.autoCostTimer = 0;
                if (this.player.mp >= 5) this.player.mp -= 5;
                else { this.autoAim = false; this.showFloatingText("NO MP (AUTO OFF)", this.player.x, this.player.y - 60, '#ef4444'); }
            }
        } else this.autoCostTimer = 0;
        const move = this.input.getVector('KeyW', 'KeyS', 'KeyA', 'KeyD');
        let speed = this.player.speed; 
        if (this.isSpectating) speed *= 1.5; else if (this.player.dashTime > 0) speed *= 3;
        this.player.x = Math.max(0, Math.min(this.worldWidth, this.player.x + move.x * speed * dt));
        this.player.y = Math.max(0, Math.min(this.worldHeight, this.player.y + move.y * speed * dt));
        this.mapSystem.update(dt);
        const worldMouseX = this.input.mouse.x + this.camera.x, worldMouseY = this.input.mouse.y + this.camera.y;

        // --- Hover Detection Logic ---
        if (this.onEntityHover && this.state === GameState.PLAYING) {
            const hovered = this.getEntityAt(worldMouseX, worldMouseY, true);
            this.onEntityHover(hovered as any);
        }

        if (!this.isSpectating) {
            
            // Logic nhận diện thực thể cực nhạy
            const entityAtMouse = this.getEntityAt(worldMouseX, worldMouseY);
            this.canvas.style.cursor = entityAtMouse ? 'pointer' : 'default';
            
            const nearestZombie = this.getClosestZombie();
            if (this.autoAim && nearestZombie) {
                this.player.angle = Math.atan2(nearestZombie.y - this.player.y, nearestZombie.x - this.player.x);
                if (nearestZombie.distanceTo(this.player) < 600) this.tryShoot(); 
            } else { this.player.angle = Math.atan2(worldMouseY - this.player.y, worldMouseX - this.player.x); }
            if (this.input.mouse.down && this.state === GameState.PLAYING) this.tryShoot();
            
            // Logic tương tác NPC bằng chuột trái
            if (this.input.mouse.down && entityAtMouse instanceof NPC) {
                if (entityAtMouse.distanceTo(this.player) < 150) {
                    this.input.mouse.down = false; 
                    this.state = GameState.NPC_DIALOG; 
                    this.onStateChange(this.state); 
                }
            }
            
            this.handleSkills(worldMouseX, worldMouseY);
        } else { this.player.angle = Math.atan2(worldMouseY - this.player.y, worldMouseX - this.player.x); }
    }
    this.camera.follow(this.player, this.worldWidth, this.worldHeight);
    if (!this.isSpectating) {
        this.player.update(dt);
        this.player.x = Math.max(this.player.radius, Math.min(this.worldWidth - this.player.radius, this.player.x));
        this.player.y = Math.max(this.player.radius, Math.min(this.worldHeight - this.player.radius, this.player.y));
    }
    if (this.state === GameState.PLAYING) {
        this.zoneManager.update(dt, this.entityManager.zombies, this.player, (z) => {
            const distToCenter = Math.hypot(z.x - CONFIG.WORLD_WIDTH/2, z.y - CONFIG.WORLD_HEIGHT/2);
            if (this.mapLevel === 1 && distToCenter < CONFIG.SAFE_ZONE_RADIUS) return; 
            this.entityManager.zombies.push(z);
            if (z.tier === 0) { this.showFloatingText("BOSS INCOMING!", z.x, z.y - 80, CONFIG.COLORS.DANGER); this.shake += 10; } 
            else if (z.tier === 1) this.showFloatingText("MINI BOSS!", z.x, z.y - 60, '#ef4444');
        });
    }
    this.stats.wave = this.mapLevel; this.entityManager.update(dt);
    if (this.state === GameState.PLAYING) {
        this.collisionSystem.update(dt);
        if (this.player.hp <= 0) this.handlePlayerDeath(); 
    }
    for(const z of this.entityManager.zombies) { if (z.active && z.hp <= 0) this.onZombieDie(z); }
    this.shake = Math.max(0, this.shake - dt * 10); this.shake = Math.min(this.shake, 10); 
    this.bloom = Math.max(0, this.bloom - dt * 0.9);
    if (this.timeScale < 1.0) this.timeScale = Math.min(1.0, this.timeScale + dt * 0.2);
    this.updateStats(); this.systems.forEach(s => s.update(dt));
  }
  
  updateStats() { this.syncStats(); }
  
  handleSkills(mx: number, my: number) { 
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(i => { 
          if (this.input.isDown(`Digit${i === 9 ? 0 : i + 1}`)) { 
              const skillId = this.player.hotbar[i]; if (skillId) this.activateSkill(skillId, mx, my); 
          } 
      }); 
  }
  
  openLuckyBox() { this.inventorySystem.openLuckyBox(); }
  
  tryShoot(overrideAngle?: number) { 
      if (this.player.fireCd <= 0) { 
          const angle = overrideAngle ?? this.player.angle; 
          const mainGun = this.player.equipment.find(s => s.id === 'main_gun')?.item;
          this.player.reduceWeaponDurability(1);
          let color = '#a7f3d0', damageType: any = 'physical', isPoison = false, effectChance = 0.05; 
          if (mainGun && mainGun.damageType) {
              damageType = mainGun.damageType; effectChance = mainGun.effectChance || 0.05;
              if (damageType === 'fire') color = '#fb923c'; else if (damageType === 'ice') color = '#bae6fd';
              else if (damageType === 'shock') color = '#fef08a'; else if (damageType === 'poison') { color = '#84cc16'; isPoison = true; }
          }
          const b = new Bullet(this.player.x, this.player.y, angle, CONFIG.BULLET_SPEED, 0.6, color); 
          b.damage = this.player.baseDamage; b.damageType = damageType; b.isPoison = isPoison; (b as any).effectChance = effectChance;
          if (Math.random() < this.player.critRate) { 
              b.damage *= this.player.critDamage; b.radius = 6; b.color = '#4ade80'; if (damageType === 'fire') b.color = '#f97316'; b.isCrit = true; 
          } 
          this.entityManager.bullets.push(b); this.player.fireCd = 1 / (CONFIG.FIRE_RATE * this.player.attackSpeed); 
      } 
  }
  
  getClosestZombie(): Zombie | null { 
      let closest: Zombie | null = null, minDist = Infinity; 
      for (const z of this.entityManager.zombies) { 
          if (!z.active) continue; 
          const dist = z.distanceTo(this.player); if (dist < minDist) { minDist = dist; closest = z; } 
      } 
      return closest; 
  }
  
  onZombieDie(z: Zombie) { 
      if (!z.active) return; z.active = false; this.stats.score += z.score || 10; this.zoneManager.notifyZombieDeath(z);
      const xp = LevelSystem.getXpGain(z.tier, this.mapLevel), zp = LevelSystem.getZpGain(z.tier); 
      if (this.player.gainExp(xp) > 0) this.spawnLevelUpEffect(); this.player.addZp(zp); 
      const loot = this.lootManager.getDrop(z.tier); if (loot) this.entityManager.loot.push(new LootEntity(z.x, z.y, loot)); 
      if (this.questSystem) this.questSystem.onKill(z.variant); 
      if (z.isBoss) { this.zoneManager.onBossDeath(); this.shake += 10; this.showFloatingText("BOSS DEFEATED", z.x, z.y - 50, '#facc15'); } 
      this.spawnSparks(z.x, z.y, 10, z.color); 
  }
  
  spawnLevelUpEffect() { this.entityManager.effects.push(new LevelUpEffect(this.player)); this.shake += 5; }
  spawnSparks(x: number, y: number, count: number, color: string = '#fff') { for (let i = 0; i < count; i++) this.entityManager.sparks.push(new Spark(x, y, color)); }
  showFloatingText(text: string, x: number, y: number, color: string = '#fff') { this.entityManager.texts.push(new TextFloater(x, y, text, color)); }
  
  draw() { 
      this.ctx.fillStyle = CONFIG.COLORS.BG; this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); 
      this.ctx.save(); if (this.shake > 0) { const dx = (Math.random() - 0.5) * this.shake, dy = (Math.random() - 0.5) * this.shake; this.ctx.translate(dx, dy); } 
      this.ctx.translate(-this.camera.x, -this.camera.y); this.mapSystem.draw(this.ctx); this.entityManager.draw(this.ctx); 
      if (this.state !== GameState.GAME_OVER || this.isSpectating) {
          if (this.isSpectating) {
              this.ctx.save(); this.ctx.globalAlpha = 0.4; this.player.draw(this.ctx); this.ctx.restore();
              this.ctx.save(); this.ctx.fillStyle = '#ef4444'; this.ctx.font = '900 14px monospace'; this.ctx.textAlign = 'center'; this.ctx.shadowColor = '#000'; this.ctx.shadowBlur = 4; this.ctx.fillText("DEAD", this.player.x, this.player.y - this.player.radius - 20); this.ctx.restore();
          } else this.player.draw(this.ctx); 
      }
      this.environmentSystem.draw(this.ctx); this.ctx.restore(); 
      this.ctx.save(); this.ctx.translate(-this.camera.x, -this.camera.y); this.entityManager.drawTexts(this.ctx); this.ctx.restore();
      if (this.bloom > 0) { this.ctx.save(); this.ctx.globalCompositeOperation = 'screen'; this.ctx.fillStyle = `rgba(255, 255, 255, ${this.bloom * 0.1})`; this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); this.ctx.restore(); } 
      this.mapSystem.drawMiniMap(this.ctx); 
  }
  
  toggleAutoAim() { this.autoAim = !this.autoAim; }
}
