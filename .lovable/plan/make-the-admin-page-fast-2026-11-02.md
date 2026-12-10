# Make the admin page fast

## Why it is laggy
Pattern management loads every design's full drawing at once (about 4.5 MB in total: Vintage Seamless 1.6 MB, Cute Floral 0.95 MB, Arabic 1 0.87 MB, Vintage 1 0.85 MB, Whampoa 0.24 MB). Each one is drawn live as a thumbnail, so the browser has to render many thousands of shapes. Clicking a category tag or the publish eye also reloads every list on the site, which downloads all the drawings again.

## Fixes
1. The admin list loads only the text details (name, code, published, categories), not the drawings.
2. Each thumbnail loads its own drawing on its own, only when it scrolls into view, and keeps it cached.
3. Category tags and publish/hide update just that one design right away, instead of reloading everything.
4. The palette management page reuses the same light list.

## Technical details
- `adminPatterns` selects light columns only; new admin-checked `adminPatternSvg(id)` server fn returns `display_svg`, used through `useQuery` keyed `['pattern-svg', id]` with long staleTime.
- Admin thumbnail wrapper uses IntersectionObserver before fetching, then renders `Artwork`.
- `setCategories`/`setPublished` handlers use `queryClient.setQueryData(['admin-patterns'])` optimistically and invalidate only `['admin-patterns']` and `['patterns']`.
- Private master files and access rules unchanged.
