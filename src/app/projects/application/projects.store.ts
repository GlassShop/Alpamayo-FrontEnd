import {computed, inject, Injectable, signal} from '@angular/core';
import {forkJoin} from 'rxjs';
import {ProjectsApi} from '../infrastructure/projects-api';
import {Leaf, OPENING_LEAF, Recipe, RecipeKind} from '../domain/model/recipe.entity';
import {DEFAULT_PROJECT_SETTINGS, PROJECT_PERCENTS, ProjectSettings} from '../domain/model/project-settings.entity';
import {billedMm, calculateProject, ProjectOutcome} from '../domain/services/project-calculator';
import {ProductsStore} from '../../catalog/application/products.store';
import {CatalogStore} from '../../catalog/application/catalog.store';
import {GlassType} from '../../catalog/domain/model/glass-type.entity';

/** What the seller types for a project. Measures in mm; null until typed. */
export interface ProjectDraft {
  recipeId: number | null;
  widthMm: number | null;
  heightMm: number | null;
  /** From left to right, seen from inside: fixed (F) or sliding (C). */
  leaves: Leaf[];
  units: number;
  glassTypeId: number | null;
  /** Tubes for gaps between the window and the wall; 0 when none is needed. */
  extraSiliconeTubes: number;
  /** The lock chosen for each sliding leaf (a mampara); null when none. */
  closureProductId: number | null;
  /** The width given to a fixed leaf of a door, by leaf; null (or missing) for the ones that share what is left. */
  leafWidthsMm: (number | null)[];
  /** Columns of a wall of cells (the leaves go row by row); 1 for any other model. */
  columns: number;
}

/** How the seller types the measures: mostly in cm, sometimes in mm. They are kept in mm. */
export type MeasureUnit = 'cm' | 'mm';

/** A measure kept in mm, in the unit the seller types: 1505 mm → 150.5 cm. */
export function measureIn(mm: number, unit: MeasureUnit): number {
  return unit === 'cm' ? Math.round(mm * 100) / 1000 : mm;
}

/** Mirrors ("Espejo simple", "Espejo doble"...) are sold cut, never fitted in a window or a mampara. */
const isMirror = (glass: GlassType) => /^espejo\b/i.test(glass.name.trim());

const EMPTY_DRAFT: ProjectDraft = {recipeId: null, widthMm: null, heightMm: null, leaves: ['F', 'F'], units: 1, glassTypeId: null, extraSiliconeTubes: 0, closureProductId: null, leafWidthsMm: [], columns: 1};

/** All fixed leaves: what a new window starts with; the seller then marks the ones that slide. */
const fixed = (count: number): Leaf[] => Array.from({length: count}, () => 'F');

/** The leaves a model starts with: all fixed (the seller marks the ones that slide or project), all swinging ("B") in a door. */
function startLeaves(recipe: Recipe, count = recipe.leafCounts[0]): Leaf[] {
  return recipe.opens === 'SWING' ? Array.from({length: count}, (_, i) => i === 0 ? 'B' : 'F') : fixed(count);
}

/** A wall of cells starts as 2 columns × 2 rows, all fixed. */
const START_GRID = {columns: 2, rows: 2};

/** A door of one leaf only has that swinging leaf; a door of several lets the seller mark which ones swing, the rest are fixed. */
const swingsAlone = (recipe: Recipe) => recipe.opens === 'SWING' && recipe.leafCounts.length === 1;

/** Whether the leaves fit the model: a number it is made with, and the kind of leaf it opens with. */
function fits(recipe: Recipe, leaves: readonly Leaf[], columns = 1): boolean {
  if (recipe.grid) {
    const rows = leaves.length / columns;
    return Number.isInteger(rows) && columns >= 1 && rows >= 1 && columns <= recipe.grid.maxColumns && rows <= recipe.grid.maxRows
      && leaves.every(l => l === 'F' || l === OPENING_LEAF[recipe.opens]);
  }
  const moving = OPENING_LEAF[recipe.opens];
  // A door of one leaf, even among models of several, is always its swinging leaf.
  const allowed = swingsAlone(recipe) || (recipe.opens === 'SWING' && leaves.length === 1) ? leaves.every(l => l === 'B')
    : leaves.every(l => l === moving || l === 'F') && (recipe.opens !== 'SWING' || leaves.includes('B'));
  return recipe.leafCounts.includes(leaves.length) && allowed;
}

