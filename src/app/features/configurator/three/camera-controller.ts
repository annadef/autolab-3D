import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class CameraController {
  camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private resizeObserver!: ResizeObserver;
  private destroyed = false;
  private viewportWidth = 1;

  private viewportHeight = 1;

  private panelHeight = 0;

  private panelBottom = 0;

  private currentOffsetY = 0;

  private headerHeight = 0;

  private bottomHeight = 0;

  private readonly vehicleCorners: THREE.Vector3[] = [];

  private readonly framingQuaternion = new THREE.Quaternion();

  private readonly framingPoint = new THREE.Vector3();

  private mobileFramingInitialized = false;

  private currentZoom = 1;

  private readonly desktopMinDistance = 3.5;

  private readonly desktopMaxDistance = 14;

  private readonly mobileMinDistance = 5.5;

  private readonly mobileMaxDistance = 14;
  private reducedMotion = false;

  constructor(
    private readonly element: HTMLElement,
    private readonly renderer: THREE.WebGLRenderer,
    private readonly headerElement: () => HTMLElement | undefined,
    private readonly panelElement: () => HTMLElement | undefined,
    private readonly bottomElement: () => HTMLElement | undefined,
    private readonly panelOpen: () => boolean,
  ) {}

  initialize(): void {
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.initCamera();
    this.initControls();
    this.observeResize();
  }

  update(delta: number): void {
    this.controls.update();
    this.updateCameraFraming(delta);
  }

  clearVehicle(): void {
    this.vehicleCorners.length = 0;
  }

  dispose(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.controls?.dispose();
  }

  private initCamera(): void {
    const element = this.element;

    this.viewportWidth = Math.max(1, element.clientWidth);

    this.viewportHeight = Math.max(1, element.clientHeight);

    this.camera = new THREE.PerspectiveCamera(
      35,
      this.viewportWidth / this.viewportHeight,
      0.1,
      600,
    );

    this.camera.position.set(4, 1.5, 5);
  }

  private initControls(): void {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);

    this.controls.enableDamping = true;

    this.controls.dampingFactor = 0.05;

    this.controls.rotateSpeed = 0.6;

    this.controls.zoomSpeed = 0.65;

    this.controls.enablePan = false;

    this.controls.enableZoom = true;

    this.controls.enableRotate = true;

    this.controls.zoomToCursor = false;

    this.controls.minDistance = this.desktopMinDistance;

    this.controls.maxDistance = this.desktopMaxDistance;

    // Horizontal rotation only

    const polarAngle = THREE.MathUtils.degToRad(80);

    this.controls.minPolarAngle = polarAngle;

    this.controls.maxPolarAngle = polarAngle;

    this.controls.minAzimuthAngle = -Infinity;

    this.controls.maxAzimuthAngle = Infinity;

    // Touch controls

    this.controls.touches.ONE = THREE.TOUCH.ROTATE;

    this.controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;

    this.controls.target.set(0, 0.6, 0);

    this.controls.update();

    this.updateResponsiveControls();
  }

  private updateResponsiveControls(): void {
    const isMobile = this.viewportWidth < 768;

    this.controls.minDistance = isMobile ? this.mobileMinDistance : this.desktopMinDistance;

    this.controls.maxDistance = isMobile ? this.mobileMaxDistance : this.desktopMaxDistance;

    this.controls.rotateSpeed = isMobile ? 0.85 : 0.6;

    this.controls.zoomSpeed = isMobile ? 0.8 : 0.65;

    this.controls.update();
  }

  measureVehicle(car: THREE.Group | null): void {
    this.vehicleCorners.length = 0;
    if (!car) return;

    car.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(car);
    if (box.isEmpty()) return;

    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          this.vehicleCorners.push(new THREE.Vector3(x, y, z));
        }
      }
    }

    this.initializeMobileFraming();
  }

  private initializeMobileFraming(): void {
    if (
      this.viewportWidth >= 768 ||
      this.mobileFramingInitialized ||
      this.vehicleCorners.length === 0
    )
      return;

    // Preserve the viewing angle while setting the initial mobile distance.
    this.camera.position
      .sub(this.controls.target)
      .setLength(this.mobileMinDistance)
      .add(this.controls.target);
    this.controls.update();
    this.mobileFramingInitialized = true;
  }

  private observeResize(): void {
    this.resizeObserver = new ResizeObserver(() => {
      if (this.destroyed) return;

      this.updateViewportSize();

      this.measureLayout();
    });

    this.resizeObserver.observe(this.element);

    const header = this.headerElement();

    if (header) {
      this.resizeObserver.observe(header);
    }

    const panel = this.panelElement();

    if (panel) {
      this.resizeObserver.observe(panel);
    }

    const bottom = this.bottomElement();

    if (bottom) {
      this.resizeObserver.observe(bottom);
    }

    this.measureLayout();
  }

  private updateViewportSize(): void {
    const element = this.element;

    const width = element.clientWidth;

    const height = element.clientHeight;

    if (
      width <= 0 ||
      height <= 0 ||
      (width === this.viewportWidth && height === this.viewportHeight)
    )
      return;

    this.viewportWidth = width;

    this.viewportHeight = height;

    this.camera.aspect = width / height;

    this.camera.clearViewOffset();

    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);

    this.updateResponsiveControls();

    this.initializeMobileFraming();

    this.measureLayout();
  }

  private measureLayout(): void {
    this.headerHeight = this.headerElement()?.offsetHeight ?? 0;

    this.bottomHeight = this.bottomElement()?.offsetHeight ?? 0;

    const panel = this.panelElement();

    this.panelHeight = panel?.offsetHeight ?? 0;

    this.panelBottom = panel
      ? Math.max(0, this.viewportHeight - panel.offsetTop - panel.offsetHeight)
      : 0;
  }

  private calculateResponsiveZoom(availableHeight: number): number {
    if (this.viewportWidth >= 768 || this.vehicleCorners.length === 0) return 1;

    const aspect = this.viewportWidth / this.viewportHeight;
    const tangent = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));

    // Use a fixed reference distance so pinch zoom remains independent.
    const distance = this.mobileMinDistance;
    this.framingQuaternion.copy(this.camera.quaternion).invert();

    let horizontalTangent = 0;
    let verticalTangent = 0;

    for (const corner of this.vehicleCorners) {
      this.framingPoint
        .copy(corner)
        .sub(this.controls.target)
        .applyQuaternion(this.framingQuaternion);

      const depth = Math.max(0.1, distance - this.framingPoint.z);
      horizontalTangent = Math.max(horizontalTangent, Math.abs(this.framingPoint.x) / depth);
      verticalTangent = Math.max(verticalTangent, Math.abs(this.framingPoint.y) / depth);
    }

    const horizontalZoom = (tangent * aspect * 0.95) / Math.max(0.001, horizontalTangent);
    const verticalZoom =
      (tangent * Math.max(0.01, availableHeight / this.viewportHeight) * 0.92) /
      Math.max(0.001, verticalTangent);

    return Math.min(1.2, horizontalZoom, verticalZoom);
  }

  private updateCameraFraming(delta: number): void {
    const width = this.viewportWidth;

    const height = this.viewportHeight;

    if (width <= 0 || height <= 0) return;

    const isMobile = width < 768;

    const reservedTop = isMobile ? this.headerHeight : 0;

    const reservedBottom = isMobile
      ? this.bottomHeight
      : this.panelOpen()
        ? this.panelHeight + this.panelBottom
        : 0;

    const availableHeight = Math.max(1, height - reservedTop - reservedBottom);

    const targetOffsetY = (reservedBottom - reservedTop) / 2;

    const targetZoom = this.calculateResponsiveZoom(availableHeight);

    const smoothing = this.reducedMotion ? 1 : 1 - Math.exp(-8 * delta);

    this.currentOffsetY = THREE.MathUtils.lerp(
      this.currentOffsetY,

      targetOffsetY,

      smoothing,
    );

    this.currentZoom = THREE.MathUtils.lerp(
      this.currentZoom,

      targetZoom,

      smoothing,
    );

    if (Math.abs(this.currentOffsetY - targetOffsetY) < 0.1) {
      this.currentOffsetY = targetOffsetY;
    }

    if (Math.abs(this.currentZoom - targetZoom) < 0.0001) {
      this.currentZoom = targetZoom;
    }

    const zoomChanged = this.camera.zoom !== this.currentZoom;

    if (zoomChanged) {
      this.camera.zoom = this.currentZoom;
    }

    if (this.currentOffsetY === 0) {
      if (this.camera.view?.enabled) {
        this.camera.clearViewOffset();
      } else if (zoomChanged) {
        this.camera.updateProjectionMatrix();
      }

      return;
    }

    if (
      zoomChanged ||
      !this.camera.view?.enabled ||
      this.camera.view.offsetY !== this.currentOffsetY
    ) {
      this.camera.setViewOffset(
        width,

        height,

        0,

        this.currentOffsetY,

        width,

        height,
      );
    }
  }
}
