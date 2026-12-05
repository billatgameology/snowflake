export const meta = {
  name: 'corner-followup-protocol',
  description: 'Probe the corner-cell follow-up rule in scratch, draft its protocol, challenge it once on Sonnet; nothing in the repository changes',
  phases: [
    { title: 'Probe', detail: 'corner-basal (and corner-prism) at 0.4 to 0.1 um by module replacement, after reproducing all-top bit for bit' },
    { title: 'Draft', detail: 'the protocol on January\'s template, with forecasts from the probe' },
    { title: 'Challenge', detail: 'rules, facts and numerics, read-only', model: 'sonnet' },
  ],
}

const WT = 'C:\\Users\\biao3\\Documents\\GitHub\\snowflake\\.claude\\worktrees\\phase10-two-month-kickoff-2a4432'
const SP = 'C:\\Users\\biao3\\AppData\\Local\\Temp\\claude\\b9bb4fea776bc6e1\\ec92fa2b-049f-4a62-925c-c3d0369768ff\\scratchpad\\corner'
const PLAN = 'docs/plans/phase10-two-month-program-nov30.md'

const COMMON = `Repository "The Virtual Cloud Chamber" (snowflake). Task worktree ${WT}, branch claude/phase10-two-month-kickoff-2a4432, HEAD 7ce17b9 plus one uncommitted plan edit (the maker's answer, below). Windows host: npm.cmd and npx.cmd; Node v24.13.1 runs .ts files directly. On this host the shell collapses backslash escapes in inline node -e code and in $'...' arguments, so write every script to a file with the Write tool and run the file. Your scratch folder: ${SP} (make the subfolder named below).

The question. January's protocol (plan ${PLAN}, section "#### WP4 January protocol (registered 2026-12-01, before any January code)", with the January design note above it) registered two rules for stepped surfaces in solver-axi, all-top and slope; neither converged (evidence/phase10-axisymmetric-jan/README.md, table.json, rows/). All-top, top-terrace (V4's v4t) and slope keep kink and concave cells ("corner cells") at attachment coefficient one, while uniform-facet (v4u), which gives every boundary cell core's basal law with the window area factor, converges at 8 s only. The maker answered the plan's Open question "Register a follow-up question for G6, a rule that changes only the coefficient of kink and concave cells, to see whether that difference carries the non-convergence in this solver?" with "Yes, register it" (2026-12-05).

The author's design (fixed; do not redesign it, but report evidence against it): the candidate corner-basal is all-top except that kink and concave cells take core's M1 basal law at their own surface value, keeping the window area factor they have under all-top; every other cell, law and area factor is all-top's. That is one matched code change from all-top. In solver-axi/src/newton.ts's steppedProblem the all-top branch takes law and area factor from stepped.ts's allTopClassification and terrace.ts's terraceAreaFactors; corner cells there carry TERRACE_LAW_ONE (0). The candidate sets TERRACE_LAW_BASAL on cells whose class is TERRACE_KINK or TERRACE_CONCAVE, nothing else.

Rules for every stage: do not edit, add or delete any repository file; do not commit, push, stash or switch branches; do not write into out/; run no 0.05 um row of any rule; AGENTS.md Rule 7 holds in everything you write (the attachment coefficient is alphaHK, never a bare Greek name); never Math.random; numerics and development evidence only, no physical or validation claim. End with a report of at most 1,500 words.`

phase('Probe')
const probe = await agent(`${COMMON}

STAGE: the scratch probe (subfolder probe). Read first: the January protocol and design note in the plan; evidence/phase10-axisymmetric-jan/README.md; solver-axi/src/stepped.ts, solver-axi/src/newton.ts (steppedProblem), solver-axi/src/terrace.ts and solver-axi/src/growth.ts (growToTime); January's probe module-replacement files evidence/phase10-axisymmetric-jan/probe/hook-alltop.mts, terrace-alltop.mts and compare-hook.mts as a model; and how the harness defines V4's case and grids (verification/axisymmetric/cases.ts, the jan roster).

1. Build a module replacement of solver-axi/src/stepped.ts (a Node resolve hook or loader redirecting that import to a scratch copy) whose allTopClassification gives kink and concave cells TERRACE_LAW_BASAL and changes nothing else, with a switch that restores the registered function. With the switch off (identity), run all-top at 0.4 and 0.2 um through growToTime, or through "node verification/axisymmetric/main.ts rows --set jan --only jat-0p4,jat-0p2 --out <scratch>", and show the result equals the committed January row records evidence/phase10-axisymmetric-jan/rows/jat-0p4.row.json and jat-0p2.row.json bit for bit (field and events sha256, L, R0, D, H0, V at 4 s and 8 s, solve count). Do not go on until it does.
2. With the switch on, run corner-basal at 0.4, 0.2 and 0.1 um to 8 s with the 4 s readout on V4's case. Using the harness's rows command under the hook is acceptable and gives every reading for free; label the outputs as corner-basal in your logs, since the files will carry jat ids, and note that checks 3 and 12 then fail by construction because the harness's copy is all-top's.
3. Also run corner-prism (kink and concave cells on core's prism law instead) at the same three grids, as design information only.
4. Report, per rule and grid: L, R0, D, H0, V at 4 s and 8 s; the pairs (fine - coarse)/fine for 0.4 to 0.2 and 0.2 to 0.1 um at both times for L, R0, D, L - 4 um, R0 - 2 um and H0 - 4 um; increments and observed orders; the solve counts, largest outer measure and flux balance, Newton steps; corner cells present per solve (counts of kink and concave boundary cells, time-weighted over 4 to 8 s, and at 4 s and 8 s); the rim top's width in cells and um; one-cell features; and each row's wall time and peak memory with the number of processes running at once. Compare the 0.2 to 0.1 um pairs of D, L - 4 um and H0 - 4 um with all-top's (January table: 19.96%, 15.44%, -8.13%) and uniform-facet's (4.60%, 0.77%, -4.06%), and say which each is nearer by absolute percentage points.
5. Project each rule's 0.05 um row's wall time under seven or eight concurrent processes from the measured per-solve cost and solve-count growth, as January's item 9 did.
Write summary.txt (the report: method, the identity check, every number with its log, surprises, limits) beside your scripts, logs and outputs. Return summary.txt's text.`, { label: 'corner:probe', phase: 'Probe' })

