# Attachment confidence: what the numbers mean

Ayaki renders a dependency arc dotted when the parser's confidence in that
attachment is low. This document records what sasara's confidence values
actually are, the measurements behind Ayaki's display rules, and why the
uncertainty cutoff is bounded to 60–90%. (Verified against the sasara
0.5.0 source and re-measured 2026-12-22.)

## What sasara reports

For every non-root bunsetsu, sasara (with `confidence: true`) attaches:

- **`score`** — the linear model's attach score at the moment the
  attachment was made (positive = attach).
- **`probability`** — `Platt(|score|)`: the absolute score mapped through
  Platt scaling to a calibrated P(this attachment is correct). It is `NaN`
  when the model JSON carries no calibration coefficients; the bundled
  model has them. Ayaki normalizes `NaN` to `null` in the viewmodel.
- **`forced`** — `true` when the bunsetsu was not attached by a classifier
  decision at all: anything still unattached at the end of the sentence is
  force-merged (the end-of-sentence rule of the shift-reduce parser). The
  score is then computed post hoc with the same features, as a reference
  value.

## Why `probability` outranks `forced`

At first sight a forced attachment sounds untrustworthy — the classifier
never said "attach". But sasara's calibration is deliberately fit on
gold-tree samples that *include* forced arcs (they are ~33% of all
attachments), because their error rate is similar to that of classifier
decisions (10.7% vs. 12.1% on the dev set; see sasara's
`docs/evaluation.md` and `train/collect-arc-samples.ts`). So `probability`
on a forced arc is not the confidence of a fictitious decision — it is a
calibrated estimate of "this head is correct", validated against gold
trees.

We re-measured this with the *shipped* calibration coefficients applied to
the UD Japanese-GSD dev set, split by `forced`:

| Predicted bin | forced: n / actually correct | non-forced: n / actually correct |
| --- | --- | --- |
| 50–60% | 14 / **78.6%** | 10 / 50.0% |
| 60–70% | 186 / **82.8%** | 159 / 47.8% |
| 70–80% | 192 / **83.9%** | 228 / 69.7% |
| 80–90% | 278 / 87.8% | 445 / 80.9% |
| 90–100% | 519 / 94.8% | 1610 / 96.6% |

Two readings matter for the UI:

1. **High-probability forced arcs are trustworthy.** At P ≥ 0.9 a forced
   arc is right 94.8% of the time (97.4% at P ≥ 0.95) — a forced arc at
   P = 97% deserves a solid line, the same as a normal arc.
2. **Low-probability forced arcs are *under*confident** (predicted ~65% →
   actually ~83% correct): `|score|` is less discriminative on forced
   arcs, which flattens their curve. Dashing them anyway errs toward
   caution — the right direction for a "this might be wrong" cue.

Hence Ayaki's rule (`isUncertain` in `src/lib/viewmodel.ts`): when a
probability exists it wins — dotted iff it is below the threshold; only
when no probability exists at all does `forced` alone make an arc dotted.

## Why the cutoff is bounded to 60–90%

`probability` is `Platt(|score|)` and `|score| ≥ 0`, so the shipped
calibration has a **floor of ~59.5%** (at score 0) — probabilities below
that never occur. At the other end, half of all arcs are predicted at 93%
or higher.

- **Below 60%** a threshold silently matches (almost) nothing (0.7% of
  attachments at 60%) — a dead setting that looks valid.
- **60–90%** is exactly the band where the calibration is honest
  (predicted ≈ observed within a few points on the pooled dev set), so the
  setting truthfully reads as "dash any attachment estimated below X%
  likely correct".
- **Above 90%** the cue degenerates into noise: 90% already dashes 42% of
  all attachments, 95% dashes 60% and 97% dashes 76%.

The default stays at 70%, which dashes about 10% of attachments. A side
effect of the 60–90% bound: the help dialog's demo (fixture probabilities
0.55 / 0.92 / 0.97) renders identically at every allowed setting — 0.55
always dotted, the others always solid.

## Reproducing the measurement

In a sasara checkout:

```bash
npx tsx train/download-gsd.ts        # fetches UD_Japanese-GSD into train/data/
npx tsx train/calibration-report.ts  # pooled + per-subset re-fit reliability
```

`calibration-report.ts` re-fits Platt per subset; the table above instead
applies the *shipped* `model/model.json` coefficients to each subset
(`plattProbability(model.data.calibration, |score|)` over
`collectArcSamples(...)`, split by `forced`), which is what Ayaki actually
displays.
