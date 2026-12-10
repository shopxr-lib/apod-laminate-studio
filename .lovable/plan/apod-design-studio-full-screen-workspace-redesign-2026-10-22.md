# APOD Design Studio — full-screen workspace redesign

## What's reused (no logic rewrites)
- `Studio` state: colours + CMYK per area, locks, Randomiser, palette preview/apply, sample position and scale.
- `Artwork` renderer, `RoomPreview` (Door View), `WardrobePreview`, `PalettePicker`, `mapPalette`/`replaceArea`, `sampleMessage` (WhatsApp +65 9660 6488).
- Patterns/palettes server functions and queries, admin pages, storage and access rules: unchanged.

## 1. Dedicated studio page
- New page `/studio/$code` (e.g. `/studio/APOD-GEO-001`), loading the pattern from the existing collection query plus palettes. Unknown code shows a "Design not found" state with a link back.
- "Customise" on collection cards becomes a link to this page; the overlay dialog and lazy wrapper are removed.
- Browser back works naturally. When colours differ from the defaults, leaving (Back to Collection, browser back, tab close) asks for confirmation.
- Own title/description per design; excluded from the sitemap like other non-indexed pages (kept indexable? — kept out of sitemap, noindex not needed).

## 2. Layout
```text
+---------------------------------------------------------------+
| logo | < Collection | Floral Grid · APOD-GEO-001 • Unsaved | [Purchase Physical Sample] |
+---------------------------------------------+-----------------+
| [Production panel | Door view | Wardrobe]   | Interior Design |
|  [Fit | 100% | 150%]                        |   Palettes      |
|                                             | Fine-tune       |
|        large centred artwork                |   colours       |
|        (neutral backdrop)                   | Physical sample |
|                                             |   (300x300)     |
+---------------------------------------------+-----------------+
```
- Header: compact, existing logo, unsaved-changes dot, primary sample button.
- Preview: fills remaining height, aspect ratio kept (fit to height), dimension labels small and outside the artwork, neutral warm-grey backdrop, simple zoom (Fit / 1.5x / 2x with scroll). Sample selection marker stays on the production panel.
- Sidebar 340 px (300 px on smaller desktops), scrolls independently, in order:
  1. Interior Design Palettes — larger cards with name, description, swatches and a small thumbnail of the current pattern in that palette; Preview vs Apply clearly separated; active state.
  2. Fine-tune Individual Colours — area list with locks, spectrum picker, CMYK inputs/sliders, Randomiser.
  3. Physical Sample — 300 × 300 mm mini preview, Actual / Compressed toggle with one-line explanations, note that screen size is indicative.
- Loading indicator while the artwork mounts; an error state (with retry/back) if the pattern SVG is missing or fails, instead of a blank/black box.

## 3. Sample request confirmation
- Header button opens a summary dialog: pattern name + code, 300 × 300 mm, scale mode (and sample origin for actual scale), CMYK for every area, $10 sample note, "Payment & delivery arranged via WhatsApp". Confirm opens WhatsApp with the existing message; nothing claims an order was placed. Disabled while a palette preview is pending.

## 4. Responsive
- Tablet (<1100 px): sidebar narrows; below 900 px it becomes a slide-in panel toggled from the header.
- Mobile (<700 px): single column, artwork at top, tabs "Palettes / Colours / Sample" below, sticky bottom bar with the sample button; larger touch swatches, no horizontal overflow.

## Conflicts resolved
- The brief says "Request Physical Sample" and "don't invent a price": the button keeps your current wording "Purchase Physical Sample" and the existing $10 sample price, since you set both.

## Technical details
- New `src/routes/studio.$code.tsx` (loader: `ensureQueryData` patterns + palettes; `notFound` on missing code; `staticData.sitemap: false`). Studio component refactored into `studio-header`, `studio-preview`, `studio-sidebar`, `sample-request-dialog` sharing one state hook (`useStudioState`) — no new store.
- Dirty check = colours/values differ from pattern defaults; `useBlocker` with `enableBeforeUnload`.
- Palette thumbnails render `Artwork` at collection scale with `paletteValues(p).colors`.
- Zoom via CSS transform wrapper on the preview container; pointer maths for sample selection uses the scaled bounds (already uses getBoundingClientRect).
- Remove `studio-lazy.tsx` and dialog focus-trap code; update `index.tsx` cards to `<Link to="/studio/$code">`; update routing/sitemap tests; Playwright check of desktop, tablet and mobile plus the WhatsApp summary.
