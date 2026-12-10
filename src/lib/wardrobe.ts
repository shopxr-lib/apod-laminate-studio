// Measured source-photo coordinates; physical size is a visualisation assumption.
export const WARDROBE_SIZE = { w: 1920, h: 1920 };
export const WARDROBE_VIEW = { x: 440, y: 150, w: 1200, h: 1550 };
export const WARDROBE_BOX = { x: 697, y: 233, w: 775, h: 1361 };
export const WARDROBE_MM = { width: 1500, height: 2100 };
export const WARDROBE_HANDLES = [
  { x: 934, y: 950, w: 22, h: 112 },
  { x: 977, y: 950, w: 22, h: 112 },
  { x: 1185, y: 950, w: 23, h: 112 },
  { x: 1229, y: 950, w: 23, h: 112 },
];

/**
 * The reference photo is a square crop, so its wardrobe is proportionally narrower than the
 * assumed 1500 × 2100 mm wardrobe. Stretching the photo horizontally by this factor makes one
 * pixel mean the same physical distance on both axes, so the pattern never renders stretched.
 */
export const WARDROBE_STRETCH = (WARDROBE_MM.width / WARDROBE_MM.height) / (WARDROBE_BOX.w / WARDROBE_BOX.h);

/** Photo-space rectangle widened into the corrected, physically proportional frame space. */
export function wardrobeFrame<T extends { x: number; y: number; w: number; h: number }>(box: T) {
  return { x: box.x * WARDROBE_STRETCH, y: box.y, w: box.w * WARDROBE_STRETCH, h: box.h };
}

export function wardrobeViewBox(tileWidth: number, tileHeight: number) {
  return { width: tileWidth * WARDROBE_MM.width / 1200, height: tileHeight * WARDROBE_MM.height / 2400 };
}
