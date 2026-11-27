
import { Zombie } from '../entities/Zombie';
// Fix: Use character/Player to unify the Player class across the game systems
import { Player } from '../character/Player';
import { Game } from '../Game';
import { EnemySkillSystem } from '../systems/EnemySkillSystem';
import { CONFIG, TAU } from '../../constants';
import { GameState } from '../../types';

// --- INTERFACE ---
export interface AIBehavior {
    update(dt: number, owner: Zombie, player: Player, game: Game): void;
}

// --- HELPER ---
function stayInBounds(owner: Zombie, game: Game) {
    const pad = 60;
    owner.x = Math.max(pad, Math.min(game.worldWidth - pad, owner.x));
    owner.y = Math.max(pad, Math.min(game.worldHeight - pad, owner.y));
}

// Check for collision with decorations ahead
function handleObstacles(owner: Zombie, game: Game, dt: number): boolean {
    // PERFORMANCE: Randomly skip check for far-away zombies to save CPU
    // Only check collision every other frame or based on random chance for distant mobs
    if (Math.random() > 0.4) return false;

    const avoidRadius = owner.radius + 30;
    for (const d of game.entityManager.decorations) {
        if (d.isDestroyed || d.radius <= 0) continue;
        
        // Simple distance check first before math
        if (Math.abs(owner.x - d.x) > 100 || Math.abs(owner.y - d.y) > 100) continue;

        const dx = owner.x - d.x;
        const dy = owner.y - d.y;
        const distSq = dx*dx + dy*dy;
        const combinedRad = owner.radius + d.radius;
        
        if (distSq < (combinedRad + avoidRadius) * (combinedRad + avoidRadius)) {
            const dist = Math.sqrt(distSq);
            const pushX = dx / dist;
            const pushY = dy / dist;
            const force = 3.0 * (1 - (dist / (combinedRad + avoidRadius)));
            
            if (dist < combinedRad + 5 && d.isDestructible) {
                if (owner.hitCd <= 0) {
                    owner.hitCd = 0.5;
                    d.takeDamage(20); 
                    // PERFORMANCE: Reduce spark emission frequency drastically
                    if (Math.random() > 0.8) game.spawnSparks(d.x, d.y, 2, '#ccc');
                }
            }
            owner.x += pushX * owner.speed * dt * force;
            owner.y += pushY * owner.speed * dt * force;
        }
    }
    return false;
}

function applySeparation(owner: Zombie, game: Game, dt: number) {
    let sepX = 0; let sepY = 0; let count = 0;
    const sepRadius = owner.radius * 2.5;
    
    // PERFORMANCE: Drastically reduced check limit from 15 to 3
    // In a horde, checking just 3 neighbors is enough to create "flow" without lag
    const checkLimit = 3; 
    let checked = 0;

    for (const other of game.zombies) {
        if (other === owner || !other.active) continue;
        
        // Quick AABB check before distance
        if (Math.abs(owner.x - other.x) > sepRadius) continue;
        if (Math.abs(owner.y - other.y) > sepRadius) continue;

        const dx = owner.x - other.x;
        const dy = owner.y - other.y;
        const distSq = dx*dx + dy*dy;
        if (distSq < sepRadius * sepRadius && distSq > 0.1) {
            const dist = Math.sqrt(distSq);
            const force = (sepRadius - dist) / sepRadius; 
            sepX += (dx / dist) * force;
            sepY += (dy / dist) * force;
            count++;
        }
        checked++; if (checked > checkLimit) break; 
    }
    if (count > 0) {
        const strength = 1.5; 
        owner.x += sepX * strength * owner.speed * dt;
        owner.y += sepY * strength * owner.speed * dt;
    }
}

// Leash logic: If too far from spawn, go back
function checkLeash(owner: Zombie, maxDist: number) {
    const distFromSpawn = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
    if (distFromSpawn > maxDist) {
        owner.aiState = 'returning';
    }
}

// --- CONCRETE BEHAVIORS ---

