import {Measure, RecipeKind} from '../domain/model/recipe.entity';

/** A recipe as the API sends it; optional parts may be missing. */
export interface RecipeResource {
  id: number;
  seriesId: number;
  kind?: RecipeKind | null;
  name: string;
  leaves?: number | null;
  profiles?: {productId: number; pieces: number; length: Measure; cut?: string | null; purpose?: string | null}[] | null;
  glass: {panes: number; width: Measure; height: Measure; thicknessesMm?: number[] | null};
  glazing: {
    meters: Measure;
    purpose?: string | null;
    byThickness?: {thicknessMm: number; productId: number; purpose?: string | null}[] | null;
  };
  hardware?: {productId: number; quantity?: number | null; meters?: Measure | null; purpose?: string | null}[] | null;
  siliconeProductId?: number | null;
}

/** The CEO's percentages for projects; a missing one takes its default. */
export interface ProjectSettingsResource {
  riskPercent?: number | null;
  laborPercent?: number | null;
  profitPercent?: number | null;
  wastePercent?: number | null;
}
