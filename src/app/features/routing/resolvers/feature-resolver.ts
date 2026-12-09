import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AngularFeature } from '../../../core/http/api-models';
import { httpStatusOf } from '../http-error-text';
import { LAB_PATHS } from '../lab-paths';

/**
 * Functional resolver for `features/:id`: loads the feature BEFORE the route activates, so the
 * detail component receives it as a ready-made `feature` input (withComponentInputBinding()).
 *
 * THEN: an `@Injectable()` class implementing `Resolve<T>`, read in the component through
 * `ActivatedRoute.data.subscribe(...)`.
 * NOW: a plain function typed `ResolveFn<T>`, which may also return a `RedirectCommand`.
 *
 * - 404 → `RedirectCommand` to the list with `?missing=<id>`, which the list shows as a message.
 *   (A resolver cannot redirect by returning a UrlTree: that would simply become the resolved
 *   data. RedirectCommand is the explicit "redirect instead" value.)
 * - Other errors (e.g. the 503 failure toggle, after retryInterceptor gave up) → `?failed=<id>`.
 *
 * By default resolvers re-run whenever the path params change, so the prev/next links on the
 * detail page run this again while the router reuses the same component instance.
 */
export const featureResolver: ResolveFn<AngularFeature> = (route) => {
  const http = inject(HttpClient);
  const router = inject(Router);
  const log = inject(ActivityLog);
  const id = route.paramMap.get('id') ?? '';

  log.add('resolver', `featureResolver: fetching "${id}" while the router waits`);
  return http.get<AngularFeature>(`/api/features/${encodeURIComponent(id)}`).pipe(
    tap((feature) => log.add('resolver', `featureResolver: resolved "${feature.name}"`, 'success')),
    catchError((error: unknown) => {
      const status = httpStatusOf(error);
      const queryParams = status === 404 ? { missing: id } : { failed: id };
      log.add(
        'resolver',
        `featureResolver: ${status ?? 'error'} for "${id}", returning a RedirectCommand to the list`,
        'warn',
      );
      return of(new RedirectCommand(router.createUrlTree([LAB_PATHS.features], { queryParams })));
    }),
  );
};

/**
 * `title` accepts a ResolveFn<string> as well as a plain string. Resolvers on the same route run
 * concurrently, so this one cannot wait for `featureResolver`'s result; it derives the title from
 * the `:id` path param instead of fetching the feature a second time.
 */
export const featureTitleResolver: ResolveFn<string> = (route) =>
  `Feature "${route.paramMap.get('id') ?? ''}" · Routing lab`;
