import * as THREE from 'three';
import * as xb from 'xrblocks';
import { SkatePhysicsEngine } from './physics/SkatePhysicsEngine.ts';
import { SkateParkBuilder } from './park/SkateParkBuilder.ts';
import { SkateboardModel } from './board/SkateboardModel.ts';
import { SkateAudioSynthesizer } from './audio/SkateAudioSynthesizer.ts';
import { SkateMusicPlayer } from './audio/SkateMusicPlayer.ts';
import { SparksAndDust } from './vfx/SparksAndDust.ts';
import { TheBoardrScoring } from './scoring/TheBoardrScoring.ts';
import { GestureController } from './gestures/GestureController.ts';
import { BoardrSpatialUI } from './ui/BoardrSpatialUI.ts';
import { CareerGalleryCard } from './ui/CareerGalleryCard.ts';
import { XRAndroidGamingProcessor } from './processor/XRAndroidGamingProcessor.ts';
import { VideoProductionSystem } from './production/VideoProductionSystem.ts';
import { VideoProductionCard } from './ui/VideoProductionCard.ts';
import { StabilizingEditor } from './stabilizer/StabilizingEditor.ts';
import { StabilizingEditorCard } from './ui/StabilizingEditorCard.ts';
import { BackendTerminalCard } from './ui/BackendTerminalCard.ts';
import { GamingDashboardCRMCard } from './ui/GamingDashboardCRMCard.ts';
import { AITroubleshootingAgent, GameTelemetry } from './ai/AITroubleshootingAgent.ts';
import { AITroubleshootingCard } from './ui/AITroubleshootingCard.ts';

/**
 * Cody Davis "The Boardr" Pro Interactive Skate Park WebXR Experience.
 * Features real-time 3D physics with custom skate materials, 3D grind rails,
 * gesture controls, published soundtrack music, career photo gallery,
 * XR Android Gaming Processor, live Backend Terminal, Stabilizing Editor,
 * Commercial Gaming & Player CRM Dashboard, and Embedded AI 3D Game Troubleshooting Agent.
 */
class TheBoardrExperience extends xb.Script {
  // Subsystems
  public physics!: SkatePhysicsEngine;
  public parkBuilder!: SkateParkBuilder;
  public skateboard!: SkateboardModel;
  public audio!: SkateAudioSynthesizer;
  public musicPlayer!: SkateMusicPlayer;
  public vfx!: SparksAndDust;
  public scoring!: TheBoardrScoring;
  public gestures!: GestureController;
  public spatialUI!: BoardrSpatialUI;
  public galleryCard!: CareerGalleryCard;
  public gamingProcessor!: XRAndroidGamingProcessor;
  public videoProduction!: VideoProductionSystem;
  public videoProductionCard!: VideoProductionCard;
  public stabilizer!: StabilizingEditor;
  public stabilizerCard!: StabilizingEditorCard;
  public terminalCard!: BackendTerminalCard;
  public crmCard!: GamingDashboardCRMCard;
  public aiTroubleshooter!: AITroubleshootingAgent;
  public aiTroubleshooterCard!: AITroubleshootingCard;

  // Camera Management
  // 0: Follow Cam, 1: Close / Board POV, 2: Full Park Overview, 3: Stair Rail Cam, 4: QP Coping Cam
  private cameraMode = 0;
  private zoomFactor = 1.0;
  private cameraTargetPos = new THREE.Vector3();
  private cameraLookTarget = new THREE.Vector3();

  // Pointer flick tracking on screen / XR
  private pointerDownCoord = new THREE.Vector2();

