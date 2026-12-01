---
name: progress
description: Show where the AI company is - target, phase, gates, story board, open questions and recent activity. Read-only.
disable-model-invocation: true
---

Read, without changing anything:
- `.company/state.json`
- the frontmatter of every file in `docs/stories/` (if any)
- the last 20 lines of `.company/events.jsonl` (if it exists)

Reply to the owner in Bahasa Indonesia (casual), in this shape and nothing more:

```
Target : <target>
Fase   : <phase>
Gates  : G0 <✅|⏳|❌>  G1 <..>  G2 <..>  G3 <..>  G4 <..>

Story  : <done>/<total> selesai
| ID | Judul | Status | Owner |
| .. | ..    | ..     | ..    |

Nunggu lu  : <open questions, or "nggak ada">
Aktivitas  : <last 3 meaningful events: who did what>
Next       : <the single next action>
```

✅ = approved, ⏳ = pending, ❌ = rejected.
