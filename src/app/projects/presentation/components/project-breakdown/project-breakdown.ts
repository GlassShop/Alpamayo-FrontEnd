import {Component, computed, inject, input} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {glassTypeLabel, GlassType} from '../../../../catalog/domain/model/glass-type.entity';
import {productLabel} from '../../../../catalog/domain/model/product.entity';
import {formatMeasure, Recipe} from '../../../domain/model/recipe.entity';
import {ProjectMaterial, ProjectResult} from '../../../domain/services/project-calculator';

/**
 * What a project needs to be built: every material with why it goes, and the
 * cut list with the formula of each cut as in the plans. Prices only when
 * `showPrices` (the CEO).
 */
@Component({
  selector: 'app-project-breakdown',
  imports: [DecimalPipe, MatIconModule, TranslatePipe],
  templateUrl: './project-breakdown.html',
  styleUrl: './project-breakdown.css'
})
export class ProjectBreakdown {
  private readonly products = inject(ProductsStore);

  readonly result = input.required<ProjectResult>();
  readonly recipe = input.required<Recipe>();
  readonly leafCount = input.required<number>();
  readonly glass = input<GlassType | null>(null);
  readonly showPrices = input(false);
  readonly wastePercent = input(0);

  readonly glassName = computed(() => { const glass = this.glass(); return glass ? glassTypeLabel(glass) : ''; });

  /** The cut list with the formula of each cut for this number of leaves. */
  readonly cuts = computed(() => this.result().cuts.map(cut => ({
    ...cut, label: this.label(cut.productId), formula: formatMeasure(cut.length, this.leafCount()),
  })));

  readonly materials = computed(() => this.result().materials.map(m => ({
    ...m, label: m.productId === null ? this.glassName() : this.label(m.productId),
  })));

  readonly glassSize = computed(() => {
    const {width, height} = this.recipe().glass;
    return `(${formatMeasure(width, this.leafCount())}) × (${formatMeasure(height, this.leafCount())})`;
  });

  /** Key of the quantity text: "2.52 m", "17.11 pie²", "4 unid.", "1 tubo"... */
  quantityKey(m: ProjectMaterial): string {
    if (m.unit === 'TUBE' && m.quantity === null) return 'projects.quantity.TUBE-unknown';
    return `projects.quantity.${m.unit}`;
  }

  private label(productId: number): string {
    const product = this.products.product(productId);
    return product ? productLabel(product) : `#${productId}`;
  }
}
