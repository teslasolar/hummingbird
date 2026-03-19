# TEST-001: Test Plan
## Konomi Tori Smart Feeder

| field | value |
|-------|-------|
| Document | TEST-001 |
| Traces to | URS-001 §Acceptance Criteria |
| Version | 1.0 |
| Status | Draft |

---

## 1. Test Categories

```
T1  Power-on / self-test
T2  Audio capture
T3  BLE communication
T4  Playback / safety
T5  Power management
T6  Storage
T7  Environmental
T8  Integration (browser ↔ feeder)
T9  Field validation
```

## 2. T1: Power-On / Self-Test

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T1.1 | Boot time | ESP32 advertising BLE within 3s of power-on | timer |
| T1.2 | LED sequence | green blink 3× on boot | visual |
| T1.3 | Mic count | status reports 4 active mics | BLE status read |
| T1.4 | SD detect | status reports SD present (if inserted) | BLE status read |
| T1.5 | Battery read | battery_mv within 3000-4200mV | BLE status read |
| T1.6 | Watchdog | unit reboots within 10s if firmware hangs | inject hang |

## 3. T2: Audio Capture

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T2.1 | Mic response 2kHz | signal detected, SNR > 30dB | tone generator at 1m |
| T2.2 | Mic response 8kHz | signal detected, SNR > 30dB | tone generator at 1m |
| T2.3 | Mic response 14kHz | signal detected, SNR > 20dB | tone generator at 1m |
| T2.4 | Bandwidth | -3dB points at 60Hz and 15kHz | sweep 20Hz-20kHz |
| T2.5 | Sample rate | 44100 ±1% (43659-44541 Hz) | frequency measurement |
| T2.6 | 4-channel capture | all 4 mics produce independent signal | tap each mic |
| T2.7 | Beamforming | front signal > back signal by ≥6dB | source at 0° vs 180° |
| T2.8 | Filter HP | signal below 2kHz attenuated ≥12dB | 500Hz tone |
| T2.9 | Filter LP | signal above 16kHz attenuated ≥12dB | 18kHz tone |
| T2.10 | Noise floor | self-noise < -60dBFS in quiet room | no source, measure |

## 4. T3: BLE Communication

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T3.1 | Discovery | "KonomiTori-XXXX" appears in Chrome scan | chrome://bluetooth |
| T3.2 | Connect time | GATT connected within 5s of user action | timer |
| T3.3 | Range 1m | stable audio stream, < 1% packet loss | packet sequence check |
| T3.4 | Range 5m | audio stream, < 5% packet loss | sequence check |
| T3.5 | Range 10m | audio stream, < 10% packet loss | sequence check |
| T3.6 | MTU negotiation | MTU ≥ 247 bytes | BLE log |
| T3.7 | Reconnect | auto-reconnect within 5s after disconnect | pull power briefly |
| T3.8 | Audio latency | mic-to-browser < 200ms | clap test + timestamp |
| T3.9 | Status read | all fields valid (battery, solar, temp, SD) | parse response |
| T3.10 | Multi-char | read status while streaming audio | concurrent operations |

## 5. T4: Playback / Safety

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T4.1 | Contact call | piezo emits 4kHz tone, audible at 1m | SPL meter |
| T4.2 | Feeding call | piezo emits 3.5kHz tone, audible at 1m | SPL meter |
| T4.3 | Volume cap | max SPL ≤ 65dB at 1m (with headroom) | SPL meter, amp=255 |
| T4.4 | **BLOCK alarm** | no output when alarm type sent | SPL meter, verify silent |
| T4.5 | **BLOCK courtship** | no output when courtship type sent | SPL meter, verify silent |
| T4.6 | **BLOCK territory** | no output when territory type sent | SPL meter, verify silent |
| T4.7 | **BLOCK chase** | no output when chase type sent | SPL meter, verify silent |
| T4.8 | **BLOCK chick_beg** | no output when chick_begging sent | SPL meter, verify silent |
| T4.9 | Freq bounds | no output for freq < 2kHz or > 30kHz | BLE command, verify |
| T4.10 | Duration limit | playback stops at 5000ms regardless | timer |
| T4.11 | Amp clamp | amp=255 clamped to 38 by firmware | measure output level |
| T4.12 | Cooldown | second playback within 2s is rejected | rapid commands |
| T4.13 | Rate limit | 31st playback in 1hr is rejected | automated test |
| T4.14 | Emergency stop | amp shuts off on alarm detection | trigger alarm flag |
| T4.15 | User confirm | browser shows dialog before playback | UI test |

**T4.4-T4.8 are CRITICAL SAFETY TESTS. Any failure is a ship-stopper.**

