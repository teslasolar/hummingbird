# MECH-001: Mechanical Design
## Konomi Tori Smart Feeder Enclosure

| field | value |
|-------|-------|
| Document | MECH-001 |
| Traces to | URS-001 §UR-06, UR-07 |
| Version | 1.0 |
| Status | Draft |

---

## 1. Enclosure Overview

```
              SIDE VIEW (section)
              ─────────────────

              ┌─ solar panel (tilted 30°)
              │
         ╱────┴────╲
        ╱            ╲
       │  ┌────────┐  │ ← UV-resistant PETG shell
       │  │ PCB    │  │
       │  │ + LiPo │  │
       │  └────────┘  │
       │              │
       │ ┌──────────┐ │ ← mic board (on stalks, open air)
       │ │ MEMS ×4  │ │
       │ └──────────┘ │
       │      │       │
       │  ┌───┴───┐   │ ← piezo tweeter (directed outward)
       │  │speaker│   │
       │  └───────┘   │
       └──────┬───────┘
              │
         ┌────┴────┐
         │ feeder  │  ← standard hummingbird feeder
         │ (sugar  │     screw-thread or friction mount
         │  water) │
         └─────────┘
```

```
              TOP VIEW
              ─────────

              ┌─────────────────┐
              │   solar panel   │
              │   110×60mm      │
              └────────┬────────┘
                       │
         ┌─────────────┴─────────────┐
         │                           │
         │    ┌───┐      ┌───┐      │
         │    │USB│      │ SD│      │ ← access ports
         │    └───┘      └───┘      │
         │                           │
         │         ┌─────┐           │
         │         │ PCB │           │
         │         │40×50│           │
         │         └─────┘           │
         │                           │
         │  M4 ●         ● M2       │ ← mic positions
         │         ● M1             │
         │         ● M3             │
         │                           │
         │      ◎ speaker            │ ← directed outward
         │                           │
         └───────────────────────────┘
              ↕ 80mm diameter
```

## 2. Dimensions

| dimension | value | notes |
|-----------|-------|-------|
| Enclosure diameter | 80mm | circular, matches feeder top |
| Enclosure height | 55mm | PCB + battery + clearance |
| Total height (with feeder) | ~200mm | depends on feeder model |
| PCB | 40×50mm | 2-layer, inside enclosure |
| Mic board | 30mm diameter | circular, 4 mics at 25mm spacing |
| Solar panel | 110×60mm | tilted 30° from horizontal |
| Weight (electronics) | ~85g | PCB + battery + mics + speaker |
| Weight (enclosure) | ~45g | PETG shell + hardware |
| Weight (total, no feeder) | ~130g | well under 400g target |

## 3. Materials

| part | material | reason |
|------|----------|--------|
| Main shell | PETG (3D printed) | UV-resistant, weather-stable, food-safe |
| Mic housing | TPU (3D printed) | vibration isolation, flexible seal |
| Solar mount | PETG | rigid, UV-stable |
| Gaskets | silicone | IP54 seal at seams |
| Fasteners | M2.5 stainless steel | corrosion-resistant |
| Mic mesh | stainless steel 100μm | wind + rain protection, acoustic transparent |
| Speaker grille | stainless steel 200μm | protection + directional |

## 4. Weatherproofing (IP54)

```
WATER PATH ANALYSIS:

    rain ↓↓↓↓↓
         │
    ┌────┴────────────────────────┐
    │  solar panel (30° tilt)     │ ← water runs off
    └────┬────────────────────────┘
         │
    ┌────┴───────────┐
    │  drip edge     │ ← overhang prevents water entry
    │  (2mm lip)     │
    └────┬───────────┘
         │
    ┌────┴───────────────────────┐
    │  main shell                │
    │  ┌───────────────────┐     │
    │  │ silicone gasket   │     │ ← top-bottom shell seam
    │  └───────────────────┘     │
    │                            │
    │  USB-C: silicone plug      │ ← removable for charging
    │  SD slot: silicone flap    │ ← removable for card access
    │                            │
    │  mic ports: mesh + drain   │ ← water can enter, drains out
    │  ┌─────────────┐          │
    │  │ 100μm mesh  │          │
    │  │ drain hole  │ ← 2mm    │
    │  └─────────────┘          │
    │                            │
    │  speaker port: mesh        │ ← angled down, water sheds
    │  bottom vent: 1mm slots    │ ← convection cooling
    └────────────────────────────┘
```

IP54 rating:
- 5 = dust protected (no harmful deposits)
- 4 = splash-proof from any direction

## 5. Thermal Management

```
HEAT SOURCES:
    ESP32-S3 active:  ~250mW (68mA × 3.7V)
    LiPo charge:      ~500mW (TP4056 dissipation at 1A)
    MAX98357A:        ~100mW (during playback only)

THERMAL PATH:
    ESP32 → PCB copper → air gap → shell → ambient
                   ↑
    thermal pad (optional, ESP32 to shell via copper slug)

COOLING:
    - Bottom vent slots (1mm × 20mm, 4 slots)
    - Natural convection (warm air rises through vents)
    - Shell color: light gray or white (low solar absorption)
    - Solar panel acts as shade for electronics below

OPERATING RANGE:
    Ambient: -10°C to 50°C (per URS)
    Internal: up to +15°C above ambient worst case
    ESP32 limit: 85°C — comfortable margin
    LiPo limit: 45°C charge, 60°C discharge
    Concern: LiPo in direct sun at 50°C ambient
    Mitigation: thermal cutoff at 55°C internal, stop charging
```

## 6. Mounting Options

### 6.1 Hook Mount (primary)

