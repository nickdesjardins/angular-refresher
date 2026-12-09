import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivityLog } from '../activity-log/activity-log';
import { AuthStore } from '../auth/auth-store';
import { unauthorizedInterceptor } from './unauthorized-interceptor';

describe('unauthorizedInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let auth: AuthStore;
  let log: ActivityLog;

  /** Sends a GET, answers it with `status`, and returns what the caller received. */
  function respondWith(status: number, statusText: string): unknown {
    let received: unknown;
    http.get('/api/admin/stats').subscribe({
      next: (value) => (received = value),
      error: (error: unknown) => (received = error),
    });
    httpTesting.expectOne('/api/admin/stats').flush({ message: statusText }, { status, statusText });
    return received;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([unauthorizedInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthStore);
    log = TestBed.inject(ActivityLog);
  });

  afterEach(() => httpTesting.verify());

  it('signs the user out on a 401 and re-throws the error to the caller', () => {
    auth.login('Ada');

    const received = respondWith(401, 'Unauthorized');

    expect(auth.isLoggedIn()).toBe(false);
    expect(received).toBeInstanceOf(HttpErrorResponse);
    expect(received).toMatchObject({ status: 401 });
    expect(log.entries()).toContainEqual(
      expect.objectContaining({ source: 'http', level: 'warn', message: expect.stringContaining('clearing the session') }),
    );
  });

  it('keeps the session on other errors, such as 403', () => {
    auth.login('Ada');

    const received = respondWith(403, 'Forbidden');

    expect(auth.isLoggedIn()).toBe(true);
    expect(received).toMatchObject({ status: 403 });
  });

  it('only passes the 401 on when nobody is signed in', () => {
    const received = respondWith(401, 'Unauthorized');

    expect(received).toMatchObject({ status: 401 });
    expect(log.entries().filter((entry) => entry.source === 'http')).toEqual([]);
  });

  it('ignores a late 401 for a session replaced while the request was in flight', () => {
    auth.login('Ada');
    auth.expireSession();
    let received: unknown;
    http.get('/api/admin/stats').subscribe({ error: (error: unknown) => (received = error) });
    auth.login('Grace', 'admin');
    httpTesting
      .expectOne('/api/admin/stats')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    expect(received).toMatchObject({ status: 401 });
    expect(auth.user()).toEqual({ name: 'Grace', role: 'admin' });
    expect(log.entries().filter((entry) => entry.source === 'http')).toEqual([]);
  });

  it('ignores a late 401 for a request sent while signed out', () => {
    http.get('/api/admin/stats').subscribe({ error: () => undefined });
    auth.login('Grace', 'admin');
    httpTesting
      .expectOne('/api/admin/stats')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(true);
  });
});