/**
 * Quotes a project (a window of a series) from its recipe: the seller types
 * the measures, the windows, the glass and the extra silicone; the store
 * gives the cuts, the materials and the price with the CEO's surcharges.
 *
 * @remarks
 * Prices are always the public ones of the catalog: products at their public
 * price, glass at the public price list ("Pública", or the first list). Error
 * values are translation keys.
 */
@Injectable({providedIn: 'root'})
export class ProjectsStore {
  private readonly api = inject(ProjectsApi);
  private readonly products = inject(ProductsStore);
  private readonly catalog = inject(CatalogStore);

  private readonly recipesSignal = signal<Recipe[]>([]);
  private readonly settingsSignal = signal<ProjectSettings>({...DEFAULT_PROJECT_SETTINGS});
  private readonly draftSignal = signal<ProjectDraft>({...EMPTY_DRAFT});
  private readonly measureUnitSignal = signal<MeasureUnit>('cm');
  private readonly editingSignal = signal<number | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly loadedSignal = signal(false);
  private readonly savingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly recipes = this.recipesSignal.asReadonly();
  readonly settings = this.settingsSignal.asReadonly();
  readonly draft = this.draftSignal.asReadonly();
  /** The unit the measures are typed in; cm unless the seller switches to mm. */
  readonly measureUnit = this.measureUnitSignal.asReadonly();
  /** Id of the listed project being corrected in the form, or null while quoting a new one. */
  readonly editing = this.editingSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly loaded = this.loadedSignal.asReadonly();
  readonly saving = this.savingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly recipe = computed(() => this.recipesSignal().find(r => r.id === this.draftSignal().recipeId) ?? null);

  /** The public price list: the one named "Pública", or the first one. */
  readonly publicPriceListId = computed(() => {
    const lists = this.catalog.priceLists();
    return (lists.find(l => l.name.trim().toLowerCase() === 'pública') ?? lists[0])?.id ?? null;
  });

  /** Glass the recipe's profiles take, by thickness and name; mirrors never go in a project. */
  readonly glassOptions = computed<GlassType[]>(() => {
    const thicknesses = this.recipe()?.glass.thicknessesMm ?? [];
    return this.catalog.glassTypes()
      .filter(g => thicknesses.includes(g.thicknessMm) && !isMirror(g))
      .sort((a, b) => a.thicknessMm - b.thicknessMm || a.name.localeCompare(b.name, 'es') || a.color.localeCompare(b.color, 'es'));
  });

  /** The opening as it is charged: each side rounded up to the next 5 cm. Null until both are typed. */
  readonly billedSize = computed(() => {
    const {widthMm, heightMm} = this.draftSignal();
    return widthMm === null || heightMm === null ? null : {widthMm: billedMm(widthMm), heightMm: billedMm(heightMm)};
  });

  /** Price: the recipe on the opening rounded up to 5 cm; null until a recipe and both measures are typed. */
  readonly outcome = computed<ProjectOutcome | null>(() => {
    const size = this.billedSize();
    return size ? this.calculate(size.widthMm, size.heightMm) : null;
  });

  /** What the workshop builds: cuts and materials of the real measures, for the sheet. */
  readonly sheetOutcome = computed<ProjectOutcome | null>(() => {
    const {widthMm, heightMm} = this.draftSignal();
    return widthMm === null || heightMm === null ? null : this.calculate(widthMm, heightMm);
  });

