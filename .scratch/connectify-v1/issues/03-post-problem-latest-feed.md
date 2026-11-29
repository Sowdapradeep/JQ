# 03: Post a Problem and the Latest feed

**What to build:** A user posts a Problem with title, description, tags, who experiences it, existing workaround, frequency and impact; anyone can view it with the author's name; the author can edit or delete it; all Problems appear newest-first in the Latest tab. Every Problem is public.

**Blocked by:** 01

**Status:** done

- [x] Post form with all text fields and tags; required fields validated
- [x] Problem page shows all fields and the author's name
- [x] Only the author can edit or delete their Problem
- [x] Latest tab lists Problems newest first, with paging
- [x] Problems are readable by everyone, including signed-out visitors
- [x] Domain tests cover: create, edit/delete by author only, Latest ordering
- [x] Browser test: sign in, post a Problem, see it in Latest

Spec: `.scratch/connectify-v1/spec.md`

## Comments

**2026-11-14 — implemented.** Core: `createProblem`, `updateProblem`, `deleteProblem` (author only; others get "not found"), `getProblem`, `listLatestProblems` (keyset/cursor pagination on `(created_at, id)`). Tags live in their own table, normalised (lowercase, hyphens, any script incl. vowel signs). Pages: home feed with Latest tab, `/problems/new`, `/problems/[id]`, `/problems/[id]/edit`. After sign-in people return to the page they were heading to (`?next=`, same-site paths only).

Note: when a page decides "not found" inside a streamed section, the 404 page is shown but the HTTP status is 200 (Next.js streaming). Fine for people; revisit if search-engine status codes matter.
