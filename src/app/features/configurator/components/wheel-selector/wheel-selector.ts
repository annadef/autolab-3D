import { Component, computed, inject } from '@angular/core';

import { LucideCheck, LucideRotateCcw } from '@lucide/angular';

import { CarConfigService } from '../../services/car-config-service';

import { WheelFinish } from '../../../../core/models/car-configuration';

import { CustomizationCarousel } from '../customization-carousel/customization-carousel';

@Component({
  selector: 'app-wheel-selector',
  standalone: true,
  imports: [LucideCheck, LucideRotateCcw, CustomizationCarousel],
  templateUrl: './wheel-selector.html',
})
export class WheelSelector {
  readonly configService = inject(CarConfigService);

  readonly configuration = this.configService.configuration;

  // ==================================================
  // WHEEL COLORS
  // ==================================================

  readonly colors: {
    name: string;
    hex: string | null;
  }[] = [
    { name: 'Original', hex: null },

    { name: 'Black', hex: '#151515' },

    { name: 'Gunmetal', hex: '#424549' },

    { name: 'Silver', hex: '#B9BDC3' },

    { name: 'Bronze', hex: '#96734D' },

    { name: 'Champagne', hex: '#C5B79C' },
  ];

  // ==================================================
  // WHEEL FINISHES
  // ==================================================

  readonly finishes: {
    id: WheelFinish;
    name: string;
    description: string;
  }[] = [
    {
      id: 'glossy',
      name: 'Glossy',
      description: 'High shine',
    },

    {
      id: 'satin',
      name: 'Satin',
      description: 'Balanced reflections',
    },

    {
      id: 'matte',
      name: 'Matte',
      description: 'Low reflections',
    },
  ];

  // ==================================================
  // SELECTED COLOR
  // ==================================================

  readonly selectedColor = computed(() => {
    const color = this.configuration().wheelColor;

    return (
      this.colors.find((item) => item.hex?.toLowerCase() === color?.toLowerCase()) ?? {
        name: 'Custom color',
        hex: color,
      }
    );
  });

  readonly selectedColorIndex = computed(() => {
    const color = this.configuration().wheelColor;

    const index = this.colors.findIndex((item) => item.hex?.toLowerCase() === color?.toLowerCase());

    return index === -1 ? '—' : String(index + 1).padStart(2, '0');
  });

  // ==================================================
  // SELECTED FINISH
  // ==================================================

  readonly selectedFinish = computed(() =>
    this.finishes.find((finish) => finish.id === this.configuration().wheelFinish),
  );

  // ==================================================
  // DEFAULT CONFIGURATION
  // ==================================================

  readonly isDefault = computed(() => {
    const config = this.configuration();

    return config.wheelColor === null && config.wheelFinish === null;
  });

  // ==================================================
  // ACTIONS
  // ==================================================

  selectColor(color: string | null): void {
    this.configService.setWheelColor(color);
  }

  selectFinish(finish: WheelFinish): void {
    this.configService.setWheelFinish(finish);
  }

  reset(): void {
    this.configService.resetWheels();
  }
}
