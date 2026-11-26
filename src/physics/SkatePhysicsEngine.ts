import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { createSkatePhysicsMaterials, PhysicsMaterialRegistry } from './materials.ts';

export type TrickType =
  | 'Ollie'
  | 'Nollie'
  | 'Kickflip'
  | 'Heelflip'
  | 'Pop Shove-it'
  | 'FS Shove-it'
  | '360 Pop Shove-it'
  | '360 Flip'
  | 'Hardflip'
  | 'Inward Heelflip'
  | 'Varial Kickflip'
  | 'Varial Heelflip'
  | 'Laser Flip'
  | 'Manual'
  | 'Nosemanual';

export type GrindType =
  | '50-50 Grind'
  | '5-0 Grind'
  | 'Nosegrind'
  | 'Crooked Grind'
  | 'Smith Grind'
  | 'Feeble Grind'
  | 'Boardslide'
  | 'Lipslide'
  | 'Noseslide'
  | 'Tailslide';

export interface GrindRail {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  radius: number;
  isCoping: boolean;
  name: string;
}

export interface PhysicsState {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  velocity: THREE.Vector3;
  angularVelocity: THREE.Vector3;
  speed: number;
  isGrounded: boolean;
  isInAir: boolean;
  isGrinding: boolean;
  activeGrind: GrindType | null;
  grindRail: GrindRail | null;
  grindContactPoint: THREE.Vector3;
  isManual: boolean;
  isNosemanual: boolean;
  pitch: number;
  roll: number;
  yaw: number;
  airTime: number;
  wheelRotations: [number, number, number, number];
}

export interface LandingReport {
  trickName: string;
  isClean: boolean;
  isBail: boolean;
  scoreBase: number;
  airTime: number;
  grindTime: number;
  grindName: GrindType | null;
}

export class SkatePhysicsEngine {
  public world: CANNON.World;
  public materials: PhysicsMaterialRegistry;
  public boardBody: CANNON.Body;

  // Board dimensions (meters)
  public readonly DECK_LENGTH = 0.82;
  public readonly DECK_WIDTH = 0.21;
  public readonly DECK_HEIGHT = 0.055;
  public readonly WHEELBASE = 0.38;
  public readonly TRACK_WIDTH = 0.18;
  public readonly WHEEL_RADIUS = 0.026;

  // Wheel contact local offsets [FL, FR, RL, RR]
  private wheelOffsets: CANNON.Vec3[];

  // State
  private groundedWheels = [false, false, false, false];
  private isGrounded = true;
  private isGrinding = false;
  private activeGrind: GrindType | null = null;
  private activeRail: GrindRail | null = null;
  private grindProgress = 0;
  private grindSpeed = 0;
  private grindTime = 0;
  private grindContactPoint = new THREE.Vector3();

  // Rails & Coping
  private grindRails: GrindRail[] = [];

  // Trick Tracking
  private isInAir = false;
  private airTime = 0;
  private airStartPos = new THREE.Vector3();
  private accumulatedRoll = 0;
  private accumulatedPitch = 0;
  private accumulatedYaw = 0;
  private activeTrickCommand: TrickType | null = null;
  private trickDuration = 0;
  private trickElapsed = 0;
  private activeManual = false;
  private activeNosemanual = false;

  // Wheel visual spin angles
  private wheelSpinAngles: [number, number, number, number] = [0, 0, 0, 0];

  // Callback events
  public onPop?: (trick: TrickType) => void;
  public onLand?: (report: LandingReport) => void;
  public onGrindStart?: (grind: GrindType, rail: GrindRail) => void;
  public onGrindEnd?: (grind: GrindType, duration: number) => void;
  public onBail?: () => void;

