import {
  GuardsCheckEnd,
  GuardsCheckStart,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  ResolveEnd,
  RouterStateSnapshot,
} from '@angular/router';
import { describeRouterEvent } from './router-event-log';

describe('describeRouterEvent', () => {
  const state = {} as RouterStateSnapshot;

  it('describes the start and end of a navigation', () => {
    expect(describeRouterEvent(new NavigationStart(1, '/routing/features'))).toEqual({
      message: 'NavigationStart #1 /routing/features',
      level: 'info',
    });
    expect(describeRouterEvent(new NavigationStart(2, '/routing/admin', 'popstate'))?.message).toBe(
      'NavigationStart #2 /routing/admin (browser back/forward)',
    );
    // NavigationEnd reports the URL after redirects, e.g. after featureResolver's RedirectCommand.
    expect(
      describeRouterEvent(new NavigationEnd(3, '/routing/features/nope', '/routing/features?missing=nope')),
    ).toEqual({ message: 'NavigationEnd #3 /routing/features?missing=nope', level: 'success' });
  });

  it('describes the guard and resolver phases', () => {
    expect(describeRouterEvent(new GuardsCheckEnd(4, '/a', '/a', state, true))).toEqual({
      message: 'GuardsCheckEnd #4: guards passed',
      level: 'info',
    });
    expect(describeRouterEvent(new GuardsCheckEnd(5, '/a', '/a', state, false))).toEqual({
      message: 'GuardsCheckEnd #5: a guard returned false',
      level: 'warn',
    });
    expect(describeRouterEvent(new ResolveEnd(6, '/a', '/a', state))?.message).toBe(
      'ResolveEnd #6: resolvers done, activating',
    );
  });

  it('explains cancellations with the stable code, falling back to the reason text', () => {
    const redirected = new NavigationCancel(
      7,
      '/routing/admin',
      'Redirecting to "/routing/login"',
      NavigationCancellationCode.Redirect,
    );
    expect(describeRouterEvent(redirected)).toEqual({
      message: 'NavigationCancel #7: a guard or resolver redirected',
      level: 'warn',
    });
    expect(describeRouterEvent(new NavigationCancel(8, '/a', 'custom reason'))?.message).toBe(
      'NavigationCancel #8: custom reason',
    );
  });

  it('describes errors and skipped navigations', () => {
    expect(describeRouterEvent(new NavigationError(9, '/oops', new Error('Cannot match any routes')))).toEqual({
      message: 'NavigationError #9: Cannot match any routes',
      level: 'error',
    });
    expect(describeRouterEvent(new NavigationSkipped(10, '/routing/features', 'same URL'))?.message).toBe(
      'NavigationSkipped #10: already at /routing/features',
    );
  });

  it('ignores the events the lab does not log', () => {
    expect(describeRouterEvent(new GuardsCheckStart(11, '/a', '/a', state))).toBeNull();
  });
});
