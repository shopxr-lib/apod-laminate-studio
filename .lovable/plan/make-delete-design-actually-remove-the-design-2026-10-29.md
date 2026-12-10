# Make "Delete design" actually remove the design

## What I found
- Shells (APOD-GEO-002) is still in the database, published, with its private master file still stored.
- The database never got permission to let admins delete designs. The earlier change that was meant to allow it did not take effect, so every delete is refused before anything is removed.
- Because of how the refusal comes back, the admin page could close the confirmation without a clear error, so it looked like it worked.

## What I will change
1. Turn on the missing delete permission for admins only (designs, their private master records and their palette links). Non-admins stay blocked.
2. Make the delete step check that the design really disappeared, and show a clear red error on the admin page if it did not.
3. Reorder the steps so the private master file is removed last, only after the design itself is gone — nothing is ever left half-deleted.
4. Delete Shells for you once the fix is in, then confirm it is gone from the admin list, the home page collection and storage.

## Technical details
- Migration: `GRANT DELETE ON public.patterns, public.pattern_masters, public.pattern_palette_mappings TO authenticated;` (existing `admin_*` ALL policies already restrict to `has_role(admin)`).
- `deletePattern`: delete mappings → masters → patterns with `.select('id')` and throw if 0 rows returned; then remove the storage object (storage policy `admin_storage` already allows it).
- Admin page: keep message in an error style on failure; invalidate both `patterns` and `admin-patterns` queries on success.
- Verify end-to-end as the admin account in the browser.
