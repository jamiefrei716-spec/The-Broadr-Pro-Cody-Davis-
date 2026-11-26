import * as xb from 'xrblocks';
import * as THREE from 'three';
import { SkatePhysicsEngine, TrickType } from '../physics/SkatePhysicsEngine.ts';

export class GestureController {
  private physics: SkatePhysicsEngine;

  // Active keyboard inputs
  private keys: Record<string, boolean> = {};

  // Hand tracking state
  private lastHandPos: THREE.Vector3 | null = null;
  private handVelocity = new THREE.Vector3();
  private gestureCooldown = 0;

  // Touch / Pointer flick tracking on screen or simulated XR
  private pointerDownPos: THREE.Vector2 | null = null;
  private pointerDownTime = 0;

  // Camera change callback
  public onCycleCamera?: () => void;
  public onResetDropIn?: () => void;
  public onNextPhoto?: () => void;
  public onToggleMusic?: () => void;
  public onToggleFullParkView?: () => void;
  public onZoomChange?: (delta: number) => void;
  public onToggleFisheye?: () => void;
  public onCaptureSnapshot?: () => void;
  public onToggleBackendTerminal?: () => void;
  public onToggleStabilizingEditor?: () => void;
  public onToggleGamingCRM?: () => void;
  public onToggleAITroubleshooting?: () => void;

  constructor(physics: SkatePhysicsEngine) {
    this.physics = physics;
    this.setupKeyboardListeners();
    this.setupXRGestureListeners();
    this.setupWheelListener();
  }

  private setupWheelListener(): void {
    window.addEventListener(
      'wheel',
      (e) => {
        const delta = e.deltaY > 0 ? 0.15 : -0.15;
        this.onZoomChange?.(delta);
      },
      { passive: true }
    );
  }

