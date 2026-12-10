import { describe, expect, it } from "vitest";
import {
  artworkView,
  MAX_TILE_PIXELS,
  MAX_TILE_SIDE,
  tileResolution,
  tileSize,
  viewTransform,
} from "@/lib/artwork-view";
import { doorViewBox } from "@/lib/room";
import { wardrobeViewBox } from "@/lib/wardrobe";

const tile = { width: 3458.27, height: 6803.15 };

describe("artwork view window", () => {
  it("reads the tile size from the drawing viewBox", () => {
    expect(tileSize('<svg viewBox="0 0 1200 2400"><path/></svg>')).toEqual({
      width: 1200,
      height: 2400,
    });
    expect(tileSize("<svg><path/></svg>")).toEqual(tile);
  });
  it("shows the whole 1200 × 2400 mm panel for production", () => {
    expect(artworkView(tile, "production")).toEqual({
      x: 0,
      y: 0,
      width: tile.width,
      height: tile.height,
      slice: false,
    });
  });
  it("maps a 1:1 sample to a 300 × 300 mm window at the chosen millimetre position, per axis", () => {
    const v = artworkView(tile, "actual", { x: 450, y: 1050 });
    expect(v.x).toBeCloseTo((450 * tile.width) / 1200, 6);
    expect(v.y).toBeCloseTo((1050 * tile.height) / 2400, 6);
    expect(v.width).toBeCloseTo((tile.width * 300) / 1200, 6);
    expect(v.height).toBeCloseTo((tile.height * 300) / 2400, 6);
  });
  it("shows 1800 mm in a compressed 1:6 sample", () => {
    const v = artworkView(tile, "compressed", { x: 450, y: 1050 });
    expect([v.x, v.y]).toEqual([0, 0]);
    expect(v.width).toBeCloseTo((tile.width * 1800) / 1200, 6);
    expect(v.height).toBeCloseTo((tile.height * 1800) / 2400, 6);
  });
  it("uses the physical door and wardrobe surfaces", () => {
    const door = artworkView(tile, "door");
    expect([door.width, door.height]).toEqual([
      doorViewBox(tile.width, tile.height).width,
      doorViewBox(tile.width, tile.height).height,
    ]);
    const wardrobe = artworkView(tile, "wardrobe");
    expect([wardrobe.width, wardrobe.height]).toEqual([
      wardrobeViewBox(tile.width, tile.height).width,
      wardrobeViewBox(tile.width, tile.height).height,
    ]);
  });
});

describe("artwork canvas transform", () => {
  it('stretches each axis independently like preserveAspectRatio="none"', () => {
    const v = artworkView(tile, "actual", { x: 300, y: 600 });
    const t = viewTransform(v, 600, 600);
    expect(v.x * t.sx + t.tx).toBeCloseTo(0, 6);
    expect(v.y * t.sy + t.ty).toBeCloseTo(0, 6);
    expect((v.x + v.width) * t.sx + t.tx).toBeCloseTo(600, 6);
    expect((v.y + v.height) * t.sy + t.ty).toBeCloseTo(600, 6);
    // 300 mm spans the same pixels on both axes
    expect(((300 * tile.width) / 1200) * t.sx).toBeCloseTo(((300 * tile.height) / 2400) * t.sy, 6);
  });
  it("covers and centres collection cards like xMidYMid slice", () => {
    const v = artworkView(tile, "collection");
    const t = viewTransform(v, 400, 300);
    expect(t.sx).toBe(t.sy);
    expect(v.width * t.sx).toBeGreaterThanOrEqual(400 - 1e-9);
    expect(v.height * t.sy).toBeGreaterThanOrEqual(300 - 1e-9);
    expect(t.tx + (v.width * t.sx) / 2).toBeCloseTo(200, 6);
  });
});

describe("tile bitmap resolution", () => {
  it("is never below what the preview needs, within the budget", () => {
    for (const need of [0.05, 0.1, 0.3, 0.71, 1])
      expect(tileResolution(need, tile)).toBeGreaterThanOrEqual(
        Math.min(need, tileResolution(100, tile)),
      );
  });
  it("reuses one bitmap for small size changes", () => {
    expect(tileResolution(0.3, tile)).toBe(tileResolution(0.33, tile));
  });
  it("stays within the canvas budget", () => {
    const r = tileResolution(100, tile);
    expect(tile.width * r * tile.height * r).toBeLessThanOrEqual(MAX_TILE_PIXELS + 1);
    expect(Math.max(tile.width, tile.height) * r).toBeLessThanOrEqual(MAX_TILE_SIDE);
  });
});
