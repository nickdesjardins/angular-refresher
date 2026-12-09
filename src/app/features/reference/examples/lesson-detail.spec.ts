import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LessonDetail } from './lesson-detail';

describe('LessonDetail (routed)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'lessons/:slug', component: LessonDetail }], withComponentInputBinding()),
      ],
    });
  });

  it('receives the path and query parameters as inputs', async () => {
    const harness = await RouterTestingHarness.create();

    const lesson = await harness.navigateByUrl('/lessons/signals?tab=quiz', LessonDetail);

    expect(lesson.slug()).toBe('signals');
    expect(harness.routeNativeElement?.textContent).toContain('Lesson: signals');
    expect(harness.routeNativeElement?.textContent).toContain('Tab: quiz');
  });

  it('updates the inputs when only the URL changes', async () => {
    const harness = await RouterTestingHarness.create('/lessons/signals?tab=quiz');

    await harness.navigateByUrl('/lessons/forms');

    expect(harness.routeNativeElement?.textContent).toContain('Lesson: forms');
    expect(harness.routeNativeElement?.textContent).not.toContain('Tab:');
  });
});
