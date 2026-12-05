import { Injectable, computed, signal } from '@angular/core';

import { Vehicle } from '../models/vehicle-model';
import { VEHICLES } from '../data/vehicles-data';

@Injectable({
  providedIn: 'root',
})
export class VehicleService {
  readonly vehicles = VEHICLES;

  readonly totalVehicles = this.vehicles.length;

  private readonly selectedIndex = signal(0);

  readonly currentIndex = this.selectedIndex.asReadonly();

  readonly selectedVehicle = computed(() => this.vehicles[this.selectedIndex()]);

  nextVehicle(): void {
    this.selectedIndex.update((index) => (index + 1) % this.totalVehicles);
  }

  previousVehicle(): void {
    this.selectedIndex.update((index) => (index - 1 + this.totalVehicles) % this.totalVehicles);
  }

  selectVehicle(id: string): void {
    const index = this.vehicles.findIndex((vehicle) => vehicle.id === id);

    if (index !== -1) {
      this.selectedIndex.set(index);
    }
  }

  getVehicles(): readonly Vehicle[] {
    return this.vehicles;
  }

  getVehicleById(id: string): Vehicle | undefined {
    return this.vehicles.find((vehicle) => vehicle.id === id);
  }
}
