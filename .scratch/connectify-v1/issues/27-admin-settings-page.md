# 27: Admin settings page

**What to build:** Admins change the Validated thresholds, Starred Survivor thresholds, Trending weights and related-Problems minimum score from a settings page.

**Blocked by:** 06, 11, 18, 21

**Status:** done

- [x] Settings page lists all settings with current values; admin-only
- [x] Changes take effect without a redeploy
- [x] Invalid values refused
- [x] Domain tests cover: admin-only, change applies to derived results

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `/admin/settings` (admin-only) over `changeSetting` in `src/core/admin.ts`; changes apply on the next request. Tests: `admin.test.ts` (refusals, invalid values, and a changed threshold changing Validated).
