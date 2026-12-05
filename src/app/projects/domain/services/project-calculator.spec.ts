import {Product} from '../../../catalog/domain/model/product.entity';
import {Recipe} from '../model/recipe.entity';
import {DEFAULT_PROJECT_SETTINGS} from '../model/project-settings.entity';
import {calculateProject, ProjectInput, ProjectMaterial} from './project-calculator';

const B = (perWidth: number, plusMm = 0) => ({perWidth, perHeight: 0, plusMm});
const A = (perHeight: number, plusMm = 0) => ({perWidth: 0, perHeight, plusMm});

/** Serie 25, sliding window with 2 leaves, as in the supplier's formula table. */
const serie25: Recipe = {
  id: 1, seriesId: 6, kind: 'WINDOW', name: 'Ventana corrediza 2 hojas', leaves: 2,
  profiles: [
    {productId: 32, pieces: 1, length: B(1, -16), cut: '90°', purpose: 'Riel de arriba'},
    {productId: 33, pieces: 1, length: B(1, -16), cut: '90°', purpose: 'Riel de abajo'},
    {productId: 38, pieces: 2, length: A(1), cut: '90°', purpose: 'Jambas'},
    {productId: 34, pieces: 2, length: B(0.5, 5), cut: '90°', purpose: 'Cabezal'},
    {productId: 35, pieces: 2, length: B(0.5, 3), cut: '90°', purpose: 'Zócalo'},
    {productId: 36, pieces: 2, length: A(1, -34), cut: '90°', purpose: 'Parante'},
    {productId: 37, pieces: 2, length: A(1, -34), cut: '90°', purpose: 'Traslapo'},
  ],
  glass: {panes: 2, width: B(0.5, -65), height: A(1, -127), thicknessesMm: [4, 6, 8]},
  glazing: {
    meters: {perWidth: 2, perHeight: 4, plusMm: 0}, purpose: 'Sujeta el vidrio',
    byThickness: [
      {thicknessMm: 4, productId: 497, purpose: null},
      {thicknessMm: 6, productId: 531, purpose: null},
      {thicknessMm: 8, productId: 290, purpose: 'Silicona en vez de burlete'},
    ],
  },
  hardware: [
    {productId: 494, quantity: null, meters: {perWidth: 4, perHeight: 6, plusMm: 0}, purpose: 'Felpa'},
    {productId: 508, quantity: 4, meters: null, purpose: 'Guías'},
    {productId: 335, quantity: 4, meters: null, purpose: 'Garruchas'},
  ],
  siliconeProductId: 290,
};

/** Test fixtures only: real prices always come from the API. */
const product = (id: number, saleUnit: Product['saleUnit'], publicPrice: number | null, rollMeters: number | null = null): Product => ({
  id, category: saleUnit === 'BAR' ? 'ALUMINUM_SERIES' : 'ACCESSORY', code: String(id), name: `P${id}`, seriesId: null, brand: '',
  weightClass: null, glassTypeId: null, widthCm: null, heightCm: null, saleUnit, rollMeters, publicPrice,
});
const catalog = new Map<number, Product>([
  [32, product(32, 'BAR', 95)], [33, product(33, 'BAR', 95)], [38, product(38, 'BAR', 70)], [34, product(34, 'BAR', 68)],
  [35, product(35, 'BAR', 90)], [36, product(36, 'BAR', 78)], [37, product(37, 'BAR', 77)],
  [497, product(497, 'ROLL', 40, 100)], [531, product(531, 'ROLL', 50, 100)], [290, product(290, 'TUBE', 18, 10)],
  [494, product(494, 'ROLL', 160, 250)], [508, product(508, 'UNIT', 1.5)], [335, product(335, 'UNIT', 3)],
]);
const find = (id: number) => catalog.get(id);

const window150x120: ProjectInput = {widthMm: 1500, heightMm: 1200, units: 1, glass: {glassTypeId: 18, thicknessMm: 6, pricePerSqFt: 4}, extraSiliconeTubes: 0};
const line = (materials: ProjectMaterial[], productId: number | null) => materials.find(m => m.productId === productId)!;

