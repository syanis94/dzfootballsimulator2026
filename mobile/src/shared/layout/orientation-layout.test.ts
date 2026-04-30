import { getViewportLayout } from './orientation-layout';

describe('getViewportLayout', () => {
  it('uses a two-column game layout in landscape viewports', () => {
    const layout = getViewportLayout(1024, 600);

    expect(layout.isLandscape).toBe(true);
    expect(layout.prefersTwoColumn).toBe(true);
    expect(layout.maxContentWidth).toBeGreaterThan(900);
    expect(layout.verticalPadding).toBeLessThan(layout.horizontalPadding);
  });

  it('keeps a compact single-column layout in portrait viewports', () => {
    const layout = getViewportLayout(390, 844);

    expect(layout.isLandscape).toBe(false);
    expect(layout.prefersTwoColumn).toBe(false);
    expect(layout.maxContentWidth).toBeLessThan(700);
  });
});
