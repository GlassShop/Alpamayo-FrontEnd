/**
 * Local mock API for development (replaced by the real backend in sprint 2).
 *
 * Adds to json-server what the frontend needs to exercise sign-in and roles:
 *  - POST /api/v1/authentication/sign-in  → verifies a salted scrypt hash
 *  - every other /api/v1 route requires "Authorization: Bearer <token>"
 *  - /users and writes to /prices and /price-lists are CEO-only
 *  - passwords are hashed on create/reset and never returned
 *
 * This is NOT production security: tokens live in memory and the seed
 * accounts are for development only (see README.md).
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const jsonServer = require('json-server');

const PORT = Number(process.env.PORT ?? 3000);
const SESSION_MS = 8 * 60 * 60 * 1000;
const MIN_PASSWORD = 8;
const ROLES = ['CEO', 'SELLER', 'WAREHOUSE'];

const DB_FILE = path.join(__dirname, 'db.json');

/**
 * Seed taken from Dylan's inventory sheet (inventory-seed.json), applied to
 * db.json before json-server reads it (its router only serves the collections
 * present at start). A collection is added only when it is missing, so
 * whatever was typed in the app is kept. The collections of the first
 * "project costs" screen are removed.
 */
function applyInventorySeed(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const seed = require('./inventory-seed.json');
  const before = JSON.stringify(data);
  const nextIn = (list) => list.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  const lower = (v) => String(v ?? '').trim().toLowerCase();
  for (const key of ['aluminum-colors', 'aluminum-profiles', 'profile-costs', 'accessories', 'glass-sheet-costs', 'cost-history']) delete data[key];
  if ((data.series ?? []).some(s => 'colorIds' in s)) delete data.series;
  data.sites ??= seed.sites;
  data.series ??= seed.series;
  data.products ??= seed.products;
  if (!data['inventory-items']) {
    // Glass of the sheet: reuse the catalog glass type with the same name, thickness and colour, or add it with its prices.
    data['glass-types'] ??= [];
    data.prices ??= [];
    const lists = Object.fromEntries((data['price-lists'] ?? []).map(l => [lower(l.name), l.id]));
    const glassIds = {};
    for (const g of seed.glassTypes) {
      const same = data['glass-types'].find(t => lower(t.name) === lower(g.name) && Number(t.thicknessMm) === g.thicknessMm && lower(t.color) === lower(g.color));
      if (same) { glassIds[g.key] = same.id; continue; }
      const glass = {id: nextIn(data['glass-types']), name: g.name, thicknessMm: g.thicknessMm, color: g.color};
      data['glass-types'].push(glass);
      glassIds[g.key] = glass.id;
      for (const [listName, price] of Object.entries(g.prices ?? {})) {
        const priceListId = lists[lower(listName)];
        if (priceListId) data.prices.push({id: nextIn(data.prices), glassTypeId: glass.id, priceListId, pricePerSqFt: price});
      }
    }
    data['inventory-items'] = seed.items.map(({glassKey, ...item}) => (glassKey ? {...item, glassTypeId: glassIds[glassKey]} : item));
    data['stock-levels'] = seed.stockLevels.map(level => ({...level, inTransit: false, notes: ''}));
  }
  data['stock-levels'] ??= [];
  data['stock-movements'] ??= [];
  data['product-price-history'] ??= [];
  // Whole glass sheets are sold as products: one per glass type and size found in the inventory, without price.
  if (!data.products.some(p => p.category === 'GLASS_SHEET')) {
    const glassTypes = new Map((data['glass-types'] ?? []).map(g => [g.id, g]));
    const seen = new Set();
    for (const item of data['inventory-items']) {
      const glass = glassTypes.get(item.glassTypeId);
      if (!glass || !item.widthCm || !item.heightCm) continue;
      const key = `${glass.id}|${item.widthCm}|${item.heightCm}`;
      if (seen.has(key)) continue;
      seen.add(key);
      data.products.push({
        id: nextIn(data.products), category: 'GLASS_SHEET', code: '', name: `${glass.name} ${glass.thicknessMm} mm ${glass.color}`.trim(),
        seriesId: null, brand: '', weightClass: null, glassTypeId: glass.id, widthCm: item.widthCm, heightCm: item.heightCm, publicPrice: null,
      });
    }
  }
  addProjectCatalog(data, nextIn);
  data.purchases ??= [];
  data['cost-settings'] ??= {minMarginPercent: null};
  if (JSON.stringify(data) !== before) fs.writeFileSync(file, JSON.stringify(data, null, 2));
}
/**
 * Profiles and project hardware of the aluminium supplier's catalogue (EDÚ,
 * "Catálogo de Aluminio": drawings, cut formulas and hardware lists) missing
 * from the inventory sheet, with their original names and without price.
 * Added once each (by series and code, or by name when there is no code), so
 * prices typed in the app are kept. Pile and gaskets are sold by the ROLL: the
 * CEO sets the price of the roll and its metres.
 */
