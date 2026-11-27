
import { Entity } from '../entities/Entity';
import { CONFIG, TAU } from '../../constants';
import { SkillInfo, SkillType, InventorySlot, EquipmentSlot, VehicleType, ItemData, ItemCategory, ItemRarity, ItemStats } from '../../types';
import { ItemManager } from '../systems/ItemManager';
import { LevelSystem } from '../systems/LevelSystem';
import { CHARACTER_PRESETS, GROWTH_RATES } from './CharacterPresets';
import { StatCalculator } from './StatCalculator';
import { EquipmentManager } from './EquipmentManager';

export class Player extends Entity {
  name: string = "Hero";
  vehicleType: VehicleType = VehicleType.SPEEDSTER;

  hp: number = 0;
  maxHp: number = 0;
  mp: number = 0; 
  maxMp: number = 0;
  zp: number = 0;
  maxZp: number = 10000;
  level: number = 1;
  exp: number = 0;
  maxExp: number = 100;
  skillPoints: number = 0;
  statPoints: number = 0; 
  currency: number = 0; // Reset tiền về 0 để bắt đầu game chuẩn
  
  _baseAtk: number = 0; 
  _baseDef: number = 0; 
  _baseSpd: number = 0;
  _baseCritRate: number = 0.05;
  _baseCritDmg: number = 1.5;
  _baseAtkSpd: number = 1.0;
  
  angle: number = 0;
  fireCd: number = 0;
  shieldTime: number = 0;
  dashTime: number = 0; 
  
  damageBuffTime: number = 0;
  defenseBuffTime: number = 0;
  speedBuffTime: number = 0;
  poisonTime: number = 0;
  poisonTickTimer: number = 0;
  burnTime: number = 0;
  freezeTime: number = 0;
  shockTime: number = 0;
  lifeStealCd: number = 0;

  skills: SkillInfo[];
  hotbar: (SkillType | null)[] = new Array(10).fill(null);
  quickSlots: (string | null)[] = new Array(4).fill(null);
  inventory: InventorySlot[] = [];
  unlockedPages: number = 1; 
  
  equipment: EquipmentSlot[] = [
      { id: 'radar', name: 'Radar', item: null },
      { id: 'core', name: 'Core', item: null },
      { id: 'main_gun', name: 'Main Gun', item: null },
      { id: 'chassis', name: 'Chassis', item: null },
      { id: 'aux', name: 'Aux', item: null },
      { id: 'tires', name: 'Tires', item: null },
      { id: 'chip', name: 'Chip', item: null },
      { id: 'engine', name: 'Engine', item: null },
  ];

  constructor(x: number, y: number) {
    super(x, y);
    this.radius = 16;
    this.initializeClass("Hero", VehicleType.SPEEDSTER);
    this.skills = this.initSkills();
    this.hotbar[0] = SkillType.BEAM;
  }

