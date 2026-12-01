// SubagentStop gate: when engineer, codex-engineer, ext-engineer or devops-sre tries to finish during a build phase,
// run the project's test command. Failing tests send the agent back to work.
// After 3 failed attempts the agent may stop, and must report STATUS: blocked.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readInput, projectDir, loadState, CODE_PHASES } from "./_lib.mjs";

const MAX_ATTEMPTS = 3;
const input = readInput();
const agent = input.agent_type;
if (!["engineer", "codex-engineer", "ext-engineer", "devops-sre"].includes(agent)) process.exit(0);

const dir = projectDir(input);
const state = loadState(dir);
if (!state || !CODE_PHASES.includes(state.phase)) process.exit(0);

const testCmd = state.quality && state.quality.test_command;
if (!testCmd) process.exit(0); // S-000 (walking skeleton) has not defined it yet.

const attemptsFile = path.join(dir, ".company", ".gate-attempts.json");
let attempts = {};
try {
  attempts = JSON.parse(fs.readFileSync(attemptsFile, "utf8"));
} catch {}
const key = input.agent_id || agent;

const run = spawnSync(testCmd, {
  cwd: dir,
  shell: true,
  encoding: "utf8",
  timeout: 10 * 60 * 1000,
  maxBuffer: 20 * 1024 * 1024,
});

const save = () => {
  try {
    fs.writeFileSync(attemptsFile, JSON.stringify(attempts, null, 2));
  } catch {}
};

if (run.status === 0) {
  delete attempts[key];
  save();
  process.exit(0);
}

attempts[key] = (attempts[key] || 0) + 1;
save();

const output = `${run.stdout || ""}\n${run.stderr || ""}${run.error ? `\n${run.error.message}` : ""}`;
const tail = output.trim().split("\n").slice(-60).join("\n").slice(-4000);

if (attempts[key] >= MAX_ATTEMPTS) {
  delete attempts[key];
  save();
  process.stdout.write(
    JSON.stringify({
      systemMessage: `Quality gate: '${testCmd}' still failing after ${MAX_ATTEMPTS} attempts by ${agent}. Escalation expected.`,
    })
  );
  process.exit(0);
}

process.stdout.write(
  JSON.stringify({
    decision: "block",
    reason:
      `Quality gate failed (attempt ${attempts[key]}/${MAX_ATTEMPTS}): '${testCmd}' exited ${run.status}. ` +
      `Fix the failures before finishing. If you cannot, finish with STATUS: blocked and explain why.\n` +
      `--- last output ---\n${tail}`,
  })
);
process.exit(0);