describe('calculateProject', () => {
  it('cuts every profile with the formulas of the plan', () => {
    const {result} = calculateProject(serie25, window150x120, find, DEFAULT_PROJECT_SETTINGS);
    expect(result!.cuts.map(c => [c.productId, c.pieces, c.lengthMm])).toEqual([
      [32, 1, 1484], [33, 1, 1484], [38, 2, 1200], [34, 2, 755], [35, 2, 753], [36, 2, 1166], [37, 2, 1166],
    ]);
  });

  it('charges the aluminium by the metre of a 5.95 m bar, plus the waste', () => {
    const {result} = calculateProject(serie25, window150x120, find, DEFAULT_PROJECT_SETTINGS);
    // Jambas: 2 × 1.20 m = 2.40 m cut, 2.52 m with 5 % waste, at S/ 70 ÷ 5.95 the metre.
    expect(line(result!.materials, 38)).toMatchObject({kind: 'PROFILE', meters: 2.4, quantity: 2.52, unit: 'M', total: 29.65});
  });

  it('charges the glass like cut glass: panes rounded up to 5 cm, 900 cm² per square foot', () => {
    const {result} = calculateProject(serie25, window150x120, find, DEFAULT_PROJECT_SETTINGS);
    // 2 panes of 685 × 1073 mm → 70 × 110 cm → 8.5556 ft² each.
    expect(result!.glass).toEqual({panes: 2, widthMm: 685, heightMm: 1073});
    expect(line(result!.materials, null)).toMatchObject({kind: 'GLASS', quantity: 17.1111, unit: 'FT2', total: 68.44});
  });

  it('holds the glass with the gasket of its thickness, charged by the metre of its roll', () => {
    const {result} = calculateProject(serie25, window150x120, find, DEFAULT_PROJECT_SETTINGS);
    // 4A + 2B = 7.8 m at S/ 50 ÷ 100 m.
    expect(line(result!.materials, 531)).toMatchObject({kind: 'GLAZING', quantity: 7.8, unit: 'M', total: 3.9, purpose: 'Sujeta el vidrio'});
    expect(line(result!.materials, 494)).toMatchObject({quantity: 13.2, total: 8.45});
    expect(line(result!.materials, 508)).toMatchObject({quantity: 4, unit: 'UNIT', total: 6});
  });

  it('uses whole tubes of silicone instead of gasket with 8 mm glass', () => {
    const {result} = calculateProject(serie25, {...window150x120, glass: {glassTypeId: 24, thicknessMm: 8, pricePerSqFt: 9}}, find, DEFAULT_PROJECT_SETTINGS);
    expect(result!.materials.some(m => m.productId === 531)).toBe(false);
    // 7.8 m to seal, one tube seals 10 m → 1 tube.
    expect(line(result!.materials, 290)).toMatchObject({kind: 'GLAZING', quantity: 1, unit: 'TUBE', meters: 7.8, total: 18, purpose: 'Silicona en vez de burlete'});
  });

  it('adds the silicone typed by the seller and multiplies everything by the windows', () => {
    const {result} = calculateProject(serie25, {...window150x120, units: 3, extraSiliconeTubes: 2}, find, DEFAULT_PROJECT_SETTINGS);
    expect(result!.cuts[2]).toMatchObject({pieces: 6, lengthMm: 1200});
    expect(result!.glass.panes).toBe(6);
    expect(line(result!.materials, 335)).toMatchObject({quantity: 12, total: 36});
    expect(result!.materials.find(m => m.kind === 'SILICONE')).toMatchObject({quantity: 2, unit: 'TUBE', total: 36});
    expect(result!.unitTotal).toBe(Math.round(result!.total / 3 * 100) / 100);
  });

  it('adds risk, labour and profit on the materials', () => {
    const {result} = calculateProject(serie25, window150x120, find, DEFAULT_PROJECT_SETTINGS);
    const r = result!;
    expect(r.missingPrices).toBe(0);
    expect(r.materialsTotal).toBe(Math.round(r.materials.reduce((s, m) => s + m.total!, 0) * 100) / 100);
    expect(r.risk).toBe(Math.round(r.materialsTotal * 10) / 100);
    expect(r.profit).toBe(Math.round(r.materialsTotal * 15) / 100);
    expect(r.total).toBeCloseTo(r.materialsTotal + r.risk + r.labor + r.profit, 2);
  });

  it('leaves out of the totals, and counts, the materials still without price', () => {
    const noPrice = (id: number) => id === 494 ? product(494, 'ROLL', 160) : id === 290 ? product(290, 'TUBE', 18) : find(id);
    const {result} = calculateProject(serie25, {...window150x120, glass: {glassTypeId: 24, thicknessMm: 8, pricePerSqFt: null}}, noPrice, DEFAULT_PROJECT_SETTINGS);
    expect(result!.missingPrices).toBe(3);
    expect(line(result!.materials, 290)).toMatchObject({quantity: null, meters: 7.8, total: null});
  });

  it('refuses wrong measures, a window too small for its cuts and a glass the profiles do not take', () => {
    const outcome = (input: Partial<ProjectInput>) => calculateProject(serie25, {...window150x120, ...input}, find, DEFAULT_PROJECT_SETTINGS).problem;
    expect(outcome({widthMm: 0})).toBe('invalid-measures');
    expect(outcome({units: 1.5})).toBe('invalid-units');
    expect(outcome({extraSiliconeTubes: -1})).toBe('invalid-silicone');
    expect(outcome({widthMm: 120})).toBe('too-small');
    expect(outcome({glass: null})).toBe('no-glass');
    expect(outcome({glass: {glassTypeId: 25, thicknessMm: 10, pricePerSqFt: 12}})).toBe('glass-not-allowed');
  });
});
