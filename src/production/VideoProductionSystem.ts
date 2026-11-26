import * as THREE from 'three';
import * as xb from 'xrblocks';
import { SkatePhysicsEngine, PhysicsState } from '../physics/SkatePhysicsEngine.ts';

export type LensMode = 'STANDARD' | 'VX1000_FISHEYE' | 'CINEMATIC_ANAMORPHIC' | 'WIDE_ANGLE';
export type ColorGradeMode = 'BROADCAST_CLEAN' | 'SKATE_90S_GRAIN' | 'GOLDEN_HOUR' | 'NIGHT_CONTEST';

export interface RecordedFrame {
  timestamp: number;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  speed: number;
  isGrinding: boolean;
  activeTrick: string | null;
}

export class VideoProductionSystem {
  private physics: SkatePhysicsEngine;

  // Video Production States
  public lensMode: LensMode = 'STANDARD';
  public colorGrade: ColorGradeMode = 'BROADCAST_CLEAN';
  public timeScale = 1.0; // 1.0x, 0.5x, 0.25x for slo-mo
  public isRecording = true;
  public isReplaying = false;

  // Replay Buffer (30 seconds circular buffer at 30 samples/sec)
  private maxReplayFrames = 900;
  private replayBuffer: RecordedFrame[] = [];
  private replayCursor = 0;
  private sampleTimer = 0;

  // Film Production Timecode
  public sessionStartTime = performance.now();
  public timecodeString = '00:00:00';

  // Fisheye Vignette Overlay Element
  private fisheyeOverlay: HTMLDivElement | null = null;

  // Callbacks
  public onSnapshotCaptured?: (dataUrl: string) => void;
  public onTimeScaleChanged?: (scale: number) => void;

  constructor(physics: SkatePhysicsEngine) {
    this.physics = physics;
    this.setupFisheyeDomOverlay();
  }

  private setupFisheyeDomOverlay(): void {
    if (typeof document === 'undefined') return;

    this.fisheyeOverlay = document.createElement('div');
    this.fisheyeOverlay.id = 'videoProductionOverlay';
    this.fisheyeOverlay.style.position = 'fixed';
    this.fisheyeOverlay.style.top = '0';
    this.fisheyeOverlay.style.left = '0';
    this.fisheyeOverlay.style.width = '100vw';
    this.fisheyeOverlay.style.height = '100vh';
    this.fisheyeOverlay.style.pointerEvents = 'none';
    this.fisheyeOverlay.style.zIndex = '999';
    this.fisheyeOverlay.style.transition = 'opacity 0.3s ease, filter 0.3s ease';
    this.fisheyeOverlay.style.opacity = '0';

    // Broadcast Tally Light & Timecode in Top-Right
    this.fisheyeOverlay.innerHTML = `
      <div id="productionTallyBadge" style="position: absolute; top: 20px; right: 24px; display: flex; align-items: center; gap: 10px; background: rgba(0,0,0,0.85); padding: 8px 16px; border-radius: 9999px; border: 1px solid rgba(239,68,68,0.6); font-family: 'Google Sans', monospace;">
        <span id="tallyDot" style="width: 12px; height: 12px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 10px #ef4444;"></span>
        <span style="font-weight: 800; font-size: 13px; color: #ffffff; letter-spacing: 1px;">REC</span>
        <span id="tallyTimecode" style="font-family: monospace; font-size: 13px; color: #38bdf8;">00:00:00</span>
        <span style="font-size: 11px; padding: 2px 6px; background: #22c55e; border-radius: 4px; color: #000; font-weight: bold;">4K PRO-RES</span>
      </div>
      <div id="fisheyeVignetteRing" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; box-shadow: inset 0 0 140px rgba(0,0,0,0.85), inset 0 0 280px rgba(0,0,0,0.95); opacity: 0; pointer-events: none;"></div>
    `;

    document.body.appendChild(this.fisheyeOverlay);
  }

