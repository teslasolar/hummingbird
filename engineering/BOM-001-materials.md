# BOM-001: Bill of Materials
## Konomi Tori Smart Feeder

| field | value |
|-------|-------|
| Document | BOM-001 |
| Traces to | URS-001 §Constraints, TECH-SPEC-001 |
| Version | 1.0 |
| Status | Draft |

---

## 1. Primary BOM (Single Unit)

### 1.1 Active Components

| # | part | description | qty | unit $ | ext $ | source |
|---|------|-------------|-----|--------|-------|--------|
| 1 | ESP32-S3-WROOM-1 | MCU module 16MB/8MB | 1 | $4.50 | $4.50 | LCSC/Digikey |
| 2 | INMP441 | MEMS I2S microphone | 4 | $2.80 | $11.20 | LCSC/AliExpress |
| 3 | MAX98357A | I2S Class D amplifier | 1 | $1.50 | $1.50 | LCSC/Digikey |
| 4 | TP4056 | LiPo charge controller | 1 | $0.15 | $0.15 | LCSC |
| 5 | DW01A | Battery protection IC | 1 | $0.08 | $0.08 | LCSC |
| 6 | FS8205A | Dual MOSFET (battery prot.) | 1 | $0.10 | $0.10 | LCSC |
| 7 | AMS1117-3.3 | 3.3V LDO regulator | 1 | $0.10 | $0.10 | LCSC |

**Active subtotal: $17.63**

### 1.2 Passive Components

| # | part | value | qty | unit $ | ext $ |
|---|------|-------|-----|--------|-------|
| 8 | Ceramic cap | 100nF 0402 | 16 | $0.01 | $0.16 |
| 9 | Ceramic cap | 10μF 0805 | 4 | $0.03 | $0.12 |
| 10 | Tantalum cap | 22μF 1206 | 1 | $0.15 | $0.15 |
| 11 | Resistor | 100kΩ 0402 | 6 | $0.005 | $0.03 |
| 12 | Resistor | 10kΩ 0402 | 3 | $0.005 | $0.02 |
| 13 | Resistor | 330Ω 0402 | 2 | $0.005 | $0.01 |
| 14 | Resistor | 100Ω 0603 | 1 | $0.005 | $0.01 |
| 15 | Resistor | 1kΩ 0402 | 1 | $0.005 | $0.01 |
| 16 | Resistor | 5.1kΩ 0402 | 2 | $0.005 | $0.01 |
| 17 | Ferrite bead | 600Ω@100MHz 0603 | 1 | $0.05 | $0.05 |
| 18 | NTC thermistor | 10kΩ@25°C | 1 | $0.10 | $0.10 |
| 19 | Schottky diode | SS14 (solar) | 1 | $0.05 | $0.05 |
| 20 | LED | green 0603 | 1 | $0.02 | $0.02 |
| 21 | LED | blue 0603 | 1 | $0.03 | $0.03 |

**Passive subtotal: $0.77**

### 1.3 Electromechanical

| # | part | description | qty | unit $ | ext $ |
|---|------|-------------|-----|--------|-------|
| 22 | Piezo tweeter | 20mm, 2-30kHz | 1 | $1.50 | $1.50 |
| 23 | LiPo battery | 3.7V 2000mAh, JST-PH | 1 | $4.00 | $4.00 |
| 24 | Solar panel | 5V 1W, 110×60mm | 1 | $3.50 | $3.50 |
| 25 | MicroSD slot | push-push, SMD | 1 | $0.30 | $0.30 |
| 26 | USB-C receptacle | 6-pin (power+data) | 1 | $0.20 | $0.20 |
| 27 | JST-PH connector | 2-pin, battery | 1 | $0.10 | $0.10 |
| 28 | JST-SH connector | 4-pin, mic ribbon | 2 | $0.15 | $0.30 |
| 29 | JST-PH connector | 2-pin, solar | 1 | $0.10 | $0.10 |
| 30 | JST-PH connector | 2-pin, speaker | 1 | $0.10 | $0.10 |

**Electromechanical subtotal: $10.10**

### 1.4 PCB

| # | part | description | qty | unit $ | ext $ |
|---|------|-------------|-----|--------|-------|
| 31 | Main PCB | 40×50mm, 2-layer, ENIG | 1 | $2.00 | $2.00 |
| 32 | Mic board | 30mm round, 2-layer | 1 | $1.00 | $1.00 |
| 33 | Ribbon cable | 4-wire, 80mm, shielded | 2 | $0.30 | $0.60 |

**PCB subtotal: $3.60**

### 1.5 Mechanical / Enclosure

