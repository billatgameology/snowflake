import { describe, expect, it } from "vitest";
import {
  phase9DbtEqualHistoryMse,
  phase9DbtIntegerSecondGrid,
  phase9DbtIntegrateMassRatios,
  phase9DbtSummarizeResiduals,
  type Phase9DbtCondition,
} from "../src/phase9-dbt-model.ts";
import {
  PHASE10_F2_GROUPS,
  phase10CheckContinuumReproduction,
  phase10GateBandG1,
  phase10MarkF1,
  phase10MarkF2,
  phase10MarkF3,
  phase10MarkF4,
  phase10MatchesRegistered,
  type Phase10ConditionRecord,
  type Phase10LoadedHistory,
  type Phase10RegisteredPhase9,
} from "../src/phase10-kinetic-sphere-main.ts";

const seven = (value: number): number =>
  Number.isInteger(value) || value === 0 ? value : Number(value.toPrecision(7));

function record(tempC: number, sigmaIcePercent: number, initialRadiusUm: number): Phase10ConditionRecord {
  return {
    tempC,
    tempRangeC: 0.1,
    pressurePa: 97_020,
    sigmaIcePercent,
    sigmaIceRangePercent: 1.1,
    initialRadiusUm,
    initialRadiusRangeUm: 0.2,
  };
}

/** A synthetic history whose "observations" are the continuum prediction with a small wobble. */
function loaded(id: string, conditions: Phase10ConditionRecord, samples: number): Phase10LoadedHistory {
  const condition: Phase9DbtCondition = {
    tempK: conditions.tempC + 273.15,
    pressurePa: conditions.pressurePa,
    excessIceSupersaturationFraction: conditions.sigmaIcePercent / 100,
    initialRadiusUm: conditions.initialRadiusUm,
  };
  const timesS = phase9DbtIntegerSecondGrid(samples - 1);
  const clean = phase9DbtIntegrateMassRatios(condition, { kind: "continuum" }, timesS);
  return {
    id,
    recordId: `SYNTHETIC-${id}`,
    conditionRecord: conditions,
    history: {
      id,
      condition,
      timesS,
      observedMassRatios: clean.map((value, index) =>
        index === 0 ? value : value * (1 - 0.3 * Math.sin(index * 0.11) ** 2)),
    },
    inPhase9Roster: true,
    inPhase9Domain: true,
    rowSha256: "0".repeat(64),
    rowByteLength: 1,
    sourceRowCount: samples,
    lastSourceTimeS: samples - 1,
    duplicateRowCount: 0,
    timeZeroAnchorInserted: false,
  };
}

/** The "registered" record, computed by the Phase 9 functions alone and rounded as published. */
function registeredFor(histories: readonly Phase10LoadedHistory[]): Phase10RegisteredPhase9 {
  const summaries = histories.map((entry) => phase9DbtSummarizeResiduals(
    entry.history.observedMassRatios,
    phase9DbtIntegrateMassRatios(entry.history.condition, { kind: "continuum" }, entry.history.timesS),
  ));
  return {
    rosterIds: histories.map((entry) => entry.id),
    continuumFamilyMse: seven(phase9DbtEqualHistoryMse(summaries)),
    rescaleFamilyMse: 0.6578183,
    perHistory: new Map(histories.map((entry, index) => [entry.id, {
      continuum: {
        mse: seven(summaries[index].mse),
        endResidual: seven(summaries[index].endResidual),
        meanSignedResidual: seven(summaries[index].meanSignedResidual),
        sampleCount: summaries[index].sampleCount,
      },
      rescaleMse: 0,
      rescaleMultiplier: 0,
    }])),
    rosterPins: new Map(),
  };
}

/** Move a published seven-digit number by one unit in its last digit. */
function lastDigitUp(value: number): number {
  const exponent = Math.floor(Math.log10(Math.abs(value)));
  return Number((value + 10 ** (exponent - 6)).toPrecision(7));
}

