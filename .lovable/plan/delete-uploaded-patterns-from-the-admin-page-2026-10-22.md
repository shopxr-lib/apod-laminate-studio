# Delete uploaded patterns from the admin page

## What you will get
- A bin icon next to each design in **Pattern management** (beside the publish/hide eye).
- Clicking it shows a confirmation ("Delete Floral Grid? This permanently removes the design, its private master SVG and its palette mappings. This cannot be undone.").
- On confirm, the design disappears from the admin list and the public collection immediately.
- Only approved admins can delete; anyone else gets "Admin access required."

## Behaviour
- Deletes, in order: palette mappings for that pattern, the private master SVG file in storage, the master record, then the pattern itself.
- If the file removal fails, the pattern is kept and an error message is shown, so nothing is left half-deleted in a way that loses the master.
- Hiding (eye icon) stays available as the non-destructive option.

## Technical details
- New `deletePattern` server function in `src/lib/patterns.functions.ts` using `requireSupabaseAuth` + `has_role` admin check (same pattern as `setPublished`); input `{ id: uuid }`.
- Reads `pattern_masters.storage_path`, removes it from the `apod-masters` bucket, then deletes rows from `pattern_palette_mappings`, `pattern_masters`, `patterns`.
- Migration: first verify existing policies; add admin-only `DELETE` RLS policies (via `has_role(auth.uid(),'admin')`) on `patterns`, `pattern_masters`, `pattern_palette_mappings`, and on `storage.objects` for bucket `apod-masters` where missing, plus `GRANT DELETE` to `authenticated`.
- `src/routes/_authenticated/admin.tsx`: add Trash button with an AlertDialog confirmation, invalidate queries after delete, show status message.
- Verify end-to-end as the admin account: delete a test pattern, confirm it is gone from admin, home page and storage.