const PROJECT_SERIES = ['Serie 45'];
const PROJECT_PRODUCTS = [
  // Aluminium by series
  {category: 'ALUMINUM_SERIES', series: 'Serie 25', code: '2512', name: 'Doble riel inferior'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 62', code: '6005', name: 'Marco triple corredizo'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 45', code: '4501', name: 'Mullion'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 45', code: '4502', name: 'Mullion'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 45', code: '4503', name: 'Clip de sujeción vertical'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 45', code: '4504', name: 'Clip de sujeción horizontal'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 45', code: '4505', name: 'Marco'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 45', code: '4506', name: 'Anclaje'},
  {category: 'ALUMINUM_SERIES', series: 'Serie 45', code: '4507', name: 'Anclaje pesado'},
  // Traditional aluminium (page "Portafelpas y cubrejuntas")
  {category: 'ALUMINUM_TRADITIONAL', code: '3211', name: 'Portafelpa'},
  {category: 'ALUMINUM_TRADITIONAL', code: '1416', name: 'Portafelpa'},
  {category: 'ALUMINUM_TRADITIONAL', code: '1415', name: 'Portafelpa'},
  {category: 'ALUMINUM_TRADITIONAL', code: '8016', name: 'Cubrejunta'},
  // Pile and gaskets, by the roll
  ...[
    ['', 'Felpa F-10 China'],
    ['', 'Felpa F-15'],
    ['', 'Felpa Systral China'],
    ['', 'Felpa Hermeti-k con barrera'],
    ['03BU00008', 'Burlete negro p/3mm'],
    ['03BU00007', 'Burlete negro p/4mm'],
    ['', 'Burlete p/6mm'],
    ['', 'Burlete cuña negro p/4mm (Serie 35)'],
    ['', 'Burlete base negro (Serie 3831)'],
    ['03BU00004', 'Burlete cuña p/4mm (Serie 3831)'],
    ['03BU00005', 'Burlete DC negro (Serie 3831)'],
    ['03BU00003', 'Burlete base negro (Serie 42)'],
    ['03BU00010', 'Burlete cuña 6mm (Serie 42)'],
    ['03BU00100', 'Burlete EPDM burbuja nave (Serie 42)'],
    ['', 'Burlete cuña EPDM'],
    ['', 'Burlete cuña EPDM 2mm'],
    ['', 'Burlete cuña EPDM 3mm'],
    ['', 'Burlete cuña EPDM 4mm'],
    ['', 'Burlete honguito EPDM'],
    ['', 'Cinta Norton (cinta estructural)'],
    ['', 'Backer rod'],
    ['', 'Burlete base junquillo EPDM'],
  ].map(([code, name]) => ({category: 'ACCESSORY', code, name, saleUnit: 'ROLL'})),
  // Hardware, by the piece
  ...[
    ['03TA00034', 'Guía superior 03 (Serie 20)'],
    ['03TA00035', 'Guía sup/inf 04 (Serie 25)'],
    ['', 'Cierre automático MR625'],
    ['03EE00173', 'Esc. expansiva int. 34.5x10 (Serie 38)'],
    ['03EE00176', 'Esc. expansiva ext. 35x9.5 (Serie 38)'],
    ['03EE04202', 'Esc. expansiva 38.2x9.7 cod 4202'],
    ['03EE00042', 'Esc. expansiva 38.2x9.5 cod 4209/4225'],
    ['', 'Garrucha regulable Europeo / Español'],
    ['', 'Escuadra de alineamiento'],
    ['', 'Escuadra de ensamble italiana'],
    ['', 'Escuadra de precisión'],
    ['', 'Guía plástica Hermeti-k'],
    ['', 'Cortaviento Hermeti-k'],
    ['', 'Cierre de embutir español'],
    ['', 'Adaptador cierre multipuntos'],
    ['', 'STAC cierre multipunto 600mm'],
    ['', 'STAC cierre multipunto con llave 1.8 m'],
    ['', 'Bisagra Herratek 71'],
    ['', 'Manija Herratek 71 Europeo / Español'],
    ['', 'Cerradura Hermeti-k i71 Europeo / Español'],
    ['', 'Conj. manilla 6625/90'],
    ['TOR8x1"CPPH', 'Tornillo flat de 8x1"'],
    ['TOR8x1"CBPH', 'Tornillo pan de 8 x 1"'],
    ['TOR8x1/2"CPPH', 'Tornillo flat de 8x1/2"'],
    ['', 'Perno expansivo'],
    ['', 'Perno hexagonal'],
  ].map(([code, name]) => ({category: 'ACCESSORY', code, name})),
];

function addProjectCatalog(data, nextIn) {
  const lower = (v) => String(v ?? '').trim().toLowerCase();
  for (const name of PROJECT_SERIES) {
    if (!data.series.some(s => lower(s.name) === lower(name))) data.series.push({id: nextIn(data.series), name});
  }
  const seriesId = (name) => data.series.find(s => lower(s.name) === lower(name))?.id ?? null;
  for (const {series, saleUnit, ...entry} of PROJECT_PRODUCTS) {
    const product = {
      category: entry.category, code: entry.code, name: entry.name, seriesId: series ? seriesId(series) : null, brand: '',
      weightClass: entry.category === 'ALUMINUM_TRADITIONAL' ? 'LIGHT' : null, glassTypeId: null, widthCm: null, heightCm: null,
      ...(saleUnit ? {saleUnit, rollMeters: null} : {}), publicPrice: null,
    };
    const exists = data.products.some(p => p.category === product.category && (p.seriesId ?? null) === product.seriesId
      && (product.code ? lower(p.code) === lower(product.code) : !lower(p.code) && lower(p.name) === lower(product.name)));
    if (!exists) data.products.push({id: nextIn(data.products), ...product});
  }
  // Insulated glass (a unit of two panes, 24 mm) for the mampara of the Serie 80: a glass type with test prices.
  data['glass-types'] ??= [];
  data.prices ??= [];
  if (!data['glass-types'].some(g => lower(g.name) === 'insulado' && Number(g.thicknessMm) === 24)) {
    const glass = {id: nextIn(data['glass-types']), name: 'Insulado', thicknessMm: 24, color: 'incoloro'};
    data['glass-types'].push(glass);
    for (const [listName, pricePerSqFt] of [['Pública', 16], ['Vidriero', 12]]) {
      const list = (data['price-lists'] ?? []).find(l => lower(l.name) === lower(listName));
      if (list) data.prices.push({id: nextIn(data.prices), glassTypeId: glass.id, priceListId: list.id, pricePerSqFt});
    }
  }
  // Structural silicone is sold by the tube like the silicone; the CEO sets how many metres one tube seals.
  if (!data.products.some(x => x.category === 'ACCESSORY' && lower(x.name) === 'silicona estructural')) {
    data.products.push({id: nextIn(data.products), category: 'ACCESSORY', code: '', name: 'Silicona estructural', seriesId: null, brand: '', weightClass: null, glassTypeId: null, widthCm: null, heightCm: null, saleUnit: 'TUBE', rollMeters: 8, publicPrice: null});
  }
  // Silicone is sold by the tube; the CEO sets how many metres one tube seals.
  for (const p of data.products) {
    if (p.category === 'ACCESSORY' && lower(p.name) === 'silicona' && !p.saleUnit) Object.assign(p, {saleUnit: 'TUBE', rollMeters: null});
    // The structural silicone of the curtain wall: a tube seals about 8 m until the CEO says otherwise.
    if (p.category === 'ACCESSORY' && lower(p.name) === 'silicona estructural' && !p.saleUnit) Object.assign(p, {saleUnit: 'TUBE', rollMeters: 8});
  }
  // Recipes live here until the CEO can edit them in the app: rebuilt on every start.
  data.recipes = PROJECT_RECIPES.map((recipe, i) => projectRecipe(data, recipe, i + 1));
  data['project-settings'] ??= {riskPercent: 10, laborPercent: 10, profitPercent: 15, wastePercent: 5};
}

/**
 * Recipes of the projects, from the formula tables of the supplier's plans
 * (B = width, A = height, in mm), extended to any number of leaves with the rules
 * agreed with the shop (docs/proyectos-recetas.md, 1.1). A measure is
 * (perWidth × B + perHeight × A + perLeafHeight × n × A + perJointMm × joints)
 * ÷ (n leaves when splitByLeaves) + plusMm. Each line goes once per WINDOW,
 * per LEAF, per SLIDING_LEAF (fixed leaves take no rollers, guides nor locks)
 * or per JOINT between leaves. Products are named by series and code, or by name.
 */
const M = (parts) => ({perWidth: 0, perHeight: 0, plusMm: 0, perLeafHeight: 0, perJointMm: 0, splitByLeaves: false, ...parts});
const B = (perWidth, plusMm = 0) => M({perWidth, plusMm});
const A = (perHeight, plusMm = 0) => M({perHeight, plusMm});
/** Each leaf's share of the width plus the overlap at every joint: B/2 + 5 with 2 leaves when perJointMm is 10. */
const LEAF_WIDTH = (perJointMm, plusMm = 0) => M({perWidth: 1, perJointMm, splitByLeaves: true, plusMm});
// Serie 25: the same profiles, cuts and hardware make a window (4, 5.5 or 6 mm glass held
// by gaskets) or a mampara (8 mm glass and thicker, held by silicone). Always double rail.
const SERIE_25_SLIDING = {
  // The seller types the number of leaves, from 2 to 8.
  series: 'Serie 25', leafCounts: [2, 3, 4, 5, 6, 7, 8],
  profiles: [
    {code: '2501', pieces: 1, per: 'WINDOW', length: B(1, -16), cut: '90°', purpose: 'Riel de arriba del marco'},
    {code: '2502', pieces: 1, per: 'WINDOW', length: B(1, -16), cut: '90°', purpose: 'Riel de abajo del marco'},
    {code: '2509', pieces: 2, per: 'WINDOW', length: A(1), cut: '90°', purpose: 'Los dos costados del marco'},
    {code: '2504', pieces: 1, per: 'LEAF', length: LEAF_WIDTH(10), cut: '90°', purpose: 'Parte de arriba de cada hoja'},
    {code: '2505', pieces: 1, per: 'LEAF', length: LEAF_WIDTH(6), cut: '90°', purpose: 'Parte de abajo de cada hoja'},
    {code: '2510', pieces: 2, per: 'WINDOW', length: A(1, -34), cut: '90°', purpose: 'Costado de las hojas que cierran contra las jambas'},
    {code: '2507', pieces: 2, per: 'JOINT', length: A(1, -34), cut: '90°', purpose: 'Donde se encuentran dos hojas: uno en cada hoja'},
  ],
  hardware: [
    {name: 'Felpa Systral China', per: 'WINDOW', meters: M({perWidth: 4, perLeafHeight: 3}), purpose: 'Sella las hojas contra el marco y entre ellas'},
    {code: '03TA00035', quantity: 2, per: 'SLIDING_LEAF', purpose: 'Guían las hojas que corren: 2 por hoja corrediza'},
    {name: 'Garrucha serie 25', quantity: 2, per: 'SLIDING_LEAF', purpose: 'Ruedas de las hojas que corren: 2 por hoja corrediza'},
    {name: 'Cierre automático MR625', quantity: 1, per: 'SLIDING_LEAF', purpose: 'Cierre de cada hoja corrediza'},
    {code: 'TOR8x1"CPPH', quantity: 8, per: 'WINDOW', purpose: 'Armado del marco'},
    {code: 'TOR8x1"CBPH', quantity: 4, per: 'LEAF', purpose: 'Armado de las hojas: 4 por hoja'},
  ],
  silicone: 'Silicona',
};
const glassPanes = (thicknessesMm) => ({panes: 1, per: 'LEAF', width: LEAF_WIDTH(10, -70), height: A(1, -127), thicknessesMm});
const GLAZING_METERS = M({perWidth: 2, perLeafHeight: 2});
// Serie 20 (plan "Ensamble Serie Básica 20", 2 sliding leaves), extended to any number of
// leaves with the same rules as the Serie 25: the leaf rails share the width with their
// overlap at every joint (B/2 − 1 and B/2 − 2 with 2 leaves), parante against each jamb,
// traslapo at every joint. Only windows; double rail.
const SERIE_20_WINDOW = {
  series: 'Serie 20', kind: 'WINDOW', name: 'Ventana corrediza', leafCounts: [2, 3, 4, 5, 6, 7, 8],
  profiles: [
    {code: '2001', pieces: 1, per: 'WINDOW', length: B(1, -12), cut: '90°', purpose: 'Riel de arriba del marco'},
    {code: '2002', pieces: 1, per: 'WINDOW', length: B(1, -12), cut: '90°', purpose: 'Riel de abajo del marco'},
    {code: '2009', pieces: 2, per: 'WINDOW', length: A(1), cut: '90°', purpose: 'Los dos costados del marco'},
    {code: '2004', pieces: 1, per: 'LEAF', length: LEAF_WIDTH(-2), cut: '90°', purpose: 'Parte de arriba de cada hoja'},
    {code: '2005', pieces: 1, per: 'LEAF', length: LEAF_WIDTH(-4), cut: '90°', purpose: 'Parte de abajo de cada hoja'},
    {code: '2010', pieces: 2, per: 'WINDOW', length: A(1, -28), cut: '90°', purpose: 'Costado de las hojas que cierran contra las jambas'},
    {code: '2011', pieces: 2, per: 'JOINT', length: A(1, -28), cut: '90°', purpose: 'Donde se encuentran dos hojas: uno en cada hoja'},
  ],
  // The pane is 52 mm narrower than the top rail of its leaf (B/2 − 53 with 2 leaves).
  glass: {panes: 1, per: 'LEAF', width: LEAF_WIDTH(-2, -52), height: A(1, -102), thicknessesMm: [4, 5.5, 6]},
  glazing: {
    meters: GLAZING_METERS, purpose: 'Sujeta el vidrio en cada hoja',
    byThickness: [
      {thicknessMm: 4, name: 'Burlete negro p/4mm'},
      {thicknessMm: 5.5, name: 'Burlete p/6mm'},
      {thicknessMm: 6, name: 'Burlete p/6mm'},
    ],
  },
  hardware: [
    {name: 'Felpa F-10 China', per: 'WINDOW', meters: M({perWidth: 4, perLeafHeight: 3}), purpose: 'Sella las hojas contra el marco y entre ellas'},
    {code: '03TA00034', quantity: 2, per: 'SLIDING_LEAF', purpose: 'Guían las hojas que corren: 2 por hoja corrediza'},
    {name: 'Garrucha serie 20', quantity: 2, per: 'SLIDING_LEAF', purpose: 'Ruedas de las hojas que corren: 2 por hoja corrediza'},
    {name: 'Cierre automático MR625', quantity: 1, per: 'SLIDING_LEAF', purpose: 'Cierre de cada hoja corrediza'},
    {code: 'TOR8x1"CPPH', quantity: 8, per: 'WINDOW', purpose: 'Armado del marco'},
    {code: 'TOR8x1"CBPH', quantity: 4, per: 'LEAF', purpose: 'Armado de las hojas: 4 por hoja'},
  ],
  silicone: 'Silicona',
};
const SILICONE_GLAZING = 'Con vidrio de 8 mm o más no va burlete: el vidrio se pega con silicona en todas las hojas';
// Serie 35 (plan "Ensamble Serie Básica 35", a swinging door of 1 leaf with 2 panes, one over the
// middle rail and one under it). The plan writes A for the width and B for the height; here they
// are turned into B = width and A = height like every other recipe. Agreed with the shop where the
// plan does not add up: the leaf's 2 stiles go by the height, and each pane takes half the height.
const SERIE_35_DOOR = {
  series: 'Serie 35', kind: 'DOOR', name: 'Puerta batiente', leafCounts: [1], opens: 'SWING',
  profiles: [
    {code: '3502', pieces: 1, per: 'WINDOW', length: B(1, -1.4), cut: '45° - 135°', purpose: 'Parte de arriba del marco'},
    {code: '3502', pieces: 1, per: 'WINDOW', length: A(1), cut: '45° - 90°', purpose: 'Costado del marco'},
    {code: '3502', pieces: 1, per: 'WINDOW', length: A(1), cut: '90° - 135°', purpose: 'Otro costado del marco'},
    {code: '3501', pieces: 2, per: 'LEAF', length: A(1, -13), cut: '90° - 90°', purpose: 'Costados de la hoja'},
    {code: '3501', pieces: 3, per: 'LEAF', length: B(1, -22), cut: '90° - 90°', purpose: 'Travesaños de la hoja: arriba, al medio y abajo'},
    {code: '3503', pieces: 8, per: 'LEAF', length: B(1, -90), cut: '90° - 90°', purpose: 'Sujetan los vidrios: piezas de arriba y de abajo'},
    {code: '3503', pieces: 2, per: 'LEAF', length: A(1, -81), cut: '45° - 135°', purpose: 'Sujetan los vidrios: piezas de los costados'},
    {code: '3503', pieces: 2, per: 'LEAF', length: A(1, -81), cut: '135° - 45°', purpose: 'Sujetan los vidrios: piezas de los costados'},
    {code: '3509', pieces: 1, per: 'WINDOW', length: A(1, -13), cut: '90° - 90°', purpose: 'Tope con felpa donde cierra la puerta'},
    {code: '3506', pieces: 2, per: 'LEAF', length: A(1, -84), cut: '90° - 90°', purpose: 'Tapas de la hoja'},
    {code: '3511', pieces: 6, per: 'LEAF', length: M({plusMm: 31.4}), cut: '90° - 90°', purpose: 'Escuadras que arman las esquinas y el travesaño del medio'},
  ],
  // Two panes, over and under the middle rail: (B − 182) × (A − 172) ÷ 2 each.
  glass: {panes: 2, per: 'LEAF', width: B(1, -182), height: M({perHeight: 0.5, plusMm: -86}), thicknessesMm: [4, 5.5, 6, 8]},
  glazing: {
    meters: M({perWidth: 8, perHeight: 4}), purpose: 'Sujeta los vidrios de la hoja',
    byThickness: [
      {thicknessMm: 4, name: 'Burlete cuña negro p/4mm (Serie 35)'},
      {thicknessMm: 5.5, name: 'Burlete cuña EPDM'},
      {thicknessMm: 6, name: 'Burlete cuña EPDM'},
      {thicknessMm: 8, name: 'Silicona', purpose: 'Con vidrio de 8 mm no va cuña: el vidrio se pega con silicona'},
    ],
  },
  hardware: [
    {name: 'Bisagra para serie 35 o 71', quantity: 4, per: 'LEAF', purpose: 'Bisagras de la hoja'},
    {name: 'Conj. manilla 6625/90', quantity: 1, per: 'LEAF', purpose: 'Manija y cerradura'},
    {name: 'Felpa F-15', per: 'WINDOW', meters: M({perWidth: 1, perHeight: 3}), purpose: 'Sella la hoja contra el marco'},
  ],
  silicone: 'Silicona',
};
// Serie 42 (plan "Ensamble Serie Básica 42", one projecting leaf). The plan writes B for the width
// and A for the height, like the app. Agreed with the shop for 1 to 8 leaves side by side: each
// takes B ÷ n, with a divisor 4204 between them; the seller marks which leaves project and the
// rest are fixed, glass straight into the frame with its junquillos (no marco hoja, handle nor
// arm). The projecting leaf is the plan's: 4202 at B/n − 18 and A − 18, glass 101 mm less, and
// an arm that goes by the height, as in the Excel (up to 60 cm the 40 cm arm, up to 100 cm the
// 60 cm arm, taller the 90 cm arm), because the plan only says "DA35/14-900".
const SHARE = (perWidth, plusMm = 0) => M({perWidth, splitByLeaves: true, plusMm});
const ARM = (name, extra) => ({name, brand: 'Fermax', quantity: 1, per: 'PROJECTING_LEAF', purpose: 'Brazo que abre la hoja hacia afuera', ...extra});
/**
 * A projecting window of the Serie 42 or the Serie 3831 (same layout, other profiles and offsets):
 * `codes` are the frame, the divisor, the leaf frame and the junquillo; `leaf`, `strip` (across and
 * along) and `glassLess` are the mm taken off the leaf frame, the junquillos and the glass.
 */
const projectingWindow = ({series, codes, leaf, strip, glassLess, wedge, wedgeThicknesses, doubleContact, frameSquare, leafSquare}) => ({
  series, kind: 'WINDOW', name: 'Ventana proyectante', leafCounts: [1, 2, 3, 4, 5, 6, 7, 8], opens: 'PROJECT',
  profiles: [
    {code: codes.frame, pieces: 2, per: 'WINDOW', length: B(1), cut: '45° - 135°', purpose: 'Arriba y abajo del marco'},
    {code: codes.frame, pieces: 2, per: 'WINDOW', length: A(1), cut: '45° - 135°', purpose: 'Costados del marco'},
    {code: codes.divisor, pieces: 1, per: 'JOINT', length: A(1), cut: '90° - 90°', purpose: 'Divisor entre dos hojas'},
    {code: codes.leaf, pieces: 2, per: 'PROJECTING_LEAF', length: SHARE(1, -leaf), cut: '45° - 135°', purpose: 'Arriba y abajo de la hoja que abre'},
    {code: codes.leaf, pieces: 2, per: 'PROJECTING_LEAF', length: A(1, -leaf), cut: '45° - 135°', purpose: 'Costados de la hoja que abre'},
    {code: codes.strip, pieces: 2, per: 'LEAF', length: SHARE(1, -strip.across), cut: '90° - 90°', purpose: 'Sujetan el vidrio: arriba y abajo'},
    {code: codes.strip, pieces: 2, per: 'LEAF', length: A(1, -strip.along), cut: '45° - 135°', purpose: 'Sujetan el vidrio: costados'},
  ],
  glass: {panes: 1, per: 'LEAF', width: SHARE(1, -glassLess), height: A(1, -glassLess), thicknessesMm: wedgeThicknesses},
  glazing: {
    // 2 × (B/n) + 2 × A for each leaf.
    meters: M({perWidth: 2, perLeafHeight: 2}), purpose: 'Sujeta el vidrio por afuera de la hoja',
    byThickness: wedgeThicknesses.map(thicknessMm => ({thicknessMm, name: wedge})),
  },
  hardware: [
    {name: 'Burlete base negro (Serie 42)', per: 'WINDOW', meters: M({perWidth: 2, perLeafHeight: 2}), purpose: 'Base del vidrio, por adentro de cada hoja'},
    // Meters of one leaf (4 × B/n + 4 × A), counted once per projecting leaf.
    {name: doubleContact, per: 'PROJECTING_LEAF', meters: M({perWidth: 4, perLeafHeight: 4, splitByLeaves: true}), purpose: 'Sella la hoja que abre contra el marco'},
    {name: 'Manija proyectante', brand: 'Fermax', quantity: 1, per: 'PROJECTING_LEAF', purpose: 'Manija de la hoja que abre'},
    ARM('Brazo proyectante de 40 cm', {upToHeightMm: 600}),
    ARM('Brazo proyectante de 60 cm', {overHeightMm: 600, upToHeightMm: 1000}),
    ARM('Brazo proyectante de 90 cm', {overHeightMm: 1000}),
    {name: leafSquare, quantity: 4, per: 'PROJECTING_LEAF', purpose: 'Escuadras que arman las esquinas de la hoja que abre'},
    {name: frameSquare, quantity: 4, per: 'WINDOW', purpose: 'Escuadras que arman las esquinas del marco'},
    {name: 'Tornillo flat de 8x1/2"', quantity: 10, per: 'PROJECTING_LEAF', purpose: 'Tornillos de la hoja que abre'},
  ],
  silicone: 'Silicona',
});
const SERIE_42_WINDOW = projectingWindow({
  series: 'Serie 42', codes: {frame: '4209', divisor: '4204', leaf: '4202', strip: '4203'}, leaf: 18, strip: {across: 91, along: 85}, glassLess: 101,
  wedge: 'Burlete cuña 6mm (Serie 42)', wedgeThicknesses: [5.5, 6], doubleContact: 'Burlete EPDM burbuja nave (Serie 42)',
  frameSquare: 'Esc. expansiva 38.2x9.5 cod 4209/4225', leafSquare: 'Esc. expansiva 38.2x9.7 cod 4202',
});
// Serie 3831 (plan "Ensamble Serie Básica 3831"): the plan's drawing puts A across and B up, the other
// way round from the Serie 42; agreed with the shop that the junquillos still go (width − 84) on top and
// below and (height − 78) at the sides. Its base gasket is the same 03BU00003 as the Serie 42's.
const SERIE_3831_WINDOW = projectingWindow({
  series: 'Serie 3831', codes: {frame: '173', divisor: '292', leaf: '176', strip: '177'}, leaf: 22, strip: {across: 84, along: 78}, glassLess: 95,
  wedge: 'Burlete cuña p/4mm (Serie 3831)', wedgeThicknesses: [5.5, 6], doubleContact: 'Burlete DC negro (Serie 3831)',
  frameSquare: 'Esc. expansiva int. 34.5x10 (Serie 38)', leafSquare: 'Esc. expansiva ext. 35x9.5 (Serie 38)',
});
// Serie 80 (plan "Mampara Corredora Serie Europea MP 80", Hermeti-K): the plan gives the cuts of 2
// sliding leaves; the other numbers of leaves follow the rules of the Serie 25 (docs/proyectos-recetas.md,
// 1.1) and the accessories the Excel's, as agreed with the shop. The frame is double rail up to 2 sliding
// leaves and triple from 3; the leaf frame is the insulated one (8006) for insulated glass (24 mm).
// The EPDM wedge changes with the glass, from the plan's table: 6 mm → 4 mm, 8 mm → 3 mm, 10 mm and
// insulated → 2 mm. The seller chooses the lock, one for each sliding leaf.
/**
 * A Hermeti-K sliding model (the mampara of the Serie 80 or the window of the Serie 62): the same layout
 * with other profiles and discounts. `codes` are the double and the triple rail, the monolithic and the
 * insulated leaf frame and the overlap; `leafJoint` is the mm added at every joint to the leaf frame
 * (and so to the glass), `side` the mm taken off the height of the leaf frame and the overlap and
 * `glassLess` / `glassHigh` the mm taken off the glass.
 */
const hermetiSliding = ({series, kind, name, codes, leafJoint, side, glassLess, glassHigh, felpa, closures}) => ({
  series, kind, name, leafCounts: [2, 3, 4, 5, 6, 7, 8], opens: 'SLIDE',
  profiles: [
    ...[[codes.rail2, {maxSliding: 2}], [codes.rail3, {minSliding: 3}]].flatMap(([code, rail]) => [
      {code, pieces: 2, per: 'WINDOW', length: B(1), cut: '45° - 135°', purpose: 'Arriba y abajo del marco', ...rail},
      {code, pieces: 2, per: 'WINDOW', length: A(1), cut: '45° - 135°', purpose: 'Costados del marco', ...rail},
    ]),
    ...[[codes.leaf, {maxGlassMm: 10}], [codes.leafInsulated, {minGlassMm: 20}]].flatMap(([code, glass]) => [
      {code, pieces: 2, per: 'LEAF', length: LEAF_WIDTH(leafJoint), cut: '45° - 135°', purpose: 'Arriba y abajo de cada hoja', ...glass},
      {code, pieces: 2, per: 'LEAF', length: A(1, -side), cut: '45° - 135°', purpose: 'Costados de cada hoja', ...glass},
    ]),
    {code: codes.overlap, pieces: 2, per: 'JOINT', length: A(1, -side), cut: '90° - 90°', purpose: 'Traslape donde se juntan dos hojas'},
  ],
  glass: {panes: 1, per: 'LEAF', width: LEAF_WIDTH(leafJoint, -glassLess), height: A(1, -glassHigh), thicknessesMm: [6, 8, 10, 24]},
  glazing: {
    // 4 × (B/n) + 4 × A for each leaf: a wedge on each side of every pane.
    meters: M({perWidth: 4, perLeafHeight: 4}), purpose: 'Sujeta el vidrio de cada hoja',
    byThickness: [
      {thicknessMm: 6, name: 'Burlete cuña EPDM 4mm'},
      {thicknessMm: 8, name: 'Burlete cuña EPDM 3mm'},
      {thicknessMm: 10, name: 'Burlete cuña EPDM 2mm'},
      {thicknessMm: 24, name: 'Burlete cuña EPDM 2mm'},
    ],
  },
  hardware: [
    {name: 'Garrucha regulable Europeo / Español', quantity: 2, per: 'SLIDING_LEAF', purpose: 'Ruedas de cada hoja que corre'},
    {name: 'Guía plástica Hermeti-k', quantity: 2, per: 'SLIDING_LEAF', purpose: 'Guías de cada hoja que corre'},
    {name: 'Escuadra de precisión', quantity: 4, per: 'WINDOW', purpose: 'Escuadras que arman el marco'},
    {name: 'Escuadra de alineamiento', quantity: 8, per: 'LEAF', purpose: 'Alinean las esquinas de cada hoja'},
    {name: 'Escuadra de ensamble italiana', quantity: 4, per: 'LEAF', purpose: 'Arman las esquinas de cada hoja'},
    // As in the Excel, for each leaf.
    {name: 'Felpa Hermeti-k con barrera', per: 'LEAF', meters: felpa, purpose: 'Cierra el paso de aire y polvo'},
    {code: 'TOR8x1"CPPH', quantity: 8, per: 'WINDOW', purpose: 'Armado del marco'},
    {code: 'TOR8x1"CBPH', quantity: 4, per: 'LEAF', purpose: 'Armado de las hojas: 4 por hoja'},
  ],
  closures,
  silicone: 'Silicona',
});
const SERIE_80_MAMPARA = hermetiSliding({
  series: 'Serie 80', kind: 'MAMPARA', name: 'Mampara corrediza', codes: {rail2: '8001', rail3: '8002', leaf: '8005', leafInsulated: '8006', overlap: '8003'},
  leafJoint: 22, side: 56, glassLess: 135, glassHigh: 190, felpa: M({perWidth: 4, perHeight: 4}),
  closures: ['Cierre de embutir español', 'STAC cierre multipunto 600mm', 'STAC cierre multipunto con llave 1.8 m'],
});
// Serie 62 (plan "Ensamble Serie Europea VT 62", Hermeti-K): the window version, with its own discounts:
// leaf frame B/2 + 7, sides and overlap A − 48, glass (B/2 − 94) × (A − 149). Its felpa is 4B + 3A for
// each leaf in the Excel, and it offers two locks (embutir and the STAC multipoint).
const SERIE_62_WINDOW = hermetiSliding({
  series: 'Serie 62', kind: 'WINDOW', name: 'Ventana corrediza', codes: {rail2: '6001', rail3: '6005', leaf: '6003', leafInsulated: '6004', overlap: '6002'},
  leafJoint: 14, side: 48, glassLess: 101, glassHigh: 149, felpa: M({perWidth: 4, perHeight: 3}),
  closures: ['Cierre de embutir español', 'STAC cierre multipunto 600mm'],
});
// Serie 71 (plan "Puerta Batiente Serie Europea PB 71", Hermeti-K): a door of 1 to 8 leaves side by
// side whose glass is one whole pane per leaf (no middle rail). The seller marks which leaves swing;
// the rest are fixed, glass straight into the frame with its junquillos (no montante 100, hinges, handle
// nor lock). Each leaf is B ÷ n, with a marco fijo 7111 between leaves; the seller can give a fixed leaf
// a width of its own and the others share what is left (the measures follow the width of each leaf).
// The plan gives the frame, the montante 100 and the glass of 1 leaf; the junquillos (not in its table)
// take the length of each side of the glass, a fixed leaf's glass is the swinging leaf's, and the
// accessories are agreed with the shop. The EPDM wedge goes by the glass, from the plan's table:
// 6 mm → 3 mm, 8 mm → 2 mm.
const LEAF_GLASS_PERIMETER_X2 = M({perWidth: 4, perLeafHeight: 4, splitByLeaves: true, plusMm: -1748}); // 2 × 2 × ((B/n − 230) + (A − 207))
const SERIE_71_DOOR = {
  series: 'Serie 71', kind: 'DOOR', name: 'Puerta batiente', leafCounts: [1, 2, 3, 4, 5, 6, 7, 8], opens: 'SWING', freeFixedWidth: true,
  profiles: [
    {code: '7171', pieces: 1, per: 'WINDOW', length: B(1), cut: '45° - 135°', purpose: 'Parte de arriba del marco'},
    {code: '7171', pieces: 2, per: 'WINDOW', length: A(1), cut: '45° - 135°', purpose: 'Costados del marco'},
    {code: '7111', pieces: 1, per: 'JOINT', length: A(1), cut: '90° - 90°', purpose: 'Marco fijo entre dos hojas'},
    {code: '7110', pieces: 2, per: 'SWINGING_LEAF', length: SHARE(1, -61), cut: '45° - 135°', purpose: 'Arriba y abajo de la hoja que abre'},
    {code: '7110', pieces: 2, per: 'SWINGING_LEAF', length: A(1, -38.4), cut: '45° - 135°', purpose: 'Costados de la hoja que abre'},
    {code: '7168', pieces: 2, per: 'LEAF', length: SHARE(1, -230), cut: '45° - 135°', purpose: 'Sujetan el vidrio: arriba y abajo'},
    {code: '7168', pieces: 2, per: 'LEAF', length: A(1, -207), cut: '45° - 135°', purpose: 'Sujetan el vidrio: costados'},
  ],
  glass: {panes: 1, per: 'LEAF', width: SHARE(1, -230), height: A(1, -207), thicknessesMm: [6, 8]},
  glazing: {
    per: 'LEAF', meters: LEAF_GLASS_PERIMETER_X2, purpose: 'Sujeta el vidrio por los dos lados',
    byThickness: [
      {thicknessMm: 6, name: 'Burlete cuña EPDM 3mm'},
      {thicknessMm: 8, name: 'Burlete cuña EPDM 2mm'},
    ],
  },
  hardware: [
    {name: 'Burlete base junquillo EPDM', per: 'LEAF', meters: LEAF_GLASS_PERIMETER_X2, purpose: 'Base de los junquillos, por los dos lados del vidrio'},
    {name: 'Burlete honguito EPDM', per: 'SWINGING_LEAF', meters: M({perWidth: 1, perLeafHeight: 2, splitByLeaves: true}), purpose: 'Sella la hoja que abre contra el marco'},
    {name: 'Bisagra Herratek 71', quantity: 3, per: 'SWINGING_LEAF', purpose: 'Bisagras de la hoja que abre'},
    {name: 'Manija Herratek 71 Europeo / Español', quantity: 1, per: 'SWINGING_LEAF', purpose: 'Manija de la hoja que abre'},
    {name: 'Cerradura Hermeti-k i71 Europeo / Español', quantity: 1, per: 'SWINGING_LEAF', purpose: 'Cerradura de la hoja que abre'},
  ],
  silicone: 'Silicona',
};
// Serie 45 (plan "Muro Cortina Serie Básica 45"): a wall of columns × rows of cells, each fixed or
// projecting. The plan has profiles and sections but no table of cuts, so the pieces are counted from
// the geometry of the grid, agreed with the shop as a first proposal: a mullion 4501 on every line of
// columns, a transom 4502 on every line of rows between them, each pane 12 mm smaller than its cell (the
// plan's sealed joint) held with the marco 4505, Norton tape, structural silicone and a DC gasket round
// it, the joints sealed with silicone and a backer rod, and anchors with bolts at the ends of the
// mullions. A projecting cell has a marco 4209 and a nave 4225 (Serie 42), a handle and an arm by the
// height of one row. w = B ÷ columns and h = A ÷ rows are the width and height of a cell.
const W = (plusMm = 0) => M({perWidth: 1, byColumns: true, plusMm});
const H = (plusMm = 0) => M({perHeight: 1, byRows: true, plusMm});
const CELL_PERIMETER = M({perWidth: 2, byColumns: true, perHeight: 2, byRows: true, plusMm: -48}); // 2 × (w − 12) + 2 × (h − 12)
const WALL_ARM = (name, extra) => ({name, brand: 'Fermax', quantity: 1, per: 'PROJECTING_LEAF', purpose: 'Brazo que abre la celda hacia afuera', ...extra});
const SERIE_45_WALL = {
  series: 'Serie 45', kind: 'WALL', name: 'Muro cortina', leafCounts: Array.from({length: 100}, (_, i) => i + 1), opens: 'PROJECT', grid: {maxColumns: 10, maxRows: 10},
  profiles: [
    {code: '4501', pieces: 1, per: 'COLUMN_LINE', length: A(1), cut: '90° - 90°', purpose: 'Montante vertical en cada línea de columnas'},
    {code: '4502', pieces: 1, per: 'ROW_LINE', length: W(-44.45), cut: '90° - 90°', purpose: 'Travesaño entre dos montantes en cada línea de filas'},
    {code: '4503', pieces: 1, per: 'COLUMN_LINE', length: A(1), cut: '90° - 90°', purpose: 'Clip que sujeta el vidrio a cada montante'},
    {code: '4504', pieces: 1, per: 'ROW_LINE', length: W(-44.45), cut: '90° - 90°', purpose: 'Clip que sujeta el vidrio a cada travesaño'},
    {code: '4505', pieces: 2, per: 'CELL', length: W(-12), cut: '45° - 135°', purpose: 'Marco del vidrio: arriba y abajo de cada celda'},
    {code: '4505', pieces: 2, per: 'CELL', length: H(-12), cut: '45° - 135°', purpose: 'Marco del vidrio: costados de cada celda'},
    {code: '4506', pieces: 2, per: 'COLUMN_LINE', length: M({plusMm: 100}), cut: '90° - 90°', purpose: 'Anclajes arriba y abajo de cada montante'},
    {code: '4209', inSeries: 'Serie 42', pieces: 2, per: 'PROJECTING_LEAF', length: W(-12), cut: '45° - 135°', purpose: 'Marco de la celda que abre: arriba y abajo'},
    {code: '4209', inSeries: 'Serie 42', pieces: 2, per: 'PROJECTING_LEAF', length: H(-12), cut: '45° - 135°', purpose: 'Marco de la celda que abre: costados'},
    {code: '4225', inSeries: 'Serie 42', pieces: 2, per: 'PROJECTING_LEAF', length: W(-30), cut: '45° - 135°', purpose: 'Nave de la celda que abre: arriba y abajo'},
    {code: '4225', inSeries: 'Serie 42', pieces: 2, per: 'PROJECTING_LEAF', length: H(-30), cut: '45° - 135°', purpose: 'Nave de la celda que abre: costados'},
  ],
  glass: {panes: 1, per: 'CELL', width: W(-12), height: H(-12), thicknessesMm: [6, 8]},
  glazing: {
    per: 'CELL', meters: CELL_PERIMETER, purpose: 'Cinta que pega el vidrio al marco, por su contorno',
    byThickness: [{thicknessMm: 6, name: 'Cinta Norton (cinta estructural)'}, {thicknessMm: 8, name: 'Cinta Norton (cinta estructural)'}],
  },
  hardware: [
    {name: 'Silicona estructural', per: 'CELL', meters: CELL_PERIMETER, purpose: 'Pega el vidrio, por su contorno'},
    {name: 'Burlete DC negro (Serie 3831)', per: 'CELL', meters: M({perWidth: 4, byColumns: true, perHeight: 4, byRows: true, plusMm: -96}), purpose: 'Burlete doble contacto a los dos lados del vidrio'},
    {name: 'Silicona', per: 'COLUMN_LINE', meters: A(1), purpose: 'Sello de las juntas verticales entre vidrios'},
    {name: 'Silicona', per: 'ROW_LINE', meters: W(), purpose: 'Sello de las juntas horizontales entre vidrios'},
    {name: 'Backer rod', per: 'COLUMN_LINE', meters: A(1), purpose: 'Respaldo de las juntas verticales'},
    {name: 'Backer rod', per: 'ROW_LINE', meters: W(), purpose: 'Respaldo de las juntas horizontales'},
    {name: 'Perno expansivo', quantity: 4, per: 'COLUMN_LINE', purpose: 'Fijan los anclajes a la losa'},
    {name: 'Perno hexagonal', quantity: 4, per: 'COLUMN_LINE', purpose: 'Unen los anclajes al montante'},
    {name: 'Manija proyectante', brand: 'Fermax', quantity: 1, per: 'PROJECTING_LEAF', purpose: 'Manija de la celda que abre'},
    WALL_ARM('Brazo proyectante de 40 cm', {upToHeightMm: 600}),
    WALL_ARM('Brazo proyectante de 60 cm', {overHeightMm: 600, upToHeightMm: 1000}),
    WALL_ARM('Brazo proyectante de 90 cm', {overHeightMm: 1000}),
    {name: 'Esc. expansiva 38.2x9.5 cod 4209/4225', quantity: 4, per: 'PROJECTING_LEAF', purpose: 'Escuadras que arman el marco de la celda que abre'},
  ],
  silicone: 'Silicona',
};
const PROJECT_RECIPES = [{
  ...SERIE_25_SLIDING, kind: 'WINDOW', name: 'Ventana corrediza',
  glass: glassPanes([4, 5.5, 6]),
  glazing: {
    meters: GLAZING_METERS, purpose: 'Sujeta el vidrio en cada hoja',
    byThickness: [
      {thicknessMm: 4, name: 'Burlete negro p/4mm'},
      {thicknessMm: 5.5, name: 'Burlete p/6mm'},
      {thicknessMm: 6, name: 'Burlete p/6mm'},
    ],
  },
}, {
  ...SERIE_25_SLIDING, kind: 'MAMPARA', name: 'Mampara corrediza',
  glass: glassPanes([8, 10]),
  glazing: {
    meters: GLAZING_METERS, purpose: SILICONE_GLAZING,
    byThickness: [{thicknessMm: 8, name: 'Silicona'}, {thicknessMm: 10, name: 'Silicona'}],
  },
},
// New recipes go at the end: a recipe's id is its place in this list, and saved sheets keep it.
SERIE_20_WINDOW, SERIE_35_DOOR, SERIE_42_WINDOW, SERIE_3831_WINDOW, SERIE_80_MAMPARA, SERIE_62_WINDOW, SERIE_71_DOOR, SERIE_45_WALL];

function projectRecipe(data, {series, code, silicone, profiles, glazing, hardware, closures = [], ...recipe}, id) {
  const lower = (v) => String(v ?? '').trim().toLowerCase();
  const seriesId = data.series.find(s => lower(s.name) === lower(series))?.id ?? null;
  const find = ({code, name, brand}, inSeries = null) => data.products.find(p => (inSeries === null || p.seriesId === inSeries)
    && (!brand || lower(p.brand) === lower(brand))
    && (code ? lower(p.code) === lower(code) : lower(p.name) === lower(name)))?.id ?? null;
  return {
    id, seriesId, ...recipe,
    // A profile of another series (the projecting cells of the curtain wall use the Serie 42's) names it in `inSeries`.
    profiles: profiles.map(({code, inSeries, ...line}) => ({productId: find({code}, inSeries ? data.series.find(s => lower(s.name) === lower(inSeries))?.id ?? null : seriesId), ...line})),
    glazing: {...glazing, byThickness: glazing.byThickness.map(({name, ...line}) => ({productId: find({name}), purpose: null, ...line}))},
    hardware: hardware.map(({code, name, brand, ...line}) => ({productId: find({code, name, brand}), quantity: null, per: 'WINDOW', meters: null, ...line})),
    siliconeProductId: find({name: silicone}),
    closures: closures.map(name => find({name})),
  };
}
applyInventorySeed(DB_FILE);

const server = jsonServer.create();
const router = jsonServer.router(DB_FILE);
const db = router.db;
/** token → { userId, expiresAt } */
const sessions = new Map();

// ── password hashing ─────────────────────────────────────────────────────
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored ?? '').split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(String(password), Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

function publicUser(user) {
  const {passwordHash, ...rest} = user;
  return rest;
}

function stripSecrets(data) {
  if (Array.isArray(data)) return data.map(stripSecrets);
  if (data && typeof data === 'object' && 'passwordHash' in data) return publicUser(data);
  return data;
}

const users = () => db.get('users');
const findUser = (query) => users().find(query).value();

// ── pipeline ─────────────────────────────────────────────────────────────
server.use(jsonServer.defaults({logger: true}));
server.use(jsonServer.bodyParser);
server.use(jsonServer.rewriter(require('./routes.json')));

// Sign-in
server.post('/authentication/sign-in', (req, res) => {
  const {username, password} = req.body ?? {};
  const user = users().find(u => u.username.toLowerCase() === String(username ?? '').trim().toLowerCase()).value();
  // Same answer for unknown user and wrong password: no account enumeration.
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({code: 'invalid-credentials'});
  }
  if (!user.active) return res.status(403).json({code: 'inactive'});
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_MS;
  sessions.set(token, {userId: user.id, expiresAt});
  res.json({token, expiresAt: new Date(expiresAt).toISOString(), user: publicUser(user)});
});

