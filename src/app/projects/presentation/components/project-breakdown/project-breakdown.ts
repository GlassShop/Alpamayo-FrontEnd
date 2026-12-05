import {Component, input} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {ProjectSheet, ProjectSheetMaterial} from '../../../../quoting/domain/model/quote-project.entity';

/**
 * What a project needs to be built, from its sheet: every material for one
 * window and for all of them (aluminium in whole bars and metres cut), with
 * why it goes, and the cut list with the formula of each cut as in the plans.
 * Never shows prices: it is what the workshop reads.
 */
@Component({
  selector: 'app-project-breakdown',
  imports: [DecimalPipe, MatIconModule, TranslatePipe],
  templateUrl: './project-breakdown.html',
  styleUrl: './project-breakdown.css'
})
export class ProjectBreakdown {
  readonly sheet = input.required<ProjectSheet>();
  /** How many windows (or mamparas) the sheet is for; the materials are for all of them. */
  readonly units = input(1);

  /** Key of the quantity text: "2.52 m", "17.11 pie²", "4 unid.", "1 tubo"... */
  quantityKey(m: ProjectSheetMaterial): string {
    if (m.unit === 'TUBE' && m.quantity === null) return 'projects.quantity.TUBE-unknown';
    return `projects.quantity.${m.unit}`;
  }

  /** The quantity of one window; null for tubes, which are opened for the whole job. */
  perUnit(m: ProjectSheetMaterial): number | null {
    if (m.unit === 'TUBE' || m.quantity === null) return null;
    return m.quantity / this.units();
  }
}
