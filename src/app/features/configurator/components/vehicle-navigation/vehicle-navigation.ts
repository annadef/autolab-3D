import { Component, inject } from '@angular/core';

import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';

import { VehicleService } from '../../../../core/services/vehicle-service';

@Component({
  selector: 'app-vehicle-navigation',
  standalone: true,
  imports: [LucideChevronLeft, LucideChevronRight],
  templateUrl: './vehicle-navigation.html',
})
export class VehicleNavigation {
  readonly vehicleService = inject(VehicleService);

  previous(): void {
    this.vehicleService.previousVehicle();
  }

  next(): void {
    this.vehicleService.nextVehicle();
  }
}