describe("Phase 10 kinetic-sphere driver: marks and registered-score checks", () => {
  it("marks F1 on both facet scores, at and around each end of 20 to 50", () => {
    expect(phase10MarkF1(43.61193, 29.54744)).toBe("hit");
    expect(phase10MarkF1(20, 50)).toBe("hit");
    expect(phase10MarkF1(19.99, 30)).toBe("split");
    expect(phase10MarkF1(30, 50.01)).toBe("split");
    expect(phase10MarkF1(19.99, 50.01)).toBe("miss");
    expect(phase10MarkF1(87.45272, 4)).toBe("miss");
  });

  it("marks F2 on exactly sixteen values and refuses a missing one", () => {
    expect(PHASE10_F2_GROUPS.map((group) => group.ids.length)).toEqual([2, 6]);
    expect(PHASE10_F2_GROUPS.flatMap((group) => [...group.ids])).toEqual([
      "724b", "724c", "725c", "725e", "805a", "805b", "805h", "805l",
    ]);
    const inside = PHASE10_F2_GROUPS.flatMap((group) =>
      group.ids.flatMap(() => [
        { band: group.band, value: group.band[0] },
        { band: group.band, value: group.band[1] },
      ]));
    expect(inside).toHaveLength(16);
    expect(phase10MarkF2(inside)).toEqual({ inside: 16, total: 16, outcome: "hit" });
    const oneOut = inside.map((entry, index) =>
      index === 5 ? { ...entry, value: entry.band[1] + 1e-9 } : entry);
    expect(phase10MarkF2(oneOut)).toEqual({ inside: 15, total: 16, outcome: "miss" });
    const oneLow = inside.map((entry, index) =>
      index === 0 ? { ...entry, value: entry.band[0] - 1e-9 } : entry);
    expect(phase10MarkF2(oneLow).outcome).toBe("miss");
    // A history that dropped out, or one too short to reach 300 s, must not turn into a hit.
    expect(() => phase10MarkF2(inside.slice(0, 14))).toThrow(/sixteen values/u);
    expect(() => phase10MarkF2(inside.map((entry, index) =>
      index === 3 ? { ...entry, value: null } : entry))).toThrow(/no finite value/u);
  });

  it("marks F3 on the range of all sixteen constants and on the win count", () => {
    const constants = Array.from({ length: 16 }, (_unused, index) => 0.008 + index * 0.0001);
    expect(phase10MarkF3(constants, 14)).toEqual({ inside: 16, outcome: "hit" });
    expect(phase10MarkF3(constants, 13)).toEqual({ inside: 16, outcome: "miss" });
    // The reported case: one fold constant just under the floor, fifteen wins.
    expect(phase10MarkF3([0.007682438, ...constants.slice(1)], 15)).toEqual({ inside: 15, outcome: "miss" });
    expect(phase10MarkF3([...constants.slice(0, 15), 0.0095000001], 16).outcome).toBe("miss");
    expect(() => phase10MarkF3(constants.slice(1), 16)).toThrow(/sixteen/u);
  });

  it("marks F4 by a strict comparison with the registered score", () => {
    expect(phase10MarkF4(0.395429, 0.6578183)).toBe("hit");
    expect(phase10MarkF4(0.6578183, 0.6578183)).toBe("miss");
    expect(phase10MarkF4(0.8802269, 0.6578183)).toBe("miss");
  });

  it("reads the G1 band from both facet scores", () => {
    expect(phase10GateBandG1(43.61193, 29.54744)).toMatch(/^20-to-50/u);
    expect(phase10GateBandG1(20, 50)).toMatch(/^20-to-50/u);
    expect(phase10GateBandG1(4.9, 4.9)).toMatch(/^under-5/u);
    expect(phase10GateBandG1(4.9, 5)).toBe("outside every band the plan named");
    expect(phase10GateBandG1(87, 30)).toMatch(/^87-or-above/u);
    expect(phase10GateBandG1(86.99, 30)).toBe("outside every band the plan named");
    // The condition-range shifts the table reports leave the band: this is the non-robust case.
    expect(phase10GateBandG1(28.0879, 17.53178)).toBe("outside every band the plan named");
    expect(phase10GateBandG1(63.34668, 45.39309)).toBe("outside every band the plan named");
  });

  it("matches a registered number at seven digits and not beyond", () => {
    expect(phase10MatchesRegistered(87.452718635, 87.45272)).toBe(true);
    expect(phase10MatchesRegistered(87.452724, 87.45272)).toBe(true);
    expect(phase10MatchesRegistered(87.45273, 87.45272)).toBe(false);
    expect(phase10MatchesRegistered(87.452714, 87.45272)).toBe(false);
    expect(phase10MatchesRegistered(500, 500)).toBe(true);
    expect(() => phase10MatchesRegistered(Number.NaN, 1)).toThrow(/non-finite/u);
  });

  it("reproduces a registered continuum record and refuses a seventh-digit change", () => {
    const histories = [
      loaded("s1", record(-33.8, 17, 8.9), 80),
      loaded("s2", record(-35.7, 28.6, 10.3), 60),
    ];
    const registered = registeredFor(histories);
    const good = phase10CheckContinuumReproduction(histories, registered) as {
      allMatch: boolean; familyMatch: boolean; perHistory: { [id: string]: { match: boolean } };
    };
    expect(good.allMatch).toBe(true);
    expect(good.familyMatch).toBe(true);
    expect(registered.continuumFamilyMse).toBeGreaterThan(0.01);

    // Negative control 1: the family value moved by one unit in its seventh digit.
    const family = phase10CheckContinuumReproduction(histories, {
      ...registered,
      continuumFamilyMse: lastDigitUp(registered.continuumFamilyMse),
    }) as typeof good;
    expect(family.familyMatch).toBe(false);
    expect(family.allMatch).toBe(false);
    expect(family.perHistory.s1.match).toBe(true);

    // Negative controls 2 to 5: each per-history field moved, one at a time.
    const base = registered.perHistory.get("s2")?.continuum;
    if (base === undefined) throw new Error("missing synthetic record");
    for (const mutated of [
      { ...base, mse: lastDigitUp(base.mse) },
      { ...base, endResidual: lastDigitUp(base.endResidual) },
      { ...base, meanSignedResidual: lastDigitUp(base.meanSignedResidual) },
      { ...base, sampleCount: base.sampleCount + 1 },
    ]) {
      const perHistory = new Map(registered.perHistory);
      perHistory.set("s2", { continuum: mutated, rescaleMse: 0, rescaleMultiplier: 0 });
      const result = phase10CheckContinuumReproduction(histories, { ...registered, perHistory }) as typeof good;
      expect(result.perHistory.s2.match).toBe(false);
      expect(result.perHistory.s1.match).toBe(true);
      expect(result.allMatch).toBe(false);
    }

    // Negative control 6: an observation changed, so the published record no longer describes it.
    const tampered = histories.map((entry, index) => index === 0
      ? {
          ...entry,
          history: {
            ...entry.history,
            observedMassRatios: entry.history.observedMassRatios.map((value, sample) =>
              sample === 40 ? value * 1.001 : value),
          },
        }
      : entry);
    expect((phase10CheckContinuumReproduction(tampered, registered) as typeof good).allMatch).toBe(false);

    // A roster entry with no history is a refusal, not a silent skip.
    expect(() => phase10CheckContinuumReproduction(histories.slice(0, 1), registered))
      .toThrow(/missing registered history s2/u);
  });
});
