import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ActivityLog } from '../activity-log/activity-log';
import { AngularFeature } from './api-models';
import { fakeBackendInterceptor } from './fake-backend-interceptor';
import { HttpLabSettings } from './http-lab-settings';
import { retryInterceptor } from './retry-interceptor';

/** Resolves with the response body, or with the HttpErrorResponse if the request failed. */
function settle<T>(request: Promise<T>): Promise<T | HttpErrorResponse> {
  return request.catch((error: unknown) => {
    if (error instanceof HttpErrorResponse) {
      return error;
    }
    throw error;
  });
}

describe('fakeBackendInterceptor', () => {
  let http: HttpClient;
  let settings: HttpLabSettings;

  function configure(...interceptors: Parameters<typeof withInterceptors>[0]): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors(interceptors)), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    settings = TestBed.inject(HttpLabSettings);
  }

  afterEach(() => vi.useRealTimers());

  describe('on its own', () => {
    beforeEach(() => {
      configure(fakeBackendInterceptor);
      settings.latencyMs.set(0);
    });

    it('answers /api/ requests from the in-memory API', async () => {
      const features = await firstValueFrom(http.get<AngularFeature[]>('/api/features', { params: { category: 'routing' } }));

      expect(features.length).toBeGreaterThan(0);
      expect(features.every((feature) => feature.category === 'Routing')).toBe(true);
    });

    it('turns 4xx replies into HttpErrorResponse errors', async () => {
      const result = await settle(firstValueFrom(http.get('/api/features/does-not-exist')));

      expect(result).toBeInstanceOf(HttpErrorResponse);
      expect(result).toMatchObject({ status: 404, error: { message: 'No Angular feature with id "does-not-exist".' } });
    });

    it('passes other URLs on to the next handler (the real backend)', () => {
      const httpTesting = TestBed.inject(HttpTestingController);
      http.get('/assets/config.json').subscribe();

      httpTesting.expectOne('/assets/config.json').flush({});
      httpTesting.verify();
    });

    it('passes /api/ paths on other origins on to the next handler', () => {
      const httpTesting = TestBed.inject(HttpTestingController);
      http.get('https://other.example/api/features').subscribe();

      httpTesting.expectOne('https://other.example/api/features').flush([]);
      httpTesting.verify();
    });

    it('failure mode "once" fails the next request with 503, then switches itself off', async () => {
      settings.failureMode.set('once');

      const first = await settle(firstValueFrom(http.get('/api/features')));
      expect(first).toMatchObject({ status: 503 });
      expect(settings.failureMode()).toBe('off');
      expect(TestBed.inject(ActivityLog).entries()).toContainEqual(
        expect.objectContaining({ source: 'server', level: 'warn' }),
      );

      const second = await settle(firstValueFrom(http.get('/api/features')));
      expect(second).not.toBeInstanceOf(HttpErrorResponse);
    });

    it('failure mode "always" fails every request', async () => {
      settings.failureMode.set('always');

      for (let attempt = 0; attempt < 3; attempt++) {
        expect(await settle(firstValueFrom(http.get('/api/features')))).toMatchObject({ status: 503 });
      }
      expect(settings.failureMode()).toBe('always');
    });
  });

  it('waits for the simulated latency before answering', async () => {
    vi.useFakeTimers();
    configure(fakeBackendInterceptor);
    settings.latencyMs.set(500);
    let answered = false;
    http.get('/api/features').subscribe(() => (answered = true));

    await vi.advanceTimersByTimeAsync(499);
    expect(answered).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(answered).toBe(true);
  });

  it('an injected failure on /api/echo still waits for the delay the request asked for', async () => {
    vi.useFakeTimers();
    configure(fakeBackendInterceptor);
    settings.latencyMs.set(100);
    settings.failureMode.set('always');
    let failure: unknown = null;
    http.get('/api/echo', { params: { value: 'x', delay: 1200 } }).subscribe({ error: (e: unknown) => (failure = e) });

    await vi.advanceTimersByTimeAsync(1199);
    expect(failure).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(failure).toMatchObject({ status: 503, error: { message: expect.stringMatching(/^Simulated outage/) } });
  });

  describe('behind retryInterceptor (the order used in app.config.ts)', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      configure(retryInterceptor, fakeBackendInterceptor);
      settings.latencyMs.set(0);
    });

    it('a GET recovers from failure mode "once" thanks to one retry', async () => {
      settings.failureMode.set('once');
      const result = settle(firstValueFrom(http.get<AngularFeature[]>('/api/features')));

      await vi.advanceTimersByTimeAsync(1000);

      expect(await result).not.toBeInstanceOf(HttpErrorResponse);
    });

    it('failure mode "always" still reaches the caller once the retry is used up', async () => {
      settings.failureMode.set('always');
      const result = settle(firstValueFrom(http.get('/api/features')));

      await vi.advanceTimersByTimeAsync(1000);

      expect(await result).toMatchObject({ status: 503 });
    });
  });
});
