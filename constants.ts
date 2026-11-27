


export const CONFIG = {
  // Viewport (Screen)
  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  
  // World (Map) - Default / Max
  WORLD_WIDTH: 3000,
  WORLD_HEIGHT: 2000,

  // Home Zone Size
  ZONE_HOME_WIDTH: 1000,
  ZONE_HOME_HEIGHT: 1000,

  PLAYER_SPEED: 220,
  PLAYER_HP: 100,
  PLAYER_MP: 100,
  MP_REGEN: 5, 
  
  BASE_ZOMBIE_HP: 30,
  BASE_ZOMBIE_SPEED: 70,
  BULLET_SPEED: 700,
  FIRE_RATE: 6, 
  SPAWN_RATE_BASE: 0.8,
  
  LEVEL_BASE_XP: 100,
  LEVEL_FACTOR: 1.5,
  
  SAFE_ZONE_RADIUS: 350,

  COLORS: {
    BG: '#0b0f14',
    ACCENT: '#5eead4',
    DANGER: '#ff6b6b',
    GOOD: '#86efac',
    WARN: '#facc15',
    MUTED: '#89a3b1',
    PLAYER: '#93c5fd',
    ZOMBIE: '#2dd4bf',
    
    // UI Bars
    HP_BAR: '#ef4444', // Red
    MP_BAR: '#3b82f6', // Blue
    ZP_BAR: '#a855f7', // Purple (Zombie Points)
    EXP_BAR: '#eab308', // Yellow
    
    // Item Glows
    ITEM_EXP: '#facc15', // Yellow
    ITEM_HP: '#ef4444',  // Red
    ITEM_MP: '#3b82f6',  // Blue
    ITEM_BUFF_DMG: '#dc2626', // Dark Red
    ITEM_BUFF_SPD: '#22c55e', // Green
    ITEM_BUFF_DEF: '#94a3b8', // Gray
    COIN: '#fbbf24',
  }
};

export const TAU = Math.PI * 2;
