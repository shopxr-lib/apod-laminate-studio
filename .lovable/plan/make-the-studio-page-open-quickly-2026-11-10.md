# Make the studio page open quickly

## Why it is slow
- Each design's drawing is very detailed (Strait Star 2.7 MB, Vintage Seamless 1.5 MB, Abstract Leaves 1.4 MB, most others about 1 MB).
- The studio puts the whole drawing inside the page itself, then sends it a second time so the page can become interactive. A 1 MB drawing becomes several MB, so the screen stays blank until all of it arrives.
- The same drawing is then repeated (tiled) across the 1200 × 2400 panel, the sample preview and the Door/Wardrobe views, so the browser redraws tens of thousands of curves.

## Fixes
1. **Show the studio straight away.** The page opens with the header, palettes and colour controls right away, and the design's JPG picture fills the panel while the drawing loads. When the drawing arrives it replaces the picture.
2. **Send the drawing once, and cache it.** The drawing loads as its own file that the browser keeps, so opening the same design again is instant.
3. **Make the drawings smaller.** Round coordinates and remove leftover editor clutter when you upload, and run it once on existing designs (usually 30–60% smaller, with no visible change). Private master files stay as they are.
4. **Draw only the view you are looking at.** Door and Wardrobe views load their drawing only when you open them (this part already works); the sample preview reuses the panel's drawing.

## Technical details
- Remove `ensureQueryData(svgQuery)` from the `/studio/$code` loader; load it on the client in `StudioWithSvg` with `useQuery`, and show `PatternThumb` as a placeholder in `Artwork` until it is ready.
- Add `/api/public/pattern-svg/$id` server route (published patterns only, `Cache-Control: public, max-age=86400`, ETag from updated_at) in place of the `patternSvg` server function call.
- Add an SVG minifier to `svg.server.ts` (`prepareSvg`): round numbers to 1–2 decimals, strip comments/metadata/empty groups; one-off admin "Optimise drawings" action to rewrite existing `display_svg` rows, then regenerate thumbnails.
- Measure Cute Floral and Strait Star before and after with Playwright.
