import { Component, computed, input, output } from '@angular/core';

import { LucideCamera, LucideCheck, LucideCircleAlert } from '@lucide/angular';

@Component({
  selector: 'app-photo-mode-button',
  standalone: true,
  imports: [LucideCamera, LucideCheck, LucideCircleAlert],
  templateUrl: './photo-mode-button.html',
})
export class PhotoModeButton {
  readonly disabled = input(false);

  readonly isCapturing = input(false);

  readonly captureFeedback = input<'idle' | 'success' | 'error'>('idle');

  readonly capture = output<void>();

  readonly state = computed(() => {
    if (this.isCapturing()) {
      return 'loading';
    }

    return this.captureFeedback();
  });

  readonly label = computed(() => {
    switch (this.state()) {
      case 'loading':
        return 'Capturing...';

      case 'success':
        return 'Screenshot Captured';

      case 'error':
        return 'Capture Failed';

      default:
        return 'Capture Screenshot';
    }
  });

  captureScreenshot(): void {
    if (this.disabled() || this.isCapturing()) return;

    this.capture.emit();
  }
}
