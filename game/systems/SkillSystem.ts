
import { Game } from '../Game';
import { SkillType } from '../../types';
import { CONFIG, TAU } from '../../constants';
import { Bullet, BeamEffect, Shockwave, LightningEffect, OrbitEffect, CleaveEffect, FrostEffect, BlackHoleEffect } from '../entities/Particles';
import { BombProjectile as BombEntity, MedicDrone as DroneEntity, SentryTurret as TurretEntity } from '../entities/SkillEntities';

export class SkillSystem {
  game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  cast(type: SkillType, targetX: number, targetY: number) {
    const player = this.game.player;
    if (!player.canUseSkill(type)) return;
    
    const skill = player.getSkill(type);
    if (!skill) return;
    
    // SCALE STATS BASED ON SKILL LEVEL
    const levelMulti = 1 + (skill.level - 1) * 0.2;

    player.useSkill(type);
    
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const angleToTarget = Math.atan2(dy, dx);

    switch (type) {
       case SkillType.BEAM:
        const range = 900; const width = 18 * Math.min(1.5, levelMulti);
        const x0 = player.x; const y0 = player.y;
        const bx1 = x0 + Math.cos(angleToTarget) * range;
        const by1 = y0 + Math.sin(angleToTarget) * range;
        
        // Pass player as owner so beam follows movement
        this.game.effects.push(new BeamEffect(player, angleToTarget, range));
        this.game.shake += 2; 
        this.game.bloom += 0.15;
        
        // Damage Zombies
        this.game.zombies.forEach(z => {
          if (!z.active) return;
          if (this.dist2PointToSeg(z.x, z.y, x0, y0, bx1, by1) <= width*width) {
             const dmg = Math.round(210 * levelMulti);
             z.takeDamage(dmg); 
             z.stun = 0.2; 
             this.game.showFloatingText(dmg.toString(), z.x, z.y - z.radius, '#38bdf8');
             this.game.spawnSparks(z.x, z.y, 2, '#9ef');
          }
        });

        // Damage Decorations (NEW)
        this.game.entityManager.decorations.forEach(d => {
          if (d.isDestroyed || !d.isDestructible) return;
          if (this.dist2PointToSeg(d.x, d.y, x0, y0, bx1, by1) <= (width + d.radius/2) * (width + d.radius/2)) {
             const dmg = Math.round(150 * levelMulti);
             d.takeDamage(dmg);
             this.game.spawnSparks(d.x, d.y, 2, '#ccc');
          }
        });
        break;

      case SkillType.SHOCK:
        const shockRad = 240 * levelMulti;
        this.game.shake += 3; 
        this.game.effects.push(new Shockwave(player.x, player.y, shockRad));
        
        this.game.zombies.forEach(z => {
          if (z.distanceTo(player) < shockRad) {
            const dmg = Math.round(90 * levelMulti);
            z.takeDamage(dmg); 
            z.applyStatus('shock', 1.0 + (levelMulti * 0.2)); 
            this.game.showFloatingText(dmg.toString(), z.x, z.y - z.radius, '#facc15');
            this.game.spawnSparks(z.x, z.y, 8, '#facc15');
            const d = Math.atan2(z.y - player.y, z.x - player.x);
            z.x += Math.cos(d) * 36; z.y += Math.sin(d) * 36;
          }
        });

        // Damage Decorations (NEW)
        this.game.entityManager.decorations.forEach(d => {
          if (d.isDestroyed || !d.isDestructible) return;
          if (Math.hypot(d.x - player.x, d.y - player.y) < shockRad + d.radius) {
            d.takeDamage(Math.round(100 * levelMulti));
            this.game.spawnSparks(d.x, d.y, 4, '#ccc');
          }
        });
        break;

      case SkillType.ARC:
        const targets: any[] = [];
        let curr = this.game.getClosestZombie();
        const chainRange = 450 * Math.min(1.5, levelMulti);
        if(curr && curr.distanceTo(player) < chainRange) {
          targets.push(curr);
          const bounces = 4 + Math.floor(skill.level / 2);
          for(let i=0; i<bounces; i++) {
            let next = null; let minDist = 420;
            for(const z of this.game.zombies) {
              if(!targets.includes(z) && z.active && z.distanceTo(curr!) < minDist) { minDist = z.distanceTo(curr!); next = z; }
            }
            if(next) { targets.push(next); curr = next; } else break;
          }
        }
        if (targets.length > 0) {
          this.game.effects.push(new LightningEffect(player, targets));
          targets.forEach(z => { 
              const dmg = Math.round(50 * levelMulti);
              z.takeDamage(dmg); 
              z.applyStatus('shock', 0.5); 
              this.game.showFloatingText(dmg.toString(), z.x, z.y - z.radius, '#a855f7');
              this.game.spawnSparks(z.x, z.y, 6, '#aaf'); 
          });
        }
        break;

      case SkillType.SHIELD:
        player.shieldTime = 2.5 + (skill.level * 0.2); 
        this.game.showFloatingText('SHIELD UP', player.x, player.y - 30, '#38bdf8');
        break;

      case SkillType.BOMB:
        const bomb = new BombEntity(player.x, player.y, targetX, targetY);
        this.game.bombs.push(bomb);
        break;

      case SkillType.MEDIC:
        this.game.drones.push(new DroneEntity(player.x, player.y, player));
        break;

      case SkillType.TURRET:
        this.game.turrets.push(new TurretEntity(player.x, player.y, this.game.zombies));
        break;

      case SkillType.DASH:
        player.dashTime = 0.25 + (skill.level * 0.02); 
        this.game.spawnSparks(player.x, player.y, 10, '#fff');
        break;

      case SkillType.MISSILE:
        const missileDmg = Math.round(60 * levelMulti);
        const m = new Bullet(player.x, player.y, angleToTarget, 300, 2.0, '#f97316');
        m.radius = 6; m.damage = missileDmg; m.homing = this.game.getClosestZombie() || undefined; 
        m.damageType = 'fire'; 
        this.game.bullets.push(m);
        break;

      case SkillType.FROST_ORBIT:
        this.game.orbits.push(new OrbitEffect(player.x, player.y, 100, 6.0 + levelMulti, 6 + skill.level, '#bae6fd', 'ice'));
        break;

      case SkillType.FIREBALL:
        const fb = new BombEntity(player.x, player.y, targetX, targetY);
        fb.maxLife = 0.3; fb.life = 0.3; this.game.bombs.push(fb);
        break;

      case SkillType.BLACKHOLE:
        this.game.blackHoles.push(new BlackHoleEffect(targetX, targetY));
        break;

      case SkillType.CLEAVE:
        const cleaveRange = 130 * levelMulti;
        this.game.effects.push(new CleaveEffect(player.x, player.y, player.angle, cleaveRange));
        
        this.game.zombies.forEach(z => {
            if(z.distanceTo(player) < cleaveRange + 10) {
               const dmg = Math.round(80 * levelMulti);
               z.takeDamage(dmg); 
               this.game.showFloatingText(dmg.toString(), z.x, z.y - z.radius, '#4ade80');
               this.game.spawnSparks(z.x, z.y, 5, '#4ade80');
            }
        });

        // Damage Decorations (NEW)
        this.game.entityManager.decorations.forEach(d => {
          if (d.isDestroyed || !d.isDestructible) return;
          if (Math.hypot(d.x - player.x, d.y - player.y) < cleaveRange + d.radius) {
             d.takeDamage(Math.round(100 * levelMulti));
             this.game.spawnSparks(d.x, d.y, 3, '#ccc');
          }
        });
        break;

      case SkillType.STATIC:
        const staticRange = 250;
        this.game.effects.push(new FrostEffect(player.x, player.y, staticRange));
        
        this.game.zombies.forEach(z => { 
            if(z.distanceTo(player) < staticRange) { 
                const dmg = Math.round(60 * levelMulti);
                z.takeDamage(dmg); 
                z.applyStatus('shock', 1.0); 
                this.game.showFloatingText(dmg.toString(), z.x, z.y - z.radius, '#facc15');
                this.game.effects.push(new LightningEffect(player, [z])); 
            } 
        });

        // Damage Decorations (NEW)
        this.game.entityManager.decorations.forEach(d => {
          if (d.isDestroyed || !d.isDestructible) return;
          if (Math.hypot(d.x - player.x, d.y - player.y) < staticRange + d.radius) {
            d.takeDamage(Math.round(50 * levelMulti));
            this.game.spawnSparks(d.x, d.y, 2, '#facc15');
          }
        });
        break;

      case SkillType.FIRE_ORBIT:
        this.game.orbits.push(new OrbitEffect(player.x, player.y, 100, 6.0 + levelMulti, 4 + skill.level, '#ef4444', 'fire'));
        break;

      case SkillType.SNIPE:
          const snipeDmg = Math.round(500 * levelMulti);
          const s = new Bullet(player.x, player.y, angleToTarget, 2000, 1.5, '#f472b6');
          s.radius = 6; s.damage = snipeDmg; s.pierce = 1 + Math.floor(skill.level/3); this.game.bullets.push(s);
          this.game.shake += 6; 
          break;

      case SkillType.REFLECT:
          this.game.showFloatingText('REFLECT', player.x, player.y, '#f472b6');
          player.shieldTime = 4.0;
          break;

      case SkillType.VORTEX:
          this.game.blackHoles.push(new BlackHoleEffect(targetX, targetY));
          break;

      case SkillType.MULTISHOT:
          const cnt = 3 + Math.floor(skill.level / 3) * 2;
          for(let i=-(Math.floor(cnt/2)); i<=Math.floor(cnt/2); i++) {
              const b = new Bullet(player.x, player.y, player.angle + i * 0.15, 700, 1.0, '#fdba74');
              b.damage = Math.round(25 * levelMulti); this.game.bullets.push(b);
          }
          break;

      case SkillType.TIMESTOP:
          this.game.timeScale = 0.05; this.game.bloom = 0.5;
          break;

      case SkillType.METEOR:
          const met = new BombEntity(player.x, player.y - 500, targetX, targetY);
          met.maxLife = 1.0; met.life = 1.0; this.game.bombs.push(met);
          break;

      case SkillType.SUMMON:
          this.game.turrets.push(new TurretEntity(player.x + 30, player.y, this.game.zombies));
          break;
    }
  }

  // Helper utility for beam collision
  private dist2PointToSeg(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
    const dx=x2-x1, dy=y2-y1; 
    const l2=dx*dx+dy*dy; 
    if(l2===0){ const ax=px-x1, ay=py-y1; return ax*ax+ay*ay; }
    let t=((px-x1)*dx+(py-y1)*dy)/l2; 
    t=Math.max(0, Math.min(1, t)); 
    const projx=x1+t*dx, projy=y1+t*dy; 
    const cx=px-projx, cy=py-projy; 
    return cx*cx+cy*cy;
  }
}
