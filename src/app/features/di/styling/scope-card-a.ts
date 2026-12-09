import { Component, ElementRef, inject } from '@angular/core';
import { readScopeAttributes, ScopeAttributes } from './scope-attributes';

/**
 * ViewEncapsulation.Emulated (the default, so it is not written out). The `.card` rule below is
 * compiled to `.card[_ngcontent-<id>]`, which only matches elements of THIS component's template.
 */
@Component({
  selector: 'app-scope-card-a',
  template: `
    <div class="card">
      <p class="title">ScopeCardA</p>
      <p class="body">My .card rule: solid violet edge, rounded corners, violet tint.</p>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .card {
      height: 100%;
      border-left: 0.5rem solid #6d28d9;
      border-radius: 0.75rem;
      background: #f5f3ff;
      padding: 1rem;
    }

    .title {
      font-weight: 600;
      color: #4c1d95;
    }

    .body {
      margin-top: 0.25rem;
      font-size: 0.875rem;
      line-height: 1.5;
      color: #334155;
    }
  `,
})
export class ScopeCardA {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  scopeAttributes(): ScopeAttributes {
    return readScopeAttributes(this.host.nativeElement);
  }
}
