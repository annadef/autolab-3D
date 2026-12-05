import { Component, inject, HostListener } from '@angular/core';

import { ConfiguratorUiService } from '../../services/configurator-ui-service';

import { PaintSelector } from '../paint-selector/paint-selector';
import { WheelSelector } from '../wheel-selector/wheel-selector';
import { LightingSelector } from '../lighting-selector/lighting-selector';
import { WindowTintSelector } from '../window-tint-selector/window-tint-selector';
import { DecalSelector } from '../decal-selector/decal-selector';

@Component({
  selector: 'app-configurator-panel',
  standalone: true,
  imports: [PaintSelector, WheelSelector, LightingSelector, WindowTintSelector, DecalSelector],
  templateUrl: './configurator-panel.html',
})
export class ConfiguratorPanel {
  readonly ui = inject(ConfiguratorUiService);

  // ==================================================
  // KEYBOARD INTERACTION
  // ==================================================

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.ui.closePanel();
  }
}
