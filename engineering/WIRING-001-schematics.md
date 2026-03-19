# WIRING-001: Wiring Schematics
## Konomi Tori Smart Feeder

| field | value |
|-------|-------|
| Document | WIRING-001 |
| Traces to | TECH-SPEC-001 §8 |
| Version | 1.0 |
| Status | Draft |

---

## 1. Top-Level Schematic

```
                         ┌──────────────────────────────┐
                         │        SOLAR PANEL            │
                         │        5V / 1W                │
                         └──────────┬───────────────────┘
                                    │ V_SOLAR
                                    │
              ┌─────────────────────┼──────────────────────────────┐
              │                     │                              │
              │              ┌──────┴──────┐                       │
              │              │   TP4056    │                       │
              │              │  charge IC  │                       │
              │              └──────┬──────┘                       │
              │                     │ BAT                          │
              │    USB-C  ──────────┤                              │
              │    (5V in)          │                              │
              │              ┌──────┴──────┐                       │
              │              │   LiPo      │                       │
              │              │  3.7V 2Ah   │                       │
              │              └──────┬──────┘                       │
              │                     │                              │
              │              ┌──────┴──────┐                       │
              │              │  DW01A +    │                       │
              │              │  FS8205A    │                       │
              │              │  protection │                       │
              │              └──────┬──────┘                       │
              │                     │ V_BAT (3.0-4.2V)            │
              │                     │                              │
              │     ┌───────────────┼───────────────┐              │
              │     │               │               │              │
              │     ▼               ▼               ▼              │
              │  ┌──────┐    ┌──────────┐    ┌──────────┐         │
              │  │AMS1117│    │ ESP32-S3 │    │MAX98357A│         │
              │  │ 3.3V  │    │  WROOM-1 │    │ Class D │         │
              │  │ LDO   │    │          │    │   Amp   │         │
              │  └───┬───┘    └────┬─────┘    └────┬────┘         │
              │      │             │               │              │
              │      │    3.3V     │               │              │
              │      └──→ VDD ─────┘               │              │
              │           │                        │              │
              │    ┌──────┴──────┐                  │              │
              │    │  INMP441 ×4 │            ┌─────┴─────┐       │
              │    │  MEMS mics  │            │   PIEZO   │       │
              │    └─────────────┘            │  TWEETER  │       │
              │                               └───────────┘       │
              │                                                    │
              └────────────────────────────────────────────────────┘
```

## 2. Power Distribution

```
                    SOLAR 5V ──┐
                               │
                    USB-C 5V ──┼──→ TP4056 IN+
                               │
                               ├──→ R1 100kΩ ──→ GPIO16 (SOLAR_ADC)
                               │                     │
                               │                R2 100kΩ
                               │                     │
                               └──────────────────── GND

                                    TP4056
                    ┌────────────────────────────────────┐
                    │                                    │
          5V IN ──→ │ VIN                       BAT  ──→│──→ V_BAT
                    │                                    │
          100kΩ ──→ │ PROG (charge current = 1000/R)    │
                    │       R=1kΩ → 1A charge            │
                    │                                    │
                    │ CHRG → LED_CHARGE (red)            │
                    │ STDBY → LED_DONE (green)           │
                    └────────────────────────────────────┘
                                    │
                                    ▼ V_BAT
                    ┌────────────────────────────────────┐
                    │         BATTERY PROTECTION         │
                    │                                    │
                    │  DW01A ──→ FS8205A (dual MOSFET)   │
                    │                                    │
                    │  Over-discharge cutoff: 2.4V       │
                    │  Over-charge cutoff: 4.3V          │
                    │  Over-current cutoff: 3A           │
                    │  Short-circuit protection           │
                    └───────────────┬────────────────────┘
                                    │ V_BAT_PROT
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
                    ▼               ▼               ▼
              ┌──────────┐   ┌──────────┐   ┌──────────┐
              │ AMS1117  │   │ ESP32-S3 │   │MAX98357A │
              │  3.3V    │   │  VIN     │   │  VDD     │
              │          │   │ (3.0-3.6)│   │ (2.5-5.5)│
              │ C1=10μF  │   │          │   │          │
              │ C2=22μF  │   │          │   │          │
              └────┬─────┘   └──────────┘   └──────────┘
                   │ 3.3V
                   │
            ┌──────┼──────────────────┐
            │      │                  │
            ▼      ▼                  ▼
       INMP441   ESP32-S3         SD CARD
       ×4 VDD    VDD 3.3V        VDD 3.3V

BATTERY VOLTAGE SENSE:
    V_BAT ──→ R3 100kΩ ──→ GPIO15 (BAT_ADC)
                                │
                           R4 100kΩ
                                │
                               GND

    ADC reading = V_BAT × (100k / (100k+100k)) = V_BAT / 2
    3.7V battery → 1.85V ADC → within ESP32 0-3.3V range
```

