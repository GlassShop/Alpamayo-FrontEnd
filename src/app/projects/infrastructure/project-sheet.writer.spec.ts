import {loadExcelJs} from '../../quoting/infrastructure/excel/exceljs-loader';
import {SavedQuote} from '../../quoting/domain/model/saved-quote.entity';
import {buildProjectSheet, projectSheetFileName} from './project-sheet.writer';

/** Test fixture only: a contract with one project of 3 windows. */
const quote = {
  id: 14, number: 'CON-000004', kind: 'CONTRACT', createdAt: '2026-12-05T20:12:43.268Z',
  customer: {docType: 'DNI', docNumber: '12345678', name: 'Cliente Prueba', phone: '987654321', address: 'Av. Prueba 123'},
  seller: {id: 2, fullName: 'Vendedora Demo'}, notes: null,
  projects: [{
    description: 'Ventana corrediza · Serie 25', quantity: 3, unitPrice: 716.25, total: 2148.76,
    sheet: {
      seriesId: 6, seriesName: 'Serie 25', kind: 'WINDOW', recipeId: 1, recipeName: 'Ventana corrediza', leaves: 'C/C/C/C',
      widthMm: 2400, heightMm: 1200, glassTypeId: 18, glassName: 'Vidrio 5.5 mm incoloro', extraSiliconeTubes: 0,
      panes: {count: 12, widthMm: 537.5, heightMm: 1073, formula: '(B/4 − 62.5) × (A − 127)'},
      cuts: [{profile: '2505 Zócalo', pieces: 12, lengthMm: 603.5, formula: 'B/4 + 3.5', angle: '90°', purpose: 'Parte de abajo de cada hoja'}],
      materials: [
        {name: '2505 Zócalo', quantity: 7.242, unit: 'M', meters: null, bars: 2, purpose: 'Parte de abajo de cada hoja'},
        {name: 'Garrucha serie 25', quantity: 24, unit: 'UNIT', meters: null, bars: null, purpose: 'Garruchas'},
      ],
    },
  }],
} as unknown as SavedQuote;

describe('buildProjectSheet', () => {
  it('writes the contract number, the materials per window and in total with the bars, and the cut list, without prices', async () => {
    const ExcelJS = await loadExcelJs();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await (await buildProjectSheet(quote, (key, params) => params?.['count'] ? `${key}:${params['count']}` : key)).arrayBuffer());
    const rows: unknown[][] = [];
    workbook.worksheets[0].eachRow(row => rows.push((row.values as unknown[]).slice(1)));

    expect(rows[0]).toEqual(['projects.sheet.title · CON-000004']);
    // It goes to the workshop: no personal data of the customer nor the seller.
    expect(JSON.stringify(rows)).not.toMatch(/Cliente Prueba|12345678|987654321|Av\. Prueba|Vendedora Demo/);
    expect(rows).toContainEqual(['projects.cuts.title']);
    expect(rows).toContainEqual(['projects.sheet.layout', 'projects.leaves.C · projects.leaves.C · projects.leaves.C · projects.leaves.C']);
    expect(rows).toContainEqual(['projects.form.width', 2400]);
    expect(rows).toContainEqual(['projects.materials.material', 'projects.materials.each.WINDOW', 'projects.materials.all.WINDOW:3',
      'projects.sheet.unit', 'projects.sheet.bars', 'projects.materials.why']);
    // 7.242 m for 3 windows is 2.414 m each, exactly.
    expect(rows).toContainEqual(['2505 Zócalo', 2.414, 7.242, 'projects.sheet.units.CUT', 2, 'Parte de abajo de cada hoja']);
    const rollers = rows.find(r => r[0] === 'Garrucha serie 25')!;
    expect([...rollers.slice(0, 4), rollers[5]]).toEqual(['Garrucha serie 25', 8, 24, 'projects.sheet.units.UNIT', 'Garruchas']);
    expect(rollers[4] || null).toBeNull();
    expect(rows).toContainEqual(['2505 Zócalo', 12, 603.5, '90°', 'B/4 + 3.5', 'Parte de abajo de cada hoja']);
    expect(JSON.stringify(rows)).not.toMatch(/716|2148/);
    expect(projectSheetFileName(quote)).toBe('ficha-CON-000004.xlsx');
  });
});
