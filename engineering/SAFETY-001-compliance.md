# SAFETY-001: Safety & Compliance
## Konomi Tori Smart Feeder

| field | value |
|-------|-------|
| Document | SAFETY-001 |
| Traces to | URS-001 §UR-03, UR-06 |
| Version | 1.0 |
| Status | Draft |

---

## 1. Safety Philosophy

The feeder should ATTRACT, never CONFUSE or HARM.

Hummingbirds are wild animals protected under the Migratory Bird Treaty Act
(MBTA, 16 U.S.C. §§ 703–712). Emitting sounds that harass, disturb nesting,
or alter natural behavior could constitute a violation.

This device is designed as a passive observation tool with minimal, strictly
controlled active sound emission.

## 2. Acoustic Safety Rules

| # | rule | enforcement |
|---|------|-------------|
| S1 | Never emit predator alarm calls | software blocklist + firmware reject |
| S2 | Never emit courtship/territorial calls | software blocklist + firmware reject |
| S3 | Only emit contact + feeding calls | software allowlist (2 types only) |
| S4 | Volume capped at natural hummingbird level | hardware gain limit + firmware clamp |
| S5 | User must confirm before any playback | browser UI confirmation dialog |
| S6 | Auto-silence on alarm behavior detection | firmware emergency stop |
| S7 | No playback during nesting season without expert review | software date check + override flag |

### 2.1 Blocked Call Types

These call types are NEVER emitted, enforced at three levels:

```
BLOCKED TYPE        REASON                           RISK
───────────────────────────────────────────────────────────
alarm               could cause panic/flee            HIGH
courtship           could disrupt mating behavior     HIGH
territory           could trigger aggression           HIGH
chase               could cause stress/injury          HIGH
chick_begging       could attract predators            HIGH
```

### 2.2 Allowed Call Types

```
ALLOWED TYPE        REASON                           RISK
───────────────────────────────────────────────────────────
contact             "I'm here" — natural presence     LOW
feeding             "food here" — natural attraction   LOW
```

### 2.3 Defense in Depth

```
LAYER   WHERE           WHAT                        BYPASS?
─────────────────────────────────────────────────────────────
1       Browser JS      blockedTypes array check     no*
2       Browser JS      user confirmation dialog     no
3       BLE protocol    8-byte command only           no†
4       Firmware C      freq/amp/dur validation      no
5       Firmware C      rate limit (30/hr, 2s cool)  no
6       Firmware C      emergency stop on alarm      no
7       Hardware        gain pin = GND (3dB min)     no‡
8       Hardware        100Ω series resistor         no‡
9       Physical        speaker away from ports      no

* modifying JS requires developer tools — not casual bypass
† BLE protocol has no "raw waveform" command, only freq/dur/amp
‡ hardware cannot be bypassed without physical modification
```

## 3. Volume Analysis

### 3.1 Natural Reference Levels

```
SOURCE                              dB SPL at 1m
──────────────────────────────────────────────────
Hummingbird contact call            55-60 dB
Hummingbird alarm call              65-70 dB
Hummingbird wing buzz               50-55 dB
Human conversation                  60-65 dB
Ambient garden                      40-50 dB
Pain threshold (birds)              ~100 dB
```

### 3.2 Device Output Chain

```
Digital full-scale (0dBFS)
    → MAX98357A at 3dB gain
    → 100Ω series resistor
    = ~70 dB SPL at 1m (hardware maximum)

Software amplitude cap: 38/255 = -16.5 dBFS
    → ~53 dB SPL at 1m (software limited)

RESULT: device output BELOW natural hummingbird vocalization level
```

### 3.3 Distance Attenuation

```
DISTANCE    SPL (at software cap)    COMPARISON
────────────────────────────────────────────────
0.1m        73 dB                    quiet radio
0.5m        59 dB                    normal conversation
1.0m        53 dB                    quiet conversation
3.0m        43 dB                    library
10.0m       33 dB                    whisper
```

At feeding distance (0.1-0.5m), output is within natural hummingbird range.
At 3m+, output is below ambient garden noise.

## 4. Electrical Safety

### 4.1 Battery

| hazard | mitigation |
|--------|-----------|
| Over-discharge | DW01A cutoff at 2.4V |
| Over-charge | TP4056 regulation + DW01A cutoff at 4.3V |
| Short circuit | FS8205A MOSFET cutoff at 3A |
| Thermal runaway | NTC monitoring, charge cutoff at 45°C |
| Physical damage | LiPo in rigid enclosure, no flex points |

### 4.2 Solar

| hazard | mitigation |
|--------|-----------|
| Reverse current (night) | Schottky diode on panel output |
| Overvoltage | TP4056 input rated to 8V, panel max 5.5V OC |
| Water ingress | conformal coating on solder joints |

### 4.3 Low Voltage

