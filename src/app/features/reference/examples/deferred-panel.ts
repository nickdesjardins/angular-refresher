import { Component } from '@angular/core';
import { ReleaseNotes } from './release-notes';

/**
 * Testing-guide example: a deferrable view. In the browser, clicking the placeholder button
 * (`on interaction`) downloads ReleaseNotes and renders it. Tested in deferred-panel.spec.ts by
 * rendering each state by hand with DeferBlockBehavior.Manual.
 */
@Component({
  selector: 'app-deferred-panel',
  imports: [ReleaseNotes],
  template: `
    @defer (on interaction) {
      <app-release-notes />
    } @placeholder {
      <button type="button" class="btn btn-secondary">Show release notes</button>
    } @loading {
      <p>Loading release notes…</p>
    } @error {
      <p role="alert">Release notes could not be loaded.</p>
    }
  `,
})
export class DeferredPanel {}
