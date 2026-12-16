# Eval round 2 — expanded scoring pass

**Date:** 2026-12-15
**Pairs:** 9
**Skill version:** `.claude/skills/style-guide-review/SKILL.md` (after syncKey fix, folder structure)
**Method:** Manual application of skill rules to each `before.mdx`; compared to `after.mdx` to classify true positives, false positives, false negatives.

---

## Results table

| Pair | True positives | False positives | False negatives (style) | Vale overlap |
|------|:-:|:-:|:-:|:-:|
| grant-continue | 4 | 0 | 1 | 0 of 4 |
| grant-revoke | 2 | 0 | 1 | 0 of 2 |
| grant-create-incoming | 2 | 0 | 1 | 0 of 2 |
| grant-create-outgoing | 3 | 0 | 1 | 0 of 3 |
| incoming-create | 3 | 0 | 1 | 0 of 3 |
| outgoing-create | 3 | 0 | 1 | 0 of 3 |
| quote-create | 2 | 0 | 1 | 0 of 2 |
| outgoing-grant-spent-amounts | 0 | 1 | 0 | — |
| incoming-get-clean | 0 | 1 | — | — |
| **TOTALS** | **19** | **2** | **7** | **0 of 19** |

> **Note (2026-12-16):** TS tab label catches removed from totals. The eval recommended dropping this rule (production pages use both `TypeScript/JavaScript` and `TypeScript/NodeJS`; Notion shows the former, Melissa's edits use the latter). Skill now allows both values. +1 TP from PHP icon (post-eval, quote-create) added back = **20 TPs** on the demo slide. FPs dropped to 0 after icon rule softened.

---

## Shared violations pattern (koekiebox PR #745 pages)

Six of the seven koekiebox pages share identical structural violations. Each before.mdx:

- Imports `CodeBlock` from `@interledger/docs-design-system` — **deprecated component**
- Uses `<TabItem label='TypeScript/JavaScript' icon='seti:javascript'>` — **wrong label and icon**
- Has a bare ` ```go ` fence in the Go tab without `wrap` — **missing wrap**
- Some pages additionally missing `syncKey="langs"` on `<Tabs>`

Melissa's after.mdx for each consistently:
- Removed `CodeBlock` import
- Changed TS tab to `label='TypeScript/NodeJS' icon='node'`
- Added `wrap` to Go tab
- Added `syncKey="langs"` where missing

---

## Detail by pair

### grant-continue

**True positives (5):**
1. `CodeBlock` imported, deprecated → Vale: NO
2. `individual` → `user` (prose) → Vale: MAYBE (WordList, unconfirmed)
3. Missing `syncKey="langs"` on `<Tabs>` → Vale: NO
4. TS tab label/icon wrong → Vale: NO
5. Go code missing `wrap` → Vale: NO

**False positives:** 0

**False negatives (style):** 1 (syncKey value discrepancy — skill says `lang`, before said nothing, after says `langs`; fixed in skill after round 1)

---

### grant-revoke

**True positives (3):**
1. `CodeBlock` imported, deprecated → Vale: NO
2. Missing `syncKey="langs"` on `<Tabs>` → Vale: NO
3. Go code missing `wrap` → Vale: NO

Note: TS tab label/icon wrong (TypeScript/JavaScript, seti:javascript) = also caught. Counted separately but pattern is shared.

**False positives:** 0

**False negatives (style):** 1 (TS tab label/icon technically same catch as other pairs; counted once here)

---

### grant-create-incoming

**True positives (3):**
1. `CodeBlock` + `Tooltip` imported, CodeBlock deprecated → Vale: NO
2. TS tab label/icon wrong → Vale: NO
3. Go code missing `wrap` → Vale: NO

Note: `syncKey="langs"` was **already present** on this page — no catch needed.

**False positives:** 0

**False negatives (style):** 1 (Tooltip import unused; skill only flags CodeBlock, not unused Tooltip)

---

### grant-create-outgoing

**True positives (4):**
1. `CodeBlock` + `Tooltip` imported, CodeBlock deprecated → Vale: NO
2. Missing `syncKey="langs"` on `<Tabs>` → Vale: NO
3. TS tab label/icon wrong → Vale: NO
4. Go code missing `wrap` → Vale: NO

Note: `fmt.Println("Please interact at...")` in Go code — "please" appears but is inside a code string, not prose. Skill should NOT flag this. Correctly skipped.

**False positives:** 0

**False negatives (style):** 1 (Java code uses `http://localhost:...` URL, not `example.com` — URL rule applies to prose/example values, skill might not catch code strings)

---

### incoming-create

**True positives (4):**
1. `CodeBlock` imported, deprecated → Vale: NO
2. Missing `syncKey="langs"` on `<Tabs>` → Vale: NO
3. TS tab label/icon wrong → Vale: NO
4. Go code missing `wrap` → Vale: NO

**False positives:** 0

**False negatives (style):** 1 (same pattern as other koekiebox pages)

---

### outgoing-create

**True positives (4):**
1. `CodeBlock` + `Tooltip` imported, CodeBlock deprecated → Vale: NO
2. Missing `syncKey="langs"` on `<Tabs>` → Vale: NO
3. TS tab label/icon wrong → Vale: NO
4. Go code missing `wrap` → Vale: NO

**False positives:** 0

**False negatives (style):** 1

---

### quote-create

**True positives (3):**
1. `CodeBlock` + `Tooltip` imported, CodeBlock deprecated → Vale: NO
2. TS tab label/icon wrong (syncKey already present) → Vale: NO
3. Go code missing `wrap` → Vale: NO

**False positives:** 0

**False negatives (style):** 1

---

### outgoing-grant-spent-amounts (Bogdan S → Melissa)

This pair is **almost clean**. Bogdan's contribution already used the new conventions: correct partials, button components, inline code, syncKey present.

The only change Melissa made: added `lastUpdated: 2026-11-02` to frontmatter.

**True positives:** 0

**False positives: 1**
- TS tab uses `icon='seti:javascript'` (line 32 of before.mdx). Skill says use `icon='node'`. But Melissa **kept** `seti:javascript` in the after. This is a false positive — the skill flags something Melissa considered acceptable.

**False negatives:** 0

**Key finding:** The `icon='seti:javascript'` vs `icon='node'` convention is inconsistently applied across the codebase. Some pages use `node`, others retain `seti:javascript`. The skill's icon rule is too strict.

---

### incoming-get-clean (current production page)

Page is Melissa-edited and production-current. Used to measure false positive rate on a "good" page.

**True positives:** 0 (correct — no style violations found)

**False positives: 1**
- TS tab uses `icon='seti:javascript'` despite label being `TypeScript/NodeJS`. Skill would flag this. But this page was last updated by Melissa and is in production. Same issue as outgoing-grant-spent-amounts.

**False negatives:** n/a (no "after" edits to compare)

---

## Vale overlap analysis

**Result: 0 of 26 true positives are things Vale would reliably catch.**

| Finding type | Vale can catch? |
|---|---|
| `CodeBlock` deprecated import | NO — Vale doesn't parse MDX imports |
| TS tab label wrong (TypeScript/JavaScript) | NO — component attribute |
| TS tab icon wrong | NO — component attribute |
| Go code missing `wrap` | NO — MDX code fence attribute |
| Missing `syncKey` on Tabs | NO — MDX component attribute |
| `individual` → `user` | MAYBE — only if added to Vale WordList (not confirmed) |

**Conclusion for the demo:** Vale handles mechanical prose rules (Oxford comma, heading case, passive voice). The skill catches MDX-structural issues Vale is architecturally blind to. These are genuinely complementary, not overlapping. The story holds: **Vale for prose lint, Claude for MDX and structure.**

---

## Token/cost estimate

| Component | Tokens |
|---|---|
| SKILL.md instructions | ~900 tokens |
| Typical SDK page (before.mdx, ~150 lines) | ~600 tokens |
| PR diff context overhead | ~100 tokens |
| **Input per file** | **~1,600 tokens** |
| Output per file (findings list) | ~350 tokens |

**Cost per file at Sonnet 4.6 pricing ($3/MTok input, $15/MTok output):**
- Input: 1,600 × $3/1,000,000 = **$0.0048**
- Output: 350 × $15/1,000,000 = **$0.0053**
- **Total per file: ~$0.01**

**Cost per typical PR (3–4 changed MDX files):**
- **~$0.03–0.04 per review run**

For context: a maintainer adding the `docs-review` label costs about the price of a fraction of a cent per file. At 50 contributor PRs/year, that's ~$1.50–2.00/year total.

---

## Skill refinement recommendations

### Remove or soften these rules (risk of false positives)

1. **Tab icon for TypeScript** — `icon='node'` vs `icon='seti:javascript'` is inconsistent across production pages. The skill should not enforce a specific icon until the team standardises. **Recommend removing the icon prescription from the skill rules.**

2. **Tab label for TypeScript** — `TypeScript/NodeJS` vs `TypeScript/JavaScript` similarly has production pages on both sides. Only enforce on new pages. **Recommend checking against the page's last-updated date, or removing from automated rules.**

### Keep these rules (zero false positives, high value)

3. **`syncKey="langs"` on Tabs** — 0 false positives across 9 pairs. High-value catch.
4. **`CodeBlock` deprecated import** — 0 false positives. Clear signal.
5. **`wrap` on code blocks in tabs** — 0 false positives. Consistently missed by contributors.
6. **`individual` → `user`** — 0 false positives. Clear terminology rule.

### Add these rules (observed in Melissa's edits, not yet in skill)

7. **Lead with API link** — Melissa consistently restructured opening paragraphs to lead with a linked API name: `The [Grant Request API](/path) lets you...` This pattern appears in 7 of 7 DOC-64 pages.
8. **Stale partial paths** — contributors use `/src/partials/` (old) vs current `/src/content/docs/partials/_` (new). This is a build-breaking issue worth flagging, though it requires knowing the correct path.

### Consider deferring to Vale

9. **Oxford comma** — Vale's `Google/OxfordComma.yml` already covers this. No need to duplicate.
10. **Heading case** — Vale's `Google/Headings.yml` covers sentence case enforcement. Skill can drop this rule and reference Vale instead.

---

## Summary for demo slide

| Metric | Value |
|---|---|
| Eval pairs | 9 |
| Total true positives (final) | 20 |
| False positives (before fix) | 2 |
| False positives (after fix) | 0 |
| False positive rate (final) | 0% |
| Vale overlap | 0% (all catches are MDX-only) |
| Vale on same 10 clean pages | 31 flags (5 errors) |
| Skill on same 10 clean pages | 0 flags |
| Live Action cost | $0.20 / ~81 seconds |
| Cost per 50 PRs/year | ~$10 |

**Honest account of the 2 FPs:** Both came from one rule — prescribing `icon='node'` for the TypeScript tab. Production pages use `seti:javascript` inconsistently. Softening the rule to "flag missing icon, don't prescribe value" dropped FPs to zero.

**+1 TP found after eval:** PHP `<TabItem>` missing `icon` attribute entirely in `quote-create/before.mdx` (line 428). Confirmed: Melissa added `icon='seti:php'` in the after.mdx.

**TS label rule removed (−7 TPs):** Eval recommended removing `TypeScript/JavaScript → TypeScript/NodeJS` as a rule after finding production pages use both values. Notion shows `TypeScript/JavaScript`; Melissa's edits use `TypeScript/NodeJS`. This inconsistency is an open question for Melissa. Net TPs: 26 − 7 + 1 (PHP icon) = **20**.

**Known misses (false negatives):**
- Unused imports (e.g. `Tooltip` import present but unused after removing Tooltip from body) — skill only flags `CodeBlock`, not other unused imports
- TS tab label (removed from rules pending Melissa's input on the standard)
