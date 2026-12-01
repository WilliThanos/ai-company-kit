# AI Company Kit v2 untuk Claude Code

Starter kit buat ngejalanin "perusahaan AI" di Claude Code: lu set target, Chief of Staff
(agent CEO) wawancara lu, terus tim spesialis jalan dari assessment, planning, implementasi,
testing, staging, sampai production. Lu cuma diminta keputusan di gate yang penting.

👉 **Mulai dari [RUNBOOK.md](RUNBOOK.md).** Isinya langkah lengkap dari nol sampai production.

## Kenapa desainnya begini

- **Satu pintu komunikasi.** Subagent di Claude Code nggak bisa nanya langsung ke user, jadi
  cuma Chief of Staff yang ngobrol sama lu. Spesialis balikin pertanyaan ke dia.
- **Fase dan gate.** Intake → Assessment → Planning → Implementation → Staging → Production →
  Operate. Tiap fase punya artefak dan gate.
- **Artefak sebagai kontrak.** Brief, assessment, PRD, arsitektur, ADR, story, release doc.
  Agent baca file, bukan ngandelin ingatan chat.
- **Guardrail dipaksa hooks** (dites 100 kasus, `node .claude/hooks/selftest.mjs`):
  - kode dikunci sampai G2 (plan) lu approve;
  - tiap role cuma boleh nulis di wilayahnya, Chief of Staff nggak boleh ngoding;
  - file aturan (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.mcp.json`) nggak bisa diedit agent;
  - command berbahaya diblok: deploy prod dari shell, force push, push ke main, `destroy`,
    delete resource AWS/OCI, SQL destruktif, baca `.env`, ngelemahin branch protection;
  - Codex dan Gemini cuma bisa jalan kalau lu nyalain, cuma oleh agent yang ditunjuk, dan
    Codex cuma setelah G2.
- **Quality gate otomatis.** Pas agent yang ngoding selesai, test dijalanin. Merah = balik
  benerin (maks 3 kali, habis itu eskalasi).
- **Production dua kunci:** G4 di Claude + approval environment `production` di GitHub
  (atau lu sendiri yang trigger, lewat `production_trigger: owner`).
- **Event log buat dashboard:** `.company/events.jsonl`.

## Yang baru di v2

- `/setup`: cek alat, self-test guardrail, dan bikin GitHub environments + branch protection.
- `.claude/company.json`: config owner (cara trigger production, engineer default, worker
  eksternal, review multi-model).
- `AGENTS.md`: aturan coding yang dibaca semua agent, Claude maupun bukan (Codex, Gemini, Cursor, dll.).
- Agent baru `codex-engineer` (Codex CLI ngoding, Claude yang review dan tanggung jawab) dan
  `gemini-researcher` (Gemini baca codebase besar, Claude yang verifikasi).
- `.mcp.json.example`: PAL MCP buat review multi-model sebelum G2.
- `targets/001-waitlist.md`: target pertama yang jawaban intake-nya udah diisi.
- `/target` bisa nerima path file target.

## Isi kit

```
CLAUDE.md                aturan main Chief of Staff + pipeline
AGENTS.md                aturan coding buat semua agent (open standard)
RUNBOOK.md               langkah lengkap dari nol sampai production
Makefile                 kontrak target (diisi devops-sre di S-000)
targets/001-waitlist.md  target pertama, siap dipakai
.mcp.json.example        PAL MCP (opsional, multi-model)
.claude/
  company.json           config owner
  settings.json          permissions + hooks
  agents/                analyst, architect, product-manager, engineer, codex-engineer,
                         gemini-researcher, qa-engineer, security-reviewer, devops-sre
  skills/                /setup, /target, /next-step, /progress, /retro
  hooks/                 phase-guard, bash-guard, quality-gate, event-log, session-context, selftest
.company/
  state.json             cockpit: fase, gate, story aktif, pertanyaan terbuka
  decisions.md           log keputusan
  templates/             brief, assessment, PRD, arsitektur, ADR, story, release
.github/workflows/       ci.yml, deploy.yml (staging otomatis, prod manual + approval)
```

## Config owner (`.claude/company.json`)

| Key | Nilai | Artinya |
|---|---|---|
| `production_trigger` | `agent` / `owner` | Siapa yang nge-trigger workflow production setelah G4 |
| `default_engineer` | `engineer` / `codex-engineer` | Siapa yang ngoding story secara default |
| `external_workers.codex` | `true` / `false` | Boleh pakai Codex CLI |
| `external_workers.gemini` | `true` / `false` | Boleh pakai Gemini CLI |
| `multi_model_review` | `true` / `false` | Review arsitektur multi-model (PAL MCP) sebelum G2 |

File ini owner-managed: edit manual, agent nggak bisa ngubah.

## Batasan yang perlu lu tau

- Hook phase-guard ngejaga tool Edit/Write. Agent yang punya shell (dan Codex di dalam
  sandbox-nya) secara teknis masih bisa nulis file lewat shell. Penahannya: instruksi, QA
  independen, CI, dan branch protection. Jangan matiin branch protection.
- Semua jalan pakai kuota Claude lu, plus kuota Codex/Gemini kalau dinyalain.
- Template Makefile dan workflow sengaja gagal sampai S-000 selesai.
- Kit ini udah dites di level hook dan config (`claude doctor` bersih, self-test 100/100),
  tapi siklus penuh dengan model baru kebukti setelah run pertama lu.

## Nyambung ke dashboard

Tiap baris di `.company/events.jsonl`:

```json
{"ts":"2026-12-01T08:00:00Z","event":"PreToolUse","agent":"engineer","agent_id":"...","phase":"implementation","story":"S-003","tool":"Edit","file":"src/api/signup.ts"}
```

`SubagentStart`/`SubagentStop` = karakter masuk/keluar kantor, `PreToolUse` = lagi kerja,
`Notification` = nunggu lu. Tinggal di-tail ke frontend (Phaser + React) lewat WebSocket.
