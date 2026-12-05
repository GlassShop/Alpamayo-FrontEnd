import {countOf, formatMeasure, leavesLabel, measure, measureMm} from './recipe.entity';

const head = measure({perWidth: 1, perJointMm: 10, splitByLeaves: true});

describe('recipe measures', () => {
  it('writes the formulas as in the plans with 2 leaves', () => {
    expect(formatMeasure(measure({perWidth: 1, plusMm: -16}), 2)).toBe('B − 16');
    expect(formatMeasure(head, 2)).toBe('B/2 + 5');
    expect(formatMeasure(measure({perWidth: 1, perJointMm: 10, splitByLeaves: true, plusMm: -70}), 2)).toBe('B/2 − 65');
    expect(formatMeasure(measure({perHeight: 1}), 2)).toBe('A');
    expect(formatMeasure(measure({perWidth: 4, perLeafHeight: 3}), 2)).toBe('6A + 4B');
  });

  it('shares the width and the overlaps among 3 or 4 leaves', () => {
    expect(formatMeasure(head, 4)).toBe('B/4 + 7.5');
    expect(formatMeasure(head, 3)).toBe('B/3 + 6.7');
    expect(measureMm(head, {widthMm: 2400, heightMm: 1200, leaves: ['F', 'C', 'C', 'F']})).toBe(607.5);
  });

  it('counts a line per window, leaf, sliding leaf or joint', () => {
    const leaves = ['F', 'F', 'F', 'C'] as const;
    expect([countOf('WINDOW', leaves), countOf('LEAF', leaves), countOf('SLIDING_LEAF', leaves), countOf('JOINT', leaves)]).toEqual([1, 4, 1, 3]);
    expect(leavesLabel(leaves)).toBe('F/F/F/C');
  });
});
