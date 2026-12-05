import { Component, computed, inject } from '@angular/core';

import {
  LucidePalette,
  LucideCircleDot,
  LucideLightbulb,
  LucideSunDim,
  LucideLayers,
} from '@lucide/angular';

import { ConfiguratorUiService } from '../../services/configurator-ui-service';

import { ConfiguratorCategory } from '../../../../core/models/configurator-category';

@Component({
  selector: 'app-configurator-toolbar',
  standalone: true,
  imports: [LucidePalette, LucideCircleDot, LucideLightbulb, LucideSunDim, LucideLayers],
  templateUrl: './configurator-toolbar.html',
})
export class ConfiguratorToolbar {
  readonly ui = inject(ConfiguratorUiService);

  readonly categories: {
    id: ConfiguratorCategory;
    label: string;
  }[] = [
    {
      id: 'paint',
      label: 'Paint',
    },
    {
      id: 'wheels',
      label: 'Wheels',
    },
    {
      id: 'lighting',
      label: 'Lighting',
    },
    {
      id: 'window-tint',
      label: 'Window Tint',
    },
    {
      id: 'decals',
      label: 'Decals',
    },
  ];

  readonly activeIndex = computed(() => {
    const activeCategory = this.ui.activeCategory();

    return this.categories.findIndex((category) => category.id === activeCategory);
  });

  readonly notchPosition = computed(() => {
    const index = this.activeIndex();

    if (index === -1) {
      return 50;
    }

    return ((index + 0.5) / this.categories.length) * 100;
  });

  selectCategory(category: ConfiguratorCategory): void {
    this.ui.toggleCategory(category);
  }
}
