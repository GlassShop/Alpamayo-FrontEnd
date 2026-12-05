import {catalogTabs, parseCatalogTab} from './catalog-tabs';

describe('catalogTabs', () => {
  it('gives glass sheets their own tab in the catalog, next to glass per ft²', () => {
    const tabs = catalogTabs(() => null);
    expect(tabs.map(t => t.id).slice(0, 2)).toEqual(['GLASS', 'GLASS_SHEET']);
    expect(tabs[0].labelKey).toBe('catalog.tabs.GLASS_CUT');
  });

  it('leaves sheets under glass where they have no tab (inventory)', () => {
    const tabs = catalogTabs(() => null, {sheets: false});
    expect(tabs.map(t => t.id)).not.toContain('GLASS_SHEET');
    expect(tabs[0].labelKey).toBe('catalog.tabs.GLASS');
  });
});

describe('parseCatalogTab', () => {
  it('reads a tab named in the URL', () => {
    expect(parseCatalogTab('ALUMINUM_SERIES')).toBe('ALUMINUM_SERIES');
    expect(parseCatalogTab('GLASS')).toBe('GLASS');
    expect(parseCatalogTab('GLASS_SHEET')).toBe('GLASS_SHEET');
  });

  it('ignores a missing or unknown tab', () => {
    expect(parseCatalogTab(null)).toBeNull();
    expect(parseCatalogTab('aluminio')).toBeNull();
  });
});
