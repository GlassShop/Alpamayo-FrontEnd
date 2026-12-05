import {Component, computed, effect, inject, untracked} from '@angular/core';
import {DatePipe} from '@angular/common';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {map} from 'rxjs';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {SavedQuotesStore} from '../../../../quoting/application/saved-quotes.store';
import {customerLabel} from '../../../../quoting/domain/model/saved-quote.entity';
import {ProjectBreakdown} from '../../components/project-breakdown/project-breakdown';
import {SHEETS_PATH} from '../../projects-paths';

/**
 * Ficha del proyecto: the projects of one contract as the workshop needs
 * them, with the contract data, each project's measures, leaves and glass,
 * its materials and its cut list, without prices. Printable.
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

  print(): void { globalThis.print?.(); }
}
