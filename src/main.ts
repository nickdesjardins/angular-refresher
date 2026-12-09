/**
 * Browser entry point
 * -------------------
 * THEN (older Angular): `platformBrowserDynamic().bootstrapModule(AppModule)`. A root NgModule
 * declared every component and imported BrowserModule, HttpModule and RouterModule.forRoot(...),
 * and polyfills.ts loaded zone.js so Angular could find out about every async event.
 *
 * NOW (Angular 22): `bootstrapApplication(RootComponent, config)`. There is no root NgModule:
 * app-wide capabilities are *providers* listed in app.config.ts (provideRouter, provideHttpClient,
 * ...), and zone.js is not loaded at all. Change detection is driven by signals and template events
 * (zoneless is the default since v21).
 *
 * The server build has its own entry point (main.server.ts) that reuses the same root component
 * and merges extra server-only providers (app.config.server.ts).
 */
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err: unknown) => console.error(err));
