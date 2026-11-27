
import { Game } from '../Game';
import { CONFIG, TAU } from '../../constants';
import { WeatherType } from '../zones/ZoneTypes';

interface RainDrop {
    x: number;
    y: number;
    len: number;
    speed: number;
    z: number; // For parallax speed
}

export class EnvironmentSystem {
    game: Game;
    rainDrops: RainDrop[] = [];
    snowFlakes: RainDrop[] = [];
    
    lightningTimer: number = 0;
    lightningIntensity: number = 0;
    
    // Cycle Tracking (The "Real" Weather)
    weatherTimer: number = 0;
    private _cycleWeather: WeatherType = 'rain'; // Default start for dynamic zones
    private _nextWeather: WeatherType = 'storm';
    
    // Render State (What player sees)
    currentWeather: WeatherType = 'clear';
    
    // Wind Simulation
    windSpeed: number = 0; 
    windTimer: number = 0;
    
    // Forecast
    readonly WEATHER_CYCLE_DURATION = 60; // 60 seconds

    constructor(game: Game) {
        this.game = game;
        // Initial setup
        const zone = this.game.zoneManager.currentZone;
        this._cycleWeather = zone.dynamicWeather ? zone.weather : 'rain';
        this.currentWeather = zone.weather;
        this.initParticles();
    }
    
    // --- PERSISTENCE METHODS ---
    getState() {
        return {
            current: this._cycleWeather, // Save the CYCLE weather, not the rendered one
            next: this._nextWeather,
            timer: this.weatherTimer
        };
    }
    
    setState(data: { current: string, next: string, timer: number }) {
        if (!data) return;
        this._cycleWeather = data.current as WeatherType;
        this._nextWeather = data.next as WeatherType;
        this.weatherTimer = data.timer;
        
        // If we loaded into a dynamic zone, sync render immediately
        if (this.game.zoneManager.currentZone.dynamicWeather) {
            this.currentWeather = this._cycleWeather;
        }
        this.initParticles();
    }
    // ---------------------------

    initParticles() {
        this.rainDrops = [];
        const count = 150; 
        for(let i=0; i<count; i++) {
            this.rainDrops.push({
                x: Math.random() * CONFIG.CANVAS_WIDTH,
                y: Math.random() * CONFIG.CANVAS_HEIGHT,
                len: 20 + Math.random() * 20,
                speed: 900 + Math.random() * 300,
                z: 0.5 + Math.random() * 0.5
            });
        }
        
        this.snowFlakes = [];
        const snowCount = 100;
        for(let i=0; i<snowCount; i++) {
            this.snowFlakes.push({
                x: Math.random() * CONFIG.CANVAS_WIDTH,
                y: Math.random() * CONFIG.CANVAS_HEIGHT,
                len: 2 + Math.random() * 2, 
                speed: 60 + Math.random() * 60,
                z: 0.5 + Math.random() * 0.5
            });
        }
    }

    get weather(): string {
        return this.currentWeather;
    }
    
    // Returns warning text if weather change is imminent (last 10s)
    getForecast(): string | null {
        if (!this.game.zoneManager.currentZone.dynamicWeather) return null;
        
        const timeRemaining = this.WEATHER_CYCLE_DURATION - this.weatherTimer;
        if (timeRemaining <= 10) {
            return `⚠ ${this._nextWeather.toUpperCase()} INCOMING`;
        }
        return null;
    }

    update(dt: number) {
        const zone = this.game.zoneManager.currentZone;
        
        // --- 1. Cycle Logic (Always runs to keep continuity) ---
        // Even if in Home base (safe), the "world weather" keeps ticking
        this.weatherTimer += dt;
        if (this.weatherTimer > this.WEATHER_CYCLE_DURATION) { 
            this.weatherTimer = 0;
            this.cycleWeather(); // Updates _cycleWeather
        }

        // --- 2. Display Logic ---
        if (zone.dynamicWeather) {
            // In dynamic zones, show the cycle weather
            if (this.currentWeather !== this._cycleWeather) {
                this.currentWeather = this._cycleWeather;
                this.game.showFloatingText(`Weather: ${this.currentWeather.toUpperCase()}`, this.game.player.x, this.game.player.y - 100, '#fff');
            }
        } else {
            // In static zones (Home/Boss), force the zone's specific weather
            this.currentWeather = zone.weather;
        }

        // --- 3. Wind Logic ---
        this.windTimer += dt;
        
        const baseWind = Math.sin(this.windTimer * 0.5) * 50 + Math.sin(this.windTimer * 1.5) * 20;
        
        if (this.currentWeather === 'storm') {
            const gust = Math.sin(this.windTimer * 2.5) * 150;
            const surge = (Math.sin(this.windTimer * 0.2) > 0.8) ? 300 : 0;
            this.windSpeed = baseWind + gust + surge - 100; 
        } else if (this.currentWeather === 'rain') {
            this.windSpeed = baseWind - 50; 
        } else {
            this.windSpeed = baseWind;
        }

        this.applyWeatherEffects(dt);

        const cam = this.game.camera;
        const w = CONFIG.CANVAS_WIDTH;
        const h = CONFIG.CANVAS_HEIGHT;
        const buffer = 200; 

        // --- Particle Physics ---
        if (this.currentWeather === 'rain' || this.currentWeather === 'storm') {
            this.rainDrops.forEach(d => {
                d.y += d.speed * dt;
                d.x += this.windSpeed * dt; 

                // Wrap Vertical
                if (d.y > cam.y + h + buffer) {
                    d.y = cam.y - buffer - Math.random() * 100;
                    const windOffset = this.windSpeed * 0.5;
                    d.x = cam.x - buffer - windOffset + Math.random() * (w + buffer * 3); 
                }
            });
        }
        
        if (this.currentWeather === 'snow') {
            this.snowFlakes.forEach(d => {
                d.y += d.speed * dt;
                d.x += (this.windSpeed * 0.5 + Math.sin(this.windTimer + d.z * 10) * 20) * dt; 
                
                if (d.y > cam.y + h + buffer) {
                    d.y = cam.y - buffer;
                    d.x = cam.x - buffer + Math.random() * (w + buffer * 2);
                }
            });
        }

        // --- Lightning Logic ---
        if (this.currentWeather === 'storm') {
            this.lightningTimer -= dt;
            if (this.lightningTimer <= 0) {
                this.triggerLightning();
            }
        }
        
        if (this.lightningIntensity > 0) {
            this.lightningIntensity -= dt * 2; // Fade out
        }
    }
    