  private calculate(widthMm: number, heightMm: number): ProjectOutcome | null {
    const recipe = this.recipe();
    if (!recipe) return null;
    const draft = this.draftSignal();
    const glass = this.catalog.glassTypes().find(g => g.id === draft.glassTypeId);
    const listId = this.publicPriceListId();
    return calculateProject(recipe, {
      widthMm, heightMm, leaves: draft.leaves, columns: recipe.grid ? draft.columns : undefined, units: draft.units, extraSiliconeTubes: draft.extraSiliconeTubes, closureProductId: draft.closureProductId, leafWidthsMm: draft.leafWidthsMm,
      glass: glass ? {glassTypeId: glass.id, thicknessMm: glass.thicknessMm, pricePerSqFt: listId === null ? null : this.catalog.priceFor(glass.id, listId)} : null,
    }, id => this.products.product(id), this.settingsSignal());
  }

  load(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.products.ensureLoaded();
    this.catalog.ensureLoaded();
    forkJoin({recipes: this.api.getRecipes(), settings: this.api.getSettings()}).subscribe({
      next: ({recipes, settings}) => {
        this.recipesSignal.set(recipes);
        this.settingsSignal.set(settings);
        this.loadingSignal.set(false);
        this.loadedSignal.set(true);
      },
      error: () => {
        this.errorSignal.set('projects.error.load');
        this.loadingSignal.set(false);
      }
    });
  }

  ensureLoaded(): void {
    if (!this.loadedSignal() && !this.loadingSignal()) this.load();
  }

