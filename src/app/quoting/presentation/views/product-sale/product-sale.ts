import {Component, inject, OnInit, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {QuotingStore} from '../../../application/quoting.store';
import {SaleSettingsStore} from '../../../../catalog/application/sale-settings.store';
import {ProductPicker} from '../../components/product-picker/product-picker';
import {PickedProducts} from '../../components/picked-products/picked-products';
import {CURRENT_QUOTE_PATH} from '../../quote-cart.adapter';

/**
 * Product counter: whole products (glass sheets, aluminium, accessories,
 * acrylics) as cards. Once the seller picks one, the picked products open on
 * the right, where quantity and price are set and they are added to the quote.
 */
@Component({
  selector: 'app-product-sale',
  imports: [RouterLink, TranslatePipe, MatIconModule, ProductPicker, PickedProducts],
  templateUrl: './product-sale.html',
  styleUrl: './product-sale.css'
})
export class ProductSale implements OnInit {
  readonly quoting = inject(QuotingStore);
  private readonly saleSettings = inject(SaleSettingsStore);
  readonly currentQuotePath = CURRENT_QUOTE_PATH;
  /** How many products were just added to the quote, to confirm it. */
  readonly justAdded = signal<number | null>(null);

  ngOnInit(): void { this.saleSettings.ensureLoaded(); }
}
