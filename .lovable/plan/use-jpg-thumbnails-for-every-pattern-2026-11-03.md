# Use JPG thumbnails for every pattern

## What changes
1. Each design gets a JPG picture made from its drawing, in its default colours.
2. The Design collection cards and the homepage category rows show that JPG instead of the live drawing. The pages open much faster, because the heavy drawings are no longer sent with them.
3. When you upload a new design in Pattern management, its JPG is made automatically before it is published.
4. Existing designs get their JPGs made once now. Pattern management also gets a small "Make thumbnail" button on each design, in case one needs redoing.
4b. Pattern management gets its thumbnails back, using the light JPG pictures, so the page stays fast. Designs without a JPG yet show a plain placeholder.
5. The studio stays live: the big panel, Door/Wardrobe views, physical sample and palette previews still use the drawing so colours change instantly. Only the studio loads the drawing it needs.
6. Private master files are unchanged. The JPGs are public pictures, so they are safe to show.

Note: the JPG thumbnails show default colours only, which is how the collection cards look today.

## Technical details
- Migration: add `thumbnail_url text` to `patterns`; create public storage bucket `pattern-thumbnails` (public read, admin-only write via `has_role`).
- Rasterise in the browser (workerd has no canvas/sharp): draw the display SVG tiled at collection aspect onto a canvas (~1200px wide), `toBlob('image/jpeg', 0.85)`, upload to `pattern-thumbnails/{id}.jpg`, save URL via admin-checked `setThumbnail` server fn.
- `savePattern` returns the id; admin page then generates and uploads the thumbnail. Per-row "Make thumbnail" fetches SVG via existing `adminPatternSvg`.
- Backfill existing designs once by rasterising display SVGs in the sandbox (`rsvg-convert` + JPEG) and uploading.
- `listPatterns` drops `display_svg` and returns `thumbnail_url`; new public `patternSvg(code)` server fn used by the studio route loader. Cards render `<img loading="lazy">` with `object-fit:cover`, falling back to the live `Artwork` if no thumbnail exists.
- Add `thumbnail_url` to the `Pattern` type and update tests.