// Authentication for everything else
server.use((req, res, next) => {
  if (req.method === 'OPTIONS') return next();
  const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  const session = sessions.get(token);
  const user = session && findUser({id: session.userId});
  if (!session || session.expiresAt < Date.now() || !user?.active) {
    if (session) sessions.delete(token);
    return res.status(401).json({code: 'unauthenticated'});
  }
  req.currentUser = user;
  next();
});

// Authorisation by role
server.use((req, res, next) => {
  const isCeo = req.currentUser.role === 'CEO';
  const writes = req.method !== 'GET';
  const ceoOnly =
    req.path.startsWith('/users') ||
    req.path.startsWith('/price-history') ||
    (writes && req.path.startsWith('/technicians')) ||
    (writes && (req.path.startsWith('/prices') || req.path.startsWith('/price-lists'))) ||
    (writes && req.path.startsWith('/glass-types') && req.method !== 'POST') ||
    // Products: anyone adds one (without price); only the CEO prices them and reads their price history.
    (writes && req.path.startsWith('/products') && req.method !== 'POST') ||
    req.path.startsWith('/product-price-history') ||
    // Purchase costs and margins: only the CEO types or reads them.
    /^\/purchases\/\d+\/costs/.test(req.path) ||
    req.path.startsWith('/cost-settings') ||
    // Everyone reads the maximum discount (sellers need it); only the CEO sets it.
    (writes && req.path.startsWith('/sale-settings')) ||
    // Everyone quotes projects with the recipes and the surcharges; only the CEO changes them.
    (writes && (req.path.startsWith('/recipes') || req.path.startsWith('/project-settings')));
  if (ceoOnly && !isCeo) return res.status(403).json({code: 'forbidden'});
  next();
});

