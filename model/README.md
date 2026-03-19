# model/

Vocalization classifier + self-compacting learner.

## <pipeline>

```
FeatureVector → classifier.js → ClassResult
                     ↑                ↓
               vocab.json      compactor.js
             species sigs      prune/specialize
                                    ↓
                              IndexedDB persist
```

## <classifier>

Rule-based scoring. Each category has conditions tested against the feature vector.
Match ratio × rule weight = score. Highest score > 0.3 threshold wins.

```
vocab.json defines:
  classification_rules[]     condition sets per category
  species_signatures{}       freq_center + freq_spread per species
  feature_ranges{}           normalization bounds
  categories[]               8 output classes
```

User corrections adjust weights via `userCorrection(actual, classified)`:
- wrong category weight *= 0.95
- right category weight *= 1.05
- persisted to IndexedDB

## <compactor>

Self-compacting cycle every 100 recordings:

```
step 1  count species detection frequency
step 2  find species below 1% threshold
step 3  mark as pruned (excluded from future classification)
step 4  model "forgets" species you don't have
step 5  model "remembers" patterns specific to YOUR feeder

size curve:
  recordings=0      50KB  all species, general rules
  recordings=100    20KB  2-3 local species, tuned weights
  recordings=1000    5KB  individual birds recognized by voice
```

Export/import for regional model sharing:
```js
const myModel = compactor.exportModel();  // share with neighbors
compactor.importModel(theirModel);        // merge regional data
```

## <files>

| file | purpose |
|------|---------|
| `loader.js` | fetch + parse vocab.json, species.json, syllables.json |
| `classifier.js` | score features against rules, identify species |
| `compactor.js` | track recordings, prune unused, compress model |
| `vocab.json` | rules, signatures, categories, feature ranges |