  init() {
    // 1. Setup Studio Lighting
    this.setupLighting();

    // 2. Initialize Physics Engine
    this.physics = new SkatePhysicsEngine();

    // 3. Build 3D Skate Park with Obstacles & 3D Grind Rails
    this.parkBuilder = new SkateParkBuilder(this.physics);
    this.add(this.parkBuilder.parkGroup);

    // 4. Build Cody Davis Pro Skateboard Model
    this.skateboard = new SkateboardModel();
    this.add(this.skateboard.group);

    // 5. Procedural Web Audio Synthesizers (SFX & Published Skate Soundtrack)
    this.audio = new SkateAudioSynthesizer();
    this.musicPlayer = new SkateMusicPlayer();

    // 6. Visual Effects (Grind Sparks & Landing Dust)
    this.vfx = new SparksAndDust();
    this.add(this.vfx.group);

    // 7. Contest Scoring & Judge Engine
    this.scoring = new TheBoardrScoring();

    // 8. XR Android Gaming Processor (90Hz Pacing & Haptics)
    this.gamingProcessor = new XRAndroidGamingProcessor(this.physics);
    this.add(this.gamingProcessor.card);

    // 9. Cody Davis Career Photo & Video Part Gallery
    this.galleryCard = new CareerGalleryCard();
    this.add(this.galleryCard.card);

    // 10. Video Production Gaming Suite (VX1000 Fisheye, Slo-Mo, 4K Stills)
    this.videoProduction = new VideoProductionSystem(this.physics);
    this.videoProductionCard = new VideoProductionCard(this.videoProduction);
    this.add(this.videoProductionCard.card);

    // 11. 3D Stabilizing Editor & Physics Micro-Tuner
    this.stabilizer = new StabilizingEditor(this.physics);
    this.stabilizerCard = new StabilizingEditorCard(this.stabilizer);
    this.add(this.stabilizerCard.card);

    // 12. Backend Terminal Dashboard Daemon
    this.terminalCard = new BackendTerminalCard();
    this.add(this.terminalCard.card);

    // 13. Commercial Gaming Dashboard & Player Accounts CRM
    this.crmCard = new GamingDashboardCRMCard();
    this.add(this.crmCard.card);

    // 14. Embedded AI 3D Game Troubleshooting Agent
    this.aiTroubleshooter = new AITroubleshootingAgent(this.physics, this.stabilizer);
    this.aiTroubleshooterCard = new AITroubleshootingCard(this.aiTroubleshooter, () => this.collectTelemetry());
    this.add(this.aiTroubleshooterCard.card);

    // 15. Intuitive Gesture & Keyboard Controller
    this.gestures = new GestureController(this.physics);
    this.gestures.onCycleCamera = () => this.cycleCamera();
    this.gestures.onResetDropIn = () => this.resetToDropIn();
    this.gestures.onNextPhoto = () => this.galleryCard.nextPhoto();
    this.gestures.onToggleMusic = () => this.musicPlayer.togglePlay();
    this.gestures.onToggleFullParkView = () => this.toggleFullParkOverview();
    this.gestures.onZoomChange = (delta) => this.adjustZoom(delta);
    this.gestures.onToggleFisheye = () => {
      const next = this.videoProduction.lensMode === 'VX1000_FISHEYE' ? 'STANDARD' : 'VX1000_FISHEYE';
      this.videoProduction.setLensMode(next);
    };
    this.gestures.onCaptureSnapshot = () => this.videoProduction.captureSnapshot();
    this.gestures.onToggleBackendTerminal = () => {
      this.terminalCard.card.visible = !this.terminalCard.card.visible;
    };
    this.gestures.onToggleStabilizingEditor = () => {
      this.stabilizerCard.card.visible = !this.stabilizerCard.card.visible;
    };
    this.gestures.onToggleGamingCRM = () => {
      this.crmCard.card.visible = !this.crmCard.card.visible;
    };
    this.gestures.onToggleAITroubleshooting = () => {
      this.aiTroubleshooterCard.card.visible = !this.aiTroubleshooterCard.card.visible;
    };

    // 16. Built-in Spatial UI Cards
    this.spatialUI = new BoardrSpatialUI(
      this.scoring,
      this.physics,
      this.skateboard,
      this.audio,
      this.musicPlayer
    );
    this.spatialUI.onCameraToggle = () => this.cycleCamera();
    this.spatialUI.onResetDropIn = () => this.resetToDropIn();
    this.spatialUI.onToggleGallery = () => {
      this.galleryCard.card.visible = !this.galleryCard.card.visible;
    };
    this.spatialUI.onToggleFullParkView = () => this.toggleFullParkOverview();
    this.spatialUI.onZoomChange = (delta) => this.adjustZoom(delta);
    this.spatialUI.onToggleVideoProduction = () => {
      this.videoProductionCard.card.visible = !this.videoProductionCard.card.visible;
    };
    this.spatialUI.onToggleBackendTerminal = () => {
      this.terminalCard.card.visible = !this.terminalCard.card.visible;
    };
    this.spatialUI.onToggleStabilizingEditor = () => {
      this.stabilizerCard.card.visible = !this.stabilizerCard.card.visible;
    };
    this.spatialUI.onToggleGamingCRM = () => {
      this.crmCard.card.visible = !this.crmCard.card.visible;
    };
    this.spatialUI.onToggleAITroubleshooting = () => {
      this.aiTroubleshooterCard.card.visible = !this.aiTroubleshooterCard.card.visible;
    };
    this.add(this.spatialUI.uiCard);
    this.add(this.spatialUI.profileCard);

    // 13. Wire Physics Events to Audio, VFX, Haptics, and Scoring
    this.wireEvents();

    // 14. Initial drop-in position on the Quarterpipe deck
    this.resetToDropIn();

    // 14. Setup Screen Pointer listeners for fingerboard flicks
    this.setupPointerListeners();
  }

