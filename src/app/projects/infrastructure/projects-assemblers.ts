import {Measure, Recipe, RECIPE_KINDS} from '../domain/model/recipe.entity';
import {DEFAULT_PROJECT_SETTINGS, PROJECT_PERCENTS, ProjectSettings} from '../domain/model/project-settings.entity';
import {ProjectSettingsResource, RecipeResource} from './projects-response';

const measure = (m: Partial<Measure> | null | undefined): Measure =>
  ({perWidth: Number(m?.perWidth ?? 0), perHeight: Number(m?.perHeight ?? 0), plusMm: Number(m?.plusMm ?? 0)});

/** Recipe from the API, with empty lists and texts where parts are missing. */
export function toRecipe(r: RecipeResource): Recipe {
  return {
    id: r.id, seriesId: r.seriesId, kind: r.kind && RECIPE_KINDS.includes(r.kind) ? r.kind : 'WINDOW', name: r.name, leaves: r.leaves ?? 0,
    profiles: (r.profiles ?? []).map(p => ({productId: p.productId, pieces: p.pieces, length: measure(p.length), cut: p.cut ?? '90°', purpose: p.purpose ?? ''})),
    glass: {panes: r.glass.panes, width: measure(r.glass.width), height: measure(r.glass.height), thicknessesMm: r.glass.thicknessesMm ?? []},
    glazing: {
      meters: measure(r.glazing.meters), purpose: r.glazing.purpose ?? '',
      byThickness: (r.glazing.byThickness ?? []).map(o => ({thicknessMm: o.thicknessMm, productId: o.productId, purpose: o.purpose ?? null})),
    },
    hardware: (r.hardware ?? []).map(h => ({
      productId: h.productId, quantity: h.quantity ?? null, meters: h.meters ? measure(h.meters) : null, purpose: h.purpose ?? '',
    })),
    siliconeProductId: r.siliconeProductId ?? null,
  };
}

export function toProjectSettings(r: ProjectSettingsResource | null): ProjectSettings {
  const settings = {...DEFAULT_PROJECT_SETTINGS};
  for (const key of PROJECT_PERCENTS) {
    const value = r?.[key];
    if (typeof value === 'number' && Number.isFinite(value)) settings[key] = value;
  }
  return settings;
}
