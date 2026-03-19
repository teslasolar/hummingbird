# viz/

Three visualization layers for hummingbird audio data.

## <spectrogram>

`spectrogram.js` — Canvas 2D scrolling spectrogram.

```
axis-X  time (scrolling left)
axis-Y  frequency (0 bottom → 22kHz top)
color   amplitude × band color

bands:
  0-2kHz    blue    sub-bird
  2-8kHz    green   normal bird
  8-16kHz   gold    hummingbird HF  ← the interesting part
  16-22kHz  red     ultrasonic edge
```

One pixel column per frame. Wraps at canvas width. Cursor line marks write head.

## <landscape>

`landscape.js` — 3D frequency terrain.

```
axis-X  frequency (log scale, 20Hz → Nyquist)
axis-Z  time (last ~2 seconds, scrolling)
axis-Y  amplitude (terrain height)

rendering:
  primary    WebGL wireframe lines
  fallback   Canvas 2D isometric projection

interaction:
  mouse drag    rotate X/Y
  scroll        zoom
  touch         drag to rotate
  auto-rotate   toggle button
```

Log-scale frequency mapping reveals harmonic relationships invisible in linear spectrograms.
The terrain IS the song.

## <timeline>

`timeline.js` — Detection event timeline.

```
window     60 seconds
markers    vertical bars, height = confidence
colors     per category (same as classifier output)
legend     top-left, auto-generated from categoryColors
max        500 detections buffered
```

## <files>

| file | renders | tech |
|------|---------|------|
| `spectrogram.js` | scrolling freq display | Canvas 2D |
| `landscape.js` | 3D terrain | WebGL + Canvas 2D fallback |
| `timeline.js` | detection markers | Canvas 2D |
