import {Component, input, output} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {QuoteProject} from '../../../../quoting/domain/model/quote-project.entity';
import {measureIn, MeasureUnit} from '../../../application/projects.store';
import {swingsLayout} from '../../../domain/model/recipe.entity';

/**
 * The projects of a client listed one by one, like the glass cut list: each
 * can be corrected or removed, and they all go to the quote together.
 */
@Component({
  selector: 'app-project-list',
  imports: [DecimalPipe, MatIconModule, TranslatePipe],
  templateUrl: './project-list.html',
  styleUrl: './project-list.css'
})
export class ProjectList {
  readonly items = input.required<readonly QuoteProject[]>();
  readonly total = input.required<number>();
  /** The project being corrected in the form, highlighted. */
  readonly editingId = input<number | null>(null);
  /** The unit the seller types the measures in. */
  readonly unit = input<MeasureUnit>('cm');

  readonly edit = output<QuoteProject>();
  readonly remove = output<number>();
  readonly toQuote = output<void>();

  shown(mm: number): number { return measureIn(mm, this.unit()); }

  /** A door's swinging leaves ("B") say nothing worth repeating in the list. */
  swings(layout: string): boolean { return swingsLayout(layout); }

  /** Rows of a wall of cells: its cells ÷ its columns. */
  rowsOf(sheet: {leaves: string; columns?: number}): number { return sheet.leaves.split('/').length / (sheet.columns ?? 1); }
}
