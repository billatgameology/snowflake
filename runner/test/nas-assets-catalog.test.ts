import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  parseNasAssetCatalogV1,
  type NasAssetCatalogV1,
  type NasManifestSelectorV1,
  type NasOwnerManifestV1,
} from "../../scripts/nas-asset-lib.ts";

const REPOSITORY_ROOT = fileURLToPath(new URL("../../", import.meta.url));
const CATALOG_PATH = `${REPOSITORY_ROOT}docs/nas-assets.json`;
const CATALOG_SOURCE = readFileSync(CATALOG_PATH, "utf8");
const CATALOG = parseNasAssetCatalogV1(CATALOG_SOURCE);

type Aggregate = { readonly files: number; readonly bytes: number };
type JsonRecord = Record<string, unknown>;

const asRecord = (value: unknown, label: string): JsonRecord => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} is not an object`);
  }
  return value as JsonRecord;
};

const asArray = (value: unknown, label: string): readonly unknown[] => {
  if (!Array.isArray(value)) throw new Error(`${label} is not an array`);
  return value;
};

const asNumber = (value: unknown, label: string): number => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} is not a non-negative safe integer`);
  }
  return value;
};

const asString = (value: unknown, label: string): string => {
  if (typeof value !== "string") throw new Error(`${label} is not a string`);
  return value;
};

const sumRows = (rows: readonly unknown[], label: string): Aggregate => ({
  files: rows.length,
  bytes: rows.reduce<number>(
    (total, row, index) => total + asNumber(asRecord(row, `${label}[${index}]`).bytes, `${label}[${index}].bytes`),
    0,
  ),
});

const pathMatches = (path: string, prefix: string): boolean =>
  path === prefix || path.startsWith(`${prefix}/`);

const selectorMatchesPath = (
  path: string,
  selector: Extract<NasManifestSelectorV1, { readonly kind: "path-prefixes" }>,
): boolean =>
  selector.include.some((prefix) => pathMatches(path, prefix)) &&
  !selector.exclude.some((prefix) => pathMatches(path, prefix));

const selectPathRows = (
  rows: readonly unknown[],
  selector: Extract<NasManifestSelectorV1, { readonly kind: "path-prefixes" }>,
  label: string,
): Aggregate => {
  const selected = rows.filter((row, index) => {
    const path = asString(asRecord(row, `${label}[${index}]`).path, `${label}[${index}].path`);
    return selectorMatchesPath(path, selector);
  });
  return sumRows(selected, `${label}.selected`);
};

const parseTrackedManifest = (manifest: NasOwnerManifestV1): unknown =>
  JSON.parse(readFileSync(`${REPOSITORY_ROOT}${manifest.path}`, "utf8")) as unknown;

