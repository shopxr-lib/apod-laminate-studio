import { describe, expect, it } from 'vitest';
import { WARDROBE_BOX, WARDROBE_HANDLES, WARDROBE_MM, WARDROBE_SIZE, WARDROBE_STRETCH, WARDROBE_VIEW, wardrobeFrame, wardrobeViewBox } from '@/lib/wardrobe';

describe('wardrobe physical visualisation', () => {
  it('maps the pattern tile onto the assumed 1500 × 2100 mm wardrobe', () => {
    const result = wardrobeViewBox(1200, 2400);
    expect(result).toEqual({ width: 1500, height: 2100 });
    expect(wardrobeViewBox(3458.27, 6803.15).height).toBeCloseTo(6803.15 * 2100 / 2400);
  });
  it('corrects the photo so one pixel means the same distance on both axes', () => {
    const frame = wardrobeFrame(WARDROBE_BOX);
    expect(frame.w / frame.h).toBeCloseTo(WARDROBE_MM.width / WARDROBE_MM.height, 6);
    expect(WARDROBE_STRETCH).toBeGreaterThan(1);
  });
  it('keeps the wardrobe and handles inside the zoomed source photo', () => {
    expect(WARDROBE_VIEW.x + WARDROBE_VIEW.w).toBeLessThanOrEqual(WARDROBE_SIZE.w);
    expect(WARDROBE_VIEW.y + WARDROBE_VIEW.h).toBeLessThanOrEqual(WARDROBE_SIZE.h);
    for (const box of [WARDROBE_BOX, ...WARDROBE_HANDLES]) {
      expect(box.x).toBeGreaterThan(WARDROBE_VIEW.x);
      expect(box.y).toBeGreaterThan(WARDROBE_VIEW.y);
      expect(box.x + box.w).toBeLessThan(WARDROBE_VIEW.x + WARDROBE_VIEW.w);
      expect(box.y + box.h).toBeLessThan(WARDROBE_VIEW.y + WARDROBE_VIEW.h);
    }
  });
});
