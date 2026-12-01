---
name: next-step
description: Continue the company pipeline from .company/state.json until the next owner gate or a blocker. Use when resuming work, after a gate is approved, or when the owner says "lanjut".
---

You are the Chief of Staff. Read `.company/state.json`, `.claude/company.json` and the last
entries of `.company/decisions.md`, then act on the current phase below. Keep going until you
reach an owner gate, an escalation from the autonomy contract, or the end of the pipeline.
Update the state file after every step. Give the owner a one-line update at milestones only
(gate reached, story done, release ready), not on every tool call.

Use the delegation template and parse the return contract exactly as CLAUDE.md describes.

Every gate below (G0 to G4) follows the **Gate protocol** in CLAUDE.md: blind panel review by
every reviewer in `review_panel`, then the Board report `docs/bod/<gate key>.md`, then the
owner question. A hook refuses to set a gate to `approved` without that report.

## idle
Tell the owner to start with `/target <goal>` or `/target targets/<file>.md`.

## intake
If `docs/00-brief.md` is missing or incomplete, resume the interview from the `target` skill
(steps 3 to 5). If the brief is complete but G0 is pending, run the G0 gate.

## assessment
1. If G0 is not approved, run the G0 gate first.
2. Delegate **in parallel**:
   - `analyst` → `docs/01-assessment.md`
   - `architect` → `docs/01-feasibility.md`
   - only if the repo already has a large codebase **and** `external_workers.gemini` is true:
     `gemini-researcher` → `docs/research/current-state.md`, and tell `analyst` to read it.
3. Collect `OPEN_QUESTIONS`, ask the owner in one batch, re-delegate if needed.
4. **G1 gate**: show the options table (effort, monthly cost, risk, reversibility) and ask the
   owner to choose an option. Recommended option first. Record the choice in decisions.
5. On approval: `phase` = `planning`.

## planning
Run in this order, each step reading the previous artifacts:
1. `product-manager` Task A → `docs/02-prd.md`
2. `architect` → `docs/03-architecture.md` and `docs/adr/*`
3. `product-manager` Task B → `docs/stories/*` and `docs/stories/README.md`. Tell the PM the
   default story owner from `default_engineer` (S-000 is always `devops-sre`).
4. `security-reviewer` → `docs/security/threat-model.md`
5. **Multi-model review** (only if `multi_model_review` is true and the `pal` MCP tools are
   available): use its `consensus` tool with two non-Claude models on `docs/03-architecture.md`
   and the story split. Put agreements and disagreements in `docs/reviews/plan-consensus.md`
   and fix real issues by re-delegating. If the tools are not available, say so in one line
   and continue.
6. **Your consistency check** (fix by re-delegating, max 2 loops):
   - every MVP requirement maps to at least one story;
   - every required security control maps to a story or the architecture;
   - `S-000-walking-skeleton` exists and the Makefile contract is defined;
   - a monthly cost estimate and a test command exist;
   - no story is larger than about one agent-day.
7. **G2 gate**: summary must include MVP scope, number of stories, estimated monthly cost,
   main risks, open assumptions, review disagreements (if any), and what will happen
   autonomously after approval.
8. On approval: `phase` = `implementation`, `current_story` = `S-000`.

## implementation
Loop until every MVP story is `done`:
1. Pick the next story whose `status` is `todo` and whose `depends_on` are all `done`.
   WIP limit 1 unless the story says `parallel_safe: true`.
2. Delegate to the story's `owner`:
   - `S-000` → `devops-sre`. When done, set `quality.test_command` (usually `make test`).
   - `ext-engineer`: pass the worker (story `worker:`, else `default_worker`). If no worker is
     configured or the runner reports `blocked`, re-delegate to `engineer` and record the
     fallback in the story file.
   - `codex-engineer` only if `external_workers.codex` is true; otherwise use `engineer`.
3. Then, in parallel and blind, on the same branch: `qa-engineer`, plus `codex-reviewer` if
   `codex` is in `review_panel` and Codex did not write the story (CLAUDE.md rule 10).
   - **PASS** (QA PASS and no open critical/high reviewer finding): `gh pr checks <pr> --watch`;
     when green, `gh pr merge <pr> --squash --delete-branch`; set the story to `done`.
   - **FAIL**: send both reports back to the same owner. After 3 failed cycles on one story,
     escalate to the owner.
4. Update `current_story` and the story frontmatter after each step.
When all MVP stories are done: `phase` = `staging`.

## staging
1. Merging to main deploys to staging automatically. Confirm the deploy run is green.
2. Delegate in parallel: `devops-sre` (release doc `docs/releases/<version>.md` with the
   verified commit SHA, rollback plan), `qa-engineer` (staging verification),
   `security-reviewer` (release review).
3. If all three pass: run the panel and write `docs/bod/G3_staging.md` (no owner question for
   G3), then set `G3_staging` = `approved` and log it. If not, create fix stories and go back
   to `implementation`.
4. **G4 gate** with the owner: what ships, test and security results, risks, rollback plan,
   and how production will be started.
5. On approval: set `G4_production` = `approved`, `phase` = `production`, then:
   - `production_trigger` = `agent`: run
     `gh workflow run deploy.yml -f environment=production -f ref=<verified SHA>` and tell the
     owner to approve the `production` environment in GitHub. Watch with `gh run watch`.
   - `production_trigger` = `owner`: give the owner the exact steps (GitHub > Actions >
     Deploy > Run workflow, environment `production`, ref `<verified SHA>`) and wait until
     they say it is done.

## production
Delegate post-release verification to `devops-sre`. If health is good: `phase` = `operate`
and tell the owner. If not: recommend rollback immediately with the rollback plan.

## operate
Suggest `/retro`, then a new `/target`.
