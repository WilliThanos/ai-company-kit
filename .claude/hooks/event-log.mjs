// Appends one line per lifecycle event to .company/events.jsonl.
// This is the data feed for a live dashboard (pixel office, KPIs).
// It logs metadata only: tool names, relative file paths, first words of commands.
import fs from "node:fs";
import path from "node:path";
import { readInput, projectDir, loadState, relPath } from "./_lib.mjs";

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
  fs.appendFileSync(logFile, JSON.stringify(ev) + "\n");
} catch {
  // Logging must never block the agents.
}
process.exit(0);
