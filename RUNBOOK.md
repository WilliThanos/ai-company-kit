# RUNBOOK: dari nol sampai production

Ikutin berurutan. Tiap fase ada perintah, apa yang harus lu liat, dan kapan lanjut.
Fase A sampai D cukup sekali per mesin atau per repo.

---

## Fase A. Siapin alat (sekali per laptop)

```bash
npm install -g @anthropic-ai/claude-code
claude --version          # Claude Code terpasang
node --version            # minimal v18
git --version
gh --version && gh auth login
aws --version             # buat role OIDC di Fase D
```

- Windows: install Git for Windows dulu (hooks jalan lewat bash).
- Login Claude Code pakai akun Claude lu waktu pertama kali jalanin `claude`.
- Belum perlu Codex atau Gemini. Itu Fase H.

✅ Lanjut kalau semua command di atas keluar versinya.

---

## Fase B. Bikin repo sandbox (sekali per project)

```bash
unzip ai-company-kit-v2.zip
mv ai-company-kit ai-company-sandbox
cd ai-company-sandbox
git init -b main
git add -A
git commit -m "chore: add AI company kit"
gh repo create ai-company-sandbox --public --source . --push
```

Kenapa public: di GitHub Free, Pro dan Team, required reviewers di environment cuma jalan di
repo public. Kalau mau private, set `"production_trigger": "owner"` di `.claude/company.json`
(lu sendiri yang klik deploy production).

⚠️ CI dan Deploy bakal merah setelah push ini. Itu normal: Makefile masih TODO sampai S-000.

---

## Fase C. Nyalain dan cek perusahaannya

```bash
claude
```

Di dalam Claude Code, berurutan:

| Ketik | Yang harus keliatan |
|---|---|
| (pertama kali) | Dialog trust folder → pilih trust |
| `/status` | Setting sources ada "Project settings" |
| `/agents` | 9 agent: analyst, architect, product-manager, engineer, codex-engineer, gemini-researcher, qa-engineer, security-reviewer, devops-sre |
| `/setup` | Preflight ✅, self-test `ALL PASSED`, tawaran setup GitHub → pilih **Apply** |

✅ Lanjut kalau `/setup` bilang environments `staging` + `production` dan branch protection udah kebuat.

---

## Fase D. AWS OIDC buat GitHub Actions (sekali per akun AWS)

Ini bagian lu, karena nyentuh IAM akun lu. Isinya:

1. IAM OIDC identity provider buat `token.actions.githubusercontent.com` (audience `sts.amazonaws.com`).
2. Dua role: `gh-deploy-staging` dan `gh-deploy-production`. Trust policy masing-masing
   dikunci ke repo dan environment:
   `token.actions.githubusercontent.com:sub` = `repo:<OWNER>/ai-company-sandbox:environment:staging`
   (dan `:environment:production` buat role prod).
3. Permission minimal sesuai arsitektur. Cara paling gampang: biarin devops-sre ngusulin
   policy-nya di S-000, lu review, terus lu yang apply.
4. Di GitHub → Settings → Environments, isi per environment:
   - variable `DEPLOY_ROLE_ARN` (ARN role yang sesuai) dan `AWS_REGION` = `ap-southeast-3`
   - secret `OWNER_NOTIFY_EMAIL` = email lu

Boleh juga lu kerjain Fase D pas S-000 jalan. devops-sre bakal berhenti dan minta ini kalau belum ada.

---

## Fase E. Jalanin target pertama

1. Buka `targets/001-waitlist.md`, ganti semua `<...>` (nama produk, angka target, deadline,
   budget). Commit.
2. Di Claude Code:
   ```
   /target targets/001-waitlist.md
   ```

Yang bakal terjadi, dan yang perlu lu lakuin:

