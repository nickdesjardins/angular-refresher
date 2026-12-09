/** Shared vocabulary for the status messages of both demo forms. */
export type Tone = 'neutral' | 'busy' | 'success' | 'error';

export interface StatusView {
  readonly tone: Tone;
  readonly text: string;
}

export const NO_STATUS: StatusView = { tone: 'neutral', text: '' };

/** Text colours for a one-line status under a field (contrast >= 4.5:1 on white). */
export const LINE_CLASSES: Readonly<Record<Tone, string>> = {
  neutral: 'text-slate-700',
  busy: 'text-slate-700',
  success: 'text-emerald-800',
  error: 'font-medium text-rose-700',
};

/** Boxes for the submission feedback under the buttons. */
export const BOX_CLASSES: Readonly<Record<Tone, string>> = {
  neutral: 'border-slate-300 bg-slate-50 text-slate-800',
  busy: 'border-slate-300 bg-slate-50 text-slate-800',
  success: 'border-emerald-700 bg-emerald-50 text-emerald-900',
  error: 'border-rose-700 bg-rose-50 text-rose-900',
};

/** What happened at the last submit attempt. */
export type SubmitOutcome =
  | { readonly kind: 'none' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'rejected'; readonly message: string }
  | { readonly kind: 'failed'; readonly message: string }
  | { readonly kind: 'created'; readonly id: string; readonly username: string }
  | { readonly kind: 'reset' };

/**
 * The text of the live region under the submit button.
 * @param hasProblems whether validation errors are still present (only used after an invalid submit)
 */
export function submitStatusText(submitting: boolean, outcome: SubmitOutcome, hasProblems: boolean): StatusView {
  if (submitting) {
    return { tone: 'busy', text: 'Creating your account…' };
  }
  switch (outcome.kind) {
    case 'invalid':
      return hasProblems
        ? { tone: 'error', text: 'Not submitted. Fix the problems listed at the top of the form, then submit again.' }
        : { tone: 'neutral', text: 'Every problem is fixed. Submit again when you are ready.' };
    case 'rejected':
      return { tone: 'error', text: `Not created. ${outcome.message} Choose another username and submit again.` };
    case 'failed':
      return { tone: 'error', text: `Not created. ${outcome.message} Your answers are kept, so you can try again.` };
    case 'created':
      return { tone: 'success', text: `Account created for “${outcome.username}” (id ${outcome.id}).` };
    case 'reset':
      return { tone: 'neutral', text: 'The form was reset.' };
    case 'none':
      return NO_STATUS;
  }
}
