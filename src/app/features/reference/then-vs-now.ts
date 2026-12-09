import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Callout } from '../../shared/ui/callout';
import { CodeBlock } from '../../shared/ui/code-block';
import { DemoSection } from '../../shared/ui/demo-section';
import { PageHeader } from '../../shared/ui/page-header';
import { ThenNow } from '../../shared/ui/then-now';
import { CheatSheet } from './cheat-sheet';
import { CHEAT_SHEET_AREAS, CHEAT_SHEET_ROWS } from './then-vs-now.data';
import * as snippets from './then-vs-now.snippets';

/**
 * /then-vs-now: the searchable cheat sheet, the six changes that matter most as side-by-side code,
 * and the CLI migrations that automate the most mechanical changes.
 *
 * Prerendered at build time: everything on the page comes from constants, and the filters only
 * react to user input, so the server HTML and the first browser render are identical.
 */
@Component({
  selector: 'app-then-vs-now',
  imports: [PageHeader, DemoSection, ThenNow, CodeBlock, Callout, CheatSheet, RouterLink],
  templateUrl: './then-vs-now.html',
})
export class ThenVsNow {
  protected readonly snippets = snippets;
  protected readonly cheatSheetSummary =
    `${CHEAT_SHEET_ROWS.length} patterns in ${CHEAT_SHEET_AREAS.length} areas. Type part of an ` +
    'old API you remember, or pick an area, and follow the links to see the modern version running.';
}