export class ChaseAI implements AIBehavior {
    stateTimer: number = 0;
    wanderTarget: { x: number, y: number } | null = null;
    tankFireTimer: number = 2.0; 

    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        
        if (game.state === GameState.GAME_OVER || game.isSpectating) { 
            owner.aiState = 'wander'; 
        }

        const dist = owner.distanceTo(player);
        const detectionRange = 400; // Reduced from 450
        // REDUCED LEASH DISTANCE: Giving up sooner
        const LEASH_DIST = 600; // Reduced from 700

        // 1. Returning Logic (Highest priority until home)
        if (owner.aiState === 'returning') {
            const distToHome = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
            if (distToHome < 100) {
                // Arrived home
                owner.aiState = 'wander';
                this.stateTimer = 2.0;
            } else {
                handleObstacles(owner, game, dt);
                // Move straight home, slightly faster
                owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt, 1.2);
            }
            stayInBounds(owner, game);
            return;
        }

        // 2. Normal State Logic
        if (owner.aiState !== 'chase') {
            if (dist < detectionRange && game.state !== GameState.GAME_OVER && !game.isSpectating) {
                owner.aiState = 'chase';
            }
        }

        if (owner.aiState === 'idle') {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                owner.aiState = 'wander';
                this.stateTimer = 2 + Math.random() * 4;
                const angle = Math.random() * TAU;
                const r = 100 + Math.random() * 100;
                const cx = owner.spawnX; 
                const cy = owner.spawnY;
                this.wanderTarget = {
                    x: cx + Math.cos(angle) * r,
                    y: cy + Math.sin(angle) * r
                };
            }
        } 
        else if (owner.aiState === 'wander') {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0 || !this.wanderTarget) {
                owner.aiState = 'idle';
                this.stateTimer = 3 + Math.random() * 3;
                this.wanderTarget = null;
            } else {
                handleObstacles(owner, game, dt);
                owner.moveTowards(this.wanderTarget, dt, 0.3);
            }
        }
        else if (owner.aiState === 'chase') {
            checkLeash(owner, LEASH_DIST);
            
            // Hard distance cap from player (Reduced)
            if (dist > 650) { // Reduced from 750
                owner.aiState = 'returning'; // Too far from player, go home
            }
            
            applySeparation(owner, game, dt);
            handleObstacles(owner, game, dt);
            
            if (owner.variant === 'tank') {
                this.tankFireTimer -= dt;
                if (this.tankFireTimer <= 0 && dist < 550) {
                    const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                    EnemySkillSystem.castShoot(game, owner, angle);
                    this.tankFireTimer = 3.0 + Math.random() * 2.0; 
                }
            }
            
            if (owner.isGuardian && owner.assignedBoss && owner.assignedBoss.active) {
                const boss = owner.assignedBoss;
                const guardRadius = boss.radius + 60;
                if (owner.distanceTo(boss) > guardRadius + 50) {
                    owner.moveTowards(boss, dt, 1.2); 
                } else {
                    owner.moveTowards(player, dt);
                }
            } else {
                owner.moveTowards(player, dt);
            }
        }
        
        stayInBounds(owner, game);
    }
}

export class RunnerAI implements AIBehavior {
    dashCooldown: number = 2.0;
    dashTimer: number = 0;
    stateTimer: number = 0;
    patrolDir: number = 0;

    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        
        if (game.state === GameState.GAME_OVER || game.isSpectating) { 
            owner.aiState = 'wander'; 
        }
        
