import { Component } from '@angular/core';
import { CodeBlock } from '../../../shared/ui/code-block';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../routing.snippets';

interface ChainStep {
  readonly name: string;
  readonly role: string;
}

/** The chain registered in app.config.ts, in order. */
const CHAIN: readonly ChainStep[] = [
  {
    name: 'authTokenInterceptor',
    role: 'Clones the request with Authorization: Bearer <token> when someone is signed in and the URL is under /api/.',
  },
  {
    name: 'loggingInterceptor',
    role: 'Logs → when the request leaves and ← / ✕ / ⨯ when it succeeds, fails or is cancelled (unless SKIP_ACTIVITY_LOG is set).',
  },
  {
    name: 'unauthorizedInterceptor',
    role: 'On a 401 for the session that is still current, calls AuthStore.logout() (a late 401 for an older session is ignored), then re-throws so the caller still sees the error.',
  },
  {
    name: 'retryInterceptor',
    role: 'Retries failed GETs on status 0 or 5xx, MAX_RETRIES times (default 1), with a growing delay. Never POSTs, never 4xx.',
  },
  {
    name: 'fakeBackendInterceptor',
    role: 'Answers /api/* itself after the simulated latency, or with an injected 503, instead of calling next().',
  },
];

/** Static explanation of the interceptor chain, HttpContextToken and the class-based past. */
@Component({
  selector: 'app-interceptor-chain',
  imports: [CodeBlock, ThenNow],
  template: `
    <div class="space-y-6">
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">The request path</h3>
          <p class="mt-1 text-sm leading-relaxed text-slate-700">
            Interceptors run in the order of <code class="code-inline">withInterceptors([...])</code>. Each one
            receives the request and a <code class="code-inline">next</code> function; the request travels down
            the list and the response (or error) comes back up through the same functions in reverse.
          </p>
          <ol class="mt-4 space-y-2">
            @for (step of chain; track step.name; let i = $index) {
              <li class="flex gap-3 rounded-lg border border-slate-200 p-3">
                <span
                  aria-hidden="true"
                  class="grid size-7 shrink-0 place-items-center rounded-full bg-violet-100 font-mono text-sm font-semibold text-violet-900"
                  >{{ i + 1 }}</span
                >
                <div class="min-w-0">
                  <p class="font-mono text-sm font-semibold text-slate-900">{{ step.name }}</p>
                  <p class="text-sm text-slate-700">{{ step.role }}</p>
                </div>
              </li>
            }
          </ol>
          <p class="mt-3 text-sm text-slate-700">Responses and errors flow back: 5 → 4 → 3 → 2 → 1.</p>
        </div>

        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">Why this order?</h3>
          <ul class="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            <li>
              <strong>Auth before logging:</strong> the header is already on the request when the logger sees
              it, so the log line can say "with Authorization header".
            </li>
            <li>
              <strong>Logging outside retry:</strong> a retried GET is logged as one request (one
              <code class="code-inline">#id</code>) whose time includes the retry; the retry itself shows up as its
              own "↻ Retry" line.
            </li>
            <li>
              <strong>401 handling outside retry:</strong> 4xx errors are never retried, so a 401 reaches
              <code class="code-inline">unauthorizedInterceptor</code> immediately.
            </li>
            <li>
              <strong>Fake backend last:</strong> it replaces the network. Delete it from the list and the same
              requests would go to a real server; no component would change.
            </li>
          </ul>
        </div>
      </div>

      <div class="panel">
        <h3 class="text-lg font-semibold text-slate-900">HttpContextToken: per-request options for interceptors</h3>
        <p class="mt-1 text-sm leading-relaxed text-slate-700">
          An interceptor sees every request, so how does one call ask for special treatment? Not with a
          made-up header (it would be sent to the server). An <code class="code-inline">HttpContextToken</code> is
          typed metadata that travels with the request inside the app only, and each token has a default. The
          "MAX_RETRIES = 0" and "SKIP_ACTIVITY_LOG" buttons in the control panel use these two tokens.
        </p>
        <div class="mt-4">
          <app-code-block [code]="snippets.HTTP_CONTEXT_SAMPLE" caption="http-context.ts, test-requests.ts, retry-interceptor.ts" />
        </div>
      </div>

      <app-then-now
        heading="Class interceptors → functional interceptors"
        [thenCode]="snippets.INTERCEPTOR_THEN"
        [nowCode]="snippets.INTERCEPTOR_NOW"
        thenLabel="Older Angular"
        thenCaption="auth.interceptor.ts + app.module.ts"
        nowCaption="auth-token-interceptor.ts + app.config.ts"
      >
        <p>
          An interceptor is now a function of <code class="code-inline">(req, next)</code>. It can call
          <code class="code-inline">inject()</code> because Angular runs it in an injection context, and the whole
          chain is one ordered array in <code class="code-inline">provideHttpClient(withInterceptors([...]))</code>
          instead of one <code class="code-inline">HTTP_INTERCEPTORS</code> multi-provider per class.
        </p>
        <p>
          Requests are still immutable: <code class="code-inline">req.clone(...)</code> returns a modified copy. And
          because every call, including <code class="code-inline">httpResource()</code>, goes through
          <code class="code-inline">HttpClient</code>, the same chain sees them all.
        </p>
      </app-then-now>
    </div>
  `,
})
export class InterceptorChain {
  protected readonly chain = CHAIN;
  protected readonly snippets = snippets;
}
