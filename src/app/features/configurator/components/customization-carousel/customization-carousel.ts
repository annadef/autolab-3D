import { Component, input } from '@angular/core';

@Component({
  selector: 'app-customization-carousel',
  standalone: true,
  templateUrl: './customization-carousel.html',
})
export class CustomizationCarousel {
  readonly slideCount = input.required<number>();

  readonly desktopColumns = input('lg:grid-cols-2');

  readonly ariaLabel = input('Customization options');
}
