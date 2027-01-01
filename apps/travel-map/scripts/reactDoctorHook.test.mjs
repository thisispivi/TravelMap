import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

const hook = fileURLToPath(
  new URL("../.claude/hooks/react-doctor.mjs", import.meta.url),
);

it("only runs the project's installed React Doctor", () => {
  const project = mkdtempSync(join(tmpdir(), "doctor-"));
  const windows = process.platform === "win32";
  const stub = (directory, name) => {
    writeFileSync(
      join(directory, windows ? name + ".cmd" : name),
      windows
        ? "@echo scanned\r\n@exit /b 1"
        : "#!/bin/sh\necho scanned\nexit 1",
      { mode: 0o755 },
    );
  };
  const scan = () => {
    const result = spawnSync(process.execPath, [hook], {
      env: {
        PATH: project,
        TEMP: project,
        ComSpec: process.env.ComSpec,
        PATHEXT: process.env.PATHEXT,
        SystemRoot: process.env.SystemRoot,
        CLAUDE_PROJECT_DIR: project,
      },
      input: "{}",
      encoding: "utf8",
    });
    expect(result.status).toBe(0);
    return result.stdout;
  };

  try {
    for (const runner of ["react-doctor", "pnpm", "npx"]) stub(project, runner);
    expect(scan()).toBe("");
    const bin = join(project, "node_modules", ".bin");
    mkdirSync(bin, { recursive: true });
    stub(bin, "react-doctor");
    expect(JSON.parse(scan()).additional_context).toContain("scanned");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
