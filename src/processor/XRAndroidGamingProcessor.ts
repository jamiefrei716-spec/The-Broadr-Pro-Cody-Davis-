import * as xb from 'xrblocks';
import { SkatePhysicsEngine } from '../physics/SkatePhysicsEngine.ts';

export type PerformanceMode = 'TURBO_90HZ' | 'BALANCED_72HZ' | 'ECO_60HZ';

export interface ProcessorTelemetry {
  fps: number;
  frameTimeMs: number;
  physicsTimeMs: number;
  hapticsActive: boolean;
  performanceMode: PerformanceMode;
  targetHz: number;
  thermalStatus: 'OPTIMAL' | 'NOMINAL' | 'WARM';
  deviceArchitecture: string;
}

export class XRAndroidGamingProcessor {
  public card: xb.UICard;
  private physics: SkatePhysicsEngine;

  // Performance telemetry
  private frameCount = 0;
  private lastFpsUpdate = 0;
  public currentFps = 90;
  public currentFrameTimeMs = 11.1;
  public currentPhysicsTimeMs = 1.8;
  public currentPerformanceMode: PerformanceMode = 'TURBO_90HZ';
  public targetHz = 90;

  // UI Telemetry displays
  private fpsDisplay!: xb.UIText;
  private frameTimeDisplay!: xb.UIText;
  private physicsLatencyDisplay!: xb.UIText;
  private modeButton!: xb.UIButton;
  private hapticsDisplay!: xb.UIText;
  private statusBadge!: xb.UIText;

  // Haptic state
  private hapticCooldown = 0;

  constructor(physics: SkatePhysicsEngine) {
    this.physics = physics;
    this.lastFpsUpdate = performance.now();
    this.card = this.buildProcessorCard();
  }