  constructor() {
    this.world = new CANNON.World();
    this.world.gravity.set(0, -9.82, 0);
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    (this.world.solver as CANNON.GSSolver).iterations = 10;
    this.world.allowSleep = false;

    // Materials setup
    const { materials } = createSkatePhysicsMaterials(this.world);
    this.materials = materials;

    // Local wheel positions: [Front-Left, Front-Right, Rear-Left, Rear-Right]
    const halfBase = this.WHEELBASE / 2;
    const halfTrack = this.TRACK_WIDTH / 2;
    this.wheelOffsets = [
      new CANNON.Vec3(halfTrack, -this.DECK_HEIGHT / 2, halfBase),
      new CANNON.Vec3(-halfTrack, -this.DECK_HEIGHT / 2, halfBase),
      new CANNON.Vec3(halfTrack, -this.DECK_HEIGHT / 2, -halfBase),
      new CANNON.Vec3(-halfTrack, -this.DECK_HEIGHT / 2, -halfBase),
    ];

    // Create Skateboard Rigid Body
    const deckShape = new CANNON.Box(
      new CANNON.Vec3(this.DECK_WIDTH / 2, this.DECK_HEIGHT / 2, this.DECK_LENGTH / 2)
    );
    this.boardBody = new CANNON.Body({
      mass: 1.85, // Authentic skateboard weight ~4.0 lbs
      material: this.materials.woodDeck,
      linearDamping: 0.08,
      angularDamping: 0.25,
      position: new CANNON.Vec3(0, 0.4, 0),
    });
    this.boardBody.addShape(deckShape);

    // Front & rear truck contact spheres for grinding & collision
    const truckRadius = 0.024;
    const frontTruckShape = new CANNON.Sphere(truckRadius);
    frontTruckShape.material = this.materials.aluminumTruck;
    this.boardBody.addShape(
      frontTruckShape,
      new CANNON.Vec3(0, -this.DECK_HEIGHT / 2 + 0.005, halfBase)
    );

    const rearTruckShape = new CANNON.Sphere(truckRadius);
    rearTruckShape.material = this.materials.aluminumTruck;
    this.boardBody.addShape(
      rearTruckShape,
      new CANNON.Vec3(0, -this.DECK_HEIGHT / 2 + 0.005, -halfBase)
    );

    this.world.addBody(this.boardBody);
  }

  public registerGrindRail(rail: GrindRail): void {
    this.grindRails.push(rail);
  }