All circuits operate at 3.3-5V. No high voltage anywhere in the system.
No exposed conductors when enclosure is sealed.

## 5. Environmental Compliance

### 5.1 Materials Safety

| material | concern | status |
|----------|---------|--------|
| PETG plastic | food contact | FDA food-grade PETG available |
| Solder | lead-free | SAC305 (Sn96.5/Ag3.0/Cu0.5) |
| PCB | FR4 standard | RoHS compliant |
| LiPo battery | lithium content | < 1g Li, exempt from most shipping regs |
| Stainless mesh | bird contact | 316L surgical grade, non-toxic |
| Silicone gasket | bird contact | FDA food-grade silicone |

### 5.2 No Zinc Rule

Zinc is toxic to birds. NO zinc-plated fasteners, galvanized parts,
or zinc-containing alloys anywhere in the design.

```
APPROVED FASTENERS:    stainless steel (18-8 or 316)
BANNED:                zinc-plated steel, galvanized steel, brass (contains zinc)
CHECK:                 all supplier certifications for zinc-free
```

### 5.3 No Lead Rule

Lead is toxic to birds and environment.

```
SOLDER:     SAC305 lead-free
PCB FINISH: ENIG or OSP (no HASL with lead)
PAINT:      none (bare PETG)
```

## 6. Wildlife Regulations

### 6.1 Migratory Bird Treaty Act (MBTA)

- Hummingbirds are protected migratory birds
- "Take" includes harass, harm, pursue, wound, kill
- Feeding is generally permitted (attractant)
- Sound emission is a gray area — keep volume natural, types benign
- This device is designed as a feeder enhancement, not a lure

### 6.2 State Regulations

Some states have additional rules:
- California: no capture/possession of hummingbirds
- Arizona: feeding is permitted, no banding without permit
- Check local regulations before deployment

### 6.3 Nesting Season Protection

```
SPECIES                NESTING SEASON     REGION
────────────────────────────────────────────────────
Anna's Hummingbird     Dec-Jun            Western NA
Ruby-throated          Apr-Sep            Eastern NA
Rufous                 Apr-Jul            Western NA
Black-chinned          Apr-Aug            Western NA

DEFAULT: disable playback Mar 1 - Sep 30 (covers all NA species)
OVERRIDE: requires boolean flag + expert justification stored in config
```

## 7. EMC / RF Compliance

### 7.1 Bluetooth

- BLE 5.0 operates in 2.4GHz ISM band
- ESP32-S3 module (WROOM-1) is pre-certified: FCC ID 2AC7Z-ESP32S3
- No additional FCC filing needed for module-level integration
- Antenna is integral to module (PCB trace antenna)

### 7.2 Unintentional Emissions

- I2S clocks: 1.4MHz (BCK) and 44.1kHz (WS) — low frequency, short traces
- SPI clock: 20MHz — routed on PCB only, no external cables
- Mitigation: ground plane on PCB bottom layer

### 7.3 Classification

```
FCC:    Part 15 Class B (residential)
        Module pre-certified, no filing needed
CE:     RED 2014/53/EU (if sold in EU)
        Module pre-certified
IC:     RSS-247 (Canada)
        Module pre-certified
```

## 8. Risk Assessment

| # | hazard | severity | likelihood | risk | mitigation |
|---|--------|----------|------------|------|-----------|
| R1 | Bird harassment from sound | HIGH | LOW | MEDIUM | 7-layer safety, volume cap |
| R2 | Nest disturbance | HIGH | LOW | MEDIUM | nesting season lockout |
| R3 | Battery fire | HIGH | VERY LOW | LOW | protection IC, thermal cutoff |
| R4 | Water + electronics | MEDIUM | MEDIUM | MEDIUM | IP54, gaskets, drain holes |
| R5 | Bird ingests material | HIGH | VERY LOW | LOW | enclosed, no loose parts |
| R6 | Zinc/lead exposure | HIGH | VERY LOW | LOW | material spec, supplier audit |
| R7 | Predator attraction | MEDIUM | LOW | LOW | no alarm calls, low volume |
| R8 | Habituation (birds depend on device) | MEDIUM | MEDIUM | MEDIUM | rate limit, auto-sleep |

## 9. Responsible Use Guidelines

```
DO:
  ✓ Place feeder where hummingbirds already visit
  ✓ Maintain clean sugar water (4:1 water:sugar, no dye)
  ✓ Clean feeder every 3-5 days (mold prevention)
  ✓ Observe from distance, minimize disturbance
  ✓ Disable playback during nesting season
  ✓ Share anonymized model data for conservation research

DON'T:
  ✗ Use playback to lure birds to unsafe locations
  ✗ Use near known nest sites
  ✗ Leave device unattended for weeks (feeder hygiene)
  ✗ Modify firmware to bypass safety limits
  ✗ Use in areas with endangered hummingbird species without permit
  ✗ Point speaker directly at feeding ports
```
