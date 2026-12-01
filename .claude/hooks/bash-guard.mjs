// PreToolUse guard for Bash. Blocks production, destructive and irreversible commands,
// and gates external AI workers (Codex CLI, Gemini CLI) behind the owner config and G2.
import { readInput, projectDir, loadState, loadConfig, deny, allowSilently, codeUnlocked } from "./_lib.mjs";

const input = readInput();
const dir = projectDir(input);
const raw = (input.tool_input && input.tool_input.command) || "";
const cmd = raw.replace(/\s+/g, " ").trim();
const state = loadState(dir);
const config = loadConfig(dir);
const agent = input.agent_type || null;
const g4 = state && state.gates && state.gates.G4_production === "approved";

const ESCALATE = " Escalate to the owner through the Chief of Staff with options and a recommendation.";

const rules = [
  // ---------- production ----------
  {
    test: /\bmake\s+deploy-prod\b/,
    reason:
      "Production deploys never run from a local shell. They run in GitHub Actions behind the " +
      "'production' environment approval.",
  },
  {
    test: /\bgh\s+workflow\s+run\b.*\bproduction\b/,
    when: () => config.production_trigger === "owner",
    reason:
      "This company is configured with production_trigger = owner. The owner starts the production " +
      "workflow personally (GitHub > Actions > Deploy > Run workflow). Give them the exact inputs instead.",
  },
  {
    test: /\bgh\s+workflow\s+run\b.*\bproduction\b/,
    when: () => !g4,
    reason: "Gate G4_production is not approved yet. Ask the owner at the G4 gate first.",
  },

  // ---------- git ----------
  {
    test: /\bgit\s+push\b.*(\s--force\b|\s-f\b|\s--force-with-lease\b|\s\+\S)/,
    reason: "Force push is not allowed." + ESCALATE,
  },
  {
    test: /\bgit\s+push\b(?:\s+\S+)*\s+(?:\S+:)?(?:refs\/heads\/)?(main|master)(\s|;|&|$)/,
    reason: "Do not push to main directly. Push a feature branch and open a PR; CI must be green.",
  },

  // ---------- guardrails on GitHub itself ----------
  {
    test: /\bgh\s+api\b.*(-X|--method)\s*(DELETE|PATCH)\b.*\/(protection|environments|rulesets)\b|\bgh\s+api\b.*\/(protection|environments|rulesets)\b.*(-X|--method)\s*(DELETE|PATCH)\b/i,
    reason: "Weakening branch protection, environments or rulesets is owner-only.",
  },

  // ---------- destructive ----------
  {
    test: /\brm\s+(-\S*\s+)*-\S*r\S*\s+(-\S+\s+)*("|')?(\/|~|\$HOME|\.{1,2}|\*)("|')?\/?(\s|;|&|$)/i,
    reason: "Recursive delete of a root, home or whole working directory is blocked.",
  },
  { test: /\bterraform\s+destroy\b|\btofu\s+destroy\b/, reason: "destroy is irreversible." + ESCALATE },
  {
    test: /\b(terraform|tofu)\s+apply\b.*\bprod(uction)?\b/,
    reason: "Production infrastructure changes run only through the approved production pipeline.",
  },
  {
    test: /\bkubectl\b.*\b(apply|delete|scale|patch|edit|replace|rollout)\b.*\bprod(uction)?\b|\bkubectl\b.*\bprod(uction)?\b.*\b(apply|delete|scale|patch|edit|replace|rollout)\b/,
    reason: "Mutating a production cluster from a shell is blocked.",
  },
  {
    test: /\b(DROP\s+(DATABASE|SCHEMA|TABLE)|TRUNCATE\s+TABLE)\b/i,
    reason: "Destructive SQL is irreversible." + ESCALATE,
  },
  {
    test: /\baws\s+\S+\s+(delete-|terminate-|deregister-)|\baws\s+s3\s+(rb\b|rm\b.*--recursive)/,
    reason: "Irreversible AWS operation." + ESCALATE,
  },
  { test: /\boci\s+.*\b(delete|terminate)\b/, reason: "Irreversible OCI operation." + ESCALATE },

  // ---------- supply chain and secrets ----------
  {
    test: /\b(curl|wget)\b[^|]*\|\s*(sudo\s+)?(ba|z)?sh\b/,
    reason: "Piping a downloaded script into a shell is blocked. Download, review, then run.",
  },
  {
    test: /\b(cat|less|more|head|tail|bat|grep)\s[^|;&]*(?<=[\s/'"])\.env(\.(?!example\b|sample\b|template\b)\S+)?(['"]|\s|;|&|$)/,
    reason: "Reading .env files is blocked. Ask for the variable name you need, not its value.",
  },

  // ---------- external AI workers ----------
  {
    test: /\bcodex\b(\s+\S+)*\s+(exec|e)\b/,
    when: () => !config.external_workers.codex,
    reason: "Codex is disabled in .claude/company.json (external_workers.codex = false). Use engineer instead.",
  },
  {
    test: /\bcodex\b(\s+\S+)*\s+(exec|e)\b/,
    when: () => agent !== "codex-engineer",
    reason: "Only the codex-engineer agent may run Codex.",
  },
  {
    test: /\bcodex\b(\s+\S+)*\s+(exec|e)\b/,
    when: () => !codeUnlocked(state),
    reason: "Codex writes code, and code is locked until G2 is approved and the phase is implementation.",
  },
  {
    test: /\bcodex\b.*(--dangerously-bypass-approvals-and-sandbox|--yolo|danger-full-access)/,
    reason: "Codex must run with --sandbox workspace-write, never with full access.",
  },
  {
    test: /\bgemini\b(\s+\S+)*\s+(-p|--prompt)\b/,
    when: () => !config.external_workers.gemini,
    reason: "Gemini CLI is disabled in .claude/company.json (external_workers.gemini = false).",
  },
  {
    test: /\bgemini\b(\s+\S+)*\s+(-p|--prompt)\b/,
    when: () => agent !== "gemini-researcher",
    reason: "Only the gemini-researcher agent may run Gemini CLI.",
  },
  {
    test: /\bgemini\b.*(\s--yolo\b|\s-y\b|--approval-mode[= ](yolo|auto_edit))/,
    reason: "Gemini CLI runs read-only here. Auto-approval modes are blocked.",
  },
];

for (const rule of rules) {
  if (rule.test.test(cmd) && (!rule.when || rule.when())) deny(rule.reason);
}

allowSilently();
