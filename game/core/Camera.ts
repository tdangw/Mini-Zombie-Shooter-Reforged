
import { CONFIG } from '../../constants';
import { Entity } from '../entities/Entity';

export class Camera {
  x: number = 0;
  y: number = 0;
  w: number;
  h: number;

  constructor(width: number, height: number) {
    this.w = width;
    this.h = height;
  }

  follow(target: Entity, worldW: number, worldH: number) {
    // Center the camera on the target
    this.x = target.x - this.w / 2;
    this.y = target.y - this.h / 2;

    // Clamp to world bounds passed from game instance
    this.x = Math.max(0, Math.min(this.x, worldW - this.w));
    this.y = Math.max(0, Math.min(this.y, worldH - this.h));
  }
}
