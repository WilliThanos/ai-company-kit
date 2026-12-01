# Target 001: Waitlist landing page untuk platform belajar cloud

> Ini jawaban owner yang udah diisi duluan buat intake. Chief of Staff nggak boleh nanya ulang
> yang udah dijawab di sini, cuma yang kosong, nggak jelas, atau kontradiktif.
> Ganti semua yang ada tanda `<...>` sebelum jalanin `/target targets/001-waitlist.md`.

## Goal
Bikin landing page waitlist buat platform belajar cloud gamified berbahasa Indonesia (versi
cloud dari belajarweb.dev). Tujuan utamanya ngebangun nama gue di dunia cloud computing,
bukan revenue. Waitlist ini buat ngukur minat sebelum platform-nya dibangun.

- Nama produk: `<NAMA PRODUK>` (kalau belum ada, pakai nama kerja dan tandai sebagai ASSUMPTION)

## Primary user and job to be done
Orang Indonesia yang mau belajar atau ambil sertifikasi cloud (AWS, OCI, dll.): mahasiswa,
fresh graduate, engineer yang mau pindah ke cloud. Mereka mau tau ada platform belajar cloud
pakai bahasa Indonesia yang seru, dan daftar biar dikabarin pas rilis.

## Success metric
`<100>` email terdaftar dalam 30 hari setelah halaman live, dan gue dapet notifikasi tiap ada
yang daftar.

## First release must
1. Satu halaman bahasa Indonesia: value proposition, 3 sampai 4 poin manfaat, dan form email.
2. Form nyimpen email (tanpa duplikat), validasi format, dan proteksi spam dasar
   (honeypot + rate limit).
3. Checkbox persetujuan data pribadi plus link kebijakan privasi singkat (sesuai UU PDP).
4. Gue dapet email notifikasi tiap ada pendaftar baru.
5. Gue bisa export daftar email ke CSV lewat satu command.

## Constraints
| Area | Constraint |
|---|---|
| Deadline | Production dalam `<7>` hari |
| Hosting / cloud | AWS, region ap-southeast-3 (Jakarta). Serverless atau static, bukan server yang nyala terus |
| Running cost ceiling | Di bawah USD `<5>` per bulan di traffic rendah |
| Build budget | Selesai dalam beberapa sesi Claude Code; planning boleh pakai opus |
| Stack | Architect yang mutusin, tapi wajib infrastructure as code (Terraform/OpenTofu atau CDK) |
| Data sensitivity | Data pribadi (email). Enkripsi at rest, nggak ada email di log, bisa dihapus kalau diminta |

## Ways of working
- Autonomy after G2: jalan sampai staging tanpa nanya (sesuai autonomy contract).
- Quality bar: production MVP. Ada test buat semua acceptance criteria, CI hijau, ada rollback.
- Deploy dari GitHub Actions pakai OIDC ke AWS. Nggak ada access key permanen.

## Out of scope
- Login atau akun user, konten kursus, gamifikasi, pembayaran.
- Admin dashboard (export CSV udah cukup).
- Double opt-in email konfirmasi (fase berikutnya).
- Custom domain (pakai URL bawaan dulu, domain nyusul).

## Available assets
- Akun AWS punya gue. Role OIDC buat GitHub Actions disiapin di S-000, gue yang approve.
  Account ID jangan ditulis di repo (repo ini public).
- Repo GitHub: repo sandbox ini.
- Email tujuan notifikasi disimpan sebagai secret `OWNER_NOTIFY_EMAIL` di GitHub environment
  `staging` dan `production`, bukan di file ini.
