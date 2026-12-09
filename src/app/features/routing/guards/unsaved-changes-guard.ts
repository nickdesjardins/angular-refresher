import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ActivityLog } from '../../../core/activity-log/activity-log';

/**
 * What a routed component must offer to be protected by `unsavedChangesGuard`.
 * Typing the guard against this small interface (instead of the editor class) keeps the route
 * table free of value imports of lazy-loaded components.
 */
export interface LeaveConfirmation {
  /** True while leaving the page would lose work. */
  hasUnsavedChanges(): boolean;
  /** Asks the user inside the page and resolves to `true` to leave, `false` to stay. */
  confirmLeave(targetUrl: string): Promise<boolean>;
}

/**
 * Functional `canDeactivate` guard. The router calls it with the component instance that is about
 * to be destroyed, and pauses the navigation until the returned Promise settles.
 *
 * THEN: a class implementing `CanDeactivate<T>` whose component usually called `window.confirm()`,
 * a blocking browser dialog. NOW: the component shows an inline, accessible prompt and resolves
 * the Promise from its "Stay" / "Leave anyway" buttons.
 */
export const unsavedChangesGuard: CanDeactivateFn<LeaveConfirmation> = (
  component,
  _currentRoute,
  _currentState,
  nextState,
) => {
  // inject() only works synchronously in the guard body, never inside the .then() callback.
  const log = inject(ActivityLog);

  if (!component.hasUnsavedChanges()) {
    log.add('guard', `unsavedChangesGuard: nothing unsaved, leaving for ${nextState.url}`, 'success');
    return true;
  }

  log.add('guard', `unsavedChangesGuard: unsaved changes, navigation to ${nextState.url} paused until you answer`, 'warn');
  return component.confirmLeave(nextState.url).then((leave) => {
    log.add(
      'guard',
      leave
        ? 'unsavedChangesGuard: "Leave anyway", so the navigation continues'
        : 'unsavedChangesGuard: "Stay", so the navigation is cancelled',
      leave ? 'warn' : 'info',
    );
    return leave;
  });
};
