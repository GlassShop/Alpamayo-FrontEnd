import {Component, computed, effect, inject, signal, untracked} from '@angular/core';
import {DatePipe} from '@angular/common';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {map} from 'rxjs';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe, TranslateService} from '@ngx-translate/core';
import {SavedQuotesStore} from '../../../../quoting/application/saved-quotes.store';
import {customerLabel} from '../../../../quoting/domain/model/saved-quote.entity';
import {ProjectBreakdown} from '../../components/project-breakdown/project-breakdown';
import {SHEETS_PATH} from '../../projects-paths';
import {swingsLayout} from '../../../domain/model/recipe.entity';
import {buildProjectSheet, projectSheetFileName} from '../../../infrastructure/project-sheet.writer';

/**
 * Ficha del proyecto: the projects of one contract as the workshop needs
 * them, with the contract data, each project's measures, leaves and glass,
 * its materials and its cut list, without prices. It can be printed, saved
 * as PDF from the print window, or downloaded as Excel.
 */
@Component({
  selector: 'app-project-sheet',
  imports: [DatePipe, RouterLink, MatIconModule, TranslatePipe, ProjectBreakdown],
  templateUrl: './project-sheet.html',
  styleUrl: './project-sheet.css'
})
export class ProjectSheet {
  readonly store = inject(SavedQuotesStore);
  readonly sheetsPath = SHEETS_PATH;

  private readonly quoteId = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => Number(p.get('quoteId')))), {initialValue: NaN});

  /** The contract, once loaded and only when it has projects. */
  readonly quote = computed(() => {
    const quote = this.store.current();
    return quote && quote.id === this.quoteId() && quote.kind === 'CONTRACT' && quote.projects.length ? quote : null;
  });
  readonly customer = computed(() => customerLabel(this.quote()?.customer));

  constructor() {
    effect(() => {
      const id = this.quoteId();
      if (Number.isInteger(id) && id > 0) untracked(() => this.store.open(id));
    });
  }

  /** The leaves of a project ("F/C/C/F") one by one, to draw them. */
  leaves(layout: string): string[] { return layout.split('/'); }

  /** A door's leaves swing ("B"): the sheet says "1 hoja batiente" instead of the letters. */
  swings(layout: string): boolean { return swingsLayout(layout); }

  /** "2: 60 · 4: 80": the widths the seller gave to fixed leaves, or '' when they all share the width. */
  ownWidths(widths: (number | null)[] | undefined): string {
    return (widths ?? []).map((w, i) => w === null ? '' : `${i + 1}: ${w}`).filter(Boolean).join(' · ');
  }

  private readonly translate = inject(TranslateService);
  readonly excelBusy = signal(false);
  readonly excelFailed = signal(false);

  print(): void { globalThis.print?.(); }

  /** Opens the print window named after the contract, so "Guardar como PDF" suggests "ficha-CON-000004". */
  savePdf(): void {
    const quote = this.quote();
    if (!quote) return;
    const title = document.title;
    document.title = `ficha-${quote.number}`;
    globalThis.print?.();
    document.title = title;
  }

  async downloadExcel(): Promise<void> {
    const quote = this.quote();
    if (!quote || this.excelBusy()) return;
    this.excelBusy.set(true);
    this.excelFailed.set(false);
    try {
      const blob = await buildProjectSheet(quote, (key, params) => this.translate.instant(key, params));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = projectSheetFileName(quote);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.excelFailed.set(true);
    } finally {
      this.excelBusy.set(false);
    }
  }
}
