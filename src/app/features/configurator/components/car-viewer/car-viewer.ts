import {
  Component,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';

import * as THREE from 'three';

import { CarConfigService } from '../../services/car-config-service';
import { VehicleService } from '../../../../core/services/vehicle-service';

import { CarConfiguration } from '../../../../core/models/car-configuration';
import { Vehicle } from '../../../../core/models/vehicle-model';

import { UnderglowLighting } from '../../three/underglow-lighting';
import { Decals } from '../../three/decals';
import { PhotoCapture } from '../../three/photo-capture';
import { PaintMaterials } from '../../three/paint-materials';
import { WheelMaterials } from '../../three/wheel-materials';
import { WindowMaterials } from '../../three/window-materials';
import { VehicleMaterialFixes } from '../../three/vehicle-material-fixes';
import { ResourceDisposal } from '../../three/resource-disposal';

import { SceneManager } from '../../three/scene-manager';
import { CameraController } from '../../three/camera-controller';
import { VehicleLoader } from '../../three/vehicle-loader';

@Component({
  selector: 'app-car-viewer',
  standalone: true,
  imports: [],
  templateUrl: './car-viewer.html',
  styleUrl: './car-viewer.css',
})
export class CarViewer implements AfterViewInit, OnDestroy {
  @ViewChild('rendererContainer')
  private container!: ElementRef<HTMLDivElement>;

  // ==================================================
  // INPUTS
  // ==================================================

  readonly headerElement = input<HTMLElement>();

  readonly panelElement = input<HTMLElement>();

  readonly bottomElement = input<HTMLElement>();

  readonly panelOpen = input(false);

  // ==================================================
  // THREE.JS OBJECTS
  // ==================================================

  private sceneManager!: SceneManager;

  private cameraController!: CameraController;

  private readonly loader = new VehicleLoader();

  private car: THREE.Group | null = null;

  private get scene(): THREE.Scene {
    return this.sceneManager.scene;
  }

  private get renderer(): THREE.WebGLRenderer {
    return this.sceneManager.renderer;
  }

  private get camera(): THREE.PerspectiveCamera {
    return this.cameraController.camera;
  }

  // ==================================================
  // CUSTOMIZATION MODULES
  // ==================================================

  private underglow: UnderglowLighting | null = null;

  private decals: Decals | null = null;

  // ==================================================
  // SERVICES
  // ==================================================

  private readonly configService = inject(CarConfigService);

  private readonly vehicleService = inject(VehicleService);

  // ==================================================
  // CUSTOMIZABLE MATERIALS
  // ==================================================

  private readonly paint = new PaintMaterials();

  private readonly wheels = new WheelMaterials();

  private readonly windows = new WindowMaterials();

  // ==================================================
  // LOADING STATE
  // ==================================================

  private readonly sceneReady = signal(false);

  readonly isLoading = signal(true);

  readonly loadingProgress = signal(0);

  readonly loadingError = signal<string | null>(null);

  private destroyed = false;

  private vehicleRequestId = 0;

  private loadingTimeout: ReturnType<typeof setTimeout> | null = null;

  private readonly loadingTimeoutDuration = 60000;

  private environmentFrame: number | null = null;

  // ==================================================
  // SCREENSHOT STATE
  // ==================================================

  readonly isCapturing = signal(false);

  readonly captureFeedback = signal<'idle' | 'success' | 'error'>('idle');

  private captureFeedbackTimeout: ReturnType<typeof setTimeout> | null = null;

  // ==================================================
  // VIEWPORT AND CAMERA FRAMING
  // ==================================================

  private previousFrameTime = 0;

  // ==================================================
  // CONSTRUCTOR
  // ==================================================

  constructor() {
    // Load the selected vehicle independently of the environment

    effect(() => {
      const vehicle = this.vehicleService.selectedVehicle();

      if (!this.sceneReady()) return;

      untracked(() => {
        this.loadCar(vehicle);
      });
    });

    // Apply vehicle customization

    effect(() => {
      const configuration = this.configService.configuration();

      untracked(() => {
        if (!this.car || this.destroyed) return;

        this.applyConfiguration(configuration);
      });
    });
  }

  // ==================================================
  // INITIALIZATION
  // ==================================================

  ngAfterViewInit(): void {
    this.initializeViewer();
  }

  private initializeViewer(): void {
    this.isLoading.set(true);

    this.loadingProgress.set(0);

    this.loadingError.set(null);

    this.sceneReady.set(false);

    try {
      // Initialize the base scene and start texture requests

      this.sceneManager = new SceneManager(this.container.nativeElement);

      this.sceneManager.initialize();

      // Initialize camera and controls

      this.cameraController = new CameraController(
        this.container.nativeElement,
        this.renderer,
        () => this.headerElement(),
        () => this.panelElement(),
        () => this.bottomElement(),
        () => this.panelOpen(),
      );

      this.cameraController.initialize();

      this.initUnderglow();

      // Start rendering immediately

      this.animate();

      // Enable vehicle loading without waiting for textures

      this.sceneReady.set(true);

      // Generate reflections outside the initial setup

      // this.scheduleEnvironmentInitialization();
    } catch (error) {
      if (this.destroyed) return;

      this.sceneReady.set(false);

      this.rendererIfAvailable()?.setAnimationLoop(null);

      this.isLoading.set(false);

      this.loadingError.set('Unable to initialize the environment.');

      console.error('Environment initialization error:', error);
    }
  }

  private rendererIfAvailable(): THREE.WebGLRenderer | undefined {
    return this.sceneManager?.renderer;
  }

  // ==================================================
  // ENVIRONMENT INITIALIZATION
  // ==================================================

  private scheduleEnvironmentInitialization(): void {
    this.cancelEnvironmentInitialization();

    const manager = this.sceneManager;

    this.environmentFrame = requestAnimationFrame(() => {
      this.environmentFrame = requestAnimationFrame(() => {
        this.environmentFrame = null;

        if (this.destroyed || manager !== this.sceneManager) {
          return;
        }

        manager.initializeEnvironment();
      });
    });
  }

  private cancelEnvironmentInitialization(): void {
    if (this.environmentFrame === null) return;

    cancelAnimationFrame(this.environmentFrame);

    this.environmentFrame = null;
  }

  // ==================================================
  // UNDERGLOW INITIALIZATION
  // ==================================================

  private initUnderglow(): void {
    this.underglow = new UnderglowLighting();

    this.scene.add(this.underglow.group);
  }

  // ==================================================
  // VEHICLE LOADING
  // ==================================================

  private loadCar(vehicle: Vehicle): void {
    if (this.destroyed || !this.sceneReady()) return;

    const requestId = ++this.vehicleRequestId;

    const isCurrent = () =>
      !this.destroyed &&
      requestId === this.vehicleRequestId &&
      this.vehicleService.selectedVehicle().id === vehicle.id;

    this.clearLoadingTimeout();

    this.isLoading.set(true);

    this.loadingProgress.set(0);

    this.loadingError.set(null);

    this.removeCurrentCar();

    this.startLoadingTimeout(vehicle, isCurrent);

    try {
      this.loader.load(
        vehicle.modelPath,

        isCurrent,

        (model) => {
          if (!isCurrent()) {
            ResourceDisposal.disposeObject(model);

            return;
          }

          this.clearLoadingTimeout();

          try {
            this.car = model;

            // Normalize vehicle dimensions

            this.loader.normalizeCar(this.car);

            // Fix original material issues

            VehicleMaterialFixes.fixVehicleMaterials(this.car, vehicle);

            // Separate Porsche windshield from rear lights

            VehicleMaterialFixes.separatePorscheRearKit(this.car, vehicle);

            // Find customizable materials

            this.paint.initialize(this.car, vehicle);

            this.wheels.initialize(this.car, vehicle);

            this.windows.initialize(this.car, vehicle);

            // Initialize dynamic decals

            this.decals = new Decals();

            this.decals.initialize(this.car, this.paint.materials);

            // Adapt underglow to vehicle dimensions

            this.underglow?.fitToVehicle(this.car);

            // Restore vehicle configuration

            this.applyConfiguration(this.configService.configuration());

            // Display the vehicle without waiting for textures

            this.scene.add(this.car);

            this.cameraController.measureVehicle(this.car);

            // Complete loading

            this.loadingProgress.set(100);

            this.isLoading.set(false);
          } catch (error) {
            this.removeCurrentCar();

            this.handleLoadingError(vehicle, error);
          }
        },

        // Progress

        (progress) => {
          if (!isCurrent()) return;

          if (progress.total > 0) {
            this.loadingProgress.set(
              Math.min(99, Math.round((progress.loaded / progress.total) * 100)),
            );
          }
        },

        // Error

        (error) => {
          if (!isCurrent()) return;

          this.handleLoadingError(vehicle, error);
        },
      );
    } catch (error) {
      if (!isCurrent()) return;

      this.handleLoadingError(vehicle, error);
    }
  }

  // ==================================================
  // LOADING TIMEOUT
  // ==================================================

  private startLoadingTimeout(vehicle: Vehicle, isCurrent: () => boolean): void {
    this.clearLoadingTimeout();

    this.loadingTimeout = setTimeout(() => {
      this.loadingTimeout = null;

      if (!isCurrent()) return;

      // Invalidate the current request

      this.vehicleRequestId++;

      this.loader.cancel();

      this.handleLoadingError(vehicle, new Error('Vehicle loading timed out.'));
    }, this.loadingTimeoutDuration);
  }

  private clearLoadingTimeout(): void {
    if (this.loadingTimeout === null) return;

    clearTimeout(this.loadingTimeout);

    this.loadingTimeout = null;
  }

  // ==================================================
  // LOADING ERROR
  // ==================================================

  private handleLoadingError(vehicle: Vehicle, error: unknown): void {
    if (this.destroyed) return;

    this.clearLoadingTimeout();

    this.underglow?.hide();

    this.loadingError.set(`Unable to load ${vehicle.brand} ${vehicle.name}.`);

    this.isLoading.set(false);

    console.error('Vehicle loading error:', error);
  }

  // ==================================================
  // RETRY LOADING
  // ==================================================

  retryLoading(): void {
    if (this.destroyed || this.isLoading()) return;

    if (!this.sceneReady()) {
      this.vehicleRequestId++;

      this.loader.cancel();

      this.clearLoadingTimeout();

      this.cancelEnvironmentInitialization();

      this.rendererIfAvailable()?.setAnimationLoop(null);

      this.removeCurrentCar();

      this.cameraController?.dispose();

      this.underglow?.dispose();

      this.underglow = null;

      this.sceneManager?.dispose();

      this.previousFrameTime = 0;

      this.initializeViewer();

      return;
    }

    this.loadCar(this.vehicleService.selectedVehicle());
  }

  // ==================================================
  // SCREENSHOT CAPTURE
  // ==================================================

  async captureScreenshot(): Promise<void> {
    if (
      this.destroyed ||
      !this.sceneReady() ||
      this.isLoading() ||
      this.loadingError() ||
      this.isCapturing() ||
      !this.car
    ) {
      return;
    }

    this.clearCaptureFeedback();

    this.isCapturing.set(true);

    try {
      await PhotoCapture.capture(
        this.renderer,
        this.scene,
        this.camera,
        this.vehicleService.selectedVehicle(),
      );

      if (!this.destroyed) {
        this.showCaptureFeedback('success');
      }
    } catch (error) {
      console.error('Screenshot capture failed:', error);

      if (!this.destroyed) {
        this.showCaptureFeedback('error');
      }
    } finally {
      this.isCapturing.set(false);
    }
  }

  // ==================================================
  // SCREENSHOT FEEDBACK
  // ==================================================

  private showCaptureFeedback(feedback: 'success' | 'error'): void {
    this.clearCaptureFeedback();

    this.captureFeedback.set(feedback);

    this.captureFeedbackTimeout = setTimeout(() => {
      this.captureFeedback.set('idle');

      this.captureFeedbackTimeout = null;
    }, 2000);
  }

  private clearCaptureFeedback(): void {
    if (this.captureFeedbackTimeout !== null) {
      clearTimeout(this.captureFeedbackTimeout);

      this.captureFeedbackTimeout = null;
    }

    this.captureFeedback.set('idle');
  }

  // ==================================================
  // APPLY CONFIGURATION
  // ==================================================

  private applyConfiguration(configuration: CarConfiguration): void {
    this.paint.applyConfiguration(configuration);

    this.wheels.applyConfiguration(configuration, this.vehicleService.selectedVehicle());

    this.applyLightingConfiguration(configuration);

    this.windows.applyConfiguration(configuration);

    this.applyDecalConfiguration(configuration);
  }

  // ==================================================
  // LIGHTING CONFIGURATION
  // ==================================================

  private applyLightingConfiguration(configuration: CarConfiguration): void {
    if (!this.underglow) return;

    if (!this.car) {
      this.underglow.hide();

      return;
    }

    this.underglow.applyConfiguration(configuration);
  }

  // ==================================================
  // DECALS CONFIGURATION
  // ==================================================

  private applyDecalConfiguration(configuration: CarConfiguration): void {
    this.decals?.applyConfiguration(configuration);
  }

  // ==================================================
  // REMOVE CURRENT VEHICLE
  // ==================================================

  private removeCurrentCar(): void {
    this.underglow?.hide();

    this.decals?.reset();

    this.decals = null;

    this.wheels.restoreOriginalTextures();

    this.paint.clearMaterials();

    this.wheels.clearMaterials();

    this.windows.clearMaterials();

    if (!this.car) return;

    this.scene.remove(this.car);

    ResourceDisposal.disposeObject(this.car, (textures) => {
      this.paint.collectDetachedTextures(textures);
    });

    this.paint.clearDetachedTextures();

    this.car = null;

    this.cameraController.clearVehicle();
  }

  // ==================================================
  // ANIMATION LOOP
  // ==================================================

  private animate(): void {
    this.renderer.setAnimationLoop((time) => {
      if (this.destroyed) return;

      const delta =
        this.previousFrameTime === 0
          ? 1 / 60
          : Math.min((time - this.previousFrameTime) / 1000, 0.1);

      this.previousFrameTime = time;

      this.cameraController.update(delta);

      this.renderer.render(this.scene, this.camera);
    });
  }

  // ==================================================
  // COMPONENT DESTRUCTION
  // ==================================================

  ngOnDestroy(): void {
    this.destroyed = true;

    this.vehicleRequestId++;

    this.loader.cancel();

    this.clearLoadingTimeout();

    this.cancelEnvironmentInitialization();

    this.clearCaptureFeedback();

    this.rendererIfAvailable()?.setAnimationLoop(null);

    this.removeCurrentCar();

    this.cameraController?.dispose();

    this.underglow?.dispose();

    this.underglow = null;

    this.sceneManager?.dispose();
  }
}
