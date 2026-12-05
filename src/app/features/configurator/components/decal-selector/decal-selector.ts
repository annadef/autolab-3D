import { Component, computed, inject } from '@angular/core';

import { LucideCheck, LucideRotateCcw } from '@lucide/angular';

import { CarConfigService } from '../../services/car-config-service';

import { DecalType } from '../../../../core/models/car-configuration';

import { CustomizationCarousel } from '../customization-carousel/customization-carousel';

interface DecalOption {
  id: DecalType;
  name: string;
  description: string;
}

interface DecalColor {
  name: string;
  hex: string;
}

@Component({
  selector: 'app-decal-selector',
  standalone: true,
  imports: [LucideCheck, LucideRotateCcw, CustomizationCarousel],
  templateUrl: './decal-selector.html',
})
export class DecalSelector {
  private readonly carConfig = inject(CarConfigService);

  readonly configuration = this.carConfig.configuration;

  // ==================================================
  // DECAL TYPES
  // ==================================================

  readonly decalTypes: readonly DecalOption[] = [
    {
      id: 'original',
      name: 'Original',
      description: 'No stripes',
    },
    {
      id: 'single',
      name: 'Single Stripe',
      description: 'Single racing stripe',
    },
    {
      id: 'double',
      name: 'Double Stripe',
      description: 'Twin racing stripes',
    },
  ];

  // ==================================================
  // DECAL COLORS
  // ==================================================

  readonly decalColors: readonly DecalColor[] = [
    {
      name: 'White',
      hex: '#FFFFFF',
    },
    {
      name: 'Black',
      hex: '#151515',
    },
    {
      name: 'Red',
      hex: '#C82026',
    },
    {
      name: 'Yellow',
      hex: '#F5C518',
    },
    {
      name: 'Blue',
      hex: '#174A91',
    },
    {
      name: 'British Racing Green',
      hex: '#164B35',
    },
    {
      name: 'Silver',
      hex: '#B9BDC3',
    },
    {
      name: 'Champagne',
      hex: '#C5B79C',
    },
  ];

  // ==================================================
  // COMPUTED STATE
  // ==================================================

  readonly selectedDecal = computed(() => {
    const decalType = this.configuration().decalType;

    return this.decalTypes.find((decal) => decal.id === decalType) ?? this.decalTypes[0];
  });

  readonly selectedDecalColor = computed(() => {
    const decalColor = this.configuration().decalColor.toLowerCase();

    return (
      this.decalColors.find((color) => color.hex.toLowerCase() === decalColor) ??
      this.decalColors[0]
    );
  });

  readonly selectedColorIndex = computed(() => {
    const index = this.decalColors.findIndex(
      (color) => color.hex.toLowerCase() === this.selectedDecalColor().hex.toLowerCase(),
    );

    return (index + 1).toString().padStart(2, '0');
  });

  readonly decalsEnabled = computed(() => this.configuration().decalType !== 'original');

  readonly isDefault = computed(
    () =>
      this.configuration().decalType === 'original' &&
      this.configuration().decalColor.toLowerCase() === '#ffffff',
  );

  // ==================================================
  // ACTIONS
  // ==================================================

  selectDecalType(type: DecalType): void {
    this.carConfig.setDecalType(type);
  }

  selectDecalColor(color: string): void {
    if (!this.decalsEnabled()) {
      return;
    }

    this.carConfig.setDecalColor(color);
  }

  reset(): void {
    this.carConfig.resetDecals();
  }
}
