import {Component, computed, effect, inject, OnInit, signal, untracked} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {map} from 'rxjs';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {ProjectsStore} from '../../../application/projects.store';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {CatalogStore} from '../../../../catalog/application/catalog.store';
import {IamStore} from '../../../../iam/application/iam.store';
import {glassTypeLabel, GlassType} from '../../../../catalog/domain/model/glass-type.entity';
import {productLabel} from '../../../../catalog/domain/model/product.entity';
import {formatMeasure, kindFromSlug} from '../../../domain/model/recipe.entity';
import {PROJECTS_PATH} from '../../projects-paths';
import {ProjectMaterial} from '../../../domain/services/project-calculator';
import {ProjectSurcharges} from '../../components/project-surcharges/project-surcharges';

/**
 * Project quoter (/proyectos/:seriesId/:kind, once the series and what to
 * build are chosen): the seller picks the model, types the opening
 * (width B and height A in mm), the windows, the glass and, only when the wall
 * has gaps, the tubes of silicone. The recipe gives the cut list, every
 * material with why it goes, and the price. Only the CEO sees the surcharges
 * and the prices of each material; sellers see the price to quote.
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

  /** The cut list with the formula of each cut, as in the plans. */
  readonly cuts = computed(() => {
    const recipe = this.store.recipe();
    return (this.result()?.cuts ?? []).map((cut, i) => ({
      ...cut, label: this.label(cut.productId), formula: recipe ? formatMeasure(recipe.profiles[i].length) : '',
    }));
  });

  readonly materials = computed(() => (this.result()?.materials ?? []).map(m => ({
    ...m, label: m.productId === null ? this.glassLabel() : this.label(m.productId),
  })));

  readonly glassSize = computed(() => {
    const recipe = this.store.recipe();
    return recipe ? `(${formatMeasure(recipe.glass.width)}) × (${formatMeasure(recipe.glass.height)})` : '';
  });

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

  onSilicone(checked: boolean): void {
    this.withSilicone.set(checked);
    this.store.update({extraSiliconeTubes: checked ? 1 : 0});
  }

  newProject(): void {
    this.store.reset();
    this.withSilicone.set(false);
  }

  /** Key of the quantity text: "2.52 m", "17.11 pie²", "4 unid.", "1 tubo"... */
  quantityKey(m: ProjectMaterial): string {
    if (m.unit === 'TUBE' && m.quantity === null) return 'projects.quantity.TUBE-unknown';
    return `projects.quantity.${m.unit}`;
  }

  private label(productId: number): string {
    const product = this.products.product(productId);
    return product ? productLabel(product) : `#${productId}`;
  }

  private glassLabel(): string {
    const glass = this.glass();
    return glass ? glassTypeLabel(glass) : '';
  }
}
