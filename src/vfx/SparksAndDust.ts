import * as THREE from 'three';

interface Particle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  color: THREE.Color;
  size: number;
  life: number;
  maxLife: number;
}

export class SparksAndDust {
  public group: THREE.Group;

  // Sparks (Points system)
  private maxSparks = 200;
  private sparkPositions: Float32Array;
  private sparkColors: Float32Array;
  private sparkSizes: Float32Array;
  private sparkGeometry: THREE.BufferGeometry;
  private sparkPoints: THREE.Points;
  private sparks: Particle[] = [];

  // Dust Puffs
  private maxDust = 80;
  private dustPositions: Float32Array;
  private dustColors: Float32Array;
  private dustSizes: Float32Array;
  private dustGeometry: THREE.BufferGeometry;
  private dustPoints: THREE.Points;
  private dustParticles: Particle[] = [];

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'SkateVFX';

    // 1. Sparks Setup
    this.sparkPositions = new Float32Array(this.maxSparks * 3);
    this.sparkColors = new Float32Array(this.maxSparks * 3);
    this.sparkSizes = new Float32Array(this.maxSparks);

    this.sparkGeometry = new THREE.BufferGeometry();
    this.sparkGeometry.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkGeometry.setAttribute('color', new THREE.BufferAttribute(this.sparkColors, 3));
    this.sparkGeometry.setAttribute('size', new THREE.BufferAttribute(this.sparkSizes, 1));

    const sparkMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.sparkPoints = new THREE.Points(this.sparkGeometry, sparkMat);
    this.group.add(this.sparkPoints);

    // 2. Dust Setup
    this.dustPositions = new Float32Array(this.maxDust * 3);
    this.dustColors = new Float32Array(this.maxDust * 3);
    this.dustSizes = new Float32Array(this.maxDust);

    this.dustGeometry = new THREE.BufferGeometry();
    this.dustGeometry.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    this.dustGeometry.setAttribute('color', new THREE.BufferAttribute(this.dustColors, 3));
    this.dustGeometry.setAttribute('size', new THREE.BufferAttribute(this.dustSizes, 1));