  private initSkills(): SkillInfo[] {
      return [
        { id: SkillType.BEAM, name: 'Photon', cooldown: 6, cooldownLeft: 0, manaCost: 15, type: 'attack', description: 'Laser Beam. Instant hit ALL enemies in a line.', level: 1, maxLevel: 10, baseDamage: 210, targetType: 'AoE (Line)' },
        { id: SkillType.SHOCK, name: 'Shock', cooldown: 4, cooldownLeft: 0, manaCost: 10, type: 'attack', description: 'Pushes all nearby enemies back.', level: 0, maxLevel: 10, baseDamage: 90, targetType: 'AoE (Circle)' },
        { id: SkillType.ARC, name: 'Arc', cooldown: 5, cooldownLeft: 0, manaCost: 20, type: 'attack', description: 'Long-range chain lightning.', level: 0, maxLevel: 10, baseDamage: 50, targetType: 'Chain' },
        { id: SkillType.SHIELD, name: 'Shield', cooldown: 12, cooldownLeft: 0, manaCost: 30, type: 'support', description: 'Invincibility for 2.5s.', level: 0, maxLevel: 10, targetType: 'Self' },
        { id: SkillType.BOMB, name: 'Bomb', cooldown: 6, cooldownLeft: 0, manaCost: 25, type: 'attack', description: 'Thrown explosive that deals area damage.', level: 0, maxLevel: 10, baseDamage: 150, targetType: 'AoE (Circle)' },
        { id: SkillType.MEDIC, name: 'Medic', cooldown: 20, cooldownLeft: 0, manaCost: 40, type: 'summon', description: 'Drone that heals HP over time.', level: 0, maxLevel: 10, targetType: 'Summon' },
        { id: SkillType.TURRET, name: 'Turret', cooldown: 15, cooldownLeft: 0, manaCost: 35, type: 'summon', description: 'Stationary gun that shoots automatically.', level: 0, maxLevel: 10, baseDamage: 15, targetType: 'Summon' },
        { id: SkillType.DASH, name: 'Dash', cooldown: 2, cooldownLeft: 0, manaCost: 0, zpCost: 5, type: 'ultimate', description: 'Quick burst of movement. Costs ZP.', level: 1, maxLevel: 10, targetType: 'Self' },
        { id: SkillType.MISSILE, name: 'Missile', cooldown: 2, cooldownLeft: 0, manaCost: 10, type: 'attack', description: 'Homing rocket.', level: 0, maxLevel: 10, baseDamage: 60, targetType: 'Single' },
        { id: SkillType.FROST_ORBIT, name: 'Frost', cooldown: 8, cooldownLeft: 0, manaCost: 0, zpCost: 20, type: 'ultimate', description: 'Ice shards orbit and freeze enemies.', level: 0, maxLevel: 10, baseDamage: 100, targetType: 'AoE (Aura)' },
        { id: SkillType.FIREBALL, name: 'Fireball', cooldown: 4, cooldownLeft: 0, manaCost: 15, type: 'attack', description: 'Explosive projectile.', level: 0, maxLevel: 10, baseDamage: 150, targetType: 'AoE (Circle)' },
        { id: SkillType.BLACKHOLE, name: 'Gravity', cooldown: 18, cooldownLeft: 0, manaCost: 0, zpCost: 50, type: 'ultimate', description: 'Sucks enemies into a center point.', level: 0, maxLevel: 10, targetType: 'Control' },
        { id: SkillType.CLEAVE, name: 'Cleave', cooldown: 2, cooldownLeft: 0, manaCost: 10, type: 'attack', description: 'Melee swipe in front.', level: 0, maxLevel: 10, baseDamage: 80, targetType: 'AoE (Cone)' },
        { id: SkillType.STATIC, name: 'Static', cooldown: 12, cooldownLeft: 0, manaCost: 0, zpCost: 30, type: 'ultimate', description: 'Lightning aura zaps enemies. Costs ZP.', level: 0, maxLevel: 10, baseDamage: 60, targetType: 'AoE (Aura)' },
        { id: SkillType.FIRE_ORBIT, name: 'Inferno', cooldown: 10, cooldownLeft: 0, manaCost: 0, zpCost: 40, type: 'ultimate', description: 'Fireballs orbit and burn enemies.', level: 0, maxLevel: 10, baseDamage: 100, targetType: 'AoE (Aura)' },
        { id: SkillType.SNIPE, name: 'Snipe', cooldown: 5, cooldownLeft: 0, manaCost: 40, type: 'attack', description: 'High-Velocity Projectile. MASSIVE damage.', level: 0, maxLevel: 10, baseDamage: 500, targetType: 'Pierce' },
        { id: SkillType.REFLECT, name: 'Reflect', cooldown: 10, cooldownLeft: 0, manaCost: 30, type: 'support', description: 'Return damage to attackers.', level: 0, maxLevel: 10, targetType: 'Buff' },
        { id: SkillType.VORTEX, name: 'Vortex', cooldown: 15, cooldownLeft: 0, manaCost: 0, zpCost: 60, type: 'ultimate', description: 'Moving tornado. Costs ZP.', level: 0, maxLevel: 10, targetType: 'AoE (Mobile)' },
        { id: SkillType.MULTISHOT, name: 'Multi', cooldown: 6, cooldownLeft: 0, manaCost: 25, type: 'attack', description: 'Fire 5 bullets at once.', level: 0, maxLevel: 10, baseDamage: 25, targetType: 'Multi' },
        { id: SkillType.TIMESTOP, name: 'Time', cooldown: 30, cooldownLeft: 0, manaCost: 0, zpCost: 100, type: 'ultimate', description: 'Slows enemies drastically. Costs ZP.', level: 0, maxLevel: 10, targetType: 'Global' },
        { id: SkillType.METEOR, name: 'Meteor', cooldown: 20, cooldownLeft: 0, manaCost: 0, zpCost: 80, type: 'ultimate', description: 'Rain fire from the sky. Costs ZP.', level: 0, maxLevel: 10, baseDamage: 300, targetType: 'AoE (Circle)' },
        { id: SkillType.SUMMON, name: 'Army', cooldown: 40, cooldownLeft: 0, manaCost: 100, type: 'summon', description: 'Summon skeletal ally.', level: 0, maxLevel: 10, targetType: 'Summon' },
      ];
  }

