import {areaM2, glassWeightKg, planSheets} from './glass-materials';

const sheet = {widthCm: 330, heightCm: 214};
const pieces = (count: number, widthCm: number, heightCm: number) => Array.from({length: count}, () => ({widthCm, heightCm}));

describe('glass materials', () => {
  it('weighs 2.5 kg per m² and mm: case 1 (2 pieces 215 × 125, 6 mm) is about 81 kg', () => {
    const area = areaM2({widthCm: 215, heightCm: 125}, 2);
    expect(area).toBeCloseTo(5.375, 3);
    expect(glassWeightKg(area, 6)).toBe(80.6);
    expect(glassWeightKg(areaM2({widthCm: 100, heightCm: 100}), 4)).toBe(10);
  });

  it('fits four 160 × 100 pieces in one 330 × 214 sheet', () => {
    expect(planSheets(pieces(4, 160, 100), sheet)).toEqual({sheets: 1, oversize: 0, usedPercent: 91});
  });

  it('opens a new sheet when the pieces do not fit together', () => {
    expect(planSheets(pieces(3, 200, 120), sheet).sheets).toBe(3);
  });

  it('turns a piece to fit and reports pieces bigger than the sheet', () => {
    const plan = planSheets([{widthCm: 210, heightCm: 320}, {widthCm: 400, heightCm: 100}], sheet);
    expect(plan.sheets).toBe(1);
    expect(plan.oversize).toBe(1);
  });

  it('needs no sheet for no pieces', () => {
    expect(planSheets([], sheet)).toEqual({sheets: 0, oversize: 0, usedPercent: 0});
  });
});
