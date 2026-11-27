
import { Game } from '../Game';
import { ItemCategory } from '../../types';
import { CONFIG } from '../../constants';
import { TextFloater } from '../entities/Particles';

export class CollisionSystem {
  game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  update(dt: number) {
    if (this.game.isSpectating) return;

    const player = this.game.player;
    const entities = this.game.entityManager;

    for (const d of entities.decorations) {
        if (d.radius > 0 && !d.isDestroyed) {
            const distP = Math.hypot(player.x - d.x, player.y - d.y);
            const minP = d.radius + player.radius;
            if (distP < minP) {
                const angle = Math.atan2(player.y - d.y, player.x - d.x);
                const push = minP - distP;
                player.x += Math.cos(angle) * push;
                player.y += Math.sin(angle) * push;
            }

            for (const z of entities.zombies) {
                if (!z.active) continue;
                const distZ = Math.hypot(z.x - d.x, z.y - d.y);
                const minZ = d.radius + z.radius;
                if (distZ < minZ) {
                    const angle = Math.atan2(z.y - d.y, z.x - d.x);
                    const push = minZ - distZ;
                    z.x += Math.cos(angle) * push;
                    z.y += Math.sin(angle) * push;
                }
            }
        }
    }

    for (const b of entities.bullets) {
      if (!b.active) continue;
      
      let hitDecor = false;
      for (const d of entities.decorations) {
          if (!d.isDestroyed && d.radius > 0) {
              if (Math.hypot(b.x - d.x, b.y - d.y) < d.radius + b.radius) {
                  b.active = false;
                  this.game.spawnSparks(b.x, b.y, 3, '#ccc');
                  hitDecor = true;
                  if (d.isDestructible) {
                      d.takeDamage(b.damage);
                      if (d.isDestroyed) {
                          this.game.spawnSparks(d.x, d.y, 10, d.color);
                          this.game.showFloatingText("CRUMBLED", d.x, d.y - 20, '#94a3b8');
                      }
                  }
                  break;
              }
          }
      }
      if (hitDecor) continue;

      if (b.isEnemy) {
          if (b.isHeal) {
              for (const z of entities.zombies) {
                  if (!z.active) continue;
                  if (z.distanceTo(b) < z.radius + b.radius) {
                        const healAmt = z.maxHp * 0.10;
                        z.hp = Math.min(z.maxHp, z.hp + healAmt);
                        this.game.spawnSparks(z.x, z.y, 5, '#4ade80');
                        b.active = false;
                        break;
                  }
              }
              continue;
          }

          if (player.distanceTo(b) < player.radius + b.radius) {
              if (player.shieldTime <= 0 && player.dashTime <= 0) {
                  const K = 20;
                  const reduction = player.defense / (player.defense + K * player.level);
                  const effectiveDamage = Math.max(1, b.damage * (1 - reduction));
                  
                  player.hp -= effectiveDamage;
                  this.game.showFloatingText(`-${Math.floor(effectiveDamage)}`, player.x, player.y, CONFIG.COLORS.DANGER);
                  this.game.shake += 1; 
                  
                  player.reduceArmorDurability(1);
                  
                  // Status effects for enemy bullets (simplified fixed chance for balance)
                  const proc = Math.random() < 0.25;
                  if (proc) {
                    if (b.isPoison) player.applyStatus('poison', 10.0);
                    if (b.damageType === 'fire') player.applyStatus('burn', 3.0);
                    if (b.damageType === 'ice') player.applyStatus('freeze', 2.0);
                    if (b.damageType === 'shock') player.applyStatus('shock', 1.0);
                  }
                  
                  b.active = false;
              }
          }
          continue;
      }

      for (const z of entities.zombies) {
        if (!z.active) continue;
        if (z.distanceTo(b) < z.radius + b.radius) {
          const armorPen = player.armorPen;
          const effectiveDefense = z.defense * (1 - armorPen);
          const K = 50 + (10 * z.tier);
          const damageReduction = effectiveDefense / (effectiveDefense + K);
          const damage = Math.max(1, b.damage * (1 - damageReduction));
          
          z.takeDamage(damage); 
          
          const lifeSteal = player.lifeSteal;
          if (lifeSteal > 0 && player.hp < player.computedMaxHp) {
              if (player.lifeStealCd <= 0) {
                  const heal = Math.max(1, Math.floor(damage * lifeSteal));
                  player.hp = Math.min(player.computedMaxHp, player.hp + heal);
                  player.lifeStealCd = 0.5;
                  this.game.showFloatingText(`+${heal}`, player.x, player.y - 40, '#4ade80');
                  this.game.spawnSparks(z.x, z.y, 5, '#ef4444'); 
              }
          }
          
          if (b.isCrit) {
              const txt = new TextFloater(z.x, z.y - z.radius - 10, `CRIT! ${Math.floor(damage)}`, '#4ade80', 20);
              this.game.entityManager.texts.push(txt);
          } else {
              this.game.showFloatingText(Math.floor(damage).toString(), z.x, z.y - z.radius, '#fff');
          }
          
          this.game.spawnSparks(b.x, b.y, 4, b.color);
          
          // --- ELEMENTAL PROC LOGIC ---
          // Use the effect chance from the weapon (stored on bullet)
          // Fallback to 5% if undefined
          const chance = (b as any).effectChance ?? 0.05;
          if (Math.random() < chance) {
              if (b.isPoison) z.applyStatus('poison', 5.0);
              if (b.damageType === 'fire') {
                  z.applyStatus('burn', 3.0);
              } else if (b.damageType === 'ice') {
                  z.applyStatus('freeze', 2.0);
              } else if (b.damageType === 'shock') {
                  z.applyStatus('shock', 1.0);
              } else if (b.damageType === 'poison') {
                  z.applyStatus('poison', 5.0);
              }
          }
          
          if (z.hp <= 0 && z.active) {
              this.game.onZombieDie(z);
          }

          if (b.pierce > 0) { 
              b.pierce--; 
          } else { 
              b.active = false; 
              break; 
          }
        }
      }
    }

    for (const z of entities.zombies) {
      if (!z.active) continue;
      const dist = z.distanceTo(player);
      if (dist < z.radius + player.radius) {
        if (player.shieldTime <= 0 && z.hitCd <= 0 && player.dashTime <= 0) {
          const baseDmg = z.damage; 
          const K = 20;
          const reduction = player.defense / (player.defense + K * player.level);
          const dmg = Math.max(1, baseDmg * (1 - reduction));

          player.hp -= dmg; 
          z.hitCd = 0.5;
          player.reduceArmorDurability(2);
          
          const angle = Math.atan2(z.y - player.y, z.x - player.x);
          const recoilDist = 50; 
          z.x += Math.cos(angle) * recoilDist;
          z.y += Math.sin(angle) * recoilDist;
          
          this.game.showFloatingText(`-${Math.floor(dmg)}`, player.x, player.y, CONFIG.COLORS.DANGER);
        } else if (player.shieldTime > 0 || player.dashTime > 0) {
           const angle = Math.atan2(z.y - player.y, z.x - player.x);
           z.x += Math.cos(angle) * 2;
           z.y += Math.sin(angle) * 2;
        }
      }
    }
    
    for (const o of entities.orbits) {
        if (!o.active) continue;
        for (const z of entities.zombies) {
            if (!z.active) continue;
            const d = z.distanceTo(o);
            if (d < o.radius + 20 && d > o.radius - 20) {
                if (o.damageType === 'ice') z.applyStatus('freeze', 0.5);
                if (o.damageType === 'fire') z.applyStatus('burn', 2.0);
            }
        }
    }
    
    for (const cloud of entities.poisonClouds) {
        if (!cloud.active) continue;
        if (cloud.distanceTo(player) < cloud.radius) {
            if (cloud.damageTicker <= 0 && player.shieldTime <= 0) {
                const dmg = 10;
                player.hp -= dmg;
                this.game.showFloatingText(`-${dmg}`, player.x, player.y - 20, '#84cc16');
                cloud.damageTicker = 0.5;
                player.reduceArmorDurability(1);
            }
        }
    }

    for(const l of entities.loot) {
        if (!l.active) continue;
        if (l.pickupDelay > 0) continue;

        if (l.distanceTo(player) < player.radius + 30) {
            if (l.item.category === ItemCategory.INSTANT || l.item.category === ItemCategory.CURRENCY) {
                l.active = false;
                this.game.useItem(l.item);
                let txt = l.item.name;
                if (l.item.id === 'gold_coin') txt = `+${Math.floor(l.item.value || 0)} Gold`;
                else if (l.item.id === 'orb_hp') txt = `+${Math.floor(l.item.value || 0)} HP`;
                else if (l.item.id === 'orb_mp') txt = `+${Math.floor(l.item.value || 0)} MP`;
                else if (l.item.id === 'orb_exp') txt = `+${Math.floor(l.item.value || 0)} EXP`;
                this.game.showFloatingText(txt, player.x, player.y - 20, l.item.color);
            } 
            else {
                if (player.addItemToInventory(l.item, 1)) {
                    l.active = false; 
                    this.game.showFloatingText(`+${l.item.name}`, player.x, player.y - 20, '#fff');
                } else {
                    if (l.life > 5) l.life = 5; 
                }
            }
        }
    }
  }
}