phase('Draft')
const draft = await agent(`${COMMON}

STAGE: the protocol draft (subfolder drafter). The probe's report:
<<<
${probe}
>>>

Write the follow-up protocol as a plan section, on the January protocol's template (its items 1 to 12, read it completely), headed "#### WP4 follow-up protocol: corner cells (registered 2026-12-<day>, before any follow-up code)". Refer to January's items by number wherever they hold unchanged instead of repeating them; write out only what changes. It must register:
- The question, quoting the Open question and the maker's answer verbatim, and the author's design above as the candidate, arm { kind: "corner-basal", set: "M1" } with rows fcb-<h> at 0p4, 0p2, 0p1 and 0p05; why the basal law (it matches uniform-facet's law on those cells, so corner-basal sits one matched change from all-top), marked as design; and that it is an isolation of a lattice rule, not a physical claim about kink sites.
- One conditional arm only if the probe supports it: corner-prism (fcp-<h>), triggered only if corner-basal reads "converged", to test whether the specific law or only "not one" matters; otherwise none.
- The roster: the four candidate rows; reruns at the same commit of January's eight candidate rows (jat-, jsl-) and V4's twelve control rows, whose field and events digests must equal the committed January table's consumed records (check 11, one yardstick at one commit); the V1-V3 and V1b regressions.
- Readings and the reading for G6 (G5 was reported on 2026-12-01; this question goes to G6 as a numerical finding): January item 6's measures and test; precondition D > 0 on both finest rows and some kink or concave cell at some solve between 4 and 8 s on each; "converged" or "not converged" or "not read" with labels; the isolation reading of corner-basal against all-top (jat) and uniform-facet (v4u) at the 0.1 to 0.05 um pairs of D, L - 4 um and H0 - 4 um, nearness as January registered it, with the outcomes "like uniform-facet" (corner cells at one carry the non-convergence, in this implementation, one matched code change), "like all-top" (they do not) and "mixed"; the scope (Rule 13, Rule 11).
- Probe agreement at 0.4 to 0.1 um bit for bit against the probe's records, and forecasts numbered from F59 (F58 is the plan's last) for what no scratch run has seen, each with a confidence and a basis from the probe's numbers, and the forecast rule January used.
- Checks (January item 8's, with the harness's own copy of the new law for checks 3, 7 and 12; check 11 extended to January's eight rows) and one negative control by module replacement: corner-basal with the corner cells restored to one must fail checks 3 and 12 and is void at zero changed cells.
- Costs, concurrency and the load check from the probe's measurements; the exact commands, in the harness's command form (a new --set name, e.g. corner), and their order; the traps table; and what is not in this protocol.
Every number must come from the probe's logs or committed artifacts, with its path; write your arithmetic in a script and its log. Write protocol-draft.md and return its full text.`, { label: 'corner:draft', phase: 'Draft' })

phase('Challenge')
const challenge = await agent(`${COMMON}

STAGE: the one challenge of the follow-up protocol draft (subfolder challenge), on a different model from the author and drafter (Claude Opus 5.5). The probe's report and the draft follow.
<<<
${probe}
>>>
<<<
${draft}
>>>

Check, re-executing what you can cheaply: (1) the design: read solver-axi/src/stepped.ts, newton.ts (steppedProblem), terrace.ts and kinetics.ts, and confirm that corner-basal differs from all-top in exactly the corner cells' law and nothing else, and what else differs from uniform-facet; (2) every number in the draft against the probe's logs and the committed January and V4 artifacts; (3) every quotation against the plan; (4) the forecasts' arithmetic and whether their ranges and confidences follow from the probe; (5) whether the readings, the isolation outcomes and the scope wording keep to AGENTS.md Rules 6, 11 and 13 and the January template; (6) whether the roster, checks, negative control, costs and commands are complete and executable, and whether any registered output lacks a producer. Rerun the probe's identity check (switch off equals jat-0p4 bit for bit) yourself. Return findings as blockers (only what could change a registered number, reading or claim), should-fix items and notes, each with the draft's line and a proposed fix; record your model, shared context, what you re-executed and what you did not check (Rule 10).`, { label: 'corner:challenge', phase: 'Challenge', model: 'sonnet' })

return { probe, draft, challenge }
