# 10: Follows and personalised feed

**What to build:** Users can follow other users and tags, see who they follow and who follows them, and get a For-you feed tab ranked by their skills, interests, followed users and followed tags.

**Blocked by:** 02, 03

**Status:** done

- [x] Follow/unfollow users and tags
- [x] Profile shows following and followers
- [x] For-you tab ranks Problems using skills, interests, followed users and tags
- [x] Users with no follows still get a sensible For-you feed from skills and interests
- [x] Domain tests cover: follow/unfollow, For-you includes followed authors and tags first

Spec: `.scratch/connectify-v1/spec.md`

## Comments

- `src/core/follows.ts` (user and tag follows, For-you ranking, profile lists). Screens: `/for-you`, `/people/[id]`, `/tags/[name]`, profile lists. For-you also shows new Solutions from people you follow (story 6). Tests: `follows.test.ts`, `gaps.test.ts`.
