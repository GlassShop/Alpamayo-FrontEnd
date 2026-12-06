import {Product} from '../../catalog/domain/model/product.entity';
import {measure, Recipe} from '../domain/model/recipe.entity';
import {DEFAULT_PROJECT_SETTINGS} from '../domain/model/project-settings.entity';
import {calculateProject} from '../domain/services/project-calculator';
import {toQuoteProject} from './project-line';

/** Test fixtures only: real recipes and prices come from the API. */
const recipe: Recipe = {
  id: 1, seriesId: 6, kind: 'WINDOW', name: 'Ventana corrediza', leafCounts: [2, 3, 4], opens: 'SLIDE',
  profiles: [{productId: 34, pieces: 1, per: 'LEAF', length: measure({perWidth: 1, perJointMm: 10, splitByLeaves: true}), cut: '90°', purpose: 'Cabezal'}],
  glass: {panes: 1, per: 'LEAF', width: measure({perWidth: 1, perJointMm: 10, splitByLeaves: true, plusMm: -70}), height: measure({perHeight: 1, plusMm: -127}), thicknessesMm: [6]},
  glazing: {meters: measure({perWidth: 2, perLeafHeight: 2}), purpose: 'Sujeta el vidrio', byThickness: [{thicknessMm: 6, productId: 531, purpose: null}]},
  hardware: [{productId: 335, quantity: 2, per: 'SLIDING_LEAF', meters: null, purpose: 'Garruchas'}],
  siliconeProductId: 290,
};
const product = (id: number, name: string, saleUnit: Product['saleUnit'], publicPrice: number, rollMeters: number | null = null): Product => ({
  id, category: saleUnit === 'BAR' ? 'ALUMINUM_SERIES' : 'ACCESSORY', code: saleUnit === 'BAR' ? '2504' : '', name, seriesId: 6, brand: '',
  weightClass: null, glassTypeId: null, widthCm: null, heightCm: null, saleUnit, rollMeters, publicPrice,
});
const catalog = new Map<number, Product>([
  [34, product(34, 'Cabezal', 'BAR', 68)], [531, product(531, 'Burlete p/6mm', 'ROLL', 120, 100)],
  [335, product(335, 'Garrucha serie 25', 'UNIT', 6)], [290, product(290, 'Silicona', 'TUBE', 18, 8)],
]);
const glass = {id: 18, name: 'Vidrio', thicknessMm: 6, color: 'incoloro'};

describe('toQuoteProject', () => {
  const leaves = ['F', 'C', 'C', 'F'] as const;
  const input = {widthMm: 2400, heightMm: 1200, leaves: [...leaves], units: 2, glass: {glassTypeId: 18, thicknessMm: 6, pricePerSqFt: 4}, extraSiliconeTubes: 1};
  // The price is quoted on the opening rounded up to 5 cm; the sheet keeps the real measures.
  const result = calculateProject(recipe, {...input, widthMm: 2400, heightMm: 1200}, id => catalog.get(id), DEFAULT_PROJECT_SETTINGS).result!;
  const build = calculateProject(recipe, {...input, widthMm: 2395, heightMm: 1183}, id => catalog.get(id), DEFAULT_PROJECT_SETTINGS).result!;
  const line = toQuoteProject(
    {recipe, seriesName: 'Serie 25', leaves, widthMm: 2395, heightMm: 1183, units: 2, extraSiliconeTubes: 1, glass, result, build},
    id => catalog.get(id), (key, params) => `${key}${params ? ' ' + JSON.stringify(params) : ''}`);

  it('describes the real project and charges exactly the total of its units, quoted on 2400 × 1200', () => {
    expect(line.description).toBe('Ventana corrediza · Serie 25 · F/C/C/F · 2395 × 1183 mm · Vidrio 6 mm incoloro');
    expect(line).toMatchObject({quantity: 2, unitPrice: result.total / 2});
    expect(Math.round(line.unitPrice * line.quantity * 100) / 100).toBe(result.total);
  });

  it('writes out the sheet with the real measures: cuts with their formula, panes and materials without prices', () => {
    expect(line.sheet).toMatchObject({seriesName: 'Serie 25', kind: 'WINDOW', leaves: 'F/C/C/F', widthMm: 2395, heightMm: 1183, extraSiliconeTubes: 1});
    expect(line.sheet.cuts).toEqual([{profile: '2504 Cabezal', pieces: 8, lengthMm: 606.3, formula: 'B/4 + 7.5', angle: '90°', purpose: 'Cabezal'}]);
    expect(line.sheet.panes).toEqual({count: 8, widthMm: 536.3, heightMm: 1056, formula: '(B/4 − 62.5) × (A − 127)'});
    expect(line.sheet.materials.map(m => m.name)).toEqual(['2504 Cabezal', 'Vidrio 6 mm incoloro', 'Burlete p/6mm', 'Garrucha serie 25', 'Silicona']);
    expect(line.sheet.materials.find(m => m.name === 'Silicona')).toMatchObject({quantity: 1, unit: 'TUBE', purpose: 'projects.materials.silicone-why'});
    // The aluminium is the metres cut (8 × 606.3 mm), not the metres charged with the waste.
    expect(line.sheet.materials[0]).toMatchObject({quantity: 4.8504, bars: 1});
    expect(JSON.stringify(line.sheet)).not.toContain('Price');
  });
});
