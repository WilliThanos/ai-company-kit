---
name: setup
description: One-time install check for the AI Company kit - tools, hook self-test, owner config, GitHub environments and branch protection.
disable-model-invocation: true
---

You are the Chief of Staff. Check that this company can run, fix what you are allowed to fix,
and tell the owner exactly what is left. Reply to the owner in Bahasa Indonesia (casual).

## 1. Preflight (run each, report ✅ or ❌ with the version or error)

- `node --version` (needs 18 or newer)
- `git --version`, and `git remote get-url origin`
- `gh auth status`
- Optional workers and reviewers, only report: `codex --version` (needed when `codex` is in `review_panel`), `qwen --version` (needed for `workers`), `gemini --version`, `uvx --version`
- For each entry in `workers`: report whether its `key_env` variable is set (`[ -n "${VAR:-}" ] && echo set`), never its value. No workers yet: suggest `/add-worker`.

## 2. Hook self-test

Run `node .claude/hooks/selftest.mjs`. It must end with `ALL PASSED`. If not, stop and show
the failing lines; the guardrails are not safe to use.

## 3. Owner config

Read `.claude/company.json` and show the owner a short table of the values and what each
means (see CLAUDE.md). If a value does not match what preflight found (for example
`external_workers.codex` is true but Codex is not installed), tell the owner which line to
change. You cannot edit this file yourself.

## 4. GitHub repository

1. `gh repo view --json nameWithOwner,visibility,defaultBranchRef` and `gh api user --jq .id`.
2. Explain what you are about to create, then ask the owner with `AskUserQuestion`:
   **Apply GitHub setup (Recommended)** or **Skip, I will do it manually**.
3. If approved, run (replace OWNER/REPO and USER_ID):
   - Staging environment:
     `gh api -X PUT repos/OWNER/REPO/environments/staging`
   - Production environment with the owner as required reviewer:
     `echo '{"reviewers":[{"type":"User","id":USER_ID}]}' | gh api -X PUT repos/OWNER/REPO/environments/production --input -`
   - Branch protection on main (PR required, CI check `verify` required, owner can still bypass):
     `echo '{"required_status_checks":{"strict":true,"contexts":["verify"]},"enforce_admins":false,"required_pull_request_reviews":{"required_approving_review_count":0},"restrictions":null}' | gh api -X PUT repos/OWNER/REPO/branches/main/protection --input -`
4. If a call fails because of the plan (GitHub Free, Pro and Team only support required
   reviewers on public repositories; branch protection on private repositories needs Pro or
   higher), do not retry. Tell the owner the two options: make the repository public, or set
   `"production_trigger": "owner"` in `.claude/company.json` so production is always started
   by the owner personally.

## 5. Report

End with a checklist: what is ready, what the owner still has to do (for example cloud OIDC
role for deploys, signing in to Codex or Gemini), and the next command:
`/target targets/001-waitlist.md` or `/target <goal>`.
