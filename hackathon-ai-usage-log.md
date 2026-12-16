# AI usage log — Style Guide as a Skill

**Hackathon:** December 2026 — ILF internal AI upskilling event  
**Project:** `hackathon/style-guide-reviewer`

---

## Tools used

| Tool | Purpose |
|------|---------|
| Claude Code (CLI) | Main development environment throughout |
| Claude Sonnet 4.6 | Model running the skill in Claude Code and the GitHub Action |
| `anthropics/claude-code-action@v1` | GitHub Action runner for the automated PR reviewer |
| Vale | Compared against the skill as an alternative prose linter |

No paid SaaS beyond the Anthropic API (pre-approved by Stephan, $20 budget).

---

## What worked

**Skill-as-a-checklist approach.** Structuring the skill as a sequential Blocker checklist (8 items, in order) was more reliable than asking the model to "apply the style guide." The model works through every rule even when early checks dominate the output. Zero false positives on clean pages.

**Severity table beats model judgment.** Adding an explicit severity table (every rule mapped to Blocker or Polish) removed ambiguity. Before the table, severity varied across runs. After it, findings were consistent.

**Writing flow extension.** Adding `docs/CLAUDE.md` (a 2-line file pointing to the skill) caused a fresh agent session to pick up the style rules automatically — without being asked — and produce a compliant draft on the first try. No explicit invocation needed. This was the most surprising result of the hackathon.

**Eval on real PRs.** Using actual before/after PR snapshots (not synthetic test cases) made the eval meaningful. Findings map directly to real contributor mistakes and real writer corrections.

**Vale comparison.** Running Vale on the same 10 clean pages produced 31 flags; the skill produced 0. The overlap between the two tools was 0% — Vale catches prose issues, the skill catches MDX structure issues. Both are useful; neither replaces the other.

---

## What failed or needed fixing

**`max_turns` input on the GitHub Action.**  
Added `max_turns: 15` as a `with:` input to `anthropics/claude-code-action@v1`. The action logged "Unexpected input(s) 'max_turns'" and silently ignored it. The correct location is `claude_args: "--max-turns 12"`. The default SDK maxTurns (5) was running the whole time — the reviewer completed fine, but on a complex PR it might cut off. Fixed by moving the flag into `claude_args`.

**TS tab label oscillation.**  
The Notion style guide showed `TypeScript/JavaScript` as the standard tab label example. Production pages (and Melissa's corrections) used `TypeScript/NodeJS`. The skill initially allowed both, then dropped `TypeScript/NodeJS` as the Blocker, drifting the eval (27 TPs → 20). The source-of-truth conflict was resolved by asking Melissa directly: `TypeScript/NodeJS` is current; Notion is outdated. The rule was restored and the TP count returned to 27. Lesson: when the style guide and production practice disagree, ask — don't average.

**README on the wrong branch.**  
Several README updates (eval numbers, style guide decisions) were committed on the test branch (`hackathon/demo-test-quote-create`) where they were written, not on the base branch. The base branch README stayed behind. Fixed by copying the final README from the test branch to the base branch after the hackathon work completed.

**Clean page PR targeting main.**  
The first clean-page demo PR accidentally targeted `main` instead of `hackathon/style-guide-reviewer`. Six CI checks queued (normally only triggered on PRs to main). PR was closed and reopened targeting the correct base branch; the CI checks ran to completion on the original PR before the fix. Lesson: always check the base branch before opening a demo PR.

**"Lead with API link" misattribution.**  
The eval noted a consistent opening-sentence pattern across 7 pages (lead with the API reference link). This was counted as a potential style rule. Spot-checking the git diffs showed the opening lines changed between snapshot hashes, but those changes came from commits other than DOC-64 — not exclusively Melissa's edits. Pattern is real; it's not a documented rule. Not added to the skill.

---

## Rough cost

| Item | Cost |
|------|------|
| Live Action run (single PR, ~81 seconds, 5 turns) | $0.20 |
| Projected cost at 50 PRs/year | ~$10 |
| Development/eval API calls (estimated) | <$2 |

The $20 budget was not exceeded. Exact usage not confirmed (requires joining the Anthropic org; deferred to post-hackathon).

---

## Open items for after the hackathon

- Ask Stephan to rotate the API key
- Check actual API usage against the $20 budget (requires org access)
- Update Notion "Using the tabbed interface" section: `label="TypeScript/JavaScript"` → `label="TypeScript/NodeJS"`
- Fork PR support: GitHub doesn't pass secrets to `pull_request` workflows from forks — the reviewer won't work for outside contributors without a different trigger pattern (`workflow_run` or a trusted bot). Needs Stephan/Tadej input.
- Inline GitHub suggestions (one-click accept) require the Reviews API — not implemented
- Skill–Notion sync: rules are manually maintained; a production version would generate them from the canonical Notion source
