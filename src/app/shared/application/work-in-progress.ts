import {InjectionToken, Signal} from '@angular/core';

/**
 * Something the user is building and has not finished yet (e.g. the quote in
 * progress), shown in the top bar so it is never lost while moving between
 * pages. The shell does not know what it is; a business context provides it.
 */
export interface WorkInProgress {
  /** Items in it; nothing is shown while 0 and not editing. */
  count: Signal<number>;
  /** Amount so far, in soles. */
  total: Signal<number>;
  /** Number of the saved document being changed, or null for a new one. */
  editingNumber: Signal<string | null>;
  /** Page where it is finished. */
  link: string;
}

export const WORK_IN_PROGRESS = new InjectionToken<WorkInProgress>('WORK_IN_PROGRESS');
