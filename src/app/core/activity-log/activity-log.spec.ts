import { TestBed } from '@angular/core/testing';
import { ActivityLog, MAX_LOG_ENTRIES } from './activity-log';

/**
 * Service test. `@Service()` classes are root-provided automatically, so TestBed.inject() works
 * without listing any providers.
 */
describe('ActivityLog', () => {
  let log: ActivityLog;

  beforeEach(() => {
    log = TestBed.inject(ActivityLog);
  });

  it('starts empty', () => {
    expect(log.entries()).toEqual([]);
    expect(log.count()).toBe(0);
  });

  it('appends entries with increasing ids and a default "info" level', () => {
    log.add('router', 'first');
    log.add('http', 'second', 'error');

    const [first, second] = log.entries();
    expect(first).toMatchObject({ source: 'router', message: 'first', level: 'info' });
    expect(second).toMatchObject({ source: 'http', message: 'second', level: 'error' });
    expect(second.id).toBeGreaterThan(first.id);
    expect(log.count()).toBe(2);
  });

  it('exposes a new array reference after each update (immutable updates)', () => {
    const before = log.entries();
    log.add('app', 'hello');
    expect(log.entries()).not.toBe(before);
  });

  it('clears everything, or only the given sources', () => {
    log.add('http', 'a');
    log.add('guard', 'b');
    log.add('http', 'c');

    log.clear(['http']);
    expect(log.entries().map((entry) => entry.message)).toEqual(['b']);

    log.clear();
    expect(log.entries()).toEqual([]);
  });

  it(`keeps at most ${MAX_LOG_ENTRIES} entries, dropping the oldest`, () => {
    for (let i = 0; i < MAX_LOG_ENTRIES + 5; i++) {
      log.add('app', `entry ${i}`);
    }
    expect(log.count()).toBe(MAX_LOG_ENTRIES);
    expect(log.entries()[0].message).toBe('entry 5');
  });
});
