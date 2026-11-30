import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  alphaHK,
  NUCLEATION_PARAM_SETS,
  sigma0BasalFor,
  sigma0PrismFor,
} from "../../core/src/libbrecht.ts";
import {
  phase9DbtContinuumTransferKgM1S1,
  phase9DbtFitContinuumRescale,
  phase9DbtFitPrimaryLeaveOneHistoryOut,
  phase9DbtIntegerSecondGrid,
  phase9DbtIntegrateMassRatios,
  phase9DbtSphereMassKg,
  phase9DbtSummarizeResiduals,
  type Phase9DbtCondition,
  type Phase9DbtHistory,
} from "../src/phase9-dbt-model.ts";
import {
  PHASE10_KINETIC_SPHERE_CLAIM_BOUNDARY,
  PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K,
  phase10KineticFluxScaleKgM2S,
  phase10KineticSphereContinuumTransferKgM1S1,
  phase10KineticSphereFitBarrier,
  phase10KineticSphereFitConstantAlphaHK,
  phase10KineticSphereFitContinuumRescale,
  phase10KineticSphereIntegrateMassRatios,
  phase10KineticSphereLeaveOneHistoryOutBarrier,
  phase10KineticSphereLeaveOneHistoryOutConstantAlphaHK,
  phase10KineticSphereLeaveOneHistoryOutContinuumRescale,
  phase10KineticSphereMassDerivativeKgS,
  phase10KineticSphereReplicatedContinuumTransferKgM1S1,
  phase10KineticSphereSurfaceState,
  type Phase10SurfaceKinetics,
} from "../src/phase10-kinetic-sphere.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** The six registered conditions, read from the published Phase 9 launch manifest. */
function registeredConditions(): readonly { id: string; condition: Phase9DbtCondition; samples: number }[] {
  const launch = JSON.parse(readFileSync(
    resolve(REPO, "evidence/phase9-dbt-six-history-development-v3/launch-manifest.json"),
    "utf8",
  )) as {
    launchManifest: {
      primaryRoster: {
        runId: string;
        scoreGrid: { sampleCount: number };
        conditions: { tempC: number; pressurePa: number; sigmaIcePercent: number; initialRadiusUm: number };
      }[];
    };
  };
  return launch.launchManifest.primaryRoster.map((pin) => ({
    id: pin.runId,
    samples: pin.scoreGrid.sampleCount,
    condition: {
      tempK: pin.conditions.tempC + 273.15,
      pressurePa: pin.conditions.pressurePa,
      excessIceSupersaturationFraction: pin.conditions.sigmaIcePercent / 100,
      initialRadiusUm: pin.conditions.initialRadiusUm,
    },
  }));
}

const CONDITION_805A: Phase9DbtCondition = {
  tempK: -35.7 + 273.15,
  pressurePa: 97_020,
  excessIceSupersaturationFraction: 0.286,
  initialRadiusUm: 10.3,
};

/** One of the ten histories Phase 9 refuses: 724b, measured at 242.25 K. */
const CONDITION_724B: Phase9DbtCondition = {
  tempK: -30.9 + 273.15,
  pressurePa: 96_730,
  excessIceSupersaturationFraction: 0.04,
  initialRadiusUm: 7.7,
};

/**
 * Kinetic number written out from the printed formulas and literal constants, sharing no code
 * with the module under test: B = J0 * r * (Rv + Rh).
 */
function independentKineticNumber(tempK: number, pressurePa: number, radiusM: number): {
  readonly kineticNumber: number;
  readonly fluxScale: number;
  readonly resistance: number;
} {
  // core/src/libbrecht.ts: Arrhenius saturation pressure, Boltzmann constant, molecule mass.
  const saturationPressurePa = 3.7e10 * Math.exp(-6150 / tempK) * 100;
  const saturationDensity = (saturationPressurePa * 3.0e-26) / (1.380649e-23 * tempK);
  const molecularSpeed = Math.sqrt((1.380649e-23 * tempK) / (2 * Math.PI * 3.0e-26));
  const fluxScale = saturationDensity * molecularSpeed;
  // runner/src/phase9-dbt-model.ts: Mason resistances.
  const diffusivity = 2.11e-5 * (tempK / 273.15) ** 1.94 * (101_325 / pressurePa);
  const conductivity = (5.69 + 0.017 * (tempK - 273.15)) * 1e-3 * 4.187;
  const saturationPressureMurphyKoop =
    Math.exp(9.550426 - 5723.265 / tempK + 3.53068 * Math.log(tempK) - 0.00728332 * tempK);
  const vaporResistance = (8.3144521 * tempK) / (saturationPressureMurphyKoop * diffusivity * 18e-3);
  const heatResistance =
    (2.837e6 / (conductivity * tempK)) * ((2.837e6 * 18e-3) / (8.3144521 * tempK) - 1);
  const resistance = vaporResistance + heatResistance;
  return { kineticNumber: fluxScale * radiusM * resistance, fluxScale, resistance };
}