  private setupLighting(): void {
    // Hemisphere ambient light (warm sky / cool ground)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444455, 2.5);
    this.add(hemiLight);

    // Main Sunlight Key Shadow Caster
    const sunLight = new THREE.DirectionalLight(0xfff5e6, 2.2);
    sunLight.position.set(12, 22, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 60;
    const d = 18;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    this.add(sunLight);

    // Fill Rim Light
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.8);
    rimLight.position.set(-15, 12, -12);
    this.add(rimLight);
  }

  private wireEvents(): void {
    // Pop trick event
    this.physics.onPop = (_trick) => {
      this.audio.playPop();
      this.gamingProcessor.triggerHaptic(0.5, 60);
      const state = this.physics.getState();
      this.vfx.emitLandingDust(state.position, 6);
    };

    // Landing event
    this.physics.onLand = (report) => {
      this.audio.playLand(report.isClean);
      this.gamingProcessor.triggerHaptic(report.isClean ? 0.75 : 0.9, 90);
      const state = this.physics.getState();
      this.vfx.emitLandingDust(state.position, 14);
      this.scoring.registerLanding(report);

      // If landed big combo or 360 Flip, play crowd hype air horn!
      if (this.scoring.comboMultiplier >= 2.0 || report.trickName === '360 Flip') {
        this.audio.playCrowdHype();
      }
    };

    // Grind event
    this.physics.onGrindStart = (_grind, _rail) => {
      this.audio.playGrindLock();
      this.gamingProcessor.triggerHaptic(0.65, 80);
    };

    this.physics.onGrindEnd = (grind, duration) => {
      this.scoring.registerGrind(grind, duration);
    };

    this.physics.onBail = () => {
      this.audio.playLand(false);
      this.gamingProcessor.triggerHaptic(1.0, 150);
      this.scoring.registerLanding({
        trickName: 'Bail',
        isClean: false,
        isBail: true,
        scoreBase: 0,
        airTime: 0,
        grindTime: 0,
        grindName: null,
      });
    };
  }

  private setupPointerListeners(): void {
    window.addEventListener('pointerdown', (e) => {
      this.pointerDownCoord.set(e.clientX, e.clientY);
      this.gestures.handlePointerDown(e.clientX, e.clientY);
    });

    window.addEventListener('pointerup', (e) => {
      this.gestures.handlePointerUp(e.clientX, e.clientY);
    });
  }

  public resetToDropIn(): void {
    // Place board at top of North Quarterpipe facing south
    this.physics.resetPosition(0, 2.35, -11.2, 0);
    setTimeout(() => {
      this.physics.push(2.5);
    }, 150);
  }

  public cycleCamera(): void {
    this.cameraMode = (this.cameraMode + 1) % 5;
  }

  public adjustZoom(delta: number): void {
    this.zoomFactor = Math.min(3.5, Math.max(0.45, this.zoomFactor + delta));
  }

  public toggleFullParkOverview(): void {
    if (this.cameraMode === 2) {
      this.cameraMode = 0;
      this.zoomFactor = 1.0;
    } else {
      this.cameraMode = 2; // Full park stadium overview
    }
  }

  update() {
    const rawDt = xb.getDeltaTime();
    const dt = Math.min(rawDt, 0.05) * this.videoProduction.timeScale;

    // 1. Update Input & Gestures
    this.gestures.update(dt);

    // 2. Step Real-time Physics
    const physicsStart = performance.now();
    this.physics.step(dt);
    const physicsElapsed = performance.now() - physicsStart;
    const state = this.physics.getState();

    // 3. Update Audio Synthesizer
    this.audio.update(state.speed, state.isGrounded, state.isGrinding);

    // 4. Update Particle VFX & Grinding Haptics
    if (state.isGrinding) {
      this.vfx.emitGrindSparks(state.grindContactPoint, state.velocity, 3);
      this.gamingProcessor.triggerGrindHaptic();
    }
    this.vfx.update(dt);

    // 5. Update Visual Skateboard Model
    this.skateboard.update(state);

    // 6. Update The Boardr Scoring Engine & Spatial HUD
    this.scoring.update(dt, state.isManual || state.isNosemanual);
    this.spatialUI.update();

    // 7. Update XR Android Gaming Processor Telemetry
    this.gamingProcessor.update(dt, physicsElapsed);

    // 8. Update Video Production System & Live Timecode
    this.videoProduction.update(dt, state);
    this.videoProductionCard.update();

    // 9. Update 3D Physics Stabilizing Editor & Meter
    this.stabilizer.update(dt, state);
    this.stabilizerCard.update();

    // 10. Update Live Backend Terminal Daemon
    this.terminalCard.update();

    // 11. Update Gaming CRM Dashboard
    this.crmCard.update();

    // 12. Update AI 3D Troubleshooting Agent
    this.aiTroubleshooterCard.update();

    // 13. Dynamic Camera Follow with Smooth Damping
    this.updateCamera(dt, state);
  }