## 3. Microphone Wiring

```
INMP441 Pinout (bottom view):
    ┌─────────────┐
    │  ● ● ● ● ●  │
    │  1 2 3 4 5  │
    │             │
    │  ● ●   ● ● │
    │  6 7   8 9  │
    │    ┌───┐    │
    │    │ ◎ │    │  ◎ = sound port (bottom)
    │    └───┘    │
    └─────────────┘

    Pin 1: VDD (3.3V)
    Pin 2: GND
    Pin 3: L/R (channel select)
    Pin 4: WS (word select / LRCLK)
    Pin 5: SCK (bit clock)
    Pin 6: SD (serial data out)


MICROPHONE 1 (M1 — top front, LEFT channel on I2S0):
    ┌─────────┐
    │ INMP441 │
    │  M1     │
    │         │
    │ VDD ────│──→ 3.3V
    │ GND ────│──→ GND
    │ L/R ────│──→ GND (LEFT channel)
    │ WS  ────│──→ GPIO1 (I2S0_WS)
    │ SCK ────│──→ GPIO0 (I2S0_BCK)
    │ SD  ────│──→ GPIO2 (I2S0_DIN)
    └─────────┘

MICROPHONE 2 (M2 — right, RIGHT channel on I2S0):
    ┌─────────┐
    │ INMP441 │
    │  M2     │
    │         │
    │ VDD ────│──→ 3.3V
    │ GND ────│──→ GND
    │ L/R ────│──→ 3.3V (RIGHT channel)     ← only difference
    │ WS  ────│──→ GPIO1 (I2S0_WS)           shared bus
    │ SCK ────│──→ GPIO0 (I2S0_BCK)          shared bus
    │ SD  ────│──→ GPIO2 (I2S0_DIN)          shared bus
    └─────────┘

MICROPHONE 3 (M3 — bottom back, LEFT channel on I2S1):
    ┌─────────┐
    │ INMP441 │
    │  M3     │
    │         │
    │ VDD ────│──→ 3.3V
    │ GND ────│──→ GND
    │ L/R ────│──→ GND (LEFT channel)
    │ WS  ────│──→ GPIO4 (I2S1_WS)
    │ SCK ────│──→ GPIO3 (I2S1_BCK)
    │ SD  ────│──→ GPIO5 (I2S1_DIN)
    └─────────┘

MICROPHONE 4 (M4 — left, RIGHT channel on I2S1):
    ┌─────────┐
    │ INMP441 │
    │  M4     │
    │         │
    │ VDD ────│──→ 3.3V
    │ GND ────│──→ GND
    │ L/R ────│──→ 3.3V (RIGHT channel)
    │ WS  ────│──→ GPIO4 (I2S1_WS)           shared bus
    │ SCK ────│──→ GPIO3 (I2S1_BCK)           shared bus
    │ SD  ────│──→ GPIO5 (I2S1_DIN)           shared bus
    └─────────┘

I2S NOTES:
  - M1+M2 share I2S0 bus, differentiated by L/R pin
  - M3+M4 share I2S1 bus, differentiated by L/R pin
  - Each I2S bus carries 2 channels TDM (time-division multiplexed)
  - 100nF bypass cap on each VDD pin, close to INMP441
  - Keep SCK/WS/SD traces < 50mm, matched length
```

