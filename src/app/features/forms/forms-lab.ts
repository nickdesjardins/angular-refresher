import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityLogPanel } from '../../core/activity-log/activity-log-panel';
import { Callout } from '../../shared/ui/callout';
import { CodeBlock } from '../../shared/ui/code-block';
import { DemoSection } from '../../shared/ui/demo-section';
import { PageHeader } from '../../shared/ui/page-header';
import { ThenNow } from '../../shared/ui/then-now';
import { FormsComparisonTable } from './comparison/forms-comparison-table';
import * as snippets from './forms.snippets';
import { ReactiveSignupForm } from './reactive-forms/reactive-signup-form';
import { SignalRegistrationForm } from './signal-forms/signal-registration-form';

/**
 * Lab 3: Forms. The page only lays out the demos and the explanations; each demo is its own
 * component (Signal Forms, typed Reactive Forms, the comparison table).
 */
@Component({
  selector: 'app-forms-lab',
  imports: [
    RouterLink,
    PageHeader,
    DemoSection,
    Callout,
    CodeBlock,
    ThenNow,
    ActivityLogPanel,
    SignalRegistrationForm,
    ReactiveSignupForm,
    FormsComparisonTable,
  ],
  templateUrl: './forms-lab.html',
})
export class FormsLab {
  protected readonly snippets = snippets;
}
