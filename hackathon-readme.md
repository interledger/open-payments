# Style Guide as a Skill: AI-assisted docs contributions

**Branch:** `hackathon/style-guide-reviewer`  
**Presented by:** Brad Dow, Interledger Foundation  
**Hackathon:** December 2026 — ILF internal AI upskilling event

---

## What this is

A Claude Code Agent Skill that packages the Open Payments style guide as executable AI instructions, plus a GitHub Action that runs the reviewer automatically on any PR when a maintainer adds the `docs-review` label.

The goal: help developers contributing docs PRs get style feedback without waiting for a writer to review.

**Writers approve everything.** The reviewer only suggests.

---

## Project files

| File | What it is |
|------|-----------|
| [.claude/skills/style-guide-review/SKILL.md](.claude/skills/style-guide-review/SKILL.md) | The skill — style rules distilled from the Notion style guide, packaged for Claude Code |
| [docs/CLAUDE.md](docs/CLAUDE.md) | Scoped config — 2 lines that auto-apply the skill whenever a fresh agent writes or edits docs pages |
| [.github/workflows/style-guide-review.yml](.github/workflows/style-guide-review.yml) | GitHub Action — runs the reviewer on labeled PRs |
| [eval/pairs/](eval/pairs/) | Before/after file pairs extracted from real PRs for scoring (9 pairs) |
| [eval/scoring/round-1.md](eval/scoring/round-1.md) | Round 1 scoring (2 pairs, initial pass) |
| [eval/scoring/round-2.md](eval/scoring/round-2.md) | Round 2 scoring (9 pairs, includes Vale overlap analysis and cost estimate) |

---

## How the GitHub Action works

1. A developer opens a docs PR
2. A maintainer (writer) adds the `docs-review` label
3. The action triggers, runs the skill against changed `.mdx` files
4. Claude posts one summary PR comment listing all findings with line numbers and suggested text
5. The writer reviews the suggestions alongside the PR diff and acts on them

Note: the current implementation posts a single summary comment. Inline GitHub suggestions (one-click accept) are the next step and require the GitHub Reviews API — out of scope for the hackathon.

**Security design:**
- Trigger: `pull_request: labeled` only — not automatic, requires maintainer action
- No `pull_request_target` — secrets are never exposed to PR code
- Permissions: `contents: read`, `pull-requests: write` only
- Requires `ANTHROPIC_API_KEY` secret in repo settings (maintainer-managed)
- Cost guards: `timeout-minutes: 10`, `--max-turns 12` (in `claude_args`), concurrency lock per PR
- File list comes from `git diff` on the contributor's branch, filtered to `.mdx` files under `docs/src/content/docs/`. The path filter plus the label gate keep the attack surface small, but file names are contributor-controlled — not purely internal.

**Known limitation — fork PRs:**
GitHub does not pass repository secrets to `pull_request` workflows triggered by fork PRs. Outside contributors almost always open PRs from forks, so the reviewer won't have an API key on exactly those PRs. Same-repo branches work fine (the demo runs on a same-repo branch). A safe pattern for fork PRs (using `workflow_run` or a trusted reviewer bot) is future work — the security trade-offs deserve a proper review before shipping.

---

## How to use the skill manually (Claude Code)

Invoke the skill at any time in this repo:

```
/style-guide-review
```

Then tell it what to review: a file path, a PR URL, or a paste of text.

---

## Using it while writing

`docs/CLAUDE.md` is a 2-line scoped config that tells any fresh Claude Code session to follow the skill rules whenever it creates or edits pages in the `docs/` directory. No explicit invocation needed — the agent picks up the rules automatically and applies them while drafting.

Demo: open a fresh `claude` session, ask it to draft a new guide page. It finds `docs/CLAUDE.md`, checks its own draft against all 8 Blockers proactively, and passes. Same rules, zero extra steps.

---

## Eval methodology

The eval set is built from real PRs: developer contributions (BEFORE) vs. the fixed versions after the writer's review (AFTER).

| Pair | Before | After | Type |
|------|--------|-------|------|
| grant-continue | `61650d01` PR #745 | `55e1eed6` DOC-64 | violations |
| grant-revoke | `61650d01` PR #745 | `55e1eed6` DOC-64 | violations |
| grant-create-incoming | `61650d01` PR #745 | `55e1eed6` DOC-64 | violations |
| grant-create-outgoing | `61650d01` PR #745 | `55e1eed6` DOC-64 | violations |
| incoming-create | `61650d01` PR #745 | `55e1eed6` DOC-64 | violations |
| outgoing-create | `61650d01` PR #745 | `55e1eed6` DOC-64 | violations |
| quote-create | `61650d01` PR #745 | `55e1eed6` DOC-64 | violations |
| outgoing-grant-spent-amounts | `09b0a49` PR #841 | `aa38e388` PR #857 | nearly clean |
| incoming-get-clean | current HEAD | same | clean/false positive test |