  /** Recipes of a series, or of one kind in it (ventana, mampara, puerta), by name. */
  recipesOf(seriesId: number, kind?: RecipeKind): Recipe[] {
    return this.recipesSignal().filter(r => r.seriesId === seriesId && (!kind || r.kind === kind))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  /** Opens a series and kind: keeps the chosen model if it belongs there, otherwise takes the first one. */
  choose(seriesId: number, kind: RecipeKind): void {
    const recipes = this.recipesOf(seriesId, kind);
    if (recipes.some(r => r.id === this.draftSignal().recipeId)) return;
    this.update({recipeId: recipes[0]?.id ?? null});
  }

  /** Changes the number of leaves; the leaves kept stay as they were, new ones start fixed. */
  setLeafCount(count: number): void {
    const recipe = this.recipe();
    if (!recipe?.leafCounts.includes(count)) return;
    if (swingsAlone(recipe)) { this.draftSignal.update(d => ({...d, leaves: startLeaves(recipe, count)})); return; }
    this.draftSignal.update(d => ({
      ...d, leafWidthsMm: d.leafWidthsMm.slice(0, count),
      // A door of one leaf is its swinging leaf; the leaves that are kept stay as they were and new ones start fixed.
      leaves: recipe.opens === 'SWING' && count === 1 ? ['B'] : Array.from({length: count}, (_, i) => d.leaves[i] ?? 'F'),
    }));
  }

  /** Turns a leaf from sliding (or projecting) to fixed, or back; a door's leaves always swing. */
  toggleLeaf(index: number): void {
    const recipe = this.recipe();
    if (!recipe || swingsAlone(recipe) || (recipe.opens === 'SWING' && this.draftSignal().leaves.length === 1)) return;
    const moving = OPENING_LEAF[recipe.opens];
    // A leaf that opens takes its share of the width, not a width of its own.
    this.draftSignal.update(d => ({
      ...d, leaves: d.leaves.map((leaf, i) => i === index ? (leaf === moving ? 'F' : moving) : leaf),
      leafWidthsMm: d.leafWidthsMm.map((w, i) => i === index ? null : w),
    }));
  }

  /** Rows of a wall of cells. */
  readonly rows = computed(() => this.draftSignal().leaves.length / this.draftSignal().columns);

  /** Resizes a wall of cells to columns × rows, within the model's limits; the cells that stay keep their kind and the new ones are fixed. */
  setGrid(columns: number, rows: number): void {
    const grid = this.recipe()?.grid;
    if (!grid || !Number.isInteger(columns) || !Number.isInteger(rows)) return;
    const cols = Math.min(Math.max(columns, 1), grid.maxColumns);
    const rws = Math.min(Math.max(rows, 1), grid.maxRows);
    this.draftSignal.update(d => {
      const oldColumns = d.columns;
      const leaves = Array.from({length: cols * rws}, (_, i) => {
        const row = Math.floor(i / cols), col = i % cols;
        return col < oldColumns ? d.leaves[row * oldColumns + col] ?? 'F' : 'F';
      });
      return {...d, columns: cols, leaves, leafWidthsMm: []};
    });
  }

  /** Gives a fixed leaf a width of its own, or null to share what is left with the others. */
  setLeafWidth(index: number, widthMm: number | null): void {
    this.draftSignal.update(d => {
      const widths = Array.from({length: d.leaves.length}, (_, i) => d.leafWidthsMm[i] ?? null);
      widths[index] = widthMm;
      return {...d, leafWidthsMm: widths};
    });
  }

  /** Changes what the seller typed; another model drops a glass or a number of leaves the new one does not take. */
  update(changes: Partial<ProjectDraft>): void {
    const wasGrid = !!this.recipe()?.grid;
    this.draftSignal.update(d => ({...d, ...changes}));
    if (changes.recipeId === undefined) return;
    // A wall of cells starts as a small grid, not as the row of leaves another model had.
    if (this.recipe()?.grid && !wasGrid) this.startGrid();
    const glassId = this.draftSignal().glassTypeId;
    if (glassId !== null && !this.glassOptions().some(g => g.id === glassId)) this.draftSignal.update(d => ({...d, glassTypeId: null}));
    const closure = this.draftSignal().closureProductId;
    if (closure !== null && !this.recipe()?.closures?.includes(closure)) this.draftSignal.update(d => ({...d, closureProductId: null}));
    this.fitLeaves();
  }

  /** Leaves another model cannot take (another number, or sliding leaves in a door) go back to its start. */
  private fitLeaves(): void {
    const recipe = this.recipe();
    if (!recipe || fits(recipe, this.draftSignal().leaves, this.draftSignal().columns)) return;
    if (recipe.grid) this.startGrid();
    else this.draftSignal.update(d => ({...d, columns: 1, leaves: startLeaves(recipe), leafWidthsMm: []}));
  }

  /** The grid a wall of cells starts with: all cells fixed. */
  private startGrid(): void {
    this.draftSignal.update(d => ({...d, columns: START_GRID.columns, leaves: fixed(START_GRID.columns * START_GRID.rows), leafWidthsMm: []}));
  }

  /** Types the measures in cm or in mm; what was typed keeps its size. */
  setMeasureUnit(unit: MeasureUnit): void { this.measureUnitSignal.set(unit); }

  /** Starts a new project with the same model (and stops correcting a listed one). */
  reset(): void {
    this.draftSignal.update(d => ({...EMPTY_DRAFT, recipeId: d.recipeId}));
    this.editingSignal.set(null);
    if (this.recipe()?.grid) this.startGrid();
    this.fitLeaves();
  }

  /** Puts a listed project back in the form to correct it. */
  startEditing(listId: number, draft: ProjectDraft): void {
    this.draftSignal.set({...draft, leaves: [...draft.leaves], leafWidthsMm: [...draft.leafWidthsMm]});
    this.editingSignal.set(listId);
  }

  /** Sets the surcharges and the waste, each from 0 to 100 % (CEO only). */
  setSettings(settings: ProjectSettings): void {
    if (!PROJECT_PERCENTS.every(key => Number.isFinite(settings[key]) && settings[key] >= 0 && settings[key] <= 100)) {
      this.errorSignal.set('projects.error.invalid-percent');
      return;
    }
    this.savingSignal.set(true);
    this.errorSignal.set(null);
    this.api.setSettings(settings).subscribe({
      next: saved => { this.settingsSignal.set(saved); this.savingSignal.set(false); },
      error: () => { this.errorSignal.set('projects.error.save'); this.savingSignal.set(false); }
    });
  }

  clearError(): void { this.errorSignal.set(null); }
}