  initializeClass(name: string, vehicle: VehicleType) {
      this.name = name;
      this.vehicleType = vehicle;
      const preset = CHARACTER_PRESETS[vehicle];
      this._baseSpd = preset.speed;
      this.maxHp = preset.hp;
      this.maxMp = preset.mp;
      this._baseAtk = preset.damage;
      this._baseDef = preset.defense;
      this._baseCritRate = preset.critRate;
      this._baseCritDmg = preset.critDamage;
      this._baseAtkSpd = preset.attackSpeed;
      this.hp = this.maxHp;
      this.mp = this.maxMp;
      this.level = 1;
      this.exp = 0;
      this.maxExp = LevelSystem.getRequiredExp(1);
      this.skillPoints = 1;
      this.statPoints = 3;
  }
  
  get equipmentBonus() { return EquipmentManager.calculateTotalBonus(this.equipment); }
  get baseDamage(): number {
    const raw = this._baseAtk + this.equipmentBonus.damage;
    return StatCalculator.applyBuffs(raw, 15, 1.25, this.damageBuffTime > 0);
  }
  get defense(): number {
    const raw = this._baseDef + this.equipmentBonus.defense;
    return StatCalculator.applyBuffs(raw, 15, 1.20, this.defenseBuffTime > 0);
  }
  get speed(): number {
    let raw = this._baseSpd + this.equipmentBonus.speed;
    let final = StatCalculator.applyBuffs(raw, 50, 1.15, this.speedBuffTime > 0);
    if (this.freezeTime > 0) final *= 0.5;
    if (this.shockTime > 0) final *= 0.2;
    return final;
  }
  get critRate(): number { return this._baseCritRate + (this.equipmentBonus.critRate || 0) / 100; }
  get critDamage(): number { return this._baseCritDmg + (this.equipmentBonus.critDamage || 0) / 100; }
  get attackSpeed(): number { return this._baseAtkSpd + (this.equipmentBonus.attackSpeed || 0) / 100; }
  get lifeSteal(): number { return (this.equipmentBonus.lifeSteal || 0) / 100; }
  get armorPen(): number { return Math.min(1.0, (this.equipmentBonus.armorPen || 0) / 100); }
  get computedMaxHp(): number { return Math.round(this.maxHp + this.equipmentBonus.hp); }
  get computedMaxMp(): number { return Math.round(this.maxMp + this.equipmentBonus.mp); }
  
  recalculateStats() {
      const maxH = this.computedMaxHp;
      const maxM = this.computedMaxMp;
      if (this.hp > maxH) this.hp = maxH;
      if (this.mp > maxM) this.mp = maxM;
  }

