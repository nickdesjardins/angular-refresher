import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { fakeBackendInterceptor } from '../../../core/http/fake-backend-interceptor';
import { ANGULAR_FEATURES } from '../../../core/http/fake-data';
import { HttpLabSettings } from '../../../core/http/http-lab-settings';
import { FeatureDetail } from './feature-detail';

function textOf(element: Element | null | undefined): string {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * A routed component is still a component: setInput() stands in for withComponentInputBinding(),
 * which is how the router sets `id` and `feature` (see routing.routes.spec.ts for the real thing).
 */
describe('FeatureDetail', () => {
  it('can retry loading the previous/next links, keeping focus in the pagination nav', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([fakeBackendInterceptor]))],
    });
    const settings = TestBed.inject(HttpLabSettings);
    settings.latencyMs.set(0);
    settings.failureMode.set('always');
    const signals = ANGULAR_FEATURES.find((feature) => feature.id === 'signals');
    if (!signals) {
      throw new Error('The fake data has no "signals" feature');
    }

    const fixture = TestBed.createComponent(FeatureDetail);
    fixture.componentRef.setInput('id', signals.id);
    fixture.componentRef.setInput('feature', signals);
    await fixture.whenStable();

    const nav: HTMLElement = fixture.nativeElement.querySelector('nav[aria-label="Feature pagination"]');
    const retry = Array.from(nav.querySelectorAll('button')).find(
      (button) => textOf(button) === 'Retry loading previous/next links',
    );
    expect(retry).toBeDefined();

    settings.failureMode.set('off');
    retry?.click();
    await fixture.whenStable();

    expect(nav.querySelector('button')).toBeNull();
    expect(textOf(nav)).toContain('Next');
    expect(document.activeElement).toBe(nav.querySelector('a'));
    expect(textOf(document.activeElement)).toBe('← All features');
  });
});
