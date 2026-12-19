/**
 * Smooth follow camera with world-edge clamping, zoom scaling,
 * screen shake support, and fast screen<->world coordinate conversion.
 */

import { TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../world/chunks';

export interface CameraBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
  minTileX: number;
  maxTileX: number;
  minTileY: number;
  maxTileY: number;
}

export class Camera {
  /** Center position in world pixels. */
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  zoom = 2.0;
  viewportW = 1280;
  viewportH = 720;

  private shakeMagnitude = 0;
  private shakeTimer = 0;

  follow = true;
  smoothing = 68; // 0..100
  shakeScale = 0.75; // 0..1
  offsetX = 0;
  offsetY = -10;
  useBoundaries = true;

  worldPxW = WORLD_WIDTH * TILE_SIZE;
  worldPxH = WORLD_HEIGHT * TILE_SIZE;

  userBaseZoom = 2.0;
  autoZoom = true;

  setWorldSize(widthTiles: number, heightTiles: number): void {
    this.worldPxW = widthTiles * TILE_SIZE;
    this.worldPxH = heightTiles * TILE_SIZE;
    this.clampToWorld();
  }

  /** Compute comfortable zoom so portrait/landscape phones and tablets see enough terrain around the player. */
  private computeResponsiveZoom(width: number, height: number): number {
    const base = this.userBaseZoom;
    if (!this.autoZoom) return Math.max(1.0, Math.min(4.0, base));

    // Desktop monitors keep exact player-selected zoom unchanged.
    if (width >= 1024 && height >= 640) {
      return Math.max(1.0, Math.min(4.0, base));
    }

    // Short landscape phones (e.g. 844x390, 667x375): ensure ~17–19 vertical tiles fit comfortably.
    const targetTilesW = width < 640 ? 22 : width < 1024 ? 30 : 38;
    const targetTilesH = height < 440 ? 16 : height < 560 ? 18 : 22;
    const fitW = width / (targetTilesW * TILE_SIZE);
    const fitH = height / (targetTilesH * TILE_SIZE);
    const adaptive = Math.min(base, Math.max(1.0, Math.min(fitW, fitH)));
    return Math.max(1.0, Math.min(4.0, Number(adaptive.toFixed(2))));
  }

  setViewport(width: number, height: number): void {
    this.viewportW = Math.max(1, width);
    this.viewportH = Math.max(1, height);
    this.zoom = this.computeResponsiveZoom(this.viewportW, this.viewportH);
    this.clampToWorld();
  }

  setUserZoom(baseZoom: number, autoZoom?: boolean): void {
    this.userBaseZoom = Math.max(1.0, Math.min(4.0, baseZoom));
    if (autoZoom !== undefined) this.autoZoom = autoZoom;
    this.zoom = this.computeResponsiveZoom(this.viewportW, this.viewportH);
    this.clampToWorld();
  }

  setZoom(nextZoom: number): void {
    this.userBaseZoom = Math.max(1.0, Math.min(4.0, nextZoom));
    this.zoom = Math.max(1.0, Math.min(4.0, nextZoom));
    this.clampToWorld();
  }

  snapTo(targetX: number, targetY: number): void {
    this.x = targetX;
    this.y = targetY;
    this.clampToWorld();
    this.prevX = this.x;
    this.prevY = this.y;
  }

  addShake(magnitude: number, duration = 0.14): void {
    if (this.shakeScale <= 0) return;
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude * this.shakeScale);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  update(targetX: number, targetY: number, dt: number): void {
    this.prevX = this.x;
    this.prevY = this.y;

    if (this.follow) {
      const tx = targetX + this.offsetX;
      const ty = targetY + this.offsetY;
      if (this.smoothing <= 2) {
        this.x = tx;
        this.y = ty;
      } else {
        const rate = 24 - (this.smoothing / 100) * 19; // higher smoothing => gentler glide
        const smoothness = 1 - Math.exp(-Math.max(2, rate) * dt);
        this.x += (tx - this.x) * smoothness;
        this.y += (ty - this.y) * smoothness;
      }
      this.clampToWorld();
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeMagnitude = 0;
    }
  }

  private clampToWorld(): void {
    if (!this.useBoundaries) return;
    const halfW = this.viewportW / (2 * this.zoom);
    const halfH = this.viewportH / (2 * this.zoom);

    if (this.worldPxW <= halfW * 2) {
      this.x = this.worldPxW * 0.5;
    } else {
      this.x = Math.max(halfW, Math.min(this.worldPxW - halfW, this.x));
    }

    if (this.worldPxH <= halfH * 2) {
      this.y = this.worldPxH * 0.5;
    } else {
      this.y = Math.max(halfH, Math.min(this.worldPxH - halfH, this.y));
    }
  }

  getRenderCenter(alpha: number): { x: number; y: number } {
    let cx = this.prevX + (this.x - this.prevX) * alpha;
    let cy = this.prevY + (this.y - this.prevY) * alpha;
    if (this.shakeTimer > 0 && this.shakeMagnitude > 0) {
      cx += (Math.random() * 2 - 1) * this.shakeMagnitude;
      cy += (Math.random() * 2 - 1) * this.shakeMagnitude;
    }
    return { x: cx, y: cy };
  }

  getBounds(alpha = 1): CameraBounds {
    const center = this.getRenderCenter(alpha);
    const halfW = this.viewportW / (2 * this.zoom);
    const halfH = this.viewportH / (2 * this.zoom);
    const left = center.x - halfW;
    const right = center.x + halfW;
    const top = center.y - halfH;
    const bottom = center.y + halfH;
    return {
      left,
      right,
      top,
      bottom,
      minTileX: Math.max(0, Math.floor(left / TILE_SIZE) - 1),
      maxTileX: Math.min(Math.floor(this.worldPxW / TILE_SIZE) - 1, Math.ceil(right / TILE_SIZE) + 1),
      minTileY: Math.max(0, Math.floor(top / TILE_SIZE) - 1),
      maxTileY: Math.min(Math.floor(this.worldPxH / TILE_SIZE) - 1, Math.ceil(bottom / TILE_SIZE) + 1),
    };
  }

  screenToWorld(sx: number, sy: number, alpha = 1): { x: number; y: number } {
    const center = this.getRenderCenter(alpha);
    return {
      x: center.x + (sx - this.viewportW * 0.5) / this.zoom,
      y: center.y + (sy - this.viewportH * 0.5) / this.zoom,
    };
  }
}