const aggregateTrackedSelector = (manifest: NasOwnerManifestV1): Aggregate => {
  if (manifest.storage !== "tracked") throw new Error(`not a tracked manifest: ${manifest.path}`);
  if (manifest.selector.kind === "documented-only") {
    throw new Error(`documented-only selector is not machine aggregable: ${manifest.path}`);
  }

  const parsed = asRecord(parseTrackedManifest(manifest), manifest.path);
  if (manifest.format === "snowflake-nas-ledger-v1") {
    const rows = asArray(parsed.files, `${manifest.path}.files`);
    if (manifest.selector.kind === "all") return sumRows(rows, `${manifest.path}.files`);
    if (manifest.selector.kind !== "path-prefixes") {
      throw new Error(`unsupported ledger selector ${manifest.selector.kind}`);
    }
    return selectPathRows(rows, manifest.selector, `${manifest.path}.files`);
  }

  if (manifest.format === "out-tree-digest-manifest-v1") {
    const trees = asRecord(parsed.trees, `${manifest.path}.trees`);
    if (manifest.selector.kind === "all") {
      return {
        files: asNumber(parsed.totalFiles, `${manifest.path}.totalFiles`),
        bytes: asNumber(parsed.totalBytes, `${manifest.path}.totalBytes`),
      };
    }
    if (manifest.selector.kind !== "json-tree-key") {
      throw new Error(`unsupported out-tree selector ${manifest.selector.kind}`);
    }
    const tree = asRecord(trees[manifest.selector.key], `${manifest.path}.trees.${manifest.selector.key}`);
    const files = asRecord(tree.files, `${manifest.path}.trees.${manifest.selector.key}.files`);
    const independentlySummed = sumRows(Object.values(files), `${manifest.path}.trees.${manifest.selector.key}.files`);
    expect(independentlySummed).toEqual({
      files: asNumber(tree.fileCount, `${manifest.path}.trees.${manifest.selector.key}.fileCount`),
      bytes: asNumber(tree.bytes, `${manifest.path}.trees.${manifest.selector.key}.bytes`),
    });
    return independentlySummed;
  }

  if (manifest.format === "gutcheck-research-inventory-v1") {
    if (manifest.selector.kind !== "all") {
      throw new Error(`unsupported media-inventory selector ${manifest.selector.kind}`);
    }
    const rows = asArray(parsed.files, `${manifest.path}.files`);
    const aggregate = sumRows(rows, `${manifest.path}.files`);
    const totals = asRecord(parsed.totals, `${manifest.path}.totals`);
    expect(aggregate).toEqual({
      files: asNumber(totals.files, `${manifest.path}.totals.files`),
      bytes: asNumber(totals.bytes, `${manifest.path}.totals.bytes`),
    });
    return aggregate;
  }

  if (manifest.format === "gutcheck-large-inventory-v1") {
    if (manifest.selector.kind !== "all") {
      throw new Error(`unsupported large-inventory selector ${manifest.selector.kind}`);
    }
    const loose = sumRows(asArray(parsed.files, `${manifest.path}.files`), `${manifest.path}.files`);
    const archives = sumRows(asArray(parsed.archives, `${manifest.path}.archives`), `${manifest.path}.archives`);
    return { files: loose.files + archives.files, bytes: loose.bytes + archives.bytes };
  }

  throw new Error(`unsupported machine-readable tracked manifest format ${manifest.format}`);
};

const collectionByReference = (
  catalog: NasAssetCatalogV1,
  reference: string,
): NasAssetCatalogV1["collections"][number] | undefined =>
  catalog.collections.find((collection) => `${collection.assetId}@${collection.version}` === reference);

