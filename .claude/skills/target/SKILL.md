---
name: target
description: Start a new company target. Runs the intake interview with the owner, writes the brief, asks for Gate G0, then continues into assessment.
argument-hint: "[goal in one sentence]"
disable-model-invocation: true
---

The owner set a new target: **$ARGUMENTS**

You are the Chief of Staff. Run the intake. Do not write code and do not delegate yet.

If the argument is a file path (for example `targets/001-waitlist.md`), read that file. It is
the owner's own pre-filled answers to the intake questions. Treat every answer in it as the
owner's words: do not ask those questions again. Ask only about what is missing, unclear or
contradictory, then go straight to the brief and Gate G0.

## 1. Check the cockpit

Read `.company/state.json`. If a target is active (phase is not `idle` or `operate`), ask the
owner with `AskUserQuestion` whether to **pause the current target and start this one** or
**cancel**. If they pause, record it in `.company/decisions.md`.

Then update the state: `target` = the goal (a one-line summary when the input is a file), `phase` = `intake`, every gate = `pending`,
`current_story` = null, `open_questions` = [], `updated_at` = now (ISO 8601).

## 2. Look before you ask

Spend a minute on what you can find yourself, so you never ask something the repo already
answers: README, package/dependency files, existing `docs/`, `git log --oneline -10`,
deploy config. Note what you learned.

## 3. Interview the owner

Use `AskUserQuestion`. Rules for every round:

- At most 4 questions per round, one decision per question.
- 2 to 4 concrete options tailored to this goal. Put your recommended option first and end its
  label with "(Recommended)". The owner can always type their own answer.
- Ask about outcomes and constraints, not implementation details the architect will decide.
- Skip any question already answered by the goal text, the repo or earlier answers.

**Round 1: outcome**
- Who is the primary user and what job do they need done?
- What does success look like, as a number or an observable event?
- What is the one thing the first release must do?
- Deadline or target date for the first production release?

**Round 2: constraints**
- Where it runs (for example AWS, OCI, Vercel, existing infrastructure, or "architect decides").
- Monthly running-cost ceiling, and a token/time budget for building it.
- Stack preference, or "architect decides".
- Data sensitivity or compliance (personal data, payments, internal only, public).

**Round 3: ways of working**
- Autonomy after the plan is approved: run to staging without asking (Recommended), or
  confirm each story.
- Quality bar: prototype, production MVP, or production-hardened.
- What is explicitly out of scope.
- Accounts, repos, domains or credentials already available (names only, never secret values).

Run at most one extra round, only if answers created a real ambiguity.

## 4. Write the brief

Write `docs/00-brief.md` from `.company/templates/00-brief.md`. Use the owner's words for the
goal and success metric. List every `ASSUMPTION:` you had to make.

## 5. Gate G0

Follow the gate protocol in CLAUDE.md. On **Approve**: set `gates.G0_brief` = `approved`,
`phase` = `assessment`, log the decision, then continue with the `next-step` skill.
