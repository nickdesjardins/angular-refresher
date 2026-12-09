import { HttpClient, HttpContext, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivityLog } from '../activity-log/activity-log';
import { SKIP_ACTIVITY_LOG } from './http-context';
import { loggingInterceptor } from './logging-interceptor';

/** Request ids (#1, #2, ...) come from a module-level counter shared by all tests, so match any id. */
describe('loggingInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let log: ActivityLog;

  const messages = () => log.entries().map((entry) => entry.message);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([loggingInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    log = TestBed.inject(ActivityLog);
  });

  afterEach(() => httpTesting.verify());

  it('logs the request and the successful response with the same id', () => {
    http.get('/api/features', { params: { sort: 'name' } }).subscribe();
    httpTesting.expectOne('/api/features?sort=name').flush([]);

    const [sent, received] = log.entries();
    expect(sent).toMatchObject({ source: 'http', level: 'info' });
    expect(sent.message).toMatch(/^→ #\d+ GET \/api\/features\?sort=name$/);
    expect(received).toMatchObject({ source: 'http', level: 'success' });
    expect(received.message).toMatch(/^← #\d+ 200 in \d+ ms$/);
    expect(received.message.split(' ')[1]).toBe(sent.message.split(' ')[1]);
  });

  it('logs failures with their status code and still passes the error on', () => {
    let received: unknown;
    http.get('/api/glossary').subscribe({ error: (error: unknown) => (received = error) });
    httpTesting
      .expectOne('/api/glossary')
      .flush({ message: 'boom' }, { status: 500, statusText: 'Internal Server Error' });

    const last = log.entries().at(-1);
    expect(last?.level).toBe('error');
    expect(last?.message).toMatch(/^✕ #\d+ 500 in \d+ ms$/);
    expect(received).toBeInstanceOf(HttpErrorResponse);
  });

  it('logs a cancellation when the caller unsubscribes before the response', () => {
    const subscription = http.get('/api/echo').subscribe();
    subscription.unsubscribe();

    expect(httpTesting.expectOne('/api/echo').cancelled).toBe(true);
    const last = log.entries().at(-1);
    expect(last?.level).toBe('warn');
    expect(last?.message).toMatch(/^⨯ #\d+ cancelled after \d+ ms$/);
  });

  it('says when the request carries an Authorization header', () => {
    http.get('/api/admin/stats', { headers: { Authorization: 'Bearer demo.admin.Ada' } }).subscribe();
    httpTesting.expectOne('/api/admin/stats').flush({});

    expect(messages()[0]).toContain('(with Authorization header)');
  });

  it('skips requests marked with the SKIP_ACTIVITY_LOG context token', () => {
    http.get('/api/echo', { context: new HttpContext().set(SKIP_ACTIVITY_LOG, true) }).subscribe();
    httpTesting.expectOne('/api/echo').flush({ value: '', delayMs: 0 });

    expect(log.entries()).toEqual([]);
  });
});
