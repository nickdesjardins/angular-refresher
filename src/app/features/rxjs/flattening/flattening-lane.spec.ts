import { map, Subscription, throwError, timer } from 'rxjs';
import { FlatteningLane, FlatteningOperator, LaneRequest, LaneSend, LaneStatus } from './flattening-lane';

/**
 * Plain unit tests, no TestBed: the lane gets a fake `send` built on RxJS `timer()`, and Vitest's
 * fake timers move time forward deterministically (RxJS schedules with setInterval and reads
 * Date.now(), both of which are faked).
 */
describe('FlatteningLane', () => {
  /** The playground's delays: #1 takes 1200 ms, #2 400 ms, #3 800 ms. */
  const REQUESTS: readonly LaneRequest[] = [
    { id: 1, delayMs: 1200 },
    { id: 2, delayMs: 400 },
    { id: 3, delayMs: 800 },
  ];
  const fakeSend: LaneSend = (request) => timer(request.delayMs).pipe(map(() => request.id));

  let subscription: Subscription | undefined;
  let start = 0;

  beforeEach(() => {
    vi.useFakeTimers();
    start = Date.now();
  });

  afterEach(() => {
    subscription?.unsubscribe();
    vi.useRealTimers();
  });

  function createLane(operator: FlatteningOperator, send: LaneSend = fakeSend): FlatteningLane {
    const lane = new FlatteningLane(operator, send, () => Date.now() - start);
    subscription = lane.run$.subscribe();
    return lane;
  }

  function statuses(lane: FlatteningLane): LaneStatus[] {
    return lane.entries().map((entry) => entry.status);
  }

  /** Three quick clicks, 100 ms apart. Returns what each push() reported immediately. */
  function burst(lane: FlatteningLane): LaneStatus[] {
    return REQUESTS.map((request) => {
      const immediate = lane.push(request);
      vi.advanceTimersByTime(100);
      return immediate;
    });
  }

  it('switchMap cancels the previous request, so only the latest one completes', () => {
    const lane = createLane('switchMap');

    expect(burst(lane)).toEqual(['running', 'running', 'running']);
    expect(statuses(lane)).toEqual(['cancelled', 'cancelled', 'running']);

    vi.advanceTimersByTime(800);
    expect(statuses(lane)).toEqual(['cancelled', 'cancelled', 'completed']);
    expect(lane.arrivalOrder()).toEqual([3]);
  });

  it('mergeMap runs requests in parallel, so responses arrive out of order', () => {
    const lane = createLane('mergeMap');

    expect(burst(lane)).toEqual(['running', 'running', 'running']);
    vi.advanceTimersByTime(2000);

    expect(statuses(lane)).toEqual(['completed', 'completed', 'completed']);
    // #2 (sent at 100 ms, 400 ms long) beats #3 (200 + 800) which beats #1 (0 + 1200).
    expect(lane.arrivalOrder()).toEqual([2, 3, 1]);
  });

  it('concatMap queues requests and runs them one at a time, in order', () => {
    const lane = createLane('concatMap');

    expect(burst(lane)).toEqual(['running', 'queued', 'queued']);

    vi.advanceTimersByTime(900); // t = 1200 ms: #1 done, #2 starts
    expect(statuses(lane)).toEqual(['completed', 'running', 'queued']);
    expect(lane.entries()[1]).toMatchObject({ sentAt: 100, startedAt: 1200 });

    vi.advanceTimersByTime(1200); // t = 2400 ms: #2 done at 1600, #3 done at 2400
    expect(statuses(lane)).toEqual(['completed', 'completed', 'completed']);
    expect(lane.entries()[2]).toMatchObject({ startedAt: 1600, endedAt: 2400 });
    expect(lane.arrivalOrder()).toEqual([1, 2, 3]);
  });

  it('exhaustMap ignores requests while one is running, then accepts new ones', () => {
    const lane = createLane('exhaustMap');

    expect(burst(lane)).toEqual(['running', 'ignored', 'ignored']);

    vi.advanceTimersByTime(900);
    expect(statuses(lane)).toEqual(['completed', 'ignored', 'ignored']);
    expect(lane.push({ id: 4, delayMs: 400 })).toBe('running');
  });

  it('marks a failed request as failed and keeps the lane working', () => {
    const lane = createLane('concatMap', (request) =>
      request.id === 1 ? throwError(() => new Error('503 Service Unavailable')) : fakeSend(request),
    );

    expect(lane.push(REQUESTS[0])).toBe('failed');
    expect(lane.push(REQUESTS[1])).toBe('running');

    vi.advanceTimersByTime(400);
    expect(statuses(lane)).toEqual(['failed', 'completed']);
  });

  it('cancels whatever is in flight when run$ is unsubscribed, and clear() empties the lane', () => {
    const lane = createLane('mergeMap');
    lane.push(REQUESTS[0]);
    lane.push(REQUESTS[1]);

    subscription?.unsubscribe();
    expect(statuses(lane)).toEqual(['cancelled', 'cancelled']);

    lane.clear();
    expect(lane.entries()).toEqual([]);
  });
});
