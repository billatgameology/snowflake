// WP4 V1-V3 protocol item 8, check 9: the S6 import audit phase10C0VS6ImportClosure, unchanged, on
// solver-axi/src/index.ts. The audit itself throws on process, globalThis, require, Reflect and
// Function; it reports external packages, builtin modules and test-hook names without throwing,
// so this test asserts on its report: the closure stays within solver-axi/src and core/src and
// names no external package, builtin module or test hook. Rule 14A: a stray Node or solver-cpu
// import would break "depends only on core", and nothing else checks solver-axi.
//
// The audit binds the root package.json, package-lock.json, tsconfig.json and every workspace
// manifest to the committed HEAD blobs, so this test passes only once those root changes are
// committed (protocol item 1).

import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { phase10C0VS6ImportClosure } from "../../runner/src/phase10-c0v-s6-import-audit.ts";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));

describe("solver-axi import boundary (protocol item 8, check 9)", () => {
  it("closes over solver-axi/src and core/src only, with no package, builtin or test hook", () => {
    const receipt = phase10C0VS6ImportClosure(REPO_ROOT, "solver-axi/src/index.ts");
    const paths = receipt.closure.map((entry) => entry.path);
    expect(receipt.rootModule.path).toBe("solver-axi/src/index.ts");
    for (const path of paths) {
      expect(path.startsWith("solver-axi/src/") || path.startsWith("core/src/"), path).toBe(true);
    }
    // The solver's own modules are all reached, and core through its package entry.
    for (const module of ["rings", "grid", "body", "kinetics", "operator", "pcg", "steady", "growth", "index"]) {
      expect(paths).toContain(`solver-axi/src/${module}.ts`);
    }
    expect(paths).toContain("core/src/index.ts");
    expect(paths).toContain("core/src/libbrecht.ts");
    expect(paths.some((path) => path.startsWith("solver-cpu/"))).toBe(false);
    expect(receipt.externalPackages).toEqual([]);
    expect(receipt.builtinModules).toEqual([]);
    expect(receipt.forbiddenIdentifiers).toEqual([]);
    expect(receipt.forbiddenPaths).toEqual([]);
  });
});
