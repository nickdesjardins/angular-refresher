import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NAV_ITEMS } from '../../../core/layout/nav-items';
import { LabTour } from './lab-tour';

describe('LabTour', () => {
  it('renders one card link per lab (every nav item except the overview itself)', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LabTour);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    const labs = NAV_ITEMS.filter((item) => item.path !== '/');
    const cards = Array.from(el.querySelectorAll('li'));
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('a'));

    expect(links.length).toBe(labs.length);
    labs.forEach((lab, index) => {
      expect(links[index].getAttribute('href')).toBe(lab.path);
      expect(links[index].textContent?.trim()).toBe(lab.label);
      expect(cards[index].textContent).toContain(lab.description);
    });
  });
});
