import { TestBed } from '@angular/core/testing';
import { LESSON_COUNT, ProgressTracker } from './progress-tracker';

describe('ProgressTracker', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      // Override a dependency for this file: 4 lessons instead of the real 9.
      providers: [{ provide: LESSON_COUNT, useValue: 4 }],
    });
  });

  it('derives the percentage from the completed lessons', () => {
    const tracker = TestBed.inject(ProgressTracker);

    tracker.complete('signals');
    tracker.complete('signals'); // completing a lesson twice counts once
    tracker.complete('forms');

    expect(tracker.completed()).toBe(2);
    expect(tracker.percent()).toBe(50);
  });

  it('starts from zero again after reset()', () => {
    const tracker = TestBed.inject(ProgressTracker);
    tracker.complete('signals');

    tracker.reset();

    expect(tracker.percent()).toBe(0);
  });
});
