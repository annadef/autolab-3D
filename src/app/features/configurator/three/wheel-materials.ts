import * as THREE from 'three';

import { CarConfiguration } from '../../../core/models/car-configuration';
import { Vehicle } from '../../../core/models/vehicle-model';

interface OriginalWheelMaterial {
  color: THREE.Color;
  map: THREE.Texture | null;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

export class WheelMaterials {
  private readonly materials = new Map<THREE.MeshStandardMaterial, OriginalWheelMaterial>();

  initialize(car: THREE.Group | null, vehicle: Vehicle): void {
    this.materials.clear();

    if (!car || vehicle.materials.wheels.length === 0) return;

    car.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const materials = Array.isArray(object.material) ? object.material : [object.material];

      for (const material of materials) {
        if (!(material instanceof THREE.MeshStandardMaterial)) continue;

        const isWheelMaterial = vehicle.materials.wheels.some(
          (name) => material.name === name || material.name.endsWith(name),
        );

        if (!isWheelMaterial || this.materials.has(material)) continue;

        this.materials.set(material, {
          color: material.color.clone(),

          map: material.map,

          roughness: material.roughness,

          metalness: material.metalness,

          clearcoat: material instanceof THREE.MeshPhysicalMaterial ? material.clearcoat : 0,

          clearcoatRoughness:
            material instanceof THREE.MeshPhysicalMaterial ? material.clearcoatRoughness : 0,
        });
      }
    });

    if (this.materials.size === 0) {
      console.warn(`No wheel materials found for ${vehicle.name}`);
    }
  }

  applyConfiguration(configuration: CarConfiguration, vehicle: Vehicle): void {
    for (const [material, original] of this.materials) {
      const previousMap = material.map;

      const previousClearcoat =
        material instanceof THREE.MeshPhysicalMaterial ? material.clearcoat : 0;

      // Wheel color

      if (configuration.wheelColor !== null) {
        material.map =
          vehicle.id === 'porsche-boxster-gts' || vehicle.id === 'nissan-skyline'
            ? null
            : original.map;

        material.color.set(configuration.wheelColor);
      } else {
        material.map = original.map;

        material.color.copy(original.color);
      }

      // Restore original finish

      material.roughness = original.roughness;

      material.metalness = original.metalness;

      if (material instanceof THREE.MeshPhysicalMaterial) {
        material.clearcoat = original.clearcoat;

        material.clearcoatRoughness = original.clearcoatRoughness;
      }

      // Apply selected finish

      switch (configuration.wheelFinish) {
        case 'glossy':
          material.roughness = 0.12;

          material.metalness = 0.65;

          if (material instanceof THREE.MeshPhysicalMaterial) {
            material.clearcoat = 1;

            material.clearcoatRoughness = 0.05;
          }

          break;

        case 'satin':
          material.roughness = 0.4;

          material.metalness = 0.6;

          if (material instanceof THREE.MeshPhysicalMaterial) {
            material.clearcoat = 0.25;

            material.clearcoatRoughness = 0.3;
          }

          break;

        case 'matte':
          material.roughness = 0.85;

          material.metalness = 0.3;

          if (material instanceof THREE.MeshPhysicalMaterial) {
            material.clearcoat = 0;

            material.clearcoatRoughness = 0.8;
          }

          break;
      }

      if (
        (previousMap === null) !== (material.map === null) ||
        (material instanceof THREE.MeshPhysicalMaterial &&
          previousClearcoat > 0 !== material.clearcoat > 0)
      ) {
        material.needsUpdate = true;
      }
    }
  }

  restoreOriginalTextures(): void {
    for (const [material, original] of this.materials) {
      material.map = original.map;
    }
  }

  clearMaterials(): void {
    this.materials.clear();
  }
}
