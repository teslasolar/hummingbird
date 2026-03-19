# data/

Hummingbird vocalization knowledge base.

## <species.json>

10 species profiles:

```
id                    freq kHz    range              key trait
─────────────────────────────────────────────────────────────
ruby_throated         2-8         Eastern NA         most common eastern
annas                 2-10        Western NA         complex song
rufous                3-10        Western NA         extremely aggressive
black_chinned         2-7         Western NA         soft chips
broad_tailed          2-8         Mountain West      wing trill (mechanical)
allens                3-9         California         ~rufous calls
calliope              2-6         Pacific NW         smallest NA bird
costas                2-8         SW desert          whistle-like
ecuadorian_hillstar   10-15       Andes              F0=13.4kHz (record)
black_jacobin         10-14       SE Brazil          harmonics to 80kHz
```

Each entry: id, name, scientific name, range, freq bounds, call types, weight, wing beat rate.

## <syllables.json>

8 syllable types × 7 vocalization contexts.

Syllable types:
```
chirp      short FM call             30-80ms    2-10kHz
chip       brief contact/alarm       10-40ms    3-8kHz
buzz       rapid oscillation         50-200ms   2-12kHz
trill      repeated similar notes    100-500ms  3-9kHz
whistle    pure sustained tone       80-300ms   3-8kHz
hf_syll    above 9kHz               40-100ms   9-15kHz
triplet    3× stereotyped ~60ms     150-250ms  9-14kHz
wing_trill mechanical feather sound  50-200ms   4-8kHz
```

Contexts map syllable types to behavioral meaning (territory, courtship, alarm, feeding, chick begging, chase, contact).

## <recordings/>

User recordings stored in IndexedDB, directory reserved for future file export.

## <files>

| file | entries | format |
|------|---------|--------|
| `species.json` | 10 species, frequency bands | nested objects |
| `syllables.json` | 8 syllable types, 7 contexts | arrays + maps |
| `recordings/` | user data | IndexedDB (browser) |
