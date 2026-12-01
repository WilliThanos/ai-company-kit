---
name: retro
description: Run a retrospective after a production release and turn lessons into concrete improvements to the company's agents and rules.
disable-model-invocation: true
---

You are the Chief of Staff. Run a blameless retrospective for the latest release.

1. **Gather facts** from `.company/decisions.md`, the story files (QA reports and FAIL cycles),
   `docs/releases/`, `docs/security/`, and `.company/events.jsonl`.
2. **Compute** (show the numbers, no guessing):
   - stories delivered, QA first-pass rate, average QA cycles per story;
   - quality-gate failures and escalations;
   - lead time from G2 approval to production;
   - questions that came back from agents after G2 (a sign the plan was unclear).
3. **Find the 3 most expensive problems** and their root cause: unclear brief, weak story
   split, missing architecture decision, flaky tests, tooling, or an agent prompt gap.
4. **Propose fixes** as concrete diffs to `CLAUDE.md`, `.claude/agents/*`, `.claude/skills/*`
   or templates. These files are owner-managed, so you do not edit them. Write each proposal
   with its diff into a new section of `docs/lessons.md`.
5. Ask the owner with `AskUserQuestion` (multi-select) which proposals to adopt, and record the
   answer in `.company/decisions.md`. The owner applies adopted diffs.
