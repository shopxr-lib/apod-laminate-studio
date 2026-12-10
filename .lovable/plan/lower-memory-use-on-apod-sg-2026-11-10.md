# Lower memory use on apod.sg

## Why Edge warns
The memory goes into the studio. Each design's drawing has tens of thousands of shapes (up to 2.7 MB of them), and the studio places a full live copy of that drawing on the page for every preview: the 1200 × 2400 panel, the 300 × 300 sample, and the Door or Wardrobe view. The browser keeps every shape of every copy in memory and repeats it across the whole panel. The homepage and collection pages already use light JPG pictures.

## Fixes
1. **One drawing, shared.** Keep a single copy of the drawing in memory and let every preview reuse it, instead of one live copy per preview.
2. **Show previews as flat images.** Each preview shows the drawing as a picture made from the vector file, so it stays sharp at every zoom level. The browser then holds a lightweight image instead of tens of thousands of live shapes. When a colour changes, the picture is redrawn with the new colours a moment later (about 150 ms), so the palettes, Randomiser and CMYK edits still update the previews straight away.
3. **Free memory when you leave.** Unused previews (for example, Door view after you switch back to the panel) and the stored drawing are cleared when you leave the studio.

Nothing changes in how the studio looks or works, in the CMYK values, or in sample requests.

## Technical details
- `Artwork`: build the recoloured SVG string once per colour set (replace `var(--area-i, …)` with the current colours), turn it into a `Blob` object URL and render it as `<image href>` inside the `<pattern>` tile, instead of inlining the SVG markup through `dangerouslySetInnerHTML`. Debounce rebuilds by 150 ms. Revoke the previous URLs.
- Share the object URL across panel and sample through a small cache keyed by drawing URL plus colours (reference-counted, revoked when the last user unmounts).
- Keep the existing loading meter and failure handling.
- Use Playwright to compare the studio's JS heap and DOM node count before and after (Strait Star), and check that colour changes still show on the panel and the sample.
