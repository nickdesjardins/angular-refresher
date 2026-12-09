import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { LeaveConfirmation, unsavedChangesGuard } from './unsaved-changes-guard';

describe('unsavedChangesGuard', () => {
  const currentRoute = {} as ActivatedRouteSnapshot;
  const currentState = { url: '/routing/editor' } as RouterStateSnapshot;
  const nextState = { url: '/routing/features' } as RouterStateSnapshot;

  /** The guard only needs the LeaveConfirmation interface, so a plain object stands in for the editor. */
  const runGuard = (component: LeaveConfirmation) =>
    TestBed.runInInjectionContext(() => unsavedChangesGuard(component, currentRoute, currentState, nextState));

  const lastLogMessage = () => TestBed.inject(ActivityLog).entries().at(-1)?.message;

  it('allows leaving straight away when nothing is unsaved', () => {
    const confirmLeave = vi.fn((_targetUrl: string) => Promise.resolve(false));

    expect(runGuard({ hasUnsavedChanges: () => false, confirmLeave })).toBe(true);
    expect(confirmLeave).not.toHaveBeenCalled();
  });

  it('asks the component, passing the target URL, and cancels the navigation on "Stay"', async () => {
    const confirmLeave = vi.fn((_targetUrl: string) => Promise.resolve(false));

    const result = runGuard({ hasUnsavedChanges: () => true, confirmLeave });

    expect(confirmLeave).toHaveBeenCalledWith('/routing/features');
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toBe(false);
    expect(lastLogMessage()).toBe('unsavedChangesGuard: "Stay", so the navigation is cancelled');
  });

  it('lets the navigation continue on "Leave anyway"', async () => {
    const result = runGuard({ hasUnsavedChanges: () => true, confirmLeave: () => Promise.resolve(true) });

    await expect(result).resolves.toBe(true);
    expect(lastLogMessage()).toBe('unsavedChangesGuard: "Leave anyway", so the navigation continues');
  });

  it('keeps the navigation waiting until the user answers', async () => {
    let answer: (leave: boolean) => void = () => undefined;
    const result = runGuard({
      hasUnsavedChanges: () => true,
      confirmLeave: () => new Promise<boolean>((resolve) => (answer = resolve)),
    });
    let settled = false;
    void Promise.resolve(result).then(() => (settled = true));

    await Promise.resolve();
    expect(settled).toBe(false);

    answer(true);
    await expect(result).resolves.toBe(true);
    expect(settled).toBe(true);
  });
});