  public resetPosition(x = 0, y = 0.35, z = 0, yaw = 0): void {
    this.boardBody.position.set(x, y, z);
    this.boardBody.velocity.set(0, 0, 0);
    this.boardBody.angularVelocity.set(0, 0, 0);
    this.boardBody.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), yaw);
    this.isInAir = false;
    this.isGrinding = false;
    this.activeGrind = null;
    this.activeRail = null;
    this.activeManual = false;
    this.activeNosemanual = false;
    this.activeTrickCommand = null;
  }

  /**
   * Applies forward rolling push acceleration.
   */
  public push(strength = 4.2): void {
    if (!this.isGrounded && !this.isGrinding) return;

    // Get board forward vector (along positive Z in local space)
    const forward = new CANNON.Vec3(0, 0, 1);
    this.boardBody.quaternion.vmult(forward, forward);
    forward.y = 0;
    forward.normalize();

    this.boardBody.applyImpulse(
      new CANNON.Vec3(forward.x * strength, 0, forward.z * strength),
      this.boardBody.position
    );
  }

  /**
   * Applies braking friction / reverse.
   */
  public brake(amount = 0.9): void {
    if (!this.isGrounded) return;
    this.boardBody.velocity.x *= amount;
    this.boardBody.velocity.z *= amount;
  }

  /**
   * Steers / carves the skateboard left or right.
   */
  public steer(direction: number, speedMultiplier = 1.0): void {
    if (!this.isGrounded && !this.isGrinding) {
      // In air, subtle air rotation
      this.boardBody.angularVelocity.y += direction * 2.5 * speedMultiplier;
      return;
    }

    const currentSpeed = Math.hypot(this.boardBody.velocity.x, this.boardBody.velocity.z);
    if (currentSpeed < 0.2) return;

    // Skateboard trucks tilt when turning (carving)
    const turnFactor = Math.min(currentSpeed * 0.45, 3.5) * direction;
    this.boardBody.angularVelocity.y = turnFactor;

    // Lean into the turn
    const rollTorque = -direction * 1.8 * Math.min(currentSpeed / 4, 1.0);
    const forwardVec = new CANNON.Vec3(0, 0, 1);
    this.boardBody.quaternion.vmult(forwardVec, forwardVec);
    this.boardBody.applyTorque(new CANNON.Vec3(forwardVec.x * rollTorque, 0, forwardVec.z * rollTorque));
  }

  /**
   * Executes a pop trick (Ollie, Kickflip, Tre Flip, etc.)
   */
  public triggerTrick(trick: TrickType): void {
    if (!this.isGrounded && !this.isGrinding) return;

    this.isGrinding = false;
    this.activeGrind = null;
    this.activeRail = null;
    this.activeTrickCommand = trick;
    this.trickElapsed = 0;
    this.accumulatedRoll = 0;
    this.accumulatedPitch = 0;
    this.accumulatedYaw = 0;

    // Base pop impulse upwards
    let popStrength = 5.6;
    let rollImpulse = 0;
    let yawImpulse = 0;
    let pitchImpulse = -2.8;

    switch (trick) {
      case 'Ollie':
        popStrength = 5.8;
        this.trickDuration = 0.55;
        break;
      case 'Nollie':
        popStrength = 5.4;
        pitchImpulse = 2.4;
        this.trickDuration = 0.52;
        break;
      case 'Kickflip':
        popStrength = 5.9;
        rollImpulse = 26.0; // Fast flip along longitudinal axis
        this.trickDuration = 0.58;
        break;
      case 'Heelflip':
        popStrength = 5.9;
        rollImpulse = -26.0; // Opposite flip
        this.trickDuration = 0.58;
        break;
      case 'Pop Shove-it':
        popStrength = 5.5;
        yawImpulse = 18.0; // 180 spin
        this.trickDuration = 0.54;
        break;
      case 'FS Shove-it':
        popStrength = 5.5;
        yawImpulse = -18.0;
        this.trickDuration = 0.54;
        break;
      case '360 Pop Shove-it':
        popStrength = 6.2;
        yawImpulse = 36.0; // Full 360 spin
        this.trickDuration = 0.65;
        break;
      case '360 Flip': // Cody Davis's signature 360 Tre Flip!
        popStrength = 6.5;
        rollImpulse = 24.0; // Full kickflip
        yawImpulse = 34.0; // 360 shovel
        this.trickDuration = 0.68;
        break;
      case 'Hardflip':
        popStrength = 6.3;
        rollImpulse = 22.0;
        yawImpulse = -17.0; // FS shove + kickflip
        this.trickDuration = 0.65;
        break;
      case 'Inward Heelflip':
        popStrength = 6.3;
        rollImpulse = -22.0;
        yawImpulse = 17.0;
        this.trickDuration = 0.65;
        break;
      case 'Varial Kickflip':
        popStrength = 6.0;
        rollImpulse = 22.0;
        yawImpulse = 18.0;
        this.trickDuration = 0.60;
        break;
      case 'Varial Heelflip':
        popStrength = 6.0;
        rollImpulse = -22.0;
        yawImpulse = -18.0;
        this.trickDuration = 0.60;
        break;
      case 'Laser Flip':
        popStrength = 6.7;
        rollImpulse = -25.0;
        yawImpulse = -34.0; // 360 FS Shove + Heelflip
        this.trickDuration = 0.72;
        break;
    }

    // Apply upward impulse
    this.boardBody.applyImpulse(new CANNON.Vec3(0, popStrength, 0), this.boardBody.position);

    // Apply rotation torque relative to board's local axes
    const localTorque = new CANNON.Vec3(pitchImpulse, yawImpulse, rollImpulse);
    const worldTorque = new CANNON.Vec3();
    this.boardBody.quaternion.vmult(localTorque, worldTorque);
    this.boardBody.angularVelocity.set(worldTorque.x, worldTorque.y, worldTorque.z);

    this.onPop?.(trick);
  }

  /**
   * Toggles manual (rear wheels) or nosemanual (front wheels).
   */
  public setManual(isManual: boolean, isNose = false): void {
    if (isNose) {
      this.activeNosemanual = isManual;
      this.activeManual = false;
    } else {
      this.activeManual = isManual;
      this.activeNosemanual = false;
    }
  }

  /**
   * Main Physics Tick Update.
   */
  public step(dt: number): void {
    // 1. Check grinding mechanics
    this.updateGrinding(dt);

    // 2. Wheel suspension & Ground contact detection
    this.updateWheelSuspension(dt);

    // 3. Step physics simulation
    this.world.step(1 / 60, dt, 3);

    // 4. Update trick rotations & landing evaluation
    this.updateTrickState(dt);

    // 5. Update wheel roll animations
    this.updateWheelSpin(dt);
  }

  private updateWheelSuspension(_dt: number): void {
    let groundedCount = 0;
    const currentPos = this.boardBody.position;
    const forward = new CANNON.Vec3(0, 0, 1);
    this.boardBody.quaternion.vmult(forward, forward);

    // For each wheel, cast down to find concrete or ramp surfaces
    for (let i = 0; i < 4; i++) {
      const worldOffset = new CANNON.Vec3();
      this.boardBody.quaternion.vmult(this.wheelOffsets[i], worldOffset);
      const wheelPos = currentPos.vadd(worldOffset);

      // Check ground level (floor is y=0, ramps higher)
      // Custom raycast into world or fast ground check
      const groundY = this.getSurfaceHeightAt(wheelPos.x, wheelPos.z);
      const distToGround = wheelPos.y - groundY;

      if (distToGround <= this.WHEEL_RADIUS + 0.015 && distToGround >= -0.05) {
        this.groundedWheels[i] = true;
        groundedCount++;

        // Upward spring contact force for smooth suspension
        const compression = Math.max(0, this.WHEEL_RADIUS - distToGround);
        const springForce = compression * 280.0;
        const damping = Math.max(0, -this.boardBody.velocity.y * 12.0);
        const normalForce = springForce + damping;

        this.boardBody.applyForce(
          new CANNON.Vec3(0, normalForce, 0),
          wheelPos
        );
      } else {
        this.groundedWheels[i] = false;
      }
    }

    this.isGrounded = groundedCount >= 2;

    // Apply manual balance forces if active
    if (this.isGrounded) {
      if (this.activeManual) {
        // Pitch nose up by ~14 degrees
        this.boardBody.angularVelocity.x = -1.6;
      } else if (this.activeNosemanual) {
        // Pitch tail up by ~14 degrees
        this.boardBody.angularVelocity.x = 1.6;
      }
    }
  }

  private getSurfaceHeightAt(x: number, z: number): number {
    // Basic floor ground is at y = 0
    let h = 0;

    // Funbox central platform
    if (Math.abs(x) < 2.0 && Math.abs(z - 1.0) < 2.2) {
      h = 0.65;
    }
    // Funbox ramps (banks)
    else if (Math.abs(x) < 2.0 && z >= 3.2 && z <= 5.2) {
      const progress = 1.0 - (z - 3.2) / 2.0;
      h = Math.max(0, progress * 0.65);
    } else if (Math.abs(x) < 2.0 && z <= -1.2 && z >= -3.2) {
      const progress = 1.0 - (-1.2 - z) / 2.0;
      h = Math.max(0, progress * 0.65);
    }

    // Quarterpipe 1 at z = -12.0 to -8.0
    if (z <= -8.0 && z >= -12.0 && Math.abs(x) < 5.0) {
      const t = (-8.0 - z) / 4.0;
      h = Math.pow(t, 2) * 2.2;
    }
    // Quarterpipe 2 at z = 12.0 to 8.0
    if (z >= 8.0 && z <= 12.0 && Math.abs(x) < 5.0) {
      const t = (z - 8.0) / 4.0;
      h = Math.pow(t, 2) * 2.2;
    }

    // Manny pad
    if (x >= 3.2 && x <= 5.6 && z >= -2.0 && z <= 2.0) {
      h = 0.28;
    }

    return h;
  }

  private updateGrinding(dt: number): void {
    const boardPos = new THREE.Vector3(
      this.boardBody.position.x,
      this.boardBody.position.y,
      this.boardBody.position.z
    );

    if (this.isGrinding && this.activeRail) {
      this.grindTime += dt;
      const railVec = new THREE.Vector3().subVectors(this.activeRail.end, this.activeRail.start);
      const railLength = railVec.length();
      const railDir = railVec.clone().normalize();

      // Advance along rail
      this.grindProgress += (this.grindSpeed * dt) / railLength;

      // Friction slow down
      this.grindSpeed *= Math.pow(0.985, dt * 60);

      // Grind contact point
      this.grindContactPoint.copy(this.activeRail.start).addScaledVector(railDir, this.grindProgress * railLength);

      // Snap board onto rail
      const targetPos = this.grindContactPoint.clone().add(new THREE.Vector3(0, this.DECK_HEIGHT / 2 + 0.02, 0));
      this.boardBody.position.set(targetPos.x, targetPos.y, targetPos.z);
      this.boardBody.velocity.set(
        railDir.x * this.grindSpeed,
        railDir.y * this.grindSpeed,
        railDir.z * this.grindSpeed
      );

      // Keep upright on rail with slight truck lean
      this.boardBody.angularVelocity.set(0, 0, 0);

      // Exit rail when reached end or speed is too low
      if (this.grindProgress >= 1.0 || this.grindProgress <= 0.0 || this.grindSpeed < 0.5) {
        const exitGrind = this.activeGrind;
        this.isGrinding = false;
        this.activeGrind = null;
        this.activeRail = null;
        if (exitGrind) {
          this.onGrindEnd?.(exitGrind, this.grindTime);
        }
      }
      return;
    }

    // Check if board can lock into a grind rail
    const vel = this.boardBody.velocity;
    const speed = Math.hypot(vel.x, vel.z);

    if (speed > 1.2 && !this.isGrounded && this.boardBody.velocity.y <= 1.0) {
      for (const rail of this.grindRails) {
        const railVec = new THREE.Vector3().subVectors(rail.end, rail.start);
        const railLength = railVec.length();
        const railDir = railVec.clone().normalize();

        // Project board position onto rail segment
        const toBoard = new THREE.Vector3().subVectors(boardPos, rail.start);
        const proj = toBoard.dot(railDir);

        if (proj >= 0 && proj <= railLength) {
          const closestPt = new THREE.Vector3().copy(rail.start).addScaledVector(railDir, proj);
          const dist = boardPos.distanceTo(closestPt);

          // If close enough to rail coping or bar
          if (dist < 0.32) {
            // Determine grind direction & velocity
            const dot = new THREE.Vector3(vel.x, vel.y, vel.z).normalize().dot(railDir);
            const dirSign = dot >= 0 ? 1 : -1;

            this.isGrinding = true;
            this.activeRail = rail;
            this.grindProgress = proj / railLength;
            this.grindSpeed = Math.max(speed * 0.95, 2.8) * dirSign;
            this.grindTime = 0;
            this.grindContactPoint.copy(closestPt);

            // Determine authentic grind trick based on board orientation & angle
            this.activeGrind = this.classifyGrind(rail);
            this.onGrindStart?.(this.activeGrind, rail);
            break;
          }
        }
      }
    }
  }

  private classifyGrind(rail: GrindRail): GrindType {
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(
      new THREE.Quaternion(
        this.boardBody.quaternion.x,
        this.boardBody.quaternion.y,
        this.boardBody.quaternion.z,
        this.boardBody.quaternion.w
      )
    );
    const railDir = new THREE.Vector3().subVectors(rail.end, rail.start).normalize();
    const alignment = Math.abs(forward.dot(railDir));

    // Pitch angle
    const threeQuat = new THREE.Quaternion(
      this.boardBody.quaternion.x,
      this.boardBody.quaternion.y,
      this.boardBody.quaternion.z,
      this.boardBody.quaternion.w
    );
    const euler = new THREE.Euler().setFromQuaternion(threeQuat);
    const pitch = euler.x;

    if (alignment < 0.35) {
      // Perpendicular -> Boardslide or Lipslide
      return Math.random() > 0.4 ? 'Boardslide' : 'Lipslide';
    }

    if (pitch > 0.18) {
      // Nose up -> 5-0 Grind or Smith
      return alignment > 0.85 ? '5-0 Grind' : 'Smith Grind';
    }

    if (pitch < -0.18) {
      // Tail up -> Nosegrind or Crooked Grind (Cody Davis signature!)
      return alignment > 0.82 ? 'Nosegrind' : 'Crooked Grind';
    }

    if (alignment < 0.75) {
      return 'Feeble Grind';
    }

    return '50-50 Grind';
  }

  private updateTrickState(dt: number): void {
    if (!this.isGrounded && !this.isGrinding) {
      if (!this.isInAir) {
        this.isInAir = true;
        this.airTime = 0;
        this.airStartPos.set(
          this.boardBody.position.x,
          this.boardBody.position.y,
          this.boardBody.position.z
        );
      }
      this.airTime += dt;
      this.trickElapsed += dt;

      // Accumulate rotations
      const ang = this.boardBody.angularVelocity;
      this.accumulatedPitch += ang.x * dt;
      this.accumulatedYaw += ang.y * dt;
      this.accumulatedRoll += ang.z * dt;

      // When trick completes rotation in air, smoothly damp angular velocities
      // so the board snaps into place for clean catching
      if (this.activeTrickCommand && this.trickElapsed > this.trickDuration * 0.75) {
        this.boardBody.angularVelocity.z *= 0.88;
        this.boardBody.angularVelocity.y *= 0.88;
      }
    } else if (this.isInAir) {
      // Board just landed!
      this.handleLanding();
      this.isInAir = false;
      this.airTime = 0;
      this.accumulatedPitch = 0;
      this.accumulatedYaw = 0;
      this.accumulatedRoll = 0;
    }
  }

  private handleLanding(): void {
    // Check orientation uprightness
    const up = new CANNON.Vec3(0, 1, 0);
    this.boardBody.quaternion.vmult(up, up);
    const uprightDot = up.y; // 1.0 = perfectly upright, -1.0 = upside down

    let isClean = uprightDot > 0.82;
    let isBail = uprightDot < 0.35;

    // Determine trick name
    let trickName = this.activeTrickCommand || 'Air';
    if (!this.activeTrickCommand) {
      trickName = this.recognizeFreestyleTrick();
    }

    // Base trick scoring points
    let scoreBase = 450;
    if (trickName === '360 Flip') scoreBase = 1250;
    else if (trickName === 'Laser Flip') scoreBase = 1450;
    else if (trickName === 'Hardflip') scoreBase = 1100;
    else if (trickName === 'Kickflip' || trickName === 'Heelflip') scoreBase = 750;
    else if (trickName.includes('Shove-it')) scoreBase = 650;
    else if (trickName === 'Ollie') scoreBase = 350;

    const report: LandingReport = {
      trickName,
      isClean,
      isBail,
      scoreBase,
      airTime: this.airTime,
      grindTime: this.grindTime,
      grindName: this.activeGrind,
    };

    if (isBail) {
      this.onBail?.();
      // Reset tilt on bail
      const threeQuat = new THREE.Quaternion(
        this.boardBody.quaternion.x,
        this.boardBody.quaternion.y,
        this.boardBody.quaternion.z,
        this.boardBody.quaternion.w
      );
      const yaw = new THREE.Euler().setFromQuaternion(threeQuat, 'YXZ').y;
      this.boardBody.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), yaw);
    } else {
      this.onLand?.(report);
    }

    this.activeTrickCommand = null;
  }

  private recognizeFreestyleTrick(): string {
    const absRoll = Math.abs(this.accumulatedRoll);
    const absYaw = Math.abs(this.accumulatedYaw);

    if (absRoll > 5.0 && absYaw > 5.0) return '360 Flip';
    if (absRoll > 5.0) return this.accumulatedRoll > 0 ? 'Kickflip' : 'Heelflip';
    if (absYaw > 5.0) return '360 Pop Shove-it';
    if (absYaw > 2.5) return 'Pop Shove-it';
    if (this.airTime > 0.4) return 'Ollie';
    return 'Air';
  }

  private updateWheelSpin(dt: number): void {
    const speed = Math.hypot(this.boardBody.velocity.x, this.boardBody.velocity.z);
    const spinDelta = (speed / this.WHEEL_RADIUS) * dt;

    for (let i = 0; i < 4; i++) {
      if (this.groundedWheels[i] || this.isGrinding) {
        this.wheelSpinAngles[i] = (this.wheelSpinAngles[i] + spinDelta) % (Math.PI * 2);
      }
    }
  }

  public getState(): PhysicsState {
    const threeQuat = new THREE.Quaternion(
      this.boardBody.quaternion.x,
      this.boardBody.quaternion.y,
      this.boardBody.quaternion.z,
      this.boardBody.quaternion.w
    );
    const euler = new THREE.Euler().setFromQuaternion(threeQuat);
    const vel = this.boardBody.velocity;
    const ang = this.boardBody.angularVelocity;
    const speed = Math.hypot(vel.x, vel.z);

    return {
      position: new THREE.Vector3(this.boardBody.position.x, this.boardBody.position.y, this.boardBody.position.z),
      quaternion: threeQuat,
      velocity: new THREE.Vector3(vel.x, vel.y, vel.z),
      angularVelocity: new THREE.Vector3(ang.x, ang.y, ang.z),
      speed,
      isGrounded: this.isGrounded,
      isInAir: this.isInAir,
      isGrinding: this.isGrinding,
      activeGrind: this.activeGrind,
      grindRail: this.activeRail,
      grindContactPoint: this.grindContactPoint.clone(),
      isManual: this.activeManual,
      isNosemanual: this.activeNosemanual,
      pitch: euler.x,
      roll: euler.z,
      yaw: euler.y,
      airTime: this.airTime,
      wheelRotations: [...this.wheelSpinAngles],
    };
  }
}
