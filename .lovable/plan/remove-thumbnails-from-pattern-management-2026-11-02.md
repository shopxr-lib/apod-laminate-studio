# Remove thumbnails from Pattern management

## Answer
Yes. Each thumbnail is a full, detailed drawing (some have tens of thousands of shapes). Even when they load one at a time, your computer still has to draw all of them and redraw them while you scroll and click. Removing them takes away almost all of that work, so the page should feel instant.

## Changes
1. Pattern management list shows text only for each design: name, code, Published/Hidden, category tags, the eye button and the delete button. No drawing.
2. Each row gets a small "Open in studio" link so you can still see the design when you need to.
3. Palette management keeps working the same way, but any design pictures there are also replaced with names only.
4. The public site, studio and customer previews stay exactly as they are.

## Technical details
- Remove `AdminArtwork` usage from `src/routes/_authenticated/admin.tsx` and `src/components/palette-manager.tsx`; delete `src/components/admin-artwork.tsx` and the unused `adminPatternSvg` server function if nothing else uses it.
- Add a `Link` to `/studio/$code` per row.
- Tighten `.admin-item` grid in `src/styles.css` now that the thumbnail column is gone.
