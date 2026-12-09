import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { firstValueFrom, isObservable } from 'rxjs';
import { AngularFeature } from '../../../core/http/api-models';
import { featureResolver, featureTitleResolver } from './feature-resolver';

const SIGNALS: AngularFeature = {
  id: 'signals',
  name: 'Signals: signal() and computed()',
  category: 'Reactivity',
  introduced: 16,
  stable: 17,
  summary: 'Reactive values.',
  replaces: 'Subjects in services',
};

/** The resolvers only read `paramMap`; a real snapshot is created by the router. */
function routeWithId(id: string): ActivatedRouteSnapshot {
  return { paramMap: convertToParamMap({ id }) } as ActivatedRouteSnapshot;
}

const state = {} as RouterStateSnapshot;

describe('featureResolver', () => {
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => httpTesting.verify());

  /** Runs the resolver the way the router does (in an injection context) and awaits its value. */
  function resolve(id: string): Promise<unknown> {
    const result = TestBed.runInInjectionContext(() => featureResolver(routeWithId(id), state));
    if (!isObservable(result)) {
      throw new Error('featureResolver should return an Observable');
    }
    return firstValueFrom(result);
  }

  it('resolves with the feature returned by GET /api/features/:id', async () => {
    const resolved = resolve('signals');

    httpTesting.expectOne('/api/features/signals').flush(SIGNALS);

    expect(await resolved).toEqual(SIGNALS);
  });

  it('turns a 404 into a RedirectCommand to the list with ?missing=<id>', async () => {
    const resolved = resolve('nope');

    httpTesting
      .expectOne('/api/features/nope')
      .flush({ message: 'No Angular feature with id "nope".' }, { status: 404, statusText: 'Not Found' });

    const result = await resolved;
    expect(result).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((result as RedirectCommand).redirectTo)).toBe('/routing/features?missing=nope');
  });

  it('redirects with ?failed=<id> for any other error', async () => {
    const resolved = resolve('signals');

    httpTesting
      .expectOne('/api/features/signals')
      .flush({ message: 'Simulated outage' }, { status: 503, statusText: 'Service Unavailable' });

    const result = await resolved;
    expect(result).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((result as RedirectCommand).redirectTo)).toBe('/routing/features?failed=signals');
  });

  it('encodes the id before putting it in the request URL', async () => {
    const resolved = resolve('a/b');

    httpTesting.expectOne('/api/features/a%2Fb').flush(SIGNALS);

    await resolved;
  });
});

describe('featureTitleResolver', () => {
  it('builds the page title from the :id param, without waiting for featureResolver', () => {
    expect(featureTitleResolver(routeWithId('signals'), state)).toBe('Feature "signals" · Routing lab');
  });
});
