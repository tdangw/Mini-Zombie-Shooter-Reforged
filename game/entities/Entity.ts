
export abstract class Entity {
  x: number;
  y: number;
  active: boolean = true;
  radius: number = 0;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  // Updated to accept optional Game context for AI entities
  abstract update(dt: number, target?: Entity, gameContext?: any): void;
  abstract draw(ctx: CanvasRenderingContext2D): void;

  distanceTo(other: Entity): number {
    return Math.hypot(this.x - other.x, this.y - other.y);
  }
}
