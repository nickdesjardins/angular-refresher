import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthStore } from '../auth/auth-store';
import { authTokenInterceptor } from './auth-token-interceptor';

/**
 * Interceptor test recipe: register ONLY the interceptor under test with withInterceptors(), and
 * replace the network with provideHttpClientTesting(). HttpTestingController then shows exactly
 * what the interceptor sent, and lets the test answer each request.
 */
describe('authTokenInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let auth: AuthStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authTokenInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthStore);
  });

  afterEach(() => httpTesting.verify());

  it('sends no Authorization header while signed out', () => {
    http.get('/api/features').subscribe();

    const req = httpTesting.expectOne('/api/features');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('adds the bearer token to /api/ requests while signed in', () => {
    auth.login('Ada', 'admin');
    http.get('/api/admin/stats').subscribe();

    const req = httpTesting.expectOne('/api/admin/stats');
    expect(req.request.headers.get('Authorization')).toBe('Bearer demo.admin.Ada');
    req.flush({});
  });

  it('sends the expired token after expireSession()', () => {
    auth.login('Ada');
    auth.expireSession();
    http.get('/api/admin/stats').subscribe();

    const req = httpTesting.expectOne('/api/admin/stats');
    expect(req.request.headers.get('Authorization')).toBe('Bearer demo.expired');
    req.flush({});
  });

  it('leaves non-API URLs alone, even while signed in', () => {
    auth.login('Ada');
    http.get('/assets/config.json').subscribe();

    const req = httpTesting.expectOne('/assets/config.json');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('never sends the token to another origin, even to an /api/ path', () => {
    auth.login('Ada', 'admin');
    http.get('https://other.example/api/admin/stats').subscribe();

    const req = httpTesting.expectOne('https://other.example/api/admin/stats');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