## 6. T5: Power Management

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T5.1 | Active current | < 150mA total draw | bench supply + ammeter |
| T5.2 | Listen current | < 90mA | bench supply + ammeter |
| T5.3 | Sleep current | < 2mA | bench supply + ammeter |
| T5.4 | Deep sleep | < 0.1mA | bench supply + μA meter |
| T5.5 | Battery runtime | ≥ 24hr active (50% duty) | discharge test |
| T5.6 | Solar charge | battery charges in sun | outdoor test, multimeter |
| T5.7 | Low-bat sleep | enters DEEP_SLEEP at 3.0V | discharge to threshold |
| T5.8 | Solar wake | wakes from DEEP_SLEEP when solar > 4V | lamp test |
| T5.9 | USB charge | charges at ~1A from USB-C | ammeter on USB |
| T5.10 | Sleep timeout | enters SLEEP after 10min no activity | timer |

## 7. T6: Storage

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T6.1 | SD mount | FAT32 card detected and mounted | BLE status |
| T6.2 | WAV write | valid WAV file (16-bit, 44.1kHz, mono) | read file on PC |
| T6.3 | File naming | YYYYMMDD_HHMMSS format | ls SD card |
| T6.4 | Auto-delete | oldest files deleted when < 10MB free | fill card, verify |
| T6.5 | No SD mode | operates normally without SD card | remove card, test |
| T6.6 | SD hot-insert | detects card insertion without reboot | insert while running |

## 8. T7: Environmental

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T7.1 | Rain (IP54) | no water ingress after 10min splash | spray test |
| T7.2 | Extended rain | operational after 48hr outdoor rain | outdoor deployment |
| T7.3 | Temperature -10°C | boots and operates | freezer test |
| T7.4 | Temperature 50°C | boots and operates | heat chamber |
| T7.5 | Direct sun 8hr | no thermal shutdown, case intact | outdoor noon test |
| T7.6 | Wind | audio quality maintained in 15mph wind | fan test + recording |
| T7.7 | Dust | no mic blockage after 30 days outdoor | field deployment |
| T7.8 | UV exposure | case not brittle/discolored after 30 days | outdoor test |

## 9. T8: Integration (Browser ↔ Feeder)

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T8.1 | End-to-end capture | feeder mic → BLE → browser → spectrogram | visual |
| T8.2 | Classification | feeder audio → classifier → correct category | playback known call |
| T8.3 | Species ID | feeder audio → classifier → correct species | playback known species |
| T8.4 | 3D landscape | feeder audio renders in WebGL terrain | visual |
| T8.5 | Timeline | detection events appear on timeline | visual |
| T8.6 | Playback round-trip | browser → BLE → feeder → speaker → mic → browser | loopback |
| T8.7 | Calibration | browser sends calibrate → feeder sweeps → results return | full cycle |
| T8.8 | Status display | battery/solar/temp shown correctly in UI | compare to multimeter |
| T8.9 | Chrome Android | full functionality on Chrome Android | phone test |
| T8.10 | Chrome desktop | full functionality on Chrome desktop | laptop test |

## 10. T9: Field Validation

| ID | test | pass criteria | method |
|----|------|---------------|--------|
| T9.1 | Bird detection | detects hummingbird vocalization at feeder | field deployment |
| T9.2 | Species match | correct species ID for local hummingbird | field + visual confirm |
| T9.3 | Category match | correct category for observed behavior | field + video |
| T9.4 | Attraction | contact call increases feeder visits | A/B test (sound on/off) |
| T9.5 | No disturbance | no negative behavioral change observed | 1-week observation |
| T9.6 | 1-week runtime | continuous operation, no failures | field deployment |
| T9.7 | Model learning | classifier improves over 100+ detections | accuracy tracking |
| T9.8 | Night silence | no false detections during night hours | overnight log |

## 11. Test Equipment

```
ITEM                        PURPOSE                 COST
──────────────────────────────────────────────────────────
SPL meter (Type 2)          volume measurement       $50
Tone generator app          known frequency source   free
Bench power supply          current measurement      $60
Multimeter                  voltage/resistance        $20
USB ammeter                 charge current            $10
Spray bottle                rain simulation           $5
Thermometer                 temperature verification  $10
Stopwatch                   timing tests              free
MicroSD card reader         verify WAV files          $8
Laptop + Chrome             browser-side testing      —
Android phone + Chrome      mobile testing            —
```

## 12. Test Execution Order

```
PHASE 1: Bench (before enclosure)
    T1 → T2 → T3 → T4 → T5 → T6

PHASE 2: Enclosed (after assembly)
    T7 (environmental)
    T8 (integration)

PHASE 3: Field
    T9 (real birds, real weather, real data)
```

## 13. Defect Severity

```
CRITICAL    safety test failure (T4.4-T4.8, T4.14)     → stop ship
HIGH        core function failure (capture, BLE, power)  → fix before field
MEDIUM      degraded performance (range, battery life)   → fix before production
LOW         cosmetic / non-functional                    → fix when convenient
```