describe("tracked NAS asset catalogue", () => {
  it("loads the strict real catalogue and pins the read-only census dispositions", () => {
    const expected = {
      "gutcheck-generated-public@2026-08-15": ["active", 22190, 457429171007],
      "earlier-phase3-visual@2026-08-01": ["active", 10, 984164],
      "research-private-freeze@2026-08-11": ["active", 3778, 2024519833],
      "research-tracked-record-mirror@2026-08-11": ["unavailable", 20, 948955],
      "gutcheck-git-record-mirrors@2026-08-15": ["unavailable", 128, 174537],
      "gutcheck-generated-diagnostic-frames@2026-08-15": ["active", 434, 666233360],
      "gutcheck-workspace-remainder@2026-08-15": ["unavailable", 369, 167584091],
      "gutcheck-retained-archives@2026-08-07": ["provisional", 6, 10721854876],
      "out-legacy-scratch-archives@2026-08-15": ["provisional", 2, 41999619],
      "phase10-source-intake@2026-08-21-v1": ["active", 1, 9040679],
      "phase9-failed-debug@2026-08-13": ["provisional", 10, 85153],
      "phase6-arm64-host-record@2026-08-12": ["provisional", 55, 43644],
      "wp3-phase4-review@2026-08-12": ["provisional", 21, 2530556],
      "research-recovery-scratch@2026-08-11": ["unavailable", 72870, 1973370642],
      "research-mac-snapshot@2026-08-15": ["provisional", 1, 1172661248],
      "phase8b-derived@2026-08-15": ["provisional", 66, 11636810],
      "phase8b-search@2026-08-15": ["provisional", 115, 232427655],
      "phase9-search@2026-08-15": ["provisional", 3, 631494],
      "post-phase9-intake@2026-08-13": ["provisional", 26, 165722101],
      "research-copy-verification-residue@2026-08-10": ["unavailable", 24, 110412535],
      "earlier-phase2b@2026-08-01": ["active", 11, 60438811],
      "earlier-phase4@2026-08-01": ["active", 125, 519684864],
      "earlier-phase4-visual@2026-08-01": ["active", 21, 1924721],
      "earlier-phase5@2026-08-01": ["active", 78, 80944402],
      "earlier-phase5-wp5-0a611e7@2026-08-01": ["active", 78, 79697941],
      "earlier-phase5-wp5-0a611e7-original@2026-08-01": ["active", 78, 79697941],
      "earlier-phase5-wp7-32eed48-superseded@2026-08-01": ["active", 78, 80944780],
      // Windows write lane (docs/plans/nas-asset-governance.md): applied and verified
      // 2026-08-20; the seven earlier-* completions above activated in the same batch.
      "windows-phase6-ladder-workspace@2026-08-20": ["active", 9, 131247],
      "windows-repo-bundle@2026-08-20": ["active", 3, 10011107],
      "windows-out-scratch@2026-08-20": ["active", 7853, 1723570732],
      "windows-out-gate-artifacts@2026-08-20": ["active", 28, 137079788],
      "gutcheck-growth-scientific@2026-08-26": ["active", 6_308, 84_247_312_054],
      "render-worktrees-closeout@2026-09-04": ["active", 18_932, 130_479_382_836],
      "post-phase10-science-output@2026-10-01": ["active", 15, 304_047_835],
      "local-worktree-closeout@2026-10-01": ["active", 15, 151_154_825],
      "bld-first-batch-output@2026-10-08": ["active", 2_061, 1_050_129_781],
      "hil-completed-runs@2026-10-09": ["active", 6, 135_501_385],
      "hil-exploration-results@2026-10-21": ["active", 18, 739_465_345],
      "bld-growth-dynamics@2026-10-21-v1": ["active", 2, 196_041_058],
      "warm-switch-recovery@2026-11-11": ["active", 103, 56_351_044],
      "hil-exploration@2026-11-18": ["active", 10, 4_180_556_927],
      "hil-growth-dynamics@2026-10-21-v1": ["active", 4, 264_715_578],
      "hil-adventures@2026-11-12": ["active", 4, 616_142_225],
      "hil-onset-followup@2026-11-13": ["active", 4, 240_789_173],
      "hil-transfer@2026-11-22": ["active", 8, 3_305_372_868],
      "hil-front-forecast@2026-11-26": ["active", 8, 195_162_421],
      // Registered 2026-12-01, published and fresh-restored 2026-12-02 UTC
      // (docs/plans/phase10-program-preservation-dec01.md).
      "phase10-oracle-modes-runs@2026-12-01": ["active", 1_019, 1_188_116_660],
      "phase10-axisymmetric-runs@2026-12-01": ["active", 773, 720_682_558],
      "phase10-program-sources@2026-12-01": ["active", 8, 5_643_854],
      // Registered, published and fresh-restored 2026-12-05
      // (docs/plans/phase10-program-preservation-dec01.md, D).
      "phase10-stepped-surface-runs@2026-12-05": ["active", 398, 846_993_263],
      // Registered, published and fresh-restored 2026-12-06
      // (docs/plans/phase10-program-preservation-dec01.md, E).
      "hil-central-filling@2026-11-11": ["active", 4_372, 8_786_614_182],
      // Registered, published and fresh-restored 2026-12-06 Pacific (2026-12-07 UTC)
      // (docs/plans/phase10-program-preservation-dec01.md, F and G).
      "phase10-closeout-runs@2026-12-06": ["active", 3_225, 1_498_574_492],
      "phase10-levitation-sources@2026-12-06": ["active", 2, 3_547_344],
    } as const;

    expect(Object.fromEntries(CATALOG.collections.map((collection) => [
      `${collection.assetId}@${collection.version}`,
      [collection.state, collection.aggregate.files, collection.aggregate.bytes],
    ]))).toEqual(expected);
    expect(CATALOG.overlays.map((overlay) => overlay.overlayId)).toEqual([
      "research-media-subset",
      "gutcheck-large-products-and-archives",
      "phase3-visual-historical-owner",
      "phase2b-historical-owner",
      "phase4-historical-owner",
      "phase4-visual-historical-owner",
      "phase5-historical-owner",
      "phase5-wp5-0a611e7-historical-owner",
      "phase5-wp5-0a611e7-original-historical-owner",
      "phase5-wp7-32eed48-superseded-historical-owner",
    ]);
    expect(CATALOG.systemExclusions.map((exclusion) => exclusion.path)).toEqual([
      "#recycle",
      ".DS_Store",
      "_control",
    ]);
  });

  it("recomputes every tracked manifest byte length and digest", () => {
    const manifests = [
      ...CATALOG.collections.flatMap((collection) => collection.ownerManifest === null ? [] : [collection.ownerManifest]),
      ...CATALOG.overlays.map((overlay) => overlay.manifest),
    ].filter((manifest) => manifest.storage === "tracked");
    const unique = new Map<string, NasOwnerManifestV1>();
    for (const manifest of manifests) {
      const prior = unique.get(manifest.path);
      if (prior !== undefined) {
        expect({ bytes: manifest.bytes, sha256: manifest.sha256 }).toEqual({
          bytes: prior.bytes,
          sha256: prior.sha256,
        });
      } else {
        unique.set(manifest.path, manifest);
      }
    }

    for (const manifest of unique.values()) {
      const bytes = readFileSync(`${REPOSITORY_ROOT}${manifest.path}`);
      expect(bytes.byteLength, manifest.path).toBe(manifest.bytes);
      expect(createHash("sha256").update(bytes).digest("hex"), manifest.path).toBe(manifest.sha256);
    }
  });

  it("keeps public owner-manifest checkout bytes independent of line-ending settings", () => {
    const publicManifestPaths = [...new Set(CATALOG.collections.flatMap((collection) => {
      const manifest = collection.ownerManifest;
      return manifest?.storage === "tracked" && manifest.path.startsWith("docs/nas-assets/manifests/")
        ? [manifest.path]
        : [];
    }))];
    expect(publicManifestPaths.length).toBeGreaterThan(0);
    const attributes = execFileSync(
      "git",
      ["check-attr", "text", "--", ...publicManifestPaths],
      { cwd: REPOSITORY_ROOT, encoding: "utf8" },
    );
    for (const manifestPath of publicManifestPaths) {
      expect(attributes).toContain(`${manifestPath}: text: unset`);
    }
  });

  it("binds every active restore declaration to the real destination-aware commands", () => {
    const pkg = JSON.parse(readFileSync(`${REPOSITORY_ROOT}package.json`, "utf8")) as {
      readonly scripts: Readonly<Record<string, string>>;
    };
    expect(pkg.scripts["assets:restore"]).toBe("node scripts/nas-asset-restore.ts restore");
    expect(pkg.scripts["assets:verify-restored"]).toBe("node scripts/nas-asset-restore.ts verify");

    for (const collection of CATALOG.collections.filter(({ state }) => state === "active")) {
      const identity = `${collection.assetId}@${collection.version}`;
      const destination = `out/restores/${collection.assetId}-${collection.version}`;
      expect(collection.restore.command, identity).toBe(
        `npm run assets:restore -- --collection ${identity} --to ${destination}`,
      );
      expect(collection.restore.verifyCommand, identity).toBe(
        `npm run assets:verify-restored -- --collection ${identity} --from ${destination}`,
      );
    }
  });

  it("re-derives every machine-readable tracked owner selection", () => {
    for (const collection of CATALOG.collections) {
      const manifest = collection.ownerManifest;
      if (
        manifest === null ||
        manifest.storage !== "tracked" ||
        manifest.selector.kind === "documented-only"
      ) {
        continue;
      }
      expect(aggregateTrackedSelector(manifest), `${collection.assetId}@${collection.version}`).toEqual(
        collection.aggregate,
      );
    }
  });

  it("assigns every live ledger row to exactly one collection owner", () => {
    const ledgerPath = `${REPOSITORY_ROOT}docs/nas-ledger.json`;
    const ledger = asRecord(JSON.parse(readFileSync(ledgerPath, "utf8")) as unknown, ledgerPath);
    const rows = asArray(ledger.files, `${ledgerPath}.files`);
    const ledgerBackedCollections = CATALOG.collections.filter(
      (collection) => collection.ownerManifest?.path === "docs/nas-ledger.json",
    );
    const owners = ledgerBackedCollections.map((collection) => {
      const manifest = collection.ownerManifest!;
      if (
        manifest.storage !== "tracked" ||
        manifest.format !== "snowflake-nas-ledger-v1" ||
        manifest.selector.kind !== "path-prefixes"
      ) {
        throw new Error(`${collection.assetId}@${collection.version} has an unsupported ledger owner binding`);
      }
      return {
        identity: `${collection.assetId}@${collection.version}`,
        selector: manifest.selector,
      };
    });
    expect(owners.length).toBeGreaterThan(0);

    for (const [index, row] of rows.entries()) {
      const path = asString(asRecord(row, `${ledgerPath}.files[${index}]`).path, `${ledgerPath}.files[${index}].path`);
      expect(path.startsWith("collections/"), path).toBe(true);
      expect(pathMatches(path, "_control"), path).toBe(false);
      expect(
        pathMatches(path, "collections/gutcheck-workspace-remainder/2026-08-15/payload"),
        path,
      ).toBe(false);

      const matchingOwners = owners
        .filter(({ selector }) => selectorMatchesPath(path, selector))
        .map(({ identity }) => identity);
      expect(matchingOwners, path).toHaveLength(1);
    }
  });

  it("checks machine-readable overlay scopes without turning them into competing owners", () => {
    const overlays = Object.fromEntries(CATALOG.overlays.map((overlay) => [overlay.overlayId, overlay]));
    expect(aggregateTrackedSelector(overlays["research-media-subset"]!.manifest)).toEqual({
      files: 2477,
      bytes: 2013534785,
    });
    expect(aggregateTrackedSelector(overlays["gutcheck-large-products-and-archives"]!.manifest)).toEqual({
      files: 1651,
      bytes: 52869829197,
    });

    const phase3Overlay = aggregateTrackedSelector(overlays["phase3-visual-historical-owner"]!.manifest);
    expect(phase3Overlay).toEqual(
      collectionByReference(CATALOG, "earlier-phase3-visual@2026-08-01")?.aggregate,
    );
  });

  it("binds each retained private collection to its standard private owner manifest", () => {
    const privateSelections = CATALOG.collections.filter(
      (collection) => collection.ownerManifest?.storage === "nas-private",
    );
    expect(privateSelections.map((collection) => `${collection.assetId}@${collection.version}`)).toEqual([
      "research-private-freeze@2026-08-11",
      "research-mac-snapshot@2026-08-15",
      "phase8b-derived@2026-08-15",
      "phase8b-search@2026-08-15",
      "phase9-search@2026-08-15",
      "post-phase9-intake@2026-08-13",
      "phase10-source-intake@2026-08-21-v1",
      "phase10-program-sources@2026-12-01",
      "phase10-levitation-sources@2026-12-06",
    ]);
    for (const collection of privateSelections) {
      const identity = `${collection.assetId}@${collection.version}`;
      expect(collection.ownerManifest).toMatchObject({
        storage: "nas-private",
        path: `collections/${collection.assetId}/${collection.version}/manifest.private.jsonl`,
        format: "snowflake-nas-private-owner-jsonl-v1",
        selector: {
          kind: "jsonl-field-equals",
          recordType: "file",
          field: "collection",
          equals: identity,
        },
      });
    }

    for (const assetId of [
      "gutcheck-git-record-mirrors",
      "gutcheck-workspace-remainder",
      "research-recovery-scratch",
      "research-tracked-record-mirror",
      "research-copy-verification-residue",
    ]) {
      const collection = CATALOG.collections.find((entry) => entry.assetId === assetId);
      expect(collection).toMatchObject({
        state: "unavailable",
        locator: null,
        ownerManifest: null,
        serve: { policy: "deny", prefixes: [] },
      });
      expect(collection?.historicalRepoPath).not.toBeNull();
    }

    const serialized = CATALOG_SOURCE.toLowerCase();
    for (const forbidden of ["openalex", "api-key", "apikey", "access-token", "credential"]) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it("resolves every external-evidence authority and requires accepted decisions", () => {
    const external = CATALOG.collections.filter((collection) => collection.storageClass === "external-evidence");
    expect(external.length).toBeGreaterThan(0);
    for (const collection of external) {
      const authority = collection.externalEvidenceAuthority;
      expect(authority, collection.assetId).not.toBeNull();
      if (authority === null) continue;
      for (const decision of authority.decisionRefs) {
        const text = readFileSync(`${REPOSITORY_ROOT}${decision}`, "utf8");
        expect(text, `${collection.assetId}: ${decision}`).toMatch(/\*\*Status:\*\* accepted/iu);
      }
      for (const record of [...authority.planRefs, ...authority.claimRefs]) {
        expect(() => readFileSync(`${REPOSITORY_ROOT}${record}`), `${collection.assetId}: ${record}`).not.toThrow();
      }
    }
  });
});
