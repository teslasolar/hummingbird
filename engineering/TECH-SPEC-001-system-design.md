# TECH-SPEC-001: System Design
## Konomi Tori Smart Feeder — Technical Specification

| field | value |
|-------|-------|
| Document | TECH-SPEC-001 |
| Traces to | URS-001 |
| Version | 1.0 |
| Status | Draft |

---

## 1. System Overview

```
┌─────────────────────────────────────────────────────────┐
│                    FEEDER UNIT                          │
│                                                         │
│  ┌──────────┐  I2S   ┌───────────┐  BLE   ┌────────┐  │
│  │ MEMS Mic │──────→│  ESP32-S3  │◄─────→│Browser │  │
│  │ Array ×4 │        │  (MCU)     │        │ (host) │  │
│  └──────────┘        └─────┬─────┘        └────────┘  │
│                            │                            │
│              ┌─────────────┼─────────────┐              │
│              ▼             ▼             ▼              │
│        ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│        │ Class D  │ │ SD Card  │ │ Power    │         │
│        │ Amp +    │ │ (log)    │ │ Mgmt     │         │
│        │ Piezo    │ │          │ │ Solar+   │         │
│        │ Tweeter  │ │          │ │ LiPo     │         │
│        └──────────┘ └──────────┘ └──────────┘         │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## 2. MCU Selection: ESP32-S3-WROOM-1

| parameter | value |
|-----------|-------|
| CPU | Xtensa LX7 dual-core, 240MHz |
| RAM | 512KB SRAM + 8MB PSRAM |
| Flash | 16MB |
| Bluetooth | BLE 5.0 (LE Audio capable) |
| I2S | 2× I2S peripherals (1 mic input, 1 DAC output) |
| ADC | 12-bit, 20 channels |
| GPIO | 45 programmable |
| Power | 68mA active, 10μA deep sleep |
| USB | native USB-OTG (charging + serial debug) |
| Operating temp | -40°C to 85°C |
| Package | WROOM-1 module, 18×25.5mm |

Why ESP32-S3:
- Native I2S for direct MEMS mic interface (no external ADC)
- BLE 5.0 with extended advertising for long-range option
- PSRAM for audio buffering (8MB = ~90 sec at 44.1kHz/16bit)
- Deep sleep with RTC wake for duty cycling
- USB-C native for charging + firmware update
- $8 per unit in small quantities

## 3. Audio Capture Subsystem

### 3.1 Microphone: INMP441 MEMS

| parameter | value |
|-----------|-------|
| Interface | I2S (24-bit, MSB-first) |
| Sample rate | 44.1kHz (configured by MCU I2S clock) |
| Frequency response | 60Hz–15kHz (±3dB) |
| SNR | 61dB(A) |
| Sensitivity | -26dBFS |
| Power | 1.4mA at 3.3V |
| Package | bottom-port, 4.72×3.76×1.0mm |

### 3.2 Mic Array Configuration

```
           FRONT (toward open air)
                  M1
                 /  \
               /      \
             M4        M2      4 mics, tetrahedral base
               \      /        spacing: 25mm center-to-center
                 \  /
                  M3
           BACK (toward feeder body)
```

| mic | position | I2S channel | purpose |
|-----|----------|-------------|---------|
| M1 | top-front | I2S0 L | primary capture |
| M2 | right | I2S0 R | directional |
| M3 | bottom-back | I2S1 L | noise reference |
| M4 | left | I2S1 R | directional |

Beamforming: delay-and-sum using 25mm spacing.
At 4kHz (λ=86mm), 25mm spacing gives ~105° beam width.
At 12kHz (λ=29mm), 25mm spacing gives ~35° beam width.

### 3.3 Audio Pipeline (on ESP32-S3)

```
INMP441 ×4 → I2S DMA → ring buffer (PSRAM)
                              ↓
                    highpass biquad 2kHz
                              ↓
                    lowpass biquad 16kHz
                              ↓
                    ┌─────────┴─────────┐
                    ▼                   ▼
              BLE notify           SD card WAV
              (compressed)         (raw 16-bit)
```

Buffer sizes:
- DMA buffer: 1024 samples × 4 channels = 8KB per transfer
- Ring buffer: 64 DMA transfers = 512KB (PSRAM)
- BLE packet: 244 bytes max (BLE 5.0 DLE)
- Effective BLE throughput: ~50KB/s → mono 16-bit 22kHz achievable

### 3.4 Audio Compression for BLE

Raw 44.1kHz × 16-bit × 1ch = 88.2 KB/s (too fast for BLE).

Strategy:
1. Downsample to 22.05kHz (Nyquist still at 11kHz, covers most species)
2. 8-bit μ-law encoding (halves bandwidth, ~48dB dynamic range sufficient)
3. Result: 22.05 KB/s — fits within BLE 5.0 throughput
4. For HF species (>11kHz), switch to 44.1kHz 8-bit mode: 44.1 KB/s (tight but possible)

## 4. BLE Protocol

### 4.1 GATT Service

```
Service: Konomi Tori Feeder
UUID:    4b6f6e6f-6d69-746f-7269-000000000001
         (ASCII: "Konomitori" + suffix)
