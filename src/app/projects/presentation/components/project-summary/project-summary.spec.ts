import {TestBed} from '@angular/core/testing';
import {provideTranslateService} from '@ngx-translate/core';
import {ProjectSummary} from './project-summary';
import {ProjectResult} from '../../../domain/services/project-calculator';

describe('ProjectSummary', () => {
  function render(result: ProjectResult | null, widthMm: number | null, heightMm: number | null,
                  billed: {widthMm: number; heightMm: number} | null = widthMm && heightMm ? {widthMm, heightMm} : null) {
    TestBed.configureTestingModule({imports: [ProjectSummary], providers: [provideTranslateService({fallbackLang: 'es'})]});
    const fixture = TestBed.createComponent(ProjectSummary);
    fixture.componentRef.setInput('result', result);
    fixture.componentRef.setInput('widthMm', widthMm);
    fixture.componentRef.setInput('heightMm', heightMm);
    fixture.componentRef.setInput('billed', billed);
    fixture.componentRef.setInput('leaves', ['F', 'C', 'C', 'F']);
    fixture.componentRef.setInput('units', 2);
    fixture.componentRef.setInput('kind', 'WINDOW');
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('shows the area of the openings, the leaves and the price per m², with the IGV taken out of the total', () => {
    // Test fixture only: the summary reads just the totals.
    const summary = render({total: 923.84, unitTotal: 461.92} as ProjectResult, 1500, 1200);
    expect(summary.figures()).toMatchObject({eachM2: 1.8, totalM2: 3.6, width: 150, height: 120, layout: 'F/C/C/F', sliding: 2, fixed: 2, perM2: 256.62, billedWidth: null});
    expect(summary.money()).toEqual({unit: 461.92, total: 923.84, subtotal: 782.92, igv: 140.92});
  });

  it('measures the area as charged, rounded up to 5 cm, and says so', () => {
    const summary = render({total: 923.84, unitTotal: 461.92} as ProjectResult, 1233, 1220, {widthMm: 1250, heightMm: 1250});
    expect(summary.figures()).toMatchObject({eachM2: 1.5625, totalM2: 3.125, width: 123.3, height: 122, billedWidth: 125, billedHeight: 125});
  });

  it('starts at zero before there are measures or a price', () => {
    const summary = render(null, null, null);
    expect(summary.figures()).toMatchObject({eachM2: 0, totalM2: 0, perM2: 0, layout: 'F/C/C/F'});
    expect(summary.money()).toEqual({unit: 0, total: 0, subtotal: 0, igv: 0});
  });
});