// Account rules (mirror of UsersStore on the frontend)
server.post('/users', (req, res, next) => {
  const {username, fullName, role, password} = req.body ?? {};
  const clean = String(username ?? '').trim().toLowerCase();
  if (!clean || /\s/.test(clean) || !String(fullName ?? '').trim() || !ROLES.includes(role)) {
    return res.status(400).json({code: 'invalid-user'});
  }
  if (String(password ?? '').length < MIN_PASSWORD) return res.status(400).json({code: 'weak-password'});
  if (users().find(u => u.username.toLowerCase() === clean).value()) return res.status(409).json({code: 'duplicate-username'});
  req.body = {username: clean, fullName: String(fullName).trim(), role, active: true, passwordHash: hashPassword(password)};
  next();
});

server.patch('/users/:id', (req, res, next) => {
  const target = findUser({id: Number(req.params.id)});
  if (!target) return res.status(404).json({code: 'not-found'});
  const {role, active, password} = req.body ?? {};
  const changes = {};
  if (role !== undefined) {
    if (!ROLES.includes(role)) return res.status(400).json({code: 'invalid-user'});
    changes.role = role;
  }
  if (active !== undefined) changes.active = Boolean(active);
  if (password !== undefined) {
    if (String(password).length < MIN_PASSWORD) return res.status(400).json({code: 'weak-password'});
    changes.passwordHash = hashPassword(password);
  }
  const isSelf = target.id === req.currentUser.id;
  if (isSelf && (changes.active === false || (changes.role && changes.role !== 'CEO'))) {
    return res.status(409).json({code: 'self-lockout'});
  }
  const losesCeo = target.role === 'CEO' && target.active && (changes.active === false || (changes.role && changes.role !== 'CEO'));
  const activeCeos = users().filter(u => u.role === 'CEO' && u.active).size().value();
  if (losesCeo && activeCeos <= 1) return res.status(409).json({code: 'last-ceo'});
  if (changes.active === false || changes.passwordHash) {
    // Revoke the user's open sessions when deactivated or the password changes.
    for (const [token, s] of sessions) if (s.userId === target.id) sessions.delete(token);
  }
  req.body = changes;
  next();
});

