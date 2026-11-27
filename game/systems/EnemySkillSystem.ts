
import { Game } from '../Game';
import { Zombie } from '../entities/Zombie';
import { Bullet, FrostEffect, ExplosionEffect } from '../entities/Particles';
import { BombProjectile } from '../entities/SkillEntities';
import { TAU, CONFIG } from '../../constants';

// This is now a Library of skills that the AI can call upon.
export class EnemySkillSystem {
    
    static castShoot(game: Game, z: Zombie, angle: number) {
        // Red bullet (Physical)
        const b = new Bullet(z.x, z.y, angle, 400, 2, '#ef4444');
        b.damage = z.damage; 
        b.radius = 8;
        b.isEnemy = true;
        game.bullets.push(b);
    }

    static castSnipe(game: Game, z: Zombie, angle: number) {
        // High velocity, high damage bullet
        const b = new Bullet(z.x, z.y, angle, 800, 2, '#fca5a5');
        b.damage = z.damage * 4; 
        b.radius = 6;
        b.isEnemy = true;
        game.bullets.push(b);
        // Reduced sparks
        game.spawnSparks(z.x, z.y, 5, '#ef4444');
    }

    static castPoisonShot(game: Game, z: Zombie, angle: number) {
        // Green bullet (Poison)
        const b = new Bullet(z.x, z.y, angle, 350, 2.5, '#84cc16');
        b.damage = Math.ceil(z.damage * 0.8);
        b.radius = 10;
        b.isEnemy = true;
        b.isPoison = true; // Apply DoT on hit
        game.bullets.push(b);
    }
    
    static castPoisonBomb(game: Game, z: Zombie, targetX: number, targetY: number) {
        // Arcing bomb that spawns cloud on impact
        const bomb = new BombProjectile(z.x, z.y, targetX, targetY, 'poison');
        game.bombs.push(bomb);
        if (Math.random() > 0.5) game.showFloatingText("POISON BOMB!", z.x, z.y - 50, '#84cc16');
    }

    static castHeal(game: Game, z: Zombie) {
        // Self Heal
        z.hp = Math.min(z.maxHp, z.hp + z.maxHp * 0.20); 
        if (Math.random() > 0.5) game.showFloatingText("HEAL", z.x, z.y - 40, '#4ade80');
        // Visual is cheap enough
        game.effects.push(new FrostEffect(z.x, z.y, z.radius + 30, '#4ade80'));
    }

    static castAreaHeal(game: Game, z: Zombie) {
        // Heal nearby allies
        const range = 200;
        game.effects.push(new FrostEffect(z.x, z.y, range, 'rgba(74, 222, 128, 0.4)'));
        
        game.zombies.forEach(ally => {
            if (ally.active && ally.distanceTo(z) < range) {
                const healAmt = ally.maxHp * 0.15;
                ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
                // Reduced particle spam
                if (Math.random() > 0.7) game.spawnSparks(ally.x, ally.y, 2, '#4ade80');
            }
        });
    }
    
    static castHealShot(game: Game, z: Zombie, target: Zombie) {
        const angle = Math.atan2(target.y - z.y, target.x - z.x);
        // Green Projectile
        const b = new Bullet(z.x, z.y, angle, 400, 1.5, '#4ade80');
        b.damage = 0; // No damage
        b.radius = 6;
        b.isEnemy = true;
        b.isHeal = true; // Heal flag
        game.bullets.push(b);
    }

    static castSummonSpider(game: Game, z: Zombie) {
        // Spawn 2 Runner Spiders nearby
        for(let i=0; i<2; i++) {
            const spawnAngle = Math.random() * TAU;
            const dist = 40;
            const sx = z.x + Math.cos(spawnAngle) * dist;
            const sy = z.y + Math.sin(spawnAngle) * dist;
            
            const minion = new Zombie(sx, sy, game.zoneManager.currentZone.dangerLevel, false, 2, 'runner');
            game.zombies.push(minion);
            
            game.spawnSparks(sx, sy, 5, '#a78bfa');
        }
    }

    static castDash(game: Game, z: Zombie, angle: number) {
        // Simple dash
        const dashSpeed = 400;
        z.x += Math.cos(angle) * dashSpeed * 0.3; // Instant burst
        z.y += Math.sin(angle) * dashSpeed * 0.3;
        // Reduced sparks
        if (Math.random() > 0.5) game.spawnSparks(z.x, z.y, 4, '#fff');
    }

    static castSelfDestruct(game: Game, z: Zombie) {
        // Kill self
        z.hp = 0;
        z.active = false;
        game.onZombieDie(z); 

        // Spawn Explosion
        game.effects.push(new ExplosionEffect(z.x, z.y, 180));
        game.shake += 15;
        
        // Damage Player in Range
        const dist = z.distanceTo(game.player);
        if (dist < 180) {
            const dmg = z.damage * 5; 
            if (game.player.shieldTime <= 0) {
                game.player.hp -= dmg;
                game.showFloatingText(`-${dmg}`, game.player.x, game.player.y, CONFIG.COLORS.DANGER);
            } else {
                game.showFloatingText("BLOCKED", game.player.x, game.player.y, '#38bdf8');
            }
        }
    }
}
