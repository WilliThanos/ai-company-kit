// Appends one line per lifecycle event to .company/events.jsonl.
// This is the data feed for a live dashboard (pixel office, KPIs).
// It logs metadata only: tool names, relative file paths, first words of commands.
// Runs of other models (Codex, Gemini, run-worker.mjs) also get WorkerStart/WorkerActivity/WorkerStop.
import fs from "node:fs";
import path from "node:path";
import { readInput, projectDir, loadState, loadConfig, relPath } from "./_lib.mjs";

// External model runs (Codex, Gemini, run-worker.mjs) seen in a Bash call -> worker info, or null.
// They have no hooks of their own, so the Bash call that runs them stands in: Pre = start, Post = stop.
// ponytail: a run denied by bash-guard still logs WorkerStart with no stop; dashboards drop a worker
// when its parent_id stops (SubagentStop).
function workerOf(cmd, agent, dir) {
  if (typeof cmd !== "string") return null;
  const flag = (re) => (cmd.match(re) || [])[1] || null;
  const model = flag(/\s(?:-m|--model)[= ]([\w.:\/-]+)/);
  if (/\bcodex\b(\s+\S+)*\s+(exec|e)\b/.test(cmd)) {
    const review = agent === "codex-reviewer";
    return { vendor: "codex", model, action: review ? "review" : "edit", task: review ? "review" : "implement" };
  }
  if (/\bgemini\b(\s+\S+)*\s+(-p|--prompt)\b/.test(cmd)) return { vendor: "gemini", model, action: "search", task: "research" };
  const name = flag(/\brun-worker\.mjs\s+([\w.-]+)/);
  if (name && !/--ping\b/.test(cmd)) {
    const w = (loadConfig(dir).workers || {})[name] || {};
    const hint = `${w.vendor || ""} ${name} ${w.model || ""}`.toLowerCase();
    const vendor = ["deepseek", "qwen", "gemini", "codex", "claude"].find((v) => hint.includes(v)) || "other";
    return { vendor, model: w.model || null, action: "edit", task: "implement", name };
  }
  return null;
}

try {
  const input = readInput();
  const dir = projectDir(input);
  const state = loadState(dir);

  const ev = {
    ts: new Date().toISOString(),
    event: input.hook_event_name || "unknown",
    agent: input.agent_type || "chief-of-staff",
    agent_id: input.agent_id || null,
    session: input.session_id || null,
    phase: state ? state.phase : null,
    story: state ? state.current_story : null,
  };

  const ti = input.tool_input || {};
  const hookName = input.hook_event_name;
  const worker = input.tool_name === "Bash" ? workerOf(ti.command, input.agent_type, dir) : null;
  const workerEvents = [];
  if (worker) {
    const base = { ts: ev.ts, agent_id: `w-${String(input.tool_use_id || Date.now()).slice(-12)}` };
    if (hookName === "PreToolUse") {
      workerEvents.push(
        { ...base, event: "WorkerStart", agent: worker.name || worker.vendor, vendor: worker.vendor, model: worker.model,
          parent: ev.agent, parent_id: ev.agent_id, phase: ev.phase, story: ev.story, task: worker.task },
        { ...base, event: "WorkerActivity", action: worker.action, detail: ev.story || "" }
      );
    } else {
      workerEvents.push({ ...base, event: "WorkerStop", status: hookName === "PostToolUse" ? "done" : "error" });
    }
  }
  // PostToolUse hooks exist only to close worker runs; nothing else is logged for them.
  const lines = hookName === "PostToolUse" || hookName === "PostToolUseFailure" ? workerEvents : [ev, ...workerEvents];
  if (!lines.length) process.exit(0);

  if (input.tool_name) {
    ev.tool = input.tool_name;
    const file = relPath(dir, ti.file_path || ti.notebook_path);
    if (file) ev.file = file;
    if (input.tool_name === "Bash" && typeof ti.command === "string") {
      const parts = ti.command.trim().split(/\s+/);
      const twoWord = ["make", "git", "gh", "npm", "pnpm", "yarn", "docker", "terraform", "kubectl", "aws", "oci"];
      ev.cmd = twoWord.includes(parts[0]) ? parts.slice(0, 2).join(" ") : parts[0];
    }
    if (input.tool_name === "Agent" && ti.subagent_type) ev.delegate_to = ti.subagent_type;
  }
  if (input.hook_event_name === "Notification" && input.message) {
    ev.message = String(input.message).slice(0, 160);
  }

  const logDir = path.join(dir, ".company");
  fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, "events.jsonl");
  try {
    if (fs.statSync(logFile).size > 5 * 1024 * 1024) {
      fs.renameSync(logFile, path.join(logDir, "events.1.jsonl"));
    }
  } catch {}
  fs.appendFileSync(logFile, lines.map((l) => JSON.stringify(l) + "\n").join(""));
} catch {
  // Logging must never block the agents.
}
process.exit(0);
