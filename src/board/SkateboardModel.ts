import * as THREE from 'three';
import { PhysicsState } from '../physics/SkatePhysicsEngine.ts';

export class SkateboardModel {
  public group: THREE.Group;
  public deckMesh!: THREE.Mesh;
  public frontTruckHanger!: THREE.Group;
  public rearTruckHanger!: THREE.Group;
  public wheelMeshes: THREE.Mesh[] = [];

  // Cody Davis Rider Feet / Shoes
  public riderGroup!: THREE.Group;
  public leftShoe!: THREE.Group;
  public rightShoe!: THREE.Group;
  public showRiderFeet = true;

  // Deck dimensions
  public readonly LENGTH = 0.82;
  public readonly WIDTH = 0.21;
  public readonly THICKNESS = 0.014;
  public readonly WHEELBASE = 0.38;
  public readonly TRACK_WIDTH = 0.18;
  public readonly WHEEL_RADIUS = 0.026;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'CodyDavisProSkateboard';

    this.buildDeck();
    this.buildTrucks();
    this.buildWheels();
    this.buildRiderShoes();
  }

  /**
   * Builds the 7-ply maple deck with authentic nose and tail kicks, concave,
   * grip tape on top, and Cody Davis / The Boardr Pro graphic on bottom.
   */
  private buildDeck(): void {
    // 1. Procedural Underside Graphic Texture (Canvas)
    const graphicCanvas = document.createElement('canvas');
    graphicCanvas.width = 1024;
    graphicCanvas.height = 2048;
    const ctx = graphicCanvas.getContext('2d');
    if (ctx) {
      // Background gradient: Electric Cobalt to Deep Onyx
      const grad = ctx.createLinearGradient(0, 0, 1024, 2048);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.3, '#0f172a');
      grad.addColorStop(0.65, '#1e1b4b');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 2048);

      // Gold & Crimson Geometric Stripes
      ctx.save();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(120, 200, 40, 1648);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(175, 200, 20, 1648);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(840, 200, 30, 1648);

      // Center Brand Box
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(260, 780, 504, 480);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(272, 792, 480, 456);

      // "THE BOARDR" Emblem
      ctx.fillStyle = '#f59e0b';
      ctx.font = '900 68px "Google Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE BOARDR', 512, 880);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 44px "Google Sans", sans-serif';
      ctx.fillText('PRO SERIES', 512, 940);

      // Signature "CODY DAVIS"
      ctx.fillStyle = '#f87171';
      ctx.font = 'italic 900 76px Georgia, serif';
      ctx.fillText('Cody Davis', 512, 1040);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 32px "Google Sans", sans-serif';
      ctx.fillText('8.25" × 32.0" • HIGH CONCAVE', 512, 1110);
      ctx.fillText('TAMPA PRO EDITION', 512, 1160);

      // Nose & Tail Details
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 36px "Google Sans", sans-serif';
      ctx.fillText('★ NOSE ★', 512, 340);
      ctx.fillText('★ TAIL ★', 512, 1820);

      // Authentic grind marks & scratches on tail/nose edges
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 3;
      for (let s = 0; s < 30; s++) {
        const sx = 200 + Math.random() * 624;
        const sy = 1750 + Math.random() * 180;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (Math.random() - 0.5) * 60, sy + 30 + Math.random() * 40);
        ctx.stroke();
      }
      ctx.restore();
    }

    const graphicTexture = new THREE.CanvasTexture(graphicCanvas);
    graphicTexture.colorSpace = THREE.SRGBColorSpace;

    // 2. Procedural Grip Tape Texture (Top)
    const gripCanvas = document.createElement('canvas');
    gripCanvas.width = 512;
    gripCanvas.height = 1024;
    const gctx = gripCanvas.getContext('2d');
    if (gctx) {
      gctx.fillStyle = '#1c1c1e';
      gctx.fillRect(0, 0, 512, 1024);

      // Grip tape rough sand grains
      for (let p = 0; p < 8000; p++) {
        const shade = Math.floor(Math.random() * 60) + 15;
        gctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
        gctx.fillRect(Math.random() * 512, Math.random() * 1024, 2, 2);
      }

      // Grip tape cutout reveal line across the nose
      gctx.fillStyle = '#d97706'; // Canadian maple ply accent line
      gctx.fillRect(60, 260, 392, 6);

      // Cody Davis Signature Gold Front Bolts
      gctx.fillStyle = '#f59e0b';
      gctx.beginPath();
      gctx.arc(170, 310, 8, 0, Math.PI * 2);
      gctx.arc(342, 310, 8, 0, Math.PI * 2);
      gctx.fill();

      // Rear Chrome Bolts
      gctx.fillStyle = '#94a3b8';
      gctx.beginPath();
      gctx.arc(170, 730, 8, 0, Math.PI * 2);
      gctx.arc(342, 730, 8, 0, Math.PI * 2);
      gctx.fill();
    }
    const gripTexture = new THREE.CanvasTexture(gripCanvas);
    gripTexture.colorSpace = THREE.SRGBColorSpace;

    // Build curved deck geometry with kicks
    const deckShape = new THREE.Shape();
    const halfW = this.WIDTH / 2;
    const halfL = this.LENGTH / 2;
    const cornerR = 0.085;

    // Rounded rectangle shape
    deckShape.moveTo(-halfW + cornerR, -halfL);
    deckShape.lineTo(halfW - cornerR, -halfL);
    deckShape.quadraticCurveTo(halfW, -halfL, halfW, -halfL + cornerR);
    deckShape.lineTo(halfW, halfL - cornerR);
    deckShape.quadraticCurveTo(halfW, halfL, halfW - cornerR, halfL);
    deckShape.lineTo(-halfW + cornerR, halfL);
    deckShape.quadraticCurveTo(-halfW, halfL, -halfW, halfL - cornerR);
    deckShape.lineTo(-halfW, -halfL + cornerR);
    deckShape.quadraticCurveTo(-halfW, -halfL, -halfW + cornerR, -halfL);

    const extrudeSettings = {
      steps: 1,
      depth: this.THICKNESS,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.004,
      bevelSegments: 3,
    };

    const deckGeo = new THREE.ExtrudeGeometry(deckShape, extrudeSettings);
    deckGeo.rotateX(-Math.PI / 2);
    deckGeo.translate(0, this.WHEEL_RADIUS + 0.024, 0);

    // Multi-materials: [Edge/Ply Wood, Front/Top Grip, Back/Bottom Graphic]
    const mapleEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xc89658,
      roughness: 0.6,
      metalness: 0.05,
    });
    const gripMat = new THREE.MeshStandardMaterial({
      map: gripTexture,
      roughness: 0.95,
      metalness: 0.02,
    });
    const bottomMat = new THREE.MeshStandardMaterial({
      map: graphicTexture,
      roughness: 0.35,
      metalness: 0.15,
    });

    this.deckMesh = new THREE.Mesh(deckGeo, [bottomMat, gripMat]);
    this.deckMesh.castShadow = true;
    this.deckMesh.receiveShadow = true;
    this.group.add(this.deckMesh);
  }

  /**
   * Front & rear aluminum trucks with hangers, baseplates, bushings, and axles.
   */
  private buildTrucks(): void {
    const truckMat = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      metalness: 0.88,
      roughness: 0.25,
    });
    const bushingMat = new THREE.MeshStandardMaterial({
      color: 0xef4444, // Red urethane bushings (Bones Hardcore)
      roughness: 0.35,
    });
    const kingpinMat = new THREE.MeshStandardMaterial({
      color: 0xd97706, // Gold kingpin nut
      metalness: 0.95,
      roughness: 0.2,
    });

    const createTruck = (zOffset: number, isFront: boolean) => {
      const truckGroup = new THREE.Group();
      truckGroup.position.set(0, this.WHEEL_RADIUS + 0.016, zOffset);

      // Baseplate (attached to deck bottom)
      const baseplateGeo = new THREE.BoxGeometry(0.065, 0.01, 0.08);
      const baseplate = new THREE.Mesh(baseplateGeo, truckMat);
      baseplate.position.y = 0.01;
      baseplate.castShadow = true;
      truckGroup.add(baseplate);

      // Kingpin bolt & angled pivot
      const kingpinGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.035, 12);
      const kingpin = new THREE.Mesh(kingpinGeo, kingpinMat);
      kingpin.position.set(0, -0.005, isFront ? -0.015 : 0.015);
      kingpin.rotateX(isFront ? -0.35 : 0.35);
      truckGroup.add(kingpin);

      // Bushings (Upper and Lower)
      const bushingGeo = new THREE.CylinderGeometry(0.014, 0.012, 0.01, 14);
      const upperBushing = new THREE.Mesh(bushingGeo, bushingMat);
      upperBushing.position.set(0, -0.002, isFront ? -0.015 : 0.015);
      truckGroup.add(upperBushing);

      const lowerBushing = new THREE.Mesh(bushingGeo, bushingMat);
      lowerBushing.position.set(0, -0.014, isFront ? -0.015 : 0.015);
      truckGroup.add(lowerBushing);

      // Hanger & Axle (swivels when carving!)
      const hangerGroup = new THREE.Group();
      hangerGroup.position.set(0, -0.012, 0);

      // Center hanger casting
      const hangerBodyGeo = new THREE.BoxGeometry(0.045, 0.024, 0.028);
      const hangerBody = new THREE.Mesh(hangerBodyGeo, truckMat);
      hangerBody.castShadow = true;
      hangerGroup.add(hangerBody);

      // Solid steel axle rod running through wheels
      const axleGeo = new THREE.CylinderGeometry(0.005, 0.005, this.TRACK_WIDTH + 0.03, 12);
      axleGeo.rotateZ(Math.PI / 2);
      const axle = new THREE.Mesh(axleGeo, truckMat);
      hangerGroup.add(axle);

      truckGroup.add(hangerGroup);
      this.group.add(truckGroup);

      if (isFront) this.frontTruckHanger = hangerGroup;
      else this.rearTruckHanger = hangerGroup;
    };

    const halfBase = this.WHEELBASE / 2;
    createTruck(halfBase, true);
    createTruck(-halfBase, false);
  }

  /**
   * 4 Urethane wheels (52mm 99A) with branded graphics and chrome bearings.
   */
  private buildWheels(): void {
    // Sidewall Graphic Texture
    const wheelCanvas = document.createElement('canvas');
    wheelCanvas.width = 256;
    wheelCanvas.height = 256;
    const wctx = wheelCanvas.getContext('2d');
    if (wctx) {
      wctx.fillStyle = '#f8fafc'; // White urethane
      wctx.fillRect(0, 0, 256, 256);

      // Ring graphic
      wctx.strokeStyle = '#ef4444';
      wctx.lineWidth = 14;
      wctx.beginPath();
      wctx.arc(128, 128, 95, 0, Math.PI * 2);
      wctx.stroke();

      wctx.fillStyle = '#0f172a';
      wctx.font = 'bold 22px "Google Sans", sans-serif';
      wctx.textAlign = 'center';
      wctx.fillText('THE BOARDR', 128, 80);
      wctx.fillText('CODY DAVIS 52MM', 128, 195);
    }
    const wheelTexture = new THREE.CanvasTexture(wheelCanvas);
    wheelTexture.colorSpace = THREE.SRGBColorSpace;

    const urethaneMat = new THREE.MeshStandardMaterial({
      color: 0xeeeeee,
      map: wheelTexture,
      roughness: 0.35,
      metalness: 0.05,
    });

    const bearingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, // Blue shielded Swiss bearings
      metalness: 0.9,
      roughness: 0.2,
    });

    // Wheel geometry (Cylinder with beveled edges)
    const wheelWidth = 0.032;
    const wheelGeo = new THREE.CylinderGeometry(this.WHEEL_RADIUS, this.WHEEL_RADIUS, wheelWidth, 24);
    wheelGeo.rotateZ(Math.PI / 2);

    const bearingGeo = new THREE.CylinderGeometry(0.012, 0.012, wheelWidth + 0.002, 16);
    bearingGeo.rotateZ(Math.PI / 2);

    const halfTrack = this.TRACK_WIDTH / 2;
    const halfBase = this.WHEELBASE / 2;

    const wheelPositions = [
      [halfTrack, halfBase],   // Front-Left
      [-halfTrack, halfBase],  // Front-Right
      [halfTrack, -halfBase],  // Rear-Left
      [-halfTrack, -halfBase], // Rear-Right
    ];

    for (let i = 0; i < 4; i++) {
      const [wx, wz] = wheelPositions[i];
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, this.WHEEL_RADIUS, wz);

      const wheelMesh = new THREE.Mesh(wheelGeo, urethaneMat);
      wheelMesh.castShadow = true;
      wheelGroup.add(wheelMesh);

      const bearingMesh = new THREE.Mesh(bearingGeo, bearingMat);
      wheelGroup.add(bearingMesh);

      this.group.add(wheelGroup);
      this.wheelMeshes.push(wheelMesh);
    }
  }

  /**
   * Cody Davis skater shoes (Regular stance: Left foot forward at 45°, Right foot on kicktail).
   */
  private buildRiderShoes(): void {
    this.riderGroup = new THREE.Group();
    this.riderGroup.name = 'CodyDavisSkaterShoes';

    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Suede skate shoe
      roughness: 0.8,
    });
    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xd97706, // Gum rubber vulcanized waffle sole
      roughness: 0.9,
    });
    const laceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
    });

    const createShoe = (isFront: boolean) => {
      const shoe = new THREE.Group();

      // Sole
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.22), soleMat);
      sole.position.y = 0.01;
      shoe.add(sole);

      // Upper body
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.05, 0.21), shoeMat);
      upper.position.set(0, 0.04, 0);
      upper.castShadow = true;
      shoe.add(upper);

      // Toe cap
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.05, 12), shoeMat);
      toe.position.set(0, 0.038, 0.08);
      shoe.add(toe);

      // Laces
      const laces = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.005, 0.09), laceMat);
      laces.position.set(0, 0.066, 0.01);
      shoe.add(laces);

      return shoe;
    };

    const deckY = this.WHEEL_RADIUS + 0.024 + this.THICKNESS;

    // Front Left Shoe (angled ~35 degrees across the deck near front bolts)
    this.leftShoe = createShoe(true);
    this.leftShoe.position.set(0.01, deckY, this.WHEELBASE / 2 - 0.06);
    this.leftShoe.rotation.y = -Math.PI / 4;
    this.riderGroup.add(this.leftShoe);

    // Rear Right Shoe (on the kicktail, angled ~75 degrees across)
    this.rightShoe = createShoe(false);
    this.rightShoe.position.set(0.0, deckY + 0.008, -this.WHEELBASE / 2 - 0.08);
    this.rightShoe.rotation.y = -Math.PI / 2.2;
    this.rightShoe.rotation.x = -0.15; // Raised slightly on kicktail
    this.riderGroup.add(this.rightShoe);

    this.group.add(this.riderGroup);
  }

  /**
   * Synchronizes visual transform, wheel spins, carving lean, and foot flicking with physics state.
   */
  public update(state: PhysicsState): void {
    // 1. Position & Quaternion sync
    this.group.position.copy(state.position);
    this.group.quaternion.copy(state.quaternion);

    // 2. Wheel rolling animation
    for (let i = 0; i < 4; i++) {
      if (this.wheelMeshes[i]) {
        this.wheelMeshes[i].rotation.x = state.wheelRotations[i];
      }
    }

    // 3. Truck Carving (tilt hangers based on turning)
    const turnAmount = state.angularVelocity.y;
    if (this.frontTruckHanger && this.rearTruckHanger) {
      this.frontTruckHanger.rotation.y = -turnAmount * 0.15;
      this.rearTruckHanger.rotation.y = turnAmount * 0.15;
    }

    // 4. Rider shoe trick animations (feet flick when flipping in air!)
    if (this.showRiderFeet) {
      this.riderGroup.visible = true;
      if (state.isInAir) {
        // Front foot flicks outward on flips
        const flick = Math.sin(state.airTime * 14.0) * 0.06;
        this.leftShoe.position.x = 0.01 + Math.max(0, flick);
        this.leftShoe.position.y = this.WHEEL_RADIUS + 0.04 + Math.abs(flick) * 0.8;
      } else {
        this.leftShoe.position.x = 0.01;
        this.leftShoe.position.y = this.WHEEL_RADIUS + 0.024 + this.THICKNESS;
      }
    } else {
      this.riderGroup.visible = false;
    }
  }

  public toggleRiderFeet(): boolean {
    this.showRiderFeet = !this.showRiderFeet;
    this.riderGroup.visible = this.showRiderFeet;
    return this.showRiderFeet;
  }
}
