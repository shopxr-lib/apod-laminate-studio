// Browser-safe geometry for drawing a display SVG tile into a preview.
// The tile spans `width` × `height` viewBox units and always maps to the standard 1200 × 2400 mm panel.
import { doorViewBox } from "./room";
import { wardrobeViewBox } from "./wardrobe";

export const DEFAULT_TILE = { width: 3458.27, height: 6803.15 };

export type ArtworkScale =
  "collection" | "production" | "actual" | "compressed" | "door" | "wardrobe" | (string & {});
export type ArtworkView = { x: number; y: number; width: number; height: number; slice: boolean };

/** Tile size in viewBox units, read from the drawing's viewBox. */
export function tileSize(svg: string) {
  const b = svg
    .match(/viewBox="([^"]+)"/)?.[1]
    ?.split(/[\s,]+/)
    .map(Number);
  return { width: b?.[2] || DEFAULT_TILE.width, height: b?.[3] || DEFAULT_TILE.height };
}

/** The window of the repeating tile (in viewBox units) that a preview shows. Position is in physical millimetres. */
export function artworkView(
  tile: { width: number; height: number },
  scale: ArtworkScale,
  position = { x: 0, y: 0 },
): ArtworkView {
  const { width, height } = tile;
  const physical = scale === "actual" ? 300 : scale === "compressed" ? 1800 : 1200;
  const surface =
    scale === "wardrobe"
      ? wardrobeViewBox(width, height)
      : scale === "door"
        ? doorViewBox(width, height)
        : null;
  return {
    x: scale === "actual" ? (position.x * width) / 1200 : 0,
    y: scale === "actual" ? (position.y * height) / 2400 : 0,
    width: surface ? surface.width : (width * physical) / 1200,
    height: surface ? surface.height : scale === "production" ? height : (height * physical) / 2400,
    slice: scale === "collection",
  };
}

/** Maps viewBox units to canvas pixels: stretched per axis (preserveAspectRatio="none"), or centred cover for collection cards. */
export function viewTransform(view: ArtworkView, canvasWidth: number, canvasHeight: number) {
  if (!view.slice) {
    const sx = canvasWidth / view.width;
    const sy = canvasHeight / view.height;
    return { sx, sy, tx: -view.x * sx, ty: -view.y * sy };
  }
  const s = Math.max(canvasWidth / view.width, canvasHeight / view.height);
  return {
    sx: s,
    sy: s,
    tx: (canvasWidth - view.width * s) / 2 - view.x * s,
    ty: (canvasHeight - view.height * s) / 2 - view.y * s,
  };
}

// Bitmap limits keep a tile within mobile Safari's canvas budget.
export const MAX_TILE_PIXELS = 16_000_000;
export const MAX_TILE_SIDE = 8192;

/** Pixels per viewBox unit for a preview showing `need` pixels per unit, rounded up to steps of √2 so small resizes reuse one bitmap. */
export function resolutionStep(need: number) {
  if (!(need > 0)) return 1 / 64;
  return 2 ** (Math.ceil(Math.log2(need) * 2) / 2);
}

/** The sharpest resolution a bitmap of this size (in viewBox units) can have within the canvas budget. */
export function resolutionCap(size: { width: number; height: number }) {
  return Math.min(
    MAX_TILE_SIDE / size.width,
    MAX_TILE_SIDE / size.height,
    Math.sqrt(MAX_TILE_PIXELS / (size.width * size.height)),
  );
}

/** Bitmap resolution (pixels per viewBox unit) for a bitmap of `size` that has to show `need` pixels per unit. */
export function tileResolution(need: number, size: { width: number; height: number }) {
  return Math.min(resolutionStep(need), resolutionCap(size));
}
