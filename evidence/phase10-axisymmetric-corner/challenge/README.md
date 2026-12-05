# Corner-cell follow-up: probe, draft and challenge

Committed with the [WP4 follow-up protocol](../../../docs/plans/phase10-two-month-program-nov30.md#wp4-follow-up-protocol-corner-cells-registered-2026-12-05-before-any-follow-up-code),
registered 2026-12-05, before any follow-up code. Scratch work: numerics and development
evidence, no physical or validation claim. Every number here is a scratch value until the
registered rows reproduce it (protocol item 7).

One workflow, run `wf_73215439-421` (2026-12-05), three agents in order. No agent shared another's
conversation or the main session's; each saw the task text in
[`workflow-wf_73215439-421.js`](workflow-wf_73215439-421.js), the repository and the earlier steps'
reports. None edited a repository file, wrote into `out/` or ran a 0.05 µm row.

| Step | Model | Folder | Start with |
|---|---|---|---|
| Probe: `corner-basal` and `corner-prism` at 0.4, 0.2 and 0.1 µm by module replacement of `stepped.ts`, after the replacement switched off reproduced `jat-0p4`, `jat-0p2` and `jat-0p1` bit for bit | Claude Opus 5.5 | [`probe/`](../probe/) | `summary.txt` |
| Draft | Claude Opus 5.5 | [`drafter/`](../drafter/) | `protocol-draft.md`, `derive.log` |
| Challenge: two claim-wording blockers, six should-fix items and notes; reran the identity check and the 0.4 µm `corner-basal` row | Claude Sonnet 5.5 | this folder | `findings.md` |

`findings.md` is the challenger's returned text, copied unchanged from the workflow's journal. The
registered text in the plan is `drafter/protocol-draft.md` with the author's edits, which the
plan's Plan changes entry of 2026-12-05 lists.

**Shared context (Rule 10).** The probe author and drafter are the same model as the author, the
main session on Claude Opus 5.5; the challenger is Claude Sonnet 5.5. The author read the probe's
summary, the draft and the findings, checked the harness's fall-through sites the challenge named
(`verification/axisymmetric/checks.ts`, `harnessSteppedOperator`; `table.ts`'s January trajectory
and scoring), ran a whole-word scan for the two banned stems over the file types the Rule 7 lint
skips (0 hits in this folder and in `evidence/phase10-axisymmetric-jan/`), and re-ran no row.

**Left out.** The probe's and the challenge's field and events files, 58 files and 149,994,098
bytes, are bulk outputs under decision 0061, declared scratch; each committed row record names its
files' sha256 and bytes. Paths inside these files name the session scratch folder where they were
written; the layout under it is the same as here.
