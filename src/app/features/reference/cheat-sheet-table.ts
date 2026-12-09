import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { uniqueId } from '../../shared/utils/unique-id';
import { CheatSheetRow, LAB_LINKS } from './then-vs-now.data';

/**
 * The cheat sheet as a real data table: a caption, column headers and a row header per row, so
 * screen-reader users can move by row or column and hear the matching headers.
 *
 * On narrow screens the table scrolls sideways inside its container. The container has
 * tabindex="0" so keyboard users can scroll it too, and it is a named region so that focus stop
 * is announced with a name.
 */
@Component({
  selector: 'app-cheat-sheet-table',
  imports: [RouterLink],
  template: `
    <div
      tabindex="0"
      role="region"
      class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
      [attr.aria-labelledby]="captionId"
    >
      <table class="w-full min-w-4xl table-fixed border-collapse text-left text-sm">
        <caption [id]="captionId" class="px-4 pt-4 pb-3 text-left font-semibold text-slate-900">
          Older Angular patterns and their Angular 22 replacements
        </caption>
        <thead class="border-y border-slate-200 bg-slate-100 text-slate-900">
          <tr>
            <th scope="col" class="w-[11%] px-4 py-3 font-semibold">Area</th>
            <th scope="col" class="w-[24%] px-4 py-3 font-semibold">Then (older Angular)</th>
            <th scope="col" class="w-[24%] px-4 py-3 font-semibold">Now (Angular 22)</th>
            <th scope="col" class="px-4 py-3 font-semibold">Why it changed</th>
            <th scope="col" class="w-[12%] px-4 py-3 font-semibold">Try it</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.id) {
            <tr class="border-t border-slate-200 align-top even:bg-slate-50">
              <td class="px-4 py-3 text-slate-700">{{ row.area }}</td>
              <th scope="row" class="px-4 py-3 text-left font-normal">
                <code class="font-mono text-[0.8rem] wrap-anywhere text-amber-900">{{ row.thenCode }}</code>
              </th>
              <td class="px-4 py-3">
                <code class="font-mono text-[0.8rem] wrap-anywhere text-emerald-900">{{ row.nowCode }}</code>
              </td>
              <td class="px-4 py-3 leading-relaxed text-slate-700">{{ row.note }}</td>
              <td class="px-4 py-3">
                @if (row.lab; as lab) {
                  <a class="link" [routerLink]="lab">{{ labLinks[lab] }}</a>
                }
              </td>
            </tr>
          } @empty {
            <tr class="border-t border-slate-200">
              <td colspan="5" class="px-4 py-6 text-center text-slate-700">
                No rows match the current filters.
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="mt-2 text-xs text-slate-600 xl:hidden">
      On narrow screens, scroll the table sideways to see every column.
    </p>
  `,
  host: { class: 'block' },
})
export class CheatSheetTable {
  readonly rows = input.required<readonly CheatSheetRow[]>();

  protected readonly labLinks = LAB_LINKS;
  protected readonly captionId = uniqueId('cheat-sheet-caption');
}
