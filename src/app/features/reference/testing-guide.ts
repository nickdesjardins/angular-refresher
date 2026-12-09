import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Callout } from '../../shared/ui/callout';
import { CodeBlock } from '../../shared/ui/code-block';
import { DemoSection } from '../../shared/ui/demo-section';
import { PageHeader } from '../../shared/ui/page-header';
import { ThenNow } from '../../shared/ui/then-now';
import { uniqueId } from '../../shared/utils/unique-id';
import { PatternCard } from './pattern-card';
import { SPEC_FILE_INDEX, TESTING_PATTERNS, ZONELESS_TOOLS } from './testing-guide.data';
import * as snippets from './testing-guide.snippets';

/**
 * /testing: how the specs in this project are written and run.
 *
 * Every Angular 22 sample in the pattern catalogue is copied verbatim from a real spec in
 * ./examples (run them with `ng test --include src/app/features/reference/examples`). When one of
 * those specs changes, update testing-guide.snippets.ts to match.
 */
@Component({
  selector: 'app-testing-guide',
  imports: [PageHeader, DemoSection, ThenNow, CodeBlock, Callout, PatternCard, RouterLink],
  templateUrl: './testing-guide.html',
})
export class TestingGuide {
  protected readonly snippets = snippets;
  protected readonly zonelessTools = ZONELESS_TOOLS;
  protected readonly patterns = TESTING_PATTERNS;
  protected readonly specFiles = SPEC_FILE_INDEX;
  protected readonly zonelessCaptionId = uniqueId('zoneless-caption');

  protected readonly patternsSummary =
    `${TESTING_PATTERNS.length} real specs from src/app/features/reference/examples, excerpted ` +
    'verbatim. Three of them are shown next to the older Angular test they replace.';
}
