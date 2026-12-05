---
name: decision-record
description: Draft, number, update, and supersede Architecture Decision Records (ADRs) in docs/decision/ with bidirectional lifecycle links. Use when making a technical trade-off, choosing an architecture, database, library, or infrastructure, deviating from an Accepted ADR, reversing or canceling a prior decision, or checking existing constraints before a design change.
---

# Decision Record

Record significant engineering decisions as Markdown ADRs under `docs/decision/`, aware of every prior decision and with bidirectional links when one replaces another.

Adapted from indrazm/personal-skills@f77783b `engineering-decision` (MIT); see `../LICENSE-THIRD-PARTY.md`.

## When to Use

- A technical, architectural, data-model, tooling, or dependency decision with real trade-offs
- Deviating from, superseding, deprecating, or canceling an existing ADR
- Before a design change, to check which Accepted ADRs constrain it

A conflict with an **Accepted** ADR is never resolved silently: stop and ask Yato, then record the outcome as a new ADR.

## Numbering: assigned at merge (Temukala rule)

Parallel agents draft ADRs at the same time, so numbers are **not** assigned while drafting.

1. **Draft:** `docs/decision/draft-<kebab-slug>.md`, heading `# NNNN: <Title>`, status `Proposed`. Link to it by its draft filename in the PR.
2. **At merge** (by whoever merges, on up-to-date `main`): assign the next free number, rename, and update the index and links.

```bash
bash .agents/skills/decision-record/scripts/adr.sh list
bash .agents/skills/decision-record/scripts/adr.sh new "Use Better Auth for sessions"
bash .agents/skills/decision-record/scripts/adr.sh number docs/decision/draft-use-better-auth-for-sessions.md
```

Numbers up to the value in `docs/decision/.reserved-until` are reserved for existing ADRs that are not imported yet (currently 0001–0010); `adr.sh` skips them. Import those files with their original numbers.

Use 4-digit zero-padded numbers and descriptive kebab-case slugs. Never reuse a number, including numbers of `Superseded`, `Deprecated`, or `Canceled` records.

## Status Values (strict)

- `Proposed` — under discussion; every draft starts here
- `Accepted` — in effect (only Yato accepts)
- `Superseded` — replaced by a newer ADR (must link forward)
- `Deprecated` — no longer recommended, pending replacement or removal
- `Canceled` — withdrawn or rejected (document why)

## Workflow

1. **Read existing decisions first:** `adr.sh list`, then read every Accepted, Proposed, or overlapping ADR in full. Do not contradict an Accepted ADR or re-propose a rejected option without new context.
2. **Decide the relationship:** does the new decision extend, supersede, deprecate, or cancel an existing one?
3. **Draft** with `adr.sh new "<title>"` and fill every section (`Context`, `Decision`, `Alternatives Considered`, `Consequences`) per `references/adr-template.md`. One decision per file.
4. **Bidirectional links:** in the new ADR set `Supersedes:` / `Related:`. In the prior ADR change only the status header (`Superseded by:` …) and add a one-line status note; never rewrite its rationale and never delete ADR files.
5. **Index:** add or update the entry in `docs/decision/README.md` (at merge, with the final number).

## Red Flags

- A decision that lives only in chat, a PR comment, or a code comment
- Writing an ADR without reading existing ones
- Picking a number while drafting
- A replaced decision still marked `Accepted`
- Deleting a superseded or canceled ADR
- Vague slugs (`draft-update.md`)
