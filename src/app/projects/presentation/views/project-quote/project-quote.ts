import {Component, computed, effect, inject, OnInit, signal, untracked} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {map} from 'rxjs';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe, TranslateService} from '@ngx-translate/core';
import {measureIn, MeasureUnit, ProjectsStore} from '../../../application/projects.store';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {CatalogStore} from '../../../../catalog/application/catalog.store';
import {QuotingStore} from '../../../../quoting/application/quoting.store';
import {CURRENT_QUOTE_PATH} from '../../../../quoting/presentation/quote-cart.adapter';
import {QuoteProject} from '../../../../quoting/domain/model/quote-project.entity';
import {toQuoteProject} from '../../project-line';
import {IamStore} from '../../../../iam/application/iam.store';
import {glassTypeLabel, GlassType} from '../../../../catalog/domain/model/glass-type.entity';
import {kindFromSlug, Leaf, leavesLabel, RECIPE_KIND_SLUG, RecipeKind} from '../../../domain/model/recipe.entity';
import {PROJECTS_PATH} from '../../projects-paths';
import {ProjectSurcharges} from '../../components/project-surcharges/project-surcharges';
import {ProjectList} from '../../components/project-list/project-list';
import {ProjectSummary} from '../../components/project-summary/project-summary';

/**
 * Project quoter (/proyectos/:seriesId/:kind, once the series and what to
 * build are chosen): the seller types the leaves, the opening (width B and
 * height A, in cm or in mm; kept in mm), the quantity, the glass and, only when the wall has gaps,
 * the tubes of silicone, and gets the price. Only the CEO sees the surcharges.
 * "Agregar a la lista" lists it with its sheet (cut list and materials), as
 * the glass quoter does with its pieces; once every project of the client is
 * listed, they all go to the quote together. The sheets are seen in Fichas
 * once the quote is saved as a contract.
 */
@Component({
  selector: 'app-project-quote',
  imports: [DecimalPipe, RouterLink, MatIconModule, TranslatePipe, ProjectSurcharges, ProjectList, ProjectSummary],
  templateUrl: './project-quote.html',
  styleUrl: './project-quote.css'
})
export class ProjectQuote implements OnInit {
  readonly store = inject(ProjectsStore);
  private readonly products = inject(ProductsStore);
  private readonly catalog = inject(CatalogStore);
  private readonly quoting = inject(QuotingStore);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  readonly currentQuotePath = CURRENT_QUOTE_PATH;
  /** Projects of the client listed so far, not yet in the quote. */
  readonly list = this.quoting.projectList;
  readonly listTotal = this.quoting.projectListTotal;
  /** How many projects just went to the quote, to confirm it. */
  readonly movedToQuote = signal<number | null>(null);
  /** The listed project being corrected, while it is still in the list. */
  readonly editing = computed(() => {
    const id = this.store.editing();
    return id === null ? null : this.list().find(p => p.id === id) ?? null;
  });
  /** The CEO sees and sets the surcharges and the price of each material; sellers only quote. */
  readonly isCeo = inject(IamStore).can('prices.manage');
  readonly projectsPath = PROJECTS_PATH;