        // Return Logic
        if (owner.aiState === 'returning') {
            const distToHome = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
            if (distToHome < 50) {
                owner.aiState = 'wander';
            } else {
                handleObstacles(owner, game, dt);
                owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt, 1.5);
            }
            return;
        }
        
        const dist = owner.distanceTo(player);

        if (owner.aiState !== 'chase' && dist < 450 && game.state !== GameState.GAME_OVER && !game.isSpectating) { // Reduced from 500
            owner.aiState = 'chase';
        }

        if (owner.aiState === 'chase') {
            checkLeash(owner, 550); // Reduced from 600
            
            if (dist > 650) owner.aiState = 'returning'; // Reduced from 700

            applySeparation(owner, game, dt);
            handleObstacles(owner, game, dt);

            this.dashTimer -= dt;
            if (dist > 150 && this.dashTimer <= 0) {
                const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                EnemySkillSystem.castDash(game, owner, angle);
                this.dashTimer = this.dashCooldown + Math.random();
            } else {
                owner.moveTowards(player, dt);
            }
        } else {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                this.stateTimer = 1.0 + Math.random();
                this.patrolDir = (Math.random() * TAU);
                owner.aiState = Math.random() > 0.5 ? 'wander' : 'idle';
            }
            
            if (owner.aiState === 'wander') {
                handleObstacles(owner, game, dt);
                // Wander around Spawn
                const distSpawn = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
                if (distSpawn > 200) {
                    // Turn back to spawn
                    owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt, 0.5);
                } else {
                    owner.x += Math.cos(this.patrolDir) * owner.speed * 0.6 * dt;
                    owner.y += Math.sin(this.patrolDir) * owner.speed * 0.6 * dt;
                    owner.angle = this.patrolDir;
                }
            }
        }
        stayInBounds(owner, game);
    }
}

export class RangedAI implements AIBehavior {
    preferredDist: number = 300;
    shootTimer: number = 2.0;
    dodgeTimer: number = 0;

    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        if (game.state === GameState.GAME_OVER || game.isSpectating) { owner.aiState = 'idle'; }

        if (owner.aiState === 'returning') {
            const distToHome = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
            if (distToHome < 50) owner.aiState = 'idle';
            else owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt, 1.2);
            return;
        }

        const dist = owner.distanceTo(player);
        if (owner.aiState !== 'chase' && dist < 550 && game.state !== GameState.GAME_OVER && !game.isSpectating) { // Reduced from 600
            owner.aiState = 'chase';
        }

        if (owner.aiState === 'chase') {
            checkLeash(owner, 600); // Reduced from 700
            
            if (dist > 700) owner.aiState = 'returning'; // Kept similar margin

            applySeparation(owner, game, dt);
            handleObstacles(owner, game, dt);

            const hpPct = owner.hp / owner.maxHp;
            this.shootTimer -= dt;
            this.dodgeTimer -= dt;

            if (this.shootTimer <= 0) {
                const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                EnemySkillSystem.castShoot(game, owner, angle);
                this.shootTimer = 2.0 + Math.random();
                return; 
            }

            if (hpPct < 0.3) {
                const angleAway = Math.atan2(owner.y - player.y, owner.x - player.x);
                owner.x += Math.cos(angleAway) * owner.speed * dt * 1.1;
                owner.y += Math.sin(angleAway) * owner.speed * dt * 1.1;
            } else if (dist > this.preferredDist + 50) {
                owner.moveTowards(player, dt);
            } else if (dist < this.preferredDist - 50) {
                const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                owner.x -= Math.cos(angle) * owner.speed * dt * 0.8;
                owner.y -= Math.sin(angle) * owner.speed * dt * 0.8;
                owner.angle = angle;
            } else {
                const angle = Math.atan2(player.y - owner.y, player.x - owner.x) + Math.PI / 2;
                owner.x += Math.cos(angle) * owner.speed * dt * 0.5;
                owner.y += Math.sin(angle) * owner.speed * dt * 0.5;
                owner.angle = angle - Math.PI/2; 
            }
        } else {
            if (Math.random() < 0.01) owner.angle += Math.PI; 
        }
        stayInBounds(owner, game);
    }
}

export class SniperAI implements AIBehavior {
    state: 'moving' | 'aiming' | 'cooldown' = 'moving';
    timer: number = 2.0; 
    aimDuration: number = 1.5;
    shootTimer: number = 1.0;

    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        if (game.state === GameState.GAME_OVER || game.isSpectating) { owner.aiState = 'idle'; }

