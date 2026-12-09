import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AuthStore } from '../../../core/auth/auth-store';
import { authTokenInterceptor } from '../../../core/http/auth-token-interceptor';
import { fakeBackendInterceptor } from '../../../core/http/fake-backend-interceptor';
import { DEFAULT_LATENCY_MS, HttpLabSettings } from '../../../core/http/http-lab-settings';
import { loggingInterceptor } from '../../../core/http/logging-interceptor';
import { retryInterceptor } from '../../../core/http/retry-interceptor';
import { unauthorizedInterceptor } from '../../../core/http/unauthorized-interceptor';
import { InterceptorPanel, MAX_LATENCY_MS } from './interceptor-panel';

function textOf(element: Element | null | undefined): string {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * The control panel binds Signal Forms controls straight to root services (HttpLabSettings,
 * AuthStore) and sends test requests through the real interceptor chain + fake backend.
 */
describe('InterceptorPanel', () => {
  let fixture: ComponentFixture<InterceptorPanel>;
  let element: HTMLElement;
  let settings: HttpLabSettings;

  const button = (name: string): HTMLButtonElement => {
    const match = Array.from(element.querySelectorAll('button')).find((b) => textOf(b) === name);
    if (!match) {
      throw new Error(`No button named "${name}"`);
    }
    return match;
  };
  const radio = (value: string) => element.querySelector<HTMLInputElement>(`input[type="radio"][value="${value}"]`);
  const sessionStatus = () => textOf(element.querySelector('.panel p[role="status"]'));
  const requestStatus = () => textOf(element.querySelector('app-test-requests p[role="status"]'));

  /** Clicks a test-request button and waits until the request (retries included) has settled. */
  async function send(label: string): Promise<string> {
    button(label).click();
    await fixture.whenStable();
    return requestStatus();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([
            authTokenInterceptor,
            loggingInterceptor,
            unauthorizedInterceptor,
            retryInterceptor,
            fakeBackendInterceptor,
          ]),
        ),
      ],
    });
    settings = TestBed.inject(HttpLabSettings);
    settings.latencyMs.set(0);
    fixture = TestBed.createComponent(InterceptorPanel);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  describe('simulated server', () => {
    it('binds the latency slider to HttpLabSettings.latencyMs in both directions', async () => {
      const slider = element.querySelector<HTMLInputElement>('input[type="range"]');
      if (!slider) {
        throw new Error('No latency slider');
      }
      // The min()/max() schema rules set the native attributes (a range input defaults to 0-100).
      expect(slider.min).toBe('0');
      expect(slider.max).toBe(String(MAX_LATENCY_MS));
      expect(slider.value).toBe('0');

      slider.value = '1200';
      slider.dispatchEvent(new Event('input'));
      expect(settings.latencyMs()).toBe(1200);

      settings.latencyMs.set(300);
      await fixture.whenStable();
      expect(slider.value).toBe('300');
      expect(slider.getAttribute('aria-valuetext')).toBe('300 milliseconds');
    });

    it('binds the failure-mode radios to HttpLabSettings.failureMode in both directions', async () => {
      radio('always')?.click();
      expect(settings.failureMode()).toBe('always');

      // The fake backend switches "once" back to "off" by itself; the radios follow the signal.
      settings.failureMode.set('once');
      await fixture.whenStable();
      expect(radio('once')?.checked).toBe(true);
      expect(radio('always')?.checked).toBe(false);
    });

    it('resets the server settings', async () => {
      settings.failureMode.set('always');
      button('Reset server settings').click();
      await fixture.whenStable();

      expect(settings.latencyMs()).toBe(DEFAULT_LATENCY_MS);
      expect(radio('off')?.checked).toBe(true);
    });
  });

  describe('session', () => {
    it('signs in, expires the session and signs out through AuthStore', async () => {
      expect(sessionStatus()).toBe('Signed out: requests carry no Authorization header.');
      expect(button('Expire session').getAttribute('aria-disabled')).toBe('true');
      expect(button('Sign out').getAttribute('aria-disabled')).toBe('true');

      button('Sign in as admin').click();
      await fixture.whenStable();
      expect(sessionStatus()).toBe('Signed in as Grace (admin), token "demo.admin.Grace".');
      expect(button('Sign out').hasAttribute('aria-disabled')).toBe(false);

      button('Expire session').click();
      await fixture.whenStable();
      expect(sessionStatus()).toBe('Signed in as Grace (admin), token "demo.expired".');

      const signOut = button('Sign out');
      signOut.focus();
      signOut.click();
      await fixture.whenStable();
      expect(sessionStatus()).toBe('Signed out: requests carry no Authorization header.');
      // aria-disabled rather than disabled, so the button keeps keyboard focus.
      expect(signOut.getAttribute('aria-disabled')).toBe('true');
      expect(document.activeElement).toBe(signOut);
    });
  });

  describe('test requests', () => {
    it('starts with an empty status', () => {
      expect(requestStatus()).toBe('No test request sent yet.');
    });

    it('reports a 404 with the API error message, and lists it under recent results', async () => {
      expect(await send('GET /api/features/does-not-exist')).toMatch(
        /^GET \/api\/features\/does-not-exist → 404: No Angular feature with id "does-not-exist"\. \(\d+ ms\)$/,
      );
      expect(element.querySelectorAll('ol[aria-label="Recent results, newest first"] li')).toHaveLength(1);
    });

    it('recovers from failure mode "once" with one retry', async () => {
      settings.failureMode.set('once');

      expect(await send('GET /api/features')).toMatch(/^GET \/api\/features → 200 in \d+ ms$/);
      expect(TestBed.inject(ActivityLog).entries().map((entry) => entry.message)).toContain(
        '↻ Retry 1/1 for GET /api/features after 503',
      );
    });

    it('fails on failure mode "once" when MAX_RETRIES is 0', async () => {
      settings.failureMode.set('once');

      expect(await send('GET /api/features with MAX_RETRIES = 0')).toMatch(/→ 503: Simulated outage/);
      expect(settings.failureMode()).toBe('off');
    });

    it('never retries a POST', async () => {
      settings.failureMode.set('once');

      expect(await send('POST /api/registrations')).toMatch(/^POST \/api\/registrations → 503: /);
    });

    it('keeps a SKIP_ACTIVITY_LOG request out of the HTTP log', async () => {
      expect(await send('GET /api/echo with SKIP_ACTIVITY_LOG')).toMatch(/→ 200 in \d+ ms$/);
      expect(TestBed.inject(ActivityLog).entries().filter((entry) => entry.source === 'http')).toEqual([]);
    });

    it('gets 403 as a viewer and 200 as an admin from the protected endpoint', async () => {
      const auth = TestBed.inject(AuthStore);

      auth.login('Ada', 'viewer');
      expect(await send('GET /api/admin/stats')).toMatch(/→ 403: You are signed in, but only admins/);

      auth.login('Grace', 'admin');
      expect(await send('GET /api/admin/stats')).toMatch(/→ 200 in \d+ ms$/);
    });
  });
});
