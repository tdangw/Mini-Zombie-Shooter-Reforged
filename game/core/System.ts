
import { Game } from '../Game';

export abstract class System {
    game: Game;

    constructor(game: Game) {
        this.game = game;
    }

    // Called once when system is added
    abstract init(): void;

    // Called every frame
    abstract update(dt: number): void;
    
    // Optional: Draw debug info or overlays
    draw?(ctx: CanvasRenderingContext2D): void;
}