server.all(['/users', '/users/:id'], (req, res, next) =>
  ['PUT', 'DELETE'].includes(req.method) ? res.status(405).json({code: 'not-allowed'}) : next());

// ── prices and their history ─────────────────────────────────────────────
// Price writes are handled here (not by json-server) so that every real
// change leaves an immutable history entry with who, when and why.
const MAX_REASON = 140;
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const history = () => db.get('price-history');

function recordPriceChange(price, previousPrice, user, rawReason) {
  const reason = String(rawReason ?? '').trim().slice(0, MAX_REASON);
  const id = history().value().reduce((max, h) => Math.max(max, h.id), 0) + 1;
  history().push({
    id, priceId: price.id, glassTypeId: price.glassTypeId, priceListId: price.priceListId,
    previousPrice, newPrice: price.pricePerSqFt, ...(reason ? {reason} : {}),
    changedAt: new Date().toISOString(), changedBy: {id: user.id, fullName: user.fullName},
  }).write();
}

const validPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

server.post('/prices', (req, res) => {
  const {glassTypeId, priceListId, pricePerSqFt, changeReason} = req.body ?? {};
  if (!validPrice(pricePerSqFt) || !db.get('glass-types').find({id: glassTypeId}).value() || !db.get('price-lists').find({id: priceListId}).value()) {
    return res.status(400).json({code: 'invalid-price'});
  }
  if (db.get('prices').find({glassTypeId, priceListId}).value()) return res.status(409).json({code: 'price-exists'});
  const id = db.get('prices').value().reduce((max, p) => Math.max(max, p.id), 0) + 1;
  const price = {id, glassTypeId, priceListId, pricePerSqFt: round2(pricePerSqFt)};
  db.get('prices').push(price).write();
  recordPriceChange(price, null, req.currentUser, changeReason);
  res.status(201).json(price);
});

server.all('/prices/:id', (req, res, next) => {
  if (!['PUT', 'PATCH'].includes(req.method)) return next();
  const existing = db.get('prices').find({id: Number(req.params.id)}).value();
  if (!existing) return res.status(404).json({code: 'not-found'});
  const {pricePerSqFt, changeReason} = req.body ?? {};
  if (!validPrice(pricePerSqFt)) return res.status(400).json({code: 'invalid-price'});
  const newPrice = round2(pricePerSqFt);
  if (newPrice === existing.pricePerSqFt) return res.json(existing); // no change, no history entry
  const previous = existing.pricePerSqFt;
  const updated = {...existing, pricePerSqFt: newPrice};
  db.get('prices').find({id: existing.id}).assign(updated).write();
  recordPriceChange(updated, previous, req.currentUser, changeReason);
  res.json(updated);
});

server.get('/price-history', (req, res) => {
  const glassTypeId = req.query.glassTypeId ? Number(req.query.glassTypeId) : null;
  const priceListId = req.query.priceListId ? Number(req.query.priceListId) : null;
  res.json(history()
    .filter(h => (glassTypeId === null || h.glassTypeId === glassTypeId) && (priceListId === null || h.priceListId === priceListId))
    .orderBy(['changedAt', 'id'], ['desc', 'desc'])
    .value());
});

// The history is append-only: it cannot be edited or deleted.
server.all(['/price-history', '/price-history/:id'], (req, res) => res.status(405).json({code: 'not-allowed'}));

// ── sale products and inventory ──────────────────────────────────────────
// Products besides glass (aluminium, accessories, acrylics…) have ONE public
// price set by the CEO; every role may add a product without price. The
// inventory keeps each exact item (colour, size) and its stock per site;
// quantities only change through movements, which are never edited.
const PRODUCT_CATEGORIES = ['GLASS_SHEET', 'ALUMINUM_SERIES', 'ALUMINUM_TRADITIONAL', 'ACCESSORY', 'OTHER'];
const WEIGHT_CLASSES = ['LIGHT', 'SEMI_HEAVY', 'HEAVY'];
const PACK_KINDS = ['CRATE', 'BUNDLE', 'BOX'];
const MOVEMENT_KINDS = ['COUNT', 'ADJUSTMENT'];
const MAX_NOTES = 200;
const nextId = (collection) => db.get(collection).value().reduce((max, item) => Math.max(max, item.id), 0) + 1;
const isPositiveNumber = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isWholeNumber = (v) => Number.isInteger(v) && v >= 0;
const trimmed = (v) => String(v ?? '').trim();

// Products
function productLabel(p) {
  const series = p.seriesId ? db.get('series').find({id: p.seriesId}).value()?.name : null;
  const size = p.widthCm && p.heightCm ? `${p.widthCm} × ${p.heightCm} cm` : '';
  return [series, [p.code, p.name].filter(Boolean).join(' '), p.brand, size].filter(Boolean).join(' · ');
}

/** Inventory items a product line takes units from: a glass sheet by glass type and size, anything else by product and colour. */
function isStockItemOf(item, product, color) {
  if (product?.category === 'GLASS_SHEET') {
    return item.glassTypeId === product.glassTypeId && item.widthCm === product.widthCm && item.heightCm === product.heightCm;
  }
  return item.productId === product?.id && sameText(item.color, color);
}

// A whole glass sheet: one product per glass type and size, named after the glass type.
function createSheet(req, res) {
  const {glassTypeId, widthCm, heightCm, publicPrice = null} = req.body ?? {};
  const glass = db.get('glass-types').find({id: glassTypeId}).value();
  const side = (v) => Number.isInteger(v) && v > 0 && v <= 1000;
  if (!glass || !side(widthCm) || !side(heightCm)) return res.status(400).json({code: 'invalid-product'});
  if (db.get('products').find(p => p.category === 'GLASS_SHEET' && p.glassTypeId === glassTypeId && p.widthCm === widthCm && p.heightCm === heightCm).value()) {
    return res.status(409).json({code: 'duplicate'});
  }
  const price = req.currentUser.role === 'CEO' && isPositiveNumber(publicPrice) ? round2(publicPrice) : null;
  const product = {
    id: nextId('products'), category: 'GLASS_SHEET', code: '', name: `${glass.name} ${glass.thicknessMm} mm ${glass.color}`.trim(),
    seriesId: null, brand: '', weightClass: null, glassTypeId, widthCm, heightCm, publicPrice: price,
  };
  db.get('products').push(product).write();
  if (price !== null) recordProductPrice(product, null, req.currentUser, req.body.changeReason);
  res.status(201).json(product);
}

server.post('/products', (req, res) => {
  if (req.body?.category === 'GLASS_SHEET') return createSheet(req, res);
  const {category, code, name, seriesId = null, brand, weightClass = null, saleUnit = null, rollMeters = null, publicPrice = null} = req.body ?? {};
  const fields = {
    category, code: trimmed(code), name: trimmed(name),
    seriesId: category === 'ALUMINUM_SERIES' ? seriesId : null,
    brand: category === 'ACCESSORY' ? trimmed(brand) : '',
    weightClass: category === 'ALUMINUM_TRADITIONAL' ? weightClass ?? 'LIGHT' : null,
    // Only accessories may be sold by the roll (pile, gaskets); the CEO sets the metres of the roll.
    ...(category === 'ACCESSORY' && saleUnit === 'ROLL'
      ? {saleUnit: 'ROLL', rollMeters: req.currentUser.role === 'CEO' && isPositiveNumber(rollMeters) ? round2(rollMeters) : null} : {}),
  };
  if (saleUnit !== null && fields.saleUnit !== saleUnit) return res.status(400).json({code: 'invalid-product'});
  if (!PRODUCT_CATEGORIES.includes(category) || !fields.name) return res.status(400).json({code: 'invalid-product'});
  if (category === 'ALUMINUM_SERIES' && !db.get('series').find({id: seriesId}).value()) return res.status(400).json({code: 'invalid-product'});
  if (fields.weightClass !== null && !WEIGHT_CLASSES.includes(fields.weightClass)) return res.status(400).json({code: 'invalid-product'});
  const same = (a, b) => trimmed(a).toLowerCase() === trimmed(b).toLowerCase();
  const duplicate = db.get('products').find(p => p.category === category && (p.seriesId ?? null) === fields.seriesId && same(p.brand, fields.brand)
    && (fields.code ? same(p.code, fields.code) : !trimmed(p.code) && same(p.name, fields.name))).value();
  if (duplicate) return res.status(409).json({code: 'duplicate'});
  // Only the CEO prices products; anyone else adds them without price.
  const price = req.currentUser.role === 'CEO' && isPositiveNumber(publicPrice) ? round2(publicPrice) : null;
  const product = {id: nextId('products'), ...fields, glassTypeId: null, widthCm: null, heightCm: null, publicPrice: price};
  db.get('products').push(product).write();
  if (price !== null) recordProductPrice(product, null, req.currentUser, req.body.changeReason);
  res.status(201).json(product);
});

function recordProductPrice(product, previousPrice, user, rawReason) {
  const reason = trimmed(rawReason).slice(0, MAX_REASON);
  db.get('product-price-history').push({
    id: nextId('product-price-history'), productId: product.id, label: productLabel(product), previousPrice,
    newPrice: product.publicPrice, ...(reason ? {reason} : {}),
    changedAt: new Date().toISOString(), changedBy: {id: user.id, fullName: user.fullName},
  }).write();
}

// The CEO changes the public price; the history keeps the previous one (read before writing: assign() mutates).
server.all('/products/:id', (req, res, next) => {
  if (req.method === 'DELETE') return res.status(405).json({code: 'not-allowed'});
  if (!['PUT', 'PATCH'].includes(req.method)) return next();
  const existing = db.get('products').find({id: Number(req.params.id)}).value();
  if (!existing) return res.status(404).json({code: 'not-found'});
  const {publicPrice, rollMeters, changeReason} = req.body ?? {};
  // Rolls take the metres of one roll (the price per metre follows from them); tubes, the metres one tube seals.
  if (rollMeters !== undefined) {
    if (!['ROLL', 'TUBE'].includes(existing.saleUnit) || !isPositiveNumber(rollMeters)) return res.status(400).json({code: 'invalid-roll'});
    if (publicPrice === undefined) {
      const updated = {...existing, rollMeters: round2(rollMeters)};
      db.get('products').find({id: existing.id}).assign(updated).write();
      return res.json(updated);
    }
  }
  if (!isPositiveNumber(publicPrice)) return res.status(400).json({code: 'invalid-price'});
  const previous = existing.publicPrice ?? null;
  const newPrice = round2(publicPrice);
  const meters = rollMeters !== undefined ? {rollMeters: round2(rollMeters)} : {};
  if (newPrice === previous && !meters.rollMeters) return res.json(existing);
  const updated = {...existing, ...meters, publicPrice: newPrice};
  db.get('products').find({id: existing.id}).assign(updated).write();
  if (newPrice !== previous) recordProductPrice(updated, previous, req.currentUser, changeReason);
  res.json(updated);
});

server.get('/product-price-history', (req, res) => {
  res.json(db.get('product-price-history').orderBy(['changedAt', 'id'], ['desc', 'desc']).value());
});
server.all(['/product-price-history', '/product-price-history/:id'], (req, res) => res.status(405).json({code: 'not-allowed'}));

// Sites and series are reference data in this sprint.
server.all(['/sites', '/sites/:id', '/series', '/series/:id'], (req, res, next) =>
  req.method === 'GET' ? next() : res.status(405).json({code: 'not-allowed'}));

// Inventory items
function itemProblem(item) {
  const hasSize = item.widthCm !== null || item.heightCm !== null;
  if (hasSize && !(isPositiveNumber(item.widthCm) && isPositiveNumber(item.heightCm))) return 'invalid-size';
  if (item.packKind === null ? item.unitsPerPack !== null : !PACK_KINDS.includes(item.packKind) || !(Number.isInteger(item.unitsPerPack) && item.unitsPerPack >= 1)) {
    return 'invalid-pack';
  }
  if (item.minStock !== null && !isWholeNumber(item.minStock)) return 'invalid-quantity';
  return null;
}

function itemFields(body) {
  const num = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
  return {
    color: trimmed(body.color), sku: trimmed(body.sku), widthCm: num(body.widthCm), heightCm: num(body.heightCm),
    packKind: body.packKind ?? null, unitsPerPack: num(body.unitsPerPack), minStock: num(body.minStock),
  };
}

