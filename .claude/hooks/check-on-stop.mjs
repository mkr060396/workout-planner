// ---------------------------------------------------------------------------
// Stop hook: runs the type check and the tests when Claude finishes a turn,
// but only if files under src/ have changed. If either fails, it exits with
// code 2, which tells Claude Code to keep going and fix the problem instead
// of stopping.
//
// Written in Node (not bash) so it works the same on Windows and macOS/Linux.
// Configured in .claude/settings.json under hooks.Stop.
// ---------------------------------------------------------------------------

import { execSync } from "node:child_process";

// Claude Code sends the hook a JSON payload on stdin.
let input = "";
for await (const chunk of process.stdin) input += chunk;
const payload = input ? JSON.parse(input) : {};

// If we already blocked once this turn and Claude is still stuck, let it stop
// instead of looping forever. The failure was reported the first time.
if (payload.stop_hook_active) process.exit(0);

// Only run when something in src/ changed (uncommitted), so plain questions
// and doc edits don't trigger a full check.
const changed = execSync("git status --porcelain -- src", { encoding: "utf8" });
if (!changed.trim()) process.exit(0);

const checks = [
  ["Type check", "npx tsc --noEmit"],
  ["Tests", "npx vitest run"],
];

for (const [label, command] of checks) {
  try {
    execSync(command, { stdio: "pipe", encoding: "utf8" });
  } catch (error) {
    // Keep the output short: Claude only needs the end of it to find the problem.
    const output = `${error.stdout ?? ""}${error.stderr ?? ""}`.trim();
    const tail = output.split("\n").slice(-40).join("\n");
    console.error(`${label} failed (${command}). Fix this before finishing:\n\n${tail}`);
    process.exit(2);
  }
}

process.exit(0);
