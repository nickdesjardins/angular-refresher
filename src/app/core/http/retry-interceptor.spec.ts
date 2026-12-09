import { HttpClient, HttpContext, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivityLog } from '../activity-log/activity-log';
import { MAX_RETRIES } from './http-context';
import { retryInterceptor } from './retry-interceptor';

/**
 * The retry delay is an RxJS timer, so the test controls time with Vitest's fake timers
 * (fakeAsync()/tick() need zone.js, which this zoneless app does not install).
 */
describe('retryInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  const unavailable = { status: 503, statusText: 'Service Unavailable' };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([retryInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    httpTesting.verify();
  });

  it('retries a GET once after a 503, after a short delay, and then succeeds', () => {
    let result: unknown;
    http.get('/api/features').subscribe((value) => (result = value));

    httpTesting.expectOne('/api/features').flush({ message: 'down' }, unavailable);
    vi.advanceTimersByTime(299);
    httpTesting.expectNone('/api/features');
    vi.advanceTimersByTime(1);
    httpTesting.expectOne('/api/features').flush(['ok']);

    expect(result).toEqual(['ok']);
    expect(TestBed.inject(ActivityLog).entries().map((entry) => entry.message)).toEqual([
      '↻ Retry 1/1 for GET /api/features after 503',
    ]);
  });

  it('gives up after MAX_RETRIES attempts and reports the last error', () => {
    let error: unknown;
    http.get('/api/features').subscribe({ error: (e: unknown) => (error = e) });

    httpTesting.expectOne('/api/features').flush({ message: 'down' }, unavailable);
    vi.advanceTimersByTime(300);
    httpTesting.expectOne('/api/features').flush({ message: 'still down' }, unavailable);

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect(error).toMatchObject({ status: 503, error: { message: 'still down' } });
  });

  it('also retries network errors (status 0)', () => {
    let result: unknown;
    http.get('/api/features').subscribe((value) => (result = value));

    httpTesting.expectOne('/api/features').error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });
    vi.advanceTimersByTime(300);
    httpTesting.expectOne('/api/features').flush([]);

    expect(result).toEqual([]);
  });

  it('never retries a POST: repeating it could create a duplicate', () => {
    let error: unknown;
    http.post('/api/registrations', { username: 'ada' }).subscribe({ error: (e: unknown) => (error = e) });

    httpTesting.expectOne('/api/registrations').flush({ message: 'down' }, unavailable);
    vi.advanceTimersByTime(1000);
    httpTesting.expectNone('/api/registrations');

    expect(error).toMatchObject({ status: 503 });
  });

  it('never retries 4xx errors: asking again would not help', () => {
    let error: unknown;
    http.get('/api/features/nope').subscribe({ error: (e: unknown) => (error = e) });

    httpTesting.expectOne('/api/features/nope').flush({ message: 'missing' }, { status: 404, statusText: 'Not Found' });
    vi.advanceTimersByTime(1000);
    httpTesting.expectNone('/api/features/nope');

    expect(error).toMatchObject({ status: 404 });
  });

  it('reads the retry budget from the MAX_RETRIES context token', () => {
    let error: unknown;
    http
      .get('/api/features', { context: new HttpContext().set(MAX_RETRIES, 0) })
      .subscribe({ error: (e: unknown) => (error = e) });

    httpTesting.expectOne('/api/features').flush({ message: 'down' }, unavailable);
    vi.advanceTimersByTime(1000);
    httpTesting.expectNone('/api/features');
    expect(error).toMatchObject({ status: 503 });
  });

  it('waits longer before each further retry', () => {
    let result: unknown;
    http
      .get('/api/features', { context: new HttpContext().set(MAX_RETRIES, 2) })
      .subscribe((value) => (result = value));

    httpTesting.expectOne('/api/features').flush({ message: 'down' }, unavailable);
    vi.advanceTimersByTime(300);
    httpTesting.expectOne('/api/features').flush({ message: 'down' }, unavailable);
    vi.advanceTimersByTime(599);
    httpTesting.expectNone('/api/features');
    vi.advanceTimersByTime(1);
    httpTesting.expectOne('/api/features').flush(['third time lucky']);

    expect(result).toEqual(['third time lucky']);
  });
});
