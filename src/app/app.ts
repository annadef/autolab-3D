import { Component, inject } from '@angular/core';

import { CarViewer } from './features/configurator/components/car-viewer/car-viewer';
import { ConfiguratorToolbar } from './features/configurator/components/configurator-toolbar/configurator-toolbar';
import { ConfiguratorPanel } from './features/configurator/components/configurator-panel/configurator-panel';
import { VehicleDetails } from './features/configurator/components/vehicle-details/vehicle-details';
import { PhotoModeButton } from './features/configurator/components/photo-mode-button/photo-mode-button';
import { VehicleNavigation } from './features/configurator/components/vehicle-navigation/vehicle-navigation';

import { ConfiguratorUiService } from './features/configurator/services/configurator-ui-service';
import { VehicleService } from './core/services/vehicle-service';
import { ViewerControlsHint } from './features/configurator/components/viewer-controls-hint/viewer-controls-hint';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CarViewer,
    ConfiguratorToolbar,
    ConfiguratorPanel,
    VehicleDetails,
    PhotoModeButton,
    VehicleNavigation,
    ViewerControlsHint,
  ],
  templateUrl: './app.html',
})
export class App {
  readonly ui = inject(ConfiguratorUiService);

  readonly vehicleService = inject(VehicleService);

  readonly selectedVehicle = this.vehicleService.selectedVehicle;
}
