export const meta = {
  name: 'january-protocol',
  description: "Probe January's two candidate rules in scratch, draft the protocol, challenge it on two models, revise; nothing in the repository changes",
  phases: [
    { title: 'Probe', detail: 'scratch all-top and slope at 0.4 to 0.1 um, with readings and costs' },
    { title: 'Draft', detail: 'the protocol text with forecasts and marking rules' },
    { title: 'Challenge', detail: 'numerics (Opus) and rules-and-facts (Sonnet), read-only', model: 'sonnet' },
    { title: 'Revise', detail: 'apply findings, record changes' },
  ],
}

const WT = 'C:\\Users\\biao3\\Documents\\GitHub\\snowflake\\.claude\\worktrees\\phase10-two-month-kickoff-2a4432'
const SP = 'C:\\Users\\biao3\\AppData\\Local\\Temp\\claude\\b9bb4fea776bc6e1\\ec92fa2b-049f-4a62-925c-c3d0369768ff\\scratchpad\\jan-protocol'
const PLAN = 'docs/plans/phase10-two-month-program-nov30.md'
const COMMON = `Repository "The Virtual Cloud Chamber", task worktree ${WT} (Windows; Git Bash or PowerShell; Node v24.13.1 runs .ts and .mts directly; npm.cmd/npx.cmd; write files with the Write tool). The task worktree's tracked files are READ-ONLY for you: never edit, stage, commit or stash; never run a registered evidence row into the repository's out/ folders. Scratch work only under ${SP}. Context: the Phase 10 program plan ${PLAN}. Its WP4 list's January item and the section "#### January design note (2026-12-01, before any January code)" (below the V5 protocol) define January's one question: which lattice rule for stepped surfaces converges in solver-axi. The note's two candidates are \`all-top\` (every run a top terrace: basal- and prism-facing cells take core's M1 law for their facet with F = 1, kink and concave cells take one with the window F) and \`slope\` (basal- and prism-facing cells take alphaHK = 1 - (1 - alphaHK_facet(s))(1 - g(t)) with the window F; g(t) = (x_s t/a) tanh(a/(x_s t)); t the least-squares tilt of the fill-corrected surface within R_w = 0.4 um, stopping at convex edges; x_s 10 nm; a 0.37 nm basal, 0.39 nm prism; kink and concave cells one). Controls: V4's top-terrace (v4t), uniform-facet (v4u) and constant 0.1 (v4k) arms, whose committed rows and table are in evidence/phase10-axisymmetric-v4/ (table.json, rows/, README.md, probe/, challenge/, drafter/). Case, grids and test: V4's unchanged (the plan's "#### WP4 V4 protocol (registered 2026-12-01, before any V4 code)": a cylinder of radius 2 um and half-length 4 um at -5 C, 101325 Pa, sigma_inf 0.01, M1, to 8 s with a 4 s readout, cells 0.4, 0.2, 0.1 and 0.05 um; L, R0 and D at 8 s, converged when each of the two finest differs by under 5%). Repository rules that bind: AGENTS.md (CLAUDE.md) Rules 2, 6, 7, 11, 12, 13, 14, 14A, 14B; decision 0063; the plan's operating rules. Rule 7: never a bare alpha or beta identifier; write alphaHK. Never Math.random. Everything is numerics and development evidence: no physical claim, no validation claim. The candidates' 0.05 um rows are HELD OUT until registration (as in V4): nobody runs them.` // rule7-waive: policy text; the prompt states Rule 7 ban. This comment was added at commit; the prompt is unchanged.

phase('Probe')
const probe = await agent(`${COMMON}

YOUR TASK "design probe" (scratch, not evidence, not registered). Follow the V4 probe's pattern (evidence/phase10-axisymmetric-v4/probe/v4lib.mts imported solver-axi read-only from the worktree through file:// URLs and built its rule in scratch; the V4 negative controls in solver-axi/test/negative-controls.test.ts show control 1's classifier, every run a top terrace). In ${SP}\\probe\\:
1. Build \`all-top\` and \`slope\` as the design note states them, importing solver-axi and core read-only (no repository edit). Write every reading you make as R1, R2, ... at the top of your library file (as the V4 probe did), especially for \`slope\`: the tilt estimator (which cells, weights, the fill correction, the convex-edge stop, basal-down and prism-in faces), where g is evaluated, and how the window F enters.
2. Run each candidate at 0.4, 0.2 and 0.1 um to 8 s with the 4 s readout (NOT 0.05 um), with V4's stepping and Newton settings. Read for each row: L, R0, D, H0, V and L - 4 um, R0 - 2 um, H0 - 4 um at 4 s and 8 s; the pairs and observed orders over the three grids; D > 0 or not; the stepped-cell count; for slope the count of facet-law cells (g under 0.1) and the distribution of g; rim-top width in um; one-cell plates or rims; law switches; Newton and balance worst values; wall time and peak memory. Compare with the committed v4t, v4u and v4k rows at the same grids (from evidence/phase10-axisymmetric-v4/table.json and rows/).
3. Sensitivity, scratch only: slope at 0.2 and 0.1 um with R_w 0.2 um and 0.8 um.
4. Project each candidate's 0.05 um row cost from the measured growth per halving and say whether it fits under one hour.
Write summary.txt (the report: rule as implemented, readings, every number with its file, what surprised you, what you could not do) beside the code, logs and per-row JSON. RETURN the summary text (at most 1,500 words).`, { label: 'probe', phase: 'Probe' })

