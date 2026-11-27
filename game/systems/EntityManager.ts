
import { Game } from '../Game';
import { Zombie } from '../entities/Zombie';
import { Bullet, Spark, TextFloater, ExplosionEffect, PoisonCloud, BlackHoleEffect, OrbitEffect, GhostEffect } from '../entities/Particles';
import { BombProjectile, MedicDrone, SentryTurret, Decoy } from '../entities/SkillEntities';
import { LootEntity } from '../entities/LootEntity';
import { Entity } from '../entities/Entity';
import { CONFIG } from '../../constants';
import { FrostEffect } from '../entities/Particles';
import { NPC } from '../entities/NPC';
import { Decoration } from '../entities/Decoration';
import { GameState } from '../../types';

const removeDead = <T extends { active: boolean }>(arr: T[]) => {
  let i = 0;
  while (i < arr.length) {
    if (!arr[i].active) {
      arr[i] = arr[arr.length - 1];
      arr.pop();
    } else {
      i++;
    }
  }
};

export class EntityManager {
  game: Game;

  zombies: Zombie[] = [];
  bullets: Bullet[] = [];
  bombs: BombProjectile[] = [];
  drones: MedicDrone[] = [];
  turrets: SentryTurret[] = [];
  decoys: Decoy[] = [];
  loot: LootEntity[] = [];
  sparks: Spark[] = [];
  texts: TextFloater[] = [];
  effects: Entity[] = []; 
  poisonClouds: PoisonCloud[] = [];
  blackHoles: BlackHoleEffect[] = [];
  orbits: OrbitEffect[] = [];
  npcs: NPC[] = [];
  decorations: Decoration[] = []; 

  constructor(game: Game) {
    this.game = game;
  }

  reset() {
    this.zombies = [];
    this.bullets = [];
    this.bombs = [];
    this.drones = [];
    this.turrets = [];
    this.decoys = [];
    this.loot = [];
    this.sparks = [];
    this.texts = [];
    this.effects = [];
    this.poisonClouds = [];
    this.blackHoles = [];
    this.orbits = [];
    this.npcs = [];
    this.decorations = []; 
  }

  update(dt: number) {
    // 1. Skill Entities
    this.bombs.forEach(b => {
      b.update(dt);
      if (!b.active) {
        if (b.bombType === 'poison') {
            this.poisonClouds.push(new PoisonCloud(b.targetX, b.targetY));
            this.game.spawnSparks(b.targetX, b.targetY, 15, '#84cc16');
        } else {
            this.game.shake += 8; 
            this.game.bloom += 0.4;
            this.effects.push(new ExplosionEffect(b.targetX, b.targetY, 150));
            
            // Damage Zombies
            this.zombies.forEach(z => {
              if (Math.hypot(z.x - b.targetX, z.y - b.targetY) < 260) {
                  const dmg = 150;
                  z.takeDamage(dmg);
                  this.game.showFloatingText(dmg.toString(), z.x, z.y - z.radius, '#f97316');
                  if (z.hp <= 0 && z.active) this.game.onZombieDie(z);
              }
            });

            // Damage Decorations (NEW)
            this.decorations.forEach(d => {
              if (d.isDestroyed || !d.isDestructible) return;
              if (Math.hypot(d.x - b.targetX, d.y - b.targetY) < 180 + d.radius) {
                  d.takeDamage(200);
              }
            });
        }
      }
    });

    this.orbits.forEach(o => {
        o.x = this.game.player.x; 
        o.y = this.game.player.y; 
        o.update(dt);
        if(o.life > 0) {
            this.zombies.forEach(z => {
                if (z.distanceTo(o) < o.radius + 20 && z.distanceTo(o) > o.radius - 20) {
                    z.takeDamage(100 * dt);
                    if (z.hp <= 0 && z.active) this.game.onZombieDie(z);
                }
            });
            // Damage Decorations (NEW)
            this.decorations.forEach(d => {
              if (d.isDestroyed || !d.isDestructible) return;
              if (d.distanceTo(o) < o.radius + 20 && d.distanceTo(o) > o.radius - 20) {
                  d.takeDamage(80 * dt);
              }
            });
        }
    });

    this.drones.forEach(d => {
      d.update(dt);
      if (d.active && d.healCooldown <= 0 && this.game.player.hp < this.game.player.maxHp) {
        d.triggerHeal(); 
        this.game.player.hp = Math.min(this.game.player.maxHp, this.game.player.hp + 8);
        this.game.showFloatingText('+8', this.game.player.x, this.game.player.y - 40, CONFIG.COLORS.GOOD);
      }
    });

    this.turrets.forEach(t => {
      t.update(dt);
      if (t.active && t.fireCooldown <= 0) {
        t.fireCooldown = t.rateOfFire;
        const b = new Bullet(t.x, t.y, t.angle + (Math.random()*0.2 - 0.1), 600, 0.4, '#fbbf24');
        b.damage = 15; 
        this.bullets.push(b);
      }
    });

    this.decoys.forEach(d => d.update(dt));
    this.poisonClouds.forEach(d => d.update(dt));
    this.blackHoles.forEach(d => d.update(dt));

    // 2. Projectiles
    this.bullets.forEach(b => b.update(dt));

    // 3. Zombies
    this.zombies.forEach(z => {
      z.update(dt, this.game.player, this.game);
      if (z.active && z.hp <= 0) this.game.onZombieDie(z);
    });
    
    this.npcs.forEach(n => n.update(dt));
    this.decorations.forEach(d => d.update(dt));

    // 4. Effects & Loot
    this.loot.forEach(l => l.update(dt));
    this.sparks.forEach(s => s.update(dt));
    this.texts.forEach(t => t.update(dt));
    this.effects.forEach(e => e.update(dt));

    if (this.sparks.length > 200) this.sparks.splice(0, this.sparks.length - 200);
    if (this.bullets.length > 300) this.bullets.splice(0, this.bullets.length - 300);
    if (this.texts.length > 30) this.texts.splice(0, this.texts.length - 30);
    if (this.effects.length > 50) this.effects.splice(0, this.effects.length - 50);

    this.cleanUp();
  }

