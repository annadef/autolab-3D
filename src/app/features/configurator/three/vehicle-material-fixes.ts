import * as THREE from 'three';
import { Vehicle } from '../../../core/models/vehicle-model';

export class VehicleMaterialFixes {
  // ==================================================
  // FIX VEHICLE MATERIALS
  // ==================================================

  static fixVehicleMaterials(
    model: THREE.Group,

    vehicle: Vehicle,
  ): void {
    const processedMaterials = new Set<THREE.Material>();

    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      object.castShadow = true;

      object.receiveShadow = true;

      const materials = Array.isArray(object.material) ? object.material : [object.material];

      for (const material of materials) {
        if (processedMaterials.has(material)) {
          continue;
        }

        processedMaterials.add(material);

        // Ford Mustang interior

        if (vehicle.id === 'ford-mustang' && material.name === 'FordM_Interior_Max1') {
          this.makeMaterialOpaque(material);
        }

        // Chevrolet Camaro interior,
        // chassis and engine

        if (
          vehicle.id === 'chevrolet-camaro' &&
          ['Interior', 'Chassis', 'Engine'].includes(material.name)
        ) {
          this.makeMaterialOpaque(material);
        }
      }
    });
  }

  private static makeMaterialOpaque(material: THREE.Material): void {
    material.transparent = false;

    material.opacity = 1;

    material.depthWrite = true;

    material.depthTest = true;

    material.needsUpdate = true;
  }

  // ==================================================
  // PORSCHE WINDSHIELD SEPARATION
  // ==================================================

  static separatePorscheRearKit(car: THREE.Group | null, vehicle: Vehicle): void {
    if (!car || vehicle.id !== 'porsche-boxster-gts') return;

    car.updateMatrixWorld(true);

    const threshold = 0.8;

    car.traverse((object) => {
      if (
        !(object instanceof THREE.Mesh) ||
        !object.name.startsWith('SM_RearKit_') ||
        Array.isArray(object.material)
      )
        return;

      const originalMaterial = object.material;

      if (
        !(originalMaterial instanceof THREE.MeshStandardMaterial) ||
        originalMaterial.name !== 'MAT_Glass.067'
      )
        return;

      const originalGeometry = object.geometry;

      const position = originalGeometry.getAttribute('position');

      const index = originalGeometry.getIndex();

      if (!position) return;

      const windshieldIndices: number[] = [];

      const rearLightIndices: number[] = [];

      const vertex = new THREE.Vector3();

      const count = index ? index.count : position.count;

      // Separate triangles using world-space height

      for (let i = 0; i + 2 < count; i += 3) {
        const triangleIndices: number[] = [];

        let averageY = 0;

        for (let j = 0; j < 3; j++) {
          const vertexIndex = index ? index.getX(i + j) : i + j;

          triangleIndices.push(vertexIndex);

          vertex.fromBufferAttribute(position, vertexIndex);

          vertex.applyMatrix4(object.matrixWorld);

          averageY += vertex.y;
        }

        averageY /= 3;

        if (averageY >= threshold) {
          windshieldIndices.push(...triangleIndices);
        } else {
          rearLightIndices.push(...triangleIndices);
        }
      }

      if (windshieldIndices.length === 0 || rearLightIndices.length === 0) {
        console.warn('Unable to separate Porsche windshield and rear lights.');

        return;
      }

      // Independent windshield material

      const windshieldMaterial = originalMaterial.clone();

      windshieldMaterial.name = 'Porsche_Windshield';

      // Create independent geometry groups

      const geometry = originalGeometry.clone();

      geometry.clearGroups();

      geometry.setIndex([...windshieldIndices, ...rearLightIndices]);

      geometry.addGroup(0, windshieldIndices.length, 0);

      geometry.addGroup(windshieldIndices.length, rearLightIndices.length, 1);

      object.geometry = geometry;

      object.material = [windshieldMaterial, originalMaterial];

      // Dispose unused original geometry

      let geometryStillUsed = false;

      car.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry === originalGeometry) {
          geometryStillUsed = true;
        }
      });

      if (!geometryStillUsed) {
        originalGeometry.dispose();
      }
    });
  }
}