  public setLensMode(mode: LensMode): void {
    this.lensMode = mode;
    const camera = xb.core.camera;
    const vignette = document.getElementById('fisheyeVignetteRing');

    if (mode === 'VX1000_FISHEYE') {
      // Classic skate video ultra-wide lens (FOV 95, heavy circular vignette)
      if (camera && 'fov' in camera) {
        (camera as THREE.PerspectiveCamera).fov = 92;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }
      if (vignette) vignette.style.opacity = '1';
      if (this.fisheyeOverlay) this.fisheyeOverlay.style.opacity = '1';
    } else if (mode === 'CINEMATIC_ANAMORPHIC') {
      // Sleek 2.39:1 letterbox cinematic feel
      if (camera && 'fov' in camera) {
        (camera as THREE.PerspectiveCamera).fov = 68;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }
      if (vignette) vignette.style.opacity = '0.35';
      if (this.fisheyeOverlay) this.fisheyeOverlay.style.opacity = '1';
    } else if (mode === 'WIDE_ANGLE') {
      if (camera && 'fov' in camera) {
        (camera as THREE.PerspectiveCamera).fov = 82;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }
      if (vignette) vignette.style.opacity = '0';
      if (this.fisheyeOverlay) this.fisheyeOverlay.style.opacity = '1';
    } else {
      // Standard broadcast
      if (camera && 'fov' in camera) {
        (camera as THREE.PerspectiveCamera).fov = 60;
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
      }
      if (vignette) vignette.style.opacity = '0';
      if (this.fisheyeOverlay) this.fisheyeOverlay.style.opacity = '1';
    }
  }

  public setColorGrade(grade: ColorGradeMode): void {
    this.colorGrade = grade;
    const canvas = xb.core.renderer.domElement;
    if (!canvas) return;

    if (grade === 'SKATE_90S_GRAIN') {
      // Crunchy high-contrast 90s skate videotape
      canvas.style.filter = 'contrast(1.25) saturate(1.2) brightness(1.05) sepia(0.12)';
    } else if (grade === 'GOLDEN_HOUR') {
      // Warm sunset glow
      canvas.style.filter = 'contrast(1.1) saturate(1.35) sepia(0.2) hue-rotate(-10deg)';
    } else if (grade === 'NIGHT_CONTEST') {
      // Dramatic high-contrast floodlight look
      canvas.style.filter = 'contrast(1.35) brightness(0.95) saturate(1.1)';
    } else {
      // Clean modern broadcast
      canvas.style.filter = 'none';
    }
  }

  public setTimeScale(scale: number): void {
    this.timeScale = scale;
    this.onTimeScaleChanged?.(scale);
  }

  /**
   * Captures a high-resolution snapshot still of the current trick moment.
   */
  public captureSnapshot(): string | null {
    const renderer = xb.core.renderer;
    if (!renderer?.domElement) return null;

    try {
      // Ensure canvas contents are fresh
      const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.95);
      this.onSnapshotCaptured?.(dataUrl);

      // Flash effect on screen for authentic camera shutter
      const flash = document.createElement('div');
      flash.style.position = 'fixed';
      flash.style.top = '0';
      flash.style.left = '0';
      flash.style.width = '100vw';
      flash.style.height = '100vh';
      flash.style.background = '#ffffff';
      flash.style.opacity = '0.85';
      flash.style.pointerEvents = 'none';
      flash.style.zIndex = '1000';
      flash.style.transition = 'opacity 0.25s ease';
      document.body.appendChild(flash);
      setTimeout(() => {
        flash.style.opacity = '0';
        setTimeout(() => flash.remove(), 260);
      }, 50);

      return dataUrl;
    } catch (e) {
      console.warn('Could not export canvas screenshot:', e);
      return null;
    }
  }

  public update(dt: number, state: PhysicsState): void {
    // 1. Update Timecode
    const elapsedSecs = (performance.now() - this.sessionStartTime) / 1000;
    const hours = Math.floor(elapsedSecs / 3600);
    const mins = Math.floor((elapsedSecs % 3600) / 60);
    const secs = Math.floor(elapsedSecs % 60);
    this.timecodeString = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const tallyEl = document.getElementById('tallyTimecode');
    if (tallyEl) tallyEl.textContent = this.timecodeString;

    // 2. Record to Replay Buffer (every ~33ms)
    this.sampleTimer += dt;
    if (this.sampleTimer >= 0.033 && this.isRecording && !this.isReplaying) {
      this.sampleTimer = 0;
      if (this.replayBuffer.length >= this.maxReplayFrames) {
        this.replayBuffer.shift();
      }
      this.replayBuffer.push({
        timestamp: performance.now(),
        position: state.position.clone(),
        quaternion: state.quaternion.clone(),
        speed: state.speed,
        isGrinding: state.isGrinding,
        activeTrick: state.activeGrind || (state.isInAir ? 'In Air' : null),
      });
    }
  }
}
