import * as THREE from 'three';

import { CarConfiguration, WindowTint } from '../../../core/models/car-configuration';
import { Vehicle } from '../../../core/models/vehicle-model';

interface OriginalWindowMaterial {
  color: THREE.Color;
  opacity: number;
  transparent: boolean;
  depthWrite: boolean;
  roughness: number;
  transmission: number;
}

export class WindowMaterials {
  private readonly windowMaterials = new Map<THREE.MeshStandardMaterial, OriginalWindowMaterial>();

  // ==================================================
  // FIND WINDOW MATERIALS
  // ==================================================

  initialize(car: THREE.Group | null, vehicle: Vehicle): void {
    this.windowMaterials.clear();

    if (!car || vehicle.materials.windows.length === 0) return;

    const windowMeshPrefixes = vehicle.materials.windowMeshes ?? [];

    const clonedMaterials = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();

    car.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      if (
        windowMeshPrefixes.length > 0 &&
        !windowMeshPrefixes.some((prefix) => object.name.startsWith(prefix))
      )
        return;

      const hasMultipleMaterials = Array.isArray(object.material);

      const materials: THREE.Material[] = Array.isArray(object.material)
        ? [...object.material]
        : [object.material];

      let materialChanged = false;

      for (let index = 0; index < materials.length; index++) {
        const material = materials[index];

        if (!(material instanceof THREE.MeshStandardMaterial)) continue;

        // Exclude Porsche rear lights

        if (
          vehicle.id === 'porsche-boxster-gts' &&
          object.name.startsWith('SM_RearKit_') &&
          material.name !== 'Porsche_Windshield'
        )
          continue;

        const isWindowMaterial = vehicle.materials.windows.some(
          (name) => material.name === name || material.name.endsWith(name),
        );

        if (!isWindowMaterial) continue;

        let windowMaterial = material;

        const isIndependentWindshield =
          vehicle.id === 'porsche-boxster-gts' && material.name === 'Porsche_Windshield';

        // Isolate shared window materials

        if (windowMeshPrefixes.length > 0 && !isIndependentWindshield) {
          const existingClone = clonedMaterials.get(material);

          if (existingClone) {
            windowMaterial = existingClone;
          } else {
            windowMaterial = material.clone();

            clonedMaterials.set(material, windowMaterial);
          }

          materials[index] = windowMaterial;

          materialChanged = true;
        }

        if (this.windowMaterials.has(windowMaterial)) continue;

        this.windowMaterials.set(windowMaterial, {
          color: windowMaterial.color.clone(),

          opacity: windowMaterial.opacity,

          transparent: windowMaterial.transparent,

          depthWrite: windowMaterial.depthWrite,

          roughness: windowMaterial.roughness,

          transmission:
            windowMaterial instanceof THREE.MeshPhysicalMaterial ? windowMaterial.transmission : 0,
        });
      }

      if (materialChanged) {
        object.material = hasMultipleMaterials ? materials : materials[0];
      }
    });

    // Dispose unused original window materials

    const usedMaterials = new Set<THREE.Material>();

    car.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const materials = Array.isArray(object.material) ? object.material : [object.material];

      for (const material of materials) {
        usedMaterials.add(material);
      }
    });

    for (const original of clonedMaterials.keys()) {
      if (!usedMaterials.has(original)) {
        original.dispose();
      }
    }

    if (this.windowMaterials.size === 0) {
      console.warn(`No window materials found for ${vehicle.name}`);
    }
  }

  // ==================================================
  // WINDOW TINT INTENSITY
  // ==================================================

  private getWindowTintIntensity(tint: WindowTint): number {
    switch (tint) {
      case 'light':
        return 0.25;

      case 'medium':
        return 0.5;

      case 'dark':
        return 0.75;

      case 'blackout':
        return 0.95;

      case 'original':
      default:
        return 0;
    }
  }

  // ==================================================
  // WINDOW TINT CONFIGURATION
  // ==================================================

  applyConfiguration(configuration: CarConfiguration): void {
    const intensity = this.getWindowTintIntensity(configuration.windowTint);

    const tintColor = new THREE.Color('#151515');

    for (const [material, original] of this.windowMaterials) {
      const previousTransparent = material.transparent;

      const previousTransmission =
        material instanceof THREE.MeshPhysicalMaterial ? material.transmission : 0;

      // Restore original glass

      if (intensity === 0) {
        material.color.copy(original.color);

        material.opacity = original.opacity;

        material.transparent = original.transparent;

        material.depthWrite = original.depthWrite;

        material.roughness = original.roughness;

        if (material instanceof THREE.MeshPhysicalMaterial) {
          material.transmission = original.transmission;
        }
      } else {
        // Apply window tint

        material.color.copy(original.color).lerp(tintColor, intensity);

        material.opacity = THREE.MathUtils.lerp(
          original.opacity,

          Math.max(original.opacity, 0.98),

          intensity,
        );

        material.transparent = true;

        material.depthWrite = false;

        material.roughness = THREE.MathUtils.lerp(original.roughness, 0.12, intensity);

        if (material instanceof THREE.MeshPhysicalMaterial) {
          material.transmission = THREE.MathUtils.lerp(original.transmission, 0, intensity);
        }
      }

      if (
        previousTransparent !== material.transparent ||
        (material instanceof THREE.MeshPhysicalMaterial &&
          previousTransmission > 0 !== material.transmission > 0)
      ) {
        material.needsUpdate = true;
      }
    }
  }

  clearMaterials(): void {
    this.windowMaterials.clear();
  }
}
