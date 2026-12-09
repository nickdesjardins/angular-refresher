import { Component, inject, RESPONSE_INIT } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageHeader } from '../../shared/ui/page-header';

/** Rendered by the `**` wildcard route for any URL that matches no other route. */
@Component({
  selector: 'app-not-found',
  imports: [PageHeader, RouterLink],
  template: `
    <app-page-header heading="Page not found" eyebrow="404">
      <p>
        Nothing lives at <code class="code-inline">{{ path }}</code>. Pick a lab from the navigation, or
        start with the overview.
      </p>
    </app-page-header>
    <p><a routerLink="/" class="link">Go to the big-picture overview</a></p>
  `,
})
export class NotFound {
  /** The wildcard route captures the unmatched URL segments. */
  protected readonly path =
    '/' +
    inject(ActivatedRoute)
      .snapshot.url.map((segment) => segment.path)
      .join('/');

  constructor() {
    // When this page is rendered on the server for a real request, RESPONSE_INIT lets a component
    // choose the HTTP status code. It is null in the browser and during build-time prerendering.
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) {
      responseInit.status = 404;
    }
  }
}
