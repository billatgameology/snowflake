# Correction to the opening chronology in the November 18 and 22 readouts

The registered endpoint counts still answer the original comparison. The extra question is whether a signed axial opening had appeared and already resealed before the width selection ceased. The cached three-category readout grouped both possible answers under its internal label “unestablished” when zero intervals were open at the actual switch.

## Evidence and interpretation

`switch-history-audit-20261126T102830Z.json` lists each selected row, source-file SHA-256, signed offset, first open cycle/time, exclusive end cycle/time and actual switch. Creation used `python -u out/hil-review-nov25/transfer-analysis/switch-history-audit.py` from primary. Its boundary convention is start ≤ switch < end; a missing end means still open at the observed endpoint. A row may also have earlier transient intervals alongside open ones. “Earlier transient only” below is shorthand for earlier intervals **through switch** with no interval open at switch. Every row in these comparisons formed additional intervals after the switch.

| Audited group | Rows | No opening observed through switch | Earlier opening, all closed by switch | Open at switch, all such intervals later closed | At least one switch-time interval survived | Rows with later-born intervals at endpoint |
|---|---:|---:|---:|---:|---:|---:|
| Nov18 B wider r3h1, W3, two T, two fractions and three durations | 12 | 6 | 4 | 2 | 0 | 0 |
| Nov18 B radius-2 original/thicker seeds, W4, 1× and 1.5× | 16 | 0 | 2 | 14 | 0 | 3 |
| Nov18 C, −3.5 °C only, two widths, four durations, two fractions | 16 | 3 | 5 | 8 | 0 | 1 |
| Nov12 wider-seed W3 early-history warm contrasts | 2 | 2 | 0 | 0 | 0 | 0 |
| Nov22 B refined W4, full registered 12 new members | 12 | 0 | 5 | 7 | 0 | 1 |
| Nov22 157 new successful rows across A–D, excluding all 92 reused controls | 157 | 4 | 22 | 45 | 86 | 92 |

In particular the finer −4.5 °C/.05/r3h1/W3 row genuinely had no opening through its 12-second switch; its 16-second companion had two open at switch, both later closed. At −5 °C/.10/r3h1/W3/4.5 s and 6 s, the two new refined cases had no opening *at* switch; both had two earlier signed intervals, which closed on cycle 522. The full-lattice outcomes and fixed-size/common-age contrasts stand. “Fourteen central cells empty at the switch” is a different spatial observation.

At all 180 transfer endpoints the full chronology is four without an opening through switch, 28 earlier transient only, 54 open at the switch with every original later lost, and 94 with a surviving original. See the [complete review](../../docs/plans/phase10-review-nov26.md) and [source index](records.json). The older immutable analysis and archive retain their original identities.
