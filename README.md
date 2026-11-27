
# Mini Zombie Shooter Reforged - Developer Documentation

## 🏗 Architecture Overview

*   **Engine**: Custom HTML5 Canvas renderer (`Game.ts`).
*   **ECS-Lite**: `EntityManager` manages all entities (Zombies, Projectiles, Particles).
*   **State Management**: React handles UI overlays (HUD, Inventory, Menus); Game Loop handles logic.
*   **AI**: Strategy Pattern in `EnemyAI.ts` (Chase, Ranged, Boss, etc.).
*   **Procedural Gen**: `ZoneManager.ts` generates infinite maps (Zone 3+).

## 🎮 Gameplay Systems

### 1. Player & Progression
*   **Stats**: HP, MP, ZP (Zombie Points), EXP, Damage, Defense, Speed.
*   **Vehicle Classes**:
    *   **Speedster**: High Speed, Low HP/Def.
    *   **Tank**: High HP/Def, Low Speed.
    *   **Mech**: Very Slow, Massive Stats.
*   **Leveling**: EXP curve increases exponentially. Level up grants Stat Points & Skill Points.

### 2. Skills (`SkillSystem.ts`)
| Key | Skill Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **1-7** | Photon, Shock, Arc, Shield, Bomb | Basic | Mana-based active skills. |
| **Space**| **Dash** | Utility | Quick burst movement. Uses ZP. **Unlocked by Default (Lv.1).** |
| **Ult** | Meteor, Time Stop, Blackhole | Ultimate | High impact, costs ZP. |

### 3. Equipment & Upgrading (`ItemManager.ts` / `Game.ts`)
*   **Slots**: Main Gun, Chassis, Engine, Tires, Radar, Core, Chip, Aux.
*   **Tiers**:
    *   **Common (+1~4)**: Uses *Scrap Metal*.
    *   **Rare (+5~7)**: Uses *Fiber Cloth*.
    *   **Epic (+8~9)**: Uses *Mechanical Gear*.
    *   **Legendary (+10~12)**: Uses *Advanced Alloy*.
    *   **Mythical (+13~15)**: Uses *Plasma Crystal*.
    *   **Divine (+16~20)**: Uses *Starlight Fragment*.
*   **Awakening**: At +20, use *Void Core*. Resets level visual, doubles stats, unlocks **3 Sockets**.
*   **Sockets**: Insert Soulstones (Ruby, Sapphire, Topaz, Amethyst) for flat stats.

### 4. Enemies (`ZombieManager.ts` / `EnemyAI.ts`)
| Type | AI Behavior | Description |
| :--- | :--- | :--- |
| **Walker** | Chase | Basic enemy. |
| **Runner** | Runner | Fast, dashes occasionally. |
| **Tank** | Chase | Slow, high HP. |
| **Sniper** | Sniper | Long range, laser sight aim. |
| **Bomber** | Bomber | Explodes on contact. |
| **Healer** | Healer | Heals allies/bosses. |
| **Mini Boss**| Boss (Cautious) | Higher stats, retreats when low. |
| **Mutant** | Boss (Aggressive) | Spider visual. Spawns minions, uses Poison Bomb. **30s Spawn Timer.** |

### 5. Zones (`ZoneManager.ts`)
*   **Home (Zone 0)**: Safe zone. NPCs (Guide, Shop). No enemies.
*   **Zone 1**: The Outskirts. Rain weather. Weak enemies.
*   **Zone 2**: Industrial Sector. Storm weather. Tank/Runner enemies. Mutant Boss.
*   **Zone 3+**: Procedurally generated. Danger Level scales linearly.

### 6. Environment
*   **Weather**: Rain, Storm, Snow, Clear. Affects visuals and wind physics.
*   **Decorations**: Trees, Rocks, Walls (Destructible).
*   **Destruction**: Walls turn to Rubble when destroyed. Rebuild after 60s.

### 7. Visual Effects & Particles (`Particles.ts` / `EnvironmentSystem.ts`)
*   **Skill Visuals**:
    *   **Beam**: Gradient line with inner core (Photon).
    *   **Shockwave**: Expanding ring distortion (Shock).
    *   **Lightning**: Recursive segment generation (Arc, Static).
    *   **Orbit**: Rotating projectiles (Frost/Fire Orbs).
    *   **Black Hole**: Accretion disk animation (Gravity).
    *   **Cleave**: Cone swipe overlay.
*   **Particles**:
    *   **Sparks**: Simple physics-based debris for impacts.
    *   **Explosions**: Expanding flash and core animations.
    *   **Poison Cloud**: Alpha-blended bubbling circles.
    *   **Ghost Trail**: After-images used for Dash.
    *   **Floating Text**: Damage numbers, critical hits, and level-up notifications.
*   **Atmosphere & Post-FX**:
    *   **Weather**: Rain drops, Snow flakes, Lightning flashes (Screen Flash).
    *   **Screen Shake**: Applied on heavy hits, explosions, and boss spawns.
    *   **Bloom**: Global composite operation overlay for bright effects.
    *   **Time Stop**: Global time scaling for "Time" ultimate.

## 🛠 Controls & Debugging
*   **WASD**: Move
*   **Mouse**: Aim & Shoot
*   **Space**: Dash
*   **1-9**: Skills
*   **Q/E/R/F**: Quick Items
*   **B**: Inventory
*   **C**: Character
*   **K**: Skills
*   **V**: Equipment
*   **M**: Map (Teleport available via items)
*   **T**: Quests
*   **` (Backtick)**: Toggle FPS / Entity Count.

## 🐛 Known Issues / To-Do
*   [ ] Add Audio System.
*   [ ] Implement Save/Load system (LocalStorage).
*   [ ] Add more Boss variants for Zone 3+.
*   [ ] Optimize particle rendering for very high entity counts (>500).