server.post('/inventory-items', (req, res) => {
  const {glassTypeId = null, productId = null} = req.body ?? {};
  const owner = glassTypeId !== null
    ? productId === null && db.get('glass-types').find({id: glassTypeId}).value()
    : db.get('products').find({id: productId}).value();
  if (!owner) return res.status(400).json({code: 'invalid-item'});
  const fields = itemFields(req.body);
  const problem = itemProblem(fields);
  if (problem) return res.status(400).json({code: problem});
  const duplicate = db.get('inventory-items').find(i => (i.glassTypeId ?? null) === glassTypeId && (i.productId ?? null) === productId
    && trimmed(i.color).toLowerCase() === fields.color.toLowerCase()
    && (i.widthCm ?? null) === fields.widthCm && (i.heightCm ?? null) === fields.heightCm).value();
  if (duplicate) return res.status(409).json({code: 'duplicate-item'});
  const item = {id: nextId('inventory-items'), glassTypeId, productId, ...fields};
  db.get('inventory-items').push(item).write();
  res.status(201).json(item);
});

// Details may change; the product or glass type an item belongs to may not.
server.all('/inventory-items/:id', (req, res, next) => {
  if (req.method === 'DELETE') return res.status(405).json({code: 'not-allowed'});
  if (!['PUT', 'PATCH'].includes(req.method)) return next();
  const existing = db.get('inventory-items').find({id: Number(req.params.id)}).value();
  if (!existing) return res.status(404).json({code: 'not-found'});
  const fields = itemFields({...existing, ...req.body});
  const problem = itemProblem(fields);
  if (problem) return res.status(400).json({code: problem});
  const updated = {id: existing.id, glassTypeId: existing.glassTypeId ?? null, productId: existing.productId ?? null, ...fields};
  db.set('inventory-items', db.get('inventory-items').map(i => (i.id === existing.id ? updated : i)).value()).write();
  res.json(updated);
});

// Stock levels: quantities change only through movements; "en camino" and notes are typed by hand.
function levelFlags(body) {
  const out = {};
  if (body?.inTransit !== undefined) out.inTransit = body.inTransit === true;
  if (body?.notes !== undefined) out.notes = trimmed(body.notes).slice(0, MAX_NOTES);
  return out;
}

function findLevel(itemId, siteId) {
  return db.get('stock-levels').find({itemId, siteId}).value();
}

function siteAndItemExist(itemId, siteId) {
  return db.get('inventory-items').find({id: itemId}).value() && db.get('sites').find({id: siteId}).value();
}

// Creates the level of an item never counted in a site; if it already exists, the flags are applied to it.
server.post('/stock-levels', (req, res) => {
  const {itemId, siteId} = req.body ?? {};
  if (!siteAndItemExist(itemId, siteId)) return res.status(400).json({code: 'invalid-level'});
  const existing = findLevel(itemId, siteId);
  if (existing) {
    const updated = {...existing, ...levelFlags(req.body)};
    db.get('stock-levels').find({id: existing.id}).assign(updated).write();
    return res.json(updated);
  }
  const level = {id: nextId('stock-levels'), itemId, siteId, quantity: null, inTransit: false, notes: '', ...levelFlags(req.body)};
  db.get('stock-levels').push(level).write();
  res.status(201).json(level);
});

server.all('/stock-levels/:id', (req, res, next) => {
  if (['PUT', 'DELETE'].includes(req.method)) return res.status(405).json({code: 'not-allowed'});
  if (req.method !== 'PATCH') return next();
  const existing = db.get('stock-levels').find({id: Number(req.params.id)}).value();
  if (!existing) return res.status(404).json({code: 'not-found'});
  const updated = {...existing, ...levelFlags(req.body)};
  db.get('stock-levels').find({id: existing.id}).assign(updated).write();
  res.json(updated);
});

// Movements: a COUNT sets the quantity counted, an ADJUSTMENT adds or removes units.
server.post('/stock-movements', (req, res) => {
  const {itemId, siteId, kind, quantity, reason} = req.body ?? {};
  if (!siteAndItemExist(itemId, siteId) || !MOVEMENT_KINDS.includes(kind)) return res.status(400).json({code: 'invalid-movement'});
  const level = findLevel(itemId, siteId);
  const current = level?.quantity ?? null;
  let after;
  if (kind === 'COUNT') {
    if (!isWholeNumber(quantity)) return res.status(400).json({code: 'invalid-quantity'});
    after = quantity;
  } else {
    if (!Number.isInteger(quantity) || quantity === 0 || (current ?? 0) + quantity < 0) return res.status(400).json({code: 'invalid-adjustment'});
    after = (current ?? 0) + quantity;
  }
  let saved;
  if (level) {
    saved = {...level, quantity: after};
    db.get('stock-levels').find({id: level.id}).assign(saved).write();
  } else {
    saved = {id: nextId('stock-levels'), itemId, siteId, quantity: after, inTransit: false, notes: ''};
    db.get('stock-levels').push(saved).write();
  }
  const cleanReason = trimmed(reason).slice(0, MAX_REASON);
  const movement = {
    id: nextId('stock-movements'), itemId, siteId, kind, delta: after - (current ?? 0), quantityAfter: after,
    ...(cleanReason ? {reason: cleanReason} : {}), at: new Date().toISOString(), by: actor(req.currentUser),
  };
  db.get('stock-movements').push(movement).write();
  res.status(201).json({movement, level: saved});
});

server.get('/stock-movements', (req, res) => {
  const itemId = req.query.itemId ? Number(req.query.itemId) : null;
  res.json(db.get('stock-movements').filter(m => itemId === null || m.itemId === itemId)
    .orderBy(['at', 'id'], ['desc', 'desc']).value());
});
server.all('/stock-movements/:id', (req, res, next) => (req.method === 'GET' ? next() : res.status(405).json({code: 'not-allowed'})));
server.all('/stock-movements', (req, res) => res.status(405).json({code: 'not-allowed'}));

// ── purchases and their costs ────────────────────────────────────────────
// Any role registers an arrival: the stock of the site goes up at once and
// the purchase waits for its costs. Only the CEO types the dollars, exchange
// rate, freight and Lima → Huaraz transport; the landed cost of each unit is
// worked out here (freight and transport shared by value). Amounts are
// removed from every answer to other roles.
const CURRENCIES = ['PEN', 'USD'];
const purchases = () => db.get('purchases');
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? ''));
const round4 = (n) => Math.round((Number(n) + Number.EPSILON) * 10000) / 10000;

function forRole(purchase, user) {
  if (user.role === 'CEO') return purchase;
  const {costs, costedBy, costedAt, ...rest} = purchase;
  return {...rest, lines: purchase.lines.map(({unitPriceUsd, unitCost, ...line}) => line)};
}

function toSoles(money, rate) {
  return money.currency === 'USD' ? money.amount * rate : money.amount;
}

/** Same rule as the frontend preview (landed-cost.ts). */
function landedUnitCosts(lines, prices, rate, freight, transport) {
  const values = lines.map((line, i) => line.quantity * prices[i] * rate);
  const total = values.reduce((sum, v) => sum + v, 0);
  const extra = toSoles(freight, rate) + toSoles(transport, rate);
  return lines.map((line, i) => round4((values[i] + extra * (total > 0 ? values[i] / total : 0)) / line.quantity));
}

server.get('/purchases', (req, res) => {
  res.json(purchases().orderBy(['date', 'id'], ['desc', 'desc']).value().map(p => forRole(p, req.currentUser)));
});

server.get('/purchases/:id', (req, res) => {
  const purchase = purchases().find({id: Number(req.params.id)}).value();
  if (!purchase) return res.status(404).json({code: 'not-found'});
  res.json(forRole(purchase, req.currentUser));
});

server.post('/purchases', (req, res) => {
  const {date, supplier, siteId, notes, lines} = req.body ?? {};
  if (!isDate(date) || !trimmed(supplier) || !db.get('sites').find({id: siteId}).value()) return res.status(400).json({code: 'invalid-purchase'});
  if (!Array.isArray(lines) || lines.length === 0) return res.status(400).json({code: 'no-lines'});
  const itemIds = lines.map(l => l.itemId);
  if (new Set(itemIds).size !== itemIds.length) return res.status(400).json({code: 'repeated-item'});
  for (const line of lines) {
    if (!db.get('inventory-items').find({id: line.itemId}).value() || !Number.isInteger(line.quantity) || line.quantity < 1) {
      return res.status(400).json({code: 'invalid-line'});
    }
  }
  const now = new Date().toISOString();
  const purchase = {
    id: nextId('purchases'), date, supplier: trimmed(supplier), siteId, notes: trimmed(notes).slice(0, MAX_NOTES),
    status: 'PENDING_COST', costs: null, costedBy: null, costedAt: null, createdBy: actor(req.currentUser), createdAt: now,
    lines: lines.map(l => ({itemId: l.itemId, quantity: l.quantity, packs: Number.isInteger(l.packs) ? l.packs : null, unitPriceUsd: null, unitCost: null})),
  };
  purchases().push(purchase).write();
  // The goods are in the site now: add them to the stock and clear "en camino".
  const levels = purchase.lines.map(line => {
    const level = findLevel(line.itemId, siteId);
    const before = level?.quantity ?? 0;
    const saved = level
      ? {...level, quantity: before + line.quantity, inTransit: false}
      : {id: nextId('stock-levels'), itemId: line.itemId, siteId, quantity: line.quantity, inTransit: false, notes: ''};
    if (level) db.get('stock-levels').find({id: level.id}).assign(saved).write();
    else db.get('stock-levels').push(saved).write();
    db.get('stock-movements').push({
      id: nextId('stock-movements'), itemId: line.itemId, siteId, kind: 'PURCHASE', delta: line.quantity, quantityAfter: saved.quantity,
      reason: `Compra a ${purchase.supplier}`, purchaseId: purchase.id, at: now, by: actor(req.currentUser),
    }).write();
    return saved;
  });
  res.status(201).json({purchase: forRole(purchase, req.currentUser), levels});
});

// Costs (CEO only, see the authorisation middleware). They may be corrected later; quantities may not.
server.put('/purchases/:id/costs', (req, res) => {
  const existing = purchases().find({id: Number(req.params.id)}).value();
  if (!existing) return res.status(404).json({code: 'not-found'});
  const {exchangeRate, freight, transport, unitPricesUsd} = req.body ?? {};
  const validMoney = (m) => m && CURRENCIES.includes(m.currency) && typeof m.amount === 'number' && Number.isFinite(m.amount) && m.amount >= 0;
  if (!isPositiveNumber(exchangeRate) || !validMoney(freight) || !validMoney(transport)
    || !Array.isArray(unitPricesUsd) || unitPricesUsd.length !== existing.lines.length || !unitPricesUsd.every(isPositiveNumber)) {
    return res.status(400).json({code: 'invalid-costs'});
  }
  const unitCosts = landedUnitCosts(existing.lines, unitPricesUsd, exchangeRate, freight, transport);
  const updated = {
    ...existing, status: 'COSTED',
    costs: {exchangeRate, freight: {amount: round2(freight.amount), currency: freight.currency}, transport: {amount: round2(transport.amount), currency: transport.currency}},
    lines: existing.lines.map((line, i) => ({...line, unitPriceUsd: unitPricesUsd[i], unitCost: unitCosts[i]})),
    costedBy: actor(req.currentUser), costedAt: new Date().toISOString(),
  };
  db.set('purchases', purchases().map(p => (p.id === existing.id ? updated : p)).value()).write();
  res.json(updated);
});

server.all(['/purchases', '/purchases/:id', '/purchases/:id/costs'], (req, res) => res.status(405).json({code: 'not-allowed'}));

// Minimum margin that raises the low-margin warning (CEO only); null keeps it off.
server.get('/cost-settings', (req, res) => res.json(db.get('cost-settings').value() ?? {minMarginPercent: null}));
server.put('/cost-settings', (req, res) => {
  const {minMarginPercent} = req.body ?? {};
  if (minMarginPercent !== null && !(typeof minMarginPercent === 'number' && minMarginPercent >= 0 && minMarginPercent <= 100)) {
    return res.status(400).json({code: 'invalid-margin'});
  }
  db.set('cost-settings', {minMarginPercent}).write();
  res.json({minMarginPercent});
});
server.all('/cost-settings', (req, res) => res.status(405).json({code: 'not-allowed'}));

// Most a seller may lower a catalog price on a quote, in %; null (not set) allows no discount.
const maxDiscountPercent = () => db.get('sale-settings').value()?.maxDiscountPercent ?? null;
server.get('/sale-settings', (req, res) => res.json({maxDiscountPercent: maxDiscountPercent()}));
server.put('/sale-settings', (req, res) => {
  const {maxDiscountPercent: value} = req.body ?? {};
  if (value !== null && !(typeof value === 'number' && value >= 0 && value <= 100)) {
    return res.status(400).json({code: 'invalid-discount'});
  }
  db.set('sale-settings', {maxDiscountPercent: value}).write();
  res.json({maxDiscountPercent: value});
});
server.all('/sale-settings', (req, res) => res.status(405).json({code: 'not-allowed'}));

