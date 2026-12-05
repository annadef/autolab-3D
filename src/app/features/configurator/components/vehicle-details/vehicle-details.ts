import { Component, computed, effect, inject, input, signal } from '@angular/core';

import { LucideZap, LucideTimer, LucideGauge } from '@lucide/angular';

import { VehicleService } from '../../../../core/services/vehicle-service';

@Component({
  selector: 'app-vehicle-details',
  standalone: true,
  imports: [LucideZap, LucideTimer, LucideGauge],
  templateUrl: './vehicle-details.html',
})
export class VehicleDetails {
  private readonly vehicleService = inject(VehicleService);

  // ==================================================
  // INPUTS
  // ==================================================

  readonly isLoading = input(true);

  readonly hasLoadingError = input(false);

  // ==================================================
  // ANIMATION SETTINGS
  // ==================================================

  private readonly animationDuration = 1200;

  private readonly animationDelay = 150;

  // ==================================================
  // ANIMATED VALUES
  // ==================================================

  private readonly animatedValues = signal({
    power: 0,
    acceleration: 0,
    topSpeed: 0,
  });

  // ==================================================
  // PERFORMANCE DETAILS
  // ==================================================

  readonly details = computed(() => {
    const performance = this.vehicleService.selectedVehicle().performance;

    const animated = this.animatedValues();

    return [
      {
        id: 'power',

        value: performance ? Math.round(animated.power).toString() : '—',

        finalValue: performance ? performance.power.toString() : '—',

        unit: 'PS',
        label: 'Power',
      },

      {
        id: 'acceleration',

        value: performance ? animated.acceleration.toFixed(1) : '—',

        finalValue: performance ? performance.acceleration.toFixed(1) : '—',

        unit: 's',
        label: '0–100 km/h',
      },

      {
        id: 'speed',

        value: performance ? Math.round(animated.topSpeed).toString() : '—',

        finalValue: performance ? performance.topSpeed.toString() : '—',

        unit: 'km/h',
        label: 'Top speed',
      },
    ];
  });

  // ==================================================
  // VEHICLE LOADING EFFECT
  // ==================================================

  constructor() {
    effect((onCleanup) => {
      const vehicle = this.vehicleService.selectedVehicle();

      const performance = vehicle.performance;

      const loading = this.isLoading();

      const loadingError = this.hasLoadingError();

      let animationFrame: number | null = null;

      let animationTimeout: ReturnType<typeof setTimeout> | null = null;

      // ==================================================
      // CLEANUP
      // ==================================================

      onCleanup(() => {
        if (animationFrame !== null) {
          cancelAnimationFrame(animationFrame);
        }

        if (animationTimeout !== null) {
          clearTimeout(animationTimeout);
        }
      });

      // ==================================================
      // RESET ANIMATED VALUES
      // ==================================================

      this.animatedValues.set({
        power: 0,
        acceleration: 0,
        topSpeed: 0,
      });

      // ==================================================
      // WAIT FOR VEHICLE LOADING
      // ==================================================

      if (loading || !performance) {
        return;
      }

      // ==================================================
      // LOADING ERROR
      // ==================================================

      if (loadingError) {
        this.animatedValues.set({
          power: performance.power,
          acceleration: performance.acceleration,
          topSpeed: performance.topSpeed,
        });

        return;
      }

      // ==================================================
      // REDUCED MOTION
      // ==================================================

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) {
        this.animatedValues.set({
          power: performance.power,
          acceleration: performance.acceleration,
          topSpeed: performance.topSpeed,
        });

        return;
      }

      // ==================================================
      // WAIT FOR RENDERING STABILIZATION
      // ==================================================

      animationTimeout = setTimeout(() => {
        animationTimeout = null;

        let startTime: number | null = null;

        // ==================================================
        // COUNT-UP ANIMATION
        // ==================================================

        const animate = (currentTime: number): void => {
          if (startTime === null) {
            startTime = currentTime;
          }

          // Calculate animation progress

          const elapsed = currentTime - startTime;

          const progress = Math.min(elapsed / this.animationDuration, 1);

          // Ease-out cubic

          const easedProgress = 1 - Math.pow(1 - progress, 3);

          // Update performance metrics

          this.animatedValues.set({
            power: performance.power * easedProgress,

            acceleration: performance.acceleration * easedProgress,

            topSpeed: performance.topSpeed * easedProgress,
          });

          // Continue animation

          if (progress < 1) {
            animationFrame = requestAnimationFrame(animate);
          } else {
            // Ensure exact final values

            this.animatedValues.set({
              power: performance.power,
              acceleration: performance.acceleration,
              topSpeed: performance.topSpeed,
            });

            animationFrame = null;
          }
        };

        // Start count-up animation

        animationFrame = requestAnimationFrame(animate);
      }, this.animationDelay);
    });
  }
}
