// SessionStart: load the company cockpit and owner config into context so every
// session knows the target, phase, gates, settings and what it is waiting on.
import fs from "node:fs";
import path from "node:path";
import { readInput, projectDir, loadState, loadConfig } from "./_lib.mjs";

const input = readInput();
const dir = projectDir(input);
const state = loadState(dir);
const config = loadConfig(dir);

const workers = Object.entries(config.external_workers)
  .filter(([, on]) => on)
  .map(([name]) => name);
const configLine =
  `Owner config (.claude/company.json): production_trigger=${config.production_trigger}, ` +
  `default_engineer=${config.default_engineer}, external_workers=${workers.length ? workers.join("+") : "none"}, ` +
  `multi_model_review=${config.multi_model_review}, ` +
  `workers=${Object.keys(config.workers || {}).join("+") || "none"} (default_worker=${config.default_worker || "none"}), ` +
  `review_panel=${(config.review_panel || []).join("+")}, ` +
  `budget=${config.budget?.monthly_usd ?? "not set"} USD/month via ${config.budget?.provider || "n/a"}`;

let context;
if (!state || !state.target) {
  context = [
    "AI Company: no active target. When the owner describes a goal, run the /target skill " +
      "(intake interview first, no code). If this is a fresh install, suggest /setup first.",
    configLine,
  ].join("\n");
} else {
  const gates = Object.entries(state.gates || {})
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  const questions = (state.open_questions || []).length
    ? state.open_questions.map((q, i) => `  ${i + 1}. ${typeof q === "string" ? q : JSON.stringify(q)}`).join("\n")
    : "  none";

  let decisions = "";
  try {
    const lines = fs
      .readFileSync(path.join(dir, ".company", "decisions.md"), "utf8")
      .split("\n")
      .filter((l) => l.startsWith("- "));
    decisions = lines.slice(-5).join("\n");
  } catch {}

  context = [
    "AI Company cockpit (.company/state.json):",
    `Target: ${state.target}`,
    `Phase: ${state.phase} | Current story: ${state.current_story || "none"}`,
    `Gates: ${gates}`,
    `Test command: ${(state.quality && state.quality.test_command) || "not set (S-000 pending)"}`,
    configLine,
    "Open questions for the owner:",
    questions,
    decisions ? `Latest decisions:\n${decisions}` : "",
    "Resume with the /next-step skill unless the owner asks for something else.",
  ]
    .filter(Boolean)
    .join("\n");
}

process.stdout.write(
  JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context } })
);
process.exit(0);
