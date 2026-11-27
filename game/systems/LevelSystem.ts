
import { CONFIG } from '../../constants';

export class LevelSystem {
  
  /**
   * Calculates the XP required to reach the next level.
   * Formula: Base * (Level ^ Factor)
   */
  static getRequiredExp(level: number): number {
      // Curve: 100, 280, 520, 800... steeper curve
      const base = CONFIG.LEVEL_BASE_XP;
      // Linear + Exponential component for better scaling
      return Math.floor(base * Math.pow(level, 1.2) + (level * 50));
  }

  /**
   * Calculates XP gained from killing a zombie.
   * Tier 2 (Normal): 1-2 XP
   * Tier 1 (Mini Boss): 50 XP
   * Tier 0 (Super Boss): 500 XP
   */
  static getXpGain(tier: number, mapLevel: number): number {
      const mapMultiplier = 1 + (mapLevel - 1) * 0.2; // 20% more XP per map level

      if (tier === 2) {
          // Normal: Random 1-2
          const base = Math.random() < 0.5 ? 1 : 2;
          return Math.ceil(base * mapMultiplier);
      } else if (tier === 1) {
          // Mini Boss
          return Math.ceil(50 * mapMultiplier);
      } else {
          // Boss
          return Math.ceil(500 * mapMultiplier);
      }
  }

  /**
   * Calculates Zombie Points (ZP) gained.
   * Normal: 1
   * Mini Boss: 5
   * Boss: 10
   */
  static getZpGain(tier: number): number {
      if (tier === 2) return 1;
      if (tier === 1) return 5;
      return 10;
  }
}
