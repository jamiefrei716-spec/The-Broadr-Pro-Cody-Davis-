import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { SkatePhysicsEngine, GrindRail } from '../physics/SkatePhysicsEngine.ts';

export class SkateParkBuilder {
  public parkGroup: THREE.Group;
  private physicsEngine: SkatePhysicsEngine;

  // Materials (PBR)
  private concreteMaterial: THREE.MeshStandardMaterial;
  private darkConcreteMaterial: THREE.MeshStandardMaterial;
  private railSteelMaterial: THREE.MeshStandardMaterial;
  private railRedMaterial: THREE.MeshStandardMaterial;
  private railYellowMaterial: THREE.MeshStandardMaterial;
  private copingChromeMaterial: THREE.MeshStandardMaterial;
  private bannerMaterial: THREE.MeshStandardMaterial;
  private woodDeckMaterial: THREE.MeshStandardMaterial;

  constructor(physicsEngine: SkatePhysicsEngine) {
    this.physicsEngine = physicsEngine;
    this.parkGroup = new THREE.Group();
    this.parkGroup.name = 'TheBoardrSkatePark';

    // 1. Procedural Textures & Materials
    this.concreteMaterial = new THREE.MeshStandardMaterial({
      color: 0x9e9b94,
      roughness: 0.65,
      metalness: 0.05,
    });

    this.darkConcreteMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a4845,
      roughness: 0.75,
      metalness: 0.02,
    });

    this.railSteelMaterial = new THREE.MeshStandardMaterial({
      color: 0xbbbbbb,
      roughness: 0.22,
      metalness: 0.88,
    });

    this.railRedMaterial = new THREE.MeshStandardMaterial({
      color: 0xcc2929,
      roughness: 0.35,
      metalness: 0.45,
    });

    this.railYellowMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5a623,
      roughness: 0.4,
      metalness: 0.3,
    });

    this.copingChromeMaterial = new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      roughness: 0.15,
      metalness: 0.95,
    });

    this.woodDeckMaterial = new THREE.MeshStandardMaterial({
      color: 0x8a6242,
      roughness: 0.8,
      metalness: 0.05,
    });

    // Generate Sponsor Banners texture
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 1024;
    bannerCanvas.height = 256;
    const ctx = bannerCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 1024, 256);

      // Gold / Red accents
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(0, 0, 1024, 18);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 238, 1024, 18);

      // Logo Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 74px "Google Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE BOARDR LIVE', 512, 110);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 36px "Google Sans", sans-serif';
      ctx.fillText('PRO SKATEPARK  ★  CODY DAVIS PRO SERIES', 512, 175);
    }
    const bannerTexture = new THREE.CanvasTexture(bannerCanvas);
    bannerTexture.colorSpace = THREE.SRGBColorSpace;
    this.bannerMaterial = new THREE.MeshStandardMaterial({
      map: bannerTexture,
      roughness: 0.4,
      metalness: 0.1,
    });

    this.buildPark();
  }

  private buildPark(): void {
    this.buildGround();
    this.buildQuarterPipes();
    this.buildFunbox();
    this.buildStairSetWithRailsAndHubba();
    this.buildStreetRails();
    this.buildManualPad();
    this.buildDecorationsAndLighting();
  }

  /**
   * Main park concrete ground floor and boundary markings.
   */
  private buildGround(): void {
    // Large ground plane (36m x 36m)
    const floorGeo = new THREE.PlaneGeometry(36, 36, 36, 36);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, this.concreteMaterial);
    floorMesh.receiveShadow = true;
    this.parkGroup.add(floorMesh);

    // Physics floor body in Cannon
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      material: this.physicsEngine.materials.concrete,
    });
    groundBody.addShape(new CANNON.Plane());
    // Rotate Cannon plane to face +Y
    groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    this.physicsEngine.world.addBody(groundBody);

    // Park Boundary curbs
    const curbMat = this.darkConcreteMaterial;
    const curbSize = 34;
    const curbThickness = 0.4;
    const curbHeight = 0.35;

    const createCurb = (x: number, z: number, w: number, d: number) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(w, curbHeight, d), curbMat);
      curb.position.set(x, curbHeight / 2, z);
      curb.receiveShadow = true;
      curb.castShadow = true;
      this.parkGroup.add(curb);

      const body = new CANNON.Body({ type: CANNON.Body.STATIC });
      body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, curbHeight / 2, d / 2)));
      body.position.set(x, curbHeight / 2, z);
      this.physicsEngine.world.addBody(body);
    };

    createCurb(0, -curbSize / 2, curbSize, curbThickness);
    createCurb(0, curbSize / 2, curbSize, curbThickness);
    createCurb(-curbSize / 2, 0, curbThickness, curbSize);
    createCurb(curbSize / 2, 0, curbThickness, curbSize);
  }

  /**
   * Two opposing Quarterpipes with stainless steel coping along the top lips!
   */
  private buildQuarterPipes(): void {
    const qpWidth = 9.0;
    const qpHeight = 2.2;
    const qpDepth = 4.0;

    // North Quarterpipe (z = -10.0)
    this.createQuarterpipeMeshAndPhysics(0, -10.0, qpWidth, qpHeight, qpDepth, 0, 'North QP Coping');

    // South Quarterpipe (z = 10.0)
    this.createQuarterpipeMeshAndPhysics(0, 10.0, qpWidth, qpHeight, qpDepth, Math.PI, 'South QP Coping');
  }

  private createQuarterpipeMeshAndPhysics(
    x: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    rotationY: number,
    copingName: string
  ): void {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotationY;

    // Transition curve geometry using Extrude
    const shape = new THREE.Shape();
    shape.moveTo(-depth / 2, 0);
    // Smooth transition curve to top deck
    shape.quadraticCurveTo(0, 0.1, depth / 2, height);
    // Top deck
    shape.lineTo(depth / 2 + 1.6, height);
    // Back wall
    shape.lineTo(depth / 2 + 1.6, 0);
    shape.closePath();

    const extrudeSettings = {
      steps: 1,
      depth: width,
      bevelEnabled: false,
    };
    const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    // Center extrusion along X
    geom.translate(0, 0, -width / 2);
    // Rotate to face correct axis
    geom.rotateY(Math.PI / 2);

    const rampMesh = new THREE.Mesh(geom, this.concreteMaterial);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    group.add(rampMesh);

    // 3D Coping Pipe along top lip!
    const copingRadius = 0.045; // 2" pipe
    const copingGeo = new THREE.CylinderGeometry(copingRadius, copingRadius, width, 16);
    copingGeo.rotateZ(Math.PI / 2);
    const copingMesh = new THREE.Mesh(copingGeo, this.copingChromeMaterial);
    copingMesh.position.set(0, height + copingRadius * 0.5, depth / 2 - 0.02);
    copingMesh.castShadow = true;
    group.add(copingMesh);

    // Top Platform safety railing
    this.createRailing(group, 0, height, depth / 2 + 1.55, width);

    this.parkGroup.add(group);

    // Register Coping as a Grind Rail for technical grinds!
    // World space start & end vectors
    const halfW = width / 2;
    const localStart = new THREE.Vector3(-halfW, height + copingRadius, depth / 2 - 0.02);
    const localEnd = new THREE.Vector3(halfW, height + copingRadius, depth / 2 - 0.02);
    localStart.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY).add(new THREE.Vector3(x, 0, z));
    localEnd.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY).add(new THREE.Vector3(x, 0, z));

    const copingRail: GrindRail = {
      id: `coping_${copingName}`,
      start: localStart,
      end: localEnd,
      radius: copingRadius,
      isCoping: true,
      name: copingName,
    };
    this.physicsEngine.registerGrindRail(copingRail);

    // Physics static box for top deck
    const deckBody = new CANNON.Body({ type: CANNON.Body.STATIC });
    deckBody.addShape(new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, 0.8)));
    const deckWorldPos = new THREE.Vector3(0, height / 2, depth / 2 + 0.8)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));
    deckBody.position.set(deckWorldPos.x, deckWorldPos.y, deckWorldPos.z);
    deckBody.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), rotationY);
    this.physicsEngine.world.addBody(deckBody);
  }

  private createRailing(parent: THREE.Group, x: number, y: number, z: number, length: number): void {
    const railMat = this.railSteelMaterial;
    const railHeight = 0.95;
    const postGeo = new THREE.CylinderGeometry(0.02, 0.02, railHeight, 8);
    const topBarGeo = new THREE.CylinderGeometry(0.025, 0.025, length, 8);
    topBarGeo.rotateZ(Math.PI / 2);

    const railGroup = new THREE.Group();
    railGroup.position.set(x, y, z);

    const topBar = new THREE.Mesh(topBarGeo, railMat);
    topBar.position.y = railHeight;
    railGroup.add(topBar);

    // 5 vertical posts
    for (let i = -2; i <= 2; i++) {
      const post = new THREE.Mesh(postGeo, railMat);
      post.position.set((i * length) / 5, railHeight / 2, 0);
      railGroup.add(post);
    }
    parent.add(railGroup);
  }

  /**
   * Central Street Funbox with launch banks, flat tabletop, and down rails.
   */
  private buildFunbox(): void {
    const fbWidth = 3.8;
    const fbTableLength = 4.2;
    const fbHeight = 0.65;
    const fbBankLength = 2.0;

    const funboxGroup = new THREE.Group();
    funboxGroup.position.set(0, 0, 1.0);

    // 1. Central Flat Table
    const tableMesh = new THREE.Mesh(
      new THREE.BoxGeometry(fbWidth, fbHeight, fbTableLength),
      this.concreteMaterial
    );
    tableMesh.position.set(0, fbHeight / 2, 0);
    tableMesh.receiveShadow = true;
    tableMesh.castShadow = true;
    funboxGroup.add(tableMesh);

    // Cannon body for tabletop
    const tableBody = new CANNON.Body({ type: CANNON.Body.STATIC });
    tableBody.addShape(new CANNON.Box(new CANNON.Vec3(fbWidth / 2, fbHeight / 2, fbTableLength / 2)));
    tableBody.position.set(0, fbHeight / 2, 1.0);
    this.physicsEngine.world.addBody(tableBody);

    // 2. Launch Banks (Front & Rear ramps)
    const createBank = (zOffset: number, angle: number) => {
      const bankGeo = new THREE.BoxGeometry(fbWidth, 0.12, fbBankLength * 1.05);
      const bankMesh = new THREE.Mesh(bankGeo, this.concreteMaterial);
      bankMesh.position.set(0, fbHeight / 2 - 0.02, zOffset);
      bankMesh.rotation.x = angle;
      bankMesh.receiveShadow = true;
      bankMesh.castShadow = true;
      funboxGroup.add(bankMesh);

      const bankBody = new CANNON.Body({ type: CANNON.Body.STATIC });
      bankBody.addShape(new CANNON.Box(new CANNON.Vec3(fbWidth / 2, 0.06, (fbBankLength * 1.05) / 2)));
      bankBody.position.set(0, fbHeight / 2 - 0.02, 1.0 + zOffset);
      bankBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), angle);
      this.physicsEngine.world.addBody(bankBody);
    };

    const bankAngle = Math.atan2(fbHeight, fbBankLength);
    createBank(fbTableLength / 2 + fbBankLength / 2 - 0.1, -bankAngle);
    createBank(-fbTableLength / 2 - fbBankLength / 2 + 0.1, bankAngle);

    // 3. Central Down Rail on the Funbox (Round Red Pro Rail)
    this.createFunboxRail(funboxGroup, 0, fbHeight, fbTableLength, fbBankLength);

    this.parkGroup.add(funboxGroup);
  }

  private createFunboxRail(
    parent: THREE.Group,
    x: number,
    tableHeight: number,
    tableLength: number,
    bankLength: number
  ): void {
    const railRadius = 0.032;
    const railMat = this.railRedMaterial;
    const railGroup = new THREE.Group();
    railGroup.position.set(x, 0, 0);

    const railHeightAboveTable = 0.38;
    const totalTopY = tableHeight + railHeightAboveTable;

    // Flat center rail segment
    const flatLength = tableLength;
    const flatRailGeo = new THREE.CylinderGeometry(railRadius, railRadius, flatLength, 16);
    flatRailGeo.rotateX(Math.PI / 2);
    const flatRailMesh = new THREE.Mesh(flatRailGeo, railMat);
    flatRailMesh.position.set(0, totalTopY, 0);
    flatRailMesh.castShadow = true;
    railGroup.add(flatRailMesh);

    // Down rail section (angled down the bank ramp)
    const downLength = Math.hypot(bankLength, tableHeight) + 0.4;
    const downAngle = Math.atan2(tableHeight, bankLength);
    const downRailGeo = new THREE.CylinderGeometry(railRadius, railRadius, downLength, 16);
    downRailGeo.rotateX(Math.PI / 2);

    const downRailMesh = new THREE.Mesh(downRailGeo, railMat);
    downRailMesh.position.set(0, totalTopY - tableHeight / 2, tableLength / 2 + bankLength / 2);
    downRailMesh.rotation.x = downAngle;
    downRailMesh.castShadow = true;
    railGroup.add(downRailMesh);

    // Heavy-duty support posts with base plates
    const postGeo = new THREE.CylinderGeometry(0.028, 0.028, railHeightAboveTable, 12);
    const plateGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.02, 12);

    const createPost = (postZ: number, postY: number, h: number) => {
      const postMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, h, 12), this.railSteelMaterial);
      postMesh.position.set(0, postY - h / 2, postZ);
      postMesh.castShadow = true;
      railGroup.add(postMesh);

      const plate = new THREE.Mesh(plateGeo, this.railSteelMaterial);
      plate.position.set(0, postY - h + 0.01, postZ);
      railGroup.add(plate);
    };

    createPost(-tableLength / 2 + 0.3, totalTopY, railHeightAboveTable);
    createPost(0, totalTopY, railHeightAboveTable);
    createPost(tableLength / 2, totalTopY, railHeightAboveTable);
    createPost(tableLength / 2 + bankLength, 0.38, 0.38);

    parent.add(railGroup);

    // Register Grind Rails in physics engine:
    // 1. Funbox Flat Rail
    this.physicsEngine.registerGrindRail({
      id: 'funbox_flat_rail',
      start: new THREE.Vector3(x, totalTopY, 1.0 - tableLength / 2),
      end: new THREE.Vector3(x, totalTopY, 1.0 + tableLength / 2),
      radius: railRadius,
      isCoping: false,
      name: 'Funbox A-Frame Flat Rail',
    });

    // 2. Funbox Down Rail
    this.physicsEngine.registerGrindRail({
      id: 'funbox_down_rail',
      start: new THREE.Vector3(x, totalTopY, 1.0 + tableLength / 2),
      end: new THREE.Vector3(x, 0.38, 1.0 + tableLength / 2 + bankLength + 0.3),
      radius: railRadius,
      isCoping: false,
      name: 'Funbox Down Rail',
    });
  }

  /**
   * 4-Stair Set with center square/round Handrail & Marble Hubba Ledges.
   */
  private buildStairSetWithRailsAndHubba(): void {
    const stairsGroup = new THREE.Group();
    stairsGroup.position.set(-6.5, 0, 0);

    const numSteps = 4;
    const stepHeight = 0.18;
    const stepDepth = 0.42;
    const stairWidth = 3.6;
    const topPlatformDepth = 2.4;

    const totalHeight = numSteps * stepHeight;

    // Top Platform
    const topPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(stairWidth, totalHeight, topPlatformDepth),
      this.concreteMaterial
    );
    topPlatform.position.set(0, totalHeight / 2, -topPlatformDepth / 2);
    topPlatform.receiveShadow = true;
    topPlatform.castShadow = true;
    stairsGroup.add(topPlatform);

    // Cannon body for top platform
    const topBody = new CANNON.Body({ type: CANNON.Body.STATIC });
    topBody.addShape(new CANNON.Box(new CANNON.Vec3(stairWidth / 2, totalHeight / 2, topPlatformDepth / 2)));
    topBody.position.set(-6.5, totalHeight / 2, -topPlatformDepth / 2);
    this.physicsEngine.world.addBody(topBody);

    // Steps
    for (let i = 0; i < numSteps; i++) {
      const stepH = (numSteps - i) * stepHeight;
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(stairWidth, stepH, stepDepth),
        this.darkConcreteMaterial
      );
      stepMesh.position.set(0, stepH / 2, i * stepDepth + stepDepth / 2);
      stepMesh.receiveShadow = true;
      stepMesh.castShadow = true;
      stairsGroup.add(stepMesh);
    }

    // 3D Stair Handrail (Down Rail) in the center of the stairs!
    const railRadius = 0.03;
    const railMat = this.railYellowMaterial;
    const handrailHeight = 0.42;
    const railStartX = -6.5;
    const railStartY = totalHeight + handrailHeight;
    const railStartZ = -0.3;
    const railEndY = handrailHeight;
    const railEndZ = numSteps * stepDepth + 0.4;

    const handrailLength = Math.hypot(railEndY - railStartY, railEndZ - railStartZ);
    const handrailAngle = Math.atan2(railStartY - railEndY, railEndZ - railStartZ);

    const handrailGeo = new THREE.CylinderGeometry(railRadius, railRadius, handrailLength, 16);
    handrailGeo.rotateX(Math.PI / 2);
    const handrailMesh = new THREE.Mesh(handrailGeo, railMat);
    handrailMesh.position.set(0, (railStartY + railEndY) / 2, (railStartZ + railEndZ) / 2);
    handrailMesh.rotation.x = -handrailAngle;
    handrailMesh.castShadow = true;
    stairsGroup.add(handrailMesh);

    // Handrail support posts
    const createHandrailPost = (postZ: number, groundY: number, railTargetY: number) => {
      const h = railTargetY - groundY;
      const postMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, h, 12),
        this.railSteelMaterial
      );
      postMesh.position.set(0, groundY + h / 2, postZ);
      postMesh.castShadow = true;
      stairsGroup.add(postMesh);
    };

    createHandrailPost(railStartZ + 0.1, totalHeight, railStartY - 0.02);
    createHandrailPost((railStartZ + railEndZ) / 2, (totalHeight / 2), (railStartY + railEndY) / 2);
    createHandrailPost(railEndZ - 0.1, 0, railEndY);

    // Hubba Ledges (Flanking both sides of the stairs)
    const hubbaWidth = 0.55;
    const hubbaLength = numSteps * stepDepth + topPlatformDepth * 0.6;
    const hubbaHeight = totalHeight + 0.22;

    const createHubba = (sideX: number, hubbaId: string) => {
      const hubbaGroup = new THREE.Group();
      hubbaGroup.position.set(sideX, 0, 0);

      // Angled concrete slope
      const hubbaAngle = Math.atan2(hubbaHeight - 0.35, numSteps * stepDepth);
      const hubbaBox = new THREE.Mesh(
        new THREE.BoxGeometry(hubbaWidth, 0.2, hubbaLength * 0.9),
        this.concreteMaterial
      );
      hubbaBox.position.set(0, hubbaHeight / 2 + 0.1, 0.6);
      hubbaBox.rotation.x = -hubbaAngle;
      hubbaBox.castShadow = true;
      hubbaGroup.add(hubbaBox);

      // Steel angle coping on the outer edge
      const copingGeo = new THREE.BoxGeometry(0.06, 0.06, hubbaLength * 0.9);
      const copingMesh = new THREE.Mesh(copingGeo, this.copingChromeMaterial);
      copingMesh.position.set((hubbaWidth / 2 - 0.03) * (sideX > 0 ? 1 : -1), hubbaHeight / 2 + 0.2, 0.6);
      copingMesh.rotation.x = -hubbaAngle;
      copingMesh.castShadow = true;
      hubbaGroup.add(copingMesh);

      stairsGroup.add(hubbaGroup);

      // Register Hubba Coping as a Grind Rail
      const startPos = new THREE.Vector3(
        railStartX + sideX + (hubbaWidth / 2 - 0.03) * (sideX > 0 ? 1 : -1),
        hubbaHeight + 0.05,
        railStartZ - 0.2
      );
      const endPos = new THREE.Vector3(
        railStartX + sideX + (hubbaWidth / 2 - 0.03) * (sideX > 0 ? 1 : -1),
        0.35,
        railEndZ + 0.2
      );
      this.physicsEngine.registerGrindRail({
        id: `hubba_${hubbaId}`,
        start: startPos,
        end: endPos,
        radius: 0.04,
        isCoping: true,
        name: `${hubbaId} Hubba Ledge`,
      });
    };

    createHubba(-stairWidth / 2 - hubbaWidth / 2, 'Left');
    createHubba(stairWidth / 2 + hubbaWidth / 2, 'Right');

    this.parkGroup.add(stairsGroup);

    // Register Stair Handrail in physics engine
    this.physicsEngine.registerGrindRail({
      id: 'stair_handrail',
      start: new THREE.Vector3(railStartX, railStartY, railStartZ),
      end: new THREE.Vector3(railStartX, railEndY, railEndZ),
      radius: railRadius,
      isCoping: false,
      name: 'Stair Down Handrail',
    });
  }

  /**
   * Street Flat Bar grind rails in the open plaza.
   */
  private buildStreetRails(): void {
    // 1. Long Street Flat Bar (Round steel rail, 5 meters long, height 0.38m)
    this.createStandAloneFlatRail(
      new THREE.Vector3(4.5, 0.38, -6.0),
      new THREE.Vector3(4.5, 0.38, -1.0),
      0.032,
      this.railRedMaterial,
      'Plaza Red Flat Bar'
    );

    // 2. Kinked / Angled Low Rail (East side)
    this.createStandAloneFlatRail(
      new THREE.Vector3(-4.5, 0.35, 5.0),
      new THREE.Vector3(-4.5, 0.35, 9.5),
      0.028,
      this.railSteelMaterial,
      'West Street Flat Rail'
    );
  }

  private createStandAloneFlatRail(
    start: THREE.Vector3,
    end: THREE.Vector3,
    radius: number,
    material: THREE.MeshStandardMaterial,
    name: string
  ): void {
    const railVec = new THREE.Vector3().subVectors(end, start);
    const length = railVec.length();
    const midPoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    const railGeo = new THREE.CylinderGeometry(radius, radius, length, 16);
    railGeo.rotateX(Math.PI / 2);
    const railMesh = new THREE.Mesh(railGeo, material);
    railMesh.position.copy(midPoint);
    railMesh.castShadow = true;
    this.parkGroup.add(railMesh);

    // Support Legs (3 legs)
    const legGeo = new THREE.CylinderGeometry(0.024, 0.024, start.y, 12);
    const basePlateGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12);

    for (let t = 0; t <= 1.0; t += 0.5) {
      const legPos = new THREE.Vector3().lerpVectors(start, end, t);
      const legMesh = new THREE.Mesh(legGeo, this.railSteelMaterial);
      legMesh.position.set(legPos.x, start.y / 2, legPos.z);
      legMesh.castShadow = true;
      this.parkGroup.add(legMesh);

      const plateMesh = new THREE.Mesh(basePlateGeo, this.railSteelMaterial);
      plateMesh.position.set(legPos.x, 0.01, legPos.z);
      this.parkGroup.add(plateMesh);
    }

    // Register in physics engine
    this.physicsEngine.registerGrindRail({
      id: `flat_rail_${name.replace(/\s+/g, '_')}`,
      start: start.clone(),
      end: end.clone(),
      radius,
      isCoping: false,
      name,
    });
  }

  /**
   * Street Manny Pad with coping curb edge.
   */
  private buildManualPad(): void {
    const mannyGroup = new THREE.Group();
    mannyGroup.position.set(4.4, 0, 2.0);

    const padWidth = 2.4;
    const padHeight = 0.28;
    const padLength = 4.0;

    const padMesh = new THREE.Mesh(
      new THREE.BoxGeometry(padWidth, padHeight, padLength),
      this.darkConcreteMaterial
    );
    padMesh.position.set(0, padHeight / 2, 0);
    padMesh.receiveShadow = true;
    padMesh.castShadow = true;
    mannyGroup.add(padMesh);

    // Yellow painted steel angle coping on outer long edges
    const angleGeo = new THREE.BoxGeometry(0.05, 0.05, padLength);
    const leftCoping = new THREE.Mesh(angleGeo, this.copingChromeMaterial);
    leftCoping.position.set(-padWidth / 2 + 0.025, padHeight, 0);
    mannyGroup.add(leftCoping);

    const rightCoping = new THREE.Mesh(angleGeo, this.copingChromeMaterial);
    rightCoping.position.set(padWidth / 2 - 0.025, padHeight, 0);
    mannyGroup.add(rightCoping);

    this.parkGroup.add(mannyGroup);

    // Register Ledge Copings as grind rails
    this.physicsEngine.registerGrindRail({
      id: 'manny_left_ledge',
      start: new THREE.Vector3(4.4 - padWidth / 2, padHeight + 0.02, 2.0 - padLength / 2),
      end: new THREE.Vector3(4.4 - padWidth / 2, padHeight + 0.02, 2.0 + padLength / 2),
      radius: 0.03,
      isCoping: true,
      name: 'Manny Pad West Ledge',
    });

    this.physicsEngine.registerGrindRail({
      id: 'manny_right_ledge',
      start: new THREE.Vector3(4.4 + padWidth / 2, padHeight + 0.02, 2.0 - padLength / 2),
      end: new THREE.Vector3(4.4 + padWidth / 2, padHeight + 0.02, 2.0 + padLength / 2),
      radius: 0.03,
      isCoping: true,
      name: 'Manny Pad East Ledge',
    });
  }

  /**
   * Stadium flood lights, banners, bleachers, and palm trees.
   */
  private buildDecorationsAndLighting(): void {
    // 4 Corner Stadium Floodlight Towers
    const towerCoords = [
      [-16, -16],
      [16, -16],
      [-16, 16],
      [16, 16],
    ];

    for (const [tx, tz] of towerCoords) {
      this.createLightTower(tx, tz);
    }

    // Sponsor Banners along North & South back walls
    this.createBannerWall(0, 3.2, -15.5, 14, 2.2);
    this.createBannerWall(0, 3.2, 15.5, 14, 2.2, Math.PI);

    // Bleachers (West side)
    this.createBleachers(-15, 0, 0);

    // Decorative Palm Trees (outside park perimeter)
    this.createPalmTree(-18, -12);
    this.createPalmTree(-18, 12);
    this.createPalmTree(18, -12);
    this.createPalmTree(18, 12);
  }

  private createLightTower(x: number, z: number): void {
    const towerGroup = new THREE.Group();
    towerGroup.position.set(x, 0, z);

    // Steel truss column
    const poleMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 9.5, 8),
      this.railSteelMaterial
    );
    poleMesh.position.y = 9.5 / 2;
    poleMesh.castShadow = true;
    towerGroup.add(poleMesh);

    // Light head fixture rack
    const rackMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.8, 0.4),
      this.darkConcreteMaterial
    );
    rackMesh.position.y = 9.5;
    towerGroup.add(rackMesh);

    // 4 Spot lamps
    for (let i = -1.5; i <= 1.5; i += 1.0) {
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.12, 0.25, 12),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xfff4d6,
          emissiveIntensity: 0.8,
        })
      );
      lamp.position.set(i * 0.6, 9.5, 0.2);
      lamp.rotateX(Math.PI / 4);
      towerGroup.add(lamp);
    }

    this.parkGroup.add(towerGroup);
  }

  private createBannerWall(x: number, y: number, z: number, w: number, h: number, rotY = 0): void {
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.bannerMaterial);
    banner.position.set(x, y, z);
    banner.rotation.y = rotY;
    this.parkGroup.add(banner);
  }

  private createBleachers(x: number, y: number, z: number): void {
    const bleacherGroup = new THREE.Group();
    bleacherGroup.position.set(x, y, z);
    bleacherGroup.rotation.y = Math.PI / 2;

    const rows = 4;
    for (let r = 0; r < rows; r++) {
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(9.0, 0.08, 0.45),
        this.woodDeckMaterial
      );
      seat.position.set(0, (r + 1) * 0.45, r * 0.65);
      seat.castShadow = true;
      bleacherGroup.add(seat);

      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(9.0, 0.05, 0.4),
        this.darkConcreteMaterial
      );
      foot.position.set(0, (r + 1) * 0.45 - 0.22, r * 0.65 + 0.3);
      bleacherGroup.add(foot);
    }
    this.parkGroup.add(bleacherGroup);
  }

  private createPalmTree(x: number, z: number): void {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(x, 0, z);

    // Curved Trunk
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.2, 2.5, 0.1),
      new THREE.Vector3(0.6, 5.0, 0.3),
      new THREE.Vector3(1.0, 7.5, 0.4),
    ]);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 20, 0.22, 8, false);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
    });
    const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
    trunkMesh.castShadow = true;
    treeGroup.add(trunkMesh);

    // Palm Fronds
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x228b22,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const frondGeo = new THREE.PlaneGeometry(1.2, 3.2);
      frondGeo.translate(0, 1.6, 0);
      frondGeo.rotateX(Math.PI / 3);
      frondGeo.rotateY(angle);
      const frondMesh = new THREE.Mesh(frondGeo, frondMat);
      frondMesh.position.set(1.0, 7.5, 0.4);
      treeGroup.add(frondMesh);
    }

    this.parkGroup.add(treeGroup);
  }
}