## 4. Amplifier + Speaker Wiring

```
MAX98357A Pinout:
    ┌──────────────────┐
    │                  │
    │  VDD ────────────│──→ V_BAT (direct from protected battery)
    │  GND ────────────│──→ GND
    │                  │
    │  DIN ────────────│──→ GPIO6 (I2S1_DOUT)
    │  BCLK ───────────│──→ GPIO7 (AMP_BCLK)
    │  LRCLK ──────────│──→ GPIO8 (AMP_LRCLK)
    │                  │
    │  SD_MODE ────────│──→ GPIO9 (AMP_SD)
    │                  │     HIGH = on, LOW = shutdown
    │                  │     pull-down 100kΩ to GND (default off)
    │                  │
    │  GAIN ───────────│──→ GND (3dB gain — minimum setting)
    │                  │
    │  OUT+ ───────────│──→ R_SERIES 100Ω ──→ PIEZO (+)
    │  OUT- ───────────│──→ PIEZO (-)
    │                  │
    └──────────────────┘

GAIN SETTINGS (via GAIN pin):
    GND     → 3dB   ← SELECTED (safety: minimum gain)
    100kΩ   → 6dB
    float   → 9dB
    VDD     → 12dB
    never use 15dB (connected to adjacent pin)

SD_MODE ACTIVE HIGH:
    GPIO9 LOW  → amp shutdown (0.01μA)
    GPIO9 HIGH → amp active
    100kΩ pull-down ensures amp is OFF on boot/reset

SPEAKER CONNECTION:
    ┌─────────────────┐
    │  MAX98357A      │
    │                 │
    │  OUT+ ──────────│──→ 100Ω ──┐
    │                 │           │
    │  OUT- ──────────│──→────────┤
    │                 │           │
    └─────────────────┘    ┌─────┴─────┐
                           │   PIEZO   │
                           │  TWEETER  │
                           │  20mm     │
                           │  2-30kHz  │
                           └───────────┘

    Series 100Ω limits peak current to ~40mA
    Combined with 3dB gain → max ~70dB SPL at 1m
    Software amplitude cap (38/255) → ~60dB SPL at 1m
```

## 5. SD Card Wiring (SPI Mode)

```
MicroSD Breakout:
    ┌─────────────────┐
    │                 │
    │  VDD ───────────│──→ 3.3V (through ferrite bead)
    │  GND ───────────│──→ GND
    │                 │
    │  MOSI (DI) ─────│──→ GPIO10 (SPI_MOSI)
    │  MISO (DO) ─────│──→ GPIO11 (SPI_MISO)
    │  CLK (SCLK) ────│──→ GPIO12 (SPI_CLK)
    │  CS (SS) ────────│──→ GPIO13 (SPI_CS)
    │                 │
    │  CD (detect) ───│──→ GPIO14 (SD_DETECT)
    │                 │     10kΩ pull-up to 3.3V
    │                 │     LOW = card present
    └─────────────────┘

BYPASS: 100nF + 10μF on VDD
FERRITE: 600Ω @ 100MHz bead on VDD (isolate SD noise from audio)
PULL-UPS: 10kΩ on MISO, CS lines (SPI idle high)
```

## 6. Temperature Sensor

```
NTC THERMISTOR (10kΩ @ 25°C):

    3.3V ──→ R5 10kΩ ──┬──→ GPIO17 (TEMP_ADC)
                        │
                   NTC 10kΩ
                        │
                       GND

    At 25°C: ADC = 3.3V × (10k / (10k+10k)) = 1.65V
    At 0°C:  NTC ≈ 32kΩ → ADC = 3.3V × (32k/42k) = 2.51V
    At 50°C: NTC ≈ 3.6kΩ → ADC = 3.3V × (3.6k/13.6k) = 0.87V

    Steinhart-Hart or lookup table for conversion.
    100nF cap on ADC pin for noise filtering.
```