function syntheticHistory(
  id: string,
  condition: Phase9DbtCondition,
  kinetics: Phase10SurfaceKinetics,
  samples: number,
  wobble = 0,
): Phase9DbtHistory {
  const timesS = phase9DbtIntegerSecondGrid(samples - 1);
  const clean = phase10KineticSphereIntegrateMassRatios(condition, kinetics, timesS);
  return {
    id,
    condition,
    timesS,
    observedMassRatios: clean.map((value, index) =>
      index === 0 ? value : value * (1 + wobble * Math.sin(index * 0.37))),
  };
}

describe("Phase 10 kinetic-sphere comparator", () => {
  it("keeps its claim boundary at development evidence", () => {
    expect(PHASE10_KINETIC_SPHERE_CLAIM_BOUNDARY).toEqual({
      developmentEvidenceOnly: true,
      grantsValidationClaim: false,
      predictsFacetOrHabit: false,
      identifiesPhysicalMechanism: false,
      amendsPhase9ProtocolOrEvidence: false,
    });
  });

  it("is bit-identical to the Phase 9 continuum integrator when the kinetic resistance is zero", () => {
    const registered = registeredConditions();
    expect(registered.map((entry) => entry.id)).toEqual(["725c", "725e", "805a", "805b", "805h", "805l"]);
    for (const { condition, samples } of registered) {
      const grid = phase9DbtIntegerSecondGrid(samples - 1);
      const phase9 = phase9DbtIntegrateMassRatios(condition, { kind: "continuum" }, grid);
      const mine = phase10KineticSphereIntegrateMassRatios(condition, { kind: "none" }, grid);
      expect(mine).toEqual(phase9);
      expect(mine.at(-1)).toBeGreaterThan(5);
    }
  });

  it("is bit-identical to the Phase 9 rescale integrator for the plain-multiplier baseline", () => {
    const grid = phase9DbtIntegerSecondGrid(499);
    for (const multiplier of [0, 0.4694289, 1, 2]) {
      expect(phase10KineticSphereIntegrateMassRatios(
        CONDITION_805A,
        { kind: "continuum-rescale", multiplier },
        grid,
      )).toEqual(phase9DbtIntegrateMassRatios(
        CONDITION_805A,
        { kind: "continuum-rescale", multiplier },
        grid,
      ));
    }
  });

  it("rebuilds the Phase 9 transfer bitwise inside 205-240 K and continues it outside", () => {
    for (let tempK = 205; tempK <= 240; tempK += 0.25) {
      for (const pressurePa of [20_000, 96_715, 97_999, 101_325]) {
        const condition = { ...CONDITION_805A, tempK, pressurePa };
        const phase9 = phase9DbtContinuumTransferKgM1S1(condition);
        expect(phase10KineticSphereReplicatedContinuumTransferKgM1S1(condition)).toBe(phase9);
        expect(phase10KineticSphereContinuumTransferKgM1S1(condition)).toBe(phase9);
      }
    }
    // The mirrored interval is the one Phase 9 actually enforces.
    expect(PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K).toEqual({ min: 205, max: 240 });
    for (const tempK of [204.999, 240.001, 240.15, 242.25]) {
      expect(() => phase9DbtContinuumTransferKgM1S1({ ...CONDITION_805A, tempK }))
        .toThrow(/205 <= T <= 240 K/u);
    }
    // No step at the boundary: the two sides differ only by the smooth temperature dependence.
    const inside = phase10KineticSphereContinuumTransferKgM1S1({ ...CONDITION_724B, tempK: 240 });
    const outside = phase10KineticSphereContinuumTransferKgM1S1({ ...CONDITION_724B, tempK: 240.001 });
    expect(outside).toBeGreaterThan(inside);
    expect(outside / inside - 1).toBeLessThan(2e-4);
    expect(() => phase9DbtIntegrateMassRatios(CONDITION_724B, { kind: "continuum" }, [0, 1]))
      .toThrow(/205 <= T <= 240 K/u);
    expect(phase10KineticSphereIntegrateMassRatios(CONDITION_724B, { kind: "none" }, [0, 1])[1])
      .toBeGreaterThan(1);
  });

  it("matches an independent recomputation of the kinetic number and the planning checkpoint", () => {
    const radiusM = 10.3e-6;
    const independent = independentKineticNumber(CONDITION_805A.tempK, 97_020, radiusM);
    const massKg = phase9DbtSphereMassKg(10.3);
    const state = phase10KineticSphereSurfaceState(massKg, CONDITION_805A, { kind: "none" });
    expect(state.kineticNumber / independent.kineticNumber - 1).toBeCloseTo(0, 12);
    expect(phase10KineticFluxScaleKgM2S(CONDITION_805A.tempK, "core") / independent.fluxScale - 1)
      .toBeCloseTo(0, 12);
    expect(1 / phase10KineticSphereContinuumTransferKgM1S1(CONDITION_805A) / independent.resistance - 1)
      .toBeCloseTo(0, 12);
    // Planning-session checkpoint: "about 84", and a constant 0.0087 grows at about 42 percent.
    expect(state.kineticNumber).toBeGreaterThan(83);
    expect(state.kineticNumber).toBeLessThan(87);
    const constant = phase10KineticSphereSurfaceState(massKg, CONDITION_805A, {
      kind: "constant",
      alphaHK: 0.0087,
    });
    expect(constant.fractionOfContinuumRate).toBeGreaterThan(0.41);
    expect(constant.fractionOfContinuumRate).toBeLessThan(0.44);
    // The molecular speed the plan quotes: about 132 m/s at these temperatures.
    const speed = Math.sqrt((1.380649e-23 * CONDITION_805A.tempK) / (2 * Math.PI * 3.0e-26));
    expect(speed).toBeGreaterThan(131);
    expect(speed).toBeLessThan(133);
  });

  it("distinguishes the flux conventions by the amounts their constants imply", () => {
    const tempK = CONDITION_805A.tempK;
    const core = phase10KineticFluxScaleKgM2S(tempK, "core");
    const mixed = phase10KineticFluxScaleKgM2S(tempK, "phase9-ice-density");
    const phase9 = phase10KineticFluxScaleKgM2S(tempK, "phase9-thermodynamics");
    // core's ice density is C_ICE * M_MOL = 930 kg/m^3; Phase 9's is 910.
    expect(mixed / core).toBeCloseTo(910 / 930, 12);
    // Different saturation-pressure fits and molecular masses: about one percent.
    expect(Math.abs(phase9 / core - 1)).toBeGreaterThan(0.002);
    expect(Math.abs(phase9 / core - 1)).toBeLessThan(0.03);
    // The independent recomputation is not vacuous: it rejects the mixed product.
    const independent = independentKineticNumber(tempK, 97_020, 10.3e-6).fluxScale;
    expect(Math.abs(mixed / independent - 1)).toBeGreaterThan(0.02);
  });

  it("equals the series-resistance closed form for a constant coefficient", () => {
    for (const alphaHKValue of [1e-5, 0.0087, 0.1, 1]) {
      for (const radiusUm of [5.8, 10.3, 40]) {
        const massKg = phase9DbtSphereMassKg(radiusUm);
        const radiusM = radiusUm * 1e-6;
        const { fluxScale, resistance } = independentKineticNumber(CONDITION_805A.tempK, 97_020, radiusM);
        const expected =
          (4 * Math.PI * radiusM * 0.286) / (resistance + 1 / (fluxScale * radiusM * alphaHKValue));
        const actual = phase10KineticSphereMassDerivativeKgS(massKg, CONDITION_805A, {
          kind: "constant",
          alphaHK: alphaHKValue,
        });
        // The radius is recovered from the mass by a cube root, hence 1e-10 rather than 1e-15.
        expect(actual / expected - 1).toBeCloseTo(0, 10);
      }
    }
  });

  it("solves the surface balance for every parameter set, facet and measured regime", () => {
    for (const set of NUCLEATION_PARAM_SETS) {
      for (const facet of ["basal", "prism"] as const) {
        for (const tempC of [-30.9, -33.8, -35.7]) {
          for (const sigma of [0.04, 0.075, 0.17, 0.286]) {
            for (const radiusUm of [5.8, 12, 30]) {
              const condition: Phase9DbtCondition = {
                tempK: tempC + 273.15,
                pressurePa: 97_020,
                excessIceSupersaturationFraction: sigma,
                initialRadiusUm: radiusUm,
              };
              const massKg = phase9DbtSphereMassKg(radiusUm);
              const kinetics = { kind: "libbrecht", set, facet } as const;
              const state = phase10KineticSphereSurfaceState(massKg, condition, kinetics);
              const s = state.surfaceSupersaturationFraction;
              expect(s).toBeGreaterThan(0);
              expect(s).toBeLessThan(sigma);
              // The defining equation, evaluated with core's alphaHK called directly.
              const coefficient = alphaHK(facet, condition.tempK - 273.15, s, set);
              expect(state.alphaHKAtSurface).toBe(coefficient);
              expect((s * (1 + state.kineticNumber * coefficient)) / sigma - 1).toBeCloseTo(0, 12);
              // Air-side and surface-side fluxes agree at the root.
              const radiusM = radiusUm * 1e-6;
              const transfer = phase10KineticSphereContinuumTransferKgM1S1(condition);
              const airSide = 4 * Math.PI * radiusM * (sigma - s) * transfer;
              const surfaceSide =
                4 * Math.PI * radiusM ** 2 * phase10KineticFluxScaleKgM2S(condition.tempK) * coefficient * s;
              expect(surfaceSide / airSide - 1).toBeCloseTo(0, 9);
              expect(phase10KineticSphereMassDerivativeKgS(massKg, condition, kinetics) / airSide - 1)
                .toBeCloseTo(0, 9);
            }
          }
        }
      }
    }
  });

  it("has a strictly increasing surface residual, so the bisection root is the only root", () => {
    for (const set of NUCLEATION_PARAM_SETS) {
      for (const facet of ["basal", "prism"] as const) {
        for (const tempC of [-30.9, -35.7]) {
          const kineticNumber = 84;
          let previous = -Infinity;
          for (let step = 1; step <= 2_000; step++) {
            const s = (0.286 * step) / 2_000;
            const residual = s * (1 + kineticNumber * alphaHK(facet, tempC, s, set)) - 0.286;
            expect(residual).toBeGreaterThan(previous);
            previous = residual;
          }
          expect(previous).toBeGreaterThan(0);
        }
      }
    }
  });

  it("never outgrows the continuum and approaches it as the particle grows", () => {
    const grid = phase9DbtIntegerSecondGrid(499);
    const continuum = phase10KineticSphereIntegrateMassRatios(CONDITION_805A, { kind: "none" }, grid);
    const arms: readonly Phase10SurfaceKinetics[] = [
      { kind: "libbrecht", set: "M1", facet: "basal" },
      { kind: "libbrecht", set: "M1", facet: "prism" },
      { kind: "libbrecht", set: "CAK", facet: "basal" },
      { kind: "constant", alphaHK: 0.0087 },
      { kind: "constant", alphaHK: 1 },
    ];
    for (const kinetics of arms) {
      const ratios = phase10KineticSphereIntegrateMassRatios(CONDITION_805A, kinetics, grid);
      for (let index = 1; index < grid.length; index++) {
        expect(ratios[index]).toBeLessThan(continuum[index]);
        expect(ratios[index]).toBeGreaterThan(ratios[index - 1]);
      }
    }
    // The fraction of the continuum rate rises with size and stays below one. Under a
    // nucleation barrier it rises only logarithmically (about 0.93 at 500 um here), so no
    // "nearly one" mark is asserted for the M1 arm.
    for (const kinetics of [
      { kind: "libbrecht", set: "M1", facet: "basal" },
      { kind: "constant", alphaHK: 0.0087 },
    ] as const) {
      let previous = 0;
      for (const radiusUm of [5, 10.3, 50, 500, 5_000]) {
        const fraction = phase10KineticSphereSurfaceState(
          phase9DbtSphereMassKg(radiusUm),
          CONDITION_805A,
          kinetics,
        ).fractionOfContinuumRate;
        expect(fraction).toBeGreaterThan(previous);
        expect(fraction).toBeLessThan(1);
        previous = fraction;
      }
      expect(previous).toBeGreaterThan(0.9);
    }
    // A perfect absorber is limited only by the Hertz-Knudsen flux: B / (1 + B) of the continuum.
    const perfect = phase10KineticSphereSurfaceState(phase9DbtSphereMassKg(10.3), CONDITION_805A, {
      kind: "constant", alphaHK: 1,
    });
    expect(perfect.fractionOfContinuumRate)
      .toBeCloseTo(perfect.kineticNumber / (1 + perfect.kineticNumber), 12);
  });

  it("does not grow at zero supersaturation and refuses malformed inputs", () => {
    const still = { ...CONDITION_805A, excessIceSupersaturationFraction: 0 };
    for (const kinetics of [
      { kind: "none" },
      { kind: "constant", alphaHK: 0.01 },
      { kind: "libbrecht", set: "M1", facet: "prism" },
    ] as const) {
      expect(phase10KineticSphereIntegrateMassRatios(still, kinetics, [0, 1, 2])).toEqual([1, 1, 1]);
    }
    expect(() => phase10KineticSphereIntegrateMassRatios(CONDITION_805A, { kind: "constant", alphaHK: 1.01 }, [0, 1]))
      .toThrow(/within \(0, 1\]/u);
    expect(() => phase10KineticSphereIntegrateMassRatios(CONDITION_805A, { kind: "constant", alphaHK: 0 }, [0, 1]))
      .toThrow(/positive/u);
    expect(() => phase10KineticSphereIntegrateMassRatios(CONDITION_805A, { kind: "none" }, [0, 2]))
      .toThrow(/consecutive/u);
    expect(() => phase10KineticSphereIntegrateMassRatios(CONDITION_805A, { kind: "none" }, [1, 2]))
      .toThrow(/begin at zero/u);
    expect(() => phase10KineticSphereIntegrateMassRatios(
      CONDITION_805A,
      { kind: "unknown" } as unknown as Phase10SurfaceKinetics,
      [0, 1],
    )).toThrow(/not recognized/u);
    expect(() => phase10KineticSphereIntegrateMassRatios(
      { ...CONDITION_805A, excessIceSupersaturationFraction: -0.01 },
      { kind: "none" },
      [0, 1],
    )).toThrow(/nonnegative/u);
    // core's own domain guard still applies: the parameter sets refuse one kelvin below freezing.
    expect(() => phase10KineticSphereIntegrateMassRatios(
      { ...CONDITION_805A, tempK: 272.65 },
      { kind: "libbrecht", set: "M1", facet: "basal" },
      [0, 1],
    )).toThrow(/outside M1's registered domain/u);
  });

  it("recovers a planted constant coefficient and holds one history out correctly", () => {
    const planted = { kind: "constant", alphaHK: 0.0087 } as const;
    const conditions = registeredConditions();
    const histories = conditions.map((entry) =>
      syntheticHistory(entry.id, entry.condition, planted, 120));
    const fit = phase10KineticSphereFitConstantAlphaHK(histories);
    expect(fit.boundary).toBe("interior");
    expect(fit.alphaHK / 0.0087 - 1).toBeCloseTo(0, 6);
    expect(fit.equalHistoryMse).toBeLessThan(1e-14);
    expect(fit.trainingHistoryIds).toEqual(histories.map((history) => history.id));

    // With one history generated from a different coefficient, its own fold must not see it.
    const odd = syntheticHistory("odd", CONDITION_724B, { kind: "constant", alphaHK: 0.0044 }, 120);
    const folds = phase10KineticSphereLeaveOneHistoryOutConstantAlphaHK([...histories, odd]);
    const oddFold = folds.find((fold) => fold.heldOutHistoryId === "odd");
    expect(oddFold?.trainingHistoryIds).toEqual(histories.map((history) => history.id));
    expect((oddFold?.alphaHK as number) / 0.0087 - 1).toBeCloseTo(0, 6);
    expect(oddFold?.heldOut.mse).toBeGreaterThan(1e-6);
    for (const fold of folds) {
      expect(fold.trainingHistoryIds).not.toContain(fold.heldOutHistoryId);
      expect(fold.trainingHistoryIds).toHaveLength(histories.length);
    }
    // The held-out summary is Phase 9's residual summary of that fold's own prediction.
    const first = folds[0];
    const held = histories[0];
    expect(first.heldOut).toEqual(phase9DbtSummarizeResiduals(
      held.observedMassRatios,
      phase10KineticSphereIntegrateMassRatios(
        held.condition,
        { kind: "constant", alphaHK: first.alphaHK },
        held.timesS,
      ),
    ));
  });

  it("makes the free-barrier arm the published form with prefactor one", () => {
    // M1 sets the prefactor to one on both facets, so the free-barrier arm given core's own
    // barrier must reproduce the M1 arm bit for bit.
    const grid = phase9DbtIntegerSecondGrid(199);
    for (const condition of [CONDITION_805A, CONDITION_724B]) {
      const tempC = condition.tempK - 273.15;
      for (const [facet, sigma0] of [
        ["basal", sigma0BasalFor(tempC, "M1")],
        ["prism", sigma0PrismFor(tempC, "M1")],
      ] as const) {
        expect(phase10KineticSphereIntegrateMassRatios(
          condition,
          { kind: "fitted-barrier", sigma0 },
          grid,
        )).toEqual(phase10KineticSphereIntegrateMassRatios(
          condition,
          { kind: "libbrecht", set: "M1", facet },
          grid,
        ));
      }
    }
    expect(() => phase10KineticSphereIntegrateMassRatios(
      CONDITION_805A,
      { kind: "fitted-barrier", sigma0: 0 },
      [0, 1],
    )).toThrow(/positive/u);
  });

  it("recovers a planted barrier and holds one history out", () => {
    const planted = { kind: "fitted-barrier", sigma0: 0.25 } as const;
    const histories = registeredConditions().slice(0, 3).map((entry) =>
      syntheticHistory(entry.id, entry.condition, planted, 60));
    const fit = phase10KineticSphereFitBarrier(histories);
    expect(fit.boundary).toBe("interior");
    expect(fit.sigma0 / 0.25 - 1).toBeCloseTo(0, 6);
    expect(fit.equalHistoryMse).toBeLessThan(1e-14);
    const folds = phase10KineticSphereLeaveOneHistoryOutBarrier(histories);
    expect(folds).toHaveLength(3);
    for (const fold of folds) {
      expect(fold.trainingHistoryIds).not.toContain(fold.heldOutHistoryId);
      expect(fold.sigma0 / 0.25 - 1).toBeCloseTo(0, 6);
      expect(fold.heldOut.mse).toBeLessThan(1e-12);
    }
  });

  it("reproduces the Phase 9 rescale fit and its leave-one-history-out folds exactly", () => {
    const histories = registeredConditions().map((entry, index) => syntheticHistory(
      entry.id,
      entry.condition,
      { kind: "continuum-rescale", multiplier: 0.45 + 0.01 * index },
      90,
      0.01,
    ));
    const phase9Fit = phase9DbtFitContinuumRescale(histories);
    const mineFit = phase10KineticSphereFitContinuumRescale(histories);
    expect(mineFit).toEqual(phase9Fit);
    expect(mineFit.boundary).toBe("interior");
    expect(mineFit.multiplier).toBeGreaterThan(0.44);
    expect(mineFit.multiplier).toBeLessThan(0.51);

    const phase9Folds = phase9DbtFitPrimaryLeaveOneHistoryOut(histories);
    const mineFolds = phase10KineticSphereLeaveOneHistoryOutContinuumRescale(histories);
    expect(mineFolds.map(({ heldOut: _heldOut, ...fit }) => fit)).toEqual(phase9Folds);
    for (const [index, fold] of mineFolds.entries()) {
      expect(fold.heldOut).toEqual(phase9DbtSummarizeResiduals(
        histories[index].observedMassRatios,
        phase9DbtIntegrateMassRatios(
          histories[index].condition,
          { kind: "continuum-rescale", multiplier: fold.multiplier },
          histories[index].timesS,
        ),
      ));
    }
  });
});
