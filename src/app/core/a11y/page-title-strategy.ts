import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const APP_NAME = 'Angular 22 Refresher';

/**
 * Gives every route a unique, descriptive document title (WCAG 2.4.2 "Page Titled"):
 * "Signals & State Lab · Angular 22 Refresher".
 *
 * Routes declare `title: '...'` in app.routes.ts; `buildTitle()` returns the deepest active
 * route's title. Registered in app.config.ts with `{ provide: TitleStrategy, useClass: ... }`.
 *
 * This class uses `@Injectable()` rather than `@Service()` on purpose: it is plugged in through a
 * `useClass` provider that replaces the router's default strategy, which is the documented case
 * where @Injectable is still the right tool.
 */
@Injectable()
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} · ${APP_NAME}` : APP_NAME);
  }
}
