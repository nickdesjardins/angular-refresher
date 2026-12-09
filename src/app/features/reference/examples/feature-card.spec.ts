import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FeatureCard } from './feature-card';

describe('FeatureCard (httpResource)', () => {
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('shows the feature once the request is answered', async () => {
    const fixture = TestBed.createComponent(FeatureCard);
    fixture.componentRef.setInput('featureId', 'signals');
    // Not whenStable() yet: an unanswered request keeps the app unstable, so it would never
    // resolve. TestBed.tick() renders synchronously, which also sends the resource's request.
    TestBed.tick();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Loading');

    httpTesting
      .expectOne('/api/features/signals')
      .flush({ name: 'Signals', summary: 'Reactive values.' });
    await fixture.whenStable();

    expect(el.querySelector('h3')?.textContent).toContain('Signals');
  });

  it('renders the error state for a failed request', async () => {
    const fixture = TestBed.createComponent(FeatureCard);
    fixture.componentRef.setInput('featureId', 'nope');
    TestBed.tick();

    httpTesting
      .expectOne('/api/features/nope')
      .flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('nope');
  });
});
