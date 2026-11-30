// ADR 0064 item 5 and item 8 — the exploratory runner command has no registered protocol for
// balance-hv-facet-v7. A growth run under that policy needs a roster with a matched
// aggregate-hv-g1h1-v6 control registered in the program plan, so the flag is refused by name
// before any solver is built. The control below is the same command under a policy the runner
// does support: it runs and writes, so the policy is what is refused.

import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

const temporaryDirectories: string[] = [];

afterEach(() => {
  while (temporaryDirectories.length > 0) {
    rmSync(temporaryDirectories.pop() as string, { recursive: true, force: true });
  }
});

function growLk(policy: string, output: string) {
  return spawnSync(
    process.execPath,
    [
      "runner/src/main.ts",
      "grow-lk",
      "--temp-c",
      "-15",
      "--sigma-inf",
      "0.002",
      "--dims",
      "8,8,8",
      "--steps",
      "0",
      "--metrics-every",
      "0",
      "--surface-policy",
      policy,
      "--out",
      output,
    ],
    { cwd: process.cwd(), encoding: "utf8" },
  );
}

describe("grow-lk and balance-hv-facet-v7 (ADR 0064)", () => {
  it("refuses the policy by name, as a recognised policy without a runner protocol, and writes nothing", () => {
    const directory = mkdtempSync(join(tmpdir(), "vcc-lk-balance-runner-"));
    temporaryDirectories.push(directory);
    const refusedOutput = join(directory, "refused.ckpt");
    const refused = growLk("balance-hv-facet-v7", refusedOutput);
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toMatch(
      /--surface-policy balance-hv-facet-v7 has no registered runner protocol: ADR 0064/,
    );
    // Refused as a known policy, not as an unknown string.
    expect(refused.stderr).not.toMatch(/surface-policy is invalid/);
    expect(refused.stdout).not.toContain("surfacePolicy=");
    expect(existsSync(refusedOutput)).toBe(false);

    const controlOutput = join(directory, "control.ckpt");
    const control = growLk("aggregate-hv-g1h1-v6", controlOutput);
    expect(control.status).toBe(0);
    expect(control.stdout).toContain("surfacePolicy=aggregate-hv-g1h1-v6");
    expect(existsSync(controlOutput)).toBe(true);
  });
});
