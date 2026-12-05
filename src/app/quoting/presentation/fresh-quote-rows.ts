import {computed, DestroyRef, inject, Injectable, Signal} from '@angular/core';
import {QuotingStore} from '../application/quoting.store';

/**
 * Remembers the last row of the quote the seller saw in the quoter, so rows
 * added afterwards (a glass line just added, or products added from the
 * catalog while the quoter was closed) can be highlighted once. Row ids grow
 * for glass lines, products and extras alike.
 */
@Injectable({providedIn: 'root'})
export class FreshQuoteRows {
  private readonly quoting = inject(QuotingStore);
  /** Last id seen when the quoter was left; null before the first visit. */
  private seenUpTo: number | null = null;

  /** Highest row id on the quote being built (0 when empty). */
  readonly lastId: Signal<number> = computed(() => Math.max(0,
    ...this.quoting.lineViews().map(v => v.line.id),
    ...this.quoting.productViews().map(v => v.line.id),
    ...this.quoting.extraViews().map(v => v.extra.id)));

  /**
   * Called by the quoter when it opens: returns the id after which rows are new
   * for this visit and marks everything as seen when the quoter closes. On the
   * first visit (or after reloading the page) nothing counts as new.
   */
  openVisit(destroyRef: DestroyRef): number {
    const newAfter = this.seenUpTo ?? this.lastId();
    destroyRef.onDestroy(() => this.seenUpTo = this.lastId());
    return newAfter;
  }
}
