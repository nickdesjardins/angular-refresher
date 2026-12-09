import { AngularFeature, ApiError, GlossaryEntry } from './api-models';
import { FakeApiRequest, handleFakeApiRequest } from './fake-api';
import { ANGULAR_FEATURES } from './fake-data';

/** Plain unit tests: the fake API is a pure function, so no TestBed is needed. */
function request(overrides: Partial<FakeApiRequest> & Pick<FakeApiRequest, 'path'>): FakeApiRequest {
  return {
    method: 'GET',
    query: new URLSearchParams(),
    authorization: null,
    body: null,
    ...overrides,
  };
}

describe('handleFakeApiRequest', () => {
  it('lists features sorted by name by default, filtered by q and category', () => {
    const all = handleFakeApiRequest(request({ path: '/api/features' }));
    const names = (all.body as AngularFeature[]).map((f) => f.name);
    expect(all.status).toBe(200);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(names.length).toBe(ANGULAR_FEATURES.length);

    const filtered = handleFakeApiRequest(
      request({ path: '/api/features', query: new URLSearchParams({ q: 'signal', category: 'forms' }) }),
    );
    expect((filtered.body as AngularFeature[]).map((f) => f.id)).toEqual(['signal-forms']);
  });

  it('sorts features by the version that introduced them', () => {
    const reply = handleFakeApiRequest(
      request({ path: '/api/features', query: new URLSearchParams({ sort: 'version' }) }),
    );
    const versions = (reply.body as AngularFeature[]).map((f) => f.introduced);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
  });

  it('returns one feature by id, or 404', () => {
    expect(handleFakeApiRequest(request({ path: '/api/features/signals' })).status).toBe(200);
    const missing = handleFakeApiRequest(request({ path: '/api/features/nope' }));
    expect(missing.status).toBe(404);
    expect((missing.body as ApiError).message).toContain('nope');
  });

  it('searches the glossary, ranking names that start with the query first', () => {
    const reply = handleFakeApiRequest(
      request({ path: '/api/glossary', query: new URLSearchParams({ q: 'to' }) }),
    );
    // Unranked, '@Service()' ("...automatically...") would come first.
    const names = (reply.body as GlossaryEntry[]).map((entry) => entry.name);
    expect(names.slice(0, 2)).toEqual(['toSignal()', 'toObservable()']);
    expect(
      handleFakeApiRequest(request({ path: '/api/glossary', query: new URLSearchParams({ q: 'boom' }) }))
        .status,
    ).toBe(500);
  });

  it('reports username availability case-insensitively', () => {
    expect(handleFakeApiRequest(request({ path: '/api/usernames/Admin' })).body).toEqual({
      username: 'Admin',
      available: false,
    });
    expect(handleFakeApiRequest(request({ path: '/api/usernames/ada' })).body).toEqual({
      username: 'ada',
      available: true,
    });
  });

  it('registers users, rejecting taken and "-race" usernames with 409', () => {
    const post = (username: string) =>
      handleFakeApiRequest(request({ method: 'POST', path: '/api/registrations', body: { username } }));

    expect(post('ada').status).toBe(201);
    expect(post('angular').status).toBe(409);
    expect(post('ada-race')).toMatchObject({ status: 409, body: { field: 'username' } });
    expect(post('').status).toBe(422);
  });

  it('protects admin stats: 401 without a token, 403 for viewers, 200 for admins', () => {
    const stats = (authorization: string | null) =>
      handleFakeApiRequest(request({ path: '/api/admin/stats', authorization })).status;

    expect(stats(null)).toBe(401);
    expect(stats('Bearer demo.expired')).toBe(401);
    expect(stats('Bearer demo.viewer.ada')).toBe(403);
    expect(stats('Bearer demo.admin.ada')).toBe(200);
    expect(
      handleFakeApiRequest(request({ path: '/api/admin/stats', authorization: 'Bearer demo.admin..NET%20fan' })),
    ).toMatchObject({ status: 200, body: { generatedFor: '.NET fan' } });
    expect(stats('Bearer demo.viewer..NET%20fan')).toBe(403);
  });

  it('echoes values with a clamped delay', () => {
    const reply = handleFakeApiRequest(
      request({ path: '/api/echo', query: new URLSearchParams({ value: 'hi', delay: '99999' }) }),
    );
    expect(reply).toEqual({ status: 200, body: { value: 'hi', delayMs: 5000 }, delayMs: 5000 });
  });

  it('answers unknown endpoints with 404', () => {
    expect(handleFakeApiRequest(request({ path: '/api/unknown' })).status).toBe(404);
  });
});
