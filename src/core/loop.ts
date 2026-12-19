/**
 * Fixed-timestep game loop (60 updates/sec) with interpolated rendering.
 * Prevents tunneling and physics drift on variable-refresh displays or tab switches.
 */

export const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05; // Clamp spiral-of-death when tab resumes

export interface LoopCallbacks {
  update: (dt: number) => void;
  render: (alpha: number, elapsedSec: number) => void;
}

export class GameLoop {
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private elapsedSec = 0;
  private running = false;

  // Lightweight smoothed FPS & frame-time metrics for F3 debug overlay
  private fpsSamples = 0;
  private fpsTimer = 0;
  fps = 60;
  frameMs = 16.6;

  constructor(private callbacks: LoopCallbacks) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    const tick = (now: number): void => {
      if (!this.running) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const clampedDt = rawDt < 0 ? 0 : rawDt > MAX_FRAME_DT ? MAX_FRAME_DT : rawDt;

      this.frameMs = this.frameMs * 0.9 + rawDt * 1000 * 0.1;
      this.fpsSamples++;
      this.fpsTimer += rawDt;
      if (this.fpsTimer >= 0.4) {
        this.fps = Math.round(this.fpsSamples / this.fpsTimer);
        this.fpsSamples = 0;
        this.fpsTimer = 0;
      }

      this.accumulator += clampedDt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 5) {
        this.callbacks.update(FIXED_DT);
        this.accumulator -= FIXED_DT;
        this.elapsedSec += FIXED_DT;
        steps++;
      }

      const alpha = this.accumulator / FIXED_DT;
      this.callbacks.render(alpha, this.elapsedSec);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
