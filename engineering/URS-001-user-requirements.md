# URS-001: Konomi Tori Feeder Unit
## User Requirements Specification

| field | value |
|-------|-------|
| Document | URS-001 |
| System | Konomi Tori Smart Feeder |
| Version | 1.0 |
| Status | Draft |

---

## 1. Purpose

Solar-powered hummingbird feeder with integrated microphone array and speaker.
Captures hummingbird vocalizations at high fidelity and streams them to a
browser-based translator via Bluetooth Low Energy. Optionally emits
safety-gated contact/feeding calls to attract birds.

## 2. Intended Users

| user | context |
|------|---------|
| Backyard birder | window/garden mount, phone/laptop nearby |
| Field researcher | remote placement, solar-only, SD logging |
| Educator | classroom demo, browser-only (no hardware) |

## 3. User Requirements

### UR-01 Audio Capture

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-01.1 | Capture audio 20Hz–22kHz at 44.1kHz sample rate | MUST |
| UR-01.2 | 4-microphone array for directional detection | SHOULD |
| UR-01.3 | Signal-to-noise ratio >= 65dB in outdoor conditions | MUST |
| UR-01.4 | Survive wind, rain, direct sun without audio degradation | MUST |
| UR-01.5 | On-device pre-filtering: highpass 2kHz, lowpass 16kHz | MUST |

### UR-02 Wireless Communication

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-02.1 | BLE 5.0 connection to browser (Web Bluetooth API) | MUST |
| UR-02.2 | Range >= 10 meters line-of-sight | MUST |
| UR-02.3 | Audio stream latency < 200ms | SHOULD |
| UR-02.4 | Auto-reconnect after disconnect | SHOULD |
| UR-02.5 | Advertise as "KonomiTori-XXXX" (last 4 of MAC) | MUST |

### UR-03 Playback / Speaker

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-03.1 | Emit tones 2kHz–30kHz via piezo tweeter | MUST |
| UR-03.2 | Only contact and feeding call types allowed | MUST |
| UR-03.3 | Volume capped at natural hummingbird level (~60dB SPL at 1m) | MUST |
| UR-03.4 | User must confirm before any playback via browser UI | MUST |
| UR-03.5 | Auto-silence if alarm behavior detected by classifier | MUST |
| UR-03.6 | No playback during nesting season without expert override | SHOULD |

### UR-04 Power

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-04.1 | Solar-powered with battery backup | MUST |
| UR-04.2 | Operate 24hr on battery alone (cloudy day) | SHOULD |
| UR-04.3 | Report battery voltage, solar voltage via BLE status | MUST |
| UR-04.4 | Low-power sleep mode when no birds detected for 10min | SHOULD |
| UR-04.5 | USB-C charging fallback | SHOULD |

### UR-05 Storage

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-05.1 | MicroSD card for local recording when no BLE connection | SHOULD |
| UR-05.2 | WAV format, 16-bit, 44.1kHz | MUST |
| UR-05.3 | Report free SD space via BLE status | MUST |
| UR-05.4 | Auto-delete oldest recordings when SD full | SHOULD |

### UR-06 Environmental

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-06.1 | Operating temperature: -10°C to 50°C | MUST |
| UR-06.2 | IP54 weather resistance (splash + dust) | MUST |
| UR-06.3 | Report ambient temperature via BLE status | SHOULD |
| UR-06.4 | UV-resistant enclosure, no degradation in 2yr sun exposure | MUST |
| UR-06.5 | Bird-safe materials (no lead, no zinc, food-grade feeder) | MUST |

### UR-07 Physical

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-07.1 | Integrate with standard hummingbird feeder form factor | MUST |
| UR-07.2 | Total weight < 400g (excluding feeder + nectar) | SHOULD |
| UR-07.3 | Mounting: hook, pole, or window suction | MUST |
| UR-07.4 | Speaker directed away from feeding ports | MUST |
| UR-07.5 | Microphones positioned for 360° coverage | SHOULD |

### UR-08 Calibration

| ID | Requirement | Priority |
|----|-------------|----------|
| UR-08.1 | Frequency sweep calibration via browser command | MUST |
| UR-08.2 | Mic response curve stored on SD | SHOULD |
| UR-08.3 | Calibration frequencies: 1–20kHz in 1kHz steps | MUST |

## 4. Acceptance Criteria

| AC | Test |
|----|------|
| AC-01 | Feeder captures Anna's Hummingbird chirp (2–10kHz) at 3m distance |
| AC-02 | BLE connects from Chrome on Android/desktop within 5 seconds |
| AC-03 | Playback of contact call attracts hummingbird within 15 minutes |
| AC-04 | Battery lasts 24hr with 50% duty cycle, no solar |
| AC-05 | Classifier running on browser correctly IDs species from feeder audio |
| AC-06 | Blocked call types cannot be emitted under any code path |
| AC-07 | Unit survives 48hr outdoor rain test without failure |

## 5. Constraints

- BOM target: $55 USD at single-unit quantity
- No Wi-Fi (power budget, simplicity — BLE only)
- No cloud dependency — all processing in browser
- Must work with Chrome, Edge (Web Bluetooth requirement)
- Safari/Firefox unsupported (no Web Bluetooth)

## 6. Traceability

```
UR-01  →  TECH-SPEC §3 Audio Subsystem
UR-02  →  TECH-SPEC §4 BLE Protocol
UR-03  →  TECH-SPEC §5 Playback Subsystem  →  SAFETY-001
UR-04  →  TECH-SPEC §6 Power Management
UR-05  →  TECH-SPEC §7 Storage
UR-06  →  MECH-001 §2 Environmental
UR-07  →  MECH-001 §3 Physical Design
UR-08  →  TEST-001 §4 Calibration Tests
```
