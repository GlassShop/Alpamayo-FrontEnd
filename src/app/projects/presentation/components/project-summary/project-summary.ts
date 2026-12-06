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
 * the openings as charged (width × height up to 5 cm, not the materials), the leaves, the price per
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
  /** The real opening, as typed. */
  readonly widthMm = input.required<number | null>();
  readonly heightMm = input.required<number | null>();
  /** The opening as it is charged: each side up to the next 5 cm. */
  readonly billed = input<{widthMm: number; heightMm: number} | null>(null);
  readonly leaves = input.required<readonly Leaf[]>();
  /** Columns of a wall of cells; 0 for any other model. */
  readonly columns = input<number>(0);
  readonly units = input.required<number>();
  /** The unit the seller types the measures in. */
  readonly unit = input<MeasureUnit>('cm');
  /** WINDOW, MAMPARA, DOOR or WALL, for the wording. */
  readonly kind = input.required<string>();

  /** Prices already include IGV: the subtotal and the IGV are taken out of the total. */
  readonly money = computed(() => {
    const result = this.result();
    const total = result?.total ?? 0;
    return {unit: result?.unitTotal ?? 0, total, subtotal: subtotalWithoutIgv(total), igv: igvOf(total)};
  });

  readonly figures = computed(() => {
    const width = this.widthMm(), height = this.heightMm();
    const billed = this.billed();
    // The area is the one charged, so the price per m² matches it.
    const eachM2 = billed && width && height && width > 0 && height > 0 ? billed.widthMm * billed.heightMm / 1_000_000 : 0;
    const rounded = !!billed && (billed.widthMm !== width || billed.heightMm !== height);
    const totalM2 = eachM2 * this.units();
    const leaves = this.leaves();
    const total = this.money().total;
    return {
      eachM2, totalM2,
      width: width ? measureIn(width, this.unit()) : 0, height: height ? measureIn(height, this.unit()) : 0,
      billedWidth: rounded ? measureIn(billed.widthMm, this.unit()) : null, billedHeight: rounded ? measureIn(billed.heightMm, this.unit()) : null,
      layout: this.columns() ? `${this.columns()} × ${leaves.length / this.columns()}` : leavesLabel(leaves), swing: leaves.length > 0 && leaves.every(l => l === 'B'), count: leaves.length,
      sliding: leaves.filter(l => l === 'C').length, projecting: leaves.filter(l => l === 'P').length, swinging: leaves.filter(l => l === 'B').length, fixed: leaves.filter(l => l === 'F').length,
      perM2: totalM2 > 0 && total > 0 ? roundMoney(total / totalM2) : 0,
    };
  });
}
