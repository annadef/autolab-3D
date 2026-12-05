import { Component, computed, inject } from '@angular/core';

import { LucideCheck, LucideRotateCcw, LucideLightbulb, LucideLightbulbOff } from '@lucide/angular';

import { CarConfigService } from '../../services/car-config-service';

import { CustomizationCarousel } from '../customization-carousel/customization-carousel';

@Component({
  selector: 'app-lighting-selector',
  standalone: true,
  imports: [
    LucideCheck,
    LucideRotateCcw,
    CustomizationCarousel,
    LucideLightbulb,
    LucideLightbulbOff,
  ],
  templateUrl: './lighting-selector.html',
})
export class LightingSelector {
  readonly configService = inject(CarConfigService);

  readonly configuration = this.configService.configuration;

  // ==================================================
  // LED COLORS
  // ==================================================

  readonly colors = [
    { name: 'Ice White', hex: '#F0F0ED' },

    { name: 'Cyan', hex: '#00E5FF' },

    { name: 'Electric Blue', hex: '#168BFF' },

    { name: 'Neon Purple', hex: '#A855F7' },

    { name: 'Hot Pink', hex: '#FF1493' },

    { name: 'Racing Red', hex: '#FF2020' },

    { name: 'Amber', hex: '#FFB020' },

    { name: 'Neon Green', hex: '#39FF14' },
  ];

  // ==================================================
  // SELECTED COLOR
  // ==================================================

  readonly selectedColor = computed(() => {
    const color = this.configuration().lightingColor;

    return (
      this.colors.find((item) => item.hex.toLowerCase() === color.toLowerCase()) ?? {
        name: 'Custom color',
        hex: color,
      }
    );
  });

  readonly selectedColorIndex = computed(() => {
    const index = this.colors.findIndex(
      (color) => color.hex.toLowerCase() === this.configuration().lightingColor.toLowerCase(),
    );

    return index === -1 ? '—' : String(index + 1).padStart(2, '0');
  });

  // ==================================================
  // LIGHTING STATE
  // ==================================================

  readonly isEnabled = computed(() => this.configuration().lightingEnabled);

  readonly intensity = computed(() => this.configuration().lightingIntensity);

  readonly isDefault = computed(() => {
    const config = this.configuration();

    return (
      !config.lightingEnabled &&
      config.lightingColor.toLowerCase() === '#168bff' &&
      config.lightingIntensity === 75
    );
  });

  // ==================================================
  // ACTIONS
  // ==================================================

  setEnabled(enabled: boolean): void {
    this.configService.setLightingEnabled(enabled);
  }

  selectColor(color: string): void {
    if (!this.isEnabled()) return;

    this.configService.setLightingColor(color);
  }

  setIntensity(event: Event): void {
    if (!this.isEnabled()) return;

    const input = event.target as HTMLInputElement;

    this.configService.setLightingIntensity(Number(input.value));
  }

  reset(): void {
    this.configService.resetLighting();
  }
}
