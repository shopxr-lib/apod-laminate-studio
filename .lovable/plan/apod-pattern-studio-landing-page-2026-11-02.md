# APOD Pattern Studio landing page

## What you'll see
- The home page (apod.sg) becomes the **APOD Pattern Studio** landing page.
- The current design collection moves to its own **Collection** page (/collection), linked in the menu and from the landing page.

## Landing page sections
1. **Opening** — "APOD Pattern Studio" title, a short line about how patterns are all around us — in nature, architecture and craft — and a "Make it yours" button that opens the collection.
2. **Patterns are all around us** — a short paragraph introducing the six categories.
3. **Six categories** — Floral, Geometric, Artistic, Arabic, Heritage, Mineral. Each row shows two images side by side:
   - a real-life photo of that category (I generate six realistic photos, e.g. a flower close-up, Islamic tilework, terrazzo/marble for Mineral)
   - a design from your collection tagged with that category, linking to its studio page
   - if no design is tagged with a category yet, that space stays blank (an empty frame) until you add one
4. **Make it yours** — closing call to action: choose a pattern, change the colours, order a $10 physical sample via WhatsApp.

## Notes
- Wording is my draft; you can edit it after.
- Menu: "Design collection" link points to the new Collection page; "Home" goes to the landing page.

## Technical details
- New `src/routes/collection.tsx` takes the current `index.tsx` collection content (own head + sitemap: true); `index.tsx` becomes the landing page with new head metadata.
- Category picks use the existing `collectionQuery`: first published pattern whose `categories` includes the category; rendered with `Artwork` at collection scale.
- Six generated photos saved under `src/assets/category-*.jpg`.
- Update site-shell nav, sitemap test and routing test for `/collection`.
