import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ResourceDisposal } from './resource-disposal';

export class SceneManager {
  scene!: THREE.Scene;
  renderer!: THREE.WebGLRenderer;

  texturesReady: Promise<void> = Promise.resolve();

  private road!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;

  private sun!: THREE.DirectionalLight;

  private environmentTarget: THREE.WebGLRenderTarget | null = null;

  private destroyed = false;

  constructor(private readonly element: HTMLElement) {}

  initialize(): void {
    this.initScene();
    this.initRenderer();
    this.initEnvironment();
    this.initLights();

    this.texturesReady = this.initRoad();
  }

  private initScene(): void {
    this.scene = new THREE.Scene();

    const backgroundColor = new THREE.Color('#A3A39F');

    this.scene.background = backgroundColor;

    this.scene.fog = new THREE.FogExp2(backgroundColor, 0.045);
  }

  private initRenderer(): void {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
    });

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    this.renderer.setSize(
      Math.max(1, this.element.clientWidth),
      Math.max(1, this.element.clientHeight),
    );

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.renderer.toneMappingExposure = 1.2;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.renderer.shadowMap.enabled = true;

    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.renderer.domElement.style.display = 'block';

    this.element.appendChild(this.renderer.domElement);
  }

  private initEnvironment(): void {
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);

    const environment = new RoomEnvironment();

    this.environmentTarget = pmremGenerator.fromScene(environment, 0.04);

    this.scene.environment = this.environmentTarget.texture;

    this.scene.environmentIntensity = 1.5;

    environment.dispose();

    pmremGenerator.dispose();
  }

  private initLights(): void {
    // Ambient light

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);

    this.scene.add(ambientLight);

    // Main directional light

    this.sun = new THREE.DirectionalLight(0xfff1dc, 3);

    this.sun.position.set(-5, 7, -3);

    this.sun.castShadow = true;

    this.sun.shadow.mapSize.set(2048, 2048);

    this.sun.shadow.camera.left = -6;
    this.sun.shadow.camera.right = 6;
    this.sun.shadow.camera.top = 6;
    this.sun.shadow.camera.bottom = -6;
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 30;

    this.sun.shadow.bias = -0.0001;

    this.sun.shadow.normalBias = 0.02;

    this.sun.shadow.camera.updateProjectionMatrix();

    this.scene.add(this.sun);

    // Fill light

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.8);

    fillLight.position.set(5, 3, 5);

    this.scene.add(fillLight);
  }

  private async initRoad(): Promise<void> {
    const geometry = new THREE.PlaneGeometry(500, 500);

    const material = new THREE.MeshStandardMaterial({
      color: '#858580',
      roughness: 0.95,
      metalness: 0,
      normalScale: new THREE.Vector2(0.25, 0.25),
      envMapIntensity: 0.3,
    });

    this.road = new THREE.Mesh(geometry, material);

    this.road.rotation.x = -Math.PI / 2;

    this.road.position.y = -0.01;

    this.road.receiveShadow = true;

    this.scene.add(this.road);

    // Asphalt textures

    const textureLoader = new THREE.TextureLoader();

    const loadTexture = async (
      path: string,
      type: 'map' | 'normalMap' | 'roughnessMap',
    ): Promise<void> => {
      let texture: THREE.Texture | null = null;

      try {
        texture = await textureLoader.loadAsync(path);

        if (this.destroyed) {
          texture.dispose();

          return;
        }

        texture.wrapS = THREE.RepeatWrapping;

        texture.wrapT = THREE.RepeatWrapping;

        texture.repeat.set(100, 100);

        texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

        if (type === 'map') {
          texture.colorSpace = THREE.SRGBColorSpace;
        }

        texture.needsUpdate = true;

        // Initialize texture on the GPU

        this.renderer.initTexture(texture);

        material[type] = texture;
      } catch (error) {
        texture?.dispose();

        if (!this.destroyed) {
          console.error(`Unable to load texture: ${path}`, error);
        }
      }
    };

    // Load asphalt textures before any vehicle

    await Promise.allSettled([
      loadTexture('textures/asphalt/color.jpg', 'map'),

      loadTexture('textures/asphalt/normal.jpg', 'normalMap'),

      loadTexture('textures/asphalt/roughness.jpg', 'roughnessMap'),
    ]);

    if (this.destroyed) return;

    material.needsUpdate = true;
  }

  dispose(): void {
    this.destroyed = true;

    if (this.road) {
      this.scene.remove(this.road);

      ResourceDisposal.disposeObject(this.road);
    }

    this.sun?.shadow.dispose();

    if (this.scene) {
      this.scene.environment = null;
    }

    this.environmentTarget?.dispose();

    this.environmentTarget = null;

    this.scene?.clear();

    this.renderer?.dispose();

    this.renderer?.domElement.remove();
  }
}
