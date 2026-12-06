import {Product} from '../../../catalog/domain/model/product.entity';
import {measure, Recipe} from '../model/recipe.entity';
import {DEFAULT_PROJECT_SETTINGS} from '../model/project-settings.entity';
import {barsForCuts, billedMm, calculateProject, roundUpToTenth, ProjectInput, ProjectMaterial} from './project-calculator';

/** Each leaf's share of the width plus the overlap at every joint, as in the plans: B/2 + 5 with 2 leaves. */
const leafWidth = (perJointMm: number, plusMm = 0) => measure({perWidth: 1, perJointMm, splitByLeaves: true, plusMm});

/** Serie 25, sliding window or mampara, as in the supplier's formula table (2 leaves) and the rules for 3 and 4. */
const serie25: Recipe = {
  id: 1, seriesId: 6, kind: 'WINDOW', name: 'Ventana corrediza', leafCounts: [2, 3, 4, 5, 6, 7, 8], opens: 'SLIDE',
  profiles: [
    {productId: 32, pieces: 1, per: 'WINDOW', length: measure({perWidth: 1, plusMm: -16}), cut: '90°', purpose: 'Riel de arriba'},
    {productId: 33, pieces: 1, per: 'WINDOW', length: measure({perWidth: 1, plusMm: -16}), cut: '90°', purpose: 'Riel de abajo'},
    {productId: 38, pieces: 2, per: 'WINDOW', length: measure({perHeight: 1}), cut: '90°', purpose: 'Jambas'},
    {productId: 34, pieces: 1, per: 'LEAF', length: leafWidth(10), cut: '90°', purpose: 'Cabezal'},
    {productId: 35, pieces: 1, per: 'LEAF', length: leafWidth(6), cut: '90°', purpose: 'Zócalo'},
    {productId: 36, pieces: 2, per: 'WINDOW', length: measure({perHeight: 1, plusMm: -34}), cut: '90°', purpose: 'Parante'},
    {productId: 37, pieces: 2, per: 'JOINT', length: measure({perHeight: 1, plusMm: -34}), cut: '90°', purpose: 'Traslapo'},
  ],
  glass: {panes: 1, per: 'LEAF', width: leafWidth(10, -70), height: measure({perHeight: 1, plusMm: -127}), thicknessesMm: [4, 6, 8]},
  glazing: {
    meters: measure({perWidth: 2, perLeafHeight: 2}), purpose: 'Sujeta el vidrio',
    byThickness: [
      {thicknessMm: 4, productId: 497, purpose: null},
      {thicknessMm: 6, productId: 531, purpose: null},
      {thicknessMm: 8, productId: 290, purpose: 'Silicona en vez de burlete'},
    ],
  },
  hardware: [
    {productId: 494, quantity: null, per: 'WINDOW', meters: measure({perWidth: 4, perLeafHeight: 3}), purpose: 'Felpa'},
    {productId: 508, quantity: 2, per: 'SLIDING_LEAF', meters: null, purpose: 'Guías'},
    {productId: 335, quantity: 2, per: 'SLIDING_LEAF', meters: null, purpose: 'Garruchas'},
    {productId: 529, quantity: 4, per: 'LEAF', meters: null, purpose: 'Tornillos de las hojas'},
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
  [494, product(494, 'ROLL', 160, 250)], [508, product(508, 'UNIT', 1.5)], [335, product(335, 'UNIT', 3)], [529, product(529, 'UNIT', 0.2)],
]);
const find = (id: number) => catalog.get(id);

const window150x120: ProjectInput = {widthMm: 1500, heightMm: 1200, leaves: ['C', 'C'], units: 1, glass: {glassTypeId: 18, thicknessMm: 6, pricePerSqFt: 4}, extraSiliconeTubes: 0};
const line = (materials: ProjectMaterial[], productId: number | null) => materials.find(m => m.productId === productId)!;