        // Leash Check
        checkLeash(owner, 750); // Reduced from 800
        if (owner.aiState === 'returning') {
             owner.isAiming = false;
             const distToHome = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
             if (distToHome < 50) owner.aiState = 'idle';
             else owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt);
             return;
        }

        const dist = owner.distanceTo(player);
        if (owner.aiState !== 'chase' && dist < 700 && game.state !== GameState.GAME_OVER && !game.isSpectating) { // Reduced from 800
            owner.aiState = 'chase';
        }

        if (owner.aiState === 'chase') {
            if (dist > 850) owner.aiState = 'returning'; // Reduced from 900

            if (this.state !== 'aiming') {
                this.shootTimer -= dt;
                if (this.shootTimer <= 0 && dist < 550) {
                    const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                    EnemySkillSystem.castShoot(game, owner, angle);
                    this.shootTimer = 2.5 + Math.random();
                }
            }

            if (this.state === 'moving') {
                owner.isAiming = false;
                applySeparation(owner, game, dt);
                handleObstacles(owner, game, dt);

                if (dist < 450) {
                    const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                    owner.x -= Math.cos(angle) * owner.speed * dt;
                    owner.y -= Math.sin(angle) * owner.speed * dt;
                    owner.angle = angle;
                } else if (dist > 650) {
                    owner.moveTowards(player, dt);
                } else {
                    if (owner.skillCooldown <= 0) {
                        this.timer -= dt;
                        if (this.timer <= 0) {
                            this.state = 'aiming';
                            this.timer = this.aimDuration;
                            owner.aimTarget = player;
                        }
                    } else {
                        const strafe = Math.atan2(player.y - owner.y, player.x - owner.x) + Math.PI/2;
                        owner.x += Math.cos(strafe) * owner.speed * dt * 0.5;
                        owner.y += Math.sin(strafe) * owner.speed * dt * 0.5;
                        owner.angle = strafe - Math.PI/2;
                    }
                }
            } 
            else if (this.state === 'aiming') {
                owner.isAiming = true;
                this.timer -= dt;
                owner.angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                
                if (this.timer <= 0) {
                    const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                    EnemySkillSystem.castSnipe(game, owner, angle);
                    this.state = 'cooldown';
                    this.timer = 3.0;
                    owner.skillCooldown = 8.0;
                    owner.isAiming = false;
                    owner.aimTarget = null;
                }
            } 
            else if (this.state === 'cooldown') {
                this.timer -= dt;
                applySeparation(owner, game, dt);
                handleObstacles(owner, game, dt);
                owner.moveTowards(player, dt, 0.5);
                if (this.timer <= 0) {
                    this.state = 'moving';
                    this.timer = 1.0;
                }
            }
        }
        stayInBounds(owner, game);
    }
}

export class BomberAI implements AIBehavior {
    state: 'chase' | 'priming' | 'wander' = 'chase';
    primeTimer: number = 1.5;
    wanderAngle: number = 0;

    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        if (game.state === GameState.GAME_OVER || game.isSpectating) { owner.aiState = 'wander'; }

        // Bomber Leash
        if (owner.aiState === 'returning') {
             const distToHome = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
             if (distToHome < 50) owner.aiState = 'wander';
             else owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt);
             return;
        }

        const dist = owner.distanceTo(player);
        if (owner.aiState !== 'chase' && dist < 350 && game.state !== GameState.GAME_OVER && !game.isSpectating) owner.aiState = 'chase'; // Reduced from 400

        if (owner.aiState === 'chase') {
            checkLeash(owner, 600); // Reduced from 800
            applySeparation(owner, game, dt);
            handleObstacles(owner, game, dt);

            if (this.state === 'chase') {
                owner.isPriming = false;
                if (dist < 80) {
                    this.state = 'priming';
                    this.primeTimer = 1.5;
                } else {
                    owner.moveTowards(player, dt, 1.2); 
                }
            } 
            else if (this.state === 'priming') {
                owner.isPriming = true;
                this.primeTimer -= dt;
                owner.x += (Math.random() - 0.5) * 2; 
                if (this.primeTimer <= 0) {
                    EnemySkillSystem.castSelfDestruct(game, owner);
                }
            }
        } else if (owner.aiState === 'wander') {
            handleObstacles(owner, game, dt);
            this.wanderAngle += (Math.random() - 0.5) * 0.2;
            owner.angle = this.wanderAngle;
            owner.x += Math.cos(this.wanderAngle) * owner.speed * 0.5 * dt;
            owner.y += Math.sin(this.wanderAngle) * owner.speed * 0.5 * dt;
            stayInBounds(owner, game);
        }
    }
}

