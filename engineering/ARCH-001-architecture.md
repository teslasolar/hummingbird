# ARCH-001: System Architecture
## Konomi Tori Smart Feeder

| field | value |
|-------|-------|
| Document | ARCH-001 |
| Traces to | URS-001, TECH-SPEC-001 |
| Version | 1.0 |
| Status | Draft |

---

## 1. Architecture Overview

Three-tier system: physical (feeder), edge (ESP32-S3), host (browser).

```
┌─────────────────────────────────────────────────────────────┐
│                      HOST (Browser)                         │
│                                                             │
│  ┌──────────┐  ┌────────────┐  ┌──────────┐  ┌──────────┐ │
│  │ Web Audio│  │ Classifier │  │ Viz      │  │ IndexedDB│ │
│  │ capture  │  │ + species  │  │ spectro/ │  │ model    │ │
│  │ + FFT    │  │ + learning │  │ 3D/time  │  │ storage  │ │
│  └────┬─────┘  └─────┬──────┘  └────┬─────┘  └────┬─────┘ │
│       │              │              │              │        │
│       └──────────────┴──────┬───────┴──────────────┘        │
│                             │                               │
│                    ┌────────┴────────┐                      │
│                    │  Web Bluetooth  │                      │
│                    │  GATT Client    │                      │
│                    └────────┬────────┘                      │
└─────────────────────────────┼───────────────────────────────┘
                              │ BLE 5.0
                              │ 10m range
┌─────────────────────────────┼───────────────────────────────┐
│                    ┌────────┴────────┐                      │
│                    │  BLE 5.0 Stack  │    EDGE (ESP32-S3)   │
│                    │  GATT Server    │                      │
│                    └────────┬────────┘                      │
│                             │                               │
│       ┌─────────────────────┼─────────────────────┐        │
│       │                     │                     │        │
│  ┌────┴─────┐    ┌──────────┴──────┐    ┌────────┴─────┐  │
│  │ Audio In │    │ Control Logic   │    │ Audio Out    │  │
│  │ I2S DMA  │    │ state machine   │    │ I2S DAC      │  │
│  │ filter   │    │ power mgmt      │    │ safety gate  │  │
│  │ compress │    │ SD logging      │    │ amp control   │  │
│  └────┬─────┘    └────────┬────────┘    └────────┬─────┘  │
│       │                   │                      │        │
└───────┼───────────────────┼──────────────────────┼────────┘
        │                   │                      │
┌───────┼───────────────────┼──────────────────────┼────────┐
│       ▼                   ▼                      ▼        │
│  ┌─────────┐     ┌──────────────┐     ┌──────────────┐   │
│  │ MEMS ×4 │     │ Solar + LiPo │     │ Piezo + Amp  │   │
│  │ INMP441 │     │ SD Card      │     │ MAX98357A    │   │
│  └─────────┘     └──────────────┘     └──────────────┘   │
│                                                           │
│                    PHYSICAL (Feeder)                       │
└───────────────────────────────────────────────────────────┘
```

## 2. Data Flow

### 2.1 Capture Path (feeder → browser)

```
MIC                ESP32                           BROWSER
───                ─────                           ───────
INMP441 M1 ──I2S──→ DMA buf ──→ highpass 2kHz
INMP441 M2 ──I2S──→ DMA buf ──→ lowpass 16kHz
INMP441 M3 ──I2S──→ DMA buf ──→ beamform ──→ μ-law encode
INMP441 M4 ──I2S──→ DMA buf ──→ (noise ref)      │
                                    │              │
                               SD card WAV    BLE notify
                               (raw backup)        │
                                              ┌────┴────┐
                                              │ decode  │
                                              │ μ-law   │
                                              └────┬────┘
                                                   │
                                              ┌────┴────┐
                                              │ FFT     │
                                              │ 4096pt  │
                                              └────┬────┘
                                                   │
                                    ┌──────────────┼──────────────┐
                                    ▼              ▼              ▼
                              ┌──────────┐  ┌──────────┐  ┌──────────┐
                              │ Feature  │  │ Spectro  │  │ 3D Land  │
                              │ Extract  │  │ gram     │  │ scape    │
                              └────┬─────┘  └──────────┘  └──────────┘
                                   │
                              ┌────┴─────┐
                              │Classifier│
                              └────┬─────┘
                                   │
                              ┌────┴─────┐
                              │ Timeline │
                              │ + Result │
                              └──────────┘
```

### 2.2 Playback Path (browser → feeder)

```
BROWSER                          ESP32                    SPEAKER
───────                          ─────                    ───────
User clicks "play contact"
        │
   safety gate (JS)
   type ∈ {contact,feeding}?
        │ yes
   pack command (8 bytes)
        │
   BLE write ───────────→ GATT receive
                                │
                          safety gate (FW)
                          freq/amp/dur valid?
                                │ yes
                          I2S tone gen ──→ MAX98357A ──→ piezo
                                │
                          timeout stop
                          (max 5000ms)
```

### 2.3 Calibration Path

```
BROWSER                     ESP32                    HARDWARE
───────                     ─────                    ────────
"calibrate" clicked
        │
   BLE write "sweep"  ──→  for freq in 1k..20k:
                              generate tone ──→ piezo
                              record mic ──→ measure amplitude
                              store {freq, amplitude}
                            endfor
                              │
                           BLE notify ←── calibration result
                              │
   store response curve
   adjust feature extraction
```

## 3. State Machine