## 7. Status LEDs

```
    GPIO18 ──→ R6 330Ω ──→ LED_STATUS (green)
                                │
                               GND

    GPIO19 ──→ R7 330Ω ──→ LED_BLE (blue)
                                │
                               GND

    LED current = (3.3V - 2.0V) / 330Ω = 3.9mA (green)
    LED current = (3.3V - 3.0V) / 330Ω = 0.9mA (blue)

    Green: solid = active, blink = listening, off = sleep
    Blue: solid = BLE connected, blink = advertising, off = no BLE
```

## 8. USB-C Connector

```
    USB-C receptacle (power + data):

    VBUS (5V) ──→ TP4056 VIN (charging)
    GND ─────────→ system GND
    D+ ──────────→ GPIO20 (USB_D+) — ESP32-S3 native USB
    D- ──────────→ GPIO21 (USB_D-) — ESP32-S3 native USB
    CC1 ─── 5.1kΩ → GND  (identify as UFP / sink)
    CC2 ─── 5.1kΩ → GND

    USB used for:
    1. Charging (5V from any USB source)
    2. Serial debug (ESP32 native USB-CDC)
    3. Firmware flash (ESP32 native USB-JTAG)
```

## 9. Bypass Capacitors Summary

```
LOCATION                    CAPACITOR          NOTES
──────────────────────────────────────────────────────
ESP32-S3 VDD (each pin)     100nF ceramic      close to pin
ESP32-S3 VDD (bulk)         10μF tantalum      near module
INMP441 VDD (×4 each)      100nF ceramic      < 5mm from pin
MAX98357A VDD               10μF + 100nF       parallel, close
AMS1117 input               10μF ceramic       required by datasheet
AMS1117 output              22μF ceramic       required by datasheet
SD card VDD                 10μF + 100nF       after ferrite bead
TEMP ADC                    100nF ceramic      noise filter
BAT ADC                     100nF ceramic      noise filter
SOLAR ADC                   100nF ceramic      noise filter
```

## 10. PCB Layout Notes

```
LAYER STACK (2-layer):
    TOP:    signal traces + components
    BOTTOM: ground plane (continuous)

CRITICAL ROUTING:
    - I2S traces: matched length within 5mm per bus
    - Keep analog (ADC, mic) traces away from digital (SPI, I2S out)
    - Star ground: audio GND and digital GND meet at single point
    - Mic clock traces: guard with GND traces on both sides

COMPONENT PLACEMENT:
    - Mics on daughter board (ribbon cable to main PCB)
    - ESP32 module center of main PCB
    - Power section (TP4056, battery) isolated in corner
    - Amp + speaker connector on opposite edge from mics
    - USB-C accessible from outside enclosure
    - SD card slot accessible from outside enclosure

PCB SIZE TARGET: 40mm × 50mm (main board)
MIC BOARD: 30mm circular, 4 mics at 25mm spacing
```

## 11. Wire Harness

```
CONNECTOR          WIRE          FROM             TO
────────────────────────────────────────────────────────
JST-PH 2P         22AWG red/blk LiPo battery     main PCB BAT
JST-SH 4P         30AWG ribbon  mic board M1/M2   main PCB I2S0
JST-SH 4P         30AWG ribbon  mic board M3/M4   main PCB I2S1
JST-PH 2P         24AWG red/blk solar panel       main PCB SOLAR
JST-PH 2P         26AWG         piezo tweeter     main PCB SPK
Molex micro        —             SD card slot      main PCB SPI

WIRE LENGTHS:
    Battery → PCB:     50mm (inside enclosure)
    Mic board → PCB:   80mm (ribbon, shielded)
    Solar → PCB:       150mm (routed through enclosure)
    Piezo → PCB:       60mm (short, away from mics)
```