export class HealerAI implements AIBehavior {
    actionTimer: number = 2.0;

    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        if (game.state === GameState.GAME_OVER || game.isSpectating) { owner.aiState = 'idle'; }

        // Healer Leash
        if (owner.aiState === 'returning') {
             const distToHome = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
             if (distToHome < 50) owner.aiState = 'idle';
             else owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt);
             return;
        }

        const dist = owner.distanceTo(player);
        if (owner.aiState !== 'chase' && dist < 450 && game.state !== GameState.GAME_OVER && !game.isSpectating) owner.aiState = 'chase'; // Reduced from 500

        if (owner.aiState === 'chase') {
            checkLeash(owner, 650); // Reduced from 800
            
            applySeparation(owner, game, dt);
            handleObstacles(owner, game, dt);
            this.actionTimer -= dt;

            let target = game.zombies.find(z => z.active && z !== owner && z.tier < 2 && z.hp < z.maxHp * 0.8);
            if (!target && owner.hp < owner.maxHp * 0.5) target = owner;
            if (!target) target = game.zombies.find(z => z.active && z !== owner && z.hp < z.maxHp * 0.6 && z.distanceTo(owner) < 400);

            if (target) {
                if (target === owner) {
                    if (this.actionTimer <= 0) {
                        EnemySkillSystem.castHeal(game, owner);
                        this.actionTimer = 5.0;
                    }
                } else {
                    if (this.actionTimer <= 0) {
                        EnemySkillSystem.castHealShot(game, owner, target);
                        this.actionTimer = 2.0; 
                    } else {
                        if (owner.distanceTo(player) < 200) {
                            const angleAway = Math.atan2(owner.y - player.y, owner.x - player.x);
                            owner.x += Math.cos(angleAway) * owner.speed * dt;
                            owner.y += Math.sin(angleAway) * owner.speed * dt;
                            owner.angle = angleAway;
                        } else if (owner.distanceTo(target) > 300) {
                            owner.moveTowards(target, dt);
                        }
                    }
                }
            } else {
                if (this.actionTimer <= 0 && dist < 500) {
                    const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                    EnemySkillSystem.castShoot(game, owner, angle);
                    this.actionTimer = 2.5; 
                }
                if (dist > 400) owner.moveTowards(player, dt);
            }
        }
        stayInBounds(owner, game);
    }
}

export class BossAI implements AIBehavior {
    actionTimer: number = 2.0;
    state: 'chase' | 'attack' | 'cooldown' | 'retreat' = 'chase';
    
    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        
        if (game.state === GameState.GAME_OVER || game.isSpectating) { 
            owner.aiState = 'wander'; // Bosses wander when game over
            // Use basic wander
            owner.angle += (Math.random() - 0.5) * 0.1;
            owner.x += Math.cos(owner.angle) * owner.speed * 0.3 * dt;
            owner.y += Math.sin(owner.angle) * owner.speed * 0.3 * dt;
            stayInBounds(owner, game);
            return;
        }

        // --- BOSS LEASH LOGIC ---
        // Bosses should be territorial
        const distFromSpawn = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
        const MAX_BOSS_RANGE = 900; // Reduced from 1000
        
