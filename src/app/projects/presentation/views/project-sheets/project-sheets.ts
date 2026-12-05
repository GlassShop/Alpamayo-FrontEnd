import {Component, computed, inject, OnInit, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {SavedQuotesStore} from '../../../../quoting/application/saved-quotes.store';
import {IamStore} from '../../../../iam/application/iam.store';
import {customerLabel} from '../../../../quoting/domain/model/saved-quote.entity';
import {SHEETS_PATH} from '../../projects-paths';

/**
 * Fichas: the contracts that have projects, newest first, each opening the
 * sheet with its measures, cut list and materials. Sellers see their own
 * contracts; the CEO sees all of them.
 */
@Component({
  selector: 'app-project-sheets',
  imports: [DatePipe, RouterLink, MatIconModule, TranslatePipe],
  templateUrl: './project-sheets.html',
  styleUrl: './project-sheets.css'
})
export class ProjectSheets implements OnInit {
  readonly store = inject(SavedQuotesStore);
  readonly iam = inject(IamStore);
  readonly sheetsPath = SHEETS_PATH;
  readonly search = signal('');

  /** Contracts with projects, newest first, filtered by number, customer or project. */
  readonly rows = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.store.all()
      .filter(q => q.kind === 'CONTRACT' && (q.projects ?? []).length > 0)
      .map(q => ({quote: q, customer: customerLabel(q.customer), projects: q.projects.map(p => p.description)}))
      .filter(r => !text || [r.quote.number, r.customer, ...r.projects].some(v => v.toLowerCase().includes(text)))
      .sort((a, b) => b.quote.createdAt.localeCompare(a.quote.createdAt));
  });

  ngOnInit(): void { this.store.load(); }

  onSearch(event: Event): void { this.search.set((event.target as HTMLInputElement).value); }
}
