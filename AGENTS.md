<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## APOD application rules
- Use public display SVG derivatives for live preview and private Cloud Storage for production master SVGs; original production files must never be served to customers.
- Store catalogue metadata and display derivatives in the patterns table, with separate admin-only master locations; this keeps public reads independent of private file access.
- Authorize every pattern write using the user_roles admin role and RLS; signing in alone must not grant administrative access.
- Keep CMYK values alongside screen RGB colours in the studio; direct CMYK edits must preserve the production specification without lossy reconversion.
- Map SVG viewBox units independently to the standard physical panel width and height; sample crop dimensions must reflect physical dimensions rather than screen pixel size.
- Store actual sample selection coordinates in physical millimetres and share them between the panel marker, mini preview and request message; this keeps the requested crop reproducible. Compressed samples remain a separate repeat overview.

- Keep curated palettes and stable colour identities separate from pattern defaults; RLS gates availability while admin reads include hidden palettes.
- Palette preview is transient and never changes committed CMYK or requests; explicit apply commits mapped colours, and manual area edits preserve independent layer state.
- Per-pattern palette mappings store stable palette colour IDs in layer order; reordering colours preserves mappings, and removing referenced colours requires remapping first.
- Keep random palette generation in a browser-safe pure module using colord harmonies; generation commits only unlocked layers to the shared RGB/CMYK studio state so both physical previews and requests stay synchronized.
- Keep photographic surface geometry in browser-safe modules and map live display SVGs through the standard physical panel dimensions; correct any axis mismatch between a reference photo's pixel proportions and the assumed physical size so patterns never render stretched, and keep photo shading and hardware overlays preserving room detail without exposing masters.
- Derive sitemap URLs from required route-level staticData.sitemap decisions; exclude private subtrees and auth flows to keep discovery aligned with public routes.
- The design studio is a dedicated route (/studio/$code) without the site header/footer; leaving with unsaved colour changes is guarded by useBlocker so customers never lose work silently.
- Use the shared pattern-reference validator for new uploads and normalize legacy studio codes on lookup; this preserves previously shared links without changing pattern identities or numbering.
- Collection, landing and admin thumbnails are JPGs rasterised in the browser from display SVGs and stored in pattern_thumbnails, served by /api/public/thumbnail/$id; list queries never ship display SVGs, only the studio loads one, fetched after first paint from /api/public/pattern-svg/$id (browser-cached, never inlined in SSR), keeping pages light.
