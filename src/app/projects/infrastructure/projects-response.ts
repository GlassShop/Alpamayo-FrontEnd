import {Measure, RecipeCount, RecipeKind, RecipeOpening} from '../domain/model/recipe.entity';

/** A measure as the API sends it; missing parts are zero. */
export type MeasureResource = Partial<Measure>;

/** A recipe as the API sends it; optional parts may be missing. */
export interface RecipeResource {
  id: number;
  seriesId: number;
  kind?: RecipeKind | null;
  name: string;
  leafCounts?: number[] | null;
  opens?: RecipeOpening | null;
  profiles?: {
    productId: number; pieces: number; per?: RecipeCount | null; length: MeasureResource; cut?: string | null; purpose?: string | null;
    minSliding?: number | null; maxSliding?: number | null; minGlassMm?: number | null; maxGlassMm?: number | null;
  }[] | null;
  glass: {panes: number; per?: RecipeCount | null; width: MeasureResource; height: MeasureResource; thicknessesMm?: number[] | null};
  glazing: {
    meters: MeasureResource;
    per?: RecipeCount | null;
    purpose?: string | null;
    byThickness?: {thicknessMm: number; productId: number; purpose?: string | null}[] | null;
  };
  hardware?: {productId: number; quantity?: number | null; per?: RecipeCount | null; meters?: MeasureResource | null; purpose?: string | null; overHeightMm?: number | null; upToHeightMm?: number | null}[] | null;
  siliconeProductId?: number | null;
  closures?: number[] | null;
  freeFixedWidth?: boolean | null;
  grid?: {maxColumns: number; maxRows: number} | null;
}

/** The CEO's percentages for projects; a missing one takes its default. */
export interface ProjectSettingsResource {
  riskPercent?: number | null;
  laborPercent?: number | null;
  profitPercent?: number | null;
  wastePercent?: number | null;
}
