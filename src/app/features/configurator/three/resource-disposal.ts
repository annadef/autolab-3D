import * as THREE from 'three';

export class ResourceDisposal {
  static disposeObject(
    object: THREE.Object3D,
    collectDetachedTextures?: (textures: Set<THREE.Texture>) => void,
  ): void {
    const geometries = new Set<THREE.BufferGeometry>();

    const materials = new Set<THREE.Material>();

    const textures = new Set<THREE.Texture>();

    const skeletons = new Set<THREE.Skeleton>();

    object.traverse((child) => {
      if (child instanceof THREE.SkinnedMesh) {
        skeletons.add(child.skeleton);
      }

      if (!(child instanceof THREE.Mesh)) return;

      if (child.geometry) {
        geometries.add(child.geometry);
      }

      const meshMaterials = Array.isArray(child.material) ? child.material : [child.material];

      for (const material of meshMaterials) {
        materials.add(material);

        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) {
            textures.add(value);
          }
        }
      }
    });

    geometries.forEach((geometry) => geometry.dispose());

    collectDetachedTextures?.(textures);

    textures.forEach((texture) => texture.dispose());

    materials.forEach((material) => material.dispose());

    skeletons.forEach((skeleton) => skeleton.dispose());
  }
}
