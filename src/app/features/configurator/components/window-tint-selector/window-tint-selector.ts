import { Component, computed, inject } from '@angular/core';

import { LucideCheck, LucideRotateCcw } from '@lucide/angular';

import { CarConfigService } from '../../services/car-config-service';

import { WindowTint } from '../../../../core/models/car-configuration';

interface WindowTintOption {
  id: WindowTint;
  name: string;
  color: string;
  intensity: number;
}

@Component({
  selector: 'app-window-tint-selector',
  standalone: true,
  imports: [LucideCheck, LucideRotateCcw],
  templateUrl: './window-tint-selector.html',
})
export class WindowTintSelector {
  readonly configService = inject(CarConfigService);

  readonly configuration = this.configService.configuration;

  // Available tint levels

  readonly options: WindowTintOption[] = [
    {
      id: 'original',
      name: 'Original',
      color: '#CBD5DB',
      intensity: 0,
    },

    {
      id: 'light',
      name: 'Light',
      color: '#9BA5AC',
      intensity: 25,
    },

    {
      id: 'medium',
      name: 'Medium',
      color: '#646D75',
      intensity: 50,
    },

    {
      id: 'dark',
      name: 'Dark',
      color: '#353B40',
      intensity: 75,
    },

    {
      id: 'blackout',
      name: 'Blackout',
      color: '#151515',
      intensity: 95,
    },
  ];

  // Selected tint option

  readonly selectedOption = computed(() => {
    const tint = this.configuration().windowTint;

    return this.options.find((option) => option.id === tint) ?? this.options[0];
  });

  // Check default configuration

  readonly isDefault = computed(() => {
    return this.configuration().windowTint === 'original';
  });

  // Select window tint

  selectTint(tint: WindowTint): void {
    this.configService.setWindowTint(tint);
  }

  // Restore original windows

  reset(): void {
    this.configService.resetWindowTint();
  }
}
