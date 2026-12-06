import {Component, computed, input, signal} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {materialPerUnit, ProjectSheet, ProjectSheetMaterial} from '../../../../quoting/domain/model/quote-project.entity';

/**
 * What a project needs to be built, from its sheet: every material for one
 * window and for all of them (aluminium in whole bars and metres cut), with
 * why it goes, and the cut list with the formula of each cut as in the plans.
 * Never shows prices: it is what the workshop reads. On screen both lists
 * start closed and open with a tap; on paper they are always printed.
 */
let nextId = 0;

@Component({
  selector: 'app-project-breakdown',
  imports: [DecimalPipe, MatIconModule, TranslatePipe],
  templateUrl: './project-breakdown.html',
  styleUrl: './project-breakdown.css'
})
export class ProjectBreakdown {
  readonly sheet = input.required<ProjectSheet>();
  /** The panes of the sheet: of the first width, then the ones of other widths. */
  readonly allPanes = computed(() => [this.sheet().panes, ...(this.sheet().morePanes ?? [])]);
  /** How many windows (or mamparas) the sheet is for; the materials are for all of them. */
  readonly units = input(1);

  readonly materialsOpen = signal(false);
  readonly cutsOpen = signal(false);
  /** Unique per sheet, to tie each button to the list it opens. */
  readonly id = `pb-${nextId++}`;

  /** Key of the quantity text: "2.52 m", "17.11 pie²", "4 unid.", "1 tubo"... */
  quantityKey(m: ProjectSheetMaterial): string {
    if (m.unit === 'TUBE' && m.quantity === null) return 'projects.quantity.TUBE-unknown';
    return `projects.quantity.${m.unit}`;
  }

  /** The quantity of one window; null for tubes, which are opened for the whole job. */
  perUnit(m: ProjectSheetMaterial): number | null { return materialPerUnit(m, this.units()); }

  /** Metres and square feet to the 0.1 mm they were measured, so one window × windows gives the total. */
  digits(m: ProjectSheetMaterial): string { return m.unit === 'M' || m.unit === 'FT2' ? '1.0-4' : '1.0-0'; }
}
