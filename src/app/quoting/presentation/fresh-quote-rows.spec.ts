import {DestroyRef, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {FreshQuoteRows} from './fresh-quote-rows';
import {QuotingStore} from '../application/quoting.store';

/** Only the row ids matter here. */
class FakeQuotingStore {
  readonly lines = signal<number[]>([]);
  readonly products = signal<number[]>([]);
  readonly extras = signal<number[]>([]);
  readonly lineViews = () => this.lines().map(id => ({line: {id}}));
  readonly productViews = () => this.products().map(id => ({line: {id}}));
  readonly extraViews = () => this.extras().map(id => ({extra: {id}}));
}

/** A quoter visit that can be closed, like the component's DestroyRef. */
function visit(): {ref: DestroyRef; close: () => void} {
  const callbacks: (() => void)[] = [];
  const ref = {onDestroy: (fn: () => void) => { callbacks.push(fn); return () => {}; }, destroyed: false} as unknown as DestroyRef;
  return {ref, close: () => callbacks.forEach(fn => fn())};
}

describe('FreshQuoteRows', () => {
  let quoting: FakeQuotingStore;
  let fresh: FreshQuoteRows;

  beforeEach(() => {
    quoting = new FakeQuotingStore();
    TestBed.configureTestingModule({providers: [{provide: QuotingStore, useValue: quoting}]});
    fresh = TestBed.inject(FreshQuoteRows);
  });

  it('marks nothing as new on the first visit, even with a restored draft', () => {
    quoting.lines.set([1, 2]);
    quoting.products.set([3]);
    expect(fresh.openVisit(visit().ref)).toBe(3);
  });

  it('marks as new the products added in the catalog while the quoter was closed', () => {
    quoting.lines.set([1]);
    const first = visit();
    fresh.openVisit(first.ref);
    quoting.lines.set([1, 2]);           // glass added in the quoter
    first.close();                       // goes to the catalog
    quoting.products.set([3, 4]);        // two products added there

    expect(fresh.openVisit(visit().ref)).toBe(2);
  });

  it('counts extras and an empty quote', () => {
    expect(fresh.lastId()).toBe(0);
    quoting.extras.set([7]);
    expect(fresh.lastId()).toBe(7);
  });
});
