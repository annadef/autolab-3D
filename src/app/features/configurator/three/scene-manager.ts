import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ResourceDisposal } from './resource-disposal';

type RoadTextureType = 'map' | 'normalMap' | 'roughnessMap';

export class SceneManager {
  scene!: THREE.Scene;
  renderer!: THREE.WebGLRenderer;

  private road!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;

  private sun!: THREE.DirectionalLight;

  private environmentTarget: THREE.WebGLRenderTarget | null = null;

  private destroyed = false;

  constructor(private readonly element: HTMLElement) {}

  // ==================================================
  // INITIALIZATION
  // ==================================================

  initialize(): void {
    this.initScene();
    this.initRenderer();
    this.initLights();
    this.initRoad();
  }

  // ==================================================
  // SCENE
  // ==================================================

  private initScene(): void {
    this.scene = new THREE.Scene();

    const backgroundColor = new THREE.Color('#A3A39F');

    this.scene.background = backgroundColor;

    this.scene.fog = new THREE.FogExp2(backgroundColor, 0.045);
  }

  // ==================================================
  // RENDERER
  // ==================================================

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

  // ==================================================
  // ENVIRONMENT
  // ==================================================

  initializeEnvironment(): void {
    if (this.destroyed || this.environmentTarget) return;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);

    const environment = new RoomEnvironment();

    try {
      this.environmentTarget = pmremGenerator.fromScene(environment, 0.04);

      this.scene.environment = this.environmentTarget.texture;

      this.scene.environmentIntensity = 1.5;
    } catch (error) {
      console.error('Unable to initialize environment:', error);
    } finally {
      environment.dispose();

      pmremGenerator.dispose();
    }
  }

  // ==================================================
  // LIGHTS
  // ==================================================

  private initLights(): void {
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

  // ==================================================
  // ROAD
  // ==================================================

  private initRoad(): void {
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

    // Start loading textures without blocking initialization

    this.loadRoadTextures();
  }

  // ==================================================
  // ROAD TEXTURES
  // ==================================================

  private loadRoadTextures(): void {
    const loader = new THREE.TextureLoader();

    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    // Primary texture

    this.loadRoadTexture(loader, 'textures/asphalt/color.jpg', 'map', anisotropy);

    // Secondary textures

    this.loadRoadTexture(loader, 'textures/asphalt/normal.jpg', 'normalMap', anisotropy);

    this.loadRoadTexture(loader, 'textures/asphalt/roughness.jpg', 'roughnessMap', anisotropy);
  }

  private loadRoadTexture(
    loader: THREE.TextureLoader,
    path: string,
    type: RoadTextureType,
    anisotropy: number,
  ): void {
    loader.load(
      path,

      (texture) => {
        if (this.destroyed) {
          texture.dispose();

          return;
        }

        texture.wrapS = THREE.RepeatWrapping;

        texture.wrapT = THREE.RepeatWrapping;

        texture.repeat.set(100, 100);

        texture.anisotropy = anisotropy;

        if (type === 'map') {
          texture.colorSpace = THREE.SRGBColorSpace;
        }

        texture.needsUpdate = true;

        // Apply the texture as soon as it becomes available

        const material = this.road.material;

        material[type]?.dispose();

        material[type] = texture;

        material.needsUpdate = true;
      },

      undefined,

      (error) => {
        if (this.destroyed) return;

        console.error(`Unable to load texture: ${path}`, error);

        // Keep the existing road material
        // without blocking the vehicle
      },
    );
  }

  // ==================================================
  // DISPOSAL
  // ==================================================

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
