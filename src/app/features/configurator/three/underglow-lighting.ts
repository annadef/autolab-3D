import * as THREE from 'three';

import { CarConfiguration } from '../../../core/models/car-configuration';

export class UnderglowLighting {
  readonly group = new THREE.Group();

  private readonly lights: THREE.PointLight[] = [];

  private readonly strips: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[] = [];

  private readonly glowTexture: THREE.CanvasTexture;

  private readonly glowMaterial: THREE.MeshBasicMaterial;

  private readonly glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor() {
    this.group.name = 'UnderglowLighting';

    this.group.visible = false;

    // Soft glow texture

    this.glowTexture = this.createGlowTexture();

    // Ground glow material

    this.glowMaterial = new THREE.MeshBasicMaterial({
      color: '#168BFF',

      map: this.glowTexture,

      transparent: true,

      opacity: 0,

      depthWrite: false,

      blending: THREE.AdditiveBlending,

      toneMapped: false,

      polygonOffset: true,

      polygonOffsetFactor: -1,

      polygonOffsetUnits: -1,
    });

    // Ground glow

    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),

      this.glowMaterial,
    );

    this.glow.rotation.x = -Math.PI / 2;

    this.glow.position.y = 0.002;

    this.glow.renderOrder = 1;

    this.group.add(this.glow);

    // Create LED strips

    for (let i = 0; i < 2; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.015, 0.015),

        new THREE.MeshBasicMaterial({
          color: '#168BFF',

          toneMapped: false,
        }),
      );

      this.strips.push(strip);

      this.group.add(strip);
    }

    // Create point lights

    for (let i = 0; i < 4; i++) {
      const light = new THREE.PointLight(
        '#168BFF',

        0,

        1.5,

        2,
      );

      light.castShadow = false;

      this.lights.push(light);

      this.group.add(light);
    }
  }

  // ==================================================
  // GLOW TEXTURE
  // ==================================================

  private createGlowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');

    canvas.width = 256;

    canvas.height = 256;

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Unable to create underglow texture.');
    }

    const gradient = context.createRadialGradient(
      128,
      128,
      0,

      128,
      128,
      128,
    );

    gradient.addColorStop(0, 'rgba(255,255,255,1)');

    gradient.addColorStop(0.35, 'rgba(255,255,255,0.9)');

    gradient.addColorStop(0.65, 'rgba(255,255,255,0.45)');

    gradient.addColorStop(0.85, 'rgba(255,255,255,0.12)');

    gradient.addColorStop(1, 'rgba(255,255,255,0)');

    context.fillStyle = gradient;

    context.fillRect(0, 0, 256, 256);

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
  }

  // ==================================================
  // ADAPT TO VEHICLE DIMENSIONS
  // ==================================================

  fitToVehicle(vehicle: THREE.Object3D): void {
    vehicle.updateMatrixWorld(true);

    const boundingBox = new THREE.Box3().setFromObject(vehicle);

    const size = boundingBox.getSize(new THREE.Vector3());

    const center = boundingBox.getCenter(new THREE.Vector3());

    // Detect vehicle longitudinal axis

    const alongX = size.x >= size.z;

    const length = alongX ? size.x : size.z;

    const width = alongX ? size.z : size.x;

    // Position under vehicle

    this.group.position.set(
      center.x,

      boundingBox.min.y,

      center.z,
    );

    this.group.rotation.y = alongX ? 0 : Math.PI / 2;

    // Adapt ground glow dimensions

    this.glow.scale.set(
      length * 1.25,

      width * 1.9,

      1,
    );

    // LED strip positions

    const stripLength = length * 0.6;

    const sideOffset = width * 0.32;

    const stripHeight = 0.08;

    this.strips.forEach((strip, index) => {
      const side = index === 0 ? -1 : 1;

      strip.scale.set(stripLength, 1, 1);

      strip.position.set(
        0,

        stripHeight,

        side * sideOffset,
      );
    });

    // Four lights along the vehicle sides

    const lightPositions = [
      [-length * 0.23, -sideOffset],

      [length * 0.23, -sideOffset],

      [-length * 0.23, sideOffset],

      [length * 0.23, sideOffset],
    ];

    this.lights.forEach((light, index) => {
      const [x, z] = lightPositions[index];

      light.position.set(
        x,

        0.12,

        z,
      );

      light.distance = width * 1.2;
    });
  }

  // ==================================================
  // APPLY CONFIGURATION
  // ==================================================

  applyConfiguration(configuration: CarConfiguration): void {
    const intensity = configuration.lightingIntensity / 100;

    const enabled = configuration.lightingEnabled && intensity > 0;

    // Visibility

    this.group.visible = enabled;

    // Ground glow

    this.glowMaterial.color.set(configuration.lightingColor);

    this.glowMaterial.opacity = intensity * 0.85;

    // LED strips

    for (const strip of this.strips) {
      strip.material.color.set(configuration.lightingColor);
    }

    // Actual lighting

    for (const light of this.lights) {
      light.color.set(configuration.lightingColor);

      light.intensity = enabled ? intensity * 3 : 0;
    }
  }

  // ==================================================
  // HIDE DURING VEHICLE LOADING
  // ==================================================

  hide(): void {
    this.group.visible = false;

    for (const light of this.lights) {
      light.intensity = 0;
    }
  }

  // ==================================================
  // RESOURCE DISPOSAL
  // ==================================================

  dispose(): void {
    this.hide();

    this.group.removeFromParent();

    this.glow.geometry.dispose();

    this.glowMaterial.dispose();

    this.glowTexture.dispose();

    for (const strip of this.strips) {
      strip.geometry.dispose();

      strip.material.dispose();
    }

    for (const light of this.lights) {
      light.dispose();
    }

    this.group.clear();
  }
}