    const dustMat = new THREE.PointsMaterial({
      size: 0.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(this.dustGeometry, dustMat);
    this.group.add(this.dustPoints);
  }

  /**
   * Emits metallic grind sparks showering from the truck/rail contact point!
   */
  public emitGrindSparks(contactPoint: THREE.Vector3, boardVelocity: THREE.Vector3, count = 4): void {
    const sparkColorPalette = [
      new THREE.Color(1.0, 0.95, 0.7), // Intense white-gold
      new THREE.Color(1.0, 0.65, 0.1), // Bright orange
      new THREE.Color(1.0, 0.35, 0.05), // Fiery red
    ];

    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= this.maxSparks) {
        this.sparks.shift();
      }

      // Shower sparks backwards from grind direction with random spray
      const vel = new THREE.Vector3(
        -boardVelocity.x * 0.45 + (Math.random() - 0.5) * 1.5,
        Math.random() * 1.6 + 0.4,
        -boardVelocity.z * 0.45 + (Math.random() - 0.5) * 1.5
      );

      const color = sparkColorPalette[Math.floor(Math.random() * sparkColorPalette.length)];
      this.sparks.push({
        position: contactPoint.clone().add(new THREE.Vector3(
          (Math.random() - 0.5) * 0.06,
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.06
        )),
        velocity: vel,
        color: color.clone(),
        size: 0.04 + Math.random() * 0.03,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.25,
      });
    }
  }

  /**
   * Emits concrete dust puff on hard landing or pop.
   */
  public emitLandingDust(position: THREE.Vector3, count = 12): void {
    for (let i = 0; i < count; i++) {
      if (this.dustParticles.length >= this.maxDust) {
        this.dustParticles.shift();
      }

      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 1.2 + 0.3;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        Math.random() * 0.35 + 0.1,
        Math.sin(angle) * speed
      );

      this.dustParticles.push({
        position: position.clone().add(new THREE.Vector3(
          (Math.random() - 0.5) * 0.15,
          0.02,
          (Math.random() - 0.5) * 0.15
        )),
        velocity: vel,
        color: new THREE.Color(0.85, 0.82, 0.78),
        size: 0.08 + Math.random() * 0.08,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.3,
      });
    }
  }

  public update(dt: number): void {
    // 1. Update Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const spark = this.sparks[i];
      spark.life += dt;
      if (spark.life >= spark.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }

      // Physics: gravity and bounce off ground
      spark.velocity.y -= 9.82 * dt;
      spark.position.addScaledVector(spark.velocity, dt);

      if (spark.position.y < 0.01) {
        spark.position.y = 0.01;
        spark.velocity.y *= -0.4;
        spark.velocity.x *= 0.7;
        spark.velocity.z *= 0.7;
      }
    }

    // Write spark buffer
    const sparkPosAttr = this.sparkGeometry.attributes.position as THREE.BufferAttribute;
    const sparkColAttr = this.sparkGeometry.attributes.color as THREE.BufferAttribute;
    const sparkSizeAttr = this.sparkGeometry.attributes.size as THREE.BufferAttribute;

    for (let i = 0; i < this.maxSparks; i++) {
      if (i < this.sparks.length) {
        const s = this.sparks[i];
        const progress = s.life / s.maxLife;
        this.sparkPositions[i * 3] = s.position.x;
        this.sparkPositions[i * 3 + 1] = s.position.y;
        this.sparkPositions[i * 3 + 2] = s.position.z;

        // Fade brightness as spark cools
        const fade = 1.0 - progress;
        this.sparkColors[i * 3] = s.color.r * fade;
        this.sparkColors[i * 3 + 1] = s.color.g * fade;
        this.sparkColors[i * 3 + 2] = s.color.b * fade;

        this.sparkSizes[i] = s.size * fade;
      } else {
        this.sparkPositions[i * 3 + 1] = -999;
        this.sparkSizes[i] = 0;
      }
    }
    sparkPosAttr.needsUpdate = true;
    sparkColAttr.needsUpdate = true;
    sparkSizeAttr.needsUpdate = true;

    // 2. Update Dust
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const dust = this.dustParticles[i];
      dust.life += dt;
      if (dust.life >= dust.maxLife) {
        this.dustParticles.splice(i, 1);
        continue;
      }

      dust.position.addScaledVector(dust.velocity, dt);
      dust.velocity.multiplyScalar(0.92); // Drag
      dust.size += dt * 0.15; // Expansion
    }

    // Write dust buffer
    const dustPosAttr = this.dustGeometry.attributes.position as THREE.BufferAttribute;
    const dustColAttr = this.dustGeometry.attributes.color as THREE.BufferAttribute;
    const dustSizeAttr = this.dustGeometry.attributes.size as THREE.BufferAttribute;

    for (let i = 0; i < this.maxDust; i++) {
      if (i < this.dustParticles.length) {
        const d = this.dustParticles[i];
        const fade = 1.0 - d.life / d.maxLife;
        this.dustPositions[i * 3] = d.position.x;
        this.dustPositions[i * 3 + 1] = d.position.y;
        this.dustPositions[i * 3 + 2] = d.position.z;

        this.dustColors[i * 3] = d.color.r * fade;
        this.dustColors[i * 3 + 1] = d.color.g * fade;
        this.dustColors[i * 3 + 2] = d.color.b * fade;

        this.dustSizes[i] = d.size;
      } else {
        this.dustPositions[i * 3 + 1] = -999;
        this.dustSizes[i] = 0;
      }
    }
    dustPosAttr.needsUpdate = true;
    dustColAttr.needsUpdate = true;
    dustSizeAttr.needsUpdate = true;
  }
}
