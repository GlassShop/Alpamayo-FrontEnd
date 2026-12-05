import {StockItemRef, stockItemsOf} from './product-stock';

const items: StockItemRef[] = [
  {id: 1, productId: 10, color: 'Negro'},
  {id: 2, productId: 10, color: 'Natural'},
  {id: 3, productId: null, color: '', glassTypeId: 4, widthCm: 330, heightCm: 214},
  {id: 4, productId: null, color: '', glassTypeId: 4, widthCm: 244, heightCm: 183},
  {id: 5, productId: null, color: '', glassTypeId: 5, widthCm: 330, heightCm: 214},
];

const profile = {id: 10, category: 'ALUMINUM_SERIES' as const, glassTypeId: null, widthCm: null, heightCm: null};
const sheet = {id: 50, category: 'GLASS_SHEET' as const, glassTypeId: 4, widthCm: 330, heightCm: 214};

describe('stockItemsOf', () => {
  it('finds a product by its own items, in one colour or in all of them', () => {
    expect(stockItemsOf(profile, items, ' negro ').map(i => i.id)).toEqual([1]);
    expect(stockItemsOf(profile, items).map(i => i.id)).toEqual([1, 2]);
  });

  it('finds a whole glass sheet by glass type and size, whatever colour is asked', () => {
    expect(stockItemsOf(sheet, items).map(i => i.id)).toEqual([3]);
    expect(stockItemsOf(sheet, items, '').map(i => i.id)).toEqual([3]);
  });
});
