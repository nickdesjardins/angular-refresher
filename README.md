# Angular 22 Refresher

A hands-on refresher and feature showcase for modern Angular (v22), for developers coming back from
older Angular versions. Each lab pairs live demos with "then vs. now" comparisons: the pattern you
remember, next to the one that replaces it.

<!-- After the first deployment, add the live link here, e.g. **Live demo:** https://<user>.github.io/<repo>/ -->

## What's inside

| Page                    | What it covers                                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Big-picture overview    | How bootstrapping, dependency injection, signals, routing, change detection and testing fit together.             |
| Signals & state         | `signal()`, `computed()`, `effect()`, `linkedSignal()`, `input()`, `output()` and `model()` in a live playground. |
| Control flow & `@defer` | `@if`, `@for`, `@switch` and `@let`, plus deferrable views with placeholder, loading and error states.            |
| Forms                   | Signal Forms (stable in v22) next to typed Reactive Forms, with validation and submission.                        |
| Routing & HTTP          | Lazy routes, params as inputs, functional guards and resolvers, and an interceptor chain you can watch.           |
| RxJS interop & async    | Where streams still shine, `toSignal()` and `toObservable()`, and `resource()`/`httpResource()` states.           |
| DI & styling            | `inject()`, `@Service()`, hierarchical providers, injection tokens and scoped component styles.                   |
| Then → now cheat sheet  | Older Angular patterns mapped to their Angular 22 replacements.                                                   |
| Testing guide           | How the Vitest + TestBed specs in this project are written, with patterns to copy.                                |

There is no API backend: an HTTP interceptor serves an in-memory fake API, so every demo runs in the
browser.

## Built with

- Angular 22: standalone components, signals, zoneless change detection, OnPush by default, Signal
  Forms
- Hybrid rendering with Angular SSR: each route is prerendered, client-rendered or server-rendered
  (see `src/app/app.routes.server.ts`)
- Tailwind CSS v4
- Vitest with jsdom for the unit tests
- Accessibility as a requirement: landmarks, a skip link, focus management on navigation and WCAG AA
  contrast, checked with axe

## Getting started

You need npm and Node.js ^22.22.3, ^24.15.0 or 26 and later (the versions Angular 22 supports).

```bash
npm ci
npm start                            # dev server on http://localhost:4200
npm test                             # unit tests (Vitest)
npm run build                        # production build in dist/angular-refresher
npm run serve:ssr:angular-refresher  # serve that build with the Node SSR server on http://localhost:4000
```

The Node server only answers requests whose `Host` header is listed in `angular.json`
(`security.allowedHosts`, currently `localhost`) or in the `NG_ALLOWED_HOSTS` environment variable.
Add your domain there before you deploy the server.

## Project structure

```text
src/
  main.ts, main.server.ts, server.ts   browser, server and Express entry points
  app/
    app.config.ts, app.routes.ts       providers and routes (app.routes.server.ts: render mode per route)
    core/       app-wide pieces: layout, accessibility, auth, HTTP interceptors and the fake API, activity log
    shared/     reusable UI (callout, code block, then/now comparison, ...) and utilities
    features/   one folder per page: home, signals, control-flow, forms, routing, rxjs, di, reference, not-found
```

Each lab keeps its code samples in a `*.snippets.ts` file. Patterns from older Angular versions appear
only there, as text: nothing in the app runs a legacy API.

## Deploying to GitHub Pages

`.github/workflows/pages.yml` publishes the site on every push to the default branch (`main` or
`master`). It installs the dependencies, runs the tests, builds with the repository's base path and
deploys `dist/angular-refresher/browser`. Pull requests run the tests and the build without deploying.

One-time setup: in the repository, open **Settings → Pages** and set **Source** to **GitHub
Actions**.

GitHub Pages only serves static files, so the Node server plays no part there:

- Prerendered pages (overview, Signals, Control flow, Forms, DI, cheat sheet, testing guide) are
  served as HTML and hydrate in the browser.
- The Routing & HTTP and RxJS labs are client-rendered. The workflow gives their URLs a copy of the
  client shell.
- Any other URL gets `404.html`, also the client shell, so the app shows its own "Page not found"
  page.

## Contributing

Issues and pull requests are welcome. Please run `npm test` and `npm run build` before you open a
pull request. The coding conventions are in `AGENTS.md`, and formatting follows `.prettierrc`.