describe('calculateProject', () => {
  it('puts a piece that depends on the height only in its range, like the arm of a projecting window', () => {
    const arm = (productId: number, range: {overHeightMm?: number; upToHeightMm?: number}) =>
      ({productId, quantity: 1, per: 'LEAF' as const, meters: null, purpose: 'Brazo', ...range});
    const awning: Recipe = {...serie25, leafCounts: [1, 2], opens: 'PROJECT', hardware: [arm(508, {upToHeightMm: 600}), arm(335, {overHeightMm: 600, upToHeightMm: 1000}), arm(529, {overHeightMm: 1000})]};
    const armsAt = (heightMm: number) => calculateProject(awning, {...window150x120, heightMm, leaves: ['P']}, find, DEFAULT_PROJECT_SETTINGS)
      .result!.materials.filter(m => m.kind === 'HARDWARE').map(m => m.productId);
    expect(armsAt(600)).toEqual([508]);
    expect(armsAt(601)).toEqual([335]);
    expect(armsAt(1000)).toEqual([335]);
    expect(armsAt(1200)).toEqual([529]);
  });

  it('takes the triple rail from 3 sliding leaves and the insulated leaf frame with thick glass', () => {
    const profile = (productId: number, rest: object) => ({productId, pieces: 1, per: 'WINDOW' as const, length: measure({perWidth: 1}), cut: '45°', purpose: 'Perfil', ...rest});
    const mampara: Recipe = {...serie25, leafCounts: [2, 3, 4], glass: {...serie25.glass, thicknessesMm: [6, 24]},
      glazing: {...serie25.glazing, byThickness: [{thicknessMm: 6, productId: 531, purpose: null}, {thicknessMm: 24, productId: 531, purpose: null}]},
      profiles: [profile(32, {maxSliding: 2}), profile(33, {minSliding: 3}), profile(34, {maxGlassMm: 10}), profile(35, {minGlassMm: 20})]};
    const used = (leaves: ('F' | 'C')[], thicknessMm: number) => calculateProject(mampara, {...window150x120, leaves, glass: {glassTypeId: 1, thicknessMm, pricePerSqFt: 4}},
      find, DEFAULT_PROJECT_SETTINGS).result!.cuts.map(c => c.productId);
    expect(used(['C', 'C'], 6)).toEqual([32, 34]);
    expect(used(['F', 'C', 'C', 'F'], 6)).toEqual([32, 34]);
    expect(used(['C', 'C', 'C'], 6)).toEqual([33, 34]);
    expect(used(['C', 'C'], 24)).toEqual([32, 35]);
  });

  it('adds the lock the seller chose once for each sliding leaf, only if the model offers it', () => {
    const withLocks: Recipe = {...serie25, closures: [335]};
    const locks = (closureProductId: number | null, recipe = withLocks) => calculateProject(recipe, {...window150x120, leaves: ['F', 'C', 'C', 'F'], units: 2, closureProductId},
      find, DEFAULT_PROJECT_SETTINGS).result!.materials.filter(m => m.kind === 'CLOSURE');
    expect(locks(335)).toMatchObject([{productId: 335, quantity: 4, total: 12}]);
    expect(locks(null)).toEqual([]);
    expect(locks(508)).toEqual([]);
    expect(locks(335, serie25)).toEqual([]);
  });

  describe('a wall of cells', () => {
    const w = (plusMm: number) => measure({perWidth: 1, byColumns: true, plusMm});
    const h = (plusMm: number) => measure({perHeight: 1, byRows: true, plusMm});
    const wall: Recipe = {
      ...serie25, kind: 'WALL', opens: 'PROJECT', leafCounts: Array.from({length: 100}, (_, i) => i + 1), grid: {maxColumns: 10, maxRows: 10},
      profiles: [
        {productId: 32, pieces: 1, per: 'COLUMN_LINE', length: measure({perHeight: 1}), cut: '90°', purpose: 'Montantes'},
        {productId: 33, pieces: 1, per: 'ROW_LINE', length: w(-44.45), cut: '90°', purpose: 'Travesaños'},
        {productId: 34, pieces: 2, per: 'PROJECTING_LEAF', length: h(-12), cut: '45°', purpose: 'Marco de la celda que abre'},
      ],
      glass: {panes: 1, per: 'CELL', width: w(-12), height: h(-12), thicknessesMm: [6]},
      glazing: {meters: measure({perWidth: 2, byColumns: true, perHeight: 2, byRows: true, plusMm: -48}), per: 'CELL', purpose: 'Cinta', byThickness: [{thicknessMm: 6, productId: 531, purpose: null}]},
      hardware: [{productId: 508, quantity: 1, per: 'PROJECTING_LEAF', meters: null, purpose: 'Brazo', upToHeightMm: 800}],
    };
    // 3 columns × 2 rows of 1000 × 1000 mm in a wall of 3000 × 2000 mm; the cell 5 (second row, second column) opens.
    const quote = (leaves: ('F' | 'P')[], columns = 3, heightMm = 2000) => calculateProject(wall,
      {...window150x120, widthMm: 3000, heightMm, leaves, columns, glass: {glassTypeId: 1, thicknessMm: 6, pricePerSqFt: 4}}, find, DEFAULT_PROJECT_SETTINGS);
    const cells: ('F' | 'P')[] = ['F', 'F', 'F', 'F', 'P', 'F'];

    it('counts a mullion on every line of columns, the transoms of every line of rows, and a pane in every cell', () => {
      const {result} = quote(cells);
      expect(result!.cuts.map(c => [c.productId, c.pieces, c.lengthMm])).toEqual([[32, 4, 2000], [33, 9, 955.6], [34, 2, 988]]);
      expect(result!.glass).toEqual({panes: 6, widthMm: 988, heightMm: 988});
      // Every cell: 2 × 988 + 2 × 988 = 3.952 m of tape.
      expect(line(result!.materials, 531).quantity).toBe(23.712);
    });

    it('chooses the arm by the height of one row, not of the whole wall', () => {
      // 2 rows of 1000 mm: over 800 mm, so the arm of up to 800 mm does not go; with 1 row of 700 mm it does.
      expect(quote(cells).result!.materials.some(m => m.productId === 508)).toBe(false);
      expect(quote(['F', 'P', 'F'], 3, 700).result!.materials.some(m => m.productId === 508)).toBe(true);
    });

    it('refuses cells that do not make a whole grid within the limits', () => {
      expect(quote(cells, 4).problem).toBe('invalid-leaves');
      expect(quote(Array.from({length: 11}, () => 'F'), 1).problem).toBe('invalid-leaves');
    });
  });

  describe('a door with fixed side panels', () => {
    const share = (plusMm: number) => measure({perWidth: 1, splitByLeaves: true, plusMm});
    const door: Recipe = {
      ...serie25, kind: 'DOOR', opens: 'SWING', leafCounts: [1, 2, 3], freeFixedWidth: true,
      profiles: [{productId: 32, pieces: 2, per: 'SWINGING_LEAF', length: share(-61), cut: '45°', purpose: 'Hoja'}],
      glass: {panes: 1, per: 'LEAF', width: share(-230), height: measure({perHeight: 1, plusMm: -207}), thicknessesMm: [6]},
      glazing: {meters: measure({perWidth: 4, perLeafHeight: 4, splitByLeaves: true}), per: 'LEAF', purpose: 'Burlete', byThickness: [{thicknessMm: 6, productId: 531, purpose: null}]},
      hardware: [{productId: 508, quantity: 3, per: 'SWINGING_LEAF', meters: null, purpose: 'Bisagras'}],
    };
    const quote = (leaves: ('F' | 'B')[], leafWidthsMm?: (number | null)[]) => calculateProject(door,
      {...window150x120, widthMm: 3000, heightMm: 2000, leaves, leafWidthsMm, glass: {glassTypeId: 1, thicknessMm: 6, pricePerSqFt: 4}}, find, DEFAULT_PROJECT_SETTINGS);

    it('shares the width among all the leaves, and only the swinging one takes the leaf frame and the hinges', () => {
      const {result} = quote(['F', 'B', 'F']);
      expect(result!.cuts.map(c => [c.productId, c.pieces, c.lengthMm])).toEqual([[32, 2, 939]]);
      expect(result!.glass).toEqual({panes: 3, widthMm: 770, heightMm: 1793});
      expect(result!.moreGlass).toEqual([]);
      expect(line(result!.materials, 508).quantity).toBe(3);
    });

    it('gives a fixed leaf the width the seller typed and shares the rest among the others', () => {
      const {result} = quote(['F', 'B', 'F'], [600, null, null]);
      // 600 for the first leaf; the other two share 2400: 1200 each.
      expect(result!.cuts.map(c => [c.productId, c.pieces, c.lengthMm])).toEqual([[32, 2, 1139]]);
      expect(result!.glass).toEqual({panes: 1, widthMm: 370, heightMm: 1793});
      expect(result!.moreGlass).toEqual([{panes: 2, widthMm: 970, heightMm: 1793}]);
      // The gasket of each leaf (4 × its width + 4 × the height) counted for every leaf: 10.4 + 2 × 12.8 m.
      expect(line(result!.materials, 531).quantity).toBe(36);
    });

    it('refuses widths that leave nothing for the others', () => {
      expect(quote(['F', 'B'], [3000, null]).problem).toBe('invalid-widths');
      expect(quote(['F', 'F'], [1000, 2000]).problem).toBe('invalid-widths');
    });
  });

  it('counts the metres of a gasket once per projecting leaf', () => {
    const gasket: Recipe = {...serie25, leafCounts: [1, 2, 3], opens: 'PROJECT', hardware: [
      {productId: 494, quantity: null, per: 'PROJECTING_LEAF', meters: measure({perWidth: 4, perLeafHeight: 4, splitByLeaves: true}), purpose: 'Burlete'}]};
    // 3 leaves of 3000 × 1000, the two at the sides project: each leaf is 4 × 1000 + 4 × 1000 = 8 m.
    const {result} = calculateProject(gasket, {...window150x120, widthMm: 3000, heightMm: 1000, leaves: ['P', 'F', 'P']}, find, DEFAULT_PROJECT_SETTINGS);
    expect(line(result!.materials, 494).quantity).toBe(16);
  });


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
    // The price of one window goes up to the next 10 céntimos and the total is 3 of them.
    expect(Math.round(result!.unitTotal * 100) % 10).toBe(0);
    expect(result!.total).toBe(Math.round(result!.unitTotal * 3 * 100) / 100);
  });

  it('adds risk, labour and profit on the materials', () => {
    const {result} = calculateProject(serie25, window150x120, find, DEFAULT_PROJECT_SETTINGS);
    const r = result!;
    expect(r.missingPrices).toBe(0);
    expect(r.materialsTotal).toBe(Math.round(r.materials.reduce((s, m) => s + m.total!, 0) * 100) / 100);
    expect(r.risk).toBe(Math.round(r.materialsTotal * 10) / 100);
    expect(r.profit).toBe(Math.round(r.materialsTotal * 15) / 100);
    const exact = Math.round((r.materialsTotal + r.risk + r.labor + r.profit) * 100) / 100;
    expect(r.total).toBe(Math.ceil(Math.round(exact * 1000) / 100) / 10);
    expect(r.rounding).toBe(Math.round((r.total - exact) * 100) / 100);
    expect(r.rounding).toBeGreaterThanOrEqual(0);
    expect(r.rounding).toBeLessThan(0.1);
  });

  it('rounds the price of one unit up to the next 10 céntimos', () => {
    expect([1223.23, 3451.29, 1223.3, 1223.31, 403.12, 1224, 0.1 + 0.2].map(roundUpToTenth)).toEqual([1223.3, 3451.3, 1223.3, 1223.4, 403.2, 1224, 0.3]);
  });

  it('charges the opening rounded up to the next 5 cm', () => {
    expect([1233, 1220, 1200, 1201, 1250.0000001].map(billedMm)).toEqual([1250, 1250, 1200, 1250, 1250]);
  });

  it('leaves out of the totals, and counts, the materials still without price', () => {
    const noPrice = (id: number) => id === 494 ? product(494, 'ROLL', 160) : id === 290 ? product(290, 'TUBE', 18) : find(id);
    const {result} = calculateProject(serie25, {...window150x120, glass: {glassTypeId: 24, thicknessMm: 8, pricePerSqFt: null}}, noPrice, DEFAULT_PROJECT_SETTINGS);
    expect(result!.missingPrices).toBe(3);
    expect(line(result!.materials, 290)).toMatchObject({quantity: null, meters: 7.8, total: null});
  });

  it('shares the width among 4 leaves and puts a meeting stile on both sides of every joint', () => {
    const {result} = calculateProject(serie25, {...window150x120, widthMm: 2400, leaves: ['F', 'C', 'C', 'F']}, find, DEFAULT_PROJECT_SETTINGS);
    const r = result!;
    // Head (B + 10 × 3 joints) ÷ 4 = 607.5; bottom (B + 6 × 3) ÷ 4 = 604.5; 2 jamb-side stiles, 6 meeting stiles.
    expect(r.cuts.map(c => [c.productId, c.pieces, c.lengthMm])).toEqual([
      [32, 1, 2384], [33, 1, 2384], [38, 2, 1200], [34, 4, 607.5], [35, 4, 604.5], [36, 2, 1166], [37, 6, 1166],
    ]);
    // 4 panes of 537.5 × 1073 mm; gasket 2 × 4 × A + 2B = 14.4 m; pile 3 × 4 × A + 4B = 24 m.
    expect(r.glass).toEqual({panes: 4, widthMm: 537.5, heightMm: 1073});
    expect(line(r.materials, 531).quantity).toBe(14.4);
    expect(line(r.materials, 494).quantity).toBe(24);
    expect(line(r.materials, 529).quantity).toBe(16);
  });

  it('builds a window of 8 leaves with the same rules', () => {
    const leaves = ['F', 'F', 'F', 'C', 'C', 'F', 'F', 'F'] as const;
    const {result} = calculateProject(serie25, {...window150x120, widthMm: 4800, leaves: [...leaves]}, find, DEFAULT_PROJECT_SETTINGS);
    const r = result!;
    // Head (4800 + 10 × 7 joints) ÷ 8 = 608.75; 14 meeting stiles; 8 panes; rollers only on the 2 sliding leaves.
    expect(r.cuts.find(c => c.productId === 34)).toMatchObject({pieces: 8, lengthMm: 608.8});
    expect(r.cuts.find(c => c.productId === 37)?.pieces).toBe(14);
    expect(r.glass.panes).toBe(8);
    expect(line(r.materials, 335).quantity).toBe(4);
  });

  it('puts rollers and guides only on the sliding leaves', () => {
    const {result} = calculateProject(serie25, {...window150x120, widthMm: 2400, leaves: ['F', 'F', 'F', 'C']}, find, DEFAULT_PROJECT_SETTINGS);
    expect(line(result!.materials, 335).quantity).toBe(2);
    expect(line(result!.materials, 508).quantity).toBe(2);
  });

  it('builds a window with every leaf fixed, without rollers nor guides', () => {
    const {result} = calculateProject(serie25, {...window150x120, leaves: ['F', 'F']}, find, DEFAULT_PROJECT_SETTINGS);
    expect(result!.materials.some(m => m.productId === 335 || m.productId === 508)).toBe(false);
    expect(result!.cuts.find(c => c.productId === 37)?.pieces).toBe(2);
  });

  it('refuses wrong measures, a window too small for its cuts and a glass the profiles do not take', () => {
    const outcome = (input: Partial<ProjectInput>) => calculateProject(serie25, {...window150x120, ...input}, find, DEFAULT_PROJECT_SETTINGS).problem;
    expect(outcome({widthMm: 0})).toBe('invalid-measures');
    expect(outcome({leaves: ['C']})).toBe('invalid-leaves');
    expect(outcome({leaves: Array.from({length: 9}, () => 'C' as const)})).toBe('invalid-leaves');
    expect(outcome({units: 1.5})).toBe('invalid-units');
    expect(outcome({extraSiliconeTubes: -1})).toBe('invalid-silicone');
    expect(outcome({widthMm: 120})).toBe('too-small');
    expect(outcome({glass: null})).toBe('no-glass');
    expect(outcome({glass: {glassTypeId: 25, thicknessMm: 10, pricePerSqFt: 12}})).toBe('glass-not-allowed');
  });
});

