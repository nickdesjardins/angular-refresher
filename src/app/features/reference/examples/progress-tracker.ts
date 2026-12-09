import { computed, inject, InjectionToken, Service, signal } from '@angular/core';

/**
 * How many lessons the course has. A token created with a `factory` is provided in the root
 * injector automatically, and any `providers` array can override it (tests do exactly that).
 */
export const LESSON_COUNT = new InjectionToken<number>('LESSON_COUNT', { factory: () => 9 });

/**
 * Testing-guide example: a root service with signal state and one injected dependency.
 * Tested in progress-tracker.spec.ts through `TestBed.inject()`.
 */
@Service()
export class ProgressTracker {
  private readonly lessonCount = inject(LESSON_COUNT);
  private readonly done = signal<ReadonlySet<string>>(new Set());

  readonly completed = computed(() => this.done().size);
  readonly percent = computed(() => Math.round((this.completed() / this.lessonCount) * 100));

  complete(lessonId: string): void {
    // Immutable update: a new Set, so computed() consumers see a new value.
    this.done.update((ids) => new Set(ids).add(lessonId));
  }

  reset(): void {
    this.done.set(new Set());
  }
}
