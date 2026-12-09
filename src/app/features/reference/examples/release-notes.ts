import { Component } from '@angular/core';

/**
 * The "heavy" child that DeferredPanel loads lazily. It lives in its own file and is referenced
 * only inside the @defer block, which is what allows the compiler to put it in a separate chunk.
 */
@Component({
  selector: 'app-release-notes',
  template: `<p>Release notes loaded.</p>`,
})
export class ReleaseNotes {}