```

### 4.2 Characteristics

| name | UUID suffix | props | MTU | format |
|------|-------------|-------|-----|--------|
| Audio Stream | `...0010` | Notify | 244 | μ-law 8-bit PCM packets |
| Playback Cmd | `...0020` | Write | 8 | packed binary (see below) |
| Status | `...0030` | Read/Notify | 9 | packed binary (see below) |
| Calibrate | `...0040` | Write | 20 | UTF-8 command string |
| Config | `...0050` | Read/Write | 16 | packed binary |

### 4.3 Audio Stream Packet (0x0010)

```
byte 0      : sequence number (u8, wraps at 255)
byte 1      : flags
                bit 0: sample rate (0=22.05kHz, 1=44.1kHz)
                bit 1: encoding (0=μ-law, 1=linear)
                bit 2: channel (0=beamformed, 1=raw M1)
                bit 3-7: reserved
byte 2-243  : audio samples (242 samples per packet)
```

At 22.05kHz: 242 samples = 10.97ms per packet → ~91 packets/sec

### 4.4 Playback Command (0x0020)

```
offset  type    field           range
──────────────────────────────────────
0       u16     frequency Hz    2000-30000
2       u16     duration ms     10-5000
4       u8      amplitude       0-255 (0=silent, 255=max capped)
5       u8      flags
                  bit 0: repeat (0=once, 1=loop)
                  bit 1: stop (1=stop current)
                  bit 2-7: reserved
6       u16     reserved        0
```

### 4.5 Status Response (0x0030)

```
offset  type    field              unit
────────────────────────────────────────
0       u16     battery_voltage    mV (e.g., 3700 = 3.7V)
2       u16     solar_voltage      mV (e.g., 5100 = 5.1V)
4       i8      temperature        °C (signed, -40 to 85)
5       u16     sd_free            MB
7       u8      state flags
                  bit 0: recording to SD
                  bit 1: BLE streaming
                  bit 2: playback active
                  bit 3: calibrating
                  bit 4: low battery
                  bit 5: SD card present
                  bit 6-7: reserved
8       u8      mic_count          0-4 active mics
```

### 4.6 Config Characteristic (0x0050)

```
offset  type    field                  default
──────────────────────────────────────────────
0       u8      sample_rate_mode       0 (0=22kHz, 1=44kHz)
2       u8      mic_mode               0 (0=beamform, 1=single, 2=raw_all)
3       u8      sleep_timeout_min      10
4       u8      sd_logging             1 (0=off, 1=on)
5       u8      led_brightness         128 (0=off, 255=max)
6-15    u8[10]  reserved               0
```

## 5. Playback Subsystem

### 5.1 Speaker: Piezo Ceramic Tweeter

| parameter | value |
|-----------|-------|
| Type | Piezoelectric ceramic disc |
| Frequency response | 2kHz–30kHz |
| Resonant frequency | ~4.5kHz |
| SPL at 1m (max) | 85dB |
| Operating SPL (capped) | 60dB at 1m |
| Impedance | ~300Ω at resonance |
| Power handling | 0.5W continuous |
| Diameter | 20mm |

### 5.2 Amplifier: MAX98357A

| parameter | value |
|-----------|-------|
| Interface | I2S input |
| Output power | 3.2W @ 4Ω (class D) |
| Gain | configurable via pin (3/6/9/12/15dB) |
| Selected gain | 3dB (minimum — safety) |
| THD+N | 0.015% at 1kHz |
| Power supply | 2.5V–5.5V |
| Quiescent current | 2.4mA |
| Shutdown current | 0.01μA |
| Package | QFN 16-pin, 3×3mm |

### 5.3 Output Signal Chain

```
ESP32-S3 I2S1 TX → MAX98357A → series resistor 100Ω → piezo tweeter
                                        ↑
                                   gain pin = GND (3dB)
                                        ↑
                                   SD pin = GPIO (enable/disable)
```

The 100Ω series resistor + 3dB gain setting limits maximum output.
At full-scale digital input, output SPL = ~70dB at 1m.
Software caps amplitude byte at 38/255 → ~60dB at 1m (natural hummingbird level).

### 5.4 Safety Implementation

```
layer 1  SOFTWARE    browser classifier checks call type → blocked list
layer 2  FIRMWARE    ESP32 validates frequency + amplitude before output
layer 3  HARDWARE    gain set to minimum (3dB), series resistor limits current
layer 4  PHYSICAL    speaker directed away from feeding ports
```

Firmware safety checks (cannot be bypassed by BLE commands):
```c
#define FREQ_MIN        2000
#define FREQ_MAX        30000
#define AMP_MAX_SAFE    38      // ~60dB SPL at 1m
#define DURATION_MAX_MS 5000

