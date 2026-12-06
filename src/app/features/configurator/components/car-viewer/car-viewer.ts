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
    // Load selected vehicle only when
    // the environment is ready

    effect(() => {
      const vehicle = this.vehicleService.selectedVehicle();

      if (!this.sceneReady()) return;

      this.loadCar(vehicle);
    });

    // Apply vehicle customization

    effect(() => {
      const configuration = this.configService.configuration();

      this.applyConfiguration(configuration);
    });
  }

  // ==================================================
  // INITIALIZATION
  // ==================================================

  ngAfterViewInit(): void {
    void this.initializeViewer();
  }

  private async initializeViewer(): Promise<void> {
    this.isLoading.set(true);

    this.loadingProgress.set(0);

    this.loadingError.set(null);

    try {
      // Initialize scene and start loading textures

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

      // Wait for all asphalt textures

      await this.sceneManager.texturesReady;

      if (this.destroyed) return;

      // Render the complete environment

      this.renderer.render(this.scene, this.camera);

      // Start the animation loop

      this.animate();

      // Allow the browser to present the environment
      // before starting the vehicle request

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      });

      if (this.destroyed) return;

      // Trigger the selected vehicle loading effect

      this.sceneReady.set(true);
    } catch (error) {
      if (this.destroyed) return;

      this.isLoading.set(false);

      this.loadingError.set('Unable to initialize the environment.');

      console.error('Environment initialization error:', error);
    }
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

    this.isLoading.set(true);

    this.loadingProgress.set(0);

    this.loadingError.set(null);

    this.removeCurrentCar();

    this.loader.load(
      vehicle.modelPath,

      () => !this.destroyed && this.vehicleService.selectedVehicle().id === vehicle.id,

      (model) => {
        try {
          this.car = model;

          // Normalize vehicle dimensions

          this.loader.normalizeCar(this.car);

          // Fix original material issues

          VehicleMaterialFixes.fixVehicleMaterials(this.car, vehicle);

          // Add vehicle to scene

          this.scene.add(this.car);

          this.cameraController.measureVehicle(this.car);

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

          // Render the complete scene

          this.renderer.render(this.scene, this.camera);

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
        if (progress.total > 0) {
          this.loadingProgress.set(
            Math.min(99, Math.round((progress.loaded / progress.total) * 100)),
          );
        }
      },

      // Error

      (error) => {
        this.handleLoadingError(vehicle, error);
      },
    );
  }

  private handleLoadingError(vehicle: Vehicle, error: unknown): void {
    if (this.destroyed) return;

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
      // Restart initialization after an environment error

      this.sceneManager?.renderer?.setAnimationLoop(null);

      this.cameraController?.dispose();

      this.underglow?.dispose();

      this.underglow = null;

      this.sceneManager?.dispose();

      this.previousFrameTime = 0;

      void this.initializeViewer();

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

    // Reset previous screenshot feedback

    this.clearCaptureFeedback();

    this.isCapturing.set(true);

    try {
      await PhotoCapture.capture(
        this.renderer,
        this.scene,
        this.camera,
        this.vehicleService.selectedVehicle(),
      );

      // Display success feedback

      if (!this.destroyed) {
        this.showCaptureFeedback('success');
      }
    } catch (error) {
      console.error('Screenshot capture failed:', error);

      // Display error feedback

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

    // Restore default button state after 2 seconds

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
    // Hide underglow

    this.underglow?.hide();

    // Reset decals shader state

    this.decals?.reset();

    this.decals = null;

    // Restore original wheel textures

    this.wheels.restoreOriginalTextures();

    // Clear customizable materials

    this.paint.clearMaterials();

    this.wheels.clearMaterials();

    this.windows.clearMaterials();

    if (!this.car) return;

    // Remove vehicle from scene

    this.scene.remove(this.car);

    // Release vehicle resources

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

    this.loader.cancel();

    this.clearCaptureFeedback();

    this.sceneManager?.renderer?.setAnimationLoop(null);

    this.cameraController?.dispose();

    this.removeCurrentCar();

    this.underglow?.dispose();

    this.underglow = null;

    this.sceneManager?.dispose();
  }
}
