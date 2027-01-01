-- FOXIE art cover access notes, 2027-01-01.
-- Schema change is not required: locked /image is already denied by foxie-gallery-packs.
-- This file is a deploy checklist for the live function, which is not stored in the repo.
-- DO NOT apply as a destructive migration. There is nothing to CREATE/ALTER here.
--
-- Manual steps (Dashboard or CLI), after saving the current foxie-gallery-packs source:
-- 1. In GET asset/:pack/:art/cover, reuse the same entitlement check as /image.
-- 2. If the viewer is not entitled, return cover-soft or teaser bytes, or 403.
-- 3. Keep club checks on studio_private.club_memberships (starts_at/expires_at/tier)
--    and studio_private.vk_donut_grants. Do not treat shop_account_items as a purchase grant.
-- 4. Verify as guest that locked /cover is no longer a clear ~1600px webp.
--
-- See docs/art-protection.md and supabase/functions/foxie-gallery-packs/PATCH-cover-access.md.

SELECT 1;
