import {MeasureUnit} from './measure-unit';
import {DocType} from './document-id';
import {Currency, PaymentMethod} from './payment-method';
import {SaleUnit} from '../../../catalog/domain/model/product.entity';
import {QuotePayment} from './quote-payment.entity';
import {SavedProjectLine} from './quote-project.entity';

/**
 * The three documents a quote can become:
 * - SALE (venta): simple goods sold at once — paid in full, the stock leaves one site;
 * - PROFORMA: what a project would cost, every customer field optional; it can become a contract;
 * - CONTRACT (contrato): the customer commits; every field required, paid with advance and payments.
 */
export type QuoteKind = 'SALE' | 'PROFORMA' | 'CONTRACT';

export const QUOTE_KINDS: readonly QuoteKind[] = ['SALE', 'PROFORMA', 'CONTRACT'];

/**
 * Who the document is for. A contract always has the document and the name;
 * a sale or a proforma may have none of them (its code identifies it).
 */
export interface QuoteCustomer {
  docType?: DocType;
  docNumber?: string;
  name?: string;
  phone?: string;
  address?: string;
}

/** A glass line frozen at the moment the quote was saved. */
export interface SavedGlassLine {
  glassTypeId: number;
  description: string;
  width: number;
  height: number;
  unit: MeasureUnit;
  billedWidthCm: number;
  billedHeightCm: number;
  quantity: number;
  squareFeet: number;
  /** Final price per square foot charged to the customer. */
  pricePerSqFt: number;
  /** Price per square foot of the catalog when it was saved; missing in quotes saved before discounts existed (same as pricePerSqFt). */
  catalogPricePerSqFt?: number;
  /** Price of one piece. */
  unitPrice: number;
  total: number;
  reference?: string;
}

/** A catalog product frozen at the moment the quote was saved. */
export interface SavedProductLine {
  productId: number;
  /** "6001 Marco doble corredizo" — code, name and brand as they were. */
  description: string;
  color: string;
  saleUnit: SaleUnit;
  quantity: number;
  /** Public price when it was saved. */
  catalogUnitPrice: number;
  /** Final unit price charged to the customer. */
  unitPrice: number;
  total: number;
}

/** An additional concept frozen at the moment the quote was saved. */
export interface SavedExtraLine {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

/** Everything the seller fills in when saving. A proforma has no payment method and no terms. */
export interface QuoteDetails {
  customer: QuoteCustomer;
  paymentMethod: PaymentMethod | null;
  advance: number;
  termsAccepted: boolean;
  notes?: string;
}

/**
 * OPEN: a proforma, or a contract not sold yet (it can be edited while it has no payments).
 * SOLD: the goods left the shop. ANNULLED: a sale the CEO annulled (the stock went back).
 * CONVERTED: a proforma that became a contract.
 */
export type QuoteStatus = 'OPEN' | 'SOLD' | 'ANNULLED' | 'CONVERTED';

/** Another document this one is linked to. */
export interface QuoteLink {
  id: number;
  number: string;
}

/** Units of one inventory item that left with the sale, for one product line of the quote. */
export interface SaleLine {
  /** Position of the product in `products`. */
  productIndex: number;
  itemId: number;
  quantity: number;
}

/** Who sold the quote, when, and from which site the goods left. */
export interface QuoteSale {
  siteId: number;
  siteName: string;
  at: string;
  by: {id: number; fullName: string};
  lines: SaleLine[];
}

/** A sale the CEO annulled: the stock went back and the quote was reopened. */
export interface CancelledSale extends QuoteSale {
  cancelledAt: string;
  cancelledBy: {id: number; fullName: string};
  reason: string;
}

/**
 * A saved quote. Prices and totals are a snapshot: what was promised to the
 * customer does not change if the CEO changes prices later.
 */
export interface SavedQuote extends QuoteDetails {
  id: number;
  /** Contracts saved before the three kinds existed are CONTRACT. */
  kind: QuoteKind;
  /** "VEN-000001", "PRO-000001" or "CON-000001" ("COT-…" for older contracts), assigned by the server. */
  number: string;
  createdAt: string;
  updatedAt: string;
  seller: {id: number; fullName: string};
  priceList: {id: number; name: string};
  currency: Currency;
  lines: SavedGlassLine[];
  /** Empty in quotes saved before products could be quoted. */
  products: SavedProductLine[];
  /** Windows and mamparas built from a recipe, with their sheet for the workshop; only in proformas and contracts. Empty in older quotes. */
  projects: SavedProjectLine[];
  extras: SavedExtraLine[];
  total: number;
  subtotal: number;
  igv: number;
  /** total − advance − payments that count. */
  balance: number;
  /** OPEN in quotes saved before sales existed. */
  status: QuoteStatus;
  /** Set while the quote is SOLD. */
  sale: QuoteSale | null;
  /** Sales annulled by the CEO, oldest first. */
  cancelledSales: CancelledSale[];
  /** Payments after the advance, oldest first (annulled ones included, marked). */
  payments: QuotePayment[];
  /** A contract made from a proforma. */
  fromProforma?: QuoteLink;
  /** A proforma that became this contract. */
  convertedTo?: QuoteLink;
}

/** Body sent to create or update a quote (the server assigns id, number, seller, dates and the sale state). */
export type QuoteDraftSnapshot = Omit<SavedQuote,
  'id' | 'number' | 'createdAt' | 'updatedAt' | 'seller' | 'status' | 'sale' | 'cancelledSales' | 'payments' | 'fromProforma' | 'convertedTo'>;

/** "Constructora Ñandú", or the document number, or empty when the customer was not given. */
export function customerLabel(customer: QuoteCustomer | null | undefined): string {
  return customer?.name?.trim() || (customer?.docNumber ? `${customer.docType ?? ''} ${customer.docNumber}`.trim() : '');
}

/**
 * Amount taken off the catalog prices, in soles (0 when nothing was lowered).
 * Raised prices do not offset discounts on other lines.
 */
export function quoteDiscount(quote: Pick<SavedQuote, 'lines' | 'products'>): number {
  const glass = quote.lines.reduce((acc, l) => {
    // The total is proportional to the price per ft²; rounded square feet would lose a few cents.
    const catalogTotal = Math.round(l.total * (l.catalogPricePerSqFt ?? l.pricePerSqFt) / l.pricePerSqFt * 100) / 100;
    return acc + Math.max(0, catalogTotal - l.total);
  }, 0);
  const products = (quote.products ?? []).reduce((acc, p) => acc + Math.max(0, (p.catalogUnitPrice - p.unitPrice) * p.quantity), 0);
  return Math.round((glass + products) * 100) / 100;
}
