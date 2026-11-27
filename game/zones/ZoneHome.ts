
import { ZoneConfig } from './ZoneTypes';
import { CONFIG } from '../../constants';

export const ZoneHome: ZoneConfig = {
    id: 0,
    name: "Safe Haven",
    dangerLevel: 0,
    maxZombies: 0,
    spawnRate: 9999,
    weather: 'clear', // Safe zones are clear
    biome: 'plains',
    
    // Override default world size for this zone
    worldWidth: CONFIG.ZONE_HOME_WIDTH,
    worldHeight: CONFIG.ZONE_HOME_HEIGHT,
    
    spawnWeights: [],
    miniBossConfig: undefined
};
