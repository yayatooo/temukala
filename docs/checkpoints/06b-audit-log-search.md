# 06b · Audit log search

- **Status:** ✅ Done (Yato UAT passed 2026-12-07)
- **Lane:** A · **Depends on:** M5, M5a · **Before:** M6

## Requirement (Yato, 2026-12-07)
Keep the audit log on in production (PRD ADM-07). Fetch only recent entries: pagination (50 per page, already since M5) plus a search bar, so admins find what they need without loading old entries.

## Tasks
- [x] Search by the target customer's name or email, the actor's name or email, the target invitation's owner, or the invitation slug (case-insensitive; `%` and `_` literal)
- [x] Filter by one action type; combinable with search
- [x] Search, filter and page in the URL (shareable); a changed filter starts at page 1; invalid values fall back
- [x] Shared `SearchForm` (customers and audit), `containsText` (LIKE escaping) shared by both services
- [x] Tests: search by name/email/slug/actor, owner-of-invitation matches, action filter, `%` literal, pagination of search results
- [x] Review (approved after 3 re-review rounds)
- [x] Yato UAT · merge

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-07 | Implemented; code-review (approve after 1 required) + ui-audit fixed: only the search field remounts (select keeps keyboard focus), clearing the field resets, results announced, grouped actions, paging test proves newest-first order. Mutation: owner join, LIKE escaping, action filter killed; rowid tie-break survives (SQLite's created_at index already yields rowid order; kept as a guarantee) | 89b6343 + fixes |
| 2026-12-07 | Re-reviews: clear button instead of reset-on-empty (Backspace lost focus); SearchForm controlled and never remounted (focus stays after Enter and clear, also on the customers page); live region always mounted; `maxLength` = schema limit via `SEARCH_QUERY_MAX_LENGTH`. Final review: approve | 8d0b998, 13609ad, 66f5f8f + follow-up |
| 2026-12-07 | Gate strict green on e2155e5 (clean worktree); Yato UAT passed; merged to main | (merge) |
