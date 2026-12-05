import {pricePerMeter} from './product.entity';

describe('pricePerMeter', () => {
  it('divides the price of the roll by its metres', () => {
    expect(pricePerMeter({saleUnit: 'ROLL', rollMeters: 250, publicPrice: 160})).toBeCloseTo(0.64);
  });

  it('is null until the roll has price and metres, and for anything not sold by the roll', () => {
    expect(pricePerMeter({saleUnit: 'ROLL', rollMeters: null, publicPrice: 160})).toBeNull();
    expect(pricePerMeter({saleUnit: 'ROLL', rollMeters: 250, publicPrice: null})).toBeNull();
    expect(pricePerMeter({saleUnit: 'UNIT', rollMeters: null, publicPrice: 8})).toBeNull();
  });
});
