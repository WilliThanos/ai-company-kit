---
id: S-001
title: <short title>
status: todo            # todo | in_progress | in_review | done | blocked
owner: engineer         # engineer | codex-engineer | devops-sre
covers: [FR-1]
depends_on: [S-000]
parallel_safe: false
size: S                 # S | M  (anything bigger must be split)
branch:
pr:
---

# S-001: <title>

## Why
<The user value, linked to the requirement IDs.>

## Acceptance criteria
- **AC-1** Given <context>, when <action>, then <observable result>.
- **AC-2** Given ..., when ..., then ...

## Notes for the engineer
<Relevant architecture sections, ADRs, files.>

## Implementation notes
<Filled by the engineer.>

## AC → test
| AC | Test |
|---|---|
| AC-1 | |

## QA report
<Filled by qa-engineer: per-AC result, defects, verdict PASS/FAIL.>
