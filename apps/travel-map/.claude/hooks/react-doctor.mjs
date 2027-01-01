import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/* --verbose scans on large diffs can exceed spawnSync's 1 MiB default. */
const SPAWN_MAX_BUFFER_BYTES = 16 * 1024 * 1024;

const EDIT_TOOL_NAMES = new Set([
  "Edit",
  "Write",
  "MultiEdit",
  "NotebookEdit",
  "ApplyPatch",
]);

/**
 * Reads a file or standard input without allowing hook diagnostics to crash.
 * @param {string | number} source - The file path or descriptor to read
 * @returns {string} The file contents, or an empty string when reading fails
 */
const readFileOrEmpty = (source) => {
  try {
    return readFileSync(source, "utf8");
  } catch {
    return "";
  }
};

/**
 * Checks whether the completed tool call may have changed source files.
 * @param {Record<string, unknown>} input - The hook payload
 * @returns {boolean} Whether React Doctor should scan the changes
 */
const shouldScan = (input) => {
  const eventName =
    input.hook_event_name || input.eventName || input.event_name;
  if (eventName === "PostToolBatch") {
    const toolCalls = Array.isArray(input.tool_calls) ? input.tool_calls : [];
    return toolCalls.some((toolCall) =>
      EDIT_TOOL_NAMES.has(toolCall.tool_name),
    );
  }
  const toolName = input.tool_name || input.toolName || input.tool;
  return !toolName || EDIT_TOOL_NAMES.has(toolName);
};

const runReactDoctor = (outputPath) => {
  const localBin =
    process.platform === "win32"
      ? "node_modules\\.bin\\react-doctor.cmd"
      : "./node_modules/.bin/react-doctor";
  if (!existsSync(localBin)) return 0;

  const result = spawnSync(
    localBin + " --verbose --scope changed --blocking warning --no-score",
    {
      encoding: "utf8",
      shell: true,
      maxBuffer: SPAWN_MAX_BUFFER_BYTES,
    },
  );
  try {
    writeFileSync(outputPath, (result.stdout || "") + (result.stderr || ""));
  } catch {
    /* Best-effort diagnostic output; hook status remains authoritative. */
  }
  return result.status;
};

/**
 * Removes temporary files without failing an agent hook.
 * @param {...string} paths - The temporary paths to remove
 * @returns {void}
 */
const cleanup = (...paths) => {
  for (const path of paths) {
    try {
      unlinkSync(path);
    } catch {
      /* Temporary files may already be absent after an interrupted hook run. */
    }
  }
};

/**
 * Reads the hook event, runs React Doctor when needed, and reports regressions.
 * @returns {void}
 */
const main = () => {
  let input;
  try {
    input = JSON.parse(readFileOrEmpty(0) || "{}");
  } catch {
    input = {};
  }

  if (!shouldScan(input)) {
    process.exit(0);
  }

  const projectRoot =
    process.env.CLAUDE_PROJECT_DIR || join(__dirname, "../..");
  const outputPath = join(
    tmpdir(),
    `react-doctor-agent-hook-output-${process.pid}.txt`,
  );

  try {
    process.chdir(projectRoot);
  } catch {
    process.exit(0);
  }

  const scanResult = runReactDoctor(outputPath);
  if (scanResult === 0) {
    cleanup(outputPath);
    process.exit(0);
  }

  /*
   * The write above is best-effort (unwritable tmpdir), so the read is too — a
   * hook must never crash the agent loop with a stack trace.
   */
  const scanOutput = readFileOrEmpty(outputPath).trim();
  cleanup(outputPath);

  if (!scanOutput) {
    process.exit(0);
  }

  const message = `React Doctor found issues in the changed files. Review this output and fix the regressions before finishing. For confirmed issues that cannot be fixed now, create GitHub issues with the rule, file/line, confidence, impact, and proposed fix.\n\n${scanOutput}`;

  if (input.hook_event_name === "PostToolBatch") {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PostToolBatch",
          additionalContext: message,
        },
      }),
    );
  } else {
    console.log(JSON.stringify({ additional_context: message }));
  }
};

main();
