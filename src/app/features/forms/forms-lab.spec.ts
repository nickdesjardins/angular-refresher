import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FormsLab } from './forms-lab';

describe('FormsLab', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(FormsLab);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('renders a single h1 and never skips a heading level', async () => {
    const page = await render();
    const levels = Array.from(page.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((heading) =>
      Number(heading.tagName.slice(1)),
    );

    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, index) => expect(level - levels[index]).toBeLessThanOrEqual(1));
  });

  it('labels every control and only points aria-describedby at elements that exist', async () => {
    const page = await render();
    const controls: HTMLInputElement[] = Array.from(page.querySelectorAll('input, select, textarea'));
    expect(controls.length).toBeGreaterThan(10);

    for (const control of controls) {
      expect(control.id, control.outerHTML).not.toBe('');
      expect(page.querySelector(`label[for="${control.id}"]`), control.outerHTML).not.toBeNull();
      for (const id of (control.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)) {
        expect(document.getElementById(id), `${id} for ${control.id}`).not.toBeNull();
      }
    }
  });

  it('renders without any HTTP request, as the prerendered page must', async () => {
    await render();

    TestBed.inject(HttpTestingController).verify();
  });
});
