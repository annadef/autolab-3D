import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ResourceDisposal } from './resource-disposal';

export class VehicleLoader {
  private readonly loader = new GLTFLoader();
  private requestId = 0;

  cancel(): void {
    this.requestId++;
  }

  load(
    path: string,
    isCurrent: () => boolean,
    onLoad: (model: THREE.Group) => void,
    onProgress: (progress: ProgressEvent) => void,
    onError: (error: unknown) => void,
  ): void {
    const id = ++this.requestId;
    const valid = () => id === this.requestId && isCurrent();
    this.loader.load(
      path,
      (gltf) => {
        if (!valid()) {
          ResourceDisposal.disposeObject(gltf.scene);
          return;
        }
        onLoad(gltf.scene);
      },
      (progress) => {
        if (valid()) onProgress(progress);
      },
      (error) => {
        if (valid()) onError(error);
      },
    );
  }

  normalizeCar(model: THREE.Group): void {
    model.updateMatrixWorld(true);

    const boundingBox = new THREE.Box3().setFromObject(model);

    const size = boundingBox.getSize(new THREE.Vector3());

    const maxDimension = Math.max(size.x, size.y, size.z);

    if (!Number.isFinite(maxDimension) || maxDimension <= 0) return;

    model.scale.multiplyScalar(4 / maxDimension);

    model.updateMatrixWorld(true);

    boundingBox.setFromObject(model);

    const center = boundingBox.getCenter(new THREE.Vector3());

    model.position.x -= center.x;

    model.position.z -= center.z;

    model.position.y -= boundingBox.min.y;

    model.updateMatrixWorld(true);
  }
}
