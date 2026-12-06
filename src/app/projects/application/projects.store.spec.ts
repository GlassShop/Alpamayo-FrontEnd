import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {environment} from '../../../environments/environment';
import {ProjectsStore} from './projects.store';

const url = (path: string) => `${environment.apiBaseUrl}${path}`;
const RECIPES = url(environment.recipesEndpointPath);
const SETTINGS = url(environment.projectSettingsEndpointPath);

/** Test fixtures only: real prices always come from the API. */
const glassTypes = [
  {id: 16, name: 'Vidrio', thicknessMm: 4, color: 'incoloro'},
  {id: 2, name: 'Espejo doble', thicknessMm: 4, color: 'plateado'},
  {id: 18, name: 'Vidrio', thicknessMm: 6, color: 'incoloro'},
  {id: 25, name: 'Vidrio', thicknessMm: 10, color: 'incoloro'},
];
const priceLists = [{id: 2, name: 'Vidriero'}, {id: 1, name: 'Pública'}];
const prices = [{id: 1, glassTypeId: 18, priceListId: 1, pricePerSqFt: 4}, {id: 2, glassTypeId: 18, priceListId: 2, pricePerSqFt: 3.5}];
const products = [
  {id: 38, category: 'ALUMINUM_SERIES', code: '2509', name: 'Jamba', seriesId: 6, publicPrice: 59.5},
  {id: 531, category: 'ACCESSORY', name: 'Burlete p/6mm', saleUnit: 'ROLL', rollMeters: 100, publicPrice: 50},
];
const recipe = {
  id: 1, seriesId: 6, kind: 'WINDOW', name: 'Ventana corrediza', leafCounts: [2, 3, 4], opens: 'SLIDE',
  profiles: [{productId: 38, pieces: 2, length: {perWidth: 0, perHeight: 1, plusMm: 0}, cut: '90°', purpose: 'Jambas'}],
  glass: {panes: 2, width: {perWidth: 0.5, perHeight: 0, plusMm: -65}, height: {perWidth: 0, perHeight: 1, plusMm: -127}, thicknessesMm: [4, 6, 8]},
  glazing: {meters: {perWidth: 2, perHeight: 4, plusMm: 0}, purpose: 'Sujeta el vidrio', byThickness: [{thicknessMm: 6, productId: 531}]},
};

