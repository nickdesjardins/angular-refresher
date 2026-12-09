import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ModifierProbe,
  NEVER_PROVIDED,
  PROVIDED_BY,
  ResolutionModifiers,
} from './resolution-modifiers';
import { ViewProvidersDemo } from './view-providers-demo';

/** Like ResolutionModifiers, but with plain providers instead of viewProviders. */
@Component({
  selector: 'app-providers-parent',
  imports: [ModifierProbe],
  providers: [{ provide: PROVIDED_BY, useValue: 'parent (providers)' }],
  template: '<app-modifier-probe />',
})
class ProvidersParent {}

/** Reads one probe's rendered report as { call: result }. */
function reportOf(probe: Element): Record<string, string> {
  const report: Record<string, string> = {};
  probe.querySelectorAll('dl > div').forEach((row) => {
    const call = row.querySelector('dt')?.textContent?.trim() ?? '';
    report[call] = (row.querySelector('dd')?.textContent ?? '').replace('→', '').trim();
  });
  return report;
}

describe('Resolution modifiers', () => {
  async function render() {
    const fixture = TestBed.createComponent(ResolutionModifiers);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    return {
      probeA: reportOf(el.querySelector('app-modifier-probe')!),
      probeB: reportOf(el.querySelector('app-modifier-probe-with-provider')!),
    };
  }

  it('optional: true turns a missing provider into null instead of NG0201', async () => {
    const { probeA } = await render();
    expect(probeA['inject(NEVER_PROVIDED, { optional: true })']).toBe('null');
    expect(probeA['inject(NEVER_PROVIDED)']).toBe('threw NG0201');
  });

  it('self: true only looks at the requesting element itself', async () => {
    const { probeA, probeB } = await render();
    expect(probeA['inject(PROVIDED_BY, { self: true, optional: true })']).toBe('null');
    expect(probeB['inject(PROVIDED_BY, { self: true, optional: true })']).toBe(
      '"probe B (own providers)"',
    );
  });

  it("skipSelf: true ignores the element's own provider and starts at the parent", async () => {
    const { probeA, probeB } = await render();
    expect(probeB['inject(PROVIDED_BY)']).toBe('"probe B (own providers)"');
    expect(probeB['inject(PROVIDED_BY, { skipSelf: true })']).toBe('"parent (viewProviders)"');
    expect(probeA['inject(PROVIDED_BY, { skipSelf: true })']).toBe('"parent (viewProviders)"');
  });

  it("host: true stops at the host component and never reaches the root injector", async () => {
    const { probeA, probeB } = await render();
    expect(probeA['inject(PROVIDED_BY, { host: true })']).toBe('"parent (viewProviders)"');
    expect(probeB['inject(PROVIDED_BY, { host: true })']).toBe('"probe B (own providers)"');
    // RootCounter is a root @Service(), but host lookups never consult environment injectors.
    expect(probeA['inject(RootCounter, { host: true, optional: true })']).toBe('null');
  });

  it("host: true does not see the host component's plain providers, only its viewProviders", async () => {
    const fixture = TestBed.createComponent(ProvidersParent);
    await fixture.whenStable();
    const report = reportOf(fixture.nativeElement.querySelector('app-modifier-probe'));

    expect(report['inject(PROVIDED_BY)']).toBe('"parent (providers)"');
    expect(report['inject(PROVIDED_BY, { host: true })']).toBe('threw NG0201');
  });

  it('optional lookups also work in environment injectors', () => {
    TestBed.runInInjectionContext(() => {
      expect(inject(NEVER_PROVIDED, { optional: true })).toBeNull();
      expect(() => inject(NEVER_PROVIDED)).toThrowError(/NG0201/);
    });
  });
});

describe('providers vs viewProviders (ViewProvidersDemo)', () => {
  it('hides viewProviders from projected content but not from view children', async () => {
    const fixture = TestBed.createComponent(ViewProvidersDemo);
    await fixture.whenStable();
    const [viewChild, contentChild] = Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('app-visibility-probe'),
    );

    expect(viewChild.textContent).toContain('View child');
    expect(reportOf(viewChild)).toEqual({
      FROM_PROVIDERS: 'visible',
      FROM_VIEW_PROVIDERS: 'visible',
    });

    expect(contentChild.textContent).toContain('Content child');
    expect(reportOf(contentChild)).toEqual({
      FROM_PROVIDERS: 'visible',
      FROM_VIEW_PROVIDERS: 'null (not visible)',
    });
  });
});
