/**
 * Unified input controller for keyboard, mouse, scroll wheel, and mobile touch controls.
 * Decouples DOM events from the simulation so game logic stays pure and testable.
 */

export interface TouchInputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  /** On touch screens players toggle between Mine and Place when tapping/dragging canvas. */
  mode: 'mine' | 'place';
  pointerActive: boolean;
}

export class InputManager {
  private keysDown = new Set<string>();
  private keysPressed = new Set<string>();
  private attachedElement: HTMLElement | null = null;

  mouseX = 0;
  mouseY = 0;
  mouseInside = false;
  mouseLeft = false;
  mouseRight = false;
  wheelDelta = 0;
  activeTouchPointerId: number | null = null;

  touch: TouchInputState = {
    left: false,
    right: false,
    jump: false,
    mode: 'mine',
    pointerActive: false,
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'F3'
    ) {
      e.preventDefault();
    }

    if (!this.keysDown.has(code)) {
      this.keysPressed.add(code);
    }
    this.keysDown.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private onBlur = (): void => {
    this.keysDown.clear();
    this.keysPressed.clear();
    this.mouseLeft = false;
    this.mouseRight = false;
    this.touch.left = false;
    this.touch.right = false;
    this.touch.jump = false;
    this.touch.pointerActive = false;
    this.activeTouchPointerId = null;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.attachedElement) return;
    if (e.pointerType === 'touch' && this.activeTouchPointerId !== null && e.pointerId !== this.activeTouchPointerId) {
      return;
    }
    const rect = this.attachedElement.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    this.mouseInside = true;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.attachedElement) return;
    const rect = this.attachedElement.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    this.mouseInside = true;

    if (e.pointerType === 'touch') {
      this.activeTouchPointerId = e.pointerId;
      this.touch.pointerActive = true;
      return;
    }

    if (e.button === 0) this.mouseLeft = true;
    else if (e.button === 2) this.mouseRight = true;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      if (e.pointerId === this.activeTouchPointerId) {
        this.activeTouchPointerId = null;
        this.touch.pointerActive = false;
      }
      return;
    }
    if (e.button === 0) this.mouseLeft = false;
    else if (e.button === 2) this.mouseRight = false;
  };

  private onPointerLeave = (): void => {
    this.mouseInside = false;
    this.mouseLeft = false;
    this.mouseRight = false;
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.wheelDelta += Math.sign(e.deltaY);
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  attach(canvas: HTMLElement): void {
    this.detach();
    this.attachedElement = canvas;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    if (this.attachedElement) {
      this.attachedElement.removeEventListener('pointermove', this.onPointerMove);
      this.attachedElement.removeEventListener('pointerdown', this.onPointerDown);
      this.attachedElement.removeEventListener('pointerleave', this.onPointerLeave);
      this.attachedElement.removeEventListener('wheel', this.onWheel);
      this.attachedElement.removeEventListener('contextmenu', this.onContextMenu);
      this.attachedElement = null;
    }
  }

  isDown(code: string): boolean {
    return this.keysDown.has(code);
  }

  wasPressed(code: string): boolean {
    return this.keysPressed.has(code);
  }

  getMoveAxis(): number {
    let axis = 0;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft') || this.touch.left) axis -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight') || this.touch.right) axis += 1;
    return axis;
  }

  isJumpHeld(): boolean {
    return (
      this.keysDown.has('Space') ||
      this.keysDown.has('KeyW') ||
      this.keysDown.has('ArrowUp') ||
      this.touch.jump
    );
  }

  wasJumpPressed(): boolean {
    return this.wasPressed('Space') || this.wasPressed('KeyW') || this.wasPressed('ArrowUp');
  }

  isMiningHeld(): boolean {
    if (this.touch.pointerActive && this.touch.mode === 'mine') return true;
    return this.mouseLeft;
  }

  isPlacingHeld(): boolean {
    if (this.touch.pointerActive && this.touch.mode === 'place') return true;
    return this.mouseRight;
  }

  consumeWheel(): number {
    const d = this.wheelDelta;
    this.wheelDelta = 0;
    return d;
  }

  endFrame(): void {
    this.keysPressed.clear();
  }
}
