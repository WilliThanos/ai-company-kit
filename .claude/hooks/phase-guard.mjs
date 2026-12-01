// PreToolUse guard for Edit/Write/NotebookEdit.
// Enforces: who may write where (role scopes) and no code before Gate G2.
import {
  readInput,
  projectDir,
  loadState,
  relPath,
  deny,
  allowSilently,
  CODE_WRITERS,
  codeUnlocked,
} from "./_lib.mjs";

const input = readInput();
const dir = projectDir(input);
const ti = input.tool_input || {};
const rel = relPath(dir, ti.file_path || ti.notebook_path || ti.path);

// Outside the project: leave it to Claude Code's normal permission flow.
if (rel === null) allowSilently();

// agent_type is only present inside subagents. Absent = main session (Chief of Staff).
const agent = input.agent_type || null;
const isDocs = rel.startsWith("docs/");

// 1. Guardrails, operating rules and owner config are owned by the human owner.
const OWNER_FILES = ["CLAUDE.md", "AGENTS.md", ".mcp.json"];
if (rel.startsWith(".claude/") || OWNER_FILES.includes(rel)) {
  deny(
    `${rel} is owner-managed (guardrails, agents, operating rules, config). ` +
      "Propose the change to the owner instead of editing it."
  );
}

// 2. Company state is owned by the Chief of Staff only.
if (rel.startsWith(".company/")) {
  if (agent) {
    deny(
      "Only the Chief of Staff updates .company/. " +
        "Report status, decisions and questions in your return contract instead."
    );
  }
  allowSilently();
}

// 3. Main session orchestrates; it does not write product code.
if (!agent) {
  if (isDocs || rel === "README.md" || rel.startsWith("targets/")) allowSilently();
  deny(
    `The Chief of Staff does not write product code (${rel}). ` +
      "Delegate to engineer or codex-engineer (app code, tests) or devops-sre (CI, infra, Makefile)."
  );
}

// 4. Planning and review roles write documents only.
if (!CODE_WRITERS.has(agent)) {
  if (isDocs) allowSilently();
  deny(`${agent} may only write under docs/. Put code suggestions in your report for the engineer.`);
}

// 5. Code writers: docs are always fine; code needs G2 approved and a build phase.
if (isDocs) allowSilently();

const state = loadState(dir);
if (!state) {
  deny("No .company/state.json found. The Chief of Staff must start a target with /target first.");
}
if (!codeUnlocked(state)) {
  deny(
    `Code is locked until the plan is approved. Current phase: ${state.phase}, ` +
      `G2_plan: ${state.gates && state.gates.G2_plan}. Finish planning and get G2 approved by the owner first.`
  );
}

allowSilently();
