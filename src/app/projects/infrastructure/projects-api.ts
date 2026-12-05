import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {map, Observable} from 'rxjs';
import {environment} from '../../../environments/environment';
import {Recipe} from '../domain/model/recipe.entity';
import {ProjectSettings} from '../domain/model/project-settings.entity';
import {toProjectSettings, toRecipe} from './projects-assemblers';
import {ProjectSettingsResource, RecipeResource} from './projects-response';

/** Recipes and percentages of the projects: everyone reads them, only the CEO changes them. */
@Injectable({providedIn: 'root'})
export class ProjectsApi {
  private readonly http = inject(HttpClient);
  private readonly recipesUrl = `${environment.apiBaseUrl}${environment.recipesEndpointPath}`;
  private readonly settingsUrl = `${environment.apiBaseUrl}${environment.projectSettingsEndpointPath}`;

  getRecipes(): Observable<Recipe[]> {
    return this.http.get<RecipeResource[]>(this.recipesUrl).pipe(map(list => list.map(toRecipe)));
  }

  getSettings(): Observable<ProjectSettings> {
    return this.http.get<ProjectSettingsResource | null>(this.settingsUrl).pipe(map(toProjectSettings));
  }

  setSettings(settings: ProjectSettings): Observable<ProjectSettings> {
    return this.http.put<ProjectSettingsResource | null>(this.settingsUrl, settings).pipe(map(toProjectSettings));
  }
}
