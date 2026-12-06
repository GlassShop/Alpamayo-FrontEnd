import {GlassType, glassTypeLabel} from '../../catalog/domain/model/glass-type.entity';
import {Product, productLabel} from '../../catalog/domain/model/product.entity';
import {QuoteProject} from '../../quoting/domain/model/quote-project.entity';
import {formatMeasure, Leaf, leavesLabel, Recipe} from '../domain/model/recipe.entity';
import {ProjectResult} from '../domain/services/project-calculator';

/** Everything that defines a priced project, as the quoter has it. */
export interface PricedProject {
  recipe: Recipe;
  seriesName: string;
  leaves: readonly Leaf[];
  widthMm: number;
  heightMm: number;
  units: number;
  extraSiliconeTubes: number;
  /** The lock chosen for each sliding leaf, if any. */
  closureProductId?: number | null;
  glass: GlassType;
  /** The price, quoted on the opening rounded up to 5 cm. */
  result: ProjectResult;
  /** Cuts and materials of the real measures, for the workshop. */
  build: ProjectResult;
}

/** Translates a key with its parameters (the sheet is written in the user's language). */
export type Translate = (key: string, params?: Record<string, unknown>) => string;

/**
 * The quote line of a project with its sheet for the workshop: the price of
 * one unit (charged on the opening rounded up to 5 cm), and the real
 * measures, cut list and materials written out, so they do not change if a
 * recipe or a product name changes later.
 */
export function toQuoteProject(p: PricedProject, product: (id: number) => Product | undefined, t: Translate): Omit<QuoteProject, 'id'> {
  const leaves = p.leaves.length;
  const name = (id: number) => { const item = product(id); return item ? productLabel(item) : `#${id}`; };
  const glassName = glassTypeLabel(p.glass);
  const layout = leavesLabel(p.leaves);
  const {glass, cuts, materials} = p.build;
  const {total} = p.result;
  return {
    // A door's swinging leaf ("B") adds nothing to the description.
    description: [p.recipe.name, p.seriesName, ...(p.recipe.opens === 'SLIDE' ? [layout] : []), `${p.widthMm} × ${p.heightMm} mm`, glassName].join(' · '),
    quantity: p.units,
    // The price of one unit, already up to the next 10 céntimos: unit price × units is the project's total.
    unitPrice: total / p.units,
    sheet: {
      seriesId: p.recipe.seriesId, seriesName: p.seriesName, kind: p.recipe.kind, recipeId: p.recipe.id, recipeName: p.recipe.name,
      leaves: layout, widthMm: p.widthMm, heightMm: p.heightMm, glassTypeId: p.glass.id, glassName,
      extraSiliconeTubes: p.extraSiliconeTubes, closureProductId: p.closureProductId ?? null,
      panes: {
        count: glass.panes, widthMm: glass.widthMm, heightMm: glass.heightMm,
        formula: `(${formatMeasure(p.recipe.glass.width, leaves)}) × (${formatMeasure(p.recipe.glass.height, leaves)})`,
      },
      cuts: cuts.map(c => ({
        profile: name(c.productId), pieces: c.pieces, lengthMm: c.lengthMm, formula: formatMeasure(c.length, leaves), angle: c.cut, purpose: c.purpose,
      })),
      materials: materials.map(m => ({
        name: m.productId === null ? glassName : name(m.productId),
        // The workshop needs the aluminium it cuts; the waste is only charged.
        quantity: m.kind === 'PROFILE' ? m.meters : m.quantity, unit: m.unit, meters: m.unit === 'TUBE' ? m.meters : null, bars: m.bars,
        purpose: m.kind === 'GLASS' ? t('projects.materials.glass-why', {panes: glass.panes, width: glass.widthMm, height: glass.heightMm})
          : m.kind === 'SILICONE' ? t('projects.materials.silicone-why')
          : m.kind === 'CLOSURE' ? t('projects.materials.closure-why')
          : m.purpose ?? '',
      })),
    },
  };
}
