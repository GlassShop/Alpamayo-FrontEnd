import {Component, computed, input} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {glassWeightKg} from '../../../../quoting/domain/services/glass-materials';
import {igvOf, subtotalWithoutIgv} from '../../../../quoting/domain/services/square-foot-calculator';
import {ProjectResult} from '../../../domain/services/project-calculator';

/**
 * Summary of the project being quoted, like the glass quoter's: the glass
 * area and its weight, the aluminium bars and the price: one unit, the
 * subtotal without IGV, the IGV and the total. Whatever goes under it (add to the list, the CEO's
 * surcharges) is projected in.
 */
@Component({
  selector: 'app-project-summary',
  imports: [DecimalPipe, MatIconModule, TranslatePipe],
  templateUrl: './project-summary.html',
  styleUrl: './project-summary.css'
})
export class ProjectSummary {
  readonly result = input.required<ProjectResult>();
  readonly thicknessMm = input.required<number>();
  readonly units = input.required<number>();
  /** WINDOW, MAMPARA or DOOR, for the wording. */
  readonly kind = input.required<string>();

  /** Prices already include IGV: the subtotal and the IGV are taken out of the total. */
  readonly money = computed(() => ({subtotal: subtotalWithoutIgv(this.result().total), igv: igvOf(this.result().total)}));

  readonly figures = computed(() => {
    const {glass, materials} = this.result();
    const areaM2 = glass.panes * glass.widthMm * glass.heightMm / 1_000_000;
    const profiles = materials.filter(m => m.kind === 'PROFILE');
    return {
      areaM2,
      squareFeet: materials.find(m => m.kind === 'GLASS')?.quantity ?? 0,
      panes: glass.panes,
      weightKg: glassWeightKg(areaM2, this.thicknessMm()),
      bars: profiles.reduce((sum, m) => sum + (m.bars ?? 0), 0),
      meters: profiles.reduce((sum, m) => sum + (m.meters ?? 0), 0),
      profiles: profiles.length,
    };
  });
}