describe('barsForCuts', () => {
  it('fits the pieces into whole 5.95 m bars, longest first, without joining them', () => {
    expect(barsForCuts([])).toBe(0);
    // 8 × 607.5 mm = 4.86 m: one bar.
    expect(barsForCuts([{pieces: 8, lengthMm: 607.5}])).toBe(1);
    // 4 × 2400 mm: two per bar (4.80 m); 3 × 2000 mm do not fit in one 5.95 m bar.
    expect(barsForCuts([{pieces: 4, lengthMm: 2400}])).toBe(2);
    expect(barsForCuts([{pieces: 3, lengthMm: 2000}])).toBe(2);
    // The short pieces fill what the long ones leave: 2 × 2400 + 2 × 1100 → 2 bars, not 3.
    expect(barsForCuts([{pieces: 2, lengthMm: 1100}, {pieces: 2, lengthMm: 2400}])).toBe(2);
    expect(barsForCuts([{pieces: 1, lengthMm: 7000}])).toBe(2);
  });

  it('leaves 4 mm of saw blade per cut', () => {
    // 2 × 2975 mm fill a 5.95 m bar exactly, but the blade eats 8 mm more.
    expect(barsForCuts([{pieces: 2, lengthMm: 2975}], 5950, 0)).toBe(1);
    expect(barsForCuts([{pieces: 2, lengthMm: 2975}])).toBe(2);
    expect(barsForCuts([{pieces: 2, lengthMm: 2971}])).toBe(1);
  });
});