// Surcharges of the projects on the materials (risk, labour, profit) and the aluminium waste, in %.
const PROJECT_PERCENTS = ['riskPercent', 'laborPercent', 'profitPercent', 'wastePercent'];
server.get('/project-settings', (req, res) => res.json(db.get('project-settings').value()));
server.put('/project-settings', (req, res) => {
  const body = req.body ?? {};
  const valid = PROJECT_PERCENTS.every(key => typeof body[key] === 'number' && body[key] >= 0 && body[key] <= 100);
  if (!valid) return res.status(400).json({code: 'invalid-percent'});
  const settings = Object.fromEntries(PROJECT_PERCENTS.map(key => [key, round2(body[key])]));
  db.set('project-settings', settings).write();
  res.json(settings);
});
server.all('/project-settings', (req, res) => res.status(405).json({code: 'not-allowed'}));

// ── quotes ───────────────────────────────────────────────────────────────
// Sellers and warehouse staff see only their own quotes; the CEO sees all.
// Totals and catalog prices are re-checked so a client cannot tamper with
// them, and so is the final price typed by a seller: never below the CEO's
// maximum discount (the CEO has no limit). Mirror of price-adjustment.ts.
const PAYMENT_METHODS = ['CASH', 'YAPE', 'PLIN', 'CARD'];
const SALE_UNITS = {GLASS_SHEET: 'SHEET', ALUMINUM_SERIES: 'BAR', ALUMINUM_TRADITIONAL: 'BAR', ACCESSORY: 'UNIT', OTHER: 'SHEET'};
const quotes = () => db.get('quotes');
const canSee = (user, quote) => user.role === 'CEO' || quote.seller.id === user.id;

function allowedPrice(catalogPrice, finalPrice, user) {
  if (!(finalPrice > 0)) return false;
  if (user.role === 'CEO' || finalPrice >= catalogPrice) return true;
  return finalPrice >= Math.ceil(catalogPrice * (100 - (maxDiscountPercent() ?? 0)) - 1e-6) / 100;
}

// Three documents: SALE (paid and sold at once, customer optional), PROFORMA
// (every customer field optional, no payment) and CONTRACT (everything required).
const QUOTE_KINDS = ['SALE', 'PROFORMA', 'CONTRACT'];
const NUMBER_PREFIX = {SALE: 'VEN', PROFORMA: 'PRO', CONTRACT: 'CON'};
const kindOf = (quote) => quote.kind ?? 'CONTRACT';

/** A contract needs the full customer, the payment method and the accepted terms. */
function contractProblem({customer, paymentMethod, termsAccepted}) {
  if (!customer?.name?.trim() || !['DNI', 'RUC'].includes(customer?.docType) || !/^\d{8}$|^\d{11}$/.test(customer?.docNumber ?? '')) return 'invalid-customer';
  if (!PAYMENT_METHODS.includes(paymentMethod)) return 'invalid-payment';
  if (termsAccepted !== true) return 'terms-not-accepted';
  return null;
}

function quoteProblem(body, user) {
  const {kind = 'CONTRACT', customer, paymentMethod, priceList, lines = [], products = [], projects = [], extras = [], total, advance} = body ?? {};
  if (!QUOTE_KINDS.includes(kind)) return 'invalid-kind';
  // A project is built to measure: it goes in a proforma or a contract, never in a counter sale.
  if (kind === 'SALE' && projects.length) return 'projects-not-sold';
  if (kind === 'CONTRACT') {
    const problem = contractProblem(body);
    if (problem) return problem;
  } else if (customer?.docNumber && (!['DNI', 'RUC'].includes(customer?.docType) || !/^\d{8}$|^\d{11}$/.test(customer.docNumber))) {
    return 'invalid-customer';
  }
  if (kind === 'SALE' && !PAYMENT_METHODS.includes(paymentMethod)) return 'invalid-payment';
  if (lines.length + products.length + projects.length + extras.length === 0) return 'empty';
  for (const line of lines) {
    const price = db.get('prices').find({glassTypeId: line.glassTypeId, priceListId: priceList?.id}).value();
    const catalogPrice = line.catalogPricePerSqFt ?? line.pricePerSqFt;
    const expected = round2(((line.billedWidthCm * line.billedHeightCm / 900) * line.pricePerSqFt) * line.quantity);
    if (!price || price.pricePerSqFt !== catalogPrice || expected !== round2(line.total)) return 'totals-mismatch';
    if (!allowedPrice(catalogPrice, line.pricePerSqFt, user)) return 'discount-too-high';
  }
  for (const line of products) {
    const product = db.get('products').find({id: line.productId}).value();
    if (!product || product.publicPrice === null || product.publicPrice !== line.catalogUnitPrice) return 'totals-mismatch';
    if (!Number.isInteger(line.quantity) || line.quantity < 1) return 'invalid-quantity';
    if (line.saleUnit !== (product.saleUnit ?? SALE_UNITS[product.category]) || round2(line.unitPrice * line.quantity) !== round2(line.total)) return 'totals-mismatch';
    if (!allowedPrice(line.catalogUnitPrice, line.unitPrice, user)) return 'discount-too-high';
  }
  // The price of a project comes from its recipe and the CEO's surcharges; the real backend must recompute it.
  for (const project of projects) {
    if (!String(project.description ?? '').trim() || !project.sheet || !Array.isArray(project.sheet.cuts)) return 'invalid-project';
    if (!Number.isInteger(project.quantity) || project.quantity < 1 || !isPositiveNumber(project.unitPrice)) return 'invalid-project';
    if (round2(project.unitPrice * project.quantity) !== round2(project.total)) return 'totals-mismatch';
  }
  for (const extra of extras) {
    if (!String(extra.description ?? '').trim() || round2(extra.quantity * extra.unitPrice) !== round2(extra.total)) return 'totals-mismatch';
  }
  const sum = round2([...lines, ...products, ...projects, ...extras].reduce((acc, l) => acc + l.total, 0));
  if (sum !== round2(total)) return 'totals-mismatch';
  if (kind === 'CONTRACT' && !(advance >= 0 && advance <= total)) return 'invalid-advance';
  return null;
}

function quoteFields(body) {
  const {kind = 'CONTRACT', customer, paymentMethod, priceList, currency, lines = [], products = [], projects = [], extras = [], total, subtotal, igv, advance, termsAccepted, notes} = body;
  // A sale is paid in full; a proforma is not paid.
  const paid = kind === 'SALE' ? round2(total) : kind === 'PROFORMA' ? 0 : round2(advance);
  return {kind, customer: customer ?? {}, paymentMethod: kind === 'PROFORMA' ? null : paymentMethod, priceList, currency: currency ?? 'PEN',
    lines, products, projects, extras, total: round2(total), subtotal: round2(subtotal), igv: round2(igv), advance: paid,
    balance: round2(total - paid), termsAccepted: kind === 'CONTRACT' ? termsAccepted : false, ...(notes ? {notes} : {})};
}

/** Next number of a kind: VEN-000001, PRO-000001, CON-000001. */
function nextNumber(kind) {
  const prefix = NUMBER_PREFIX[kind];
  const last = quotes().value().filter(q => q.number.startsWith(`${prefix}-`)).reduce((max, q) => Math.max(max, Number(q.number.slice(4)) || 0), 0);
  return `${prefix}-${String(last + 1).padStart(6, '0')}`;
}

function newQuote(fields, user, extra = {}) {
  const id = quotes().value().reduce((max, q) => Math.max(max, q.id), 0) + 1;
  const now = new Date().toISOString();
  return {
    id, number: nextNumber(fields.kind), createdAt: now, updatedAt: now, seller: actor(user), ...fields,
    status: 'OPEN', sale: null, cancelledSales: [], payments: [], ...extra,
  };
}

server.get('/quotes', (req, res) => {
  res.json(quotes().filter(q => canSee(req.currentUser, q)).value());
});

server.get('/quotes/:id', (req, res) => {
  const quote = quotes().find({id: Number(req.params.id)}).value();
  if (!quote || !canSee(req.currentUser, quote)) return res.status(404).json({code: 'not-found'});
  res.json(quote);
});

server.post('/quotes', (req, res) => {
  // A sale is created with its stock movement (POST /quotes/sales), never alone.
  if (req.body?.kind === 'SALE') return res.status(400).json({code: 'invalid-kind'});
  const problem = quoteProblem(req.body, req.currentUser);
  if (problem) return res.status(problem === 'totals-mismatch' ? 422 : 400).json({code: problem});
  const quote = newQuote(quoteFields(req.body), req.currentUser);
  quotes().push(quote).write();
  res.status(201).json(quote);
});

server.put('/quotes/:id', (req, res) => {
  const existing = quotes().find({id: Number(req.params.id)}).value();
  if (!existing || !canSee(req.currentUser, existing)) return res.status(404).json({code: 'not-found'});
  if (existing.status === 'SOLD') return res.status(409).json({code: 'sold'});
  if (existing.status !== 'OPEN' || kindOf(existing) === 'SALE') return res.status(409).json({code: 'converted'});
  if ((req.body?.kind ?? 'CONTRACT') !== kindOf(existing)) return res.status(400).json({code: 'invalid-kind'});
  // What was charged must not change under the customer's payments.
  if (activePayments(existing).length) return res.status(409).json({code: 'has-payments'});
  const problem = quoteProblem(req.body, req.currentUser);
  if (problem) return res.status(problem === 'totals-mismatch' ? 422 : 400).json({code: problem});
  const updated = {...existing, ...quoteFields(req.body), updatedAt: new Date().toISOString()};
  quotes().find({id: existing.id}).assign(updated).write();
  res.json(updated);
});

// ── sales ────────────────────────────────────────────────────────────────
// Marking a quote as sold takes the units of every product line out of one
// site (glass and extras never touch the stock). Everything is checked
// first and applied together, so the stock never goes negative and a failed
// sale changes nothing. Only the CEO annuls a sale, with a reason: the units
// go back to the site and the quote is open again. Mirror of sale-plan.ts.
const MAX_CANCEL_REASON = 200;
const sameText = (a, b) => trimmed(a).toLowerCase() === trimmed(b).toLowerCase();

function moveStock(itemId, siteId, delta, kind, reason, quoteId, user, at) {
  const level = findLevel(itemId, siteId);
  const saved = {...level, quantity: (level?.quantity ?? 0) + delta};
  db.get('stock-levels').find({id: level.id}).assign(saved).write();
  db.get('stock-movements').push({
    id: nextId('stock-movements'), itemId, siteId, kind, delta, quantityAfter: saved.quantity, reason, quoteId, at, by: actor(user),
  }).write();
  return saved;
}

/**
 * Checks a sale of `products` from a site (every line once, an item of that product
 * in that colour, enough stock) and returns {site, byIndex, needed} or {error}.
 */
function salePlan(products, siteId, lines) {
  const site = db.get('sites').find({id: siteId}).value();
  if (!site || !Array.isArray(lines) || lines.length !== products.length) return {error: [400, 'invalid-sale']};
  const byIndex = new Map(lines.map(l => [l.productIndex, l.itemId]));
  const needed = new Map();
  for (const [index, product] of products.entries()) {
    const item = db.get('inventory-items').find({id: byIndex.get(index)}).value();
    const catalogProduct = db.get('products').find({id: product.productId}).value();
    if (!item || !isStockItemOf(item, catalogProduct, product.color)) return {error: [400, 'invalid-sale']};
    needed.set(item.id, (needed.get(item.id) ?? 0) + product.quantity);
  }
  for (const [itemId, quantity] of needed) {
    const level = findLevel(itemId, siteId);
    if (level?.quantity === null || level?.quantity === undefined || level.quantity < quantity) return {error: [409, 'stock-problem']};
  }
  return {site, byIndex, needed};
}

// A direct sale (venta): saved, paid in full and its products taken out of the site, all together.
server.post('/quotes/sales', (req, res) => {
  const {snapshot, siteId, lines} = req.body ?? {};
  const body = {...snapshot, kind: 'SALE'};
  const problem = quoteProblem(body, req.currentUser);
  if (problem) return res.status(problem === 'totals-mismatch' ? 422 : 400).json({code: problem});
  const plan = salePlan(body.products ?? [], siteId, lines);
  if (plan.error) return res.status(plan.error[0]).json({code: plan.error[1]});
  const quote = newQuote(quoteFields(body), req.currentUser);
  const levels = [...plan.needed].map(([itemId, quantity]) =>
    moveStock(itemId, siteId, -quantity, 'SALE', `Venta ${quote.number}`, quote.id, req.currentUser, quote.createdAt));
  const sold = {...quote, status: 'SOLD', sale: {
    siteId, siteName: plan.site.name, at: quote.createdAt, by: actor(req.currentUser),
    lines: (body.products ?? []).map((p, productIndex) => ({productIndex, itemId: plan.byIndex.get(productIndex), quantity: p.quantity})),
  }};
  quotes().push(sold).write();
  res.status(201).json({quote: sold, levels});
});

