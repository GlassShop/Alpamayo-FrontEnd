import type {Worksheet} from 'exceljs';
import {loadExcelJs} from '../../quoting/infrastructure/excel/exceljs-loader';
import {materialPerUnit} from '../../quoting/domain/model/quote-project.entity';
import {SavedQuote} from '../../quoting/domain/model/saved-quote.entity';

const RED = 'FFDC2626';
const GREY = 'FFF1F5F9';

/** Translates a key with its parameters (the file is written in the user's language). */
export type Translate = (key: string, params?: Record<string, unknown>) => string;

export const projectSheetFileName = (quote: Pick<SavedQuote, 'number'>) => `ficha-${quote.number}.xlsx`;

/**
 * The Ficha del proyecto of a contract as an Excel file for the workshop: the
 * contract number and, for each project, its measures, its materials per window
 * and in total (aluminium in whole bars and exact metres cut) and its cut list.
 * It never contains prices nor the customer's or seller's personal data.
 */
export async function buildProjectSheet(quote: SavedQuote, t: Translate): Promise<Blob> {
  const ExcelJS = await loadExcelJs();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Vidriería Alpamayo';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(t('projects.sheet.title'), {pageSetup: {orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0}});
  sheet.columns = [{width: 34}, {width: 16}, {width: 18}, {width: 12}, {width: 16}, {width: 50}];

  const title = sheet.addRow([`${t('projects.sheet.title')} · ${quote.number}`]);
  title.font = {bold: true, size: 14, color: {argb: RED}};
  sheet.addRow([new Date(quote.createdAt).toLocaleDateString('es-PE')]);

  quote.projects.forEach((project, i) => {
    const s = project.sheet;
    const units = project.quantity;
    sheet.addRow([]);
    section(sheet, `${i + 1}. ${s.recipeName} · ${s.seriesName}`);
    labelled(sheet, t('projects.sheet.kind'), t(`projects.kind.${s.kind}`));
    labelled(sheet, t('projects.leaves.count'), s.columns ? t('projects.sheet.grid', {columns: s.columns, rows: s.leaves.split('/').length / s.columns}) : s.leaves);
    // Which leaf slides and which is fixed, left to right seen from inside.
    const cells = s.leaves.split('/').map(leaf => t(`projects.leaves.${leaf}`));
    if (s.columns) {
      // A wall of cells: one line for each row, from the top.
      for (let row = 0; row < cells.length / s.columns; row++) {
        labelled(sheet, `${t('projects.grid.row')} ${row + 1}`, cells.slice(row * s.columns, (row + 1) * s.columns).join(' · '));
      }
    } else labelled(sheet, t('projects.sheet.layout'), cells.join(' · '));
    labelled(sheet, t('projects.form.width'), s.widthMm);
    labelled(sheet, t('projects.form.height'), s.heightMm);
    labelled(sheet, t('projects.sheet.quantity'), units);
    labelled(sheet, t('projects.form.glass'), s.glassName);
    if (s.extraSiliconeTubes) labelled(sheet, t('projects.form.tubes'), s.extraSiliconeTubes);
    if (s.leafWidthsMm?.some(width => width !== null)) {
      labelled(sheet, t('projects.leaves.widths-sheet'), s.leafWidthsMm.map((width, k) => width === null ? '' : `${k + 1}: ${width}`).filter(Boolean).join(' · '));
    }

    sheet.addRow([]);
    subsection(sheet, t('projects.materials.title'));
    header(sheet, [t('projects.materials.material'), t(`projects.materials.each.${s.kind}`),
      t(`projects.materials.all.${s.kind}`, {count: units}), t('projects.sheet.unit'), t('projects.sheet.bars'), t('projects.materials.why')]);
    for (const m of s.materials) {
      const each = materialPerUnit(m, units);
      // Plain numbers (Excel's General format) so they keep their exact decimals.
      sheet.addRow([m.name, each === null ? '—' : round(each), m.quantity === null ? '—' : m.quantity,
        t(m.bars ? 'projects.sheet.units.CUT' : `projects.sheet.units.${m.unit}`), m.bars ?? '', m.purpose]);
    }

    sheet.addRow([]);
    subsection(sheet, t('projects.cuts.title'));
    header(sheet, [t('projects.cuts.profile'), t('projects.cuts.pieces'), t('projects.sheet.length-mm'), t('projects.cuts.angle'),
      t('projects.cuts.formula'), t('projects.materials.why')]);
    for (const cut of s.cuts) {
      sheet.addRow([cut.profile, cut.pieces, cut.lengthMm, cut.angle, cut.formula, cut.purpose]);
    }
    for (const pane of [s.panes, ...(s.morePanes ?? [])]) {
      sheet.addRow([s.glassName, pane.count, `${pane.widthMm} × ${pane.heightMm}`, '—', pane.formula, t('projects.cuts.glass')]);
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

/** Metres and square feet to 4 decimals: the 0.1 mm they were measured to. */
const round = (value: number) => Math.round(value * 10_000) / 10_000;

function section(sheet: Worksheet, text: string): void {
  const row = sheet.addRow([text]);
  row.font = {bold: true, size: 12, color: {argb: RED}};
}

function subsection(sheet: Worksheet, text: string): void {
  sheet.addRow([text]).font = {bold: true};
}

function labelled(sheet: Worksheet, label: string, value: string | number): void {
  const row = sheet.addRow([label, value]);
  row.getCell(1).font = {bold: true};
  row.getCell(2).alignment = {horizontal: 'left'};
}

function header(sheet: Worksheet, texts: string[]): void {
  const row = sheet.addRow(texts);
  row.font = {bold: true};
  row.eachCell(cell => cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: GREY}});
}
