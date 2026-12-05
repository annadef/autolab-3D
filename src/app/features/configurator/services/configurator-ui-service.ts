import { Injectable, computed, signal, DestroyRef, inject } from '@angular/core';

import { ConfiguratorCategory } from '../../../core/models/configurator-category';

type PanelPhase = 'closed' | 'opening' | 'open' | 'switching' | 'closing';

@Injectable({
  providedIn: 'root',
})
export class ConfiguratorUiService {
  private readonly destroyRef = inject(DestroyRef);

  // ==================================================
  // ANIMATION SETTINGS
  // ==================================================

  private readonly panelDuration = 250;

  private readonly categoryDuration = 200;

  // ==================================================
  // PRIVATE STATE
  // ==================================================

  private readonly category = signal<ConfiguratorCategory | null>(null);

  private readonly displayedCategory = signal<ConfiguratorCategory | null>(null);

  private readonly phase = signal<PanelPhase>('closed');

  private readonly visible = signal(false);

  private readonly contentVisible = signal(true);

  private animationTimer: ReturnType<typeof setTimeout> | null = null;

  private animationFrame: number | null = null;

  // ==================================================
  // PUBLIC STATE
  // ==================================================

  readonly activeCategory = this.category.asReadonly();

  readonly renderedCategory = this.displayedCategory.asReadonly();

  readonly panelPhase = this.phase.asReadonly();

  readonly isPanelVisible = this.visible.asReadonly();

  readonly isContentVisible = this.contentVisible.asReadonly();

  // Mantiene il layout riservato al pannello
  // fino al termine dell'animazione di chiusura.

  readonly isPanelOpen = computed(() => this.phase() !== 'closed');

  // ==================================================
  // CONSTRUCTOR
  // ==================================================

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.cancelPendingAnimation();
    });
  }

  // ==================================================
  // CATEGORY INTERACTION
  // ==================================================

  toggleCategory(category: ConfiguratorCategory): void {
    if (this.activeCategory() === category) {
      this.closePanel();
      return;
    }

    this.openPanel(category);
  }

  // ==================================================
  // OPEN PANEL
  // ==================================================

  private openPanel(category: ConfiguratorCategory): void {
    const currentPhase = this.phase();

    this.cancelPendingAnimation();

    this.category.set(category);

    // Reduced motion

    if (this.prefersReducedMotion()) {
      this.displayedCategory.set(category);
      this.visible.set(true);
      this.contentVisible.set(true);
      this.phase.set('open');

      return;
    }

    // First opening

    if (currentPhase === 'closed') {
      this.displayedCategory.set(category);

      this.contentVisible.set(true);

      this.visible.set(false);

      this.phase.set('opening');

      // Wait until the initial hidden state
      // has been rendered by the browser.

      this.animationFrame = requestAnimationFrame(() => {
        this.animationFrame = requestAnimationFrame(() => {
          this.animationFrame = null;

          this.visible.set(true);

          this.scheduleAnimation(() => {
            this.phase.set('open');
          }, this.panelDuration);
        });
      });

      return;
    }

    // Reopen while closing or opening

    if (currentPhase === 'closing' || currentPhase === 'opening') {
      this.displayedCategory.set(category);

      this.contentVisible.set(true);

      this.visible.set(true);

      this.phase.set('opening');

      this.scheduleAnimation(() => {
        this.phase.set('open');
      }, this.panelDuration);

      return;
    }

    // Switch existing category

    this.switchCategory(category);
  }

  // ==================================================
  // SWITCH CATEGORY
  // ==================================================

  private switchCategory(category: ConfiguratorCategory): void {
    this.phase.set('switching');

    this.visible.set(true);

    this.contentVisible.set(false);

    // Fade out current content.

    this.scheduleAnimation(() => {
      this.displayedCategory.set(category);

      // Fade in new content.

      this.animationFrame = requestAnimationFrame(() => {
        this.animationFrame = requestAnimationFrame(() => {
          this.animationFrame = null;

          this.contentVisible.set(true);

          this.scheduleAnimation(() => {
            this.phase.set('open');
          }, this.categoryDuration);
        });
      });
    }, this.categoryDuration / 2);
  }

  // ==================================================
  // CLOSE PANEL
  // ==================================================

  closePanel(): void {
    if (this.phase() === 'closed' || this.phase() === 'closing') {
      return;
    }

    this.cancelPendingAnimation();

    this.category.set(null);

    // Reduced motion

    if (this.prefersReducedMotion()) {
      this.finishClosing();

      return;
    }

    // Keep the content mounted during exit.

    this.phase.set('closing');

    this.visible.set(false);

    this.contentVisible.set(true);

    this.scheduleAnimation(() => {
      this.finishClosing();
    }, this.panelDuration);
  }

  // ==================================================
  // FINISH CLOSING
  // ==================================================

  private finishClosing(): void {
    this.visible.set(false);

    this.displayedCategory.set(null);

    this.contentVisible.set(true);

    this.phase.set('closed');
  }

  // ==================================================
  // ANIMATION HELPERS
  // ==================================================

  private scheduleAnimation(callback: () => void, duration: number): void {
    this.animationTimer = setTimeout(() => {
      this.animationTimer = null;

      callback();
    }, duration);
  }

  private cancelPendingAnimation(): void {
    if (this.animationTimer !== null) {
      clearTimeout(this.animationTimer);

      this.animationTimer = null;
    }

    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);

      this.animationFrame = null;
    }
  }

  // ==================================================
  // ACCESSIBILITY
  // ==================================================

  private prefersReducedMotion(): boolean {
    return (
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
}
