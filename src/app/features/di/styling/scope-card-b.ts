import { Component, ElementRef, inject } from '@angular/core';
import { readScopeAttributes, ScopeAttributes } from './scope-attributes';

/** Same class names as ScopeCardA, completely different rules, and no clash between them. */
@Component({
  selector: 'app-scope-card-b',
  template: `
    <div class="card">
      <p class="title">ScopeCardB</p>
      <p class="body">My .card rule: dashed teal border, square corners, teal tint.</p>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .card {
      height: 100%;
      border: 2px dashed #0f766e;
      background: #f0fdfa;
      padding: 1rem;
    }

    .title {
      font-family: var(--font-mono);
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #134e4a;
    }

    .body {
      margin-top: 0.25rem;
      font-size: 0.875rem;
      line-height: 1.5;
      color: #334155;
    }
  `,
})
export class ScopeCardB {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  scopeAttributes(): ScopeAttributes {
    return readScopeAttributes(this.host.nativeElement);
  }
}