  private readonly params = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => ({
    seriesId: Number(p.get('seriesId')), kind: kindFromSlug(p.get('kind')),
  }))), {initialValue: {seriesId: NaN, kind: null}});
  readonly seriesId = computed(() => this.params().seriesId);
  readonly kind = computed(() => this.params().kind);
  readonly seriesName = computed(() => this.products.seriesName(this.seriesId()));

  /** Silicone for gaps in the wall: only when the seller ticks it. */
  readonly withSilicone = signal(this.store.draft().extraSiliconeTubes > 0);

  /** The price, once both the charged and the real measures work for the recipe. */
  readonly result = computed(() => this.store.sheetOutcome()?.result ? this.store.outcome()?.result ?? null : null);
  readonly problem = computed(() => this.store.outcome()?.problem ?? this.store.sheetOutcome()?.problem ?? null);
  readonly glass = computed(() => this.catalog.glassTypes().find(g => g.id === this.store.draft().glassTypeId) ?? null);

  /** Models of this series and kind, e.g. "Ventana corrediza 2 hojas". */
  readonly models = computed(() => {
    const kind = this.kind();
    return kind ? this.store.recipesOf(this.seriesId(), kind) : [];
  });

  constructor() {
    // Once the recipes arrive, open the model of this series and kind.
    effect(() => {
      const kind = this.kind();
      if (this.store.loaded() && kind) untracked(() => this.store.choose(this.seriesId(), kind));
    });
  }

  /** Fewest and most leaves the model can have. */
  readonly minLeaves = computed(() => Math.min(...(this.store.recipe()?.leafCounts ?? [2])));
  readonly maxLeaves = computed(() => Math.max(...(this.store.recipe()?.leafCounts ?? [2])));

  /** "F/C/C/F". */
  readonly leavesText = computed(() => leavesLabel(this.store.draft().leaves));

  ngOnInit(): void { this.store.ensureLoaded(); }

  glassOptionLabel(glass: GlassType): string { return glassTypeLabel(glass); }

  onModel(event: Event): void { this.store.update({recipeId: Number((event.target as HTMLSelectElement).value)}); }
  onGlass(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.update({glassTypeId: value === '' ? null : Number(value)});
  }

  readonly units: readonly MeasureUnit[] = ['cm', 'mm'];

  /** A measure kept in mm, as the seller types it in the chosen unit. */
  shown(mm: number | null): number | '' { return mm === null ? '' : measureIn(mm, this.store.measureUnit()); }

  /** Width, height, windows or tubes typed by the seller; an empty field leaves the measure unset. */
  onNumber(field: 'widthMm' | 'heightMm' | 'units' | 'extraSiliconeTubes', event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value === '' || Number.isNaN(input.valueAsNumber) ? null : input.valueAsNumber;
    if (field === 'widthMm' || field === 'heightMm') {
      // 150.5 cm → 1505 mm.
      const mm = value !== null && this.store.measureUnit() === 'cm' ? Math.round(value * 100) / 10 : value;
      this.store.update({[field]: mm});
    }
    else this.store.update({[field]: value ?? (field === 'units' ? 1 : 0)});
  }

  /** Number of leaves typed by the seller; outside the model's range it goes back to the current one. */
  onLeafCount(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.store.setLeafCount(input.valueAsNumber);
    input.value = String(this.store.draft().leaves.length);
  }

  /** The locks the model offers, to pick one for each sliding leaf. */
  readonly closureOptions = computed(() => (this.store.recipe()?.closures ?? [])
    .map(id => ({id, name: this.products.product(id)?.name ?? `#${id}`})));

  onClosure(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.update({closureProductId: value === '' ? null : Number(value)});
  }

  /** The width of a fixed leaf typed in the chosen unit; empty goes back to sharing what is left. */
  onLeafWidth(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value === '' || Number.isNaN(input.valueAsNumber) ? null : input.valueAsNumber;
    this.store.setLeafWidth(index, value !== null && this.store.measureUnit() === 'cm' ? Math.round(value * 100) / 10 : value);
  }

  /** Columns or rows of a wall of cells typed by the seller; outside the model's limits it goes back to the current one. */
  onGrid(field: 'columns' | 'rows', event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.valueAsNumber;
    this.store.setGrid(field === 'columns' ? value : this.store.draft().columns, field === 'rows' ? value : this.store.rows());
    input.value = String(field === 'columns' ? this.store.draft().columns : this.store.rows());
  }

  onSilicone(checked: boolean): void {
    this.withSilicone.set(checked);
    this.store.update({extraSiliconeTubes: checked ? 1 : 0});
  }

  /** Lists the project, with the price of one unit and its sheet, and clears the measures for the next one (same glass). */
  addToList(): void {
    const recipe = this.store.recipe();
    const result = this.result();
    const build = this.store.sheetOutcome()?.result;
    const glass = this.glass();
    const draft = this.store.draft();
    if (!recipe || !result || !build || !glass || result.missingPrices || draft.widthMm === null || draft.heightMm === null) return;
    const project = toQuoteProject({
      recipe, seriesName: this.seriesName(), leaves: draft.leaves, widthMm: draft.widthMm, heightMm: draft.heightMm,
      units: draft.units, extraSiliconeTubes: draft.extraSiliconeTubes, closureProductId: draft.closureProductId, leafWidthsMm: draft.leafWidthsMm, columns: draft.columns, glass, result, build,
    }, id => this.products.product(id), (key, params) => this.translate.instant(key, params));
    const editing = this.editing();
    if (editing) this.quoting.updateListedProject(editing.id, project);
    else this.quoting.listProject(project);
    this.movedToQuote.set(null);
    this.store.reset();
    this.store.update({glassTypeId: glass.id});
    this.withSilicone.set(false);
  }

  /** Puts a listed project back in the form, on the page of its series and kind, to correct it. */
  edit(item: QuoteProject): void {
    const s = item.sheet;
    this.store.startEditing(item.id, {
      recipeId: s.recipeId, widthMm: s.widthMm, heightMm: s.heightMm, leaves: s.leaves.split('/') as Leaf[],
      units: item.quantity, glassTypeId: s.glassTypeId, extraSiliconeTubes: s.extraSiliconeTubes, closureProductId: s.closureProductId ?? null, leafWidthsMm: s.leafWidthsMm ?? [], columns: s.columns ?? 1,
    });
    this.withSilicone.set(s.extraSiliconeTubes > 0);
    this.movedToQuote.set(null);
    const slug = RECIPE_KIND_SLUG[s.kind as RecipeKind];
    if (s.seriesId !== this.seriesId() || s.kind !== this.kind()) void this.router.navigate([this.projectsPath, s.seriesId, slug]);
  }

  cancelEdit(): void {
    this.store.reset();
    this.withSilicone.set(false);
  }

  removeFromList(id: number): void {
    if (this.store.editing() === id) this.cancelEdit();
    this.quoting.unlistProject(id);
  }

  /** Every listed project goes to the quote being built. */
  addListToQuote(): void {
    if (this.store.editing() !== null) this.cancelEdit();
    const count = this.quoting.addProjectListToQuote();
    if (count) this.movedToQuote.set(count);
  }

  newProject(): void {
    this.store.reset();
    this.withSilicone.set(false);
  }
}
