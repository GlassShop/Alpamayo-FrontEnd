import {computed, inject, Injectable} from '@angular/core';
import {glassTypeLabel} from '../../catalog/domain/model/glass-type.entity';
import {InventoryStore} from '../../inventory/application/inventory.store';
import {QuoteLineView} from '../application/quoting.store';
import {areaM2, glassWeightKg, planSheets, Size} from '../domain/services/glass-materials';

/** Materials of one glass type in a list of cuts. */
export interface GlassMaterial {
  glassTypeId: number;
  label: string;
  pieces: number;
  areaM2: number;
  weightKg: number;
  /** Sheet size the pieces are cut from (the one with most stock), or null when the inventory has none. */
  sheet: Size | null;
  sheets: number | null;
  /** Pieces bigger than the sheet. */
  oversize: number;
  usedPercent: number | null;
  /** Sheets of that size in every site; null when never counted. */
  stock: number | null;
}

export interface MaterialsSummary {
  materials: GlassMaterial[];
  areaM2: number;
  weightKg: number;
  sheets: number;
  /** Some glass has no sheet size in the inventory: the sheet count is incomplete. */
  sheetsUnknown: boolean;
}

/**
 * Area, weight and sheets of a list of glass cuts, with the sheet of each glass
 * taken from the inventory (the size with most units, or the biggest when none
 * was counted).
 */
@Injectable({providedIn: 'root'})
export class GlassMaterialsView {
  private readonly inventory = inject(InventoryStore);

  private readonly sheetByGlass = computed(() => {
    const best = new Map<number, {size: Size; stock: number | null}>();
    for (const item of this.inventory.items()) {
      if (item.glassTypeId === null || !item.widthCm || !item.heightCm) continue;
      const candidate = {size: {widthCm: item.widthCm, heightCm: item.heightCm}, stock: this.inventory.totalQuantity(item.id)};
      const current = best.get(item.glassTypeId);
      const better = !current
        || (candidate.stock ?? -1) > (current.stock ?? -1)
        || ((candidate.stock ?? -1) === (current.stock ?? -1) && areaM2(candidate.size) > areaM2(current.size));
      if (better) best.set(item.glassTypeId, candidate);
    }
    return best;
  });

  ensureLoaded(): void { this.inventory.ensureLoaded(); }

  /** Call inside a computed: it reads the inventory signals. */
  summarize(views: readonly QuoteLineView[]): MaterialsSummary {
    const byGlass = new Map<number, {pieces: Size[]; thickness: number; label: string}>();
    for (const view of views) {
      if (!view.glass || !view.roundedWidthCm || !view.roundedHeightCm || !(view.line.quantity >= 1)) continue;
      const entry = byGlass.get(view.glass.id) ?? {pieces: [], thickness: view.glass.thicknessMm, label: glassTypeLabel(view.glass)};
      for (let i = 0; i < view.line.quantity; i++) entry.pieces.push({widthCm: view.roundedWidthCm, heightCm: view.roundedHeightCm});
      byGlass.set(view.glass.id, entry);
    }
    const sheets = this.sheetByGlass();
    const materials = [...byGlass].map(([glassTypeId, entry]): GlassMaterial => {
      const area = entry.pieces.reduce((sum, p) => sum + areaM2(p), 0);
      const sheet = sheets.get(glassTypeId) ?? null;
      const plan = sheet ? planSheets(entry.pieces, sheet.size) : null;
      return {
        glassTypeId, label: entry.label, pieces: entry.pieces.length, areaM2: area, weightKg: glassWeightKg(area, entry.thickness),
        sheet: sheet?.size ?? null, sheets: plan?.sheets ?? null, oversize: plan?.oversize ?? 0,
        usedPercent: plan?.usedPercent ?? null, stock: sheet?.stock ?? null,
      };
    });
    return {
      materials,
      areaM2: materials.reduce((sum, m) => sum + m.areaM2, 0),
      weightKg: Math.round(materials.reduce((sum, m) => sum + m.weightKg, 0) * 10) / 10,
      sheets: materials.reduce((sum, m) => sum + (m.sheets ?? 0), 0),
      sheetsUnknown: materials.some(m => m.sheet === null),
    };
  }
}
