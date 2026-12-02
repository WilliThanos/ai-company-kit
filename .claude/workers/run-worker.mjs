// Runs one coding task on an external model (DeepSeek, Qwen, any OpenAI-compatible endpoint).
// The worker is an entry in .claude/company.json "workers"; the task text comes on stdin.
//
//   node .claude/workers/run-worker.mjs <worker> <<'EOF'
//   Implement AC-1 of docs/stories/S-003-x.md ...
//   EOF
//   node .claude/workers/run-worker.mjs <worker> --ping     # connectivity check, edits nothing
//
// Exit codes: 0 ok, 2 usage/unknown worker, 3 not runnable (CLI missing, key env var unset), other = worker failed.
// The agent harness is Qwen Code CLI: it edits files (auto-edit) but cannot run shell commands,
// and on macOS runs in the Seatbelt sandbox (no writes outside the project).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { projectDir, loadConfig } from "../hooks/_lib.mjs";

const dir = projectDir({});
const [name, flag] = process.argv.slice(2);
const workers = loadConfig(dir).workers || {};
const w = workers[name];

const die = (code, msg) => {
  process.stderr.write(msg + "\n");
  process.exit(code);
};

if (!name) die(2, "usage: run-worker.mjs <worker> [--ping] < task.txt");
if (!w) die(2, `Unknown worker "${name}". Configured: ${Object.keys(workers).join(", ") || "none"} (owner adds one with /add-worker).`);
for (const k of ["base_url", "model", "key_env"]) if (!w[k]) die(2, `Worker "${name}" is missing "${k}" in .claude/company.json.`);
if ((w.cli || "qwen") !== "qwen") die(2, `Worker "${name}": cli "${w.cli}" is not supported yet (only "qwen").`);
if (!process.env[w.key_env]) die(3, `BLOCKED: env var ${w.key_env} is not set in the owner's shell.`);
if (spawnSync("qwen", ["--version"], { encoding: "utf8" }).status !== 0) {
  die(3, "BLOCKED: Qwen Code CLI not installed. Owner runs: npm install -g @qwen-code/qwen-code");
}

const ping = flag === "--ping";
const task = ping ? "Reply with exactly: PONG" : fs.readFileSync(0, "utf8").trim();
if (!task) die(2, "Empty task on stdin.");

const prompt = ping
  ? task
  : [
      "You are a coding worker in a repository built by an AI company pipeline.",
      "Read AGENTS.md first and follow it. Implement only the task below.",
      "Do not commit, do not run git, do not touch .claude/, .company/, CLAUDE.md, AGENTS.md.",
      "When done, list every file you changed and say plainly what you did NOT finish or verify.",
      "",
      task,
    ].join("\n");

const args = ["-p", prompt, "--approval-mode", ping ? "plan" : "auto-edit", "--output-format", "text"];
// ponytail: sandbox only on macOS (Seatbelt); on Linux it needs Docker/Podman, add QWEN_SANDBOX=docker there.
if (process.platform === "darwin") args.push("--sandbox");

// Optional "extra_body" in the worker config (for example OpenRouter provider routing) is sent
// with every request, through a per-run Qwen settings file.
let extraEnv = {};
if (w.extra_body) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "worker-")), "settings.json");
  fs.writeFileSync(f, JSON.stringify({ model: { generationConfig: { extra_body: w.extra_body } } }));
  extraEnv = { QWEN_CODE_SYSTEM_SETTINGS_PATH: f };
}

const r = spawnSync("qwen", args, {
  cwd: dir,
  stdio: ["ignore", "inherit", "inherit"],
  timeout: 9 * 60 * 1000, // Claude Code Bash calls time out at 10 minutes.
  env: {
    ...process.env,
    OPENAI_API_KEY: process.env[w.key_env],
    OPENAI_BASE_URL: w.base_url,
    OPENAI_MODEL: w.model,
    ...extraEnv,
  },
});
if (r.error) die(1, `Worker "${name}" failed: ${r.error.message}`);
process.exit(r.status ?? 1);