describe('ProjectsStore', () => {
  let store: ProjectsStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
    store = TestBed.inject(ProjectsStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function load(recipes: object[] = [recipe]): void {
    store.load();
    http.expectOne(url(environment.seriesEndpointPath)).flush([{id: 6, name: 'Serie 25'}]);
    http.expectOne(url(environment.productsEndpointPath)).flush(products);
    http.expectOne(url(environment.glassTypesEndpointPath)).flush(glassTypes);
    http.expectOne(url(environment.priceListsEndpointPath)).flush(priceLists);
    http.expectOne(url(environment.pricesEndpointPath)).flush(prices);
    http.expectOne(RECIPES).flush(recipes);
    http.expectOne(SETTINGS).flush({riskPercent: 10, laborPercent: 10, profitPercent: 15});
  }

  it('loads the recipes and fills a missing percentage with its default', () => {
    load();
    expect(store.recipe()).toBeNull();
    store.choose(6, 'WINDOW');
    expect(store.recipe()?.name).toBe('Ventana corrediza');
    expect(store.recipe()?.hardware).toEqual([]);
    expect(store.settings()).toEqual({riskPercent: 10, laborPercent: 10, profitPercent: 15, wastePercent: 5});
  });

  it('lists the models of a series by kind, and none for a kind without recipe', () => {
    load();
    expect(store.recipesOf(6).map(r => r.id)).toEqual([1]);
    expect(store.recipesOf(6, 'MAMPARA')).toEqual([]);
    store.choose(6, 'MAMPARA');
    expect(store.recipe()).toBeNull();
  });

  it('offers only the glass the profiles take, never a mirror', () => {
    load();
    store.choose(6, 'WINDOW');
    expect(store.glassOptions().map(g => g.id)).toEqual([16, 18]);
  });

  it('prices the project with the public price list once the measures and the glass are typed', () => {
    load();
    store.choose(6, 'WINDOW');
    expect(store.outcome()).toBeNull();
    store.update({widthMm: 1500, heightMm: 1200});
    expect(store.outcome()?.problem).toBe('no-glass');
    store.update({glassTypeId: 18});
    const result = store.outcome()!.result!;
    // Jambas: 2.52 m with waste at S/ 59.50 ÷ 5.95 = S/ 25.20; glass 17.1111 ft² at S/ 4 = S/ 68.44; gasket 7.8 m = S/ 3.90.
    expect(result.materialsTotal).toBe(97.54);
    // + 9.75 risk + 9.75 labour + 14.63 profit = 131.67, up to the next 10 céntimos.
    expect(result).toMatchObject({rounding: 0.03, unitTotal: 131.7, total: 131.7});
  });

  it('charges the opening rounded up to 5 cm and keeps the real measures for the sheet', () => {
    load();
    store.choose(6, 'WINDOW');
    // 1493 × 1183 mm (149.3 × 118.3 cm) is charged as 1500 × 1200 mm.
    store.update({widthMm: 1493, heightMm: 1183, glassTypeId: 18});
    expect(store.billedSize()).toEqual({widthMm: 1500, heightMm: 1200});
    expect(store.outcome()!.result!.total).toBe(131.7);
    // The jambs are cut at the real height.
    expect(store.sheetOutcome()!.result!.cuts.find(c => c.productId === 38)).toMatchObject({lengthMm: 1183});
    expect(store.outcome()!.result!.cuts.find(c => c.productId === 38)).toMatchObject({lengthMm: 1200});
  });

  it('gives a door one swinging leaf that cannot be marked fixed or sliding', () => {
    load([recipe, {...recipe, id: 2, kind: 'DOOR', name: 'Puerta batiente', leafCounts: [1], opens: 'SWING'}]);
    store.choose(6, 'WINDOW');
    store.toggleLeaf(1);
    expect(store.draft().leaves).toEqual(['F', 'C']);
    store.choose(6, 'DOOR');
    expect(store.recipe()?.opens).toBe('SWING');
    expect(store.draft().leaves).toEqual(['B']);
    store.toggleLeaf(0);
    store.reset();
    expect(store.draft().leaves).toEqual(['B']);
    store.choose(6, 'WINDOW');
    expect(store.draft().leaves).toEqual(['F', 'F']);
  });

  it('starts a projecting window fixed and lets the seller mark which leaves project', () => {
    load([recipe, {...recipe, id: 3, name: 'Ventana proyectante', leafCounts: [1, 2, 3], opens: 'PROJECT'}]);
    store.choose(6, 'WINDOW');
    store.update({recipeId: 3});
    expect(store.draft().leaves).toEqual(['F', 'F']);
    store.toggleLeaf(1);
    expect(store.draft().leaves).toEqual(['F', 'P']);
    store.setLeafCount(3);
    expect(store.draft().leaves).toEqual(['F', 'P', 'F']);
    store.toggleLeaf(1);
    expect(store.draft().leaves).toEqual(['F', 'F', 'F']);
  });

  it('lets the seller mark which leaves of a door swing, keeps a single leaf swinging, and drops the width of a leaf that opens', () => {
    load([recipe, {...recipe, id: 4, kind: 'DOOR', name: 'Puerta batiente', leafCounts: [1, 2, 3], opens: 'SWING', freeFixedWidth: true}]);
    store.choose(6, 'DOOR');
    expect(store.draft().leaves).toEqual(['B']);
    store.toggleLeaf(0);
    expect(store.draft().leaves).toEqual(['B']);
    store.setLeafCount(3);
    expect(store.draft().leaves).toEqual(['B', 'F', 'F']);
    store.setLeafWidth(2, 600);
    expect(store.draft().leafWidthsMm).toEqual([null, null, 600]);
    store.toggleLeaf(2);
    expect(store.draft().leaves).toEqual(['B', 'F', 'B']);
    expect(store.draft().leafWidthsMm).toEqual([null, null, null]);
    store.setLeafCount(1);
    expect(store.draft().leaves).toEqual(['B']);
  });

  it('resizes a wall of cells keeping the cells that stay, within its limits', () => {
    load([recipe, {...recipe, id: 5, kind: 'WALL', name: 'Muro cortina', leafCounts: Array.from({length: 100}, (_, i) => i + 1), opens: 'PROJECT', grid: {maxColumns: 4, maxRows: 3}}]);
    store.choose(6, 'WALL');
    expect(store.draft().columns).toBe(2);
    expect(store.draft().leaves).toEqual(['F', 'F', 'F', 'F']);
    store.toggleLeaf(3);
    store.setGrid(3, 2);
    expect(store.draft().leaves).toEqual(['F', 'F', 'F', 'F', 'P', 'F']);
    expect(store.rows()).toBe(2);
    store.setGrid(9, 9);
    expect([store.draft().columns, store.rows()]).toEqual([4, 3]);
  });

  it('keeps the lock only while the model offers it', () => {
    load([{...recipe, closures: [531]}, {...recipe, id: 2}]);
    store.choose(6, 'WINDOW');
    store.update({closureProductId: 531});
    expect(store.draft().closureProductId).toBe(531);
    store.update({recipeId: 2});
    expect(store.draft().closureProductId).toBeNull();
  });

  it('puts a listed project back in the form to correct it, until a new one starts', () => {
    const draft = {recipeId: 1, widthMm: 1500, heightMm: 1200, leaves: ['F', 'C'] as ('F' | 'C')[], units: 2, glassTypeId: 18, extraSiliconeTubes: 0, closureProductId: null, leafWidthsMm: [], columns: 1};
    store.startEditing(7, draft);
    expect(store.editing()).toBe(7);
    expect(store.draft()).toEqual(draft);
    store.reset();
    expect(store.editing()).toBeNull();
    expect(store.draft().widthMm).toBeNull();
  });

  it('takes the measures in cm unless the seller switches to mm, and keeps them when starting a new project', () => {
    expect(store.measureUnit()).toBe('cm');
    store.setMeasureUnit('mm');
    store.reset();
    expect(store.measureUnit()).toBe('mm');
  });

  it('keeps the model when starting a new project', () => {
    load();
    store.choose(6, 'WINDOW');
    store.update({widthMm: 1500, heightMm: 1200, glassTypeId: 18, units: 2});
    store.reset();
    expect(store.draft()).toEqual({recipeId: 1, widthMm: null, heightMm: null, leaves: ['F', 'F'], units: 1, glassTypeId: null, extraSiliconeTubes: 0, closureProductId: null, leafWidthsMm: [], columns: 1});
  });

  it('starts with fixed leaves, keeps the ones already marked when the count changes, and toggles a leaf', () => {
    load();
    store.choose(6, 'WINDOW');
    expect(store.draft().leaves).toEqual(['F', 'F']);
    store.toggleLeaf(1);
    expect(store.draft().leaves).toEqual(['F', 'C']);
    store.setLeafCount(4);
    expect(store.draft().leaves).toEqual(['F', 'C', 'F', 'F']);
    store.setLeafCount(5);
    expect(store.draft().leaves).toHaveLength(4);
    store.setLeafCount(3);
    store.toggleLeaf(2);
    expect(store.draft().leaves).toEqual(['F', 'C', 'C']);
  });

  it('saves the percentages with PUT, and refuses one over 100 %', () => {
    load();
    store.setSettings({riskPercent: 10, laborPercent: 12, profitPercent: 15, wastePercent: 101});
    expect(store.error()).toBe('projects.error.invalid-percent');
    store.setSettings({riskPercent: 10, laborPercent: 12, profitPercent: 15, wastePercent: 5});
    const req = http.expectOne(SETTINGS);
    expect(req.request.method).toBe('PUT');
    req.flush(req.request.body);
    expect(store.settings().laborPercent).toBe(12);
  });
});
