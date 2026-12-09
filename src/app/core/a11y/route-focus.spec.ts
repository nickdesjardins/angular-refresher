import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { focusHeadingOnNavigation } from './route-focus';

/**
 * Mirrors the App shell: <main id="main-content"> around the outlet, helper called in the
 * constructor.
 */
@Component({
  imports: [RouterOutlet],
  template: '<main id="main-content"><router-outlet /></main>',
})
class Shell {
  constructor() {
    focusHeadingOnNavigation();
  }
}

// Distinct selectors keep the generated component IDs apart: selector-less components with the
// same shape (PageA and PageC) would collide and log NG0912.
@Component({ selector: 'app-page-a', template: '<h1>A</h1>' })
class PageA {}

// Two marked headings: the LAST one wins. Its own tabindex must be kept.
@Component({
  selector: 'app-page-b',
  template: '<h1>B</h1><h2 data-route-focus>B1</h2><h3 data-route-focus tabindex="0">B2</h3>',
})
class PageB {}

@Component({ selector: 'app-page-c', template: '<p>No heading</p>' })
class PageC {}

describe('focusHeadingOnNavigation', () => {
  let router: Router;
  let fixture: ComponentFixture<Shell>;
  const el = () => fixture.nativeElement as HTMLElement;

  async function go(url: string): Promise<void> {
    await router.navigateByUrl(url);
    await fixture.whenStable(); // the afterNextRender focus callback has run once this resolves
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'a', component: PageA },
          { path: 'b', component: PageB },
          { path: 'c', component: PageC },
        ]),
      ],
    });
    router = TestBed.inject(Router);
    // A TestBed fixture is never bootstrapped, so there is no initial navigation:
    // go() below is the first one.
    fixture = TestBed.createComponent(Shell);
  });

  it('leaves focus alone on the first navigation, on query-only changes and on #fragment URLs', async () => {
    await go('/a');
    expect(document.activeElement).toBe(document.body);

    await go('/b'); // a path change: focus moves
    el().querySelector<HTMLElement>('h3')!.blur();

    await go('/b?q=x');
    expect(document.activeElement).toBe(document.body);

    await go('/a#top');
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses the last [data-route-focus] element and keeps the tabindex it already has', async () => {
    await go('/a');
    await go('/b');

    const h3 = el().querySelector<HTMLElement>('h3')!;
    expect(document.activeElement).toBe(h3);
    expect(h3.getAttribute('tabindex')).toBe('0');
  });

  it('falls back to the first <h1>, then to <main>, adding tabindex="-1"', async () => {
    await go('/b');
    await go('/a');
    const h1 = el().querySelector<HTMLElement>('h1')!;
    expect(document.activeElement).toBe(h1);
    expect(h1.getAttribute('tabindex')).toBe('-1');

    await go('/c');
    const main = el().querySelector<HTMLElement>('main')!;
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute('tabindex')).toBe('-1');
  });
});