  private setupKeyboardListeners(): void {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;

      // Single trigger actions
      if (e.code === 'Space') {
        e.preventDefault();
        this.physics.triggerTrick('Ollie');
      } else if (e.key.toLowerCase() === 'j') {
        this.physics.triggerTrick('Kickflip');
      } else if (e.key.toLowerCase() === 'k') {
        this.physics.triggerTrick('360 Flip');
      } else if (e.key.toLowerCase() === 'l') {
        this.physics.triggerTrick('Pop Shove-it');
      } else if (e.key.toLowerCase() === 'u') {
        this.physics.triggerTrick('Heelflip');
      } else if (e.key.toLowerCase() === 'i') {
        this.physics.triggerTrick('Hardflip');
      } else if (e.key.toLowerCase() === 'm') {
        // Toggle manual
        const isMan = this.physics.getState().isManual;
        this.physics.setManual(!isMan, false);
      } else if (e.key.toLowerCase() === 'n') {
        const isNose = this.physics.getState().isNosemanual;
        this.physics.setManual(!isNose, true);
      } else if (e.key.toLowerCase() === 'r') {
        this.onResetDropIn?.();
      } else if (e.key.toLowerCase() === 'c') {
        this.onCycleCamera?.();
      } else if (e.key.toLowerCase() === 'p') {
        this.onNextPhoto?.();
      } else if (e.key.toLowerCase() === 't') {
        this.onToggleMusic?.();
      } else if (e.key.toLowerCase() === 'z') {
        this.onToggleFullParkView?.();
      } else if (e.key.toLowerCase() === 'f') {
        this.onToggleFisheye?.();
      } else if (e.key.toLowerCase() === 'v') {
        this.onCaptureSnapshot?.();
      } else if (e.key.toLowerCase() === 'b') {
        this.onToggleBackendTerminal?.();
      } else if (e.key.toLowerCase() === 'e') {
        this.onToggleStabilizingEditor?.();
      } else if (e.key.toLowerCase() === 'g') {
        this.onToggleGamingCRM?.();
      } else if (e.key.toLowerCase() === 'x') {
        this.onToggleAITroubleshooting?.();
      } else if (e.key === '=' || e.key === '+') {
        this.onZoomChange?.(-0.25);
      } else if (e.key === '-' || e.key === '_') {
        this.onZoomChange?.(0.25);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
  }

  private setupXRGestureListeners(): void {
    const gestures = xb.core.gestureRecognition;
    if (!gestures) return;

    gestures.addEventListener('gesturestart', (event: unknown) => {
      const detail = (event as { detail?: { name?: string; hand?: string } }).detail;
      if (!detail || this.gestureCooldown > 0) return;

      const name = detail.name;
      if (name === 'point' || name === 'thumbs-up') {
        // Push forward
        this.physics.push(4.5);
        this.gestureCooldown = 0.3;
      } else if (name === 'spread') {
        // Pop Ollie
        this.physics.triggerTrick('Ollie');
        this.gestureCooldown = 0.5;
      } else if (name === 'victory') {
        // Kickflip!
        this.physics.triggerTrick('Kickflip');
        this.gestureCooldown = 0.6;
      } else if (name === 'shaka') {
        // Cody Davis signature 360 Flip!
        this.physics.triggerTrick('360 Flip');
        this.gestureCooldown = 0.7;
      } else if (name === 'fist') {
        // Footbrake
        this.physics.brake(0.85);
      }
    });
  }

  /**
   * Called during pointer / ray interaction on the 3D skateboard.
   */
  public handlePointerDown(screenX: number, screenY: number): void {
    this.pointerDownPos = new THREE.Vector2(screenX, screenY);
    this.pointerDownTime = performance.now();
  }

  public handlePointerUp(screenX: number, screenY: number): void {
    if (!this.pointerDownPos) return;

    const deltaX = screenX - this.pointerDownPos.x;
    const deltaY = screenY - this.pointerDownPos.y;
    const duration = (performance.now() - this.pointerDownTime) / 1000;
    this.pointerDownPos = null;

    if (duration > 0.04 && duration < 0.6) {
      // Upward flick -> Ollie
      if (deltaY < -40 && Math.abs(deltaX) < 60) {
        this.physics.triggerTrick('Ollie');
      }
      // Rightward flick -> Kickflip
      else if (deltaX > 40) {
        this.physics.triggerTrick('Kickflip');
      }
      // Leftward flick -> Heelflip
      else if (deltaX < -40) {
        this.physics.triggerTrick('Heelflip');
      }
      // Diagonal fast flick -> 360 Flip
      else if (deltaY < -30 && Math.abs(deltaX) > 30) {
        this.physics.triggerTrick('360 Flip');
      }
      // Downward drag -> Push forward
      else if (deltaY > 30) {
        this.physics.push(4.5);
      }
    }
  }

  /**
   * Continuous per-frame update for keyboard and XR controller analog sticks.
   */
  public update(dt: number): void {
    if (this.gestureCooldown > 0) {
      this.gestureCooldown -= dt;
    }

    // 1. Keyboard continuous steering & acceleration
    let forwardInput = 0;
    let turnInput = 0;

    if (this.keys['w'] || this.keys['arrowup']) forwardInput += 1;
    if (this.keys['s'] || this.keys['arrowdown']) forwardInput -= 1;
    if (this.keys['a'] || this.keys['arrowleft']) turnInput += 1;
    if (this.keys['d'] || this.keys['arrowright']) turnInput -= 1;

    // 2. XR Controllers thumbstick input
    for (const controller of xb.core.input.controllers) {
      const gamepad = controller.userData?.gamepad as Gamepad | undefined;
      if (gamepad && gamepad.axes.length >= 2) {
        const stickX = gamepad.axes[0] ?? gamepad.axes[2] ?? 0;
        const stickY = gamepad.axes[1] ?? gamepad.axes[3] ?? 0;
        if (Math.abs(stickX) > 0.15) turnInput += -stickX;
        if (Math.abs(stickY) > 0.15) forwardInput += -stickY;
      }
    }

    // Apply forward push or braking
    if (forwardInput > 0.1) {
      this.physics.push(forwardInput * 3.8 * dt * 25);
    } else if (forwardInput < -0.1) {
      this.physics.brake(0.92);
    }

    // Apply steering / carving
    if (Math.abs(turnInput) > 0.05) {
      this.physics.steer(turnInput, dt * 60);
    }
  }

  public triggerQuickTrick(trick: TrickType): void {
    this.physics.triggerTrick(trick);
  }
}
