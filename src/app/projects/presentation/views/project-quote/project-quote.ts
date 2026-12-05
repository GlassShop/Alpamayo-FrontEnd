import {Component, computed, effect, inject, OnInit, signal, untracked} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {map} from 'rxjs';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe, TranslateService} from '@ngx-translate/core';
import {ProjectsStore} from '../../../application/projects.store';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {CatalogStore} from '../../../../catalog/application/catalog.store';
import {QuotingStore} from '../../../../quoting/application/quoting.store';
import {CURRENT_QUOTE_PATH} from '../../../../quoting/presentation/quote-cart.adapter';
import {toQuoteProject} from '../../project-line';
import {IamStore} from '../../../../iam/application/iam.store';
import {glassTypeLabel, GlassType} from '../../../../catalog/domain/model/glass-type.entity';
import {kindFromSlug, leavesLabel} from '../../../domain/model/recipe.entity';
import {PROJECTS_PATH} from '../../projects-paths';
import {ProjectSurcharges} from '../../components/project-surcharges/project-surcharges';

/**
 * Project quoter (/proyectos/:seriesId/:kind, once the series and what to
 * build are chosen): the seller types the leaves, the opening (width B and
 * height A in mm), the quantity, the glass and, only when the wall has gaps,
 * the tubes of silicone, and gets the price. Only the CEO sees the surcharges.
 * "Agregar a la cotización" puts it in the quote being built with its sheet
 * (cut list and materials), seen in Fichas once saved as a contract.
 */
@Component({
  selector: 'app-project-quote',
  imports: [DecimalPipe, RouterLink, MatIconModule, TranslatePipe, ProjectSurcharges],
  templateUrl: './project-quote.html',
  styleUrl: './project-quote.css'
})
export class ProjectQuote implements OnInit {
  readonly store = inject(ProjectsStore);
  private readonly products = inject(ProductsStore);
  private readonly catalog = inject(CatalogStore);
  private readonly quoting = inject(QuotingStore);
  private readonly translate = inject(TranslateService);
  readonly currentQuotePath = CURRENT_QUOTE_PATH;
  /** Description of the project just added to the quote, to confirm it. */
  readonly justAdded = signal<string | null>(null);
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

  readonly result = computed(() => this.store.outcome()?.result ?? null);
  readonly problem = computed(() => this.store.outcome()?.problem ?? null);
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

  /** Width, height, windows or tubes typed by the seller; an empty field leaves the measure unset. */
  onNumber(field: 'widthMm' | 'heightMm' | 'units' | 'extraSiliconeTubes', event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value === '' ? null : input.valueAsNumber;
    if (field === 'widthMm' || field === 'heightMm') this.store.update({[field]: value});
    else this.store.update({[field]: value ?? (field === 'units' ? 1 : 0)});
  }

  /** Number of leaves typed by the seller; outside the model's range it goes back to the current one. */
  onLeafCount(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.store.setLeafCount(input.valueAsNumber);
    input.value = String(this.store.draft().leaves.length);
  }

  onSilicone(checked: boolean): void {
    this.withSilicone.set(checked);
    this.store.update({extraSiliconeTubes: checked ? 1 : 0});
  }

  /** Adds the project, with the price of one unit and its sheet, to the quote being built. */
  addToQuote(): void {
    const recipe = this.store.recipe();
    const result = this.result();
    const glass = this.glass();
    const draft = this.store.draft();
    if (!recipe || !result || !glass || result.missingPrices || draft.widthMm === null || draft.heightMm === null) return;
    const project = toQuoteProject({
      recipe, seriesName: this.seriesName(), leaves: draft.leaves, widthMm: draft.widthMm, heightMm: draft.heightMm,
      units: draft.units, extraSiliconeTubes: draft.extraSiliconeTubes, glass, result,
    }, id => this.products.product(id), (key, params) => this.translate.instant(key, params));
    this.quoting.addProject(project);
    this.justAdded.set(project.description);
  }

  newProject(): void {
    this.store.reset();
    this.withSilicone.set(false);
  }
}
