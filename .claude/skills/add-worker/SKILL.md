---
name: add-worker
description: Add an external coding model (DeepSeek, Qwen, or any OpenAI-compatible endpoint) as a worker for ext-engineer. Asks the owner which provider, model and key variable to use.
argument-hint: "[worker name, e.g. deepseek]"
disable-model-invocation: true
---

You are the Chief of Staff. The owner wants to add a coding worker: **$ARGUMENTS**
Reply in Bahasa Indonesia (casual). `.claude/company.json` is owner-managed: you prepare
everything and verify it, the owner pastes the change.

## 1. Ask (one `AskUserQuestion` round, max 4 questions)

1. **Provider** (the owner can type any other OpenAI-compatible endpoint):
   - OpenRouter: `https://openrouter.ai/api/v1`, one key for many models, provider routing.
   - DeepSeek API: `https://api.deepseek.com`.
   - Alibaba Model Studio / DashScope (Qwen): international compatible-mode endpoint.
   - Self-hosted or other (vLLM, Ollama, Together, Fireworks, Bedrock gateway, ...): owner gives the URL.
   Tell the owner: confirm the base URL and model ID in the provider's own docs. Never guess a
   model ID; if the owner does not know it, tell them where to find it in that provider's model list.
2. **Model ID** exactly as the provider names it.
3. **Key variable name** (for example `OPENROUTER_API_KEY`, `DEEPSEEK_API_KEY`,
   `DASHSCOPE_API_KEY`). Never ask for the key value.
4. **Default worker?** Yes / No.

Mention the data trade-off in one line: code and prompts go to that provider's servers and region.

## 2. Check, without reading secrets

- `qwen --version`. Missing: the owner runs `npm install -g @qwen-code/qwen-code`.
- `[ -n "${VAR:-}" ] && echo set || echo missing` for the key variable. Missing: the owner adds
  `export VAR=...` to `~/.zshrc` (never to the repo) and restarts `claude`.

## 3. Hand over the change

Show the exact JSON to merge into `.claude/company.json`:

```json
"workers": {
  "<name>": { "provider": "<label>", "base_url": "<url>", "model": "<model id>", "key_env": "<VAR>", "cli": "qwen" }
},
"default_worker": "<name>"
```

and remind them `default_engineer` must be `ext-engineer` for workers to be used by default.
Optional `"extra_body": {...}` on a worker is sent with every request, for example OpenRouter
provider routing: `{"provider": {"only": ["deepinfra/fp8"], "allow_fallbacks": false}}`.

## 4. Verify after the owner says it is done

`node .claude/workers/run-worker.mjs <name> --ping` must print PONG. Exit 3 = not runnable
(show the message). Then add one line to `.company/decisions.md`.
