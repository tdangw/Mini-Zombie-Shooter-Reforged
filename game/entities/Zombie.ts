
import { Entity } from './Entity';
// Fix: Use character/Player to unify the Player class across the game systems
import { Player } from '../character/Player';
import { Game } from '../Game';
import { CONFIG, TAU } from '../../constants';
import { ZombieManager, ZombieVariant } from '../systems/ZombieManager';
import { AIBehavior } from '../ai/EnemyAI';
import { ZombieRenderer } from '../renderers/ZombieRenderer';

export class Zombie extends Entity {
  uuid: string;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  defense: number;
  color: string;
  score: number;
  tier: number; 
  isBoss: boolean;
  variant: ZombieVariant;
  angle: number = 0;
  
  spawnX: number;
  spawnY: number;
  packId: string | null = null;
  isPackLeader: boolean = false;
  
  hitCd: number = 0;
  stun: number = 0;
  skillCooldown: number = 0;
  
  burnTime: number = 0;
  burnTick: number = 0;
  poisonTime: number = 0;
  poisonTickTimer: number = 0;
  freezeTime: number = 0;
  shockTime: number = 0;

  behavior: AIBehavior;
  wanderAngle: number = 0;
  
  isGuardian: boolean = false;
  assignedBoss: Zombie | null = null;
  guardianCount: number = 0;
  
  isAiming: boolean = false;
  aimTarget: Entity | null = null;
  isPriming: boolean = false;
  aiState: 'idle' | 'wander' | 'chase' | 'flee' | 'returning' = 'chase'; 

  animTimer: number = 0;

  constructor(x: number, y: number, difficulty: number, isBoss: boolean, tier: number, variant: ZombieVariant = 'walker') {
    super(x, y);
    this.uuid = Math.random().toString(36).substr(2, 9);
    this.spawnX = x;
    this.spawnY = y;
    
    this.tier = tier;
    this.isBoss = isBoss;
    this.variant = variant;

    const stats = ZombieManager.getStats(variant);
    this.radius = stats.radius;
    this.color = stats.color;
    this.score = stats.score;
    this.behavior = ZombieManager.getBehavior(stats.aiType);
    
    this.maxHp = stats.hp;
    this.hp = this.maxHp;
    this.speed = stats.speed;
    this.damage = stats.damage;
    this.defense = stats.defense;
    
    this.animTimer = Math.random() * 100;
  }

  takeDamage(amount: number) {
    this.hp -= amount;
    if (this.aiState === 'idle' || this.aiState === 'wander' || this.aiState === 'returning') {
        this.aiState = 'chase';
    }
  }

  applyStatus(type: 'burn' | 'freeze' | 'shock' | 'poison', duration: number) {
      if (type === 'burn') this.burnTime = duration;
      else if (type === 'freeze') this.freezeTime = duration;
      else if (type === 'shock') this.shockTime = duration;
      else if (type === 'poison') this.poisonTime = duration;
      if (this.aiState !== 'returning') this.aiState = 'chase';
  }

  getRegenRate(): number {
      if (this.poisonTime > 0 || this.hp <= 0 || !this.active || this.hp >= this.maxHp) return 0;
      let rate = 0.2 + (this.maxHp * 0.0005);
      if (this.isBoss) rate = 1.0 + (this.maxHp * 0.002);
      else if (this.isPackLeader) rate = 0.5 + (this.maxHp * 0.001);
      return rate;
  }

  moveTowards(target: Entity | {x: number, y: number}, dt: number, speedMod: number = 1.0) {
      if (this.stun > 0) return;
      let speed = this.speed * speedMod;
      if (this.freezeTime > 0) speed *= 0.5;
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      this.angle = Math.atan2(dy, dx);
      const dist = Math.hypot(dx, dy);
      if (dist > 1) {
          this.x += (dx / dist) * speed * dt;
          this.y += (dy / dist) * speed * dt;
          this.animTimer += dt * 10;
      }
  }

  update(dt: number, target: Entity, gameContext: Game): void {
    if (this.hitCd > 0) this.hitCd -= dt;
    if (this.stun > 0) this.stun -= dt;
    if (this.skillCooldown > 0) this.skillCooldown -= dt; 

    if (this.burnTime > 0) {
        this.burnTime -= dt;
        this.burnTick -= dt;
        if (this.burnTick <= 0) {
            this.burnTick = 0.5; 
            const dmg = 20 + Math.ceil(this.maxHp * 0.015); 
            this.takeDamage(dmg);
        }
    }
    if (this.poisonTime > 0) {
        this.poisonTime -= dt;
        this.poisonTickTimer -= dt;
        if (this.poisonTickTimer <= 0) {
            this.poisonTickTimer = 1.0; 
            const dmg = 40 + Math.ceil(this.maxHp * 0.03); 
            this.takeDamage(dmg);
        }
    }
    if (this.freezeTime > 0) this.freezeTime -= dt;
    if (this.shockTime > 0) {
        this.shockTime -= dt;
        this.stun = this.shockTime; 
    }

    if (this.hp < this.maxHp && this.active && this.poisonTime <= 0 && this.hp > 0) {
        const regenRate = this.getRegenRate();
        this.hp = Math.min(this.maxHp, this.hp + regenRate * dt);
    }

    if (target instanceof Player) {
        this.behavior.update(dt, this, target, gameContext);
    }
  }

  draw(ctx: CanvasRenderingContext2D) { ZombieRenderer.render(ctx, this); }
}
