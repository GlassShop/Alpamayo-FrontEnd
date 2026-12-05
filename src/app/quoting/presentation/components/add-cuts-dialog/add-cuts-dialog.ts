import {Component, computed, inject} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {Router} from '@angular/router';
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {glassTypeLabel} from '../../../../catalog/domain/model/glass-type.entity';
import {QuotingStore} from '../../../application/quoting.store';
import {roundMoney} from '../../../domain/services/square-foot-calculator';
import {GlassMaterialsView} from '../../glass-materials.view';
import {CURRENT_QUOTE_PATH, PRODUCTS_PATH} from '../../quote-cart.adapter';

/** Where the seller goes after adding the cuts. */
export type AfterAdding = 'glass' | 'products' | 'quote';

/**
 * Review before the cut list joins the quote: every cut, the sheets each glass
 * takes (and whether the stock is enough), and how the quote total changes.
 * Then the seller keeps adding glass, goes to add products, or goes to the
 * quote to finish it. Closes with true once the cuts were added.
 */
@Component({
  selector: 'app-add-cuts-dialog',
  imports: [DecimalPipe, MatDialogModule, MatIconModule, TranslatePipe],
  templateUrl: './add-cuts-dialog.html',
  styleUrl: './add-cuts-dialog.css'
})
export class AddCutsDialog {
  readonly quoting = inject(QuotingStore);
  private readonly materialsView = inject(GlassMaterialsView);
  private readonly ref = inject(MatDialogRef<AddCutsDialog, boolean>);
  private readonly router = inject(Router);

  readonly label = glassTypeLabel;
  readonly summary = computed(() => this.materialsView.summarize(this.quoting.cutViews()));
  readonly totalAfter = computed(() => roundMoney(this.quoting.total() + this.quoting.cutsTotal()));

  add(next: AfterAdding): void {
    if (!this.quoting.addCutsToQuote()) return;
    this.ref.close(true);
    if (next === 'products') this.router.navigate([PRODUCTS_PATH]).then();
    else if (next === 'quote') this.router.navigate([CURRENT_QUOTE_PATH]).then();
  }

  cancel(): void { this.ref.close(false); }
}
