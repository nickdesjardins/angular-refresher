import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { DeferredPanel } from './deferred-panel';

describe('DeferredPanel (@defer)', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [DeferredPanel],
      // Manual: triggers never fire on their own; the test picks the state to render.
      // (The default, Playthrough, behaves like a browser.)
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    await TestBed.compileComponents();
  });

  it('renders the placeholder, loading and complete states on demand', async () => {
    const fixture = TestBed.createComponent(DeferredPanel);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('button')?.textContent).toContain('Show release notes');

    const [deferBlock] = await fixture.getDeferBlocks();

    await deferBlock.render(DeferBlockState.Loading);
    expect(el.textContent).toContain('Loading release notes');

    await deferBlock.render(DeferBlockState.Complete);
    expect(el.textContent).toContain('Release notes loaded.');
    expect(el.querySelector('button')).toBeNull();
  });

  it('can render the error state too', async () => {
    const fixture = TestBed.createComponent(DeferredPanel);
    const [deferBlock] = await fixture.getDeferBlocks();

    await deferBlock.render(DeferBlockState.Error);

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
  });
});
