import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AngularFeature } from '../../../core/http/api-models';
import { FeatureClient } from './feature-client';

const SIGNALS: AngularFeature = {
  id: 'signals',
  name: 'Signals: signal() and computed()',
  category: 'Reactivity',
  introduced: 16,
  stable: 17,
  summary: 'Fine-grained reactive values that tell Angular exactly which views need refreshing.',
  replaces: 'Zone.js dirty checking and BehaviorSubject-based state',
};

describe('FeatureClient', () => {
  let httpTesting: HttpTestingController;
  let client: FeatureClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // Order matters: the testing backend replaces the real one.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    client = TestBed.inject(FeatureClient);
  });

  // Fails the test if a request was made that no test expected (or one was never answered).
  afterEach(() => httpTesting.verify());

  it('GETs one feature by id', () => {
    let result: AngularFeature | undefined;
    client.getFeature('signals').subscribe((feature) => (result = feature));

    const request = httpTesting.expectOne('/api/features/signals');
    expect(request.request.method).toBe('GET');
    request.flush(SIGNALS);

    expect(result).toEqual(SIGNALS);
  });

  it('sends the search text as a query parameter', () => {
    client.search('signal forms').subscribe();

    const request = httpTesting.expectOne((req) => req.url === '/api/features');
    expect(request.request.params.get('q')).toBe('signal forms');
    request.flush([]);
  });

  it('reports server errors as HttpErrorResponse', () => {
    let status = 0;
    client.getFeature('nope').subscribe({
      error: (error: HttpErrorResponse) => (status = error.status),
    });

    httpTesting
      .expectOne('/api/features/nope')
      .flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });

    expect(status).toBe(404);
  });
});
