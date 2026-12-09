import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../routing.snippets';

/** "Then (older Angular) vs now (Angular 22)" comparisons for the router APIs used in this lab. */
@Component({
  selector: 'app-routing-then-now',
  imports: [Callout, ThenNow],
  template: `
    <div class="space-y-6">
      <app-then-now
        heading="Route configuration and lazy loading"
        [thenCode]="snippets.ROUTES_THEN"
        [nowCode]="snippets.ROUTES_NOW"
        thenCaption="app.module.ts + routing/routing.module.ts"
        nowCaption="app.config.ts + app.routes.ts + routing.routes.ts"
      >
        <p>
          <code class="code-inline">provideRouter(routes, ...features)</code> replaces
          <code class="code-inline">RouterModule.forRoot()</code>, and a feature's routes are a plain
          <code class="code-inline">Routes</code> array instead of an NgModule with
          <code class="code-inline">forChild()</code>. Lazy loading uses a real dynamic
          <code class="code-inline">import()</code>, so the build checks the path and emits one chunk per lazy
          component (this lab has one per page).
        </p>
      </app-then-now>

      <app-then-now
        heading="Route params and query params as inputs"
        [thenCode]="snippets.PARAMS_THEN"
        [nowCode]="snippets.PARAMS_NOW"
        thenCaption="feature-detail.component.ts + feature-list.component.ts"
        nowCaption="pages/feature-detail.ts + pages/feature-list.ts"
      >
        <p>
          With <code class="code-inline">withComponentInputBinding()</code>, path params, query params, static
          <code class="code-inline">data</code> and resolved data are set on <code class="code-inline">input()</code>s
          with the same name (resolved data wins on a name clash). When a key is missing, the router sets its input to
          <code class="code-inline">undefined</code>, even if the input declares a default, so use a
          <code class="code-inline">transform</code> (as the feature list does) or type the input as possibly
          <code class="code-inline">undefined</code>.
        </p>
        <p>
          The router still reuses a component when only its params change. Signal inputs make that a
          non-issue: everything derived with <code class="code-inline">computed()</code> or
          <code class="code-inline">httpResource()</code> follows the new value. Injecting
          <code class="code-inline">ActivatedRoute</code> remains fine when you need the whole snapshot.
        </p>
      </app-then-now>

      <app-then-now
        heading="Guards are functions"
        [thenCode]="snippets.GUARD_THEN"
        [nowCode]="snippets.GUARD_NOW"
        thenCaption="auth.guard.ts"
        nowCaption="guards/auth-guard.ts + guards/admin-only-match.ts"
      >
        <p>
          A guard is a function typed <code class="code-inline">CanActivateFn</code>,
          <code class="code-inline">CanMatchFn</code>, <code class="code-inline">CanDeactivateFn&lt;T&gt;</code> or
          <code class="code-inline">CanActivateChildFn</code>. It may return a boolean, a
          <code class="code-inline">UrlTree</code> or a <code class="code-inline">RedirectCommand</code> (to redirect),
          directly or as an Observable or Promise.
        </p>
        <p>
          <code class="code-inline">canMatch</code> runs while the router is still matching the URL: returning false
          means "this route does not apply", and matching continues with the next route. That is how both
          <code class="code-inline">admin</code> routes in this lab share one path.
        </p>
      </app-then-now>

      <app-callout kind="legacy" heading="Class guards and resolvers are deprecated">
        <p>
          Passing a class or an InjectionToken in <code class="code-inline">canActivate</code>,
          <code class="code-inline">resolve</code> and friends still works, but the router's types mark that form as
          deprecated (<code class="code-inline">DeprecatedGuard</code>, <code class="code-inline">DeprecatedResolve</code>).
          To keep an existing class during a migration, call it from a function:
          <code class="code-inline">canActivate: [(route, state) => inject(AuthGuard).canActivate(route, state)]</code>.
        </p>
      </app-callout>

      <app-then-now
        heading="Resolvers are functions, and can redirect"
        [thenCode]="snippets.RESOLVER_THEN"
        [nowCode]="snippets.RESOLVER_NOW"
        thenLabel="Older Angular"
        thenCaption="feature.resolver.ts"
        nowCaption="resolvers/feature-resolver.ts"
      >
        <p>
          <code class="code-inline">ResolveFn&lt;T&gt;</code> returns the data (or an Observable/Promise of it), or a
          <code class="code-inline">RedirectCommand</code>. The router waits for it before activating the route,
          so the page never renders half-loaded, at the cost of staying on the old page meanwhile (raise the
          latency to feel it).
        </p>
        <p>
          By default (<code class="code-inline">runGuardsAndResolvers: 'paramsChange'</code>) resolvers and guards
          re-run when path or matrix params change, not when only query params do.
        </p>
      </app-then-now>

      <app-then-now
        heading="Unsaved changes without window.confirm()"
        [thenCode]="snippets.DEACTIVATE_THEN"
        [nowCode]="snippets.DEACTIVATE_NOW"
        thenCaption="can-deactivate.guard.ts + draft-editor.component.ts"
        nowCaption="guards/unsaved-changes-guard.ts + pages/draft-editor.ts"
      >
        <p>
          The guard receives the component instance and may return a Promise; the navigation stays pending
          until it settles. That lets the page ask with its own accessible UI instead of a blocking browser
          dialog. Reloading or closing the tab is outside the router, which is why the editor also listens for
          <code class="code-inline">beforeunload</code> through its <code class="code-inline">host</code> metadata.
        </p>
      </app-then-now>

      <app-then-now
        heading="Services scoped to a group of routes"
        [thenCode]="snippets.ROUTE_PROVIDERS_THEN"
        [nowCode]="snippets.ROUTE_PROVIDERS_NOW"
        thenCaption="routing/routing.module.ts"
        nowCaption="draft-store.ts + routing.routes.ts"
      >
        <p>
          <code class="code-inline">providers</code> on a route make the router create an
          <code class="code-inline">EnvironmentInjector</code> for that route and its children.
          <code class="code-inline">&#64;Service(&#123; autoProvided: false &#125;)</code> keeps the class out of the
          root injector, so it exists only where it is listed. The injector is not destroyed when you navigate
          away (unless <code class="code-inline">withAutoCleanupInjectors()</code> is enabled), which is why the saved
          draft survives a trip to another lab.
        </p>
      </app-then-now>

      <app-callout kind="experimental" heading="Developer preview, not used here">
        <p>
          v22 adds router features still in developer preview: route-level <code class="code-inline">resources</code>
          (<code class="code-inline">withRouterResources()</code>, 22.2) and per-route error components
          (<code class="code-inline">withErrorBoundaries()</code>, 22.3). This lab sticks to the stable resolver API.
        </p>
      </app-callout>
    </div>
  `,
})
export class RoutingThenNow {
  protected readonly snippets = snippets;
}