// A proforma becomes a contract: same lines and prices (what the customer was told), plus the contract data.
server.post('/quotes/:id/convert', (req, res) => {
  const proforma = quotes().find({id: Number(req.params.id)}).value();
  if (!proforma || kindOf(proforma) !== 'PROFORMA') return res.status(404).json({code: 'not-found'});
  if (proforma.status !== 'OPEN') return res.status(409).json({code: 'converted'});
  const details = req.body ?? {};
  const problem = contractProblem(details);
  if (problem) return res.status(400).json({code: problem});
  if (!(details.advance >= 0 && details.advance <= proforma.total)) return res.status(400).json({code: 'invalid-advance'});
  const fields = quoteFields({...proforma, kind: 'CONTRACT', customer: details.customer, paymentMethod: details.paymentMethod,
    advance: details.advance, termsAccepted: true, notes: details.notes});
  const contract = newQuote(fields, req.currentUser, {fromProforma: {id: proforma.id, number: proforma.number}});
  const converted = {...proforma, status: 'CONVERTED', convertedTo: {id: contract.id, number: contract.number}, updatedAt: contract.createdAt};
  quotes().push(contract).write();
  quotes().find({id: proforma.id}).assign(converted).write();
  res.status(201).json({contract, proforma: converted});
});

server.post('/quotes/:id/sale', (req, res) => {
  const quote = quotes().find({id: Number(req.params.id)}).value();
  if (!quote || !canSee(req.currentUser, quote)) return res.status(404).json({code: 'not-found'});
  if (quote.status === 'SOLD') return res.status(409).json({code: 'sold'});
  if (kindOf(quote) !== 'CONTRACT' || quote.status !== 'OPEN') return res.status(409).json({code: 'converted'});
  const {siteId, lines} = req.body ?? {};
  const site = db.get('sites').find({id: siteId}).value();
  const products = quote.products ?? [];
  if (!site || !Array.isArray(lines) || lines.length !== products.length) return res.status(400).json({code: 'invalid-sale'});
  // Every product line, once, with an item of that product in that colour (a glass sheet: of that glass and size).
  const byIndex = new Map(lines.map(l => [l.productIndex, l.itemId]));
  const needed = new Map();
  for (const [index, product] of products.entries()) {
    const item = db.get('inventory-items').find({id: byIndex.get(index)}).value();
    const catalogProduct = db.get('products').find({id: product.productId}).value();
    if (!item || !isStockItemOf(item, catalogProduct, product.color)) return res.status(400).json({code: 'invalid-sale'});
    needed.set(item.id, (needed.get(item.id) ?? 0) + product.quantity);
  }
  for (const [itemId, quantity] of needed) {
    const level = findLevel(itemId, siteId);
    if (level?.quantity === null || level?.quantity === undefined || level.quantity < quantity) return res.status(409).json({code: 'stock-problem'});
  }
  const at = new Date().toISOString();
  const levels = [...needed].map(([itemId, quantity]) =>
    moveStock(itemId, siteId, -quantity, 'SALE', `Venta ${quote.number}`, quote.id, req.currentUser, at));
  const sale = {
    siteId, siteName: site.name, at, by: actor(req.currentUser),
    lines: products.map((p, productIndex) => ({productIndex, itemId: byIndex.get(productIndex), quantity: p.quantity})),
  };
  const updated = {...quote, status: 'SOLD', sale, cancelledSales: quote.cancelledSales ?? [], updatedAt: at};
  quotes().find({id: quote.id}).assign(updated).write();
  res.status(201).json({quote: updated, levels});
});

server.post('/quotes/:id/sale/cancel', (req, res) => {
  if (req.currentUser.role !== 'CEO') return res.status(403).json({code: 'forbidden'});
  const quote = quotes().find({id: Number(req.params.id)}).value();
  if (!quote) return res.status(404).json({code: 'not-found'});
  if (quote.status !== 'SOLD' || !quote.sale) return res.status(409).json({code: 'not-sold'});
  const reason = trimmed(req.body?.reason).slice(0, MAX_CANCEL_REASON);
  if (!reason) return res.status(400).json({code: 'missing-reason'});
  const at = new Date().toISOString();
  const returned = new Map();
  for (const line of quote.sale.lines) returned.set(line.itemId, (returned.get(line.itemId) ?? 0) + line.quantity);
  const levels = [...returned].map(([itemId, quantity]) =>
    moveStock(itemId, quote.sale.siteId, quantity, 'SALE_CANCEL', `Anulación de venta ${quote.number}: ${reason}`, quote.id, req.currentUser, at));
  const cancelled = {...quote.sale, cancelledAt: at, cancelledBy: actor(req.currentUser), reason};
  // An annulled sale (venta) ends there; a contract is open again.
  const updated = {...quote, status: kindOf(quote) === 'SALE' ? 'ANNULLED' : 'OPEN', sale: null, cancelledSales: [...(quote.cancelledSales ?? []), cancelled], updatedAt: at};
  quotes().find({id: quote.id}).assign(updated).write();
  res.json({quote: updated, levels});
});

// ── payments (abonos) ────────────────────────────────────────────────────
// After the advance, the customer pays the balance in parts. The contract's
// author or the CEO records a payment (each seller answers for their own
// contracts), never more than the balance. Payments are never deleted: only the CEO annuls one, with
// a reason, and the balance goes up again. balance = total − advance − payments.
const MAX_PAYMENT_NOTE = 120;
const activePayments = (quote) => (quote.payments ?? []).filter(p => !p.cancelled);
const paidOf = (quote) => round2(quote.advance + activePayments(quote).reduce((sum, p) => sum + p.amount, 0));

server.post('/quotes/:id/payments', (req, res) => {
  const quote = quotes().find({id: Number(req.params.id)}).value();
  if (!quote || !canSee(req.currentUser, quote)) return res.status(404).json({code: 'not-found'});
  if (kindOf(quote) !== 'CONTRACT') return res.status(409).json({code: 'not-a-contract'});
  const amount = round2(req.body?.amount);
  const method = req.body?.method;
  const note = trimmed(req.body?.note).slice(0, MAX_PAYMENT_NOTE);
  if (!isPositiveNumber(amount)) return res.status(400).json({code: 'invalid-amount'});
  if (!PAYMENT_METHODS.includes(method)) return res.status(400).json({code: 'invalid-payment'});
  if (amount > round2(quote.total - paidOf(quote))) return res.status(409).json({code: 'over-balance'});
  const payments = quote.payments ?? [];
  const at = new Date().toISOString();
  const payment = {id: payments.reduce((max, p) => Math.max(max, p.id), 0) + 1, amount, method, at, by: actor(req.currentUser), ...(note ? {note} : {})};
  const next = {...quote, payments: [...payments, payment]};
  const updated = {...next, balance: round2(quote.total - paidOf(next)), updatedAt: at};
  quotes().find({id: quote.id}).assign(updated).write();
  res.status(201).json(updated);
});

server.post('/quotes/:id/payments/:paymentId/cancel', (req, res) => {
  if (req.currentUser.role !== 'CEO') return res.status(403).json({code: 'forbidden'});
  const quote = quotes().find({id: Number(req.params.id)}).value();
  const payment = (quote?.payments ?? []).find(p => p.id === Number(req.params.paymentId));
  if (!quote || !payment) return res.status(404).json({code: 'not-found'});
  if (payment.cancelled) return res.status(409).json({code: 'already-cancelled'});
  const reason = trimmed(req.body?.reason).slice(0, MAX_CANCEL_REASON);
  if (!reason) return res.status(400).json({code: 'missing-reason'});
  const at = new Date().toISOString();
  const next = {...quote, payments: quote.payments.map(p => p === payment ? {...p, cancelled: {at, by: actor(req.currentUser), reason}} : p)};
  const updated = {...next, balance: round2(quote.total - paidOf(next)), updatedAt: at};
  quotes().find({id: quote.id}).assign(updated).write();
  res.json(updated);
});

server.all(['/quotes/:id/payments', '/quotes/:id/payments/:paymentId/cancel', '/quotes/:id/convert'], (req, res) => res.status(405).json({code: 'not-allowed'}));
server.all(['/quotes/:id/sale', '/quotes/:id/sale/cancel'], (req, res) => res.status(405).json({code: 'not-allowed'}));
server.all(['/quotes', '/quotes/:id'], (req, res) => res.status(405).json({code: 'not-allowed'}));

// ── agenda: technicians and visits ───────────────────────────────────────
// Technicians do not sign in; the CEO keeps the list. Everyone sees every
// visit, only its author or the CEO may change it, every change is recorded
// and visits are cancelled, never deleted.
const VISIT_TYPES = ['MEASUREMENT', 'INSTALLATION', 'REPAIR', 'OTHER'];
const VISIT_STATUSES = ['SCHEDULED', 'DONE', 'CANCELLED'];
const visits = () => db.get('visits');
const actor = (user) => ({id: user.id, fullName: user.fullName});

server.all('/technicians/:id', (req, res, next) =>
  req.method === 'DELETE' ? res.status(405).json({code: 'deactivate-instead'}) : next());

function visitProblem(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date ?? '') || !/^\d{2}:\d{2}$/.test(v.time ?? '')) return 'invalid-date';
  if (!VISIT_TYPES.includes(v.type)) return 'invalid-type';
  if (!String(v.title ?? '').trim() || !String(v.address ?? '').trim()) return 'missing-fields';
  if (!String(v.customer?.name ?? '').trim() || !String(v.customer?.phone ?? '').trim()) return 'missing-customer';
  if (v.status !== undefined && !VISIT_STATUSES.includes(v.status)) return 'invalid-status';
  return null;
}

function visitFields(body) {
  const out = {};
  for (const key of ['date', 'time', 'technicianId', 'type', 'title', 'address', 'reference', 'specs', 'quoteId', 'status']) {
    if (key in (body ?? {})) out[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
  }
  if (body?.customer) out.customer = {name: String(body.customer.name ?? '').trim(), phone: String(body.customer.phone ?? '').trim()};
  return out;
}

server.get('/visits', (req, res) => {
  const {from, to} = req.query;
  res.json(visits().filter(v => (!from || v.date >= from) && (!to || v.date <= to)).sortBy(['date', 'time']).value());
});

server.post('/visits', (req, res) => {
  const fields = visitFields(req.body);
  const technician = db.get('technicians').find({id: fields.technicianId}).value();
  if (!technician?.active) return res.status(400).json({code: 'invalid-technician'});
  const problem = visitProblem(fields);
  if (problem) return res.status(400).json({code: problem});
  for (const key of ['reference', 'specs']) if (!fields[key]) delete fields[key];
  const id = visits().value().reduce((max, v) => Math.max(max, v.id), 0) + 1;
  const now = new Date().toISOString();
  const visit = {id, ...fields, status: 'SCHEDULED', createdBy: actor(req.currentUser), createdAt: now,
    changes: [{at: now, by: actor(req.currentUser), fields: ['created']}]};
  visits().push(visit).write();
  res.status(201).json(visit);
});

server.all('/visits/:id', (req, res, next) => {
  if (req.method === 'DELETE') return res.status(405).json({code: 'cancel-instead'});
  if (!['PUT', 'PATCH'].includes(req.method)) return next();
  const existing = visits().find({id: Number(req.params.id)}).value();
  if (!existing) return res.status(404).json({code: 'not-found'});
  if (existing.createdBy.id !== req.currentUser.id && req.currentUser.role !== 'CEO') {
    return res.status(403).json({code: 'not-your-visit'});
  }
  const changes = visitFields(req.body);
  if ('technicianId' in changes && changes.technicianId !== existing.technicianId) {
    const technician = db.get('technicians').find({id: changes.technicianId}).value();
    if (!technician?.active) return res.status(400).json({code: 'invalid-technician'});
  }
  const updated = {...existing, ...changes};
  for (const key of ['reference', 'specs']) if (!updated[key]) delete updated[key];
  const problem = visitProblem(updated);
  if (problem) return res.status(400).json({code: problem});
  const changedFields = Object.keys(changes).filter(k => JSON.stringify(existing[k] ?? '') !== JSON.stringify(updated[k] ?? ''));
  if (changedFields.length === 0) return res.json(existing);
  updated.changes = [...existing.changes, {at: new Date().toISOString(), by: actor(req.currentUser), fields: changedFields}];
  // Replace the whole object so cleared optional fields really disappear.
  db.set('visits', visits().map(v => v.id === existing.id ? updated : v).value()).write();
  res.json(updated);
});

// ── DNI / RUC lookup ─────────────────────────────────────────────────────
// The real backend will query RENIEC/SUNAT. Here: a fictional directory plus
// customers from previous quotes (so a manually entered customer is found next time).
server.get('/document-lookup/:type/:number', (req, res) => {
  const {type, number} = req.params;
  const fromDirectory = db.get('document-directory').find({docType: type, docNumber: number}).value();
  const fromQuotes = quotes().map('customer').filter({docType: type, docNumber: number}).last().value();
  if (!fromQuotes && !fromDirectory) return res.status(404).json({code: 'not-found'});
  // Latest data from quotes wins, but empty fields never erase what the directory knows.
  const filled = Object.fromEntries(Object.entries(fromQuotes ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  const found = {...fromDirectory, ...filled};
  res.json({docType: type, docNumber: number, name: found.name, address: found.address ?? null, phone: found.phone ?? null});
});

// Never send password hashes back
router.render = (req, res) => res.jsonp(stripSecrets(res.locals.data));
server.use(router);

server.listen(PORT, () => {
  console.log(`Mock API with authentication on http://localhost:${PORT}/api/v1`);
});