  addItemToInventory(item: ItemData, quantity: number = 1): boolean {
      let limit = item.maxStack ?? (item.category === ItemCategory.EQUIPMENT ? 1 : 999);
      const capacity = this.unlockedPages * 60;
      if (limit === 1) {
          for(let i=0; i<quantity; i++) {
              if (this.inventory.length >= capacity) return false;
              this.inventory.push({ item: { ...item }, count: 1 });
          }
      } else {
          const existing = this.inventory.find(s => s.item.id === item.id && s.count < limit);
          if (existing) {
              const space = limit - existing.count;
              const add = Math.min(space, quantity);
              existing.count += add;
              if (quantity > add) return this.addItemToInventory(item, quantity - add);
          } else {
              if (this.inventory.length >= capacity) return false;
              this.inventory.push({ item: { ...item }, count: Math.min(limit, quantity) });
              if (quantity > limit) return this.addItemToInventory(item, quantity - limit);
          }
      }
      return true;
  }

  levelUp() {
      this.level++; 
      this.skillPoints++; 
      this.statPoints += 3;
      this.maxExp = LevelSystem.getRequiredExp(this.level);
      this.maxHp += GROWTH_RATES.hp;
      this.maxMp += GROWTH_RATES.mp;
      this._baseAtk += GROWTH_RATES.damage;
      this._baseDef += GROWTH_RATES.defense;
      this.hp = this.computedMaxHp; 
      this.mp = this.computedMaxMp;
  }

