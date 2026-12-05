import { Component, computed, inject } from '@angular/core';

import { LucideCheck, LucideRotateCcw } from '@lucide/angular';

import { CarConfigService } from '../../services/car-config-service';

import { VehicleService } from '../../../../core/services/vehicle-service';

import { PaintFinish } from '../../../../core/models/car-configuration';

import { CustomizationCarousel } from '../customization-carousel/customization-carousel';

@Component({
  selector: 'app-paint-selector',
  standalone: true,
  imports: [LucideCheck, LucideRotateCcw, CustomizationCarousel],
  templateUrl: './paint-selector.html',
})
export class PaintSelector {
  // ==================================================
  // SERVICES
  // ==================================================

  readonly configService = inject(CarConfigService);

  private readonly vehicleService = inject(VehicleService);

  // ==================================================
  // CONFIGURATION
  // ==================================================

  readonly configuration = this.configService.configuration;

  readonly selectedVehicle = this.vehicleService.selectedVehicle;

  // ==================================================
  // BODY COLORS
  // ==================================================

  readonly colors = computed(() => this.selectedVehicle().paintColors);

  // ==================================================
  // PAINT FINISHES
  // ==================================================

  readonly finishes: {
    id: PaintFinish;
    name: string;
    description: string;
  }[] = [
    {
      id: 'glossy',
      name: 'Glossy',
      description: 'Deep shine',
    },

    {
      id: 'matte',
      name: 'Matte',
      description: 'Soft texture',
    },

    {
      id: 'metallic',
      name: 'Metallic',
      description: 'Rich reflections',
    },
  ];

  // ==================================================
  // COMPUTED VALUES
  // ==================================================

  readonly selectedColor = computed(() => {
    const color = this.configuration().color;

    return (
      this.colors().find((item) => item.hex.toLowerCase() === color.toLowerCase()) ?? {
        name: 'Custom color',
        hex: color,
      }
    );
  });

  readonly selectedColorIndex = computed(() => {
    const index = this.colors().findIndex(
      (color) => color.hex.toLowerCase() === this.configuration().color.toLowerCase(),
    );

    return index === -1 ? '—' : String(index + 1).padStart(2, '0');
  });

  readonly selectedFinish = computed(() =>
    this.finishes.find((finish) => finish.id === this.configuration().finish),
  );

  readonly isDefault = computed(() => {
    const config = this.configuration();

    return config.color.toLowerCase() === '#151515' && config.finish === 'glossy';
  });

  // ==================================================
  // ACTIONS
  // ==================================================

  selectColor(color: string): void {
    this.configService.setColor(color);
  }

  selectFinish(finish: PaintFinish): void {
    this.configService.setFinish(finish);
  }

  reset(): void {
    this.configService.resetPaint();
  }
}
