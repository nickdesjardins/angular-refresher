import { Component } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';

/** Static comparison of Angular's three form approaches, as they stand in v22. */
@Component({
  selector: 'app-forms-comparison-table',
  templateUrl: './forms-comparison-table.html',
  host: { class: 'block' },
})
export class FormsComparisonTable {
  protected readonly captionId = uniqueId('forms-comparison-caption');
}
