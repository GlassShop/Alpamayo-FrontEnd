import {Component, computed, input} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {igvOf, roundMoney, subtotalWithoutIgv} from '../../../../quoting/domain/services/square-foot-calculator';
import {Leaf, leavesLabel} from '../../../domain/model/recipe.entity';
import {ProjectResult} from '../../../domain/services/project-calculator';
import {measureIn, MeasureUnit} from '../../../application/projects.store';

/**
 * Summary of the project being quoted, like the glass quoter's: the area of
 * the openings (width × height, not the materials), the leaves, the price per
 * square metre, and the price: one unit, subtotal without IGV, IGV and total.
 * It is always there and fills in as the seller types. Whatever goes under it
 * (add to the list, the CEO's surcharges) is projected in.
 */
@Component({
  selector: 'app-project-summary',
  imports: [DecimalPipe, MatIconModule, TranslatePipe],
  templateUrl: './project-summary.html',
  styleUrl: './project-summary.css'
})
export class ProjectSummary {
  /** Null until the measures and the glass give a price: the prices stay at zero. */
  readonly result = input.required<ProjectResult | null>();
  readonly widthMm = input.required<number | null>();
  readonly heightMm = input.required<number | null>();
  readonly leaves = input.required<readonly Leaf[]>();
  readonly units = input.required<number>();
  /** The unit the seller types the measures in. */
  readonly unit = input<MeasureUnit>('cm');
  /** WINDOW, MAMPARA or DOOR, for the wording. */
  readonly kind = input.required<string>();

  /** Prices already include IGV: the subtotal and the IGV are taken out of the total. */
  readonly money = computed(() => {
    const result = this.result();
    const total = result?.total ?? 0;
    return {unit: result?.unitTotal ?? 0, total, subtotal: subtotalWithoutIgv(total), igv: igvOf(total)};
  });

  readonly figures = computed(() => {
    const width = this.widthMm(), height = this.heightMm();
    const eachM2 = width && height && width > 0 && height > 0 ? width * height / 1_000_000 : 0;
    const totalM2 = eachM2 * this.units();
    const leaves = this.leaves();
    const total = this.money().total;
    return {
      eachM2, totalM2,
      width: width ? measureIn(width, this.unit()) : 0, height: height ? measureIn(height, this.unit()) : 0,
      layout: leavesLabel(leaves),
      sliding: leaves.filter(l => l === 'C').length, fixed: leaves.filter(l => l === 'F').length,
      perM2: totalM2 > 0 && total > 0 ? roundMoney(total / totalM2) : 0,
    };
  });
}