        if (owner.aiState === 'returning') {
            if (distFromSpawn < 100) {
                owner.aiState = 'chase'; // Reset to ready
            } else {
                handleObstacles(owner, game, dt);
                owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt, 1.5);
                // Heal while returning
                if (owner.hp < owner.maxHp) owner.hp += owner.maxHp * 0.001; 
            }
            return;
        }

        if (distFromSpawn > MAX_BOSS_RANGE) {
            owner.aiState = 'returning';
            return;
        }

        owner.aiState = 'chase'; 
        
        handleObstacles(owner, game, dt);
        
        const hpPct = owner.hp / owner.maxHp;
        const isAggressive = owner.variant === 'mutant'; 
        const isCautious = owner.variant === 'boss' || owner.variant === 'mini';

        const speedMod = (hpPct < 0.5) ? 1.5 : 1.0;
        const timeMod = (hpPct < 0.5) ? 0.5 : 1.0;

        this.actionTimer -= dt;
        const dist = owner.distanceTo(player);

        if (isCautious && hpPct < 0.4 && this.state !== 'retreat' && this.state !== 'attack') {
            if (dist < 400) {
                this.state = 'retreat';
                this.actionTimer = 2.0;
            }
        }

        if (this.state === 'retreat') {
            // Retreat towards spawn point instead of just away from player
            const angleAway = Math.atan2(owner.spawnY - owner.y, owner.spawnX - owner.x);
            owner.x += Math.cos(angleAway) * owner.speed * dt * speedMod;
            owner.y += Math.sin(angleAway) * owner.speed * dt * speedMod;
            owner.angle = angleAway;
            
            if (this.actionTimer <= 0) {
                this.state = 'attack';
                this.actionTimer = 0.5; 
            }
        }
        else if (this.state === 'chase') {
            const approachDist = isAggressive ? 200 : 300;
            
            if (dist > approachDist) {
                owner.moveTowards(player, dt, speedMod);
            } else if (dist < approachDist - 50 && isCautious) {
                const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                owner.x -= Math.cos(angle) * owner.speed * dt;
                owner.y -= Math.sin(angle) * owner.speed * dt;
                owner.angle = angle;
            } else {
                owner.angle = Math.atan2(player.y - owner.y, player.x - owner.x);
            }

            if (this.actionTimer <= 0 || dist < 350) {
                this.state = 'attack';
                this.actionTimer = 1.0 * timeMod; 
            }
        } 
        else if (this.state === 'attack') {
            if (this.actionTimer <= 0) {
                const angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                const roll = Math.random();

                if (isAggressive) {
                    if (roll < 0.4 && owner.skillCooldown <= 0) {
                        EnemySkillSystem.castPoisonBomb(game, owner, player.x, player.y);
                        owner.skillCooldown = 8.0; 
                    } 
                    else if (roll < 0.7 && owner.skillCooldown <= 0) {
                        EnemySkillSystem.castSummonSpider(game, owner); 
                        owner.skillCooldown = 12.0; 
                    } 
                    else {
                        EnemySkillSystem.castPoisonShot(game, owner, angle - 0.2);
                        EnemySkillSystem.castPoisonShot(game, owner, angle);
                        EnemySkillSystem.castPoisonShot(game, owner, angle + 0.2);
                    }
                } else {
                    if (hpPct < 0.3 && roll < 0.4 && owner.skillCooldown <= 0) {
                        EnemySkillSystem.castHeal(game, owner); 
                        owner.skillCooldown = 10.0;
                    } 
                    else if (roll < 0.5) {
                        EnemySkillSystem.castShoot(game, owner, angle - 0.2);
                        EnemySkillSystem.castShoot(game, owner, angle);
                        EnemySkillSystem.castShoot(game, owner, angle + 0.2);
                    } else {
                        EnemySkillSystem.castShoot(game, owner, angle);
                    }
                }

                this.state = 'cooldown';
                this.actionTimer = 1.5 * timeMod;
            }
        } 
        else if (this.state === 'cooldown') {
            const angle = Math.atan2(player.y - owner.y, player.x - owner.x) + Math.PI/2;
            const dir = (Date.now() % 2000 < 1000) ? 1 : -1;
            owner.x += Math.cos(angle) * owner.speed * dt * 0.5 * dir;
            owner.y += Math.sin(angle) * owner.speed * dt * 0.5 * dir;
            owner.angle = angle - Math.PI/2;
            
            if (this.actionTimer <= 0) {
                this.state = (isCautious && hpPct < 0.4) ? 'retreat' : 'chase';
                this.actionTimer = (2.0 + Math.random()) * timeMod;
            }
        }
        stayInBounds(owner, game);
    }
}