```
    ┌───────┐
    │ hook  │  ← standard S-hook or shepherd's hook
    │       │
    ┌┴──────┴┐
    │ eyelet │  ← stainless steel eyelet molded into top
    ├────────┤
    │ feeder │
    │ unit   │
    └────────┘
```

### 6.2 Pole Mount

```
    ║ pole (25-32mm diameter)
    ║
    ╠═══╗
    ║   ║  ← hose clamp or zip tie channel
    ╠═══╝     (molded into shell back)
    ║
    ║  ┌────────┐
    ║──┤ feeder │
       │ unit   │
       └────────┘
```

### 6.3 Window Suction Mount

```
    ┌─────────────────┐
    │     window      │
    ├─────────────────┤
    │  ◎ suction ×2   │  ← 40mm suction cups
    │     │           │
    │  ┌──┴──┐        │
    │  │arm  │        │
    │  └──┬──┘        │
    │  ┌──┴──────┐    │
    │  │ feeder  │    │
    │  │ unit    │    │
    │  └─────────┘    │
    └─────────────────┘
```

## 7. Mic Board Detail

```
    MIC BOARD (30mm circular, 1.6mm FR4)

         TOP VIEW                  SIDE VIEW
    ┌───────────────┐         ┌────────────────┐
    │               │         │ ┌──────┐ mesh  │
    │    M1 ●       │         │ │INMP44│ ↓     │
    │   ╱    ╲      │         │ │  1   │▒▒▒▒▒▒│
    │  ●      ●     │         │ └──────┘       │
    │  M4    M2     │         │ ──PCB──────────│
    │   ╲    ╱      │         │ ┌──────┐       │
    │    M3 ●       │         │ │INMP44│       │
    │               │         │ │  1   │       │
    └───────────────┘         │ └──────┘       │
                              └────────────────┘
    ● = INMP441 (bottom port)
    mics face outward through mesh
    board connects via 4-wire ribbon to main PCB

ACOUSTIC ISOLATION:
    - Mic board mounted on 4× TPU dampers (vibration isolation)
    - 5mm air gap between mic board and main PCB
    - Prevents motor/vibration noise from feeder
```

## 8. Speaker Placement

```
    CROSS SECTION (speaker area):

    ┌──────────────────────────┐
    │         shell            │
    │                          │
    │    ┌──────────────┐      │
    │    │  200μm mesh  │      │  ← acoustic grille
    │    └──────┬───────┘      │
    │           │              │
    │    ┌──────┴───────┐      │
    │    │ piezo 20mm   │      │  ← angled 15° downward
    │    │ + foam ring  │      │    (away from feeding ports)
    │    └──────────────┘      │
    │                          │
    └──────────────────────────┘

    Speaker is on OPPOSITE side from primary mic (M1)
    Minimizes feedback coupling during playback
    Foam ring seals speaker to shell (prevents rattle)
```

## 9. Feeder Interface

```
    MOUNT OPTIONS (feeder attachment):

    OPTION A: Screw thread (most common feeders)
    ┌──────────────────┐
    │   electronics    │
    │   enclosure      │
    ├──────────────────┤
    │ ╲ thread ring ╱  │  ← matches standard feeder thread
    │  ╲           ╱   │
    │   ╲─────────╱    │
    │    │ feeder │     │
    └────┴────────┴────┘

    OPTION B: Friction fit (snap ring)
    ┌──────────────────┐
    │   electronics    │
    │   enclosure      │
    ├──────────────────┤
    │ ○ snap ring ○    │  ← silicone O-ring compression
    │    │ feeder │    │
    └────┴────────┴────┘

    OPTION C: Adapter plate (universal)
    ┌──────────────────┐
    │   electronics    │
    │   enclosure      │
    ├──────────────────┤
    │  adapter plate   │  ← 3D printed, feeder-specific
    │  (swappable)     │     multiple sizes available
    │    │ feeder │    │
    └────┴────────┴────┘
```

## 10. Assembly Order

```
STEP  ACTION
─────────────────────────────────────────────────────
 1    Solder main PCB (ESP32 module, passives, connectors)
 2    Solder mic board (4× INMP441, bypass caps)
 3    Test PCB: power on, BLE advertise, mic I2S data
 4    Connect ribbon cable: mic board → main PCB
 5    Connect piezo tweeter wires to SPK connector
 6    Connect battery to BAT connector
 7    Insert SD card
 8    Mount mic board on TPU dampers in lower shell
 9    Mount main PCB on standoffs in upper shell
10    Route wires (ribbon, speaker, battery)
11    Seat piezo in foam ring, align with grille
12    Connect solar panel cable
13    Close shell halves (4× M2.5 screws through gasket)
14    Mount solar panel on tilt bracket
15    Attach feeder via thread/snap/adapter
16    Final test: BLE connect, mic check, playback test
```

## 11. 3D Print Settings

```
PRINTER:   FDM, 0.4mm nozzle
MATERIAL:  PETG (UV and weather resistant)
LAYER:     0.2mm
INFILL:    20% gyroid (strength + light weight)
WALLS:     3 perimeters (1.2mm wall thickness)
SUPPORT:   tree supports for overhangs > 45°
BED:       70°C
NOZZLE:    240°C
SPEED:     50mm/s

PARTS:
    upper_shell.stl      ~40g, 4hr print
    lower_shell.stl      ~30g, 3hr print
    solar_bracket.stl    ~10g, 1hr print
    mic_dampers.stl      TPU, ~2g, 30min
    adapter_plate.stl    ~5g, 45min (per feeder type)

POST-PROCESS:
    - Sand mating surfaces (220 grit)
    - Apply silicone gasket to seam channel
    - Press-fit stainless mesh into mic/speaker ports
    - Thread eyelet into top (heat-set insert)
```