bool validate_playback(uint16_t freq, uint16_t dur, uint8_t amp) {
    if (freq < FREQ_MIN || freq > FREQ_MAX) return false;
    if (dur > DURATION_MAX_MS) return false;
    if (amp > AMP_MAX_SAFE) amp = AMP_MAX_SAFE;  // hard clamp
    return true;
}
```

## 6. Power Management

### 6.1 Power Budget

| subsystem | active mA | sleep mA | duty % | avg mA |
|-----------|-----------|----------|--------|--------|
| ESP32-S3 | 68 | 0.01 | 60 | 40.8 |
| INMP441 ×4 | 5.6 | 0 | 60 | 3.4 |
| MAX98357A | 2.4 | 0 | 5 | 0.12 |
| SD card write | 40 | 0 | 10 | 4.0 |
| BLE radio | 15 | 0 | 60 | 9.0 |
| Misc (LDO, LEDs) | 5 | 1 | 100 | 5.0 |
| **Total** | **136** | **1** | — | **62.3** |

### 6.2 Battery

| parameter | value |
|-----------|-------|
| Chemistry | LiPo single cell |
| Nominal voltage | 3.7V |
| Capacity | 2000mAh |
| Energy | 7.4Wh |
| Runtime (no solar) | 7400mWh / (62.3mA × 3.7V) = ~32 hours |
| Charge IC | TP4056 (USB-C input, 1A charge) |
| Protection | DW01A + FS8205A (over-discharge, over-current, short) |

### 6.3 Solar

| parameter | value |
|-----------|-------|
| Panel | 5V, 1W monocrystalline |
| Dimensions | ~110×60mm |
| Typical output | 200mA × 5V in full sun |
| Daily harvest (6hr sun) | 1200mAh @ 5V → ~1600mAh @ 3.7V |
| Daily consumption | 62.3mA × 24hr = 1495mAh |
| Balance | +105mAh/day in good sun → net positive |

### 6.4 Power States

```
STATE           TRIGGER                   CURRENT
─────────────────────────────────────────────────
ACTIVE          bird detected / BLE cmd   136mA
LISTEN          no detection, 1min        80mA (MCU + mics only)
SLEEP           no detection, 10min       1mA (RTC wake timer)
DEEP_SLEEP      battery < 3.3V            0.01mA (solar wake only)
CHARGE          USB-C connected           charging at 1A
```

Wake sources from SLEEP:
- RTC timer (check every 30 seconds)
- Mic threshold interrupt (loud sound)
- BLE connection request

## 7. Storage

### 7.1 SD Card Interface

| parameter | value |
|-----------|-------|
| Interface | SPI (4-wire) |
| Speed | 20MHz SPI clock |
| Format | FAT32 |
| Max size | 32GB |
| File format | WAV, 16-bit, 44.1kHz, mono |

### 7.2 File Naming

```
/recordings/
  2026-03-19_14-30-05_annas_territory.wav
  2026-03-19_14-31-12_unknown_contact.wav
  YYYY-MM-DD_HH-MM-SS_{species}_{category}.wav
```

### 7.3 Storage Capacity

| card | duration (mono 44.1kHz 16-bit) |
|------|-------------------------------|
| 4GB | ~6.5 hours continuous |
| 16GB | ~26 hours continuous |
| 32GB | ~52 hours continuous |

With 50% duty cycle and detection-triggered recording, 16GB SD lasts weeks.

## 8. Pin Assignment

```
ESP32-S3 GPIO Allocation
─────────────────────────────────────────────
GPIO  Function          Peripheral
─────────────────────────────────────────────
0     I2S0_BCK          Mic M1+M2 bit clock
1     I2S0_WS           Mic M1+M2 word select
2     I2S0_DIN          Mic M1+M2 data in
3     I2S1_BCK          Mic M3+M4 bit clock
4     I2S1_WS           Mic M3+M4 word select
5     I2S1_DIN          Mic M3+M4 data in
6     I2S1_DOUT         MAX98357A data out
7     AMP_BCLK          MAX98357A bit clock
8     AMP_LRCLK         MAX98357A LR clock
9     AMP_SD            MAX98357A shutdown (active low)
10    SPI_MOSI           SD card data in
11    SPI_MISO           SD card data out
12    SPI_CLK            SD card clock
13    SPI_CS             SD card chip select
14    SD_DETECT          SD card presence (active low)
15    BAT_ADC            Battery voltage divider
16    SOLAR_ADC          Solar voltage divider
17    TEMP_ADC           NTC thermistor
18    LED_STATUS         Status LED (green)
19    LED_BLE            BLE LED (blue)
20    USB_D+             USB-C data+
21    USB_D-             USB-C data-
```

## 9. References

| ref | document |
|-----|----------|
| URS-001 | User Requirements Specification |
| ARCH-001 | System Architecture |
| WIRING-001 | Wiring Schematics |
| FW-001 | Firmware Specification |
| MECH-001 | Mechanical Design |
| SAFETY-001 | Safety & Compliance |
| BOM-001 | Bill of Materials |
| TEST-001 | Test Plan |
