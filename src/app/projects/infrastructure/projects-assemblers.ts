import {measure, Recipe, RECIPE_KINDS, RecipeCount} from '../domain/model/recipe.entity';
import {DEFAULT_PROJECT_SETTINGS, PROJECT_PERCENTS, ProjectSettings} from '../domain/model/project-settings.entity';
import {MeasureResource, ProjectSettingsResource, RecipeResource} from './projects-response';

const COUNTS: readonly RecipeCount[] = ['WINDOW', 'LEAF', 'SLIDING_LEAF', 'PROJECTING_LEAF', 'SWINGING_LEAF', 'FIXED_LEAF', 'COLUMN_LINE', 'ROW_LINE', 'CELL', 'JOINT'];
const per = (value: RecipeCount | null | undefined): RecipeCount => value && COUNTS.includes(value) ? value : 'WINDOW';
const toMeasure = (m: MeasureResource | null | undefined) => measure({
  perWidth: Number(m?.perWidth ?? 0), perHeight: Number(m?.perHeight ?? 0), plusMm: Number(m?.plusMm ?? 0),
  perLeafHeight: Number(m?.perLeafHeight ?? 0), perJointMm: Number(m?.perJointMm ?? 0), splitByLeaves: m?.splitByLeaves === true, byColumns: m?.byColumns === true, byRows: m?.byRows === true,
});

/** Recipe from the API, with empty lists and texts where parts are missing; every line goes once per window unless it says otherwise. */
export function toRecipe(r: RecipeResource): Recipe {
  return {
    id: r.id, seriesId: r.seriesId, kind: r.kind && RECIPE_KINDS.includes(r.kind) ? r.kind : 'WINDOW', name: r.name,
    leafCounts: r.leafCounts?.length ? r.leafCounts : [2],
    opens: r.opens === 'SWING' || r.opens === 'PROJECT' ? r.opens : 'SLIDE',
    profiles: (r.profiles ?? []).map(p => ({
      productId: p.productId, pieces: p.pieces, per: per(p.per), length: toMeasure(p.length), cut: p.cut ?? '90°', purpose: p.purpose ?? '',
      minSliding: p.minSliding ?? null, maxSliding: p.maxSliding ?? null, minGlassMm: p.minGlassMm ?? null, maxGlassMm: p.maxGlassMm ?? null,
    })),
    glass: {
      panes: r.glass.panes, per: per(r.glass.per), width: toMeasure(r.glass.width), height: toMeasure(r.glass.height),
      thicknessesMm: r.glass.thicknessesMm ?? [],
    },
    glazing: {
      meters: toMeasure(r.glazing.meters), per: per(r.glazing.per), purpose: r.glazing.purpose ?? '',
      byThickness: (r.glazing.byThickness ?? []).map(o => ({thicknessMm: o.thicknessMm, productId: o.productId, purpose: o.purpose ?? null})),
    },
    hardware: (r.hardware ?? []).map(h => ({
      productId: h.productId, quantity: h.quantity ?? null, per: per(h.per), meters: h.meters ? toMeasure(h.meters) : null, purpose: h.purpose ?? '',
      overHeightMm: h.overHeightMm ?? null, upToHeightMm: h.upToHeightMm ?? null,
    })),
    siliconeProductId: r.siliconeProductId ?? null,
    closures: r.closures ?? [],
    freeFixedWidth: r.freeFixedWidth === true,
    grid: r.grid ? {maxColumns: r.grid.maxColumns, maxRows: r.grid.maxRows} : undefined,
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