See [eval/scoring/round-2.md](eval/scoring/round-2.md) for full results including Vale overlap analysis and cost per run.

---

## Setup required

To run the GitHub Action in a repo, a maintainer needs to:

1. Add an `ANTHROPIC_API_KEY` secret to the repo settings
2. Create a `docs-review` label in the repo's Labels settings

The skill works immediately for anyone with Claude Code installed in this repo — no setup needed.

---

## Eval results summary

| Metric | Eval set (9 pairs, tuned on) | Held-out (6 files, never seen) |
|--------|:--:|:--:|
| Files reviewed | 9 | 6 |
| True positives | 27 ¹ | 0 ² |
| Recall | 79% (27 of 34) | N/A ² |
| False positives | 0 | 0 |
| FP rate | 0% | 0% |

| Metric | Value |
|--------|-------|
| Vale flags on 10 writer-approved pages | 31 (1 real issue — a typo) |
| Skill flags on same 10 pages | 0 |
| Pre-existing Blockers found (bonus) | 1 (CodeBlock import in production `identity/grants.mdx`) |
| Cost per PR review | ~$0.20 (~81 seconds) |
| Drafting with Claude Code | No API cost |
| Cost at 100 reviews a year | ~$20 |

¹ TS tab label rule confirmed and restored after checking with the team. `TypeScript/NodeJS` is the current standard; `TypeScript/JavaScript` is the legacy label. Rule reinstated as a Blocker; Notion doc needs updating. TP count: 27 (26 from eval table + 1 PHP icon found post-eval); recall: 79% (27 of 34 in-scope violations).

² Held-out TPs are 0 because none of the three held-out PRs introduced structural MDX violations — this is correct behavior, not a miss. The skill passed cleanly on all 6 files. As a bonus, it surfaced a pre-existing `CodeBlock` import in a production identity page that every human reviewer had missed. See [eval/scoring/held-out.md](eval/scoring/held-out.md) for full detail.

See [eval/scoring/round-2.md](eval/scoring/round-2.md) and [eval/scoring/clean-pages-scan.md](eval/scoring/clean-pages-scan.md) for full details.

---

## What we learned / what's next

- Mechanical style rules (missing `syncKey`, missing `wrap`, deprecated component imports) are reliable signal — 0 false positives on clean pages
- On 10 writer-approved pages, Vale raised 31 flags (1 real issue — a typo); the skill raised 0. Vale checks prose and spelling; the skill checks MDX structure. Vale is mostly switched off in this project because of the noise.
- The 2 FPs from round 2 came from one over-specified rule (icon value); softening it dropped FPs to zero
- The eval revealed an **inconsistency in the style guide itself**: Notion showed `TypeScript/JavaScript` as the standard, but production practice had moved to `TypeScript/NodeJS` (after the open-payments-node repo was created). The team confirmed `TypeScript/NodeJS` is current; Notion needs updating. The tool surfaced a real guide inconsistency, not just contributor errors.
- **Writing flow:** `docs/CLAUDE.md` (2 lines) causes a fresh agent to pick up all 8 rules automatically without being asked — the most surprising result. The agent checked its own draft against the skill and passed.
- Editorial decisions (restructure the lead paragraph) are intentionally out of scope
- **Known misses (false negatives):** unused imports (e.g. Tooltip present but unused)

**Next steps (priority order):**
- Bring the skill to Rhyza and other Interledger repos
- **Skill–Notion sync:** generate the rules section from the canonical Notion source automatically
- **Inline suggestions:** one-click accept via the GitHub Reviews API
- **Fork PR support:** safe trigger pattern for outside contributors (needs Stephan/Tadej)

## Style guide decisions (resolved during hackathon)

1. **TypeScript tab label:** `TypeScript/NodeJS` is the current standard. `TypeScript/JavaScript` predates the open-payments-node repo and is now legacy. Skill enforces `TypeScript/NodeJS`. Notion doc needs updating.
2. **Lead with API link:** The opening sentence pattern was already in the pages before DOC-64 — not an intentional edit pattern. Not added as a rule.
