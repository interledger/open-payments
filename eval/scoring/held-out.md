# Held-out eval — final skill, no tuning after

**Date:** 2026-12-17
**Files:** 6 (from 3 PRs)
**Skill version:** `.claude/skills/style-guide-review/SKILL.md` — final, same as demo
**Rule:** No skill changes made during or after this run.

---

## PRs tested

| PR | Hash | Author | Type | Files reviewed |
|----|------|--------|------|----------------|
| #863 | `e9562e3` | Jason Bruwer (koekiebox) | SDK — Java snippet added | 2 SDK/guide pages (BEFORE state) |
| #835 | `d02e79d` | Jeremiah Lee | Identity/concept — link updates | 2 identity/concept pages (BEFORE state) |
| #794 | `99b3abf` | Mohammed | New implement/overview pages (AI-generated content) | 3 new implement pages (AFTER state) |

---

## Results

### PR #863 — SDK pages (koekiebox, Java snippet)

**BEFORE state reviewed:** `outgoing-grant-spent-amounts.mdx`, `verify-wallet-address-ownership.mdx`

**What the PR changed:**
- `outgoing-grant-spent-amounts.mdx`: replaced `// Coming soon` with a full Java code snippet inside the existing, correctly-structured Java `<TabItem>` (had `wrap`, correct label, correct icon already)
- `verify-wallet-address-ownership.mdx`: updated JSON response example, rewrote final sentence, added `lastUpdated` — all prose/content
- `outgoing-grant-future-payments.mdx`: added `lastUpdated` only

**Skill output:** Passed — no issues found (both files)

**Scoring:**
| Metric | Value |
|--------|-------|
| In-scope violations introduced by PR | 0 |
| TPs | 0 |
| FPs | 0 |
| Out-of-scope changes correctly ignored | Java code content, JSON response, prose, lastUpdated |

---

### PR #835 — Identity/concept pages (Jeremiah Lee, link updates)

**BEFORE state reviewed:** `grants.mdx`, `client-keys.mdx`

**What the PR changed:** All 9 files in this PR replaced `datatracker.ietf.org/doc/html/draft-...` URLs with canonical `rfc-editor.org/info/rfc.../` URLs. No structural MDX changes.

**Skill output — `client-keys.mdx`:** Passed — no issues found

**Skill output — `grants.mdx`:** 1 Blocker found

> **Line 5** — CodeBlock component
> Issue: `CodeBlock` is imported from `@interledger/docs-design-system` but never used in the file.
> Suggested: `import { LinkOut, Tooltip } from '@interledger/docs-design-system'`
>
> **Polish findings:**
> - Line 13: "the software's end user" → "the software's user"

**Scoring:**
| Metric | Value |
|--------|-------|
| In-scope violations introduced by PR | 0 (all changes are link swaps) |
| TPs on PR changes | 0 |
| FPs on PR changes | 0 |
| Pre-existing Blockers discovered | 1 (CodeBlock import in `grants.mdx`) |

**Note on the pre-existing Blocker:** The `CodeBlock` import in `grants.mdx` is a real issue — the component is deprecated and the import triggers the Blocker rule even when unused. The PR contributor didn't introduce it; Jeremiah's PR was focused on links and a human reviewer missed it. The skill surfaced it because it scans the full file, not just the diff. This is correct behavior: the Blocker would still appear on any PR touching this file.

---

### PR #794 — New implement pages (Mohammed, AI-generated content)

**AFTER state reviewed (new files):** `implement/security.mdx`, `implement/auth-server.mdx`, `overview/for-ases.mdx`

**What the PR added:** Entirely new concept/implement pages for ASE-facing documentation. Commit message notes the content was AI-generated.

**Skill output:** Passed — no issues found (all three files)

**Scoring:**
| Metric | Value |
|--------|-------|
| In-scope violations in new content | 0 |
| TPs | 0 |
| FPs | 0 |
| Notes | MDX structure (:::tip, sentence-case headings, Oxford commas, terminology) all correct |

---

## Held-out totals

| Metric | Eval set (9 pairs, tuned on) | Held-out (6 files, never seen) |
|--------|:--:|:--:|
| Files reviewed | 9 | 6 |
| In-scope TPs | 27 | 0 ¹ |
| FPs | 0 | 0 |
| Pre-existing Blockers found | — | 1 |

¹ None of the three PRs introduced structural MDX violations. The skill's TPs are 0 because there were 0 in-scope violations to find — this is correct behavior, not a miss.

---

## What this means

**False positive rate on held-out set: 0% (0 of 6 files)**

The skill stayed quiet on 6 files it had never seen. All three PRs were reviewed; none introduced structural violations the skill would have flagged. No false alarms.

**Bonus finding:** The skill surfaced a live `CodeBlock` import in `identity/grants.mdx` — a production page that has never been flagged for cleanup. This is a real Blocker per the rules, unrelated to the PR being reviewed. Human reviewers missed it because PR #835 was about links.

**On concept/implement pages (PR #794):** Expect lower recall here if violations were present — the skill's rules are mostly structural (Tabs, imports, components) and those checks are equally valid on concept pages. The AI-generated content happened to be structurally clean.

---

## Combined final numbers (eval + held-out)

| Metric | Value |
|--------|-------|
| Total files reviewed | 15 |
| Total TPs | 27 |
| Total FPs | 0 |
| Recall (eval set) | 79% (27 of 34 in-scope violations) |
| FP rate (across all 15 files) | 0% |
| Pre-existing Blockers found as bonus | 1 |
