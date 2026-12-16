# Eval round 1 — scoring pass

**Date:** 2026-12-15  
**Skill version:** `.claude/skills/style-guide-review.md` (initial draft)  
**Pairs evaluated:** `grant-continue`, `grant-revoke`  
**Method:** Manually applied skill rules to `before.mdx`, then compared to `after.mdx` (Melissa's edits).

---

## grant-continue

### Source commits
- BEFORE: `61650d01` — PR #745 (koekiebox, Java SDK docs pass)
- AFTER: `55e1eed6` — DOC-64 (#803, Melissa)

### What the skill catches (true positives)

| # | Rule triggered | Location in before.mdx | Melissa's fix |
|---|---|---|---|
| 1 | "individual" → "user" | Line 13: "require an individual" | Changed to "require a user" |
| 2 | "individual" → "user" | Line 15: "After the individual approves" | Removed sentence, restructured |
| 3 | Missing `syncKey` on `<Tabs>` | `<Tabs>` with no syncKey attribute | Added `syncKey="langs"` |
| 4 | Code block missing `wrap` | Go tab: ` ```go ` | Changed to ` ```go wrap ` |
| 5 | `CodeBlock` import flagged for phasing out | Line 3: `import { CodeBlock, LinkOut }` | Removed (unused import) |

**Catch rate: 5/5 style violations correctly identified**

### What the skill misses (false negatives)

These are things Melissa changed that the skill has no rule for:

| # | What changed | Why not in skill |
|---|---|---|
| 1 | Lead paragraph restructured to open with API link | No "lead with API link" rule for SDK pages |
| 2 | `<LinkButton>` per-tab → shared `<TsButton />`, `<RustButton />` etc. partials | These button partials were created in DOC-64; not a pre-existing rule |
| 3 | Stale partial import paths updated (`/src/partials/` → `/src/content/docs/partials/`) | No rule about partial path structure |
| 4 | Tab label changed: `TypeScript/JavaScript` → `TypeScript/NodeJS` | No rule (style guide template shows the old label) |
| 5 | Tab icon changed: `seti:javascript` → `node` | No rule about which icon to use for the TS tab |
| 6 | .NET tab added (was missing entirely) | No rule requiring all 6 language tabs |
| 7 | `Badge text="Authenticated client required"` added before Tabs | No rule for this badge on SDK pages |
| 8 | `interact_ref` field name added to prose | Editorial decision, not a style rule |
| 9 | `ChunkedSnippet` → inline code (substantial rewrite) | Correctly grandfathered by skill |

**Miss count: 9 (but 7 of these are structural/editorial decisions, not style violations)**

### False positives (skill flags something Melissa kept)

None for this pair. Every flag maps to something Melissa changed.

### syncKey value discrepancy

**Bug in skill:** The skill says `syncKey="lang"` but the actual convention in this repo is `syncKey="langs"` (plural). Needs to be corrected in the skill.

---

## grant-revoke

### Source commits
- BEFORE: `61650d01` — PR #745 (koekiebox)
- AFTER: `55e1eed6` — DOC-64 (#803, Melissa)

### What the skill catches (true positives)

| # | Rule triggered | Location in before.mdx | Melissa's fix |
|---|---|---|---|
| 1 | Missing `syncKey` on `<Tabs>` | `<Tabs>` with no attribute | Added `syncKey="langs"` |
| 2 | Code block missing `wrap` | Go tab: ` ```go ` | Changed to ` ```go wrap ` |
| 3 | `CodeBlock` import flagged | Line 3 import | Removed |
| 4 | Title change: "Revoke" → "Cancel" | Frontmatter title | Changed title to "Cancel a grant request" |

Wait — #4: The page title changed from "Revoke a grant request" to "Cancel a grant request". The skill has no rule about terminology for grant operations. This is a terminology correction (the API operation is DELETE, the concept is "cancel") but it's not in the style guide. Removing from true positives.

**Corrected catch rate: 3/4 (title change is not in scope for the skill)**

### What the skill misses (false negatives)

Same pattern as grant-continue: structural/editorial changes dominate.

| # | What changed | Why not in skill |
|---|---|---|
| 1 | Title "Revoke" → "Cancel" (aligns with API spec) | No rule; spec-sourced terminology |
| 2 | Lead paragraph restructured to open with API link | Same as grant-continue |
| 3 | `<LinkButton>` per-tab → shared button partials | Same as grant-continue |
| 4 | Stale partial paths | Same as grant-continue |
| 5 | Tab label and icon changes | Same as grant-continue |
| 6 | .NET tab added | Same as grant-continue |
| 7 | Badge added before Tabs | Same as grant-continue |

---

## Summary

| Metric | grant-continue | grant-revoke | Combined |
|---|---|---|---|
| True positives | 5 | 3 | 8 |
| False negatives (style) | 1 (syncKey value) | 1 (syncKey value) | 1 unique |
| False negatives (editorial/structural) | 8 | 7 | ~8 unique |
| False positives | 0 | 0 | 0 |

**Key insight:** The skill reliably catches mechanical style violations (missing syncKey, missing wrap, wrong terminology, deprecated imports). It correctly skips code accuracy. It misses editorial/structural decisions by design — those require writer judgment and shouldn't be flagged automatically anyway.

**Signal vs. noise ratio: high.** No false positives in round 1.

---

## Skill fixes needed before round 2

1. **syncKey value:** Change `syncKey="lang"` → `syncKey="langs"` in the skill rules
2. **TypeScript tab label:** Update label convention from `TypeScript/JavaScript` to `TypeScript/NodeJS` (matches actual current pages)
3. **TypeScript tab icon:** Update from `seti:javascript` to `node`
4. **Consider adding:** "Lead with API link" rule for SDK pages (lead sentence should link to the API endpoint)
5. **Consider adding:** Badge for "Authenticated client required" on SDK pages that require auth

---

## Next steps

- Fix items 1–3 (mechanical, low risk)
- Decide on items 4–5 with Melissa (editorial judgment calls, should not be automated without agreement)
- Run round 2 against `incoming-create` and `outgoing-create` for broader coverage
- Build the GitHub Action (Wednesday task)