  cleanUp() {
    removeDead(this.bullets);
    removeDead(this.zombies);
    removeDead(this.bombs);
    removeDead(this.drones);
    removeDead(this.turrets);
    removeDead(this.decoys);
    removeDead(this.loot);
    removeDead(this.sparks);
    removeDead(this.texts);
    removeDead(this.effects);
    removeDead(this.poisonClouds);
    removeDead(this.blackHoles);
    removeDead(this.orbits);
    removeDead(this.npcs);
  }

  draw(ctx: CanvasRenderingContext2D) {
    const w = this.game.canvas.width; 
    const h = this.game.canvas.height;
    const cam = this.game.camera;

    const inView = (e: Entity, padding: number = 0) => {
        return e.x + e.radius + padding > cam.x && 
               e.x - e.radius - padding < cam.x + w && 
               e.y + e.radius + padding > cam.y && 
               e.y - e.radius - padding < cam.y + h;
    };

    this.poisonClouds.forEach(e => e.draw(ctx));
    this.bombs.forEach(e => e.draw(ctx));
    this.turrets.forEach(e => e.draw(ctx));
    this.decoys.forEach(e => e.draw(ctx));
    this.blackHoles.forEach(e => e.draw(ctx));
    this.orbits.forEach(e => e.draw(ctx));
    this.loot.forEach(e => e.draw(ctx));
    
    this.decorations.forEach(e => {
        if ((e.type === 'grass' || e.radius === 0) && inView(e, 20)) e.draw(ctx);
    });

    const entities: Entity[] = [
        ...this.zombies, 
        ...this.npcs, 
        ...this.decorations.filter(d => d.type !== 'grass' && d.radius > 0), 
        ...this.drones
    ];
    
    if (this.game.state !== GameState.GAME_OVER) {
        entities.push(this.game.player);
    }
    
    entities.sort((a, b) => a.y - b.y);
    
    entities.forEach(e => {
        if (inView(e, 50)) e.draw(ctx);
    });

    this.bullets.forEach(e => e.draw(ctx));
    this.effects.forEach(e => e.draw(ctx)); 
    this.sparks.forEach(e => e.draw(ctx));
  }

  drawTexts(ctx: CanvasRenderingContext2D) {
      this.texts.forEach(e => e.draw(ctx));
  }
}
