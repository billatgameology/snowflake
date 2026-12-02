# January protocol: probe, draft, challenges and revision

Committed with the [WP4 January protocol](../../../docs/plans/phase10-two-month-program-nov30.md#wp4-january-protocol-registered-2026-12-01-before-any-january-code),
registered 2026-12-01, before any January code. Scratch work: numerics and development evidence,
no physical or validation claim. Every number here is a scratch value until the registered rows
reproduce it (protocol item 7).

One workflow, run `wf_e04c16c3-44d` (2026-12-01 local, 2026-12-02 UTC), five agents in order. No
agent shared another's conversation or the main session's; each saw the task text in
[`workflow-wf_e04c16c3-44d.js`](workflow-wf_e04c16c3-44d.js), the repository and the earlier
steps' folders. None edited a repository file or wrote into `out/`.

| Step | Model | Folder | Start with |
|---|---|---|---|
| Probe: `all-top` and `slope` at 0.4, 0.2 and 0.1 µm to 8 s, `slope` also at `R_w` 0.2 and 0.8 µm, `top-terrace` as the engine's check | Claude Opus 5.5 | [`probe/`](../probe/) | `summary.txt` |
| Draft, with Rule 12's source check | Claude Opus 5.5 | [`drafter/`](../drafter/) | `protocol-draft.md`, `source-check.log` |
| Numerics challenge: one blocker, four should-fix, eleven notes; six probe rows rerun bit for bit | Claude Opus 5.5 | [`numerics/`](numerics/) | `findings.md` |
| Rules-and-facts challenge: no blocker, nine should-fix, six notes; nothing rerun | Claude Sonnet 5.5 | [`rules/`](rules/) | `findings.md` |
| Revision | Claude Opus 5.5 | [`drafter/`](../drafter/) | `protocol-final.md`, `changes.md` |

Each challenger's `findings.md` is its returned text, copied unchanged from the workflow's journal,
because the harness refused report files from subagents. The workflow script is the one that ran,
with one comment appended to its line 15, a Rule 7 waiver for the prompt's statement of the ban; the
script is a record, not a program to run. The registered text in the plan is
`drafter/protocol-final.md` with the author's edits, which the plan's Plan changes entry of
2026-12-01 lists.

**Shared context (Rule 10).** The probe author, drafter, numerics challenger and reviser are the
same model as the author, the main session on Claude Opus 5.5; the rules-and-facts challenger is
Claude Sonnet 5.5. The author read the final protocol, `changes.md` and both findings, checked the
protocol's quotations of decision 0063 item 3, the charter and the WP4 list against their files, and
re-ran nothing. The protocol's one non-author review comes after the rows (its item 10).

**Left out.** The monograph page extracts (`rules/m*.txt`, `rules/n*.txt`) and page renders
(`rules/p213.png` and the workflow's `pages/`) are source text and stay out of Git, as the
drafter's own extracts were deleted (`drafter/source-check.log`). Paths inside these files name the
session scratch folder where they were written; the layout under it is the same as here.