| # | part | description | qty | unit $ | ext $ |
|---|------|-------------|-----|--------|-------|
| 34 | PETG filament | upper + lower shell (~85g) | 1 | $1.70 | $1.70 |
| 35 | TPU filament | mic dampers (~2g) | 1 | $0.10 | $0.10 |
| 36 | SS mesh | 100μm, 30×30mm | 2 | $0.20 | $0.40 |
| 37 | SS mesh | 200μm, 20×20mm | 1 | $0.15 | $0.15 |
| 38 | Silicone gasket | 1.5mm cord, 250mm | 1 | $0.30 | $0.30 |
| 39 | M2.5×8 screws | stainless steel | 4 | $0.05 | $0.20 |
| 40 | M2.5 standoffs | 6mm, stainless | 4 | $0.08 | $0.32 |
| 41 | Heat-set insert | M3, brass (eyelet) | 1 | $0.10 | $0.10 |
| 42 | Foam ring | speaker seal, 20mm ID | 1 | $0.05 | $0.05 |
| 43 | Silicone plug | USB-C port cover | 1 | $0.10 | $0.10 |
| 44 | Silicone flap | SD card cover | 1 | $0.10 | $0.10 |

**Mechanical subtotal: $3.52**

### 1.6 Feeder

| # | part | description | qty | unit $ | ext $ |
|---|------|-------------|-----|--------|-------|
| 45 | Hummingbird feeder | standard glass/plastic | 1 | $8.00 | $8.00 |

**Feeder subtotal: $8.00**

---

## 2. Cost Summary

```
CATEGORY               COST      %
───────────────────────────────────
Active components      $17.63    32%
Passive components      $0.77     1%
Electromechanical      $10.10    18%
PCB + cables            $3.60     7%
Mechanical              $3.52     6%
Feeder                  $8.00    15%
───────────────────────────────────
SUBTOTAL               $43.62    80%
Assembly labor (est)    $8.00    15%
Shipping/misc           $3.38     5%
───────────────────────────────────
TOTAL (single unit)    $55.00   100%
```

## 3. Volume Pricing Estimates

| qty | unit cost | savings | notes |
|-----|-----------|---------|-------|
| 1 | $55.00 | — | hand-assembled |
| 10 | $42.00 | 24% | batch PCB order (JLCPCB), bulk LCSC |
| 100 | $32.00 | 42% | PCBA service, injection mold possible |
| 1000 | $24.00 | 56% | full PCBA, injection mold, volume pricing |

## 4. Supplier Matrix

| supplier | parts | lead time | min qty | notes |
|----------|-------|-----------|---------|-------|
| LCSC | ICs, passives, connectors | 5-10 days | 1 | cheapest, ships from China |
| Digikey | ESP32, MAX98357A | 1-3 days | 1 | fast, US stock |
| AliExpress | INMP441, solar, battery | 10-20 days | 1 | cheapest for mics |
| JLCPCB | PCBs, PCBA | 5-7 days | 5 | $2 for 5 boards, PCBA service |
| Amazon | feeder, piezo, battery | 1-2 days | 1 | convenience, higher price |
| Local filament | PETG, TPU | 1 day | 1kg spool | $20/kg PETG |

## 5. Critical Path Items

```
ITEM                    LEAD TIME    RISK       ALTERNATIVE
──────────────────────────────────────────────────────────────
INMP441 MEMS mic        10-20 days   medium     SPH0645LM4H (Adafruit)
ESP32-S3-WROOM-1        1-10 days    low        ESP32-S3-MINI-1
LiPo 2000mAh            3-10 days    low        any 3.7V >1500mAh
Solar panel 5V/1W       5-15 days    low        any 5V panel >0.5W
```

## 6. Tools Required for Assembly

```
TOOL                          REQUIRED?    COST
─────────────────────────────────────────────────
Soldering iron (fine tip)     yes          $40-80
Solder (SAC305 lead-free)     yes          $10
Flux (no-clean)               yes          $8
Hot air station               recommended  $50-100
Multimeter                    yes          $20
3D printer (FDM)              yes          $200-400
USB-C cable                   yes          $5
MicroSD card (any size)       yes          $5-10
Computer with Chrome          yes          —
```

## 7. Consumables Per Unit

```
ITEM                    QUANTITY     COST
──────────────────────────────────────────
Solder wire             ~2g          $0.10
Flux                    ~0.5ml       $0.05
PETG filament           ~87g         $1.74
TPU filament            ~2g          $0.10
Silicone sealant        ~1ml         $0.05
Heat shrink tubing      ~20mm        $0.02
──────────────────────────────────────────
Total consumables                    $2.06
```
