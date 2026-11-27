
import { CONFIG, TAU } from '../../constants';
import { Zombie } from '../entities/Zombie';
// Fix: Use character/Player to unify the Player class across the game systems
import { Player } from '../character/Player';
import { ZombieManager, ZombieVariant } from './ZombieManager';

export class WaveManager {
  gameTime: number = 0;
  spawnTimer: number = 0;
  
  bossTimer: number = 0;
  miniBossTimer: number = 0;
  isBossAlive: boolean = false; 
  
  // Difficulty is now primarily driven by Map Level
  difficulty: number = 1;
  mapMultiplier: number = 1;

  readonly BOSS_INTERVAL = 30; // Reduced for testing (was 60)
  readonly MINI_BOSS_INTERVAL = 15; // Reduced for testing (was 30)

  constructor() {
    this.reset();
  }

  reset() {
    this.gameTime = 0;
    this.bossTimer = 0;
    this.miniBossTimer = 0;
    this.isBossAlive = false;
    this.difficulty = 1;
    // Note: We don't reset mapMultiplier here because that persists across map travel
  }

  setDifficulty(diff: number) {
    this.difficulty = diff;
  }

  setMapDifficulty(mapLevel: number) {
      // Linear scaling with map level. Map 1 = 1x, Map 10 = 5.5x
      this.mapMultiplier = 1 + (mapLevel - 1) * 0.5;
  }

  onBossDeath() {
      this.isBossAlive = false;
      this.bossTimer = 0; 
  }

  getCurrentLimit() {
      // Scale population but enforce a HARD CAP to prevent overloading
      // Increased base slightly, but multiplier is less aggressive
      const targetPop = 30 + (this.mapMultiplier * 10);
      const maxPop = 200; // HARD CAP for performance
      return Math.floor(Math.min(targetPop, maxPop));
  }

  update(dt: number, currentZombies: Zombie[], player: Player, onSpawn: (z: Zombie) => void) {
    this.gameTime += dt;
    
    if (!this.isBossAlive) {
        this.bossTimer += dt;
    }
    this.miniBossTimer += dt;
    
    // Effective difficulty is based on Map Level ONLY (plus initial setting)
    const effectiveDifficulty = this.difficulty * this.mapMultiplier;

    // Population Cap scales with Map Level but caps at 200
    const currentLimit = this.getCurrentLimit();

    if (currentZombies.length < currentLimit) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        // NOTE: The actual variant selection logic including `maxActive` checks 
        // is now handled by ZoneManager.attemptSpawn calling back to here.
        // WaveManager basically just says "Time to spawn something", ZoneManager decides WHAT.
        
        // This method is called from Game.ts -> ZoneManager.ts, so the actual spawning logic is in ZoneManager
        // which now handles the 'per-variant' limits.
        
        // This is strictly a timer reset.
        this.spawnTimer = Math.max(0.1, 0.8 - (this.mapMultiplier * 0.02)); // Slower spawn rate increase
      }
    }
  }
}
