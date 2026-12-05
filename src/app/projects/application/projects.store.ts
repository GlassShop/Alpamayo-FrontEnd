import {computed, inject, Injectable, signal} from '@angular/core';
import {forkJoin} from 'rxjs';
import {ProjectsApi} from '../infrastructure/projects-api';
import {Leaf, Recipe, RecipeKind} from '../domain/model/recipe.entity';
import {DEFAULT_PROJECT_SETTINGS, PROJECT_PERCENTS, ProjectSettings} from '../domain/model/project-settings.entity';
import {calculateProject, ProjectOutcome} from '../domain/services/project-calculator';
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
}

/** Mirrors ("Espejo simple", "Espejo doble"...) are sold cut, never fitted in a window or a mampara. */
const isMirror = (glass: GlassType) => /^espejo\b/i.test(glass.name.trim());

const EMPTY_DRAFT: ProjectDraft = {recipeId: null, widthMm: null, heightMm: null, leaves: ['C', 'C'], units: 1, glassTypeId: null, extraSiliconeTubes: 0};

/** All sliding leaves: what a new window starts with. */
const sliding = (count: number): Leaf[] => Array.from({length: count}, () => 'C');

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
  private readonly loadingSignal = signal(false);
  private readonly loadedSignal = signal(false);
  private readonly savingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly recipes = this.recipesSignal.asReadonly();
  readonly settings = this.settingsSignal.asReadonly();
  readonly draft = this.draftSignal.asReadonly();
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

  /** Cuts, materials and price; null until a recipe and both measures are typed. */
  readonly outcome = computed<ProjectOutcome | null>(() => {
    const recipe = this.recipe();
    const draft = this.draftSignal();
    if (!recipe || draft.widthMm === null || draft.heightMm === null) return null;
    const glass = this.catalog.glassTypes().find(g => g.id === draft.glassTypeId);
    const listId = this.publicPriceListId();
    return calculateProject(recipe, {
      widthMm: draft.widthMm, heightMm: draft.heightMm, leaves: draft.leaves, units: draft.units, extraSiliconeTubes: draft.extraSiliconeTubes,
      glass: glass ? {glassTypeId: glass.id, thicknessMm: glass.thicknessMm, pricePerSqFt: listId === null ? null : this.catalog.priceFor(glass.id, listId)} : null,
    }, id => this.products.product(id), this.settingsSignal());
  });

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

  /** Changes the number of leaves; the leaves kept stay as they were, new ones start sliding. */
  setLeafCount(count: number): void {
    if (!this.recipe()?.leafCounts.includes(count)) return;
    this.draftSignal.update(d => ({...d, leaves: Array.from({length: count}, (_, i) => d.leaves[i] ?? 'C')}));
  }

  /** Turns a leaf from sliding to fixed, or back. */
  toggleLeaf(index: number): void {
    this.draftSignal.update(d => ({...d, leaves: d.leaves.map((leaf, i) => i === index ? (leaf === 'C' ? 'F' : 'C') : leaf)}));
  }

  /** Changes what the seller typed; another model drops a glass or a number of leaves the new one does not take. */
  update(changes: Partial<ProjectDraft>): void {
    this.draftSignal.update(d => ({...d, ...changes}));
    if (changes.recipeId === undefined) return;
    const glassId = this.draftSignal().glassTypeId;
    if (glassId !== null && !this.glassOptions().some(g => g.id === glassId)) this.draftSignal.update(d => ({...d, glassTypeId: null}));
    const counts = this.recipe()?.leafCounts ?? [];
    if (counts.length && !counts.includes(this.draftSignal().leaves.length)) this.draftSignal.update(d => ({...d, leaves: sliding(counts[0])}));
  }

  /** Starts a new project with the same model. */
  reset(): void {
    this.draftSignal.update(d => ({...EMPTY_DRAFT, recipeId: d.recipeId}));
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
