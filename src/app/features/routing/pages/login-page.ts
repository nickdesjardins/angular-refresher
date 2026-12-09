import { afterNextRender, Component, computed, inject, Injector, input, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { AuthStore, Role } from '../../../core/auth/auth-store';
import { uniqueId } from '../../../shared/utils/unique-id';
import { LAB_PATHS } from '../lab-paths';
import { safeReturnUrl } from './return-url';

interface LoginModel {
  readonly name: string;
  readonly role: Role;
}

/**
 * /routing/login?returnUrl=... : a fake sign-in (no password) built with Signal Forms.
 *
 * authGuard redirects here with the blocked URL in `?returnUrl=`, which arrives as an input.
 * After signing in, the page navigates back there, but only to URLs inside /routing
 * (see return-url.ts): never trust a redirect target taken from the URL.
 */
@Component({
  selector: 'app-login-page',
  imports: [FormField, FormRoot],
  template: `
    <div class="space-y-5">
      <div>
        <h3 data-route-focus tabindex="-1" class="text-xl font-semibold text-slate-900">Sign in</h3>
        <p class="mt-1 text-sm leading-relaxed text-slate-700">
          A pretend sign-in without a password. It sets the <code class="code-inline">AuthStore</code> session that
          <code class="code-inline">authGuard</code> checks and that <code class="code-inline">authTokenInterceptor</code>
          turns into an <code class="code-inline">Authorization</code> header.
        </p>
      </div>

      @if (returnUrl(); as requested) {
        @if (target(); as safe) {
          <p class="rounded-lg border border-sky-600 bg-sky-50 p-3 text-sm text-sky-950">
            After signing in you will go to <code class="code-inline">{{ safe }}</code>, taken from the
            <code class="code-inline">returnUrl</code> query param (<code class="code-inline">authGuard</code> adds it
            when it redirects here).
          </p>
        } @else {
          <p class="rounded-lg border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950">
            Ignoring <code class="code-inline">returnUrl={{ requested }}</code>: only pages inside
            <code class="code-inline">/routing</code> are allowed (an open redirect could send you to another site).
            You will go to the admin area instead.
          </p>
        }
      }

      @if (auth.user(); as user) {
        <p class="text-sm text-slate-800">
          You are signed in as <strong>{{ user.name }}</strong> ({{ user.role }}). Signing in again replaces the session.
        </p>
      }

      <form class="max-w-md space-y-4" [formRoot]="loginForm">
        <div>
          <label class="field-label" [for]="ids.name">Display name</label>
          <input
            class="field-input mt-1"
            autocomplete="nickname"
            [id]="ids.name"
            [formField]="loginForm.name"
            [attr.aria-invalid]="nameError() ? 'true' : null"
            [attr.aria-describedby]="nameError() ? ids.nameError : null"
          />
          @if (nameError(); as message) {
            <p class="field-error" [id]="ids.nameError">{{ message }}</p>
          }
        </div>

        <fieldset>
          <legend class="field-label">Role</legend>
          <div class="mt-2 space-y-2 text-sm text-slate-800">
            <label class="flex items-start gap-2">
              <input type="radio" value="viewer" class="mt-1" [formField]="loginForm.role" />
              <span><strong>Viewer</strong>: passes <code class="code-inline">authGuard</code>, but the stats API answers 403.</span>
            </label>
            <label class="flex items-start gap-2">
              <input type="radio" value="admin" class="mt-1" [formField]="loginForm.role" />
              <span><strong>Admin</strong>: matches the admin-only route (canMatch) and gets the stats.</span>
            </label>
          </div>
        </fieldset>

        <button type="submit" class="btn btn-primary" [disabled]="loginForm().submitting()">Sign in</button>
      </form>
    </div>
  `,
})
export class LoginPage {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  /** `?returnUrl=`, put there by authGuard's redirect. */
  readonly returnUrl = input<string>();

  /** Where to go after signing in: the requested page if it is safe, otherwise null. */
  protected readonly target = computed(() => safeReturnUrl(this.returnUrl()));

  protected readonly ids = { name: uniqueId('login-name'), nameError: uniqueId('login-name-error') };

  private readonly model = signal<LoginModel>({ name: '', role: 'viewer' });

  /**
   * Signal Forms: the schema function declares validation rules once; `submission.action` runs when
   * [formRoot]'s submit event fires and the form is valid (submit() marks every field touched first).
   */
  protected readonly loginForm = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Enter a display name.' });
      maxLength(path.name, 30, { message: 'Use at most 30 characters.' });
    },
    {
      submission: {
        action: async (field) => {
          const { name, role } = field().value();
          this.auth.login(name, role);
          await this.router.navigateByUrl(this.target() ?? LAB_PATHS.admin);
          return undefined;
        },
        // Otherwise an invalid submit is silent for screen-reader users. Focus the field once its
        // error is rendered, so it is announced with aria-invalid and aria-describedby in place.
        onInvalid: (field) =>
          afterNextRender(() => field.name().focusBoundControl(), { injector: this.injector }),
      },
    },
  );

  /** First error of the name field, shown only once the user has interacted with it. */
  protected readonly nameError = computed(() => {
    const field = this.loginForm.name();
    return field.touched() ? (field.errors()[0]?.message ?? null) : null;
  });
}
