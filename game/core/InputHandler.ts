
import { Point } from '../../types';

export class InputHandler {
  keys: Record<string, boolean> = {};
  mouse: Point & { down: boolean } = { x: 0, y: 0, down: false };
  canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bindEvents();
  }

  private bindEvents() {
    window.addEventListener('keydown', (e) => this.keys[e.code] = true);
    window.addEventListener('keyup', (e) => this.keys[e.code] = false);
    
    // Chỉ kích hoạt down khi nhấn chuột trái (button 0)
    this.canvas.addEventListener('pointerdown', (e) => {
        if (e.button === 0) this.mouse.down = true;
    });
    window.addEventListener('pointerup', (e) => {
        if (e.button === 0) this.mouse.down = false;
    });
    
    window.addEventListener('pointermove', (e) => {
      const r = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / r.width;
      const scaleY = this.canvas.height / r.height;
      this.mouse.x = (e.clientX - r.left) * scaleX;
      this.mouse.y = (e.clientY - r.top) * scaleY;
    });
  }

  isDown(code: string): boolean {
    return !!this.keys[code];
  }

  getVector(wKey: string, sKey: string, aKey: string, dKey: string): { x: number, y: number } {
    let x = 0;
    let y = 0;
    if (this.keys[wKey] || this.keys['ArrowUp']) y -= 1;
    if (this.keys[sKey] || this.keys['ArrowDown']) y += 1;
    if (this.keys[aKey] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys[dKey] || this.keys['ArrowRight']) x += 1;
    
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  destroy() {
    this.keys = {};
  }
}