phase('Draft')
const draft = await agent(`${COMMON}

YOUR TASK "draft the protocol": write ${SP}\\drafter\\protocol-draft.md, the text of a new plan section "#### WP4 January protocol (registered 2026-12-<day>, before any January code)", to sit below the January design note. Model its structure and length on the V4 and V5 protocols in the plan (numbered items), aiming at no more than about 4,000 words. It must contain: scope and the question; the two candidate arms with their exact laws, parameters and provenance (Rule 12: a dated source-currency check of x_s and a, naming the sources the design note and research/1509.08543v1.md cite and any later work you find in the repository's research/ records; say what you could not check); the readings the probe made that the build must follow (pin the tilt estimator's text); the controls and their rerun; case, grids and the converged test with thresholds, unchanged from V4, plus the registered readings of the design note's protocol list (growth-pair labels, "not exercised", 4 s pairs, pass at 8 s only); rows with ids, the held-out rows, costs and the one-hour rule, concurrency and the load check; checks and controls (V4's set with each new law's harness copy; the negative controls by module replacement, each void at zero changed cells); the conditional arms named now (the numerical floor arm and the second R_w) and their triggers; how G5 reads each candidate; forecasts F51 onward with confidence, basis and marking rules (written before any code; the probe rows are probe-known, the 0.05 um rows are not); records and outputs (events and field files in out/, a full event collection under decision 0061; committed extracts); execution order and exact commands following V4's harness (verification/axisymmetric/main.ts rows --set ... and table --set ...) with the new set's name; a traps table (risk, known failure, reread, check) as Rule 2 asks; what is not in it. Cite plan sections by their headings, not line numbers. Use the probe report below as the protocol's evidence base, quoting its numbers with the file each comes from. RETURN the draft text.

PROBE REPORT:
${probe}`, { label: 'draft', phase: 'Draft' })

phase('Challenge')
const [numerics, rules] = await parallel([
  () => agent(`${COMMON}

YOUR TASK "numerics challenge" (read-only for the repository; scratch under ${SP}\\challenge\\numerics\\). You did not write the probe or the draft. Check the draft protocol below against the design note and the probe: rerun at least two probe rows from the probe's code and confirm their numbers; stress the \`slope\` rule's statement (does anything in it change with the cell size? the tilt estimator near corners, on the hollow floor, at 0.4 um where R_w is one cell; g's saturation; the convex-edge stop); check that each forecast's basis follows from the probe numbers and that its range is not set to be certain; check the cost projections and the one-hour rule; check that the negative controls can fail; look for a reading that would make a candidate pass vacuously (no stepped cells, D <= 0, a facet law that never acts). Severity: blocker only if it could change a registered verdict, number or claim, else should-fix or note. Write ${SP}\\challenge\\numerics\\findings.md with your model (Claude Opus 5.5), shared context, what you re-executed and what you did not check. RETURN the same text.

DRAFT:
${draft}

PROBE REPORT:
${probe}`, { label: 'challenge:numerics', phase: 'Challenge' }),
  () => agent(`${COMMON}

YOUR TASK "rules-and-facts challenge" (read-only; scratch under ${SP}\\challenge\\rules\\). You did not write the probe or the draft. Check the draft protocol below against: the plan's January item, design note, V4 protocol and gates G4 and G5 rows; decision 0063 (items 1, 3, 7, 8 and its Consequences); the charter's Phase 10 clauses that the plan quotes; AGENTS.md Rules 2, 6, 7, 11, 12, 13, 14, 14A, 14B and 15; decision 0061. Trace every number in the draft to the probe report or a repository file, and every quotation to its source verbatim. Flag anything stated as decided that is the maker's; any physical, validation or causal claim; any check added without a Rule 14A answer; any length (x_s, a, R_w) whose provenance or Rule 12 currency is not recorded; any place the draft changes V4's case, grids or test without a reason. Severity: blocker only if it could change a registered verdict, number or claim or breaks a rule, else should-fix or note. Write ${SP}\\challenge\\rules\\findings.md with your model (Claude Sonnet 5.5), shared context, what you checked and what you did not. RETURN the same text.

DRAFT:
${draft}

PROBE REPORT:
${probe}`, { label: 'challenge:rules', phase: 'Challenge', model: 'sonnet' }),
])

phase('Revise')
const revised = await agent(`${COMMON}

YOUR TASK "revise": apply every challenge finding that is right to the draft below, re-verifying each number you touch, and write the result to ${SP}\\drafter\\protocol-final.md. Write ${SP}\\drafter\\changes.md: one line per finding (applied / not applied, with the reason), and a short list of the choices the author must rule on (anything the challengers disagreed on, anything that is a judgment rather than a fact). Do not add machinery beyond what a finding requires (Rule 14B). RETURN protocol-final.md's text, then changes.md's text.

DRAFT:
${draft}

NUMERICS CHALLENGE:
${numerics}

RULES-AND-FACTS CHALLENGE:
${rules}`, { label: 'revise', phase: 'Revise' })

return { probe, draft, numerics, rules, revised }
