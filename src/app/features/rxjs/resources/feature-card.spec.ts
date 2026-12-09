import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AngularFeature } from '../../../core/http/api-models';
import { FeatureCard } from './feature-card';

const SIGNALS: AngularFeature = {
  id: 'signals',
  name: 'Signals',
  category: 'Reactivity',
  introduced: 16,
  stable: 20,
  summary: 'Reactive values that tell Angular exactly what changed.',
  replaces: 'Zone.js-driven change detection',
};

/**
 * httpResource() status transitions, driven through the card's own controls. HttpTestingController
 * answers the requests, so every transition happens exactly when the test says so.
 *
 * Note the order in each test: flush the pending request BEFORE awaiting whenStable(). A resource
 * that is still loading counts as pending work, so whenStable() would wait for it forever.
 */
describe('FeatureCard (httpResource status transitions)', () => {
  let fixture: ComponentFixture<FeatureCard>;
  let httpTesting: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [FeatureCard],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FeatureCard);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => httpTesting.verify());

  const status = () => el.querySelector('app-resource-state dd span')?.textContent?.trim();
  const button = (label: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes(label)) as HTMLButtonElement;

  /** Picks an option the way a user does, then runs the resource's effect so the request goes out. */
  function choose(id: string): void {
    const select = el.querySelector('select') as HTMLSelectElement;
    select.value = id;
    select.dispatchEvent(new Event('change'));
    TestBed.tick();
  }

  it('starts idle: undefined params send no request', () => {
    expect(status()).toBe('idle');
    expect(el.textContent).toContain('No request has been sent');
    expect(button('reload()').disabled).toBe(true);
    // afterEach → verify(): no request was made.
  });

  it('goes loading → resolved and renders the value', async () => {
    choose('signals');
    const req = httpTesting.expectOne('/api/features/signals');
    expect(status()).toBe('loading');
    expect(el.textContent).toContain('Loading…');

    req.flush(SIGNALS);
    await fixture.whenStable();

    expect(status()).toBe('resolved');
    expect(el.textContent).toContain('Signals');
    expect(el.textContent).toContain('statusCode(): 200');
  });

  it('shows the error state for a 404 without reading value()', async () => {
    choose('no-such-feature');
    httpTesting
      .expectOne('/api/features/no-such-feature')
      // TestRequest.flush() insists on a statusText with a custom status (the app never reads it).
      .flush({ message: 'No feature with id "no-such-feature".' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(status()).toBe('error');
    expect(el.textContent).toContain('HTTP 404: No feature with id "no-such-feature".');
    expect(button('Edit locally').disabled).toBe(true);
    expect(button('reload()').disabled).toBe(false);

    // reload() from the error state: 'reloading', but with no previous value to keep showing.
    button('reload()').click();
    TestBed.tick();
    const retry = httpTesting.expectOne('/api/features/no-such-feature');
    expect(status()).toBe('reloading');
    expect(el.textContent).toContain('Reloading…');

    retry.flush({ message: 'Still missing.' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(status()).toBe('error');
    expect(el.textContent).toContain('HTTP 404: Still missing.');
  });

  it('keeps the previous value while reloading, then goes local after update()', async () => {
    choose('signals');
    httpTesting.expectOne('/api/features/signals').flush(SIGNALS);
    await fixture.whenStable();

    button('reload()').click();
    TestBed.tick();
    expect(status()).toBe('reloading');
    expect(el.textContent).toContain('Reloading: the previous value stays visible.');
    expect(el.textContent).toContain('Signals');
    // The new request resets statusCode() until its response arrives; the old value stays.
    expect(el.textContent).toContain('statusCode(): none yet (reload in flight)');

    // The button stays enabled (it keeps keyboard focus), but reload() ignores a second click
    // while a reload is running: still exactly one request.
    button('reload()').click();
    TestBed.tick();
    const reloads = httpTesting.match('/api/features/signals');
    expect(reloads).toHaveLength(1);

    reloads[0].flush({ ...SIGNALS, summary: 'Fresh from the server.' });
    await fixture.whenStable();
    expect(status()).toBe('resolved');
    expect(el.textContent).toContain('Fresh from the server.');
    expect(el.textContent).toContain('statusCode(): 200');

    button('Edit locally').click();
    await fixture.whenStable();
    expect(status()).toBe('local');
    expect(el.textContent).toContain('Signals (edited locally)');
    // A local value didn't come from the server, so there is no status code.
    expect(el.textContent).toContain('statusCode(): none (local value)');
  });

  it('cancels the in-flight request when the id changes', async () => {
    choose('signals');
    const stale = httpTesting.expectOne('/api/features/signals');

    choose('zoneless');
    expect(stale.cancelled).toBe(true);

    httpTesting.expectOne('/api/features/zoneless').flush({ ...SIGNALS, id: 'zoneless', name: 'Zoneless' });
    await fixture.whenStable();
    expect(status()).toBe('resolved');
    expect(el.textContent).toContain('Zoneless');
  });

  it('goes back to idle when the choice is cleared', async () => {
    choose('signals');
    httpTesting.expectOne('/api/features/signals').flush(SIGNALS);
    await fixture.whenStable();

    choose('');
    await fixture.whenStable();
    expect(status()).toBe('idle');
  });
});
