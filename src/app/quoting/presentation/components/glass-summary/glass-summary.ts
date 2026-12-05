import {Component, computed, DestroyRef, inject, OnInit, output} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {DecimalPipe} from '@angular/common';
import {MatDialog} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslatePipe} from '@ngx-translate/core';
import {CatalogStore} from '../../../../catalog/application/catalog.store';
import {QuotingStore} from '../../../application/quoting.store';
import {GlassMaterialsView} from '../../glass-materials.view';
import {AddCutsDialog} from '../add-cuts-dialog/add-cuts-dialog';

/**
 * Right side of the glass quoter, as in the Figma "Resumen de materiales &
 * costos": four figures of the cut list — total area, estimated weight, sheets
 * needed and total — and the button that reviews the list and adds it to the
 * quote.
 */
@Component({
  selector: 'app-glass-summary',
  imports: [DecimalPipe, TranslatePipe, MatIconModule, MatTooltipModule],
  templateUrl: './glass-summary.html',
  styleUrl: './glass-summary.css'
})
export class GlassSummary implements OnInit {
  readonly quoting = inject(QuotingStore);
  private readonly catalog = inject(CatalogStore);
  private readonly materialsView = inject(GlassMaterialsView);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  /** The cut list was emptied (added to the quote or cleared), so the quoter resets its form. */
  readonly listDone = output<void>();

  readonly summary = computed(() => this.materialsView.summarize(this.quoting.cutViews()));
  readonly selectedListName = computed(() =>
    this.catalog.priceLists().find(l => l.id === this.quoting.priceListId())?.name ?? ''
  );

  ngOnInit(): void { this.materialsView.ensureLoaded(); }

  review(): void {
    this.dialog.open<AddCutsDialog, void, boolean>(AddCutsDialog, {
      width: '720px', maxWidth: 'calc(100vw - 32px)', panelClass: 'al-dialog', autoFocus: '.acd-primary'
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)) // the dialog may navigate away
      .subscribe(added => { if (added) this.listDone.emit(); });
  }

  clear(): void {
    this.quoting.clearCuts();
    this.listDone.emit();
  }
}
