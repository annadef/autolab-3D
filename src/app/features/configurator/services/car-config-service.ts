import { Injectable, computed, inject, signal } from '@angular/core';

import {
  CarConfiguration,
  PaintFinish,
  WheelFinish,
  WindowTint,
  DecalType,
} from '../../../core/models/car-configuration';

import { VehicleService } from '../../../core/services/vehicle-service';

@Injectable({
  providedIn: 'root',
})
export class CarConfigService {
  private readonly vehicleService = inject(VehicleService);

  // Default configuration

  private readonly defaultConfiguration: CarConfiguration = {
    color: '#000000',

    finish: 'glossy',

    wheelColor: null,

    wheelFinish: null,

    lightingEnabled: false,

    lightingColor: '#168BFF',

    lightingIntensity: 75,

    windowTint: 'original',

    decalType: 'original',

    decalColor: '#FFFFFF',
  };

  // Independent configuration for each vehicle

  private readonly configurations = signal<Record<string, CarConfiguration>>({});

  readonly configuration = computed(() => {
    const vehicleId = this.vehicleService.selectedVehicle().id;

    return this.configurations()[vehicleId] ?? this.defaultConfiguration;
  });

  private updateConfiguration(changes: Partial<CarConfiguration>): void {
    const vehicleId = this.vehicleService.selectedVehicle().id;

    this.configurations.update((configurations) => ({
      ...configurations,

      [vehicleId]: {
        ...(configurations[vehicleId] ?? this.defaultConfiguration),

        ...changes,
      },
    }));
  }

  // ==================================================
  // PAINT
  // ==================================================

  setColor(color: string): void {
    this.updateConfiguration({ color });
  }

  setFinish(finish: PaintFinish): void {
    this.updateConfiguration({ finish });
  }

  resetPaint(): void {
    this.updateConfiguration({
      color: this.defaultConfiguration.color,

      finish: this.defaultConfiguration.finish,
    });
  }

  // ==================================================
  // WHEELS
  // ==================================================

  setWheelColor(color: string | null): void {
    this.updateConfiguration({
      wheelColor: color,
    });
  }

  setWheelFinish(finish: WheelFinish | null): void {
    this.updateConfiguration({
      wheelFinish: finish,
    });
  }

  resetWheels(): void {
    this.updateConfiguration({
      wheelColor: null,

      wheelFinish: null,
    });
  }

  // ==================================================
  // LIGHTING
  // ==================================================

  setLightingEnabled(enabled: boolean): void {
    this.updateConfiguration({
      lightingEnabled: enabled,
    });
  }

  setLightingColor(color: string): void {
    this.updateConfiguration({
      lightingColor: color,
    });
  }

  setLightingIntensity(intensity: number): void {
    if (!Number.isFinite(intensity)) return;

    this.updateConfiguration({
      lightingIntensity: Math.max(0, Math.min(100, intensity)),
    });
  }

  resetLighting(): void {
    this.updateConfiguration({
      lightingEnabled: this.defaultConfiguration.lightingEnabled,

      lightingColor: this.defaultConfiguration.lightingColor,

      lightingIntensity: this.defaultConfiguration.lightingIntensity,
    });
  }

  // ==================================================
  // WINDOW TINT
  // ==================================================

  setWindowTint(windowTint: WindowTint): void {
    this.updateConfiguration({ windowTint });
  }

  resetWindowTint(): void {
    this.updateConfiguration({
      windowTint: 'original',
    });
  }

  // ==================================================
  // DECALS
  // ==================================================

  setDecalType(decalType: DecalType): void {
    this.updateConfiguration({ decalType });
  }

  setDecalColor(decalColor: string): void {
    this.updateConfiguration({ decalColor });
  }

  resetDecals(): void {
    this.updateConfiguration({
      decalType: this.defaultConfiguration.decalType,

      decalColor: this.defaultConfiguration.decalColor,
    });
  }

  // ==================================================
  // RESET ALL
  // ==================================================

  reset(): void {
    this.updateConfiguration({
      ...this.defaultConfiguration,
    });
  }
}
