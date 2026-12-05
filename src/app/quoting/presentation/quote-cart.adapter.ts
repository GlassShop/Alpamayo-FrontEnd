import {inject, Injectable} from '@angular/core';
import {Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {QuoteCart} from '../../catalog/application/quote-cart';
import {QuotingStore} from '../application/quoting.store';
import {AddProductDialog, AddProductDialogData} from './components/add-product-dialog/add-product-dialog';

export const QUOTER_PATH = '/cotizador';
/** `/cotizador?vidrio=5` opens the quoter with that glass type chosen. */
export const GLASS_PARAM = 'vidrio';
/** `/cotizador?linea=12` opens glass line 12 of the quote being built in the quoter form. */
export const LINE_PARAM = 'linea';
/** Whole products (glass sheets, aluminium, accessories…) are added on their own page. */
export const PRODUCTS_PATH = '/productos';
/** The quote being built, in full: customer, every line, extras, totals and saving. */
export const CURRENT_QUOTE_PATH = '/cotizacion';
/** Where projects (windows and mamparas from a recipe) are quoted and added to the quote. */
export const PROJECTS_QUOTE_PATH = '/proyectos/cotizar';

/** Lets the catalog add products to the quote being built (see {@link QuoteCart}). */
@Injectable()
export class QuoteCartAdapter implements QuoteCart {
  private readonly quoting = inject(QuotingStore);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly rowCount = this.quoting.rowCount;
  readonly total = this.quoting.total;

  addProduct(productId: number): void {
    this.dialog.open<AddProductDialog, AddProductDialogData>(AddProductDialog, {
      data: {productId}, width: '520px', maxWidth: 'calc(100vw - 32px)', autoFocus: '#ap-qty', panelClass: 'al-dialog'
    });
  }

  quoteGlass(glassTypeId: number): void {
    this.router.navigate([QUOTER_PATH], {queryParams: {[GLASS_PARAM]: glassTypeId}}).then();
  }

  open(): void {
    this.router.navigate([CURRENT_QUOTE_PATH]).then();
  }
}