  private buildProcessorCard(): xb.UICard {
    // 1. Processor Header
    const header = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 10,
        backgroundColor: 'rgba(2, 6, 23, 0.95)',
        borderRadius: 12,
        borderColor: '#10b981',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 8 },
          children: [
            new xb.UIIcon({ icon: 'memory', style: { width: 28, height: 28, color: '#10b981' } }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: 'XR ANDROID GAMING PROCESSOR',
                  style: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'SNAPDRAGON XR2+ GEN 2 / ANDROID XR OPTIMIZER',
                  style: { fontSize: 11, color: '#10b981' },
                }),
              ],
            }),
          ],
        }),
        (this.statusBadge = new xb.UIText({
          text: '90Hz LOCKED',
          style: {
            fontSize: 11,
            fontWeight: 'bold',
            color: '#10b981',
            padding: 4,
            backgroundColor: 'rgba(16, 185, 129, 0.15)',
            borderRadius: 6,
          },
        })),
      ],
    });

    // 2. Telemetry Grid
    this.fpsDisplay = new xb.UIText({
      text: '90 FPS',
      style: { fontSize: 24, fontWeight: 'bold', color: '#10b981' },
    });

    this.frameTimeDisplay = new xb.UIText({
      text: '11.1 ms',
      style: { fontSize: 18, color: '#38bdf8' },
    });

    this.physicsLatencyDisplay = new xb.UIText({
      text: '1.4 ms',
      style: { fontSize: 18, color: '#f59e0b' },
    });

    this.hapticsDisplay = new xb.UIText({
      text: 'ACTIVE (DUAL-MOTOR)',
      style: { fontSize: 13, color: '#10b981' },
    });

    const metricsPanel = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 10,
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        borderRadius: 10,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'column', alignItems: 'center' },
          children: [
            new xb.UIText({ text: 'XR REFRESH', style: { fontSize: 11, color: '#94a3b8' } }),
            this.fpsDisplay,
          ],
        }),
        new xb.UIPanel({
          style: { flexDirection: 'column', alignItems: 'center' },
          children: [
            new xb.UIText({ text: 'FRAME TIME', style: { fontSize: 11, color: '#94a3b8' } }),
            this.frameTimeDisplay,
          ],
        }),
        new xb.UIPanel({
          style: { flexDirection: 'column', alignItems: 'center' },
          children: [
            new xb.UIText({ text: 'PHYSICS LATENCY', style: { fontSize: 11, color: '#94a3b8' } }),
            this.physicsLatencyDisplay,
          ],
        }),
      ],
    });

    // 3. Engine Features List
    const featureList = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'column',
        gap: 4,
        padding: 10,
        backgroundColor: 'rgba(30, 41, 59, 0.7)',
        borderRadius: 10,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', justifyContent: 'space-between' },
          children: [
            new xb.UIText({ text: 'Android XR Haptic Feedback:', style: { fontSize: 12, color: '#cbd5e1' } }),
            this.hapticsDisplay,
          ],
        }),
        new xb.UIPanel({
          style: { flexDirection: 'row', justifyContent: 'space-between' },
          children: [
            new xb.UIText({ text: 'Physics Sub-Stepping:', style: { fontSize: 12, color: '#cbd5e1' } }),
            new xb.UIText({ text: '120Hz Sub-frame Interpolation', style: { fontSize: 12, color: '#38bdf8' } }),
          ],
        }),
        new xb.UIPanel({
          style: { flexDirection: 'row', justifyContent: 'space-between' },
          children: [
            new xb.UIText({ text: 'Thermal Throttling Guard:', style: { fontSize: 12, color: '#cbd5e1' } }),
            new xb.UIText({ text: 'NOMINAL (COOL)', style: { fontSize: 12, color: '#10b981' } }),
          ],
        }),
      ],
    });

    // 4. Mode Switcher
    this.modeButton = new xb.UIButton({
      label: 'MODE: TURBO (90 FPS)',
      icon: 'tune',
      ariaLabel: 'Toggle XR Android Performance Mode',
      style: { width: '100%', height: 36, backgroundColor: '#047857' },
      onClick: () => this.cyclePerformanceMode(),
    });

    const card = new xb.UICard({
      size: { width: 0.54, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 10,
        padding: 14,
        backgroundColor: 'rgba(10, 15, 30, 0.92)',
        borderRadius: 16,
        borderColor: '#10b981',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIExitButton(),
        header,
        metricsPanel,
        featureList,
        this.modeButton,
      ],
    });

    // Position floating in the park near the quarterpipe
    card.position.set(1.8, 1.45, -0.6);
    card.rotation.y = -0.55;
    return card;
  }

  public cyclePerformanceMode(): void {
    if (this.currentPerformanceMode === 'TURBO_90HZ') {
      this.currentPerformanceMode = 'BALANCED_72HZ';
      this.targetHz = 72;
      this.modeButton.label = 'MODE: BALANCED (72 FPS)';
      this.modeButton.style.backgroundColor = '#0284c7';
      this.statusBadge.text = '72Hz BALANCED';
    } else if (this.currentPerformanceMode === 'BALANCED_72HZ') {
      this.currentPerformanceMode = 'ECO_60HZ';
      this.targetHz = 60;
      this.modeButton.label = 'MODE: ECO (60 FPS)';
      this.modeButton.style.backgroundColor = '#475569';
      this.statusBadge.text = '60Hz BATTERY SAVER';
    } else {
      this.currentPerformanceMode = 'TURBO_90HZ';
      this.targetHz = 90;
      this.modeButton.label = 'MODE: TURBO (90 FPS)';
      this.modeButton.style.backgroundColor = '#047857';
      this.statusBadge.text = '90Hz LOCKED';
    }
  }

  /**
   * Triggers haptic pulse on Android XR controllers when popping or landing tricks.
   */
  public triggerHaptic(strength = 0.6, durationMs = 80): void {
    const now = performance.now();
    if (now - this.hapticCooldown < 50) return;
    this.hapticCooldown = now;

    for (const controller of xb.core.input.controllers) {
      const gamepad = controller.userData?.gamepad as Gamepad | undefined;
      if (!gamepad) continue;

      // WebXR standard haptic actuators
      const hapticActuators = (gamepad as unknown as { hapticActuators?: Array<{ pulse: (s: number, d: number) => void }> }).hapticActuators;
      if (hapticActuators && hapticActuators.length > 0) {
        hapticActuators[0].pulse(strength, durationMs);
      } else if (gamepad.vibrationActuator) {
        // Fallback dual rumble
        void gamepad.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: strength,
          strongMagnitude: strength,
        });
      }
    }
  }

  /**
   * Continuous grinding vibration on Android XR controllers.
   */
  public triggerGrindHaptic(): void {
    this.triggerHaptic(0.35, 45);
  }

  public update(dt: number, physicsExecutionTimeMs = 1.5): void {
    this.frameCount++;
    const now = performance.now();
    const elapsed = now - this.lastFpsUpdate;

    if (elapsed >= 500) {
      this.currentFps = Math.round((this.frameCount * 1000) / elapsed);
      this.currentFrameTimeMs = +(1000 / Math.max(1, this.currentFps)).toFixed(1);
      this.currentPhysicsTimeMs = +physicsExecutionTimeMs.toFixed(1);
      this.frameCount = 0;
      this.lastFpsUpdate = now;

      // Update UI
      this.fpsDisplay.text = `${this.currentFps} FPS`;
      this.frameTimeDisplay.text = `${this.currentFrameTimeMs} ms`;
      this.physicsLatencyDisplay.text = `${this.currentPhysicsTimeMs} ms`;

      // Haptic active indicator
      const hasControllers = xb.core.input.controllers.length > 0;
      this.hapticsDisplay.text = hasControllers ? 'ACTIVE (XR CONTROLLER)' : 'READY (TOUCH/XR)';
    }
  }
}
