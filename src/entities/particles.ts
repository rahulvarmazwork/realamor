/**
 * Lightweight pooled particle system for mining chips, placement dust, and footsteps.
 */

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

const POOL_SIZE = 280;

export class ParticleSystem {
  readonly pool: Particle[];
  private cursor = 0;

  constructor() {
    this.pool = new Array<Particle>(POOL_SIZE);
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        color: '#ffffff',
        life: 0,
        maxLife: 0.4,
        gravity: 300,
      };
    }
  }

  private alloc(): Particle {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    return p;
  }

  spawnBurst(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speed = 95,
    gravity = 420
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.8) * speed;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 10;
      p.y = y + (Math.random() - 0.5) * 10;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - 45;
      p.size = 2 + Math.floor(Math.random() * 2.5);
      p.color = colors[i % colors.length];
      p.maxLife = 0.25 + Math.random() * 0.3;
      p.life = p.maxLife;
      p.gravity = gravity;
    }
  }

  spawnDust(x: number, y: number, color = '#d6d3cb', count = 3): void {
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 8;
      p.y = y - Math.random() * 2;
      p.vx = (Math.random() - 0.5) * 32;
      p.vy = -12 - Math.random() * 24;
      p.size = 2 + Math.random() * 1.5;
      p.color = color;
      p.maxLife = 0.22 + Math.random() * 0.16;
      p.life = p.maxLife;
      p.gravity = 25;
    }
  }

  update(dt: number): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  getActiveCount(): number {
    let n = 0;
    for (let i = 0; i < POOL_SIZE; i++) {
      if (this.pool[i].active) n++;
    }
    return n;
  }

  clear(): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool[i].active = false;
    }
  }
}
