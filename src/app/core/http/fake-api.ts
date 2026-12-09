import {
  AdminStats,
  AngularFeature,
  ApiError,
  EchoResponse,
  FeatureSort,
  GlossaryEntry,
  RegistrationResponse,
  UsernameAvailability,
} from './api-models';
import { ANGULAR_FEATURES, API_GLOSSARY, TAKEN_USERNAMES } from './fake-data';

/**
 * The fake "server": a pure function from request to reply, with no Angular dependency.
 * `fakeBackendInterceptor` adapts HttpClient requests to this shape and adds simulated latency.
 * Keeping it framework-free makes it trivial to unit test (see fake-api.spec.ts).
 *
 * The endpoint list is documented in api-models.ts.
 */
export interface FakeApiRequest {
  readonly method: string;
  /** Pathname only, e.g. `/api/features/signals`. */
  readonly path: string;
  readonly query: URLSearchParams;
  /** Value of the Authorization header, if any. */
  readonly authorization: string | null;
  readonly body: unknown;
}

export interface FakeApiReply {
  readonly status: number;
  readonly body: unknown;
  /** Overrides the simulated latency for this reply (used by /api/echo). */
  readonly delayMs?: number;
}

const FEATURE_BY_ID = /^\/api\/features\/([^/]+)$/;
const USERNAME = /^\/api\/usernames\/([^/]+)$/;
const MAX_ECHO_DELAY_MS = 5000;
const MAX_GLOSSARY_RESULTS = 20;

let registrationCount = 0;

export function handleFakeApiRequest(req: FakeApiRequest): FakeApiReply {
  const { method, path } = req;

  if (method === 'GET' && path === '/api/features') {
    return ok(listFeatures(req.query));
  }

  const featureMatch = FEATURE_BY_ID.exec(path);
  if (method === 'GET' && featureMatch) {
    const id = decodeURIComponent(featureMatch[1]);
    const feature = ANGULAR_FEATURES.find((f) => f.id === id);
    return feature ? ok(feature) : fail(404, `No Angular feature with id "${id}".`);
  }

  if (method === 'GET' && path === '/api/glossary') {
    const q = (req.query.get('q') ?? '').trim().toLowerCase();
    if (q === 'boom') {
      return fail(500, 'Simulated search failure (you searched for "boom").');
    }
    return ok(searchGlossary(q));
  }

  const usernameMatch = USERNAME.exec(path);
  if (method === 'GET' && usernameMatch) {
    const username = decodeURIComponent(usernameMatch[1]).trim();
    const availability: UsernameAvailability = { username, available: !isTaken(username) };
    return ok(availability);
  }

  if (method === 'POST' && path === '/api/registrations') {
    return register(req.body);
  }

  if (method === 'GET' && path === '/api/admin/stats') {
    return adminStats(req.authorization);
  }

  if (method === 'GET' && path === '/api/echo') {
    const delayMs = echoDelayMs(req.query);
    const echo: EchoResponse = { value: req.query.get('value') ?? '', delayMs };
    return { status: 200, body: echo, delayMs };
  }

  return fail(404, `The fake API has no endpoint for ${method} ${path}.`);
}

/**
 * The delay a `GET /api/echo` request asks for (`?delay=` in ms), clamped to 0–5000.
 * The fake backend also applies it to injected failures, so timing demos keep their timing.
 */
export function echoDelayMs(query: URLSearchParams): number {
  const requested = Number(query.get('delay') ?? 0);
  return Number.isFinite(requested) ? Math.min(Math.max(Math.round(requested), 0), MAX_ECHO_DELAY_MS) : 0;
}

function listFeatures(query: URLSearchParams): AngularFeature[] {
  const q = (query.get('q') ?? '').trim().toLowerCase();
  const category = (query.get('category') ?? '').trim().toLowerCase();
  const sort: FeatureSort = query.get('sort') === 'version' ? 'version' : 'name';

  return ANGULAR_FEATURES.filter((feature) => !category || feature.category.toLowerCase() === category)
    .filter(
      (feature) =>
        !q ||
        [feature.name, feature.summary, feature.replaces, feature.category].some((text) =>
          text.toLowerCase().includes(q),
        ),
    )
    .sort((a, b) =>
      sort === 'version'
        ? a.introduced - b.introduced || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name),
    );
}

function searchGlossary(q: string): GlossaryEntry[] {
  if (!q) {
    return [];
  }
  const matches = API_GLOSSARY.filter((entry) =>
    [entry.name, entry.summary, entry.pkg].some((text) => text.toLowerCase().includes(q)),
  );
  // Names that start with the query rank first ("sig" → signal() before "...design signals...").
  const startsWith = (entry: GlossaryEntry) =>
    entry.name.toLowerCase().replace(/^@/, '').startsWith(q.replace(/^@/, ''));
  return [...matches]
    .sort((a, b) => Number(startsWith(b)) - Number(startsWith(a)))
    .slice(0, MAX_GLOSSARY_RESULTS);
}

function isTaken(username: string): boolean {
  return TAKEN_USERNAMES.includes(username.toLowerCase());
}

function register(body: unknown): FakeApiReply {
  const username =
    typeof body === 'object' && body !== null && 'username' in body && typeof body.username === 'string'
      ? body.username.trim()
      : '';
  if (!username) {
    return fail(422, 'A username is required.', 'username');
  }
  // Usernames ending in "-race" pass the availability check but lose a race at submit time,
  // which lets the Forms lab demonstrate mapping server-side errors back onto a field.
  if (isTaken(username) || username.toLowerCase().endsWith('-race')) {
    return fail(409, `Sorry, "${username}" was registered by someone else a moment ago.`, 'username');
  }
  registrationCount += 1;
  const created: RegistrationResponse = { id: `reg-${registrationCount}`, username };
  return { status: 201, body: created };
}

function adminStats(authorization: string | null): FakeApiReply {
  const token = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : null;
  if (!token) {
    return fail(401, 'Sign in first: this endpoint needs an Authorization header.');
  }
  // Tokens look like "demo.<role>.<name>" (see AuthStore); "demo.expired" simulates an old session.
  // encodeURIComponent() leaves "." alone, so the name may contain dots:
  // rejoin everything after the role.
  const [prefix, role, ...nameParts] = token.split('.');
  const encodedName = nameParts.join('.');
  if (prefix !== 'demo' || role === 'expired' || !encodedName) {
    return fail(401, 'Your session has expired. Please sign in again.');
  }
  if (role !== 'admin') {
    return fail(403, 'You are signed in, but only admins can see these stats.');
  }
  const byCategory: Record<string, number> = {};
  for (const feature of ANGULAR_FEATURES) {
    byCategory[feature.category] = (byCategory[feature.category] ?? 0) + 1;
  }
  const stats: AdminStats = {
    totalFeatures: ANGULAR_FEATURES.length,
    byCategory,
    newestVersion: Math.max(...ANGULAR_FEATURES.map((f) => f.introduced)),
    generatedFor: decodeURIComponent(encodedName),
  };
  return ok(stats);
}

function ok(body: unknown): FakeApiReply {
  return { status: 200, body };
}

function fail(status: number, message: string, field?: string): FakeApiReply {
  const error: ApiError = field ? { message, field } : { message };
  return { status, body: error };
}
