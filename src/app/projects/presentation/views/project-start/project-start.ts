import {Component, computed, inject, OnInit} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {map} from 'rxjs';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {ProjectsStore} from '../../../application/projects.store';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {RECIPE_KIND_SLUG, RECIPE_KINDS, RecipeKind} from '../../../domain/model/recipe.entity';
import {PROJECTS_PATH, RECIPE_KIND_ICON} from '../../projects-paths';

/**
 * First steps of a project: the seller picks the series (/proyectos), then
 * what to build with it, a window, a mampara or a door (/proyectos/6). A
 * series shows only what it is made for, that is what has a recipe: the Serie
 * 20 only windows, the 35 only doors.
 */
@Component({
  selector: 'app-project-start',
  imports: [RouterLink, MatIconModule, TranslatePipe],
  templateUrl: './project-start.html',
  styleUrl: './project-start.css'
})
export class ProjectStart implements OnInit {
  readonly store = inject(ProjectsStore);
  private readonly products = inject(ProductsStore);
  readonly projectsPath = PROJECTS_PATH;

  /** The series picked, or null on the list of series. */
  readonly seriesId = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => p.has('seriesId') ? Number(p.get('seriesId')) : null)),
    {initialValue: null});
  readonly seriesName = computed(() => { const id = this.seriesId(); return id === null ? '' : this.products.seriesName(id); });

  /** Every series, with what can be built with it. */
  readonly series = computed(() => this.products.series()
    .map(s => ({id: s.id, name: s.name, kinds: RECIPE_KINDS.filter(k => this.store.recipesOf(s.id, k).length > 0)}))
    .sort((a, b) => Number(b.kinds.length > 0) - Number(a.kinds.length > 0) || a.name.localeCompare(b.name, 'es', {numeric: true})));

  /** What the series picked is made for (window, mampara, door), with its models. */
  readonly kinds = computed(() => {
    const id = this.seriesId();
    if (id === null) return [];
    return RECIPE_KINDS.map(kind => ({kind, slug: RECIPE_KIND_SLUG[kind], icon: RECIPE_KIND_ICON[kind],
      models: this.store.recipesOf(id, kind).map(r => r.name)})).filter(k => k.models.length > 0);
  });

  ngOnInit(): void { this.store.ensureLoaded(); }

  kindLabel(kind: RecipeKind): string { return `projects.kind.${kind}`; }
}