  private collectTelemetry(): GameTelemetry {
    const state = this.physics.getState();
    const boardBody = this.physics.boardBody;
    return {
      fps: this.gamingProcessor.currentFps || 90,
      frameTimeMs: this.gamingProcessor.currentFrameTimeMs || 11.1,
      speed: state.speed,
      isGrounded: state.isGrounded,
      isGrinding: state.isGrinding,
      activeTrick: state.activeGrind || (state.isInAir ? 'In Air' : null),
      linearVelocity: boardBody
        ? { x: boardBody.velocity.x, y: boardBody.velocity.y, z: boardBody.velocity.z }
        : { x: 0, y: 0, z: 0 },
      angularVelocity: boardBody
        ? { x: boardBody.angularVelocity.x, y: boardBody.angularVelocity.y, z: boardBody.angularVelocity.z }
        : { x: 0, y: 0, z: 0 },
      contactCount: state.isGrounded ? 4 : 0,
    };
  }

  private updateCamera(dt: number, state: ReturnType<typeof this.physics.getState>): void {
    const camera = xb.core.camera;
    if (!camera) return;

    // In WebXR immersive mode, camera is driven by head tracking
    if (xb.core.renderer.xr.isPresenting) {
      return;
    }

    const boardPos = state.position;
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(state.quaternion);
    forward.y = 0;
    forward.normalize();

    if (this.cameraMode === 0) {
      // Follow Cam: trailing behind and above the skateboard with zoom scaling
      const distance = 2.4 * this.zoomFactor;
      const height = 1.35 * Math.sqrt(this.zoomFactor);
      this.cameraTargetPos.set(
        boardPos.x - forward.x * distance,
        boardPos.y + height,
        boardPos.z - forward.z * distance
      );
      this.cameraLookTarget.copy(boardPos).add(new THREE.Vector3(0, 0.25, 0));
    } else if (this.cameraMode === 1) {
      // Skater POV / Board Action Cam
      const distance = 1.1 * this.zoomFactor;
      const height = 0.55 * Math.sqrt(this.zoomFactor);
      this.cameraTargetPos.set(
        boardPos.x - forward.x * distance,
        boardPos.y + height,
        boardPos.z - forward.z * distance
      );
      this.cameraLookTarget.copy(boardPos).add(new THREE.Vector3(forward.x * 0.8, 0.15, forward.z * 0.8));
    } else if (this.cameraMode === 2) {
      // Full Park Stadium Overview: high wide angle showing the full experience
      const stadiumDistance = 21.0 * this.zoomFactor;
      const stadiumHeight = 17.0 * this.zoomFactor;
      this.cameraTargetPos.set(0, stadiumHeight, stadiumDistance);
      this.cameraLookTarget.set(0, 0.4, 0.5);
    } else if (this.cameraMode === 3) {
      // Stair & Hubba Rail Cam
      const distance = 4.2 * this.zoomFactor;
      this.cameraTargetPos.set(-4.0, 2.0 * Math.sqrt(this.zoomFactor), distance);
      this.cameraLookTarget.set(-6.5, 0.8, 0.5);
    } else {
      // Quarterpipe Drop-In Cam
      this.cameraTargetPos.set(0, 4.2 * Math.sqrt(this.zoomFactor), -13.0 * this.zoomFactor);
      this.cameraLookTarget.copy(boardPos);
    }

    // Smooth exponential damping
    const lerpSpeed = 1.0 - Math.exp(-8.0 * dt);
    camera.position.lerp(this.cameraTargetPos, lerpSpeed);

    const currentLook = new THREE.Vector3();
    camera.getWorldDirection(currentLook);
    const targetDir = new THREE.Vector3().subVectors(this.cameraLookTarget, camera.position).normalize();
    currentLook.lerp(targetDir, lerpSpeed);
    camera.lookAt(camera.position.clone().add(currentLook));
  }
}

// XR Blocks Setup
const options = new xb.Options();
options.enableHands();
options.hands.visualization = true;
options.enableGestures();
options.gestures.setGestureEnabled('point', true);
options.gestures.setGestureEnabled('spread', true);
options.gestures.setGestureEnabled('fist', true);
options.gestures.setGestureEnabled('thumbs-up', true);
options.gestures.setGestureEnabled('victory', true);
options.gestures.setGestureEnabled('shaka', true);
options.enableReticles();
options.simulator.defaultMode = xb.SimulatorMode.CONTROLLER;
options.setAppTitle('Cody Davis The Boardr Pro');
options.setAppDescription(
  'Interactive Pro Cody Davis "The Boardr" Skate Park featuring 3D grind rails, real-time physics, published music, career gallery, and XR Android gaming processor.'
);
options.xrButton.showEnterSimulatorButton = true;

document.addEventListener('DOMContentLoaded', () => {
  xb.add(new TheBoardrExperience());
  xb.init(options);
});
