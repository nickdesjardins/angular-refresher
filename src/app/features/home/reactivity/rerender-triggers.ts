/**
 * "What triggers a re-render?" Older Angular (zone.js, Default change detection) compared with
 * Angular 22 (zoneless, OnPush by default). `backticks` mark inline code.
 */

export type Verdict = 'yes' | 'no' | 'n/a';

export interface RerenderTrigger {
  readonly id: string;
  readonly label: string;
  readonly then: { readonly verdict: Verdict; readonly why: string };
  readonly now: { readonly verdict: Verdict; readonly why: string };
  /** What to do instead in Angular 22, when the answer is "no". */
  readonly fix?: string;
}

export const RERENDER_TRIGGERS: readonly RerenderTrigger[] = [
  {
    id: 'template-event',
    label: 'A `(click)` listener in the template runs',
    then: {
      verdict: 'yes',
      why: 'zone.js patched `addEventListener`. When the handler returned, Angular ran `ApplicationRef.tick()` and checked the whole component tree.',
    },
    now: {
      verdict: 'yes',
      why: 'Template listeners are wrapped by Angular: the component and its ancestors are marked for check and a render is scheduled. Only views marked dirty are refreshed.',
    },
  },
  {
    id: 'timeout-field',
    label: 'A `setTimeout` callback changes a plain field',
    then: {
      verdict: 'yes',
      why: 'zone.js patched `setTimeout`, so the end of the callback triggered a full check. It worked as a side effect of patching.',
    },
    now: {
      verdict: 'no',
      why: 'Nothing tells Angular that a field changed. The value changes in memory, but the screen stays stale until something else refreshes that view.',
    },
    fix: 'Store the value in a signal, or call `markForCheck()` after changing it.',
  },
  {
    id: 'timeout-signal',
    label: 'A `setTimeout` callback sets a signal the template reads',
    then: { verdict: 'n/a', why: 'Signals did not exist yet: they arrived in Angular 16.' },
    now: {
      verdict: 'yes',
      why: 'The template is a consumer of that signal, so writing it marks exactly that view for refresh and schedules change detection.',
    },
  },
  {
    id: 'http-field',
    label: 'An HTTP response is assigned to a plain field in `subscribe()`',
    then: {
      verdict: 'yes',
      why: 'zone.js patched `XMLHttpRequest`, so the response callback triggered a check.',
    },
    now: {
      verdict: 'no',
      why: 'Receiving a response does not imply a render. A plain field assigned inside `subscribe()` is not noticed.',
    },
    fix: 'Use `httpResource()` or `toSignal()`, the `async` pipe, or set a signal inside `subscribe()`.',
  },
  {
    id: 'promise-field',
    label: 'An `await`ed Promise resumes and changes a plain field',
    then: {
      verdict: 'yes',
      why: 'zone.js replaced the global `Promise` with its own patched version, so every continuation triggered a check.',
    },
    now: {
      verdict: 'no',
      why: 'There is no zone and no patched Promise: Angular never learns that the continuation ran.',
    },
    fix: 'Write the result into a signal, or load data with `resource()`.',
  },
  {
    id: 'input-change',
    label: 'A parent passes a new value to an input',
    then: {
      verdict: 'yes',
      why: 'Default components were checked on every tick anyway; OnPush components were checked when the reference passed to one of their inputs changed.',
    },
    now: {
      verdict: 'yes',
      why: 'Setting an input marks the child for check. With `input()` the value is also a signal you can derive from with `computed()`.',
    },
  },
  {
    id: 'async-pipe',
    label: 'An Observable rendered with the `async` pipe emits',
    then: {
      verdict: 'yes',
      why: 'The pipe called `markForCheck()`, and zone.js triggered the tick.',
    },
    now: {
      verdict: 'yes',
      why: 'The pipe still calls `markForCheck()`, which in a zoneless app also schedules change detection.',
    },
  },
  {
    id: 'mark-for-check',
    label: 'Code calls `ChangeDetectorRef.markForCheck()`',
    then: {
      verdict: 'yes',
      why: 'It marked the OnPush path dirty; the check itself happened on the next zone-triggered tick.',
    },
    now: {
      verdict: 'yes',
      why: 'It marks the view and its ancestors dirty and notifies the zoneless scheduler, so a render runs right after.',
    },
  },
  {
    id: 'mutate-in-place',
    label: 'A `setTimeout` callback mutates an array in place with `push()`',
    then: {
      verdict: 'yes',
      why: 'In a Default component, the `NgForOf` directive diffed the items on every tick and found the new one. (An OnPush child receiving the same array reference did not update.)',
    },
    now: {
      verdict: 'no',
      why: 'If the array lives in a signal, `push()` does not write the signal at all, and setting the same array back is ignored by its equality check (`Object.is`, same reference): nothing is notified, so the view re-renders only if something else refreshes it (a template event handler in the same component does, and its `@for` then shows the new item), while computed values, effects and OnPush children given the same reference stay stale.',
    },
    fix: 'Update immutably: `items.update((list) => [...list, item])`.',
  },
  {
    id: 'manual-listener',
    label: 'A `window.addEventListener()` callback changes a plain field',
    then: {
      verdict: 'yes',
      why: 'zone.js patched every `addEventListener`, so even scroll and mousemove listeners triggered full checks (hence `NgZone.runOutsideAngular()`).',
    },
    now: {
      verdict: 'no',
      why: 'Listeners added outside templates are invisible to Angular, which is also why they no longer cost a check each time.',
    },
    fix: 'Set a signal in the listener, and remove the listener on destroy (for example with `DestroyRef`).',
  },
];
