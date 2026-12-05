import { Component, computed, inject } from '@angular/core';

import { LucideRotate3d, LucideZoomIn, LucideCarFront } from '@lucide/angular';

import { VehicleService } from '../../../../core/services/vehicle-service';

@Component({
  selector: 'app-viewer-controls-hint',
  standalone: true,
  imports: [LucideRotate3d, LucideZoomIn, LucideCarFront],
  templateUrl: './viewer-controls-hint.html',
})
export class ViewerControlsHint {
  private readonly vehicleService = inject(VehicleService);

  readonly modelCounter = computed(() => {
    const current = this.vehicleService.currentIndex() + 1;
    const total = this.vehicleService.totalVehicles;

    return `${String(current).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  });
}
