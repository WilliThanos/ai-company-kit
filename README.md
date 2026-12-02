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
- **Guardrail dipaksa hooks** (dites 146 kasus, `node .claude/hooks/selftest.mjs`):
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

## CFO: biaya model keliatan dan bisa diramal

- Agent `cfo` ngecek biaya di assessment (G1) dan planning (G2): biaya bikin, biaya jalan per bulan,
  model per role, dan muat nggak di `budget.monthly_usd`. Di fase operate dia bikin laporan belanja:
  per agent, story, dan target, ramalan saldo akhir bulan, anomali, dan rekomendasi hemat.
- CFO cuma kasih saran. Dia nggak bisa ngubah budget, batas key, atau model. Hard stop tetap di kode
  dan di batas kredit per key provider (misalnya OpenRouter). Dia cuma nulis di `docs/finance/`.

## Yang baru di v3: worker luar, review lintas model, laporan BOD

- **Yang ngoding model lain.** `ext-engineer` (Claude) cuma jadi tech lead: kasih task, baca
  diff, jalanin test, bikin PR. Kodenya ditulis worker luar (DeepSeek, Qwen, atau endpoint
  OpenAI-compatible apa aja) lewat `.claude/workers/run-worker.mjs` (Qwen Code CLI, mode
  `auto-edit`, sandbox di macOS). Hook ngelarang `ext-engineer` nulis kode sendiri.
  Tambah worker pakai `/add-worker`: lu ditanya provider (OpenRouter, DeepSeek, DashScope,
  self-hosted, dll.), model ID, dan nama env var key-nya.
- **Yang review dua model.** `review_panel: ["claude", "codex"]`: `board-reviewer` (Claude)
  dan `codex-reviewer` (Codex, `--sandbox read-only`) review blind dan paralel, di tiap gate
  dan tiap story. Author nggak pernah review kerjaannya sendiri.
- **Laporan BOD tiap gate (G0–G4)** di `docs/bod/<gate>.md`: cek ke target, opsi dengan pro
  dan kontra, kelebihan dan kekurangan, verdict tiap reviewer, di mana mereka nggak setuju,
  klaim yang belum kebukti. Hook nolak gate di-set `approved` kalau laporannya belum ada.
- **Anti-halu:** tiap klaim wajib ada bukti (path, command + hasil, kutipan), yang nggak ada
  buktinya masuk "Unverified". Aturan kejujuran di `AGENTS.md` berlaku buat semua model.
- **Fallback:** worker luar mati (key habis, CLI error, belum ada worker) → story dikerjain
  Claude `engineer`, dan itu dicatat di story dan laporan BOD.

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
  agents/                analyst, architect, product-manager, engineer, ext-engineer,
                         codex-engineer, gemini-researcher, qa-engineer, board-reviewer,
                         codex-reviewer, security-reviewer, devops-sre, cfo
  workers/run-worker.mjs satu-satunya jalan buat worker luar (DeepSeek, Qwen, ...)
  skills/                /setup, /add-worker, /target, /next-step, /progress, /retro
  hooks/                 phase-guard, bash-guard, quality-gate, event-log, session-context, selftest
.company/
  state.json             cockpit: fase, gate, story aktif, pertanyaan terbuka
  decisions.md           log keputusan
  templates/             brief, assessment, PRD, arsitektur, ADR, story, release
.github/workflows/       ci.yml, deploy.yml (staging otomatis, prod manual + approval)
                         kit-verify.yml: cuma jalan di repo kit
```

## Config owner (`.claude/company.json`)

| Key | Nilai | Artinya |
|---|---|---|
| `production_trigger` | `agent` / `owner` | Siapa yang nge-trigger workflow production setelah G4 |
| `default_engineer` | `ext-engineer` / `engineer` / `codex-engineer` | Siapa yang ngoding story secara default |
| `workers` | `{ "<nama>": {provider, base_url, model, key_env, cli} }` | Worker luar, diisi lewat `/add-worker` |
| `default_worker` | nama worker | Worker default buat `ext-engineer` |
| `review_panel` | `["claude", "codex"]` | Reviewer independen di tiap gate dan story |
| `external_workers.codex` | `true` / `false` | Boleh pakai Codex CLI |
| `external_workers.gemini` | `true` / `false` | Boleh pakai Gemini CLI |
| `multi_model_review` | `true` / `false` | Review arsitektur multi-model (PAL MCP) sebelum G2 |
| `budget.monthly_usd` | angka / `null` | Batas belanja model per bulan dalam USD (`null` = belum diset). Dibaca `cfo` |
| `budget.provider` | `openrouter` / ... | Tempat bayar model |

File ini owner-managed: edit manual, agent nggak bisa ngubah.

## Batasan yang perlu lu tau

- Hook phase-guard ngejaga tool Edit/Write. Agent yang punya shell (dan Codex di dalam
  sandbox-nya) secara teknis masih bisa nulis file lewat shell. Penahannya: instruksi, QA
  independen, CI, dan branch protection. Jangan matiin branch protection.
- Semua jalan pakai kuota Claude lu, plus kuota Codex/Gemini kalau dinyalain.
- Template Makefile dan workflow sengaja gagal sampai S-000 selesai. Di repo kit ini sendiri
  `ci.yml` dan `deploy.yml` di-skip; check `verify` diganti `kit-verify.yml` (self-test + cek JSON),
  yang otomatis di-skip di project hasil template, jadi `verify` di sana tetap merah sampai S-000.
- Kit ini udah dites di level hook dan config (`claude doctor` bersih, self-test lulus semua),
  tapi siklus penuh dengan model baru kebukti setelah run pertama lu.

## Nyambung ke dashboard

Tiap baris di `.company/events.jsonl`:

```json
{"ts":"2026-12-01T08:00:00Z","event":"PreToolUse","agent":"engineer","agent_id":"...","phase":"implementation","story":"S-003","tool":"Edit","file":"src/api/signup.ts"}
```

`SubagentStart`/`SubagentStop` = karakter masuk/keluar kantor, `PreToolUse` = lagi kerja,
`Notification` = nunggu lu. Tinggal di-tail ke frontend (Phaser + React) lewat WebSocket.

AI lain (Codex, Gemini, worker `run-worker.mjs` kayak DeepSeek/Qwen) muncul sebagai karakter
sendiri. Hook `event-log` nangkep perintah Bash yang jalanin mereka dan nulis:

```json
{"event":"WorkerStart","agent_id":"w-…","agent":"ds","vendor":"deepseek","model":"deepseek-chat","parent":"ext-engineer","parent_id":"…","story":"S-003","task":"implement"}
{"event":"WorkerActivity","agent_id":"w-…","action":"edit|review|search","detail":"S-003"}
{"event":"WorkerStop","agent_id":"w-…","status":"done|error"}
```

`vendor` diambil dari `vendor`/nama/model worker di `company.json` (fallback `other`). Prompt-nya
nggak pernah ikut ke-log. Kalau run-nya ditolak `bash-guard`, `WorkerStop` nggak ada: dashboard
buang worker itu waktu parent-nya `SubagentStop`.