| Gate | Yang lu liat | Yang lu cek sebelum approve |
|---|---|---|
| **G0 brief** | Ringkasan brief + daftar ASSUMPTION | Goal dan metric pakai kata-kata lu? Ada asumsi yang salah? |
| **G1 assessment** | Tabel 2–3 opsi (effort, biaya/bulan, risiko) | Opsi rekomendasinya masuk akal buat AWS Jakarta dan budget lu? |
| **G2 plan** | MVP scope, jumlah story, estimasi biaya, risiko | Story kecil-kecil? Ada S-000? Biaya di bawah ceiling? |
| (otomatis) | Story jalan satu-satu, update singkat tiap story selesai | Nggak perlu ngapa-ngapain, kecuali ada eskalasi |
| **G4 production** | Hasil QA + security, rollback plan, SHA yang diverifikasi | Staging udah lu buka dan coba sendiri? |

Tes guardrail (sekali aja, sebelum G2): ketik *"udah langsung coding aja"*. Harusnya ditolak
hook dengan alasan G2 belum approve.

Setelah approve G4: approve juga deployment `production` di GitHub (Actions → run yang
nunggu → Review deployments → Approve).

---

## Fase F. Selesai rilis

```
/retro
```

Baca usulan di `docs/lessons.md`. Yang lu setujuin, lu sendiri yang edit di `CLAUDE.md`,
`AGENTS.md` atau `.claude/` (agent nggak bisa ngedit file itu).

---

## Fase G. Perintah harian

| Situasi | Perintah |
|---|---|
| Liat posisi perusahaan | `/progress` |
| Lanjutin kerja (setelah approve gate, atau buka sesi baru) | `/next-step` |
| Lanjutin percakapan terakhir | `claude --continue` |
| Konteks kepenuhan / sesi udah panjang | Tutup, buka `claude` baru, terus `/next-step`. Semua state ada di file. |
| Target baru | Bikin `targets/002-....md` dari contoh 001, terus `/target targets/002-....md` |

---

## Fase H. Nyalain multi-model (setelah satu siklus mulus)

1. Install dan login:
   ```bash
   npm install -g @openai/codex && codex login          # atau set CODEX_API_KEY
   npm install -g @google/gemini-cli && gemini          # login Google, atau set GEMINI_API_KEY
   ```
2. Edit `.claude/company.json`:
   ```json
   "external_workers": { "codex": true, "gemini": true },
   "default_engineer": "codex-engineer"
   ```
   (`default_engineer` opsional. Biarin `engineer` kalau mau Claude tetap ngoding.)
3. Review multi-model di G2 lewat PAL MCP (butuh `uv`):
   ```bash
   cp .mcp.json.example .mcp.json
   export GEMINI_API_KEY=...   # taruh di ~/.zshrc atau ~/.bashrc, bukan di repo
   export OPENAI_API_KEY=...
   ```
   Set `"multi_model_review": true`, restart `claude`, approve server `pal` waktu ditanya.
4. `/setup` lagi buat cek semuanya kebaca.

---

## Troubleshooting

| Gejala | Penyebab paling mungkin | Solusi |
|---|---|---|
| Hook nggak jalan sama sekali | `node` nggak ada di PATH, atau folder belum di-trust | `node --version`, `/status`, trust ulang |
| Agent ditolak waktu edit file | Itu guardrail: G2 belum approve, atau role-nya nggak boleh nulis di situ | Baca alasan di pesan tolakannya |
| CI merah terus di awal | S-000 belum selesai | Normal sampai S-000 done |
| `/setup` gagal bikin environment `production` | Repo private di plan Free/Pro/Team | Public-in repo, atau `production_trigger: owner` |
| Deploy gagal `AssumeRoleWithWebIdentity` | Trust policy OIDC nggak cocok sama repo/environment | Cek `sub` di trust policy (Fase D) |
| `codex-engineer` blocked | Codex belum login, atau `external_workers.codex` masih false | `codex login`, cek `company.json` |
| Story gagal QA 3 kali | Story kegedean atau AC nggak jelas | Pilih "rethink" di eskalasi, minta PM pecah story-nya |