export class EliteAI implements AIBehavior {
    state: 'approach' | 'flank' | 'attack' | 'retreat' = 'approach';
    stateTimer: number = 0;
    shotsFired: number = 0;

    update(dt: number, owner: Zombie, player: Player, game: Game) {
        if (owner.stun > 0) return;
        
        if (game.state === GameState.GAME_OVER || game.isSpectating) { 
            owner.aiState = 'wander';
            owner.angle += (Math.random() - 0.5) * 0.1;
            owner.x += Math.cos(owner.angle) * owner.speed * 0.5 * dt;
            owner.y += Math.sin(owner.angle) * owner.speed * 0.5 * dt;
            stayInBounds(owner, game);
            return;
        }

        if (owner.aiState === 'returning') {
             const distToHome = Math.hypot(owner.x - owner.spawnX, owner.y - owner.spawnY);
             if (distToHome < 50) owner.aiState = 'chase';
             else owner.moveTowards({x: owner.spawnX, y: owner.spawnY}, dt);
             return;
        }

        owner.aiState = 'chase';
        checkLeash(owner, 750); // Reduced from 850
        
        applySeparation(owner, game, dt);
        handleObstacles(owner, game, dt);

        this.stateTimer -= dt;
        const dist = owner.distanceTo(player);
        const hpPct = owner.hp / owner.maxHp;

        if (hpPct < 0.4 && this.state !== 'retreat') {
            this.state = 'retreat';
            this.stateTimer = 4.0;
            // Limit Retreat text
            if (Math.random() < 0.2) game.showFloatingText("RETREAT!", owner.x, owner.y - 40, '#fff');
        }

        if (this.state !== 'retreat' && this.state !== 'attack' && this.stateTimer <= 0) {
            const angleToSelf = Math.atan2(owner.y - player.y, owner.x - player.x);
            let angleDiff = player.angle - angleToSelf;
            while (angleDiff > Math.PI) angleDiff -= TAU;
            while (angleDiff < -Math.PI) angleDiff += TAU;

            if (Math.abs(angleDiff) < 0.35) {
                this.state = 'flank';
                this.stateTimer = 1.5;
            }
        }

        switch (this.state) {
            case 'retreat':
                const angleAway = Math.atan2(owner.y - player.y, owner.x - player.x);
                owner.x += Math.cos(angleAway) * owner.speed * dt * 1.3;
                owner.y += Math.sin(angleAway) * owner.speed * dt * 1.3;
                owner.angle = angleAway;
                if (this.stateTimer <= 0 || dist > 700) {
                    this.state = 'approach';
                }
                break;

            case 'flank':
                const angleToP = Math.atan2(player.y - owner.y, player.x - owner.x);
                const strafeAngle = angleToP + Math.PI / 2;
                owner.x += Math.cos(strafeAngle) * owner.speed * dt * 1.2;
                owner.y += Math.sin(strafeAngle) * owner.speed * dt * 1.2;
                owner.angle = angleToP; 
                if (this.stateTimer <= 0) {
                    this.state = 'attack';
                    this.stateTimer = 0.5;
                    this.shotsFired = 0;
                }
                break;

            case 'approach':
                if (dist > 350) {
                    owner.moveTowards(player, dt);
                } else {
                    this.state = 'attack';
                    this.stateTimer = 0.2;
                    this.shotsFired = 0;
                }
                break;

            case 'attack':
                owner.angle = Math.atan2(player.y - owner.y, player.x - owner.x);
                if (this.stateTimer <= 0) {
                    EnemySkillSystem.castShoot(game, owner, owner.angle);
                    this.shotsFired++;
                    this.stateTimer = 0.15;
                    if (this.shotsFired >= 3) {
                        this.state = 'flank';
                        this.stateTimer = 1.5 + Math.random();
                    }
                }
                break;
        }
        stayInBounds(owner, game);
    }
}
