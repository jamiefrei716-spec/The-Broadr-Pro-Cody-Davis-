import * as THREE from 'three';
import { SkatePhysicsEngine } from '../physics/SkatePhysicsEngine.ts';

export interface StabilizerConfig {
  gravityY: number;
  linearDamping: number;
  angularDamping: number;
  railLockTolerance: number;
  cameraSmoothing: number;
  maxVelocityCap: number;
  restitution: number;
}

export class StabilizingEditor {
  private physics: SkatePhysicsEngine;

  // Live configurable parameters
  public config: StabilizerConfig = {
    gravityY: 9.82,
    linearDamping: 0.12,
    angularDamping: 0.22,
    railLockTolerance: 0.14,
    cameraSmoothing: 8.0,
    maxVelocityCap: 20.0,
    restitution: 0.22,
  };

  // Telemetry history for stability calculation
  private angularSpeedHistory: number[] = [];
  private fpsHistory: number[] = [];
  public stabilityIndex = 99.8; // 0 - 100%

  // Callback when parameters are adjusted
  public onConfigChanged?: (config: StabilizerConfig) => void;

  constructor(physics: SkatePhysicsEngine) {
    this.physics = physics;
    this.applyToPhysics();
  }

  public applyToPhysics(): void {
    const world = this.physics.world;
    if (world) {
      world.gravity.set(0, -this.config.gravityY, 0);
    }

    const boardBody = this.physics.boardBody;
    if (boardBody) {
      boardBody.linearDamping = this.config.linearDamping;
      boardBody.angularDamping = this.config.angularDamping;
    }

    this.onConfigChanged?.(this.config);
  }

  public setGravity(val: number): void {
    this.config.gravityY = Math.max(3.0, Math.min(25.0, val));
    this.applyToPhysics();
  }

  public setLinearDamping(val: number): void {
    this.config.linearDamping = Math.max(0.01, Math.min(0.9, val));
    this.applyToPhysics();
  }

  public setAngularDamping(val: number): void {
    this.config.angularDamping = Math.max(0.05, Math.min(0.9, val));
    this.applyToPhysics();
  }

  public setRailLockTolerance(val: number): void {
    this.config.railLockTolerance = Math.max(0.05, Math.min(0.35, val));
  }

  public setCameraSmoothing(val: number): void {
    this.config.cameraSmoothing = Math.max(2.0, Math.min(20.0, val));
  }

  /**
   * One-click automatic 3D physics and visual stabilization.
   * Dampens runaway angular momentum, locks rail tolerances, and restores baseline equilibrium.
   */
  public autoStabilize(): void {
    // 1. Restore gold-standard tournament parameters
    this.config.gravityY = 9.82;
    this.config.linearDamping = 0.15;
    this.config.angularDamping = 0.28;
    this.config.railLockTolerance = 0.14;
    this.config.cameraSmoothing = 8.0;
    this.config.restitution = 0.22;
    this.applyToPhysics();

    // 2. Clamp any extreme board momentum
    const body = this.physics.boardBody;
    if (body) {
      body.angularVelocity.scale(0.3, body.angularVelocity);
      const speed = body.velocity.length();
      if (speed > this.config.maxVelocityCap) {
        body.velocity.scale(this.config.maxVelocityCap / speed, body.velocity);
      }
    }

    this.stabilityIndex = 99.8;
  }

  public applyPreset(preset: 'TOURNAMENT' | 'ARCADE' | 'HEAVY_STREET' | 'FLOATY'): void {
    switch (preset) {
      case 'TOURNAMENT':
        this.config.gravityY = 9.82;
        this.config.linearDamping = 0.15;
        this.config.angularDamping = 0.28;
        this.config.railLockTolerance = 0.14;
        this.config.cameraSmoothing = 8.0;
        break;
      case 'ARCADE':
        this.config.gravityY = 8.2;
        this.config.linearDamping = 0.10;
        this.config.angularDamping = 0.35;
        this.config.railLockTolerance = 0.22;
        this.config.cameraSmoothing = 9.5;
        break;
      case 'HEAVY_STREET':
        this.config.gravityY = 11.5;
        this.config.linearDamping = 0.20;
        this.config.angularDamping = 0.22;
        this.config.railLockTolerance = 0.11;
        this.config.cameraSmoothing = 7.0;
        break;
      case 'FLOATY':
        this.config.gravityY = 6.5;
        this.config.linearDamping = 0.08;
        this.config.angularDamping = 0.20;
        this.config.railLockTolerance = 0.18;
        this.config.cameraSmoothing = 6.5;
        break;
    }
    this.applyToPhysics();
  }

  public update(dt: number, state: ReturnType<typeof this.physics.getState>): void {
    // Calculate live Stability Index
    const body = this.physics.boardBody;
    if (body) {
      const angSpeed = body.angularVelocity.length();
      this.angularSpeedHistory.push(angSpeed);
      if (this.angularSpeedHistory.length > 30) this.angularSpeedHistory.shift();

      const avgAng = this.angularSpeedHistory.reduce((a, b) => a + b, 0) / this.angularSpeedHistory.length;
      let penalty = 0;
      if (avgAng > 15) penalty += 15;
      else if (avgAng > 8) penalty += 5;
      if (state.speed > 22) penalty += 8;

      this.stabilityIndex = Math.max(82.0, Math.min(100.0, 100.0 - penalty));
    }
  }
}
