// Shared helpers for the AI Company hooks. Node 18+, no dependencies.
import fs from "node:fs";
import path from "node:path";

export function readInput() {
  try {
    const raw = fs.readFileSync(0, "utf8");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function projectDir(input) {
  return process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
}

export function loadState(dir) {
  const file = path.join(dir, ".company", "state.json");
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

// Owner-managed configuration. Missing or broken file falls back to the safest defaults.
export const CONFIG_DEFAULTS = {
  owner_language: "id-casual",
  production_trigger: "agent",
  default_engineer: "engineer",
  external_workers: { codex: false, gemini: false },
  multi_model_review: false,
  // Coding workers on other models, run through .claude/workers/run-worker.mjs. Added with /add-worker.
  workers: {},
  default_worker: "",
  // Independent reviewers at every gate and every story. "claude" is always available.
  review_panel: ["claude"],
};

export function loadConfig(dir) {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, ".claude", "company.json"), "utf8"));
    return {
      ...structuredClone(CONFIG_DEFAULTS),
      ...raw,
      external_workers: { ...CONFIG_DEFAULTS.external_workers, ...(raw.external_workers || {}) },
    };
  } catch {
    return structuredClone(CONFIG_DEFAULTS);
  }
}

// Gate key -> required Board (BOD) report. The gate cannot be set to "approved" without it.
export const bodReportPath = (gate) => `docs/bod/${gate}.md`;
export const BOD_MARKER = "## Panel verdicts";

// Agents allowed to change product code (after G2, in a build phase).
export const CODE_WRITERS = new Set(["engineer", "codex-engineer", "devops-sre"]);

// True when code work is unlocked: G2 approved and the phase is a build phase.
export function codeUnlocked(state) {
  return Boolean(state && state.gates && state.gates.G2_plan === "approved" && CODE_PHASES.includes(state.phase));
}

// Relative POSIX path inside the project, or null when the path is outside it.
export function relPath(dir, filePath) {
  if (!filePath) return null;
  const abs = path.resolve(dir, filePath);
  const rel = path.relative(dir, abs);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return rel.split(path.sep).join("/");
}

export function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    })
  );
  process.exit(0);
}

export function allowSilently() {
  process.exit(0);
}

export const CODE_PHASES = ["implementation", "staging", "production", "operate"];
