import * as THREE from 'three';

import { CarConfiguration } from '../../../core/models/car-configuration';
import { Vehicle } from '../../../core/models/vehicle-model';

export class PaintMaterials {
  readonly materials = new Set<THREE.MeshStandardMaterial>();

  private readonly detachedTextures = new Set<THREE.Texture>();

  initialize(car: THREE.Group | null, vehicle: Vehicle): void {
    this.materials.clear();

    if (!car || vehicle.materials.paint.length === 0) return;

    car.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const materials = Array.isArray(object.material) ? object.material : [object.material];

      for (const material of materials) {
        if (!(material instanceof THREE.MeshStandardMaterial)) continue;

        const isPaintMaterial = vehicle.materials.paint.some(
          (name) => material.name === name || material.name.endsWith(name),
        );

        if (isPaintMaterial) {
          this.materials.add(material);
        }
      }
    });

    // Neutralize baked body color before decals are initialized.

    for (const material of this.materials) {
      if (material.map) {
        this.detachedTextures.add(material.map);
        material.map = null;
      }

      material.vertexColors = false;
      material.needsUpdate = true;
    }

    if (this.materials.size === 0) {
      console.warn(`No paint materials found for ${vehicle.name}`);
    }
  }

  applyConfiguration(configuration: CarConfiguration): void {
    for (const material of this.materials) {
      material.color.set(configuration.color);

      let clearcoat = 1;
      let clearcoatRoughness = 0.08;

      switch (configuration.finish) {
        case 'glossy':
          material.metalness = 0.05;
          material.roughness = 0.18;
          material.envMapIntensity = 0.8;
          break;

        case 'matte':
          material.metalness = 0;
          material.roughness = 0.85;
          material.envMapIntensity = 0.4;
          clearcoat = 0;
          clearcoatRoughness = 0.8;
          break;

        case 'metallic':
          material.metalness = 0.55;
          material.roughness = 0.28;
          material.envMapIntensity = 1.0;
          clearcoatRoughness = 0.12;
          break;
      }

      if (material instanceof THREE.MeshPhysicalMaterial) {
        const previousClearcoat = material.clearcoat;

        material.clearcoat = clearcoat;
        material.clearcoatRoughness = clearcoatRoughness;

        if (previousClearcoat > 0 !== material.clearcoat > 0) {
          material.needsUpdate = true;
        }
      }
    }
  }

  clearMaterials(): void {
    this.materials.clear();
  }

  collectDetachedTextures(textures: Set<THREE.Texture>): void {
    this.detachedTextures.forEach((texture) => textures.add(texture));
  }

  clearDetachedTextures(): void {
    this.detachedTextures.clear();
  }
}