### 3.1 ESP32 Operating States

```
                    ┌──────────────┐
          USB───→   │   CHARGE     │
          plug      └──────┬───────┘
                           │ battery > 3.5V
                           ▼
                    ┌──────────────┐
         power──→   │    BOOT      │
         on         │  init periph │
                    └──────┬───────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │         LISTEN          │◄────────────────┐
              │  mics on, low-power FFT │                 │
              │  check energy threshold │                 │
              └────────┬───────┬────────┘                 │
                       │       │                          │
            sound >    │       │ 10min no sound           │
            threshold  │       │                          │
                       ▼       ▼                          │
              ┌──────────┐  ┌──────────┐                  │
              │  ACTIVE  │  │  SLEEP   │                  │
              │ full cap │  │ RTC only │──30s timer───→ wake
              │ BLE strm │  │ 1mA     │──loud sound──→ wake
              │ SD log   │  └─────┬────┘                  │
              └────┬─────┘        │                       │
                   │              │ bat < 3.3V            │
              1min │              ▼                        │
              quiet│       ┌──────────┐                   │
                   │       │DEEP SLEEP│                   │
                   │       │ solar wk │──solar V > 4V─────┘
                   └───────┤ 0.01mA   │
                           └──────────┘
```

### 3.2 BLE Connection States

```
              ┌────────────┐
              │ ADVERTISING│
              │ 100ms intv │
              └─────┬──────┘
                    │ connection request
                    ▼
              ┌────────────┐
              │ CONNECTED  │
              │ negotiating│
              │ MTU + PHY  │
              └─────┬──────┘
                    │ services discovered
                    ▼
              ┌────────────┐
              │  STREAMING │◄──── resume
              │ audio notif│
              └─────┬──────┘
                    │ disconnect / timeout
                    ▼
              ┌────────────┐
              │DISCONNECTED│──→ back to ADVERTISING
              │ cache state│     after 2s delay
              └────────────┘
```

## 4. Module Boundaries

### 4.1 Firmware Modules

```
┌─────────────────────────────────────────────────┐
│                 main.c                          │
│  init → state_machine loop                      │
├──────────┬──────────┬──────────┬────────────────┤
│ audio.c  │ ble.c    │ power.c  │ storage.c      │
│ I2S init │ GATT srv │ ADC read │ SD mount       │
│ DMA cfg  │ char def │ sleep    │ WAV write      │
│ filter   │ notify   │ wake     │ file mgmt      │
│ compress │ security │ charge   │ auto-delete    │
├──────────┤          ├──────────┤                │
│ beam.c   │          │ solar.c  │                │
│ delay+sum│          │ MPPT     │                │
├──────────┴──────────┴──────────┴────────────────┤
│                 safety.c                        │
│  freq/amp validation, timeout, emergency stop   │
└─────────────────────────────────────────────────┘
```

### 4.2 Browser Modules (existing)

```
┌──────────────────────────────────────────────────────┐
│                  index.html                          │
│   orchestrator — imports all modules, drives UI      │
├──────────┬────────────┬────────────┬─────────────────┤
│capture.js│ model/     │ viz/       │ hw/             │
│features. │ classifier │ spectro    │ ble.js          │
│  js      │ compactor  │ landscape  │ playback.js     │
│          │ loader     │ timeline   │ calibrate.js    │
│          │ vocab.json │            │                 │
├──────────┴────────────┴────────────┴─────────────────┤
│                 Web Bluetooth API                     │
│   bridge between browser modules and BLE feeder      │
└──────────────────────────────────────────────────────┘
```

## 5. Interface Contracts

### 5.1 Audio: ESP32 → Browser

```
Producer: audio.c + beam.c + compress
Consumer: ble.js → capture.js → features.js
Format:   BLE notify, 244-byte packets
Rate:     91 packets/sec (22.05kHz mode)
Latency:  < 50ms (2× BLE connection interval)
Loss:     sequence number for gap detection
```

### 5.2 Playback: Browser → ESP32

```
Producer: playback.js → ble.js
Consumer: ble.c → safety.c → audio_out.c
Format:   BLE write, 8-byte command
Latency:  < 100ms (1× BLE connection interval + processing)
Safety:   dual-gated (JS + firmware)
```

### 5.3 Status: ESP32 → Browser

```
Producer: power.c + storage.c + state_machine
Consumer: ble.js → index.html (UI)
Format:   BLE read (on-demand) + notify (on change)
Rate:     notify on state change, polled every 10s
```

## 6. Error Handling

| error | detection | recovery |
|-------|-----------|----------|
| BLE disconnect | GATT event | auto-reconnect after 2s, 3 retries |
| Mic failure | no I2S data for 1s | disable failed mic, continue with 3 |
| SD full | free < 10MB | auto-delete oldest, notify browser |
| Low battery | ADC < 3.3V | enter DEEP_SLEEP, solar wake only |
| Speaker fault | no I2S ACK | disable playback, notify browser |
| Overtemp | NTC > 60°C | reduce to LISTEN mode, disable amp |
| Buffer overflow | ring write catches read | drop oldest frames, increment loss counter |

## 7. Security

| layer | measure |
|-------|---------|
| BLE pairing | Just Works (PIN optional for v2) |
| Firmware update | USB-C only (no OTA in v1) |
| Playback | dual safety gate (SW + FW + HW) |
| SD data | unencrypted (local only, no cloud) |
| Browser | same-origin, no external requests |