  update(dt: number) {
    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.shieldTime > 0) this.shieldTime -= dt;
    if (this.dashTime > 0) this.dashTime -= dt;
    if (this.damageBuffTime > 0) this.damageBuffTime -= dt;
    if (this.defenseBuffTime > 0) this.defenseBuffTime -= dt;
    if (this.speedBuffTime > 0) this.speedBuffTime -= dt;
    if (this.lifeStealCd > 0) this.lifeStealCd -= dt;
    if (this.poisonTime > 0) {
        this.poisonTime -= dt;
        this.poisonTickTimer -= dt;
        if (this.poisonTickTimer <= 0) {
            this.poisonTickTimer = 1.0;
            const dmg = 10 + Math.ceil(this.computedMaxHp * 0.05);
            if (this.shieldTime <= 0) this.hp -= dmg;
        }
    }
    const maxH = this.computedMaxHp;
    if (this.hp < maxH && this.poisonTime <= 0) this.hp = Math.min(maxH, this.hp + (1 + maxH * 0.001) * dt);
    const maxM = this.computedMaxMp;
    if (this.mp < maxM) this.mp = Math.min(maxM, this.mp + (1 + maxM * 0.001) * dt);
    this.skills.forEach(s => { if (s.cooldownLeft > 0) s.cooldownLeft = Math.max(0, s.cooldownLeft - dt); });
  }

  consumeItem(itemId: string, amount: number = 1): boolean {
      const idx = this.inventory.findIndex(s => s.item.id === itemId);
      if (idx === -1) return false;
      if (this.inventory[idx].count >= amount) {
          this.inventory[idx].count -= amount;
          if (this.inventory[idx].count <= 0) this.inventory.splice(idx, 1);
          return true;
      }
      return false;
  }

  equipItem(item: ItemData) {
      const res = EquipmentManager.equip(this.inventory, this.equipment, item);
      if (res.success) {
          if (res.unequippedItem) this.addItemToInventory(res.unequippedItem, 1);
          this.recalculateStats();
      }
  }

  canUseSkill(id: SkillType): boolean {
    const s = this.skills.find(sk => sk.id === id);
    if (!s || s.level <= 0) return false;
    const cost = s.zpCost ?? s.manaCost;
    const resource = (s.zpCost ? this.zp : this.mp);
    return s.cooldownLeft <= 0 && resource >= cost;
  }

  useSkill(id: SkillType) {
    const s = this.skills.find(sk => sk.id === id);
    if (s) {
        s.cooldownLeft = s.cooldown;
        if (s.zpCost) this.zp -= s.zpCost; else this.mp -= s.manaCost;
    }
  }

  gainExp(amount: number): number {
    this.exp += amount;
    let levelsGained = 0;
    while (this.exp >= this.maxExp) {
        this.exp -= this.maxExp;
        this.levelUp();
        levelsGained++;
    }
    return levelsGained;
  }

  addZp(amount: number) { this.zp = Math.min(this.maxZp, this.zp + amount); }

  applyStatus(type: 'burn' | 'freeze' | 'shock' | 'poison', duration: number) {
    if (type === 'burn') this.burnTime = duration;
    else if (type === 'freeze') this.freezeTime = duration;
    else if (type === 'shock') this.shockTime = duration;
    else if (type === 'poison') this.poisonTime = duration;
  }

  getSkill(id: SkillType): SkillInfo | undefined { return this.skills.find(s => s.id === id); }
  assignSkillToSlot(index: number, id: SkillType | null) { if (index >= 0 && index < this.hotbar.length) this.hotbar[index] = id; }
  assignItemToQuickSlot(index: number, id: string | null) { if (index >= 0 && index < this.quickSlots.length) this.quickSlots[index] = id; }

  checkCanUseItem(item: ItemData): boolean {
    if (item.category === ItemCategory.EQUIPMENT || item.category === ItemCategory.MATERIAL || item.category === ItemCategory.SOULSTONE) return false;
    if (item.id === 'potion_hp' && this.hp >= this.computedMaxHp) return false;
    if (item.id === 'potion_mp' && this.mp >= this.computedMaxMp) return false;
    if (item.id === 'potion_zp' && this.zp >= this.maxZp) return false;
    return true;
  }

  reduceWeaponDurability(amount: number) {
    if (EquipmentManager.processWeaponDurability(this.equipment, amount)) {
        this.recalculateStats();
    }
  }

  reduceArmorDurability(amount: number) {
    if (EquipmentManager.processArmorDurability(this.equipment, amount)) {
        this.recalculateStats();
    }
  }

  sortInventory() {
    this.inventory.sort((a, b) => {
        if (a.item.category !== b.item.category) return a.item.category.localeCompare(b.item.category);
        return a.item.name.localeCompare(b.item.name);
    });
  }

  autoEquip() {
    const equipable = this.inventory.filter(s => s.item.category === ItemCategory.EQUIPMENT);
    equipable.forEach(s => { if (s.item.equipmentSlot) this.equipItem(s.item); });
  }

  unequipAll() { this.equipment.forEach(slot => { if (slot.item) this.unequipItem(slot.id); }); }
  unequipItem(slotId: string) {
    const slot = this.equipment.find(s => s.id === slotId);
    if (slot && slot.item) {
        if (this.addItemToInventory(slot.item, 1)) {
            slot.item = null;
            this.recalculateStats();
        }
    }
  }

  splitInventoryItem(index: number, amount: number): boolean {
    const slot = this.inventory[index];
    if (slot && slot.count > amount) {
        const newItem = { ...slot.item };
        if (this.addItemToInventory(newItem, amount)) {
            slot.count -= amount;
            return true;
        }
    }
    return false;
  }

  mergeInventoryItem(fromIndex: number, toIndex: number): boolean {
    const from = this.inventory[fromIndex];
    const to = this.inventory[toIndex];
    if (from && to && from.item.id === to.item.id) {
        const limit = from.item.maxStack ?? 999;
        const toAdd = Math.min(limit - to.count, from.count);
        to.count += toAdd;
        from.count -= toAdd;
        if (from.count <= 0) this.inventory.splice(fromIndex, 1);
        return true;
    }
    return false;
  }

  upgradeSkill(id: SkillType) {
    const s = this.getSkill(id);
    if (s && this.skillPoints > 0 && s.level < s.maxLevel) {
        s.level++;
        this.skillPoints--;
    }
  }

  getInvestedSkillPoints(): number {
    return this.skills.reduce((sum, s) => {
        const base = s.id === SkillType.BEAM ? 1 : 0; 
        return sum + Math.max(0, s.level - base);
    }, 0);
  }

  resetSkills() {
    const invested = this.getInvestedSkillPoints();
    this.skillPoints += invested;
    this.skills.forEach(s => { s.level = s.id === SkillType.BEAM ? 1 : 0; });
    this.hotbar.fill(null);
    this.hotbar[0] = SkillType.BEAM;
  }

  upgradeStat(type: 'hp' | 'mp' | 'atk' | 'def') {
    if (this.statPoints > 0) {
        if (type === 'hp') this.maxHp += GROWTH_RATES.hp * 2;
        else if (type === 'mp') this.maxMp += GROWTH_RATES.mp * 2;
        else if (type === 'atk') this._baseAtk += GROWTH_RATES.damage * 2;
        else if (type === 'def') this._baseDef += GROWTH_RATES.defense * 2;
        this.statPoints--;
        this.recalculateStats();
    }
  }

  getInvestedStatPoints(): number {
    const totalPossible = 3 + (this.level - 1) * 3;
    return totalPossible - this.statPoints;
  }

  resetStats() {
    const invested = this.getInvestedStatPoints();
    this.statPoints += invested;
    const preset = CHARACTER_PRESETS[this.vehicleType];
    const lvlBonus = this.level - 1;
    this.maxHp = preset.hp + lvlBonus * GROWTH_RATES.hp;
    this.maxMp = preset.mp + lvlBonus * GROWTH_RATES.mp;
    this._baseAtk = preset.damage + lvlBonus * GROWTH_RATES.damage;
    this._baseDef = preset.defense + lvlBonus * GROWTH_RATES.defense;
    this.recalculateStats();
  }

  scrapItem(itemId: string, amount: number) {
    const slotIndex = this.inventory.findIndex(s => s.item.id === itemId);
    if (slotIndex !== -1) {
        const item = this.inventory[slotIndex].item;
        const res = ItemManager.getScrapResult(item);
        const mat = ItemManager.getItem(res.id);
        if (mat) {
            this.consumeItem(itemId, amount);
            this.addItemToInventory(mat, res.amount * amount);
            return { name: mat.name, value: res.amount * amount };
        }
    }
    return null;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // 1. Draw Player Name (Blue Arial)
    ctx.save();
    ctx.fillStyle = '#3b82f6';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.fillText(this.name, 0, -28);
    ctx.restore();

    // 2. Draw Vehicle Sprite
    ctx.rotate(this.angle);
    if (this.vehicleType === VehicleType.SPEEDSTER) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, 10);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, -10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-9, -3, 3, 6);
    } else if (this.vehicleType === VehicleType.TANK) {
        ctx.fillStyle = '#374151';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#6b7280';
        ctx.fillRect(0, -3, 18, 6);
        ctx.fillStyle = '#9ca3af';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, TAU);
        ctx.fill();
    } else if (this.vehicleType === VehicleType.MECH) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-12, -12, 24, 24);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-12, -8, 24, 4);
        ctx.fillRect(-12, 4, 24, 4);
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, TAU);
        ctx.fill();
    }
    ctx.restore();

    // 3. Draw Mini Status Bars (HP/MP)
    ctx.save();
    ctx.translate(this.x, this.y);
    const barW = 32;
    const barH = 3;
    const startY = 25; 
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-barW/2, startY, barW, barH);
    ctx.fillRect(-barW/2, startY + barH + 1, barW, barH);
    const hpPct = Math.max(0, this.hp / this.computedMaxHp);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-barW/2, startY, barW * hpPct, barH);
    const mpPct = Math.max(0, this.mp / this.computedMaxMp);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(-barW/2, startY + barH + 1, barW * mpPct, barH);
    ctx.restore();
  }
}