    cycleWeather() {
        this._cycleWeather = this._nextWeather;
        
        // Determine next weather randomly for the cycle
        const rand = Math.random();
        if (rand > 0.7) this._nextWeather = 'storm';
        else if (rand > 0.4) this._nextWeather = 'rain';
        else this._nextWeather = 'clear';
        
        this.windTimer = 0;
    }
    
    applyWeatherEffects(dt: number) {
        const player = this.game.player;
        if (this.currentWeather === 'rain' || this.currentWeather === 'storm') {
            if (player.mp < player.computedMaxMp) {
                player.mp += 1 * dt; 
            }
        }
    }
    
    triggerLightning() {
        this.lightningIntensity = 0.6 + Math.random() * 0.4;
        this.lightningTimer = 8 + Math.random() * 17; 
        this.game.shake += 5;
        
        // Only damage zombies if we are in a combat zone (Dynamic weather usually implies combat)
        if (this.game.zoneManager.currentZone.dangerLevel > 0 && this.game.zombies.length > 0) {
            if (Math.random() < 0.3) {
                const target = this.game.zombies[Math.floor(Math.random() * this.game.zombies.length)];
                if (target.active) {
                    const dist = target.distanceTo(this.game.player);
                    if (dist < CONFIG.CANVAS_WIDTH) {
                        target.takeDamage(100);
                        target.applyStatus('shock', 3.0);
                        this.game.showFloatingText("THUNDERSTRUCK!", target.x, target.y - 40, '#facc15');
                        this.game.spawnSparks(target.x, target.y, 10, '#facc15');
                    }
                }
            }
        }
    }

    draw(ctx: CanvasRenderingContext2D) {
        const cam = this.game.camera;
        const w = CONFIG.CANVAS_WIDTH;
        const h = CONFIG.CANVAS_HEIGHT;

        // 1. Atmosphere Overlay
        let overlayColor = '';
        if (this.currentWeather === 'rain') overlayColor = 'rgba(10, 20, 35, 0.15)';
        else if (this.currentWeather === 'storm') overlayColor = 'rgba(5, 5, 20, 0.4)';
        else if (this.currentWeather === 'snow') overlayColor = 'rgba(200, 220, 255, 0.1)';
        else if (this.currentWeather === 'fog') overlayColor = 'rgba(200, 200, 200, 0.15)';

        if (overlayColor) {
            ctx.fillStyle = overlayColor;
            ctx.fillRect(cam.x, cam.y, w, h);
        }

        // 2. Weather Particles
        const drawPadding = 100;
        const left = cam.x - drawPadding;
        const right = cam.x + w + drawPadding;
        const top = cam.y - drawPadding;
        const bottom = cam.y + h + drawPadding;

        if (this.currentWeather === 'rain' || this.currentWeather === 'storm') {
            ctx.strokeStyle = 'rgba(180, 210, 255, 0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            
            const slantX = this.windSpeed * 0.04; 

            this.rainDrops.forEach(d => {
                if (d.x > left && d.x < right && d.y > top && d.y < bottom) {
                    ctx.moveTo(d.x, d.y);
                    ctx.lineTo(d.x + slantX, d.y + d.len);
                }
            });
            ctx.stroke();
        }
        
        if (this.currentWeather === 'snow') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.beginPath();
            this.snowFlakes.forEach(d => {
                if (d.x > left && d.x < right && d.y > top && d.y < bottom) {
                    ctx.moveTo(d.x, d.y);
                    ctx.arc(d.x, d.y, d.len * d.z, 0, TAU);
                }
            });
            ctx.fill();
        }

        // 3. Lightning Flash
        if (this.lightningIntensity > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${this.lightningIntensity * 0.25})`;
            ctx.fillRect(cam.x, cam.y, w, h);
        }
    }
    
    getClockString(): string {
        const now = new Date();
        return now.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
}
