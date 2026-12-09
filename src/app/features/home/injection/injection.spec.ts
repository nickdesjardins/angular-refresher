import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthStore } from '../../../core/auth/auth-store';
import { InjectorDemo } from './injector-demo';
import { lookupPath, TOKEN_LOOKUPS } from './injector-levels';
import { InjectorTree } from './injector-tree';

/** Two demo instances side by side: each gets its own element injector. */
@Component({
  selector: 'app-two-demos',
  imports: [InjectorDemo],
  template: `<app-injector-demo /><app-injector-demo />`,
})
class TwoDemos {}

describe('lookupPath()', () => {
  const lookup = (id: string) => TOKEN_LOOKUPS.find((entry) => entry.id === id)!;

  it('walks outwards from the element injector and stops at the first provider', () => {
    expect(lookupPath(lookup('activity-log'))).toEqual([
      { level: 'element', state: 'no-provider' },
      { level: 'route', state: 'no-injector' },
      { level: 'root', state: 'found' },
      { level: 'platform', state: 'not-reached' },
    ]);
  });

  it('reports every level as searched when nothing provides the token', () => {
    expect(lookupPath(lookup('not-provided')).map((step) => step.state)).toEqual([
      'no-provider',
      'no-injector',
      'no-provider',
      'no-provider',
    ]);
  });
});

describe('InjectorTree', () => {
  it('highlights where the selected inject() call is resolved, with a text alternative', async () => {
    const fixture = TestBed.createComponent(InjectorTree);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const status = () => el.querySelector('[role="status"]')?.textContent ?? '';

    expect(status()).toContain('root environment injector: found');

    const documentButton = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('inject(DOCUMENT)'),
    );
    documentButton?.click();
    await fixture.whenStable();

    expect(documentButton?.getAttribute('aria-pressed')).toBe('true');
    expect(status()).toContain('platform injector: found');
    expect(el.querySelectorAll('[aria-pressed="true"]').length).toBe(1);
  });
});

describe('InjectorDemo', () => {
  it('shares root singletons but gives each instance its own ClickCounter', async () => {
    const fixture = TestBed.createComponent(TwoDemos);
    await fixture.whenStable();
    const [first, second] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('app-injector-demo'),
    );
    const button = (host: HTMLElement, label: string) =>
      Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes(label));
    const clickCount = (host: HTMLElement) => host.textContent?.match(/Count: (\d+)/)?.[1];

    button(first, 'Count a click')?.click();
    button(first, 'Count a click')?.click();
    button(first, 'Sign in as Ada')?.click();
    await fixture.whenStable();

    // Element injector: isolated per component instance.
    expect(clickCount(first)).toBe('2');
    expect(clickCount(second)).toBe('0');
    // Root injector: one AuthStore for everyone, so both instances show the session.
    expect(TestBed.inject(AuthStore).user()?.name).toBe('Ada');
    expect(first.textContent).toContain('Signed in as Ada');
    expect(second.textContent).toContain('Signed in as Ada');
  });
});
