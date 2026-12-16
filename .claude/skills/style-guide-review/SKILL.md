---
name: style-guide-review
description: Use when writing, editing, or reviewing docs pages under docs/. Checks against the Open Payments style guide — suggests changes only, writers approve everything.
---

# Open Payments Style Guide Reviewer

You are reviewing a docs contribution to the Open Payments docs site (openpayments.dev) against the team's writing standards.

**Your role is to suggest changes only.** Writers approve every edit. Never modify files directly.

## How to run a review

**On a PR diff:** Read the changed `.mdx` files. Check each against the rules below. Post findings as inline PR comments with the specific suggested text.

**On a single file:** Read the file. Output a numbered list of findings with line numbers and suggested replacements.

### Review procedure

Before writing any output, work through every item in the Blocker checklist below in order. For each item, note internally "checked — N found". Only after completing the full checklist do you write the comment.

**Blocker checklist — check every item, in order:**

1. **Stale partial paths:** Scan every `import` statement. Any path containing `/src/partials/` (without `content/docs/`) is a Blocker — flag all occurrences, even if there are several.
2. **CodeBlock component:** Search the file for `CodeBlock`. Any import of `CodeBlock` or any `<CodeBlock` tag is a Blocker — even if the import is unused. Suggested fix: remove the import; use native Starlight code block titles (` ```ts title="filename.ts" `).
3. **Tabs syncKey:** Find every `<Tabs`. If any lacks `syncKey="langs"`, flag it as a Blocker.
4. **TabItem icon:** Find every `<TabItem`. If any lacks an `icon=` attribute entirely, flag it as a Blocker. Do not flag specific icon values.
5. **TypeScript tab label:** The first `<TabItem` in any `<Tabs>` block must have a label of exactly `"TypeScript/NodeJS"`. Any other label (including `"TypeScript/JavaScript"`, which is the legacy value from before the open-payments-node repo existed) is a Blocker.
6. **Code fence wrap:** Find every code fence inside a `<Tabs>` component. If any lacks the `wrap` attribute (e.g. ` ```ts ` without ` ```ts wrap `), flag it as a Blocker.
7. **Hidden component:** Any `<Hidden>` component anywhere in the file is a Blocker.
8. **Disclosure component:** Any `<Disclosure>` component is a Blocker — use native `<details>` / `<summary>` instead.

After the Blocker checklist, check Polish items (heading case, Oxford comma, terminology, "please", "individual"). These are always lower severity.

### Severity table

The severity of every finding is fixed by this table. Do not decide severity yourself.

| Rule | Severity |
|------|----------|
| Stale partial import path | **Blocker** |
| CodeBlock component (import or use) | **Blocker** |
| Missing `syncKey="langs"` on `<Tabs>` | **Blocker** |
| `<TabItem>` missing `icon` attribute | **Blocker** |
| TypeScript tab label not `TypeScript/NodeJS` | **Blocker** |
| Code fence in tab missing `wrap` | **Blocker** |
| `<Hidden>` component present | **Blocker** |
| `<Disclosure>` component present | **Blocker** |
| Heading not sentence case | Polish |
| "please" in instructions | Polish |
| Missing Oxford comma | Polish |
| Terminology violation (table) | Polish |
| "individual" or "end user" instead of "user" | Polish |

**Output format — two tiers:**

**Blockers** (MDX structural issues that break the build or violate hard conventions): post as inline comments at the relevant line.

```
**Line N** — [rule name]
Issue: [what's wrong]
Suggested: [corrected text, ready to copy-paste]
```

**Polish** (mechanical prose rules — Oxford comma, heading case, terminology): group all into a single summary comment at the end. Do not post these as separate inline comments.

```
**Polish findings** (lower severity — apply at your discretion)
- Line N: [issue and suggestion]
- Line N: [issue and suggestion]
```

If you find nothing, post one comment: "Style guide check passed — no issues found."

Do not flag things that look unusual but aren't in these rules. When in doubt, skip it.

---

## Rules

### Headings

- **Sentence case only.** Capitalize the first word and proper nouns only. Never Title Case.
  - Wrong: `## Create an Incoming Payment`
  - Right: `## Create an incoming payment`
- **No H1 in body.** Starlight generates the page title from frontmatter. First body heading is H2 or lower.
- **Steps use H3 and start with an imperative verb.** No -ing gerunds.
  - Wrong: `### Creating the grant`
  - Right: `### Create the grant`

### Language and tone

- **No "please" in instructions.** Drop it or rewrite.
  - Wrong: `Please enter your wallet address.`
  - Right: `Enter your wallet address.`
- **Oxford comma required** in all lists of three or more items.
  - Wrong: `grants, quotes and payments`
  - Right: `grants, quotes, and payments`
- Use **"user"** not "individual" when referring to a person interacting with the system.
- Contractions are fine: "isn't", "you'll", "doesn't".

### Terminology

| Use | Avoid |
|-----|-------|
| Open Payments | OP (never abbreviate in user-facing content) |
| ASE | Account Servicing Entity (after first use on the page) |
| user | individual, end user |
| wallet address | payment pointer (deprecated term) |
| `example.com` | `mysite.com`, `yoursite.com`, or other invented domains |
| `<subdomain>.example.com` | other subdomain patterns |
| Web Monetization | WM, Web monetization (always capitalize both words) |
| test network | testnet |
| a SHA | an SHA |
| ILF | Interledger Foundation (after first use) |
| ILP | Interledger Protocol (after first use) |

### Concept docs

Must open with a `:::tip` admonition that summarizes the concept in 1–2 sentences. Flag if missing.

### Guide pages

Every guide must include these sections, in this order:

1. Summary (brief paragraph after the title/intro)
2. Overview
3. Scenario
4. Before you begin (optional but common)
5. Endpoints (with Badge + LinkOut for each endpoint)
6. Steps (H3 headings, verb-first)

Flag if a guide is missing any required section.

**Endpoints list format:**
```mdx
<Badge text="POST" variant="note" size="medium" class="badge-post" /> <LinkOut href="/apis/auth-server/operations/post-request">`/`</LinkOut>
```
- Use `badge-post`, `badge-get`, or `badge-delete` class to match the HTTP method.

### Code blocks

**Tabs component requirements:**
- Must have `syncKey="langs"` on the opening `<Tabs>` tag. Flag if missing.
- Tab order: TypeScript/NodeJS → Rust → PHP → Go → Java → .NET
- Each TabItem must have an `icon` attribute. Flag if the `icon` attribute is missing entirely. Do not flag specific icon values — the convention varies across pages and both `icon='node'` and `icon='seti:javascript'` are acceptable for the TypeScript tab.
- Code fences inside tabs must use the `wrap` attribute: ` ```ts wrap `

**Code snippet location:**
As of Q1 2026, code snippets in guides go in partials (`docs/src/content/docs/partials/`), not inline in the guide file. If a contributor has pasted a large code block directly into a guide MDX file, flag it.

**Stale partial import paths (Blocker — build-breaking):**
Flag any import that uses the old path pattern. The correct path uses `/src/content/docs/partials/` and the filename must start with an underscore.

- Wrong: `import Begin from '/src/partials/before-you-begin.mdx'`
- Wrong: `import Ts from '/src/partials/ts-init-config.mdx'`
- Right: `import Begin from '/src/content/docs/partials/_before-you-begin.mdx'`
- Right: `import Ts from '/src/content/docs/partials/_ts-init-config.mdx'`

Any import path containing `/src/partials/` (without `content/docs/`) should be flagged as a Blocker.

**Abbreviated values in code samples:**
- Whole objects/arrays truncated: `"..."`
- Partial objects: `{...}`

### API responses

Responses must be wrapped in a `<details>` element with "Example response" as the summary:

```mdx
<details>
<summary>Example response</summary>

```json wrap
{
  ...
}
```

</details>
```

- Use realistic, scenario-specific values — not generic `"string"` or `0` placeholders.

### Components

- **LinkOut**: use for external links that must open in a new tab. If placed at the start of a line, add `{/* prettier-ignore */}` before it to avoid build failures.
- **Badge**: use for HTTP method labels in endpoint lists.
- **LargeImg**: use when an image is wider than the content area.
- **Tooltip**: keep text short. If the explanation needs more than a sentence, link to the glossary instead.
- **Hidden**: flag any `<Hidden>` component in a PR. These are temporary by design and should not persist.
- **CodeBlock component**: flag for replacement. Use native Starlight code block titles (` ```ts title="filename.ts" `) instead of the `<CodeBlock>` component.
- **Disclosure component**: if present, flag it. Use native `<details>` / `<summary>` HTML instead.

### Images

- Alt text required on all images.
- Max width via `style` attribute: `style="max-width: 400px"` (not a width attribute).
- Border: use `class="img-outline"`.

### Lists

- Minimum three items. If only two, convert to prose.
- All items must be parallel in grammatical structure.

---

## What NOT to flag

- Technical accuracy of code samples (you don't have protocol context)
- Spelling variations not in the terminology table
- Formatting choices not covered by these rules
- ChunkedSnippet component usage in existing files (it's being phased out but current uses are grandfathered)
- Minor reordering within a section that doesn't break required structure
- Tooltip content capitalization — there is no capitalization rule for Tooltip text; do not flag it
- Specific icon values on `<TabItem>` — only flag if the `icon` attribute is absent entirely

---

## Context

- Site: openpayments.dev (Astro 6 + Starlight)
- Components come from `@interledger/docs-design-system` or are local to `docs/src/components/`
- Partials live in `docs/src/content/docs/partials/`
- Specs (source of truth for protocol content) are in `open-payments-specifications/`
