import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Event,
  GuardsCheckEnd,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  ResolveEnd,
  Router,
} from '@angular/router';
import { ActivityLog, LogLevel } from '../../core/activity-log/activity-log';

export interface RouterLogLine {
  readonly message: string;
  readonly level: LogLevel;
}

const CANCEL_REASONS: Readonly<Record<NavigationCancellationCode, string>> = {
  [NavigationCancellationCode.Redirect]: 'a guard or resolver redirected',
  [NavigationCancellationCode.SupersededByNewNavigation]: 'a newer navigation started',
  [NavigationCancellationCode.NoDataFromResolver]: 'a resolver completed without a value',
  [NavigationCancellationCode.GuardRejected]: 'a guard returned false',
  [NavigationCancellationCode.Aborted]: 'the navigation was aborted',
};

/**
 * Turns the router events this lab cares about into one log line each (others return `null`).
 * A pure function, so it is trivial to unit test.
 *
 * Order of a successful navigation: NavigationStart → (route recognition, canMatch) →
 * GuardsCheckStart/End (canDeactivate, canActivate) → ResolveStart/End → NavigationEnd.
 */
export function describeRouterEvent(event: Event): RouterLogLine | null {
  if (event instanceof NavigationStart) {
    const how = event.navigationTrigger === 'popstate' ? ' (browser back/forward)' : '';
    return { message: `NavigationStart #${event.id} ${event.url}${how}`, level: 'info' };
  }
  if (event instanceof GuardsCheckEnd) {
    // A guard that redirects (UrlTree / RedirectCommand) ends the navigation before this event is
    // emitted; that case shows up as NavigationCancel instead. So false here means "returned false".
    const outcome = event.shouldActivate ? 'guards passed' : 'a guard returned false';
    return { message: `GuardsCheckEnd #${event.id}: ${outcome}`, level: event.shouldActivate ? 'info' : 'warn' };
  }
  if (event instanceof ResolveEnd) {
    return { message: `ResolveEnd #${event.id}: resolvers done, activating`, level: 'info' };
  }
  if (event instanceof NavigationEnd) {
    return { message: `NavigationEnd #${event.id} ${event.urlAfterRedirects}`, level: 'success' };
  }
  if (event instanceof NavigationCancel) {
    // `code` is the stable reason; `reason` is a debug-only description.
    const why = event.code === undefined ? event.reason : CANCEL_REASONS[event.code];
    return { message: `NavigationCancel #${event.id}: ${why}`, level: 'warn' };
  }
  if (event instanceof NavigationError) {
    const error: unknown = event.error;
    const detail = error instanceof Error ? error.message : String(error);
    return { message: `NavigationError #${event.id}: ${detail}`, level: 'error' };
  }
  if (event instanceof NavigationSkipped) {
    return { message: `NavigationSkipped #${event.id}: already at ${event.url}`, level: 'info' };
  }
  return null;
}

/**
 * Inject helper: logs router events to the ActivityLog (source "router") until the calling
 * component is destroyed. Call it from a constructor or field initializer (an injection context).
 *
 * `Router.events` is still an Observable: event streams are where RxJS remains the right tool.
 * `takeUntilDestroyed()` with no argument injects the current DestroyRef, replacing the old
 * `ngOnDestroy() { this.subscription.unsubscribe(); }` boilerplate.
 */
export function logRouterEvents(): void {
  const log = inject(ActivityLog);
  inject(Router)
    .events.pipe(takeUntilDestroyed())
    .subscribe((event) => {
      const line = describeRouterEvent(event);
      if (line) {
        log.add('router', line.message, line.level);
      }
    });
}
